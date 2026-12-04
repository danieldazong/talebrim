// The Watch feed's cards (D19): which series are cards, in what order, and
// how the order holds still through a catalogue refresh. The pure parts of
// `hooks/use-feed.ts`, tested in `lib/feed/__tests__/cards.test.ts`. No
// React, no hooks, no JSX (AGENTS.md § lib/).
import { rankSeries, type FeedReason, type FeedSignals } from "@/lib/feed/rank";
import type { EpisodeRow, SeriesRow } from "@/types/series";

/** A card's episode: a live one of a series, so `series_id` is never null. */
export type FeedEpisode = EpisodeRow & { series_id: string };

/** One card: a series and the episode it plays (episode 1 until D21's resume card). */
export type FeedCard = {
  series: SeriesRow;
  episode: FeedEpisode;
  reason: FeedReason | null;
};

/** Episode 1, live and free: what makes a series a card (D19's second call). */
function isFreeFirst(episode: EpisodeRow): episode is FeedEpisode {
  return episode.series_id !== null && episode.number === 1 && episode.access === "free";
}

/**
 * The cards, ranked (`rankSeries()`). A series is a card only when its
 * episode 1 is live and free in the catalogue (D19's second call): D11's
 * publish checklist requires both, so every published series should be one.
 * Only the series that are cards are ranked, so the variety rule holds over
 * what is shown.
 */
export function buildCards(
  series: readonly SeriesRow[],
  firstEpisodes: readonly EpisodeRow[],
  signals: Omit<FeedSignals, "now">,
  now: number = Date.now(),
): FeedCard[] {
  const episodeBySeries = new Map<string, FeedEpisode>();
  for (const episode of firstEpisodes) {
    if (isFreeFirst(episode)) episodeBySeries.set(episode.series_id, episode);
  }
  const playable = series.filter((entry) => episodeBySeries.has(entry.id));
  return rankSeries(playable, { ...signals, now }).flatMap(({ series: entry, reason }) => {
    const episode = episodeBySeries.get(entry.id);
    return episode === undefined ? [] : [{ series: entry, episode, reason }];
  });
}

/**
 * The order held still through a catalogue refresh (architecture § 12.1; D21
 * relies on it): `previous` keeps its order, each card's rows replaced by the
 * fresh ones (titles, posters, counts); a series new to the catalogue goes
 * after the last card; a series that left is dropped, unless it is in `keep`
 * (on screen or next to it), when its old card stays.
 */
export function holdOrder(
  previous: readonly FeedCard[],
  fresh: readonly FeedCard[],
  keep: ReadonlySet<string>,
): FeedCard[] {
  const freshById = new Map(fresh.map((card) => [card.series.id, card]));
  const held: FeedCard[] = [];
  for (const card of previous) {
    const updated = freshById.get(card.series.id);
    if (updated !== undefined) held.push(updated);
    else if (keep.has(card.series.id)) held.push(card);
  }
  const heldIds = new Set(held.map((card) => card.series.id));
  for (const card of fresh) if (!heldIds.has(card.series.id)) held.push(card);
  return held;
}

/** The series on screen and next to it: the cards a refresh never drops. */
export function cardsAround(cards: readonly FeedCard[], active: number): Set<string> {
  const keep = new Set<string>();
  for (const index of [active - 1, active, active + 1]) {
    const card = cards[index];
    if (card !== undefined) keep.add(card.series.id);
  }
  return keep;
}
