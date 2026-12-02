/// <reference types="jest" />

import { QueryClient } from "@tanstack/react-query";

import { invalidateCatalog } from "@/lib/catalog-sync";
import type { LibraryItem } from "@/lib/queries/library-items";
import type { UpdateRow } from "@/lib/queries/updates";
import { queryKeys } from "@/lib/query-keys";
import {
  buildNewStories,
  buildUpdates,
  latestSeen,
  mergeInbox,
  newestUpdateAt,
  seenAtFromAccount,
  storyChapterCount,
  unreadCount,
  updateAge,
  updateChapterLabel,
  updatesBellLabel,
} from "@/lib/updates";
import { useUpdatesStore } from "@/store/updates-store";
import type { CarouselBookRow } from "@/types/catalog";

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

// The Updates inbox behind Discover's bell (2026-09-30).

const MINUTE = 60_000;
const at = (iso: string) => Date.parse(iso);

function listItem(bookId: string, addedAt: string, title = `Book ${bookId}`): LibraryItem {
  return {
    id: `item-${bookId}`,
    book_id: bookId,
    created_at: addedAt,
    book: { id: bookId, title, author: null, cover_path: `${bookId}/cover.webp`, chapter_count: 10, audio_count: 0 },
  };
}

function row(id: string, bookId: string, number: number, createdAt: string, overrides: Partial<UpdateRow> = {}): UpdateRow {
  return {
    id,
    book_id: bookId,
    number,
    title: `Title ${number}`,
    access: "free",
    has_text: true,
    has_audio: false,
    created_at: createdAt,
    ...overrides,
  };
}

const MY_LIST = [listItem("whispers", "2026-09-30T13:50:00Z"), listItem("eclipse", "2026-09-01T10:00:00Z")];

describe("buildUpdates", () => {
  it("lists chapters of books on My List added since the book was followed, newest first", () => {
    const items = buildUpdates(
      [
        row("w6", "whispers", 6, "2026-09-30T13:53:59Z"),
        row("w8", "whispers", 8, "2026-09-30T19:54:22Z"),
        row("e2", "eclipse", 2, "2026-09-20T09:00:00Z"),
        // Before Whispers was followed: not an update for this reader.
        row("w5", "whispers", 5, "2026-09-29T08:00:00Z"),
        // Not on My List (removed since the fetch).
        row("x1", "other", 1, "2026-09-30T19:00:00Z"),
        // Nothing in it yet.
        row("w9", "whispers", 9, "2026-09-30T19:55:00Z", { has_text: false, has_audio: false }),
      ],
      MY_LIST,
      null,
    );
    expect(items.map((item) => item.chapterId)).toEqual(["w8", "w6", "e2"]);
    expect(items[0]).toMatchObject({ bookTitle: "Book whispers", coverPath: "whispers/cover.webp", number: 8 });
  });

  it("marks as new only what was added after the reader last looked", () => {
    const rows = [row("w8", "whispers", 8, "2026-09-30T19:54:22Z"), row("w6", "whispers", 6, "2026-09-30T13:53:59Z")];
    expect(buildUpdates(rows, MY_LIST, null).map((item) => item.isNew)).toEqual([true, true]);
    expect(buildUpdates(rows, MY_LIST, at("2026-09-30T14:00:00Z")).map((item) => item.isNew)).toEqual([true, false]);
    // Seen up to the newest chapter itself: nothing new.
    expect(unreadCount(buildUpdates(rows, MY_LIST, at("2026-09-30T19:54:22Z")))).toBe(0);
  });

  it("drops rows the view types as null", () => {
    const items = buildUpdates(
      [row("a", "whispers", 7, "2026-09-30T14:00:00Z", { id: null }), row("b", "whispers", 7, "not a time")],
      MY_LIST,
      null,
    );
    expect(items).toEqual([]);
  });
});

