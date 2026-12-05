/// <reference types="jest" />

import { NO_SIGNALS, reasonText, type FeedSignals } from "@/lib/feed/rank";
import {
  afterEpisode,
  assignPlayers,
  bufferOptionsFor,
  COUNTDOWN_MS,
  countdownAt,
  END_CARD_PICKS,
  endCardPicks,
  episodeAccessWord,
  episodeRanges,
  episodesLine,
  FINISHED_AT,
  forNewViewer,
  isFinished,
  isOpen,
  needsFreshUrl,
  nextEpisode,
  playerErrorAction,
  POOL_ROLES,
  RANGE_SIZE,
  rangeIndexOf,
  roleIndices,
  tileState,
  type PoolRole,
  type TileInputs,
  URL_REFRESH_MARGIN_MS,
} from "@/lib/video/rules";

// The player engine's rules (D18; architecture § 7.2, § 7.3, § 6.6, § 6.10).

const keysOf = (items: readonly string[], active: number): Record<PoolRole, string | null> => {
  const indices = roleIndices(active, items.length);
  const key = (index: number | null) => (index === null ? null : items[index]);
  return { previous: key(indices.previous), current: key(indices.current), next: key(indices.next) };
};

/** What each player holds once `assignment` has loaded `wanted`. */
const heldAfter = (assignment: Record<PoolRole, number>, wanted: Record<PoolRole, string | null>) => {
  const held: (string | null)[] = [null, null, null];
  for (const role of POOL_ROLES) held[assignment[role]] = wanted[role];
  return held;
};

const isPermutation = (assignment: Record<PoolRole, number>) =>
  [...new Set(POOL_ROLES.map((role) => assignment[role]))].sort().join() === "0,1,2";

describe("roleIndices", () => {
  it("holds the item on screen and its neighbours", () => {
    expect(roleIndices(4, 10)).toEqual({ previous: 3, current: 4, next: 5 });
  });

  it("holds nothing past either end", () => {
    expect(roleIndices(0, 10)).toEqual({ previous: null, current: 0, next: 1 });
    expect(roleIndices(9, 10)).toEqual({ previous: 8, current: 9, next: null });
    expect(roleIndices(0, 1)).toEqual({ previous: null, current: 0, next: null });
    expect(roleIndices(0, 0)).toEqual({ previous: null, current: null, next: null });
  });

  it("holds nothing for an index that isn't one", () => {
    expect(roleIndices(Number.NaN, 5)).toEqual({ previous: null, current: null, next: null });
    expect(roleIndices(1.5, 5)).toEqual({ previous: null, current: null, next: null });
  });
});

describe("assignPlayers", () => {
  const items = ["a", "b", "c", "d", "e", "f"];

  it("rotates forward: the next player comes on screen and nothing it holds reloads", () => {
    // Players 0, 1, 2 hold a, b, c with b on screen.
    const held = ["a", "b", "c"];
    const assignment = assignPlayers(held, keysOf(items, 2));
    expect(assignment.previous).toBe(1);
    expect(assignment.current).toBe(2);
    // The player that held a, wanted by no role, loads d.
    expect(assignment.next).toBe(0);
  });

  it("rotates back the same way", () => {
    const held = ["a", "b", "c"];
    const assignment = assignPlayers(held, keysOf(items, 0));
    expect(assignment.current).toBe(0);
    expect(assignment.next).toBe(1);
    expect(assignment.previous).toBe(2);
  });

  it("keeps every player where it is when nothing moved", () => {
    expect(assignPlayers(["a", "b", "c"], keysOf(items, 1))).toEqual({ previous: 0, current: 1, next: 2 });
  });

  it("serves the empty pool, the one on screen first", () => {
    expect(assignPlayers([null, null, null], keysOf(items, 0))).toEqual({ current: 0, next: 1, previous: 2 });
  });

  it("refuses a pool that isn't three players", () => {
    expect(() => assignPlayers(["a", "b"], keysOf(items, 0))).toThrow();
  });

  // The one-view rule: a player is never handed to two roles, so never to two views.
  it("gives each player to exactly one role through every kind of move, and never reloads a kept item", () => {
    let held: (string | null)[] = [null, null, null];
    let active = 0;
    // Forward, back, a jump, the ends, and a pseudo-random walk.
    const moves = [1, 1, 1, -1, 3, -5, 0, 1, 1, 1, 1, -2, 4, -4, 2, 2, -1, 1, 0, -3];
    for (let step = 0; step < 200; step += 1) {
      active = Math.min(items.length - 1, Math.max(0, active + moves[step % moves.length]));
      const wanted = keysOf(items, active);
      const assignment = assignPlayers(held, wanted);
      expect(isPermutation(assignment)).toBe(true);
      for (const role of POOL_ROLES) {
        const key = wanted[role];
        // A key some player already held stays with a player that held it.
        if (key !== null && held.includes(key)) expect(held[assignment[role]]).toBe(key);
      }
      held = heldAfter(assignment, wanted);
    }
  });
});

