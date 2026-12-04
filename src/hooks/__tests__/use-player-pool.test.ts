/// <reference types="jest" />

import { act, createElement, type ReactElement } from "react";

import { usePlayerPool } from "@/hooks/use-player-pool";
import { getPoolSnapshot, releasePool } from "@/lib/video/pool";

// A screen's hold on the three-player pool (D18's `lib/video/pool.ts`; D19).
// Rendered with `react-test-renderer`, as `use-announce.test.ts` is.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- untyped, and loaded once, for this test only
const { create } = require("react-test-renderer") as {
  create: (element: ReactElement) => { update: (element: ReactElement) => void; unmount: () => void };
};

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

/** A stand-in for `expo-video`'s `VideoPlayer`: the fields the pool sets, and a spy on `release`. */
class MockPlayer {
  muted = false;
  loop = true;
  currentTime = 0;
  playbackRate = 1;
  timeUpdateEventInterval = 0;
  keepScreenOnWhilePlaying = false;
  audioMixingMode = "auto";
  bufferOptions: unknown = null;
  playing = false;
  readonly release = jest.fn();
  readonly play = jest.fn();
  readonly pause = jest.fn();
  readonly replaceAsync = jest.fn(async () => undefined);
  addListener() {
    return { remove: () => undefined };
  }
}
const players: MockPlayer[] = [];
jest.mock("expo-video", () => ({
  createVideoPlayer: jest.fn(() => {
    const player = new MockPlayer();
    players.push(player);
    return player;
  }),
}));

function Screen() {
  usePlayerPool();
  return null;
}

const mounted: ReturnType<typeof create>[] = [];

function render(element: ReactElement) {
  let renderer!: ReturnType<typeof create>;
  act(() => {
    renderer = create(element);
  });
  mounted.push(renderer);
  return renderer;
}

afterEach(() => {
  for (const renderer of mounted.splice(0)) act(() => renderer.unmount());
  releasePool();
  players.splice(0);
});

describe("usePlayerPool", () => {
  it("holds the pool while mounted, and lets go on unmount", () => {
    const renderer = render(createElement(Screen));
    expect(players).toHaveLength(3);
    expect(getPoolSnapshot().players.current).toBe(players[0]);

    act(() => renderer.unmount());
    mounted.splice(0);
    for (const player of players) expect(player.release).toHaveBeenCalledTimes(1);
    expect(getPoolSnapshot().players.current).toBeNull();
  });

  it("holds again when the pool is released from under it (a sign-out), and lets go of that hold on unmount", () => {
    const renderer = render(createElement(Screen));
    const first = players.slice();

    // The sign-out order's `releasePool()`, with the tab still mounted.
    act(() => releasePool());
    for (const player of first) expect(player.release).toHaveBeenCalledTimes(1);
    const fresh = players.slice(3);
    expect(fresh).toHaveLength(3);
    expect(getPoolSnapshot().players.current).toBe(fresh[0]);

    act(() => renderer.unmount());
    mounted.splice(0);
    for (const player of fresh) expect(player.release).toHaveBeenCalledTimes(1);
    expect(getPoolSnapshot().players.current).toBeNull();
  });
});