function story(id: string, createdAt: string | null, overrides: Partial<CarouselBookRow> = {}): CarouselBookRow {
  return {
    id,
    title: `Story ${id}`,
    author: "An Author",
    genres: ["fantasy"],
    cover_path: `${id}/cover.webp`,
    chapter_count: 15,
    audio_count: 0,
    free_chapter_count: 3,
    total_duration_seconds: null,
    created_at: createdAt,
    updated_at: createdAt,
    // As books_catalog gives it for a story with no stamp of its own.
    published_at: createdAt,
    ...overrides,
  };
}

// Decisions — 2026-10-06, "The bell announces new stories".
describe("buildNewStories", () => {
  const NOW = at("2026-10-06T14:00:00Z");
  const JOINED = at("2026-09-01T00:00:00Z");

  it("lists the stories published since the reader joined that they don't follow, newest first", () => {
    const stories = buildNewStories(
      [
        story("old-news", "2026-09-10T09:00:00Z"),
        story("whispers", "2026-09-23T11:33:00Z"),
        story("fresh", "2026-10-06T13:48:44Z", { title: "THEY INVADED THE WRONG PLANET", chapter_count: 15 }),
        story("midway", "2026-09-30T09:00:00Z"),
      ],
      MY_LIST,
      { joinedAt: JOINED, seenAt: null, now: NOW },
    );
    // Whispers is on My List: its chapters are the updates, not the story.
    expect(stories.map((item) => item.bookId)).toEqual(["fresh", "midway", "old-news"]);
    expect(stories[0]).toMatchObject({
      kind: "story",
      title: "THEY INVADED THE WRONG PLANET",
      author: "An Author",
      chapterCount: 15,
      coverPath: "fresh/cover.webp",
      publishedAt: "2026-10-06T13:48:44Z",
    });
  });

  it("marks as new only what was created after the reader last looked", () => {
    const books = [story("fresh", "2026-10-06T13:48:44Z"), story("midway", "2026-09-30T09:00:00Z")];
    const isNew = (seenAt: number | null) =>
      buildNewStories(books, [], { joinedAt: JOINED, seenAt, now: NOW }).map((item) => item.isNew);
    expect(isNew(null)).toEqual([true, true]);
    expect(isNew(at("2026-10-01T00:00:00Z"))).toEqual([true, false]);
    // Seen up to the newest story itself: nothing new, but still listed.
    expect(isNew(at("2026-10-06T13:48:44Z"))).toEqual([false, false]);
  });

  it("holds back a story older than the inbox's 30 days, whenever the reader joined", () => {
    // Only the window excludes it here: the account is older still.
    const stories = buildNewStories([story("too-old", "2026-08-15T09:00:00Z"), story("inside", "2026-09-10T09:00:00Z")], [], {
      joinedAt: at("2026-07-01T00:00:00Z"),
      seenAt: null,
      now: NOW,
    });
    expect(stories.map((item) => item.bookId)).toEqual(["inside"]);
  });

  it("holds back a story that was already there when the account joined", () => {
    // Only the floor excludes it here: it is inside the 30 days.
    const stories = buildNewStories(
      [story("before-joining", "2026-09-20T09:00:00Z"), story("after-joining", "2026-09-25T09:00:00Z")],
      [],
      { joinedAt: at("2026-09-22T00:00:00Z"), seenAt: null, now: NOW },
    );
    expect(stories.map((item) => item.bookId)).toEqual(["after-joining"]);
  });

  it("sets no floor while the account's join time is unknown", () => {
    const stories = buildNewStories([story("midway", "2026-09-30T09:00:00Z")], [], {
      joinedAt: null,
      seenAt: null,
      now: NOW,
    });
    expect(stories).toHaveLength(1);
  });

  it("drops rows the view types as null, and names an untitled story", () => {
    const stories = buildNewStories(
      [
        story("a", null),
        story("b", "not a time"),
        { ...story("c", "2026-10-06T10:00:00Z"), id: null },
        story("d", "2026-10-06T11:00:00Z", { title: "  ", author: " " }),
      ],
      [],
      { joinedAt: JOINED, seenAt: null, now: NOW },
    );
    expect(stories).toHaveLength(1);
    expect(stories[0]).toMatchObject({ bookId: "d", title: "Untitled", author: null });
  });

  it("counts only the new ones, and moves 'seen' to the newest", () => {
    const stories = buildNewStories([story("fresh", "2026-10-06T13:48:44Z"), story("midway", "2026-09-30T09:00:00Z")], [], {
      joinedAt: JOINED,
      seenAt: at("2026-10-01T00:00:00Z"),
      now: NOW,
    });
    expect(unreadCount(stories)).toBe(1);
    expect(newestUpdateAt(stories)).toBe(at("2026-10-06T13:48:44Z"));
  });

  // Decisions — 2026-10-06, "A story is new from when it went live".
  it("dates a story by when it went live, not when its draft was started", () => {
    // Created two months before, published yesterday: inside the window, and new.
    const stories = buildNewStories(
      [story("long-draft", "2026-08-01T09:00:00Z", { published_at: "2026-10-05T12:00:00Z" })],
      [],
      { joinedAt: at("2026-07-01T00:00:00Z"), seenAt: at("2026-10-01T00:00:00Z"), now: NOW },
    );
    expect(stories).toHaveLength(1);
    expect(stories[0]).toMatchObject({ publishedAt: "2026-10-05T12:00:00Z", isNew: true });
  });

  it("announces a story whose draft was started before the reader last looked and went live after", () => {
    // The weakness of dating by creation: the draft predates the look, so the
    // story read as already seen the day it went live.
    const seenAt = at("2026-09-30T21:24:29.451Z");
    const draftThenLive = story("draft-then-live", "2026-09-29T09:00:00Z", { published_at: "2026-10-06T13:52:55Z" });
    expect(unreadCount(buildNewStories([draftThenLive], [], { joinedAt: JOINED, seenAt, now: NOW }))).toBe(1);
    // Dated by its creation, as before, it would have counted for nothing.
    const asBefore = { ...draftThenLive, published_at: draftThenLive.created_at };
    expect(unreadCount(buildNewStories([asBefore], [], { joinedAt: JOINED, seenAt, now: NOW }))).toBe(0);
  });

  it("reads created_at for a row with no published_at: a story live before the column, or a row cached by an older build", () => {
    const cachedByAnOlderBuild = Object.assign(story("cached", "2026-10-03T09:00:00Z"), { published_at: undefined });
    const stories = buildNewStories(
      [story("never-stamped", "2026-10-02T09:00:00Z", { published_at: null }), cachedByAnOlderBuild],
      [],
      { joinedAt: JOINED, seenAt: null, now: NOW },
    );
    expect(stories.map((item) => [item.bookId, item.publishedAt])).toEqual([
      ["cached", "2026-10-03T09:00:00Z"],
      ["never-stamped", "2026-10-02T09:00:00Z"],
    ]);
  });

  it("orders stories by when they went live, whatever order they were created in", () => {
    const stories = buildNewStories(
      [
        story("created-late-live-early", "2026-10-01T09:00:00Z", { published_at: "2026-10-02T09:00:00Z" }),
        story("created-early-live-late", "2026-09-30T09:00:00Z", { published_at: "2026-10-05T09:00:00Z" }),
      ],
      [],
      { joinedAt: JOINED, seenAt: null, now: NOW },
    );
    expect(stories.map((item) => item.bookId)).toEqual(["created-early-live-late", "created-late-live-early"]);
  });

  it("is the owner's case of 2026-10-06: a new story, Whispers on My List and nothing new in it", () => {
    // Their account had last looked at Updates on 2026-09-30, at Whispers' chapter 11.
    const seenAt = at("2026-09-30T21:24:29.451Z");
    const catalogue = [
      story("they-invaded", "2026-10-06T13:48:44Z"),
      story("whispers", "2026-09-23T11:33:26Z"),
      story("eclipse", "2026-09-23T10:22:16Z"),
      story("man-of-ashes", "2026-09-17T15:10:49Z"),
    ];
    const chapters = buildUpdates(
      [row("w11", "whispers", 11, "2026-09-30T21:24:29.451266Z"), row("w10", "whispers", 10, "2026-09-30T21:22:45Z")],
      MY_LIST,
      seenAt,
    );
    const stories = buildNewStories(catalogue, MY_LIST, { joinedAt: at("2026-09-15T00:00:00Z"), seenAt, now: NOW });
    // Before: the bell counted chapters only, so it read 0. Now the new story lights it.
    expect({ chapters: unreadCount(chapters), stories: unreadCount(stories) }).toEqual({ chapters: 0, stories: 1 });
    expect(stories.find((item) => item.isNew)?.bookId).toBe("they-invaded");
  });
});

