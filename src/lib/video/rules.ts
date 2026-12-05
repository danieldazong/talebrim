// The player engine's pure rules (architecture § 7.2, § 7.3, § 6.6, § 6.10;
// D18). No React, no hooks, no JSX (AGENTS.md § lib/), and no player: each
// rule is tested without a native module (`lib/video/__tests__/rules.test.ts`).
// The shape of the retired `lib/audio/rules.ts`. D20 added the next episode,
// the countdown, the Episodes sheet's tiles and ranges, and the end card's picks.
import type { BufferOptions } from "expo-video";

import { PLAN_NAME } from "@/constants/plan";
import { rankSeries, type FeedSignals, type RankableSeries, type RankedSeries, type SeriesHistory } from "@/lib/feed/rank";

/** The pool's three jobs around the card on screen (§ 7.2). */
export type PoolRole = "previous" | "current" | "next";

/** Every role, the one on screen first: it is served first. */
export const POOL_ROLES: readonly PoolRole[] = ["current", "next", "previous"];

/**
 * The index of the item each role holds while `active` is on screen in a list
 * of `length` items: the item on screen and its neighbours, null past either
 * end.
 */
export function roleIndices(active: number, length: number): Record<PoolRole, number | null> {
  const at = (index: number) => (Number.isInteger(index) && index >= 0 && index < length ? index : null);
  return { previous: at(active - 1), current: at(active), next: at(active + 1) };
}

/**
 * Which player (0, 1 or 2) serves each role. A player keeps the item it holds
 * whenever a role still wants it, so moving forward or back only rotates the
 * roles, and no player reloads what it already holds (§ 7.2). The roles left
 * over take the players left over, which load their new items.
 *
 * Always a permutation: each player serves exactly one role, so one player is
 * never handed to two views. Expo's page: a player mounted in two
 * `VideoView`s on Android "will not work".
 *
 * `held` is the key each player holds now (null: nothing); `wanted`, the key
 * each role should hold (null: nothing there).
 */
export function assignPlayers(
  held: readonly (string | null)[],
  wanted: Readonly<Record<PoolRole, string | null>>,
): Record<PoolRole, number> {
  if (held.length !== POOL_ROLES.length) throw new Error("The pool has three players");
  const free = held.map((_, player) => player);
  const take = (player: number): number => free.splice(free.indexOf(player), 1)[0];

  const keepers = new Map<PoolRole, number>();
  for (const role of POOL_ROLES) {
    const key = wanted[role];
    const keeper = free.find((player) => key !== null && held[player] === key);
    if (keeper !== undefined) keepers.set(role, take(keeper));
  }
  // The rest, the role on screen first.
  const playerFor = (role: PoolRole): number => keepers.get(role) ?? take(free[0]);
  const current = playerFor("current");
  const next = playerFor("next");
  const previous = playerFor("previous");
  return { previous, current, next };
}

/** Seconds buffered ahead (*proposed*; the lab shows what they give). */
const FORWARD_BUFFER_SECONDS = {
  /** The player on screen: enough to ride out a weak network. */
  current: { normal: 30, dataSaver: 10 },
  /** A preloaded neighbour: "a few seconds" (§ 7.3), for a first frame at once. */
  preload: { normal: 5, dataSaver: 2 },
} as const;

/** Android's buffer needed to start or resume (its default), never above the forward buffer. */
const MIN_BUFFER_FOR_PLAYBACK_SECONDS = 2;

/**
 * A role's buffer settings, given as a whole object: `expo-video` takes no
 * single field. The player on screen buffers more, a preloaded one a few
 * seconds, and the data saver shortens both (§ 6.10, § 7.3).
 */
export function bufferOptionsFor(role: PoolRole, dataSaver: boolean): BufferOptions {
  const ahead = FORWARD_BUFFER_SECONDS[role === "current" ? "current" : "preload"];
  // TODO(settings): D29 settles the data saver's quality cap. SDK 57's
  // `expo-video` can't choose a video track or cap the bitrate (`videoTrack`
  // is read-only), so it is likely a Cloudflare URL option `playback` builds
  // (§ 6.10). This page passes the setting to the buffers only.
  const seconds = dataSaver ? ahead.dataSaver : ahead.normal;
  return {
    preferredForwardBufferDuration: seconds,
    waitsToMinimizeStalling: true,
    minBufferForPlayback: Math.min(MIN_BUFFER_FOR_PLAYBACK_SECONDS, seconds),
  };
}