describe("bufferOptionsFor", () => {
  it("buffers more on screen than a preloaded neighbour", () => {
    const current = bufferOptionsFor("current", false);
    const next = bufferOptionsFor("next", false);
    expect(current.preferredForwardBufferDuration).toBe(30);
    expect(next.preferredForwardBufferDuration).toBe(5);
    expect(bufferOptionsFor("previous", false)).toEqual(next);
  });

  it("shortens both with the data saver", () => {
    expect(bufferOptionsFor("current", true).preferredForwardBufferDuration).toBe(10);
    expect(bufferOptionsFor("next", true).preferredForwardBufferDuration).toBe(2);
  });

  it("is always a whole object, Android's start buffer never above the forward one", () => {
    for (const role of POOL_ROLES) {
      for (const dataSaver of [false, true]) {
        const options = bufferOptionsFor(role, dataSaver);
        expect(Object.keys(options).sort()).toEqual([
          "minBufferForPlayback",
          "preferredForwardBufferDuration",
          "waitsToMinimizeStalling",
        ]);
        expect(options.minBufferForPlayback).toBeLessThanOrEqual(options.preferredForwardBufferDuration ?? 0);
      }
    }
  });
});

describe("needsFreshUrl", () => {
  const expiresAt = Date.parse("2026-12-04T18:00:00Z");

  it("hands out a URL until 10 minutes before it expires", () => {
    expect(URL_REFRESH_MARGIN_MS).toBe(600_000);
    expect(needsFreshUrl(expiresAt, expiresAt - URL_REFRESH_MARGIN_MS - 1)).toBe(false);
    expect(needsFreshUrl(expiresAt, expiresAt - URL_REFRESH_MARGIN_MS)).toBe(true);
    expect(needsFreshUrl(expiresAt, expiresAt + 1)).toBe(true);
  });

  it("asks again for a time that isn't one", () => {
    expect(needsFreshUrl(Number.NaN, 0)).toBe(true);
    expect(needsFreshUrl(expiresAt, Number.NaN)).toBe(true);
  });
});

describe("playerErrorAction", () => {
  it("gives a player error one fresh source, then the error state", () => {
    expect(playerErrorAction(0)).toBe("refresh");
    expect(playerErrorAction(1)).toBe("fail");
    expect(playerErrorAction(2)).toBe("fail");
  });
});

// An episode finished at 90% (architecture § 13.2; D19's `episode_finished`, D21's writer).
describe("isFinished", () => {
  it("counts an episode finished from 90% of its length", () => {
    expect(FINISHED_AT).toBe(0.9);
    expect(isFinished(89.9, 100)).toBe(false);
    expect(isFinished(90, 100)).toBe(true);
    expect(isFinished(100, 100)).toBe(true);
    expect(isFinished(107.9, 120)).toBe(false);
    expect(isFinished(108, 120)).toBe(true);
    expect(isFinished(0, 120)).toBe(false);
  });

  it("never finishes an episode whose length nobody measured, nor on a number that isn't one", () => {
    expect(isFinished(50, null)).toBe(false);
    expect(isFinished(50, 0)).toBe(false);
    expect(isFinished(50, -10)).toBe(false);
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(isFinished(bad, 100)).toBe(false);
      expect(isFinished(50, bad)).toBe(false);
    }
  });
});