describe("the inbox", () => {
  it("lists chapters and stories together, newest first, a chapter ahead of a story at the same moment", () => {
    const chapters = buildUpdates(
      [row("w6", "whispers", 6, "2026-09-30T13:53:59Z"), row("w8", "whispers", 8, "2026-09-30T19:54:22Z")],
      MY_LIST,
      null,
    );
    const stories = buildNewStories(
      [story("fresh", "2026-10-06T13:48:44Z"), story("same-moment", "2026-09-30T19:54:22Z")],
      [],
      { joinedAt: null, seenAt: null, now: at("2026-10-06T14:00:00Z") },
    );
    const items = mergeInbox(chapters, stories);
    expect(items.map((item) => (item.kind === "story" ? `story:${item.bookId}` : item.chapterId))).toEqual([
      "story:fresh",
      "w8",
      "story:same-moment",
      "w6",
    ]);
  });

  it("places a story among the chapters by when it went live, and moves 'seen' to that time", () => {
    const chapters = buildUpdates([row("w8", "whispers", 8, "2026-10-03T19:54:22Z")], MY_LIST, null);
    const stories = buildNewStories(
      [story("live-late", "2026-10-01T09:00:00Z", { published_at: "2026-10-05T09:00:00Z" })],
      [],
      { joinedAt: null, seenAt: null, now: at("2026-10-06T14:00:00Z") },
    );
    // Created before the chapter, live after it: the story is the newest row.
    const items = mergeInbox(chapters, stories);
    expect(items.map((item) => (item.kind === "story" ? `story:${item.bookId}` : item.chapterId))).toEqual(["story:live-late", "w8"]);
    expect(newestUpdateAt(items)).toBe(at("2026-10-05T09:00:00Z"));
  });

  it("says what is new on the bell, in words, since a dot is colour alone", () => {
    expect(updatesBellLabel({ chapters: 0, stories: 0 })).toBe("Updates");
    expect(updatesBellLabel({ chapters: 1, stories: 0 })).toBe("Updates, 1 new chapter");
    expect(updatesBellLabel({ chapters: 3, stories: 0 })).toBe("Updates, 3 new chapters");
    expect(updatesBellLabel({ chapters: 0, stories: 1 })).toBe("Updates, 1 new story");
    expect(updatesBellLabel({ chapters: 0, stories: 2 })).toBe("Updates, 2 new stories");
    expect(updatesBellLabel({ chapters: 2, stories: 1 })).toBe("Updates, 1 new story and 2 new chapters");
  });

  it("counts a story's chapters, and says nothing when the count is unknown", () => {
    expect(storyChapterCount(15)).toBe("15 chapters");
    expect(storyChapterCount(1)).toBe("1 chapter");
    expect(storyChapterCount(0)).toBeNull();
    expect(storyChapterCount(null)).toBeNull();
  });
});

