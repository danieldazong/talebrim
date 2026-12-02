// The one module that touches the file system for downloads — prompt 24.
// No React, no hooks, no JSX (AGENTS.md § lib/). `expo-file-system`'s new API
// only (`File`, `Directory`, `Paths`), never the legacy one.
//
// Everything lives in ONE folder, `downloads/`: app-private, never shared
// storage and never the media library.
// - Android: under `Paths.document` (the app's `filesDir`), which
//   `allowBackup: false` keeps out of backups and which no "Clear cache" tap
//   reaches. Never `Paths.cache` there: a cleared download is the bug readers
//   report as "it deleted my book".
// - iOS: under `Paths.cache` (`Library/Caches`). iCloud and iTunes back up
//   `Documents`, and Apple's storage guidelines (App Review 2.23) want content
//   that can be downloaded again kept out of backups: in Caches, or flagged "do
//   not back up", which `expo-file-system` has no way to do. The system may
//   empty Caches when the phone runs low on space: reconciling on start then
//   drops the entry of a download that went (`reconcileDownloads()`), and the
//   reader downloads it again. Revisit with a tiny native module, in a
//   development build, if that happens to readers (Decisions — 2026-10-06,
//   "iOS downloads as built").
// Nothing else in `Paths.document` is ever written, renamed or deleted: PostHog
// keeps its event queue and the analytics opt-out as files at its root. Nothing
// else in `Paths.cache` either: `expo-image` keeps the covers there.
import {
  Directory,
  DownloadTask,
  File,
  Paths,
  type DownloadPauseState,
  type DownloadTaskOptions,
} from "expo-file-system";
import { Platform } from "react-native";

import { PARTIAL_SUFFIX } from "@/lib/downloads/rules";

const FOLDER = "downloads";

/**
 * Downloads run on Android and iOS (iOS since 2026-10-06: Decisions —
 * 2026-10-06, "iOS downloads as built"). Never on the web, where
 * `expo-file-system` has no file system, and so never in the web build's
 * server render either.
 */
export function downloadsAvailable(): boolean {
  return Platform.OS === "android" || Platform.OS === "ios";
}

function folder(): Directory {
  return new Directory(Platform.OS === "ios" ? Paths.cache : Paths.document, FOLDER);
}

/**
 * iOS pauses a download by asking URLSession for resume data, and the bytes
 * so far stay in a system temp file it points to: nothing is left in the
 * partial file to carry on from, as there is on Android. The resume data is
 * kept here, in memory, per partial file, for this session. Lost with the
 * app, like the queue itself: the chapter then starts from the first byte.
 */
const pausedOnIos = new Map<string, DownloadPauseState>();

/** A file inside `downloads/`. `name` is always a chapter id and an extension: never a path. */
export function downloadFile(name: string): File {
  return new File(folder(), name);
}

/** The partial file a download writes before it is renamed into place. */
export function partialFile(name: string): File {
  return downloadFile(`${name}${PARTIAL_SUFFIX}`);
}

/** Creates `downloads/` if it isn't there. */
export function ensureFolder(): void {
  const dir = folder();
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
}

/** The names of every file in `downloads/`; none when it doesn't exist. */
export function listFileNames(): string[] {
  const dir = folder();
  if (!dir.exists) return [];
  return dir.list().flatMap((item) => (item instanceof File ? [item.name] : []));
}

/** Deletes one file in `downloads/`, if it is there. Never throws. */
export function deleteFile(name: string): void {
  try {
    const file = downloadFile(name);
    if (file.exists) file.delete();
  } catch {
    // Already gone, or held open: reconciling on the next start deletes it.
  }
}

/** Deletes `downloads/` and everything in it. Never `Paths.document` or `Paths.cache` themselves. */
export function deleteFolder(): void {
  pausedOnIos.clear();
  const dir = folder();
  if (dir.exists) dir.delete();
}

/** The phone's free space, in bytes. */
export function availableBytes(): number {
  return Paths.availableDiskSpace;
}