// ---------------------------------------------------------------------------
// The series player, the Episodes sheet and auto-advance (D20; architecture
// § 4.2, § 7.3, § 7.5; design § 6.1, § 6.2, § 10.5).

const episode = (number: number | null, access: string | null = "locked") => ({ id: `e${number ?? "x"}`, number, access });

describe("forNewViewer", () => {
  const free = { episodeId: "a", status: "free", urls: { hlsUrl: "https://example.test/a.m3u8" } };
  const unlocked = { episodeId: "b", status: "unlocked", urls: { hlsUrl: "https://example.test/b.m3u8" } };
  const locked = { episodeId: "c", status: "locked", urls: null };

  it("keeps the free episodes' answers and drops the rest, failures included", () => {
    expect(forNewViewer({ a: free, b: unlocked, c: locked, d: "failed" })).toEqual({ a: free });
  });

  it("gives the same object back when nothing goes", () => {
    const answers = { a: free };
    expect(forNewViewer(answers)).toBe(answers);
    const none: Record<string, typeof free | "failed"> = {};
    expect(forNewViewer(none)).toBe(none);
  });
});

describe("nextEpisode", () => {
  it("gives the live episode with the next higher number, never number + 1", () => {
    const episodes = [episode(1), episode(2), episode(4), episode(7)];
    expect(nextEpisode(episodes, 1)?.number).toBe(2);
    // 3 isn't live: the next after 2 is 4.
    expect(nextEpisode(episodes, 2)?.number).toBe(4);
    expect(nextEpisode(episodes, 4)?.number).toBe(7);
    // A number that isn't live itself still has a next.
    expect(nextEpisode(episodes, 5)?.number).toBe(7);
  });

  it("gives null after the last episode, and with nothing to give", () => {
    const episodes = [episode(1), episode(2)];
    expect(nextEpisode(episodes, 2)).toBeNull();
    expect(nextEpisode(episodes, 9)).toBeNull();
    expect(nextEpisode([], 1)).toBeNull();
  });

  it("finds it whatever the order of the rows, and skips a row with no number", () => {
    const episodes = [episode(7), episode(null), episode(3), episode(5)];
    expect(nextEpisode(episodes, 3)?.number).toBe(5);
    expect(nextEpisode(episodes, 5)?.number).toBe(7);
  });
});

describe("afterEpisode", () => {
  const next = episode(8);

  it("counts down into an open next with autoplay on", () => {
    expect(afterEpisode({ next, nextLocked: false, autoplay: true, releaseStatus: "ongoing" })).toBe("countdown");
  });

  it("shows the lock before a next the viewer can't open, whatever autoplay says", () => {
    expect(afterEpisode({ next, nextLocked: true, autoplay: true, releaseStatus: "ongoing" })).toBe("locked");
    expect(afterEpisode({ next, nextLocked: true, autoplay: false, releaseStatus: "complete" })).toBe("locked");
  });

  it("waits with Replay and Next when autoplay is off", () => {
    expect(afterEpisode({ next, nextLocked: false, autoplay: false, releaseStatus: "ongoing" })).toBe("waiting");
  });

  it("ends the series when no live episode follows, promising new episodes only to an ongoing one", () => {
    expect(afterEpisode({ next: null, nextLocked: false, autoplay: true, releaseStatus: "complete" })).toBe("end_complete");
    expect(afterEpisode({ next: null, nextLocked: false, autoplay: true, releaseStatus: "ongoing" })).toBe("end_ongoing");
    // A status the app doesn't know promises nothing.
    expect(afterEpisode({ next: null, nextLocked: true, autoplay: false, releaseStatus: null })).toBe("end_complete");
  });
});

