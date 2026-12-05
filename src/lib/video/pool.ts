// The three-player pool (architecture § 7.2, § 7.3; D18): previous, current
// and next, around the card on screen. No React, no hooks, no JSX (AGENTS.md
// § lib/), so listeners are added with `addListener` and removed by hand.
//
// - Three players from `createVideoPlayer(null)`, made when a screen first
//   holds the pool (`hooks/use-player-pool.ts`) and released with
//   `release()` when none does, and first at sign-out (`releasePool()`,
//   § 8.8). Expo's page: it is "your responsibility to call the release()
//   method".
// - Sources go in with `replaceAsync` only: `replace` "can block" iOS's UI
//   thread and "will be deprecated".
// - Moving forward or back rotates the roles (`assignPlayers()`): no player
//   reloads what it already holds, and each serves one role, so a player is
//   never handed to two views.
// - Only `current` is unmuted and plays, so one player is ever heard (design
//   § 12.1, item 14). Its neighbours buffer a few seconds, paused and muted.
// - `doNotMix`: playing pauses another app's sound, and another app's pauses
//   ours. `keepScreenOnWhilePlaying` keeps the screen awake while one plays.
// - A player error gets one fresh source, loaded at the same second; a second
//   error is the screen's error state. With no network, the fresh source waits
//   for `onlineManager` (§ 6.6, item 5; § 7.8).
// - One owner (D20, Part B): every hold names its screen, the newest hold owns
//   the pool, and a driving call from any other screen does nothing. Letting
//   go gives the pool back to the hold before, with that screen's own speed.
import { onlineManager } from "@tanstack/react-query";
import { createVideoPlayer, type VideoPlayer, type VideoPlayerStatus, type VideoSource } from "expo-video";
import { AppState, type NativeEventSubscription } from "react-native";

import {
  beginQuality,
  recordFirstFrame,
  recordStatus,
  recordTime,
  summarizeQuality,
  type QualityRecord,
  type QualitySummary,
} from "@/lib/video/quality";
import { assignPlayers, bufferOptionsFor, playerErrorAction, POOL_ROLES, roleIndices, type PoolRole } from "@/lib/video/rules";
import { usePlayerSettingsStore } from "@/store/player-settings-store";

/** One item the pool can play. */
export type PoolItem = {
  /** Its name in the pool: an episode id, or one of the lab's entries. */
  key: string;
  source: VideoSource;
  /**
   * A fresh source after a player error: for an episode, one fresh `playback`
   * call (`refreshPlayback()`). Null when there is nothing to play.
   */
  refresh: () => Promise<VideoSource | null>;
};

/** The screens that hold the pool (D20, Part B): the newest hold owns it. */
export type PoolOwner = "watch" | "series" | "head-start" | "lab";

/** What a screen draws from the pool. */
export type PoolSnapshot = {
  /** Each role's player; null for every role while no screen holds the pool. */
  readonly players: Readonly<Record<PoolRole, VideoPlayer | null>>;
  /** The key of the item each role holds. */
  readonly keys: Readonly<Record<PoolRole, string | null>>;
  /** The item on screen failed again after its fresh source: the screen's error state. */
  readonly failed: boolean;
  /** The screen whose calls the pool follows; null while no screen holds it. */
  readonly owner: PoolOwner | null;
};

/** One player as the owner's lab shows it (`app/player-lab.tsx`). */
export type PlayerReading = {
  role: PoolRole;
  key: string | null;
  player: VideoPlayer;
  status: VideoPlayerStatus;
  refreshes: number;
  failed: boolean;
};

type Slot = {
  readonly player: VideoPlayer;
  readonly subscriptions: { remove: () => void }[];
  item: PoolItem | null;
  /** Bumped by each load: work begun for an older one stops when it sees the change. */
  load: number;
  /** The load's `replaceAsync` has finished. */
  loaded: boolean;
  status: VideoPlayerStatus;
  /** Fresh sources this load has had. */
  refreshes: number;
  /** The load a recovery is under way for. */
  recovering: number | null;
  failed: boolean;
  /** Where the picture was: a fresh source resumes here. */
  lastTime: number;
  /** Ends a recovery's wait for a connection. */
  stopWaiting: (() => void) | null;
  /** Measured while the slot is current. */
  quality: QualityRecord | null;
};