/** A cached playback URL is handed out until this long before it expires (§ 6.6, rule 4). */
export const URL_REFRESH_MARGIN_MS = 10 * 60 * 1000;

/**
 * Whether a URL that expires at `expiresAt` (epoch ms) must be asked for again
 * at `now`: from 10 minutes before its expiry, or when either time isn't one.
 */
export function needsFreshUrl(expiresAt: number, now: number): boolean {
  return !(now < expiresAt - URL_REFRESH_MARGIN_MS);
}

/**
 * An episode counts as finished from this share of its length (architecture
 * § 13.2): `episode_finished` (D19), D21's progress writer. One home: D21
 * imports it, never a second copy.
 */
export const FINISHED_AT = 0.9;

/**
 * Whether `positionSeconds` into an episode `durationSeconds` long counts as
 * finished: at 90% or past it. False for a duration nobody measured, or any
 * number that isn't one.
 */
export function isFinished(positionSeconds: number, durationSeconds: number | null): boolean {
  if (durationSeconds === null || !Number.isFinite(durationSeconds) || durationSeconds <= 0) return false;
  if (!Number.isFinite(positionSeconds)) return false;
  return positionSeconds / durationSeconds >= FINISHED_AT;
}

/**
 * The `playback` answers a screen keeps when its viewer changes (a guest
 * signing in at a lock, D20 step 16): the free episodes', which serve anyone.
 * Every other answer was given to another viewer: a closed one (`locked`,
 * `unavailable`) may open for this one, and an open one must not serve them,
 * so each goes, and the screen asks for its page again. A failure goes too.
 * The same object comes back when nothing goes, so nothing re-renders.
 */
export function forNewViewer<T extends { status: string }>(
  answers: Record<string, T | "failed">,
): Record<string, T | "failed"> {
  const kept = Object.entries(answers).filter(([, entry]) => entry !== "failed" && entry.status === "free");
  return kept.length === Object.keys(answers).length ? answers : Object.fromEntries(kept);
}

/** Fresh sources one load gets after a player error, before its error state (§ 6.6, item 5). */
export const PLAYER_ERROR_REFRESHES = 1;

/**
 * What a player error leads to: one fresh `playback` call, loaded at the same
 * second (iOS doesn't tell a refused segment from other failures reliably),
 * then the screen's error state with Try again (§ 7.8).
 */
export function playerErrorAction(refreshesUsed: number): "refresh" | "fail" {
  return refreshesUsed < PLAYER_ERROR_REFRESHES ? "refresh" : "fail";
}

// ---------------------------------------------------------------------------
// The series player, the Episodes sheet and auto-advance (D20; architecture
// § 4.2, § 7.3, § 7.5; design § 6.1, § 6.2, § 10.5). Pure, like the rest: the
// screens pass in what they hold and draw what comes back.

/** An episode as these rules read it: the catalogue's row, or any row with the column. */
type NumberedEpisode = { number: number | null };

/** An episode's id and its catalogue `access` (`free` or `locked`). */
type AccessEpisode = { id: string; access: string | null };

/**
 * The live episode with the next higher number after `number`, or null when
 * none follows. Never `number + 1`: numbers can skip (an episode taken down,
 * or one not yet published). A row with no number is skipped.
 */
export function nextEpisode<T extends NumberedEpisode>(episodes: readonly T[], number: number): T | null {
  let next: T | null = null;
  for (const episode of episodes) {
    const candidate = episode.number;
    if (candidate === null || !Number.isFinite(candidate) || candidate <= number) continue;
    if (next === null || next.number === null || candidate < next.number) next = episode;
  }
  return next;
}

/** What follows an episode's end (architecture § 4.2 step 5, § 7.5 step 4; design § 6.1). */
export type AfterEpisode = "countdown" | "locked" | "waiting" | "end_complete" | "end_ongoing";

export type AfterEpisodeInputs = {
  /** `nextEpisode()`'s answer: null when no live episode follows. */
  next: NumberedEpisode | null;
  /**
   * The next is locked to this viewer: its `playback` status when the app has
   * one, else the display rule (`isOpen()`). The server decides at play time.
   */
  nextLocked: boolean;
  /** The `autoplayNext` setting. */
  autoplay: boolean;
  /** The series' `release_status`: `ongoing` or `complete`. */
  releaseStatus: string | null;
};

