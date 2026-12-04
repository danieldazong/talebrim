// The player engine's pure rules (architecture § 7.2, § 7.3, § 6.6, § 6.10;
// D18). No React, no hooks, no JSX (AGENTS.md § lib/), and no player: each
// rule is tested without a native module (`lib/video/__tests__/rules.test.ts`).
// The shape of the retired `lib/audio/rules.ts`. D20 adds the next episode,
// the countdown and the end card.
import type { BufferOptions } from "expo-video";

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
