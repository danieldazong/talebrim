// What one episode's playback was like (architecture § 7.9; D18): time to
// first frame, stalls and their total time, and the error. Pure: the pool
// (`lib/video/pool.ts`) feeds it the moment a player becomes current, the
// view's `onFirstFrameRender`, and the player's `statusChange` and
// `timeUpdate` events. D30's `playback_quality` event is built on this module,
// never a second one. No React, no hooks, no JSX (AGENTS.md § lib/).
import type { VideoPlayerStatus } from "expo-video";

/** One playback, measured from the moment its player became current. */
export type QualityRecord = {
  /** When the player became current, epoch ms: time to first frame starts here. */
  readonly activatedAt: number;
  readonly firstFrameAt: number | null;
  /** Returns to `loading` after the first frame. */
  readonly stalls: number;
  /** The stalls' total time, the open one left out. */
  readonly stallMs: number;
  /** When the open stall began, and the second of the video it began at. */
  readonly stalledSince: number | null;
  readonly stalledAt: number | null;
  /** The second of the video the last `timeUpdate` gave. */
  readonly time: number;
  /** The player's last error, with any address or token in it removed. */
  readonly error: string | null;
};

/** The numbers, as D30 will send them. */
export type QualitySummary = {
  timeToFirstFrameMs: number | null;
  stalls: number;
  stallMs: number;
  error: string | null;
};

/**
 * How far the picture must move on for a stall to count as over when no
 * `readyToPlay` came: more than one `timeUpdate` step can't be a stall.
 */
const STALL_END_SECONDS = 0.25;

export function beginQuality(now: number): QualityRecord {
  return {
    activatedAt: now,
    firstFrameAt: null,
    stalls: 0,
    stallMs: 0,
    stalledSince: null,
    stalledAt: null,
    time: 0,
    error: null,
  };
}

/**
 * The view drew the player's first frame. Only the first counts: Expo fires
 * it again when the stream switches quality.
 */
export function recordFirstFrame(record: QualityRecord, now: number): QualityRecord {
  return record.firstFrameAt === null ? { ...record, firstFrameAt: now } : record;
}

function endStall(record: QualityRecord, now: number): QualityRecord {
  if (record.stalledSince === null) return record;
  return {
    ...record,
    stallMs: record.stallMs + Math.max(0, now - record.stalledSince),
    stalledSince: null,
    stalledAt: null,
  };
}

/**
 * A `statusChange`. Loading before the first frame is the start, not a stall;
 * after it, a stall until the player is ready again. An error keeps the open
 * stall running through its recovery.
 */
export function recordStatus(
  record: QualityRecord,
  status: VideoPlayerStatus,
  now: number,
  errorMessage: string | null = null,
): QualityRecord {
  switch (status) {
    case "loading":
      if (record.firstFrameAt === null || record.stalledSince !== null) return record;
      return { ...record, stalls: record.stalls + 1, stalledSince: now, stalledAt: record.time };
    case "readyToPlay":
    case "idle":
      return endStall(record, now);
    case "error":
      return { ...record, error: errorMessage === null ? "unknown" : redact(errorMessage) };
  }
}

/** A `timeUpdate`. The picture moving on also ends a stall. */
export function recordTime(record: QualityRecord, currentTime: number, now: number): QualityRecord {
  if (!Number.isFinite(currentTime) || currentTime < 0) return record;
  const moved =
    record.stalledSince !== null && record.stalledAt !== null && currentTime > record.stalledAt + STALL_END_SECONDS;
  return { ...(moved ? endStall(record, now) : record), time: currentTime };
}

/** The numbers so far: a stall still open counts up to `now`. */
export function summarizeQuality(record: QualityRecord, now: number): QualitySummary {
  const open = record.stalledSince === null ? 0 : Math.max(0, now - record.stalledSince);
  return {
    timeToFirstFrameMs: record.firstFrameAt === null ? null : Math.max(0, record.firstFrameAt - record.activatedAt),
    stalls: record.stalls,
    stallMs: record.stallMs + open,
    error: record.error,
  };
}

/** A player's error text can carry the signed URL: a bearer credential (rule 7). */
function redact(message: string): string {
  return message
    .replace(/[a-z][a-z0-9+.-]*:\/\/\S+/gi, "<address>")
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, "<token>");
}
