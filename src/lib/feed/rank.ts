// The order of the Watch feed (architecture § 12.1; D19), adapted from the
// read-and-listen app's "Picked for You" (`lib/recommend.ts`, 2026-10-08):
// which series a viewer is likely to want next, from what they said (their
// tastes) and what they did (the series they follow and what they watched).
// No React, no hooks, no JSX (AGENTS.md § lib/). Tested in
// `lib/feed/__tests__/rank.test.ts`.
//
// It runs on the phone over data the app already holds, so it is instant and
// works offline: no table, no migration, no server. The weights are starting
// values, tuned once real viewing exists (§ 12.1 rule 5). D24's Picked for You
// and D20's end card rank on the same scores; D21 puts the resume card first.
import { titleCase } from "@/lib/format";
import { parseSeriesTags, type SeriesRow, type SeriesTag } from "@/types/series";

/** The columns the ranking reads from a series. */
export type RankableSeries = Pick<SeriesRow, "id" | "title" | "tags" | "feature_rank" | "published_at">;

/** What the viewer did with one series (D21's progress rows, folded per series). */
export type SeriesHistory = {
  seriesId: string;
  /** Episodes finished: more of them, a stronger signal. */
  episodesFinished: number;
  /** The series' last episode is finished: it is never offered again (rule 2). */
  finished: boolean;
  /** When the viewer last watched it (the server's `updated_at`). */
  lastWatchedAt: string;
};

/** Everything the ranking knows about the viewer. */
export type FeedSignals = {
  /** Tag ids, as `viewer_profiles.taste_tag_ids` holds them (D25). */
  tastes: readonly string[];
  /** Series ids the viewer follows (D22). */
  follows: readonly string[];
  history: readonly SeriesHistory[];
  /** Epoch milliseconds: passed in, so a test can fix the time. */
  now: number;
};

/** Nothing known yet: the order with no history (D19, until D21, D22 and D25). */
export const NO_SIGNALS: Omit<FeedSignals, "now"> = { tastes: [], follows: [], history: [] };

/** Why a series is where it is (rule 4): a taste, or a series finished. Null: no interest, the editorial order. */
export type FeedReason = { kind: "taste"; label: string } | { kind: "finished"; title: string };

/** The reason's word in `feed_card_viewed` (architecture § 13.2); D21 adds `resume`. */
export type FeedReasonWord = "taste" | "finished" | "featured";

export type RankedSeries<T> = { series: T; reason: FeedReason | null };

/** How much one thing says about a viewer's taste: `recommend.ts`'s weights. */
const WEIGHT = { taste: 2, follow: 3, watched: 2, finished: 3 } as const;
/** A habit counts half as much for each 30 days since, but never less than a quarter. */
const HALF_LIFE_DAYS = 30;
const DECAY_FLOOR = 0.25;
/** A series watched to its fifth finished episode says as much as it will; one episode says a fifth. */
const EPISODES_FOR_FULL_WEIGHT = 5;
/** Of the first five, no tag fills more than two places (rule 3). */
const FRONT_ROW = 5;
const MAX_PER_TAG_IN_FRONT = 2;

const DAY_MS = 24 * 60 * 60 * 1000;

function decay(at: string, now: number): number {
  const time = Date.parse(at);
  if (Number.isNaN(time)) return 1;
  const days = Math.max(0, now - time) / DAY_MS;
  return Math.max(DECAY_FLOOR, 0.5 ** (days / HALF_LIFE_DAYS));
}

/** What said something about a tag. Only a taste or a finished series can be the reason shown. */
type Source = { kind: "taste" } | { kind: "finished"; title: string } | { kind: "follow" | "watched" };

/** A tag's total weight, and the one thing that said the most about it. */
type Interest = { weight: number; strongest: number; source: Source };

function addInterest(interests: Map<string, Interest>, tagIds: readonly string[], weight: number, source: Source) {
  if (weight <= 0) return;
  for (const tagId of tagIds) {
    const interest = interests.get(tagId);
    if (interest === undefined) {
      interests.set(tagId, { weight, strongest: weight, source });
      continue;
    }
    interest.weight += weight;
    if (weight > interest.strongest) {
      interest.strongest = weight;
      interest.source = source;
    }
  }
}

/**
 * The editorial order, for series the viewer has shown no interest in and as
 * the tie-break between equal scores: `feature_rank` lowest first with the
 * unranked last, then the newest `published_at`, then the id, so the order
 * never shuffles between two builds.
 */
