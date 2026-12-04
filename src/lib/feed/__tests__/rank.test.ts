/// <reference types="jest" />

import {
  NO_SIGNALS,
  rankSeries,
  reasonText,
  reasonWord,
  type FeedSignals,
  type RankableSeries,
  type SeriesHistory,
} from "@/lib/feed/rank";

// The feed's order (architecture § 12.1; D19): each rule, the order with no
// history, a stable order and both reasons.

const NOW = Date.parse("2026-12-04T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

function daysAgo(days: number): string {
  return new Date(NOW - days * DAY).toISOString();
}

/** A tag as `series_catalog.tags` lists it; the id is the slug with a prefix, so tests read. */
function tag(slug: string, kind: "genre" | "trope" = "genre") {
  return { id: `tag:${slug}`, slug, label: slug.charAt(0).toUpperCase() + slug.slice(1), kind, sort: 0 };
}

function series(id: string, tags: string[], extra: Partial<RankableSeries> = {}): RankableSeries {
  return {
    id,
    title: `Series ${id}`,
    tags: tags.map((slug) => tag(slug)),
    feature_rank: null,
    published_at: daysAgo(90),
    ...extra,
  };
}

function history(seriesId: string, extra: Partial<SeriesHistory> = {}): SeriesHistory {
  return { seriesId, episodesFinished: 1, finished: false, lastWatchedAt: daysAgo(1), ...extra };
}

const signals = (extra: Partial<FeedSignals> = {}): FeedSignals => ({ ...NO_SIGNALS, now: NOW, ...extra });

function ids(list: RankableSeries[], extra: Partial<FeedSignals> = {}): string[] {
  return rankSeries(list, signals(extra)).map((entry) => entry.series.id);
}

describe("the order with no history", () => {
  it("is the editorial order: feature_rank lowest first, the unranked last, then the newest, then the id", () => {
    const list = [
      series("c-old", ["romance"], { published_at: daysAgo(200) }),
      series("b-new", ["romance"], { published_at: daysAgo(2) }),
      series("ranked-2", ["fantasy"], { feature_rank: 2 }),
      series("ranked-1", ["vampire"], { feature_rank: 1, published_at: daysAgo(300) }),
      series("a-new", ["werewolf"], { published_at: daysAgo(2) }),
    ];
    expect(ids(list)).toEqual(["ranked-1", "ranked-2", "a-new", "b-new", "c-old"]);
  });

  it("gives every series no reason", () => {
    const ranked = rankSeries([series("a", ["romance"]), series("b", [])], signals());
    expect(ranked.map((entry) => entry.reason)).toEqual([null, null]);
    expect(ranked.map((entry) => reasonWord(entry.reason))).toEqual(["featured", "featured"]);
  });

  it("offers a series with no tags, and copes with tags that aren't a list", () => {
    const odd = [series("none", []), { ...series("x", ["romance"]), tags: "romance" }, series("ok", ["romance"])];
    expect(ids(odd, { tastes: ["tag:romance"] })).toEqual(["ok", "none", "x"]);
  });
});

describe("rule 2: a finished series is never offered", () => {
  it("leaves out the series the viewer finished, and keeps one they only started", () => {
    const list = [series("done", ["romance"]), series("started", ["romance"]), series("fresh", ["romance"])];
    // The two left tie on their tag, so the id orders them: a started series gets no lift of its own.
    expect(
      ids(list, {
        history: [history("done", { finished: true, episodesFinished: 12 }), history("started")],
      }),
    ).toEqual(["fresh", "started"]);
  });
});

describe("interest", () => {
  it("ranks a series that matches a taste above one that doesn't, and says why", () => {
    const list = [series("a-other", ["fantasy"]), series("b-taste", ["werewolf"])];
    const ranked = rankSeries(list, signals({ tastes: ["tag:werewolf"] }));
    expect(ranked.map((entry) => entry.series.id)).toEqual(["b-taste", "a-other"]);
    expect(ranked[0]!.reason).toEqual({ kind: "taste", label: "Werewolf" });
    expect(reasonText(ranked[0]!.reason!)).toBe("Because you like Werewolf");
    expect(reasonWord(ranked[0]!.reason)).toBe("taste");
    expect(ranked[1]!.reason).toBeNull();
  });

  it("prefers a series that matches two tastes to one that matches one", () => {
    const list = [series("one", ["romance"]), series("two", ["romance", "werewolf", "x"])];
    expect(ids(list, { tastes: ["tag:romance", "tag:werewolf"] })).toEqual(["two", "one"]);
  });

  it("prefers a series that is wholly the viewer's taste to one with it among many tags", () => {
    // The long tag list is the newer series, so only the tag count can put the other first.
    const list = [
      series("many", ["romance", "x", "y", "z"], { published_at: daysAgo(80) }),
      series("one", ["romance"]),
    ];
    expect(ids(list, { tastes: ["tag:romance"] })).toEqual(["one", "many"]);
  });

  it("learns from a followed series' tags, without naming a reason", () => {
    const list = [series("followed", ["vampire"]), series("a-romance", ["romance"]), series("b-vampire", ["vampire"])];
    const ranked = rankSeries(list, signals({ follows: ["followed"] }));
    // Both vampire series lead, in id order; the romance one, with no interest, follows.
    expect(ranked.map((entry) => entry.series.id)).toEqual(["b-vampire", "followed", "a-romance"]);
    expect(ranked.map((entry) => entry.reason)).toEqual([null, null, null]);
  });

  it("names the series the viewer finished, in title case", () => {
    const list = [
      series("done", ["dark_romance", "romance"], { title: "(PART 1) WHISPERS IN THE MIST" }),
      series("eclipse", ["romance"]),
      series("wolves", ["werewolf"]),
    ];
    const ranked = rankSeries(list, signals({ history: [history("done", { finished: true })] }));
    expect(ranked.map((entry) => entry.series.id)).toEqual(["eclipse", "wolves"]);
    expect(reasonText(ranked[0]!.reason!)).toBe("Because you finished (Part 1) Whispers in the Mist");
    expect(reasonWord(ranked[0]!.reason)).toBe("finished");
  });

  it("weighs a finished series above a taste, and a taste above a partial watch", () => {
    // One series the viewer holds for each signal, and one more to offer in the same tag.
    const list = [
      series("f", ["a"]),
      series("w", ["c"]),
      series("ra", ["a"]),
      series("rb", ["b"]),
      series("rc", ["c"]),
    ];
    expect(
      ids(list, {
        tastes: ["tag:b"],
        history: [history("f", { finished: true }), history("w", { episodesFinished: 1 })],
      }),
    ).toEqual(["ra", "rb", "rc", "w"]);
  });

  it("counts a series for more the more episodes the viewer finished", () => {
    // The tag of the deeper watch sorts last by id, so only its weight can put it first.
    const list = [
      series("deep", ["fantasy"]),
      series("shallow", ["romance"]),
      series("z-like-deep", ["fantasy"]),
      series("a-like-shallow", ["romance"]),
    ];
    expect(
      ids(list, {
        history: [history("deep", { episodesFinished: 5 }), history("shallow", { episodesFinished: 1 })],
      }),
    ).toEqual(["deep", "z-like-deep", "a-like-shallow", "shallow"]);
  });

  it("fades a habit with time, but never to nothing", () => {
    const list = [series("old", ["fantasy"]), series("new", ["romance"]), series("f", ["fantasy"]), series("r", ["romance"])];
    expect(
      ids(list, {
        history: [
          history("old", { finished: true, lastWatchedAt: daysAgo(120) }),
          history("new", { finished: true, lastWatchedAt: daysAgo(1) }),
        ],
      }),
    ).toEqual(["r", "f"]);
    expect(ids(list, { history: [history("old", { finished: true, lastWatchedAt: daysAgo(400) })] })).toEqual([
      "f",
      "new",
      "r",
    ]);
  });

  it("ignores a follow or a watch of a series the catalogue doesn't hold", () => {
    const list = [series("b", ["romance"]), series("a", ["fantasy"])];
    expect(ids(list, { follows: ["gone"], history: [history("gone")] })).toEqual(["a", "b"]);
  });
});

describe("rule 3: variety", () => {
  it("fills no more than two of the first five places from one tag", () => {
    const list = [
      ...["r1", "r2", "r3", "r4"].map((id) => series(id, ["romance"], { published_at: daysAgo(1) })),
      series("w1", ["werewolf"], { published_at: daysAgo(80) }),
      series("w2", ["werewolf"], { published_at: daysAgo(81) }),
      series("f1", ["fantasy"], { published_at: daysAgo(82) }),
    ];
    const order = ids(list, { tastes: ["tag:romance", "tag:werewolf", "tag:fantasy"] });
    expect(order.slice(0, 5).filter((id) => id.startsWith("r"))).toHaveLength(2);
    expect(order).toHaveLength(7);
  });

  it("applies to the editorial order too, on each series' main tag", () => {
    const list = [
      ...["r1", "r2", "r3"].map((id, index) => series(id, ["romance", "fated_mates"], { feature_rank: index + 1 })),
      series("v1", ["vampire"], { feature_rank: 4 }),
    ];
    expect(ids(list)).toEqual(["r1", "r2", "v1", "r3"]);
  });

  it("falls back to the best of what is left when nothing else is on offer", () => {
    const list = ["r1", "r2", "r3", "r4"].map((id) => series(id, ["romance"]));
    expect(ids(list, { tastes: ["tag:romance"] })).toEqual(["r1", "r2", "r3", "r4"]);
  });
});

describe("a stable order", () => {
  it("gives the same order whatever order the catalogue came in", () => {
    const list = ["c", "a", "b"].map((id) => series(id, ["romance"]));
    expect(ids(list, { tastes: ["tag:romance"] })).toEqual(ids([...list].reverse(), { tastes: ["tag:romance"] }));
    expect(ids(list)).toEqual(ids([...list].reverse()));
  });

  it("dates a series by when it went live, and puts one with no date last", () => {
    const list = [
      series("undated", ["romance"], { published_at: null }),
      series("newer", ["romance"], { published_at: daysAgo(2) }),
      series("older", ["romance"], { published_at: daysAgo(100) }),
    ];
    expect(ids(list)).toEqual(["newer", "older", "undated"]);
  });
});

describe("the captions", () => {
  it("names the tag by its own label and the series in title case", () => {
    expect(reasonText({ kind: "taste", label: "Fated mates" })).toBe("Because you like Fated mates");
    expect(reasonText({ kind: "finished", title: "SHADOW OF THE MOON" })).toBe("Because you finished Shadow of the Moon");
  });
});
