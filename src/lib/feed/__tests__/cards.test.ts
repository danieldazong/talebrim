/// <reference types="jest" />

import { buildCards, cardsAround, holdOrder, type FeedCard, type FeedEpisode } from "@/lib/feed/cards";
import { NO_SIGNALS } from "@/lib/feed/rank";
import type { SeriesRow } from "@/types/series";

// The feed's cards from the catalogue, and the order held through a refresh
// (D19; architecture § 12.1).

const NOW = Date.parse("2026-12-04T12:00:00Z");

function series(id: string, extra: Partial<SeriesRow> = {}): SeriesRow {
  return {
    id,
    title: `Series ${id}`,
    logline: null,
    synopsis: null,
    poster_path: null,
    release_status: "ongoing",
    feature_rank: null,
    published_at: "2026-11-01T00:00:00Z",
    tags: [],
    episode_count: 3,
    free_episode_count: 1,
    latest_episode_at: null,
    ...extra,
  };
}

function episode(seriesId: string, extra: Partial<FeedEpisode> = {}): FeedEpisode {
  return {
    id: `${seriesId}-ep1`,
    series_id: seriesId,
    number: 1,
    title: null,
    access: "free",
    duration_seconds: 120,
    published_at: "2026-11-01T00:00:00Z",
    has_captions: false,
    like_count: 0,
    comment_count: 0,
    ...extra,
  };
}

describe("buildCards", () => {
  it("makes a card of each series whose episode 1 is live and free, in the ranked order", () => {
    const list = [series("b", { feature_rank: 2 }), series("a", { feature_rank: 1 }), series("c")];
    const cards = buildCards(list, [episode("a"), episode("b"), episode("c")], NO_SIGNALS, NOW);
    expect(cards.map((card) => card.series.id)).toEqual(["a", "b", "c"]);
    expect(cards[0]!.episode.id).toBe("a-ep1");
    expect(cards.map((card) => card.reason)).toEqual([null, null, null]);
  });

  it("leaves out a series with no live episode 1, or a locked one", () => {
    const list = [series("live"), series("none"), series("locked")];
    const episodes = [episode("live"), episode("locked", { access: "locked" }), episode("none", { number: 2 })];
    expect(buildCards(list, episodes, NO_SIGNALS, NOW).map((card) => card.series.id)).toEqual(["live"]);
  });

  it("is empty with no live series", () => {
    expect(buildCards([], [], NO_SIGNALS, NOW)).toEqual([]);
    expect(buildCards([series("a")], [], NO_SIGNALS, NOW)).toEqual([]);
  });
});

describe("holdOrder", () => {
  const card = (id: string, extra: Partial<SeriesRow> = {}, likes = 0): FeedCard => ({
    series: series(id, extra),
    episode: episode(id, { like_count: likes }),
    reason: null,
  });

  it("keeps the order and takes each card's fresh rows", () => {
    const previous = [card("a"), card("b"), card("c")];
    const fresh = [card("c", { title: "C, renamed" }, 5), card("a"), card("b")];
    const held = holdOrder(previous, fresh, new Set());
    expect(held.map((entry) => entry.series.id)).toEqual(["a", "b", "c"]);
    expect(held[2]!.series.title).toBe("C, renamed");
    expect(held[2]!.episode.like_count).toBe(5);
  });

  it("adds a new series after the last card", () => {
    const held = holdOrder([card("a"), card("b")], [card("new"), card("b"), card("a"), card("newer")], new Set());
    expect(held.map((entry) => entry.series.id)).toEqual(["a", "b", "new", "newer"]);
  });

  it("drops a series that left, unless it is on screen or next to it", () => {
    const previous = [card("a"), card("b"), card("c"), card("d")];
    const fresh = [card("a"), card("d")];
    expect(holdOrder(previous, fresh, new Set()).map((entry) => entry.series.id)).toEqual(["a", "d"]);
    expect(holdOrder(previous, fresh, cardsAround(previous, 1)).map((entry) => entry.series.id)).toEqual([
      "a",
      "b",
      "c",
      "d",
    ]);
  });

  it("gives the fresh order when nothing was held before", () => {
    const fresh = [card("b"), card("a")];
    expect(holdOrder([], fresh, new Set())).toEqual(fresh);
  });
});

describe("cardsAround", () => {
  it("is the card on screen and its two neighbours, inside the list", () => {
    const cards = [card("a"), card("b"), card("c")];
    expect([...cardsAround(cards, 0)]).toEqual(["a", "b"]);
    expect([...cardsAround(cards, 1)]).toEqual(["a", "b", "c"]);
    expect([...cardsAround(cards, 2)]).toEqual(["b", "c"]);
    expect([...cardsAround([], 0)]).toEqual([]);
  });

  function card(id: string): FeedCard {
    return { series: series(id), episode: episode(id), reason: null };
  }
});
