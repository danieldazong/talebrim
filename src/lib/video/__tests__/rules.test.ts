/// <reference types="jest" />

import {
  assignPlayers,
  bufferOptionsFor,
  FINISHED_AT,
  isFinished,
  needsFreshUrl,
  playerErrorAction,
  POOL_ROLES,
  roleIndices,
  URL_REFRESH_MARGIN_MS,
  type PoolRole,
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