/** A screen's hold on the pool, and the speed it chose for its visit (Part B, step 4). */
type Hold = { readonly owner: PoolOwner; speed: number };

/** How often the player on screen reports its time: a fresh source resumes within the same second. */
const TIME_UPDATE_SECONDS = 0.5;
/** Within this many seconds of its end, an item has finished (§ 7.7): on screen again, it starts over. */
const END_MARGIN_SECONDS = 0.5;

/** Normal speed: every hold starts at it, and a neighbour always has it. */
const NORMAL_SPEED = 1;

const NO_ROLES: Readonly<Record<PoolRole, null>> = { previous: null, current: null, next: null };
const RELEASED: PoolSnapshot = { players: NO_ROLES, keys: NO_ROLES, failed: false, owner: null };

let slots: Slot[] | null = null;
let roles: Record<PoolRole, number> = { current: 0, next: 1, previous: 2 };
/** The holds in the order taken: the last owns the pool. */
let holds: Hold[] = [];
/** Bumped by each release: a hold taken before it has nothing left to let go of. */
let epoch = 0;
/** The screen wants the item on screen playing. */
let playing = false;
let stopSettings: (() => void) | null = null;
let appStateSubscription: NativeEventSubscription | null = null;
let snapshot: PoolSnapshot = RELEASED;
const listeners = new Set<() => void>();
/** The numbers of each item that left the screen, for the lab. */
const measured = new Map<string, QualitySummary>();

/** The hold that owns the pool now. */
function ownerHold(): Hold | null {
  return holds[holds.length - 1] ?? null;
}

/** Whether a call from `owner` is followed: the newest hold's, and no other's. */
function owns(owner: PoolOwner): boolean {
  return slots !== null && ownerHold()?.owner === owner;
}

/**
 * Holds the pool for a screen, making the three players on the first hold.
 * The newest hold owns the pool: its screen's calls drive the players, and
 * every other screen's are ignored (Part B, step 3). The answer lets go: the
 * pool goes back to the hold before, at that screen's own speed, and the last
 * to let go releases the players.
 */
export function holdPool(owner: PoolOwner): () => void {
  const hold: Hold = { owner, speed: NORMAL_SPEED };
  holds.push(hold);
  if (slots === null) open();
  else {
    applyRoles();
    publish();
  }
  const heldIn = epoch;
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    // Released meanwhile, at a sign-out: nothing left to let go of.
    if (heldIn !== epoch) return;
    const index = holds.indexOf(hold);
    if (index !== -1) holds.splice(index, 1);
    if (holds.length === 0) {
      releasePool();
      return;
    }
    // Given back to the hold before: its own speed, not 1 (Watch's is 1, the player's is its visit's).
    applyRoles();
    publish();
  };
}

/**
 * Stops and releases the three players: when no screen holds the pool, and
 * first at sign-out (architecture § 8.8, `hooks/use-sign-out.ts`).
 */
export function releasePool(): void {
  if (slots === null) return;
  const released = slots;
  slots = null;
  holds = [];
  epoch += 1;
  playing = false;
  stopSettings?.();
  stopSettings = null;
  appStateSubscription?.remove();
  appStateSubscription = null;
  for (const slot of released) {
    finishQuality(slot);
    slot.load += 1;
    slot.stopWaiting?.();
    for (const subscription of slot.subscriptions) subscription.remove();
    slot.player.release();
  }
  measured.clear();
  publish();
}