describe("countdownAt", () => {
  const start = 10_000;

  it("runs 3 seconds (design § 6.2)", () => {
    expect(COUNTDOWN_MS).toBe(3000);
  });

  it("shows 3, 2, 1 and then play, each with the moment it changes", () => {
    expect(countdownAt(start, start)).toEqual({ number: 3, changesAt: 11_000 });
    expect(countdownAt(start, start + 900)).toEqual({ number: 3, changesAt: 11_000 });
    expect(countdownAt(start, start + 1000)).toEqual({ number: 2, changesAt: 12_000 });
    expect(countdownAt(start, start + 2990)).toEqual({ number: 1, changesAt: 13_000 });
    expect(countdownAt(start, start + 3000)).toEqual({ number: 0, changesAt: null });
    expect(countdownAt(start, start + 8000)).toEqual({ number: 0, changesAt: null });
  });

  it("changes the number exactly when its timer fires, through every millisecond", () => {
    // A fractional start, as `performance.now()` gives one.
    const startedAt = 123_456.789;
    let shown = countdownAt(startedAt, startedAt);
    expect(shown.number).toBe(3);
    let changes = 0;
    for (let ms = 1; ms <= 3200; ms += 1) {
      const now = startedAt + ms;
      const next = countdownAt(startedAt, now);
      if (shown.changesAt !== null && now >= shown.changesAt) {
        // The timer set from the last reading fires now: the words drop with it.
        expect(next.number).toBe(shown.number - 1);
        changes += 1;
      } else {
        expect(next.number).toBe(shown.number);
      }
      shown = next;
    }
    expect(changes).toBe(3);
    expect(shown).toEqual({ number: 0, changesAt: null });
  });

  it("stands at 3 with no timer on a reading that isn't a number, so nothing plays unbidden", () => {
    expect(countdownAt(Number.NaN, start)).toEqual({ number: 3, changesAt: null });
    expect(countdownAt(start, Number.POSITIVE_INFINITY)).toEqual({ number: 3, changesAt: null });
  });
});

describe("episodeRanges", () => {
  const upTo = (count: number) => Array.from({ length: count }, (_, index) => index + 1);
  const labels = (numbers: (number | null)[]) => episodeRanges(numbers).map((range) => range.label);

  it("is one grid for thirty or fewer", () => {
    expect(RANGE_SIZE).toBe(30);
    expect(labels(upTo(30))).toEqual([]);
    expect(labels(upTo(1))).toEqual([]);
    expect(labels([])).toEqual([]);
  });

  it("cuts thirty by number, the last ending at the highest live number", () => {
    expect(labels(upTo(31))).toEqual(["1–30", "31"]);
    expect(labels(upTo(66))).toEqual(["1–30", "31–60", "61–66"]);
    expect(labels(upTo(155))).toEqual(["1–30", "31–60", "61–90", "91–120", "121–150", "151–155"]);
    const two_hundred = episodeRanges(upTo(200));
    expect(two_hundred).toHaveLength(7);
    expect(two_hundred[6]).toEqual({ from: 181, to: 200, label: "181–200" });
  });

  it("leaves out a range with no live episode in it", () => {
    expect(labels([...upTo(30), 61, 62, 63, 64, 65, 66])).toEqual(["1–30", "61–66"]);
  });

  it("ignores a row with no number, and a number that isn't an episode's", () => {
    expect(labels([null, 0, -4, 2.5, ...upTo(31)])).toEqual(["1–30", "31"]);
  });
});

describe("rangeIndexOf", () => {
  const ranges = episodeRanges(Array.from({ length: 66 }, (_, index) => index + 1));

  it("finds the range holding the number", () => {
    expect(rangeIndexOf(ranges, 1)).toBe(0);
    expect(rangeIndexOf(ranges, 30)).toBe(0);
    expect(rangeIndexOf(ranges, 31)).toBe(1);
    expect(rangeIndexOf(ranges, 45)).toBe(1);
    expect(rangeIndexOf(ranges, 66)).toBe(2);
  });

  it("opens on the first when no range holds it", () => {
    expect(rangeIndexOf(ranges, 500)).toBe(0);
    expect(rangeIndexOf(ranges, null)).toBe(0);
    expect(rangeIndexOf([], 7)).toBe(0);
  });
});

