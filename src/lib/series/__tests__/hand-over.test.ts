/// <reference types="jest" />

import { handOver, takeHandOver } from "@/lib/series/hand-over";

// The Episodes sheet's pick, handed to the screen beneath (D20, Part C, step 9).

const pick = { kind: "play", seriesId: "s1", episodeId: "e7", number: 7 } as const;

describe("handOver and takeHandOver", () => {
  it("gives the pick to its series once", () => {
    handOver(pick);
    expect(takeHandOver("s1")).toEqual(pick);
    expect(takeHandOver("s1")).toBeNull();
  });

  it("gives another series nothing, and keeps the pick for its own", () => {
    handOver(pick);
    expect(takeHandOver("s2")).toBeNull();
    expect(takeHandOver("s1")).toEqual(pick);
  });

  it("keeps the newest pick", () => {
    handOver(pick);
    handOver({ ...pick, kind: "lock", episodeId: "e13", number: 13 });
    expect(takeHandOver("s1")).toEqual({ ...pick, kind: "lock", episodeId: "e13", number: 13 });
  });

  it("gives nothing when nothing was handed over", () => {
    expect(takeHandOver("s1")).toBeNull();
  });
});