/**
 * What the chapter card does when an episode ends: `countdown` into the next;
 * `locked`, the lock in the ring's place and the lock moment; `waiting`,
 * Replay and Next with autoplay off; or the end card, `end_complete` or
 * `end_ongoing` by the series' release status. A locked next shows its lock
 * whatever autoplay says: the viewer can't play on without it. A status that
 * isn't `ongoing` promises no new episodes (§ 12.2: nothing that isn't true).
 */
export function afterEpisode({ next, nextLocked, autoplay, releaseStatus }: AfterEpisodeInputs): AfterEpisode {
  if (next === null) return releaseStatus === "ongoing" ? "end_ongoing" : "end_complete";
  if (nextLocked) return "locked";
  if (!autoplay) return "waiting";
  return "countdown";
}

/** The chapter card's countdown (design § 6.2, `countdown`): 3 seconds, linear. */
export const COUNTDOWN_MS = 3000;

/** The numbers it shows: 3, 2, 1. */
const COUNTDOWN_STEPS = COUNTDOWN_MS / 1000;

export type Countdown = {
  /** The number shown: 3, 2 or 1; 0 means play now. */
  number: number;
  /** When the number next changes, on the readings' own clock; null once it is 0. */
  changesAt: number | null;
};

/**
 * Where a countdown started at `startedAt` stands at `now`, both readings of
 * one monotonic clock (`performance.now()`): the number shown and the moment
 * it next changes, from the same two readings and the same arithmetic, so the
 * words and the timer never disagree and no number is left standing. (The
 * reader app's bug: its words came from a clock read when the sheet mounted,
 * its timer from a fresher one.) Each number stands until its whole second has
 * run: 3 until 1 s, 2 until 2 s, 1 until 3 s, then 0. A reading that isn't a
 * number stands at 3 with no timer: nothing plays unbidden.
 */
export function countdownAt(startedAt: number, now: number): Countdown {
  if (!Number.isFinite(startedAt) || !Number.isFinite(now)) return { number: COUNTDOWN_STEPS, changesAt: null };
  let passed = 0;
  for (let step = 1; step <= COUNTDOWN_STEPS; step += 1) if (now >= startedAt + step * 1000) passed = step;
  return {
    number: COUNTDOWN_STEPS - passed,
    changesAt: passed < COUNTDOWN_STEPS ? startedAt + (passed + 1) * 1000 : null,
  };
}

/** The Episodes sheet's ranges hold this many numbers each (design § 10.5). */
export const RANGE_SIZE = 30;

export type EpisodeRange = { from: number; to: number; label: string };

/**
 * The sheet's ranges, thirty by number ("1–30", "31–60", "61–66", with en
 * dashes), the last ending at the highest live number; a range with no live
 * episode in it is left out; none for thirty or fewer, which is one grid. A
 * range of one number is that number ("31").
 */
export function episodeRanges(numbers: readonly (number | null)[]): EpisodeRange[] {
  const live: number[] = [];
  let highest = 0;
  for (const number of numbers) {
    if (number === null || !Number.isInteger(number) || number < 1) continue;
    live.push(number);
    if (number > highest) highest = number;
  }
  if (highest <= RANGE_SIZE) return [];
  const ranges: EpisodeRange[] = [];
  for (let from = 1; from <= highest; from += RANGE_SIZE) {
    const to = Math.min(from + RANGE_SIZE - 1, highest);
    if (!live.some((number) => number >= from && number <= to)) continue;
    ranges.push({ from, to, label: from === to ? `${from}` : `${from}–${to}` });
  }
  return ranges;
}

/** The index of the range holding `number`; 0, the first, when none does. */
export function rangeIndexOf(ranges: readonly EpisodeRange[], number: number | null): number {
  if (number === null) return 0;
  const index = ranges.findIndex((range) => number >= range.from && number <= range.to);
  return index === -1 ? 0 : index;
}

/** What the sheet knows about the viewer, for the tiles (design § 10.5). */
export type TileInputs = {
  /** The episode on screen, playing now. */
  playingId: string | null;
  /** The viewer's own `episode_unlocks` rows for the series, by episode id. */
  unlockedIds: ReadonlySet<string>;
  /** An active Talebrim Unlimited plan. */
  member: boolean;
  /** TODO(progress): D21 fills these from `watch_progress`; empty until then. */
  watchedIds: ReadonlySet<string>;
  /** TODO(progress): episodes live since the viewer last watched the series (D21); empty until then. */
  newIds: ReadonlySet<string>;
};

