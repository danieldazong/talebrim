import { useState } from "react";

import { useDownloadEntry, useIsOnline, useVerifyOnOpen } from "@/hooks/use-downloads";
import { readsFromDownload, withinOfflineWindow } from "@/lib/downloads/rules";
import type { DownloadEntry } from "@/store/downloads-store";

/** What M5 and M6 know about opening one chapter from its download. */
export type DownloadOpening = {
  /** The reader's download of the chapter: undefined until the index has rehydrated, then the entry or null. */
  download: DownloadEntry | null | undefined;
  /**
   * The download this open reads from, or null to read the chapter through
   * the live queries. Taken once `readsFromDownload()` says so, then held for
   * the rest of the open, so a connection coming or going never sends an open
   * chapter back to loading. It lets go when the download does (the access
   * check deleted a chapter that is locked now, or the reader removed it) and
   * the live path decides, which is how a lock set in the dashboard still holds.
   */
  copy: DownloadEntry | null;
  /** The phone had no connection when the copy was taken: the analytics' "offline open". */
  offline: boolean;
  /** Offline, past the 30 days since the download's last online check: it says to connect. */
  expired: boolean;
  /** The file couldn't be read: let the live path have the chapter instead (M5 calls it). */
  giveUp: () => void;
};

type Taken = { copy: DownloadEntry; offline: boolean };

/**
 * How a screen opens a chapter that may be downloaded (Decisions —
 * 2026-10-07, "Downloaded chapters open from the phone"): from the copy on
 * the phone at once, whatever the connection reports, with the access check
 * running beside it (`useVerifyOnOpen()`), never in front of it. Shared by
 * M5 (`part` "text") and M6 ("audio"), which both hold the same latch.
 */
export function useDownloadOpening(chapterId: string, part: "text" | "audio"): DownloadOpening {
  const download = useDownloadEntry(chapterId);
  const online = useIsOnline();
  const [openedAt] = useState(() => Date.now());
  const [taken, setTaken] = useState<Taken | null>(null);
  const [gaveUp, setGaveUp] = useState(false);
  if (taken === null && !gaveUp && download && readsFromDownload(download, part, online, openedAt)) {
    setTaken({ copy: download, offline: !online });
  }
  // Online, a download is checked again as it opens, never waited on.
  useVerifyOnOpen(chapterId, download);

  const copy = taken !== null && !gaveUp && download ? taken.copy : null;
  return {
    download,
    copy,
    offline: taken?.offline ?? false,
    expired: copy !== null && !withinOfflineWindow(copy.verifiedAt, openedAt),
    giveUp: () => setGaveUp(true),
  };
}