describe("tileState", () => {
  const none: ReadonlySet<string> = new Set();
  const nobody: TileInputs = { playingId: null, unlockedIds: none, member: false, watchedIds: none, newIds: none };
  const free = { id: "f", access: "free" };
  const locked = { id: "l", access: "locked" };

  it("reads free, locked, and unlocked by the viewer's row or their plan", () => {
    expect(tileState(free, nobody)).toEqual({ state: "free", isNew: false });
    expect(tileState(locked, nobody)).toEqual({ state: "locked", isNew: false });
    expect(tileState(locked, { ...nobody, unlockedIds: new Set(["l"]) }).state).toBe("unlocked");
    expect(tileState(locked, { ...nobody, member: true }).state).toBe("unlocked");
    // A free episode is free for everyone: no open lock for a member.
    expect(tileState(free, { ...nobody, member: true }).state).toBe("free");
  });

  it("puts playing before everything", () => {
    const inputs = { ...nobody, playingId: "l", watchedIds: new Set(["l"]) };
    expect(tileState(locked, inputs).state).toBe("playing");
    expect(tileState(free, { ...nobody, playingId: "f" }).state).toBe("playing");
  });

  it("puts locked before watched, and watched before unlocked and free", () => {
    const watched = new Set(["l", "f"]);
    // Watched as a member whose plan lapsed: locked again.
    expect(tileState(locked, { ...nobody, watchedIds: watched }).state).toBe("locked");
    expect(tileState(locked, { ...nobody, watchedIds: watched, unlockedIds: new Set(["l"]) }).state).toBe("watched");
    expect(tileState(locked, { ...nobody, watchedIds: watched, member: true }).state).toBe("watched");
    expect(tileState(free, { ...nobody, watchedIds: watched }).state).toBe("watched");
  });

  it("adds new on top of any state but watched", () => {
    const fresh = new Set(["l", "f"]);
    expect(tileState(free, { ...nobody, newIds: fresh })).toEqual({ state: "free", isNew: true });
    expect(tileState(locked, { ...nobody, newIds: fresh })).toEqual({ state: "locked", isNew: true });
    expect(tileState(locked, { ...nobody, newIds: fresh, member: true })).toEqual({ state: "unlocked", isNew: true });
    expect(tileState(free, { ...nobody, newIds: fresh, playingId: "f" })).toEqual({ state: "playing", isNew: true });
    expect(tileState(free, { ...nobody, newIds: fresh, watchedIds: fresh })).toEqual({ state: "watched", isNew: false });
  });

  it("treats an access that isn't free as locked", () => {
    expect(tileState({ id: "n", access: null }, nobody).state).toBe("locked");
    expect(isOpen({ id: "n", access: null }, nobody)).toBe(false);
    expect(isOpen({ id: "n", access: null }, { ...nobody, member: true })).toBe(true);
  });
});

describe("episodeAccessWord", () => {
  const nobody = { unlockedIds: new Set<string>(), member: false };
  const locked = { id: "l", access: "locked" };

  it("says how the episode is open to this viewer: free, their unlock, their plan, or not", () => {
    expect(episodeAccessWord({ id: "f", access: "free" }, nobody)).toBe("free");
    expect(episodeAccessWord({ id: "f", access: "free" }, { ...nobody, member: true })).toBe("free");
    expect(episodeAccessWord(locked, { ...nobody, unlockedIds: new Set(["l"]) })).toBe("unlocked");
    expect(episodeAccessWord(locked, { ...nobody, member: true })).toBe("member");
    expect(episodeAccessWord(locked, { unlockedIds: new Set(["l"]), member: true })).toBe("unlocked");
    expect(episodeAccessWord(locked, nobody)).toBe("locked");
  });
});