/** Deletes `name`'s partial file, and the resume data a pause kept, if either is there. Never throws. */
export function deletePartial(name: string): void {
  pausedOnIos.delete(name);
  deleteFile(`${name}${PARTIAL_SUFFIX}`);
}

function pausedError(): Error {
  const error = new Error("The download was paused.");
  error.name = "AbortError";
  return error;
}

/**
 * Downloads `url` into `name`'s partial file. The caller renames it into
 * place once every part of the chapter is on disk (`commitFile()`).
 *
 * With `resume`, it carries on from where a pause stopped. On Android that is
 * the bytes already in the partial file: a Range request from its length, and a
 * server that ignores Range sends the whole file, which is then written from
 * the start. On iOS it is the resume data the pause kept (`pausedOnIos`),
 * which URLSession carries on from; without any, from the first byte.
 *
 * Aborting `signal` pauses the download: the request stops, the bytes so far
 * are kept for a later `resume`, and the promise rejects with an AbortError.
 * It pauses the native task rather than cancelling it: in 57.0.7 a cancel can
 * leave the task's promise unsettled on Android, and a pause always settles
 * it. A failure leaves the partial file too (Android). The caller deletes it
 * (`deletePartial()`) when it won't carry on from it.
 *
 * Always in the foreground session: nothing downloads while Talebrim is in
 * the background, so no system-managed transfer is wanted. The option is
 * iOS's alone, and Android ignores it (the SDK's own docs).
 */
export async function downloadToPartial(
  url: string,
  name: string,
  { onProgress, signal, resume }: Pick<DownloadTaskOptions, "onProgress"> & { signal: AbortSignal; resume: boolean },
): Promise<File> {
  if (signal.aborted) throw pausedError();
  ensureFolder();
  const partial = partialFile(name);
  const ios = Platform.OS === "ios";
  const options = { onProgress, sessionType: "foreground" } as const;
  const kept = resume ? pausedOnIos.get(name) : undefined;
  pausedOnIos.delete(name);
  const from = !ios && resume && partial.exists ? partial.size : 0;
  const task =
    kept !== undefined
      ? DownloadTask.fromSavable(kept, options)
      : from > 0
        ? DownloadTask.fromSavable({ url, fileUri: partial.uri, isDirectory: false, resumeData: String(from) }, options)
        : File.createDownloadTask(url, partial, options);
  const pause = () => {
    if (task.state === "active") task.pause();
  };
  signal.addEventListener("abort", pause, { once: true });
  try {
    const file = kept !== undefined || from > 0 ? await task.resumeAsync() : await task.downloadAsync();
    if (file === null) {
      // The pause's resume data is ready by now: the SDK awaits it before it
      // settles a paused task. None (a server with no validator) means a start
      // from the first byte next time.
      if (ios) keepResumeData(task, name);
      throw pausedError();
    }
    return file;
  } finally {
    signal.removeEventListener("abort", pause);
    task.release();
  }
}

function keepResumeData(task: DownloadTask, name: string): void {
  try {
    const state = task.savable();
    if (state.resumeData) pausedOnIos.set(name, state);
  } catch {
    // Not paused after all: nothing to carry on from.
  }
}

/** Writes `text` into `name`'s partial file. */
export function writeTextToPartial(name: string, text: string): File {
  ensureFolder();
  const partial = partialFile(name);
  try {
    partial.write(text);
  } catch (error) {
    // A full disk can fail the write halfway.
    deleteFile(partial.name);
    throw error;
  }
  return partial;
}

/** Renames a partial file into place, replacing what was there. Returns its size. */
export function commitFile(partial: File, name: string): number {
  const target = downloadFile(name);
  partial.moveSync(target, { overwrite: true });
  return target.size;
}

/** A downloaded chapter's text, from its file. */
export function readTextFile(name: string): Promise<string> {
  return downloadFile(name).text();
}

/** A file's `file://` URI, which the player loads as it loads a signed URL. */
export function fileUri(name: string): string {
  return downloadFile(name).uri;
}