describe("seen", () => {
  it("moves to the newest chapter's server time, never the phone's clock", () => {
    const items = buildUpdates(
      [row("w6", "whispers", 6, "2026-09-30T13:53:59Z"), row("w8", "whispers", 8, "2026-09-30T19:54:22Z")],
      MY_LIST,
      null,
    );
    expect(newestUpdateAt(items)).toBe(at("2026-09-30T19:54:22Z"));
    expect(newestUpdateAt([])).toBeNull();
  });

  it("reads the account's copy as untrusted", () => {
    expect(seenAtFromAccount({ updates: { seenAt: "2026-09-30T19:54:22.000Z" } })).toBe(at("2026-09-30T19:54:22Z"));
    expect(seenAtFromAccount({ onboarding: { genres: [] } })).toBeNull();
    expect(seenAtFromAccount({ updates: { seenAt: "yesterday" } })).toBeNull();
    expect(seenAtFromAccount({ updates: { seenAt: 5 } })).toBeNull();
    expect(seenAtFromAccount(undefined)).toBeNull();
  });

  it("takes the later of the phone's and the account's", () => {
    expect(latestSeen(null, null)).toBeNull();
    expect(latestSeen(5, null)).toBe(5);
    expect(latestSeen(null, 7)).toBe(7);
    expect(latestSeen(5, 7)).toBe(7);
  });

  it("never moves the phone's copy back, and starts again for another account", () => {
    const store = useUpdatesStore.getState();
    store.clear();
    store.markSeen("user_a", 100);
    store.markSeen("user_a", 50);
    expect(useUpdatesStore.getState()).toMatchObject({ userId: "user_a", seenAt: 100 });
    store.markSeen("user_b", 20);
    expect(useUpdatesStore.getState()).toMatchObject({ userId: "user_b", seenAt: 20 });
    store.clear();
    expect(useUpdatesStore.getState()).toMatchObject({ userId: null, seenAt: null });
  });
});

