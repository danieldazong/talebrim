/// <reference types="jest" />

import { onlineManager } from "@tanstack/react-query";
import { AppState } from "react-native";

import {
  firstFrameRendered,
  getPoolSnapshot,
  holdPool,
  qualityOf,
  refreshCurrent,
  releasePool,
  replayCurrent,
  seekCurrent,
  setPlaybackRate,
  setPlaying,
  showItems,
  type PoolItem,
} from "@/lib/video/pool";
import { bufferOptionsFor, FINISHED_AT, POOL_ROLES } from "@/lib/video/rules";
import { usePlayerSettingsStore } from "@/store/player-settings-store";

// The three-player pool (D18; architecture § 7.2, § 7.3, § 6.6 item 5), on
// stand-in players: `expo-video` is native.

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

type Listener = (payload: Record<string, unknown>) => void;

/** A stand-in for `expo-video`'s `VideoPlayer`: plain fields, and spies on what the pool calls. */
class MockPlayer {
  muted = false;
  loop = true;
  currentTime = 0;
  duration = 0;
  timeUpdateEventInterval = 0;
  keepScreenOnWhilePlaying = false;
  audioMixingMode = "auto";
  bufferOptions: unknown = null;
  playing = false;
  source: unknown = undefined;
  readonly listeners = new Map<string, Set<Listener>>();
  /** Whether it was playing each time a new item went in. */
  readonly playingWhenReplaced: boolean[] = [];
  readonly replaceAsync = jest.fn(async (source: unknown) => {
    this.playingWhenReplaced.push(this.playing);
    this.source = source;
    this.currentTime = 0;
  });
  // The pool must never call it: it "can block" iOS's UI thread.
  readonly replace = jest.fn();
  readonly play = jest.fn(() => {
    this.playing = true;
  });
  readonly pause = jest.fn(() => {
    this.playing = false;
  });
  readonly release = jest.fn();
  private rate = 1;

  get playbackRate() {
    return this.rate;
  }

  // As `expo-video` does on iOS (seen on the iPhone, D18): a new speed sets
  // AVPlayer's `rate`, and any rate above 0 plays.
  set playbackRate(value: number) {
    this.rate = value;
    this.playing = value > 0;
  }

  addListener(event: string, listener: Listener) {
    const set = this.listeners.get(event) ?? new Set<Listener>();
    set.add(listener);
    this.listeners.set(event, set);
    return { remove: () => set.delete(listener) };
  }

  emit(event: string, payload: Record<string, unknown>) {
    for (const listener of this.listeners.get(event) ?? []) listener(payload);
  }

  get listening() {
    return [...this.listeners.values()].reduce((sum, set) => sum + set.size, 0);
  }
}

const mockPlayers: MockPlayer[] = [];
const mockCreateVideoPlayer = jest.fn((source: unknown) => {
  const player = new MockPlayer();
  player.source = source;
  mockPlayers.push(player);
  return player;
});
jest.mock("expo-video", () => ({ createVideoPlayer: (source: unknown) => mockCreateVideoPlayer(source) }));

const flush = () => new Promise((resolve) => setImmediate(resolve));

function item(key: string): PoolItem & { refresh: jest.Mock } {
  return {
    key,
    source: { uri: `https://example.test/${key}/master.m3u8`, contentType: "hls" },
    refresh: jest.fn(async () => ({ uri: `https://example.test/${key}/fresh.m3u8`, contentType: "hls" as const })),
  };
}

const playerOf = (role: "previous" | "current" | "next") => getPoolSnapshot().players[role] as unknown as MockPlayer;

let letGo: () => void = () => {};
/** The pool's AppState listener, while it has one. */
let appStateListener: ((state: string) => void) | null = null;
let appStateSpy: jest.SpyInstance;

beforeEach(() => {
  mockPlayers.length = 0;
  mockCreateVideoPlayer.mockClear();
  onlineManager.setOnline(true);
  usePlayerSettingsStore.getState().update({ dataSaver: false });
  appStateSpy = jest.spyOn(AppState, "addEventListener").mockImplementation(((_: string, listener: (state: string) => void) => {
    appStateListener = listener;
    return {
      remove: () => {
        appStateListener = null;
      },
    };
  }) as never);
  letGo = holdPool("watch");
});

afterEach(() => {
  letGo();
  releasePool();
  appStateSpy.mockRestore();
});