function editorialOrder(a: RankableSeries, b: RankableSeries): number {
  const rankA = a.feature_rank ?? Infinity;
  const rankB = b.feature_rank ?? Infinity;
  if (rankA !== rankB) return rankA < rankB ? -1 : 1;
  const timeA = Date.parse(a.published_at ?? "");
  const timeB = Date.parse(b.published_at ?? "");
  const publishedA = Number.isNaN(timeA) ? -Infinity : timeA;
  const publishedB = Number.isNaN(timeB) ? -Infinity : timeB;
  if (publishedA !== publishedB) return publishedA > publishedB ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

type Scored<T> = { series: T; tags: SeriesTag[]; score: number; lead: string | null; reason: FeedReason | null };

/**
 * The feed's order, best first, each series with the reason it is there. A
 * series the viewer finished is never offered (rule 2).
 *
 * Score, per series: the viewer's weight for each tag it carries (the top tag
 * counts 1), over the square root of its tag count, so a series that matches
 * two of the viewer's tags beats one that matches one, and a long tag list
 * doesn't win by sheer length. Series with no interest follow, in the
 * editorial order (`feature_rank`, then the newest, then the id). Then a
 * variety pass: no tag fills more than two of the first five places (rule 3).
 */
export function rankSeries<T extends RankableSeries>(series: readonly T[], signals: FeedSignals): RankedSeries<T>[] {
  const byId = new Map<string, { series: T; tags: SeriesTag[] }>();
  for (const entry of series) if (entry.id) byId.set(entry.id, { series: entry, tags: parseSeriesTags(entry.tags) });

  const interests = new Map<string, Interest>();
  const finished = new Set<string>();

  addInterest(interests, signals.tastes, WEIGHT.taste, { kind: "taste" });
  for (const seriesId of signals.follows) {
    const known = byId.get(seriesId);
    if (known !== undefined) addInterest(interests, known.tags.map((tag) => tag.id), WEIGHT.follow, { kind: "follow" });
  }
  for (const item of signals.history) {
    const known = byId.get(item.seriesId);
    if (known === undefined) continue;
    const tagIds = known.tags.map((tag) => tag.id);
    const fade = decay(item.lastWatchedAt, signals.now);
    if (item.finished) {
      finished.add(item.seriesId);
      addInterest(interests, tagIds, WEIGHT.finished * fade, { kind: "finished", title: known.series.title ?? "" });
      continue;
    }
    const watched = Math.min(Math.max(item.episodesFinished, 0), EPISODES_FOR_FULL_WEIGHT) / EPISODES_FOR_FULL_WEIGHT;
    addInterest(interests, tagIds, WEIGHT.watched * watched * fade, { kind: "watched" });
  }

  const strongest = Math.max(0, ...Array.from(interests.values(), (interest) => interest.weight));

  const scored: Scored<T>[] = [];
  for (const { series: entry, tags } of byId.values()) {
    if (finished.has(entry.id)) continue;

    let score = 0;
    let lead: { tag: SeriesTag; weight: number } | null = null;
    for (const tag of tags) {
      const interest = interests.get(tag.id);
      if (interest === undefined) continue;
      const weight = interest.weight / strongest;
      score += weight;
      if (lead === null || weight > lead.weight) lead = { tag, weight };
    }
    score /= Math.sqrt(Math.max(1, tags.length));

    scored.push({
      series: entry,
      tags,
      score,
      // The tag the series is there for; with no interest, its main tag.
      lead: lead?.tag.id ?? tags[0]?.id ?? null,
      reason: lead === null ? null : reasonFor(lead.tag, interests.get(lead.tag.id)),
    });
  }

  // Best first, then the editorial order, so the order never shuffles.
  scored.sort((a, b) => b.score - a.score || editorialOrder(a.series, b.series));

  const ranked: RankedSeries<T>[] = [];
  const perTag = new Map<string, number>();
  const pool = [...scored];
  while (pool.length > 0) {
    let index = 0;
    if (ranked.length < FRONT_ROW) {
      const free = pool.findIndex((entry) => entry.lead === null || (perTag.get(entry.lead) ?? 0) < MAX_PER_TAG_IN_FRONT);
      if (free !== -1) index = free;
    }
    const [next] = pool.splice(index, 1);
    if (next === undefined) break;
    if (next.lead !== null) perTag.set(next.lead, (perTag.get(next.lead) ?? 0) + 1);
    ranked.push({ series: next.series, reason: next.reason });
  }
  return ranked;
}

/**
 * The thing that said the most about this tag, when it can be shown: a series
 * the viewer finished, or their own taste for it. A follow or a partial watch
 * weighs, but names nothing: then the taste, if the tag is one, else none.
 */
function reasonFor(tag: SeriesTag, interest: Interest | undefined): FeedReason | null {
  if (interest === undefined) return null;
  if (interest.source.kind === "finished") return { kind: "finished", title: interest.source.title };
  if (interest.source.kind === "taste") return { kind: "taste", label: tag.label };
  return null;
}

/** The caption under a card on Discover (D24). Watch shows none (design § 10.2). */
export function reasonText(reason: FeedReason): string {
  switch (reason.kind) {
    case "taste":
      return `Because you like ${reason.label}`;
    case "finished":
      return `Because you finished ${titleCase(reason.title)}`;
  }
}

/** The reason as `feed_card_viewed` sends it: a fixed word, never a label or a title. */
export function reasonWord(reason: FeedReason | null): FeedReasonWord {
  return reason === null ? "featured" : reason.kind;
}