describe("words", () => {
  it("names the chapter", () => {
    expect(updateChapterLabel(8, "chrus")).toBe("Chapter 8: chrus");
    expect(updateChapterLabel(8, "  ")).toBe("Chapter 8");
    expect(updateChapterLabel(8, null)).toBe("Chapter 8");
  });

  it("says how long ago, and a phone clock behind the server's reads as just now", () => {
    const now = at("2026-09-30T20:00:00Z");
    expect(updateAge(now + 30_000, now, null).shown).toBe("Just now");
    expect(updateAge(now - 30_000, now, null).shown).toBe("Just now");
    expect(updateAge(now - 5 * MINUTE, now, null)).toEqual({ shown: "5 min ago", spoken: "5 minutes ago" });
    expect(updateAge(now - 61 * MINUTE, now, null)).toEqual({ shown: "1 h ago", spoken: "1 hour ago" });
    expect(updateAge(now - 30 * 60 * MINUTE, now, null).shown).toBe("Yesterday");
    expect(updateAge(now - 4 * 24 * 60 * MINUTE, now, null).shown).toBe("4 days ago");
    expect(updateAge(now - 10 * 24 * 60 * MINUTE, now, "20 Sept 2026").shown).toBe("20 Sept 2026");
  });
});

describe("catalog sync", () => {
  it("marks every account's Updates stale on any catalog change, so the bell's dot comes at once", async () => {
    const client = new QueryClient();
    const key = queryKeys.updates.byBooks("user_a", ["whispers"]);
    client.setQueryData(key, []);
    await invalidateCatalog(client, { bookIds: ["whispers"], chapterIds: ["w9"] });
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    client.clear();
  });

  it("marks Discover's newest stories stale too: a story published reaches the bell live", async () => {
    const client = new QueryClient();
    // The bell reads Discover's own list, under its own key (`useUpdatesData()`).
    const key = queryKeys.catalog.byTab("discover", null);
    client.setQueryData(key, []);
    await invalidateCatalog(client, { bookIds: ["they-invaded"], chapterIds: [] });
    expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    client.clear();
  });
});