describe("the players", () => {
  it("makes three with createVideoPlayer(null): never mixed, the screen kept on, no loop", () => {
    expect(mockCreateVideoPlayer.mock.calls).toEqual([[null], [null], [null]]);
    for (const player of mockPlayers) {
      expect(player.audioMixingMode).toBe("doNotMix");
      expect(player.keepScreenOnWhilePlaying).toBe(true);
      expect(player.loop).toBe(false);
      expect(player.listening).toBe(2);
    }
  });

  it("makes them once for any number of screens, and releases them when the last lets go", () => {
    const another = holdPool("series");
    expect(mockPlayers).toHaveLength(3);
    another();
    expect(mockPlayers.some((player) => player.release.mock.calls.length > 0)).toBe(false);
    letGo();
    for (const player of mockPlayers) {
      expect(player.release).toHaveBeenCalledTimes(1);
      expect(player.listening).toBe(0);
    }
    expect(getPoolSnapshot().players.current).toBeNull();
  });

  it("releases them at a sign-out, and a hold taken before it lets go of nothing after", () => {
    const first = mockPlayers.slice();
    releasePool();
    for (const player of first) expect(player.release).toHaveBeenCalledTimes(1);

    const second = holdPool("watch");
    const fresh = mockPlayers.slice(3);
    expect(fresh).toHaveLength(3);
    letGo();
    for (const player of fresh) expect(player.release).not.toHaveBeenCalled();
    second();
    for (const player of fresh) expect(player.release).toHaveBeenCalledTimes(1);
  });
});

