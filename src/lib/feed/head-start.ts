// A head start on first launch (architecture § 4.1; design § 10.1; D19):
// while the age check shows, the first card's episode 1 starts buffering, so
// Watch opens on a frame rather than a wait. No React, no hooks, no JSX
// (AGENTS.md § lib/).
import { buildCards } from "@/lib/feed/cards";
import { poolItemFor } from "@/lib/feed/playback";
import { NO_SIGNALS } from "@/lib/feed/rank";
import { firstEpisodesOptions, seriesListOptions } from "@/lib/queries/series";
import { queryClient } from "@/lib/query-client";
import { holdPool, showItems } from "@/lib/video/pool";
import { getPlayback } from "@/lib/video/tokens";

/** The head start's hold on the pool, until Watch holds it. */
let letGo: (() => void) | null = null;
let preparing = false;
/** Bumped by `releaseHeadStart()`: a preparation under way then does nothing more. */
let generation = 0;

/**
 * Called from the age check while it shows. Fetches both catalogue queries,
 * ranks them, asks `playback` for the first card, holds the pool and puts the
 * first card in it without playing, so its episode 1 buffers during the
 * check. A guest with no cached catalogue gets it from the network; any
 * failure means no head start, never an error.
 */
export async function prepareFirstCard(): Promise<void> {
  if (letGo !== null || preparing) return;
  preparing = true;
  const started = generation;
  try {
    const [series, episodes] = await Promise.all([
      queryClient.fetchQuery(seriesListOptions()),
      queryClient.fetchQuery(firstEpisodesOptions()),
    ]);
    if (started !== generation) return;
    const first = buildCards(series, episodes, NO_SIGNALS)[0];
    if (first === undefined) return;
    const [answer] = await getPlayback([first.episode.id]);
    if (started !== generation || answer === undefined) return;
    const item = poolItemFor(answer);
    if (item === null) return;
    letGo = holdPool("head-start");
    showItems("head-start", [item], 0);
  } catch {
    // No head start: Watch loads the card itself.
  } finally {
    preparing = false;
  }
}

/**
 * Lets the head start's hold go. Only once Watch holds the pool
 * (`usePlayerPool()`): let go in between, the pool would release its players
 * and the buffer with them. A preparation still under way stops.
 */
export function releaseHeadStart(): void {
  generation += 1;
  letGo?.();
  letGo = null;
}