export function subscribePool(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getPoolSnapshot(): PoolSnapshot {
  return snapshot;
}

/**
 * Puts `items[active]` on screen and its neighbours either side. A player
 * that already holds one of the three keeps it; the others load theirs. A
 * null item is a place whose source isn't known yet (the feed is still
 * asking `playback`): its player holds nothing until it is. Only the owner's
 * call is followed.
 */
export function showItems(owner: PoolOwner, items: readonly (PoolItem | null)[], active: number): void {
  if (!owns(owner) || slots === null) return;
  const pool = slots;
  const indices = roleIndices(active, items.length);
  const wanted = (role: PoolRole): PoolItem | null => {
    const index = indices[role];
    return index === null ? null : (items[index] ?? null);
  };
  const before = pool[roles.current];
  const beforeKey = before.item?.key ?? null;

  roles = assignPlayers(
    pool.map((slot) => slot.item?.key ?? null),
    { previous: wanted("previous")?.key ?? null, current: wanted("current")?.key ?? null, next: wanted("next")?.key ?? null },
  );
  const after = pool[roles.current];
  const moved = after !== before || (wanted("current")?.key ?? null) !== beforeKey;
  if (moved) finishQuality(before);

  // Before the loads, so each new item starts with its role's buffer.
  applyRoles();
  for (const role of POOL_ROLES) {
    const slot = pool[roles[role]];
    const item = wanted(role);
    if ((slot.item?.key ?? null) !== (item?.key ?? null)) void load(slot, item);
    // The same item: never reloaded, but its newest way to a fresh source is kept.
    else if (item !== null) slot.item = item;
  }

  if (moved) after.quality = after.item === null ? null : beginQuality(Date.now());
  playIfCurrent(after);
  publish();
}

/** Plays or pauses the item on screen; an item still loading plays once it has. The owner's call only. */
export function setPlaying(owner: PoolOwner, play: boolean): void {
  if (!owns(owner) || slots === null) return;
  playing = play;
  const current = slots[roles.current];
  if (play) playIfCurrent(current);
  else current.player.pause();
}

/**
 * The speed of the item on screen, kept for the owner's visit: each new player
 * on screen gets it (`applyRoles()`), and a hold's end gives the screen before
 * its own speed back (Part B, step 4). `preservesPitch` is on by default:
 * voices keep their pitch. A speed that isn't one is ignored.
 */
export function setPlaybackRate(owner: PoolOwner, rate: number): void {
  const hold = ownerHold();
  if (!owns(owner) || slots === null || hold === null) return;
  if (!Number.isFinite(rate) || rate <= 0) return;
  hold.speed = rate;
  applySpeed(slots[roles.current], rate);
}

/**
 * Moves the item on screen to `seconds`: the progress line's scrub (D19). A
 * fresh source after an error resumes from here. Nothing while the item still
 * loads or has failed, and nothing for a time that isn't one.
 */
export function seekCurrent(owner: PoolOwner, seconds: number): void {
  if (!owns(owner) || slots === null) return;
  const current = slots[roles.current];
  if (!current.loaded || current.failed || current.item === null) return;
  if (!Number.isFinite(seconds) || seconds < 0) return;
  current.player.currentTime = seconds;
  current.lastTime = seconds;
}

/** A tap on an episode that has ended: from its start, playing (D19; § 7.7). */
export function replayCurrent(owner: PoolOwner): void {
  seekCurrent(owner, 0);
  setPlaying(owner, true);
}

/** The view's `onFirstFrameRender`: the end of time to first frame. */
export function firstFrameRendered(player: VideoPlayer): void {
  if (slots === null) return;
  const current = slots[roles.current];
  if (current.player === player && current.quality !== null) {
    current.quality = recordFirstFrame(current.quality, Date.now());
  }
}

/**
 * One fresh source for the item on screen, at the same second, through the
 * path a player error takes: Try again from the error state, or the lab's
 * forced refresh.
 */
export function refreshCurrent(owner: PoolOwner): void {
  if (!owns(owner) || slots === null) return;
  const current = slots[roles.current];
  current.failed = false;
  current.refreshes = 0;
  publish();
  void recover(current, current.load);
}

/** The three players as they are now: for the owner's lab. */
export function readPool(): PlayerReading[] {
  if (slots === null) return [];
  const pool = slots;
  return POOL_ROLES.map((role) => {
    const slot = pool[roles[role]];
    return {
      role,
      key: slot.item?.key ?? null,
      player: slot.player,
      status: slot.status,
      refreshes: slot.refreshes,
      failed: slot.failed,
    };
  });
}

/** An item's numbers: live while it is on screen, else from when it left. */
export function qualityOf(key: string): QualitySummary | null {
  const current = slots?.[roles.current];
  if (current?.item?.key === key && current.quality !== null) return summarizeQuality(current.quality, Date.now());
  return measured.get(key) ?? null;
}

function open(): void {
  slots = [createSlot(), createSlot(), createSlot()];
  roles = { current: 0, next: 1, previous: 2 };
  playing = false;
  // The data saver reaches the buffers at once (§ 6.10).
  stopSettings = usePlayerSettingsStore.subscribe((state, previous) => {
    if (state.dataSaver !== previous.dataSaver) applyRoles();
  });
  // Leaving the app pauses the item on screen, unless picture-in-picture
  // carries it on (§ 7.6: `expo-video` pauses it natively). Coming back, it
  // plays on from where it stopped while the screen still wants it playing
  // (seen on the iPhone, D18: a player paused by iOS stayed paused).
  appStateSubscription = AppState.addEventListener("change", (state) => {
    if (state === "active" && slots !== null) playIfCurrent(slots[roles.current]);
  });
  applyRoles();
  publish();
}

function createSlot(): Slot {
  const player = createVideoPlayer(null);
  player.audioMixingMode = "doNotMix";
  // The default, written here because it is the app's one keep-awake (§ 7.6).
  player.keepScreenOnWhilePlaying = true;
  player.loop = false;
  player.muted = true;
  const slot: Slot = {
    player,
    subscriptions: [],
    item: null,
    load: 0,
    loaded: false,
    status: "idle",
    refreshes: 0,
    recovering: null,
    failed: false,
    lastTime: 0,
    stopWaiting: null,
    quality: null,
  };
  slot.subscriptions.push(
    player.addListener("statusChange", ({ status, error }) => onStatus(slot, status, error?.message ?? null)),
    player.addListener("timeUpdate", ({ currentTime }) => onTime(slot, currentTime)),
  );
  return slot;
}

/**
 * Mute, buffers, time updates and speed by role: the item on screen at the
 * owner's speed, the neighbours paused at normal speed.
 */
function applyRoles(): void {
  if (slots === null) return;
  const { dataSaver } = usePlayerSettingsStore.getState();
  const speed = ownerHold()?.speed ?? NORMAL_SPEED;
  for (const role of POOL_ROLES) {
    const slot = slots[roles[role]];
    const onScreen = role === "current";
    slot.player.muted = !onScreen;
    slot.player.bufferOptions = bufferOptionsFor(role, dataSaver);
    slot.player.timeUpdateEventInterval = onScreen ? TIME_UPDATE_SECONDS : 0;
    applySpeed(slot, onScreen ? speed : NORMAL_SPEED);
    if (!onScreen) slot.player.pause();
  }
}

/**
 * Sets a player's speed, only when it differs: on iOS, `expo-video` sets
 * AVPlayer's `rate` with the speed, and any rate above 0 plays (seen on the
 * iPhone, D18), so an item that shouldn't be playing is paused again at once.
 */
function applySpeed(slot: Slot, speed: number): void {
  if (slot.player.playbackRate === speed) return;
  slot.player.playbackRate = speed;
  const onScreen = slots !== null && slot === slots[roles.current];
  if (!onScreen || !playing || !slot.loaded || slot.failed || slot.item === null) slot.player.pause();
}

async function load(slot: Slot, item: PoolItem | null): Promise<void> {
  slot.load += 1;
  const loadId = slot.load;
  slot.stopWaiting?.();
  slot.item = item;
  slot.loaded = false;
  slot.status = "idle";
  slot.refreshes = 0;
  slot.failed = false;
  slot.lastTime = 0;
  // A jump can give the player on screen a new item: its old picture and sound
  // stop now, not when the new item has loaded (seen on the iPhone, D18).
  slot.player.pause();
  try {
    await slot.player.replaceAsync(item?.source ?? null);
  } catch {
    // The source didn't load: an error like any other.
    if (loadId === slot.load) void recover(slot, loadId);
    return;
  }
  if (loadId !== slot.load) return;
  slot.loaded = true;
  playIfCurrent(slot);
}

function playIfCurrent(slot: Slot): void {
  if (slots === null || slot !== slots[roles.current]) return;
  if (!playing || !slot.loaded || slot.failed || slot.item === null) return;
  // An item that played to its end and comes on screen again plays from its
  // start, not from its last frame: a neighbour keeps its place while it is off
  // screen (seen on the iPhone, D20). D21 brings the viewer's own place.
  const { currentTime, duration } = slot.player;
  if (Number.isFinite(duration) && duration > 0 && currentTime >= duration - END_MARGIN_SECONDS) {
    slot.player.currentTime = 0;
    slot.lastTime = 0;
  }
  slot.player.play();
}

function onStatus(slot: Slot, status: VideoPlayerStatus, message: string | null): void {
  slot.status = status;
  if (slot.quality !== null) slot.quality = recordStatus(slot.quality, status, Date.now(), message);
  if (status === "error") void recover(slot, slot.load);
}

function onTime(slot: Slot, currentTime: number): void {
  // A failed player can report 0: the place to resume from stays where it was.
  if (slot.recovering !== null || slot.status === "error") return;
  if (Number.isFinite(currentTime) && currentTime >= 0) slot.lastTime = currentTime;
  if (slot.quality !== null) slot.quality = recordTime(slot.quality, currentTime, Date.now());
}

/**
 * A player error: one fresh source at the same second, after the connection
 * is back if it isn't; a second error, or no fresh source, is the error state.
 */
async function recover(slot: Slot, loadId: number): Promise<void> {
  const item = slot.item;
  if (item === null || loadId !== slot.load || slot.recovering === loadId || slot.failed) return;
  if (playerErrorAction(slot.refreshes) === "fail") {
    fail(slot);
    return;
  }
  slot.refreshes += 1;
  slot.recovering = loadId;
  const resumeAt = slot.lastTime;
  try {
    await untilOnline(slot);
    if (loadId !== slot.load) return;
    const source = await item.refresh();
    if (loadId !== slot.load) return;
    if (source === null) {
      fail(slot);
      return;
    }
    slot.loaded = false;
    await slot.player.replaceAsync(source);
    if (loadId !== slot.load) return;
    slot.player.currentTime = resumeAt;
    slot.loaded = true;
    playIfCurrent(slot);
  } catch {
    if (loadId === slot.load) fail(slot);
  } finally {
    if (slot.recovering === loadId) slot.recovering = null;
  }
}

function fail(slot: Slot): void {
  slot.failed = true;
  slot.player.pause();
  publish();
}

/** Resolves once `onlineManager` says the phone is online, or the wait is ended. */
function untilOnline(slot: Slot): Promise<void> {
  if (onlineManager.isOnline()) return Promise.resolve();
  return new Promise((resolve) => {
    let unsubscribe = () => {};
    const done = () => {
      unsubscribe();
      slot.stopWaiting = null;
      resolve();
    };
    unsubscribe = onlineManager.subscribe((online) => {
      if (online) done();
    });
    slot.stopWaiting = done;
  });
}

function finishQuality(slot: Slot): void {
  if (slot.quality === null || slot.item === null) return;
  // TODO(playback-quality): D30 sends one `playback_quality` event per episode
  // here, from these numbers, with the network type and the data saver
  // (architecture § 7.9, § 13.2).
  measured.set(slot.item.key, summarizeQuality(slot.quality, Date.now()));
  slot.quality = null;
}

function publish(): void {
  const next = slots === null ? RELEASED : snapshotOf(slots);
  const same =
    next.failed === snapshot.failed &&
    next.owner === snapshot.owner &&
    POOL_ROLES.every((role) => next.players[role] === snapshot.players[role] && next.keys[role] === snapshot.keys[role]);
  if (same) return;
  snapshot = next;
  for (const listener of listeners) listener();
}

function snapshotOf(pool: Slot[]): PoolSnapshot {
  const slot = (role: PoolRole) => pool[roles[role]];
  return {
    players: { previous: slot("previous").player, current: slot("current").player, next: slot("next").player },
    keys: {
      previous: slot("previous").item?.key ?? null,
      current: slot("current").item?.key ?? null,
      next: slot("next").item?.key ?? null,
    },
    failed: slot("current").failed,
    owner: ownerHold()?.owner ?? null,
  };
}