describe("moving through the items", () => {
  const items = ["a", "b", "c", "d", "e", "f"].map(item);

  it("never hands one player to two roles, through every kind of move", async () => {
    setPlaying("watch", true);
    const moves = [0, 1, 2, 1, 0, 3, 4, 5, 5, 4, 2, 0, 5, 1, 3, 2, 4, 1, 0, 2, 3];
    for (const active of moves) {
      showItems("watch", items, active);
      await flush();
      const snapshot = getPoolSnapshot();
      const players = POOL_ROLES.map((role) => snapshot.players[role]);
      expect(new Set(players).size).toBe(3);
      expect(snapshot.keys.current).toBe(items[active].key);
      // One player is ever heard, and only it plays.
      for (const role of POOL_ROLES) {
        const player = playerOf(role);
        expect(player.muted).toBe(role !== "current");
        if (role !== "current") expect(player.playing).toBe(false);
      }
      expect(playerOf("current").playing).toBe(true);
    }
    for (const player of mockPlayers) {
      expect(player.replace).not.toHaveBeenCalled();
      // A player given a new item stops the old one first: on a jump the one
      // on screen can be reused, and its old picture and sound must not run on.
      expect(player.playingWhenReplaced.every((wasPlaying) => !wasPlaying)).toBe(true);
    }
  });

  it("starts a finished item over when it comes on screen again, and resumes an unfinished one", async () => {
    setPlaying("watch", true);
    showItems("watch", items, 1);
    await flush();
    const finished = playerOf("current");
    // Played to its end, then paused by the screen (the chapter card is up).
    finished.duration = 120;
    finished.currentTime = 119.8;
    finished.emit("timeUpdate", { currentTime: 119.8 });
    setPlaying("watch", false);
    // The next one, left midway.
    showItems("watch", items, 2);
    await flush();
    const midway = playerOf("current");
    midway.duration = 120;
    midway.currentTime = 40;
    midway.emit("timeUpdate", { currentTime: 40 });
    setPlaying("watch", true);
    // Back to the finished one, kept as a neighbour at its end: from its start.
    showItems("watch", items, 1);
    await flush();
    expect(playerOf("current")).toBe(finished);
    expect(finished.currentTime).toBe(0);
    expect(finished.playing).toBe(true);
    // The one left midway keeps its place.
    showItems("watch", items, 2);
    await flush();
    expect(playerOf("current")).toBe(midway);
    expect(midway.currentTime).toBe(40);
    expect(midway.playing).toBe(true);
  });

  it("keeps a paused item paused when its speed changes, and the next player stays paused", async () => {
    showItems("watch", items, 0);
    await flush();
    setPlaying("watch", false);
    setPlaybackRate("watch", 2);
    expect(playerOf("current").playing).toBe(false);
    expect(playerOf("current").playbackRate).toBe(2);
    // The one at 2× moves off screen: back to normal speed, and paused.
    showItems("watch", items, 1);
    await flush();
    expect(playerOf("previous").playbackRate).toBe(1);
    expect(playerOf("previous").playing).toBe(false);
    expect(playerOf("next").playing).toBe(false);
  });

  it("plays on when the app comes back, while the screen still wants it playing", async () => {
    setPlaying("watch", true);
    showItems("watch", items, 0);
    await flush();
    const player = playerOf("current");
    if (appStateListener === null) throw new Error("the pool listens to AppState while it is open");
    // iOS pauses the player when the app leaves the screen (`expo-video`).
    player.playing = false;
    appStateListener("active");
    expect(player.playing).toBe(true);

    // Paused by the viewer: a return changes nothing.
    setPlaying("watch", false);
    appStateListener("active");
    expect(player.playing).toBe(false);

    // Released: it listens no more.
    releasePool();
    expect(appStateListener).toBeNull();
  });

  it("loads only the new neighbour when moving forward, with replaceAsync", async () => {
    showItems("watch", items, 1);
    await flush();
    const loads = () => mockPlayers.reduce((sum, player) => sum + player.replaceAsync.mock.calls.length, 0);
    const before = loads();
    const [previous, current, next] = [playerOf("previous"), playerOf("current"), playerOf("next")];

    showItems("watch", items, 2);
    await flush();
    expect(loads()).toBe(before + 1);
    expect(playerOf("previous")).toBe(current);
    expect(playerOf("current")).toBe(next);
    expect(playerOf("next")).toBe(previous);
    expect(previous.replaceAsync).toHaveBeenLastCalledWith(items[3].source);
  });

  it("changes nothing when shown the same place again", async () => {
    showItems("watch", items, 2);
    await flush();
    const snapshot = getPoolSnapshot();
    const loads = mockPlayers.map((player) => player.replaceAsync.mock.calls.length);
    showItems("watch", items, 2);
    await flush();
    expect(getPoolSnapshot()).toBe(snapshot);
    expect(mockPlayers.map((player) => player.replaceAsync.mock.calls.length)).toEqual(loads);
  });

  it("gives each role its buffers, and the data saver shortens them at once", async () => {
    showItems("watch", items, 1);
    await flush();
    expect(playerOf("current").bufferOptions).toEqual(bufferOptionsFor("current", false));
    expect(playerOf("next").bufferOptions).toEqual(bufferOptionsFor("next", false));
    expect(playerOf("current").timeUpdateEventInterval).toBeGreaterThan(0);
    expect(playerOf("next").timeUpdateEventInterval).toBe(0);

    usePlayerSettingsStore.getState().update({ dataSaver: true });
    expect(playerOf("current").bufferOptions).toEqual(bufferOptionsFor("current", true));
    expect(playerOf("previous").bufferOptions).toEqual(bufferOptionsFor("previous", true));
  });

  it("measures time to first frame from the move", async () => {
    const clock = jest.spyOn(Date, "now").mockReturnValue(1_000);
    showItems("watch", items, 0);
    await flush();
    clock.mockReturnValue(1_240);
    firstFrameRendered(getPoolSnapshot().players.current as never);
    expect(qualityOf("a")?.timeToFirstFrameMs).toBe(240);

    clock.mockReturnValue(5_000);
    showItems("watch", items, 1);
    // Kept once "a" leaves the screen.
    expect(qualityOf("a")?.timeToFirstFrameMs).toBe(240);
    expect(qualityOf("b")?.timeToFirstFrameMs).toBeNull();
    clock.mockRestore();
  });
});

describe("a player error", () => {
  let items: ReturnType<typeof item>[] = [];
  beforeEach(() => {
    items = ["a", "b", "c"].map(item);
  });

  it("gets one fresh source at the same second, then the error state", async () => {
    setPlaying("watch", true);
    showItems("watch", items, 0);
    await flush();
    const player = playerOf("current");
    player.emit("timeUpdate", { currentTime: 42.5 });
    player.play.mockClear();

    player.emit("statusChange", { status: "error", error: { message: "segment refused" } });
    await flush();
    expect(items[0].refresh).toHaveBeenCalledTimes(1);
    expect(player.replaceAsync).toHaveBeenLastCalledWith({ uri: "https://example.test/a/fresh.m3u8", contentType: "hls" });
    expect(player.currentTime).toBe(42.5);
    expect(player.play).toHaveBeenCalled();
    expect(getPoolSnapshot().failed).toBe(false);

    player.emit("statusChange", { status: "error", error: { message: "still refused" } });
    await flush();
    expect(items[0].refresh).toHaveBeenCalledTimes(1);
    expect(getPoolSnapshot().failed).toBe(true);
    expect(player.playing).toBe(false);

    // Try again: one fresh source more.
    refreshCurrent("watch");
    await flush();
    expect(items[0].refresh).toHaveBeenCalledTimes(2);
    expect(getPoolSnapshot().failed).toBe(false);
  });

  it("waits for the connection before asking for the fresh source", async () => {
    showItems("watch", items, 0);
    await flush();
    onlineManager.setOnline(false);
    playerOf("current").emit("statusChange", { status: "error", error: { message: "offline" } });
    await flush();
    expect(items[0].refresh).not.toHaveBeenCalled();

    onlineManager.setOnline(true);
    await flush();
    expect(items[0].refresh).toHaveBeenCalledTimes(1);
  });

  it("is the error state at once when there is no fresh source", async () => {
    const locked = { ...item("x"), refresh: jest.fn(async () => null) };
    showItems("watch", [locked], 0);
    await flush();
    playerOf("current").emit("statusChange", { status: "error", error: { message: "refused" } });
    await flush();
    expect(getPoolSnapshot().failed).toBe(true);
  });
});

