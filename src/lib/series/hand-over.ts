// A pick handed from the Episodes sheet to the screen beneath it (D20, Part
// C, step 9), in memory: the sheet closes, and the screen beneath takes the
// pick as its focus returns, so no sheet is stacked and no second player
// opens. No React, no hooks, no JSX (AGENTS.md § lib/).

export type HandOver = {
  /** `play`: the episode is open to this viewer; `lock`: it isn't, and the screen runs the lock moment. */
  kind: "play" | "lock";
  seriesId: string;
  episodeId: string;
  number: number;
};

let pending: HandOver | null = null;

/** The sheet's pick, kept until the screen beneath takes it. A newer pick replaces an older one. */
export function handOver(pick: HandOver): void {
  pending = pick;
}

/**
 * The pick for `seriesId`, read once: the second read, and a read for another
 * series, give null and leave the pick where it is.
 */
export function takeHandOver(seriesId: string): HandOver | null {
  if (pending === null || pending.seriesId !== seriesId) return null;
  const pick = pending;
  pending = null;
  return pick;
}
