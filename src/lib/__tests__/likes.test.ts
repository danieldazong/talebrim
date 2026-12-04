/// <reference types="jest" />

import { withLikeCount, withLiked } from "@/lib/likes";

// The like's optimistic change (D19): the count never below 0, the id once.

const rows = [
  { id: "e1", like_count: 1_799 },
  { id: "e2", like_count: 0 },
  { id: "e3", like_count: null },
];

describe("withLikeCount", () => {
  it("moves the one episode's count and leaves the others as they were", () => {
    expect(withLikeCount(rows, "e1", 1)).toEqual([
      { id: "e1", like_count: 1_800 },
      { id: "e2", like_count: 0 },
      { id: "e3", like_count: null },
    ]);
    expect(withLikeCount(rows, "e1", -1)[0]).toEqual({ id: "e1", like_count: 1_798 });
  });

  it("never goes below 0, and starts a null count from 0", () => {
    expect(withLikeCount(rows, "e2", -1)[1]).toEqual({ id: "e2", like_count: 0 });
    expect(withLikeCount(rows, "e3", -1)[2]).toEqual({ id: "e3", like_count: 0 });
    expect(withLikeCount(rows, "e3", 1)[2]).toEqual({ id: "e3", like_count: 1 });
  });

  it("changes nothing for an episode that isn't there, and never the rows given", () => {
    const before = rows.map((row) => ({ ...row }));
    expect(withLikeCount(rows, "missing", 1)).toEqual(rows);
    withLikeCount(rows, "e1", 1);
    expect(rows).toEqual(before);
  });
});

describe("withLiked", () => {
  it("adds an id once and removes it", () => {
    expect(withLiked([], "e1", true)).toEqual(["e1"]);
    expect(withLiked(["e1"], "e1", true)).toEqual(["e1"]);
    expect(withLiked(["e1", "e2"], "e1", false)).toEqual(["e2"]);
    expect(withLiked(["e2"], "e1", false)).toEqual(["e2"]);
  });

  it("never changes the list given", () => {
    const liked = ["e1"];
    withLiked(liked, "e2", true);
    withLiked(liked, "e1", false);
    expect(liked).toEqual(["e1"]);
  });
});
