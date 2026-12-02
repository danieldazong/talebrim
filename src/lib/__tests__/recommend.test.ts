import { rankPicks, reasonText, type RecommendBook, type Signals } from "@/lib/recommend";

const NOW = Date.parse("2026-10-08T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;

function daysAgo(days: number): string {
  return new Date(NOW - days * DAY).toISOString();
}

function story(id: string, genres: string[] | null, extra: Partial<RecommendBook> = {}): RecommendBook {
  return {
    id,
    title: `Story ${id}`,
    author: `Author ${id}`,
    genres,
    audio_count: 0,
    published_at: daysAgo(90),
    created_at: daysAgo(90),
    ...extra,
  };
}

const NO_SIGNALS: Signals = { picks: [], saved: [], started: [], downloaded: [], now: NOW };

function ids(books: RecommendBook[], signals: Partial<Signals>): string[] {
  const result = rankPicks(books, { ...NO_SIGNALS, ...signals });
  return result.status === "ranked" ? result.picks.map((pick) => pick.book.id ?? "") : [];
}

describe("the cold-start ladder", () => {
  const books = [story("a", ["romance"]), story("b", ["fantasy"])];

  it("asks a reader with no picks and no habits what they like, and ranks nothing", () => {
    expect(rankPicks(books, NO_SIGNALS)).toEqual({ status: "invite" });
  });

  it("is empty, not an invitation, when the reader picked genres no story has", () => {
    expect(rankPicks(books, { ...NO_SIGNALS, picks: ["vampire"] })).toEqual({ status: "empty" });
  });

  it("ranks from the picks alone", () => {
    expect(ids(books, { picks: ["fantasy"] })).toEqual(["b"]);
  });

  it("ranks from habits alone, with no picks", () => {
    const pool = [story("saved", ["romance"]), story("a", ["romance"]), story("b", ["fantasy"])];
    expect(ids(pool, { saved: [{ bookId: "saved", savedAt: daysAgo(1) }] })).toEqual(["a"]);
  });

  it("is an invitation when the only habits are on stories the app can't see", () => {
    expect(rankPicks(books, { ...NO_SIGNALS, saved: [{ bookId: "gone", savedAt: daysAgo(1) }] })).toEqual({
      status: "invite",
    });
  });
});

describe("picks match any genre, not all of them", () => {
  // The old rail asked for a story with every picked genre, so a reader who
  // picked two saw nothing.
  const books = [
    story("romance", ["romance"]),
    story("wolf", ["werewolf"]),
    story("both", ["romance", "werewolf"]),
    story("fantasy", ["fantasy"]),
  ];

  it("lists a story with either genre and leaves out one with neither", () => {
    expect(ids(books, { picks: ["romance", "werewolf"] }).sort()).toEqual(["both", "romance", "wolf"]);
  });

  it("puts the story that matches both ahead of those that match one", () => {
    expect(ids(books, { picks: ["romance", "werewolf"] })[0]).toBe("both");
  });

  it("copes with a story that has no genres, or a null id", () => {
    const odd = [story("none", null), { ...story("x", ["romance"]), id: null }, story("ok", ["romance"])];
    expect(ids(odd, { picks: ["romance"] })).toEqual(["ok"]);
  });
});

describe("what the reader already has is not offered back", () => {
  const books = [
    story("saved", ["romance"]),
    story("started", ["romance"]),
    story("downloaded", ["romance"]),
    story("fresh", ["romance"]),
  ];

  it("leaves out stories saved, started or downloaded", () => {
    expect(
      ids(books, {
        picks: ["romance"],
        saved: [{ bookId: "saved", savedAt: daysAgo(2) }],
        started: [{ bookId: "started", chapter: 2, mode: "text", at: daysAgo(2) }],
        downloaded: ["downloaded"],
      }),
    ).toEqual(["fresh"]);
  });
});

describe("habits count for more than picks, and the caption says which", () => {
  const books = [
    story("whispers", ["dark_romance", "romance"], { title: "(PART 1) Whispers In the Mist" }),
    story("eclipse", ["romance"]),
    story("wolves", ["werewolf"]),
  ];

  it("ranks by what the reader saved, and names it", () => {
    const result = rankPicks(books, {
      ...NO_SIGNALS,
      picks: ["werewolf"],
      saved: [{ bookId: "whispers", savedAt: daysAgo(1) }],
    });
    expect(result.status).toBe("ranked");
    if (result.status !== "ranked") return;
    expect(result.picks.map((pick) => pick.book.id)).toEqual(["eclipse", "wolves"]);
    expect(reasonText(result.picks[0]!.reason)).toBe("Because you saved (Part 1) Whispers in the Mist");
    // The pick still has its own caption.
    expect(reasonText(result.picks[1]!.reason)).toBe("Because you like Werewolf");
  });

  it("says read or listened to for a story the reader started", () => {
    const read = rankPicks(books, {
      ...NO_SIGNALS,
      started: [{ bookId: "whispers", chapter: 3, mode: "text", at: daysAgo(1) }],
    });
    const listened = rankPicks(books, {
      ...NO_SIGNALS,
      started: [{ bookId: "whispers", chapter: 3, mode: "audio", at: daysAgo(1) }],
    });
    expect(read.status === "ranked" && reasonText(read.picks[0]!.reason)).toBe(
      "Because you read (Part 1) Whispers in the Mist",
    );
    expect(listened.status === "ranked" && reasonText(listened.picks[0]!.reason)).toBe(
      "Because you listened to (Part 1) Whispers in the Mist",
    );
  });

  it("names a downloaded story", () => {
    const result = rankPicks(books, { ...NO_SIGNALS, downloaded: ["whispers"] });
    expect(result.status === "ranked" && reasonText(result.picks[0]!.reason)).toBe(
      "Because you downloaded (Part 1) Whispers in the Mist",
    );
  });

  it("weighs a saved story above a pick, and a pick above a download", () => {
    // One story the reader holds for each of the three, and one more to offer
    // in the same genre: only the weights set the order.
    const pool = [story("s", ["a"]), story("d", ["c"]), story("ra", ["a"]), story("rb", ["b"]), story("rc", ["c"])];
    expect(
      ids(pool, {
        picks: ["b"],
        saved: [{ bookId: "s", savedAt: daysAgo(0) }],
        downloaded: ["d"],
      }),
    ).toEqual(["ra", "rb", "rc"]);
  });
});

describe("a habit fades", () => {
  const books = [
    story("old", ["fantasy"]),
    story("new", ["romance"]),
    story("likeFantasy", ["fantasy"]),
    story("likeRomance", ["romance"]),
  ];

  it("prefers what the reader saved this week to what they saved months ago", () => {
    expect(
      ids(books, {
        saved: [
          { bookId: "old", savedAt: daysAgo(120) },
          { bookId: "new", savedAt: daysAgo(1) },
        ],
      }),
    ).toEqual(["likeRomance", "likeFantasy"]);
  });

  it("still counts an old habit a little", () => {
    expect(ids(books, { saved: [{ bookId: "old", savedAt: daysAgo(400) }] })).toEqual(["likeFantasy"]);
  });
});

describe("a started story counts for more the further the reader got", () => {
  // The genre of the deeper read sorts last by id, so only its weight can put it first.
  const books = [
    story("deep", ["fantasy"]),
    story("shallow", ["romance"]),
    story("z-like-deep", ["fantasy"]),
    story("a-like-shallow", ["romance"]),
  ];

  it("ranks the genre of the story read to chapter 5 above the one opened at chapter 1", () => {
    expect(
      ids(books, {
        started: [
          { bookId: "deep", chapter: 5, mode: "text", at: daysAgo(1) },
          { bookId: "shallow", chapter: 1, mode: "text", at: daysAgo(1) },
        ],
      }),
    ).toEqual(["z-like-deep", "a-like-shallow"]);
  });
});

describe("the boosts", () => {
  it("offers more from an author the reader follows, and says so", () => {
    const books = [
      story("saved", ["romance"], { author: "Ada Quill" }),
      story("same", ["fantasy"], { author: "ada quill " }),
      story("other", ["romance"]),
    ];
    const result = rankPicks(books, { ...NO_SIGNALS, saved: [{ bookId: "saved", savedAt: daysAgo(1) }] });
    expect(result.status).toBe("ranked");
    if (result.status !== "ranked") return;
    const same = result.picks.find((pick) => pick.book.id === "same");
    expect(reasonText(same!.reason)).toBe("More from Ada Quill");
  });

  it("never lists a story on a boost alone", () => {
    const books = [story("new", ["vampire"], { audio_count: 4, published_at: daysAgo(1) }), story("a", ["romance"])];
    expect(ids(books, { picks: ["romance"] })).toEqual(["a"]);
  });

  it("prefers narrated stories to a reader who mostly listens", () => {
    // The text story sorts first by id, so only the boost can put the other ahead.
    const books = [
      story("heard", ["fantasy"]),
      story("a-text", ["romance"]),
      story("b-narrated", ["romance"], { audio_count: 3 }),
    ];
    const listener = {
      started: [{ bookId: "heard", chapter: 3, mode: "audio" as const, at: daysAgo(1) }],
      picks: ["romance"],
    };
    expect(ids(books, listener)).toEqual(["b-narrated", "a-text"]);
    // A reader who reads gets no such lift.
    expect(ids(books, { ...listener, started: [{ ...listener.started[0]!, mode: "text" }] })).toEqual([
      "a-text",
      "b-narrated",
    ]);
  });

  it("lifts a story that went live in the last 30 days past one that matches a little better", () => {
    // A fantasy story saved 22 days ago weighs 0.9 of the picked romance, so
    // the old romance story leads on genre alone, 1.0 to 0.9. The fresh one's
    // lift of 0.15 takes it past.
    const books = [
      story("saved", ["fantasy"]),
      story("old-romance", ["romance"], { published_at: daysAgo(200), created_at: daysAgo(200) }),
      story("fresh-fantasy", ["fantasy"], { published_at: daysAgo(3), created_at: daysAgo(3) }),
    ];
    expect(ids(books, { picks: ["romance"], saved: [{ bookId: "saved", savedAt: daysAgo(22) }] })).toEqual([
      "fresh-fantasy",
      "old-romance",
    ]);
  });

  it("puts a story by an author the reader follows ahead of an equal match", () => {
    // The other story is newer, so the order is the boost's doing.
    const books = [
      story("saved", ["romance"], { author: "Ada Quill" }),
      story("newer", ["romance"], { published_at: daysAgo(60), created_at: daysAgo(60) }),
      story("hers", ["romance"], { author: "Ada Quill", published_at: daysAgo(80), created_at: daysAgo(80) }),
    ];
    expect(ids(books, { saved: [{ bookId: "saved", savedAt: daysAgo(1) }] })).toEqual(["hers", "newer"]);
  });

  it("prefers a story that is wholly the reader's taste to one with it among many genres", () => {
    // The long tag list is the newer story, so only the genre count can put the other first.
    const books = [
      story("many", ["romance", "x", "y", "z"], { published_at: daysAgo(80), created_at: daysAgo(80) }),
      story("one", ["romance"]),
    ];
    expect(ids(books, { picks: ["romance"] })).toEqual(["one", "many"]);
  });

  it("prefers a story that matches two of the reader's genres to one that matches one", () => {
    const books = [story("one", ["romance"]), story("two", ["romance", "werewolf", "x"])];
    expect(ids(books, { picks: ["romance", "werewolf"] })).toEqual(["two", "one"]);
  });

  it("dates a story by when it went live, and by its creation if that is all there is", () => {
    const books = [
      story("drafted long ago", ["romance"], { published_at: daysAgo(2), created_at: daysAgo(300) }),
      story("no stamp", ["romance"], { published_at: null, created_at: daysAgo(2) }),
      story("stale", ["romance"], { published_at: daysAgo(100), created_at: daysAgo(1) }),
    ];
    expect(ids(books, { picks: ["romance"] }).slice(-1)).toEqual(["stale"]);
  });
});

describe("variety", () => {
  it("fills no more than two of the first five places from one genre", () => {
    const books = [
      ...["r1", "r2", "r3", "r4"].map((id) => story(id, ["romance"], { published_at: daysAgo(1) })),
      story("w1", ["werewolf"], { published_at: daysAgo(80) }),
      story("w2", ["werewolf"], { published_at: daysAgo(81) }),
      story("f1", ["fantasy"], { published_at: daysAgo(82) }),
    ];
    const order = ids(books, { picks: ["romance", "werewolf", "fantasy"] });
    const front = order.slice(0, 5);
    expect(front.filter((id) => id.startsWith("r"))).toHaveLength(2);
    expect(order).toHaveLength(7);
  });

  it("falls back to the best of what is left when nothing else is on offer", () => {
    const books = ["r1", "r2", "r3", "r4"].map((id) => story(id, ["romance"]));
    expect(ids(books, { picks: ["romance"] })).toHaveLength(4);
  });

  it("is capped at twenty", () => {
    const books = Array.from({ length: 30 }, (_, index) => story(`b${index}`, ["romance"]));
    expect(ids(books, { picks: ["romance"] })).toHaveLength(20);
  });

  it("gives the same order every time", () => {
    const books = ["c", "a", "b"].map((id) => story(id, ["romance"]));
    expect(ids(books, { picks: ["romance"] })).toEqual(ids([...books].reverse(), { picks: ["romance"] }));
  });
});

describe("the captions", () => {
  it("names a genre the app has never heard of in words", () => {
    expect(reasonText({ kind: "pick", genre: "slow_burn" })).toBe("Because you like Slow Burn");
  });

  it("does not shout a title typed in capitals", () => {
    expect(reasonText({ kind: "saved", title: "THEY INVADED THE WRONG PLANET, EARTH WAS WAITING." })).toBe(
      "Because you saved They Invaded the Wrong Planet, Earth Was Waiting.",
    );
  });
});