// The feed's scrub and replay, and a place it doesn't know yet (D19).
describe("a seek, a replay and a gap", () => {
  const items = ["a", "b", "c"].map(item);

  it("moves the item on screen, and a fresh source after an error resumes from there", async () => {
    setPlaying("watch", true);
    showItems("watch", items, 0);
    await flush();
    const player = playerOf("current");
    player.emit("timeUpdate", { currentTime: 12 });
    seekCurrent("watch", 30);
    expect(player.currentTime).toBe(30);

    player.emit("statusChange", { status: "error", error: { message: "refused" } });
    await flush();
    expect(items[0].refresh).toHaveBeenCalledTimes(1);
    expect(player.currentTime).toBe(30);
  });

  it("ignores a seek while the item loads, after it failed, and to a time that isn't one", async () => {
    showItems("watch", items, 0);
    const player = playerOf("current");
    // `replaceAsync` hasn't finished.
    seekCurrent("watch", 10);
    expect(player.currentTime).toBe(0);
    await flush();
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, -1]) seekCurrent("watch", bad);
    expect(player.currentTime).toBe(0);

    const locked = { ...item("x"), refresh: jest.fn(async () => null) };
    showItems("watch", [locked], 0);
    await flush();
    playerOf("current").emit("statusChange", { status: "error", error: { message: "refused" } });
    await flush();
    seekCurrent("watch", 10);
    expect(playerOf("current").currentTime).toBe(0);
  });

  it("replays an item that has ended from its start, playing", async () => {
    setPlaying("watch", true);
    showItems("watch", items, 0);
    await flush();
    const player = playerOf("current");
    player.emit("timeUpdate", { currentTime: 118 });
    // The picture stopped on its last frame, and the screen no longer asks it to play.
    player.playing = false;
    setPlaying("watch", false);

    replayCurrent("watch");
    expect(player.currentTime).toBe(0);
    expect(player.playing).toBe(true);
    // Moving on and back: the replay is the screen's wish, kept.
    showItems("watch", items, 1);
    await flush();
    expect(playerOf("current").playing).toBe(true);
  });

  it("holds nothing for a place whose source isn't known yet, and loads it once it is", async () => {
    showItems("watch", [items[0], null], 0);
    await flush();
    expect(getPoolSnapshot().keys).toEqual({ previous: null, current: "a", next: null });
    expect(playerOf("next").replaceAsync).not.toHaveBeenCalled();

    showItems("watch", items, 0);
    await flush();
    expect(getPoolSnapshot().keys.next).toBe("b");
    expect(playerOf("next").replaceAsync).toHaveBeenLastCalledWith(items[1].source);
  });
});