describe("episodesLine", () => {
  /** `count` live episodes, numbered from 1, the given numbers free. */
  const rows = (count: number, freeNumbers: readonly number[]) =>
    Array.from({ length: count }, (_, index) => episode(index + 1, freeNumbers.includes(index + 1) ? "free" : "locked"));
  const firstTwelve = Array.from({ length: 12 }, (_, index) => index + 1);

  it("says the first ones are free only when the free episodes are exactly the first live ones", () => {
    expect(episodesLine(rows(66, firstTwelve), false)).toBe("66 episodes. The first 12 are free.");
    expect(episodesLine(rows(66, [1]), false)).toBe("66 episodes. The first is free.");
    // Twelve free, but episode 12 is locked and 13 free: not the first twelve.
    expect(episodesLine(rows(66, [...firstTwelve.slice(0, 11), 13]), false)).toBe("66 episodes. 12 are free.");
    expect(episodesLine(rows(66, [5]), false)).toBe("66 episodes. 1 is free.");
  });

  it("counts from the rows whatever their order", () => {
    expect(episodesLine([...rows(66, firstTwelve)].reverse(), false)).toBe("66 episodes. The first 12 are free.");
  });

  it("says nothing of free episodes when there are none, and all free when every one is", () => {
    expect(episodesLine(rows(66, []), false)).toBe("66 episodes.");
    expect(episodesLine(rows(3, [1, 2, 3]), false)).toBe("3 episodes. All free.");
  });

  it("tells a member every episode is open, by the plan's name", () => {
    expect(episodesLine(rows(66, firstTwelve), true)).toBe("66 episodes. All open with Talebrim Unlimited.");
    expect(episodesLine(rows(66, []), true)).toBe("66 episodes. All open with Talebrim Unlimited.");
  });

  it("counts one episode in the singular, and none as none yet", () => {
    expect(episodesLine(rows(1, []), false)).toBe("1 episode.");
    expect(episodesLine(rows(1, [1]), false)).toBe("1 episode. All free.");
    expect(episodesLine([], false)).toBe("No episodes yet.");
    expect(episodesLine([], true)).toBe("No episodes yet.");
  });
});

describe("endCardPicks", () => {
  const tag = (id: string) => ({ id, slug: id, label: id, kind: "genre", sort: 0 });
  const series = (id: string, title: string, tags: string[], rank: number | null) => ({
    id,
    title,
    tags: tags.map(tag),
    feature_rank: rank,
    published_at: "2026-11-01T00:00:00Z",
  });
  const finished = series("a", "the bite", ["werewolf"], 1);
  const b = series("b", "moonrise", ["werewolf"], 2);
  const c = series("c", "the ledger", ["romance"], 3);
  const d = series("d", "pack law", ["werewolf"], 4);
  const now = Date.parse("2026-12-04T12:00:00Z");

  it("offers two series, never the one just finished, those sharing its tags first", () => {
    expect(END_CARD_PICKS).toBe(2);
    const picks = endCardPicks([finished, b, c, d], NO_SIGNALS, "a", now);
    expect(picks.map((pick) => pick.series.id)).toEqual(["b", "d"]);
  });

  it("gives each pick the reason: the series finished, in title case", () => {
    const [first] = endCardPicks([finished, b, c], NO_SIGNALS, "a", now);
    expect(first.reason).toEqual({ kind: "finished", title: "the bite" });
    if (first.reason === null) throw new Error("a pick that shares the tags carries a reason");
    expect(reasonText(first.reason)).toBe("Because you finished The Bite");
    // A pick that shares nothing has no reason to show.
    const [, second] = endCardPicks([finished, b, c], NO_SIGNALS, "a", now);
    expect(second.series.id).toBe("c");
    expect(second.reason).toBeNull();
  });

  it("offers the ones there are when fewer than two remain, and none when none does", () => {
    expect(endCardPicks([finished, c], NO_SIGNALS, "a", now).map((pick) => pick.series.id)).toEqual(["c"]);
    expect(endCardPicks([finished], NO_SIGNALS, "a", now)).toEqual([]);
    expect(endCardPicks([], NO_SIGNALS, "a", now)).toEqual([]);
  });

  it("replaces what the history said about this series, and keeps the rest", () => {
    const signals: Omit<FeedSignals, "now"> = {
      tastes: [],
      follows: [],
      history: [
        { seriesId: "a", episodesFinished: 2, finished: false, lastWatchedAt: "2026-12-01T00:00:00Z" },
        { seriesId: "c", episodesFinished: 1, finished: true, lastWatchedAt: "2026-12-01T00:00:00Z" },
      ],
    };
    const picks = endCardPicks([finished, b, c, d], signals, "a", now);
    // Neither finished series is offered.
    expect(picks.map((pick) => pick.series.id)).toEqual(["b", "d"]);
  });
});