/**
 * The display rule: whether the episode is open to this viewer before
 * `playback` is asked, from its catalogue `access`, their unlock rows and
 * their plan. The server decides at play time (`can_watch_episode()`, through
 * `playback`).
 */
export function isOpen(episode: AccessEpisode, inputs: Pick<TileInputs, "unlockedIds" | "member">): boolean {
  return episode.access === "free" || inputs.member || inputs.unlockedIds.has(episode.id);
}

export type TileState = "playing" | "locked" | "watched" | "unlocked" | "free";

export type Tile = { state: TileState; isNew: boolean };

/**
 * One state for a tile, in this order: `playing`, `locked`, `watched`,
 * `unlocked` (open to this viewer by a row or the plan, where others see a
 * lock), `free`. `isNew` is added on top, never with `watched`.
 */
export function tileState(episode: AccessEpisode, inputs: TileInputs): Tile {
  let state: TileState;
  if (inputs.playingId === episode.id) state = "playing";
  else if (!isOpen(episode, inputs)) state = "locked";
  else if (inputs.watchedIds.has(episode.id)) state = "watched";
  else if (episode.access !== "free") state = "unlocked";
  else state = "free";
  return { state, isNew: state !== "watched" && inputs.newIds.has(episode.id) };
}

/** The tile's word in `episode_picked` (architecture § 13.2). */
export type EpisodeAccessWord = "free" | "unlocked" | "member" | "locked";

/** How the episode is open to this viewer, as `episode_picked` says it: free, their own unlock, their plan, or not. */
export function episodeAccessWord(episode: AccessEpisode, inputs: Pick<TileInputs, "unlockedIds" | "member">): EpisodeAccessWord {
  if (episode.access === "free") return "free";
  if (inputs.unlockedIds.has(episode.id)) return "unlocked";
  if (inputs.member) return "member";
  return "locked";
}

/**
 * The sheet's one sentence under the title (design § 10.5, § 11.3), counted
 * from the live rows so it is exact (architecture § 12.2): "66 episodes. The
 * first 12 are free." only when the free episodes are exactly the first twelve
 * live ones; "66 episodes. The first is free."; "66 episodes. 12 are free."
 * when they aren't the first; "66 episodes. All free."; "66 episodes." with
 * none; "66 episodes. All open with Talebrim Unlimited." for a member;
 * "1 episode."; and "No episodes yet." with no live row.
 */
export function episodesLine(episodes: readonly (NumberedEpisode & { access: string | null })[], member: boolean): string {
  const count = episodes.length;
  if (count === 0) return "No episodes yet.";
  const counted = count === 1 ? "1 episode." : `${count} episodes.`;
  if (member) return `${counted} All open with ${PLAN_NAME}.`;
  const free = episodes.filter((episode) => episode.access === "free").length;
  if (free === 0) return counted;
  if (free === count) return `${counted} All free.`;
  const byNumber = [...episodes].sort((a, b) => (a.number ?? Infinity) - (b.number ?? Infinity));
  const firstAreFree = byNumber.slice(0, free).every((episode) => episode.access === "free");
  if (firstAreFree) return free === 1 ? `${counted} The first is free.` : `${counted} The first ${free} are free.`;
  return free === 1 ? `${counted} 1 is free.` : `${counted} ${free} are free.`;
}

/** The end card offers this many series (design § 6.1). */
/** The speeds More offers (D20, Part D, step 17; *proposed*), the normal one among them. */
export const PLAYER_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

export const END_CARD_PICKS = 2;

/**
 * The end card's Picked for You (architecture § 7.5 step 4): D19's
 * `rankSeries()` with this series in the history as finished, so it is never
 * offered and a pick that shares its tags carries "Because you finished
 * {Title}" (`reasonText()`); the first two. TODO(progress): the viewer's other
 * finished series come with D21's progress, through `signals.history`.
 */
export function endCardPicks<T extends RankableSeries>(
  series: readonly T[],
  signals: Omit<FeedSignals, "now">,
  seriesId: string,
  now: number = Date.now(),
): RankedSeries<T>[] {
  const finishedAt = Number.isFinite(now) ? new Date(now).toISOString() : "";
  const history: SeriesHistory[] = [
    ...signals.history.filter((item) => item.seriesId !== seriesId),
    { seriesId, episodesFinished: 0, finished: true, lastWatchedAt: finishedAt },
  ];
  return rankSeries(series, { ...signals, history, now }).slice(0, END_CARD_PICKS);
}