// One owner, and a speed for the visit (D20, Part B).
describe("one owner", () => {
  const items = ["a", "b", "c", "d"].map(item);

  it("follows the newest hold's calls and ignores the other screen's", async () => {
    setPlaying("watch", true);
    showItems("watch", items, 0);
    await flush();
    expect(getPoolSnapshot().owner).toBe("watch");

    const letSeriesGo = holdPool("series");
    expect(getPoolSnapshot().owner).toBe("series");
    // Watch's calls do nothing while the series player is up.
    showItems("watch", items, 2);
    await flush();
    expect(getPoolSnapshot().keys.current).toBe("a");
    setPlaying("watch", false);
    expect(playerOf("current").playing).toBe(true);
    setPlaybackRate("watch", 2);
    expect(playerOf("current").playbackRate).toBe(1);
    seekCurrent("watch", 30);
    expect(playerOf("current").currentTime).toBe(0);
    refreshCurrent("watch");
    await flush();
    expect(items[0].refresh).not.toHaveBeenCalled();
    // The series player's do.
    showItems("series", items, 2);
    await flush();
    expect(getPoolSnapshot().keys.current).toBe("c");
    setPlaying("series", false);
    expect(playerOf("current").playing).toBe(false);

    letSeriesGo();
    expect(getPoolSnapshot().owner).toBe("watch");
    showItems("watch", items, 3);
    await flush();
    expect(getPoolSnapshot().keys.current).toBe("d");
  });

  it("hands the pool back to the hold before, and the last to let go frees the players", () => {
    const letSeriesGo = holdPool("series");
    const letLabGo = holdPool("lab");
    expect(getPoolSnapshot().owner).toBe("lab");
    // A hold that isn't the newest lets go: the newest still owns.
    letSeriesGo();
    expect(getPoolSnapshot().owner).toBe("lab");
    letLabGo();
    expect(getPoolSnapshot().owner).toBe("watch");
    expect(mockPlayers.some((player) => player.release.mock.calls.length > 0)).toBe(false);
    letGo();
    expect(getPoolSnapshot().owner).toBeNull();
    for (const player of mockPlayers) expect(player.release).toHaveBeenCalledTimes(1);
  });

  it("keeps the speed for the owner's visit, gives it to each new player on screen, and gives the screen before its own speed back", async () => {
    showItems("watch", items, 0);
    await flush();
    const letSeriesGo = holdPool("series");
    setPlaying("series", true);
    showItems("series", items, 1);
    await flush();
    setPlaybackRate("series", 1.5);
    expect(playerOf("current").playbackRate).toBe(1.5);
    expect(playerOf("current").playing).toBe(true);

    // A role change at 1.5×: the player coming on screen takes the speed; the one leaving goes back to 1, paused.
    const leaving = playerOf("current");
    showItems("series", items, 2);
    await flush();
    expect(playerOf("current").playbackRate).toBe(1.5);
    expect(playerOf("current").playing).toBe(true);
    expect(leaving).toBe(playerOf("previous"));
    expect(leaving.playbackRate).toBe(1);
    expect(leaving.playing).toBe(false);
    expect(playerOf("next").playbackRate).toBe(1);
    expect(playerOf("next").playing).toBe(false);

    // The series player lets go: Watch's own speed, 1, not the visit's.
    letSeriesGo();
    expect(getPoolSnapshot().owner).toBe("watch");
    expect(playerOf("current").playbackRate).toBe(1);

    // Watch's 2× (a finger holding) is Watch's own: a new visit starts at 1 and gives the 2× back when it ends.
    setPlaying("watch", true);
    setPlaybackRate("watch", 2);
    expect(playerOf("current").playbackRate).toBe(2);
    const letAgain = holdPool("series");
    expect(playerOf("current").playbackRate).toBe(1);
    letAgain();
    expect(playerOf("current").playbackRate).toBe(2);
  });

  it("keeps a paused item paused when the owner changes its speed, and ignores a speed that isn't one", async () => {
    showItems("watch", items, 0);
    await flush();
    setPlaying("watch", false);
    setPlaybackRate("watch", 1.25);
    expect(playerOf("current").playbackRate).toBe(1.25);
    expect(playerOf("current").playing).toBe(false);
    for (const bad of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) setPlaybackRate("watch", bad);
    expect(playerOf("current").playbackRate).toBe(1.25);
  });

  // The hand-over at 90% (Part B, step 5): Watch shows the next episode in its
  // `previous` slot once the card passes `FINISHED_AT`; the series player then
  // takes the pool with that episode on screen, in the player that holds it.
  it("keeps the player that already holds the next episode when the series player takes the pool", async () => {
    expect(FINISHED_AT).toBe(0.9);
    const b2 = item("b2");
    const b3 = item("b3");
    // Watch, card b on screen: its next episode b2 in the previous slot, the next card in the next.
    showItems("watch", [b2, items[1], items[2]], 1);
    await flush();
    expect(getPoolSnapshot().keys).toEqual({ previous: "b2", current: "b", next: "c" });
    const holder = playerOf("previous");
    expect(holder.replaceAsync).toHaveBeenCalledTimes(1);

    const letSeriesGo = holdPool("series");
    showItems("series", [items[1], b2, b3], 1);
    await flush();
    expect(playerOf("current")).toBe(holder);
    // Never reloaded: it plays on from its buffer.
    expect(holder.replaceAsync).toHaveBeenCalledTimes(1);
    expect(getPoolSnapshot().keys).toEqual({ previous: "b", current: "b2", next: "b3" });
    letSeriesGo();
  });
});
