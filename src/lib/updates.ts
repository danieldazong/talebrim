// The Updates inbox behind Discover's bell — added 2026-09-30 (AGENTS.md,
// Decisions — 2026-09-30, "Updates inbox"). The pure parts: which chapters
// and, since 2026-10-06, which new stories show, which are new, and when the
// reader last looked. No React, no hooks, no JSX (AGENTS.md § lib/).
//
// "Seen" is a moment on the SERVER's clock: the `created_at` of the newest
// chapter the reader has had in front of them. Never the phone's clock, which
// can be minutes out (the owner's was, 2026-09-30), and would mark a chapter
// added a moment ago as seen, or one seen as new.
import type { LibraryItem } from "@/lib/queries/library-items";
import type { UpdateRow } from "@/lib/queries/updates";
import type { CarouselBookRow } from "@/types/catalog";
import type { Enums } from "@/types/database";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** How far back the inbox reaches. */
export const UPDATES_WINDOW_MS = 30 * DAY;

/** A new chapter of a story on My List. */
export type UpdateItem = {
  kind: "chapter";
  chapterId: string;
  bookId: string;
  bookTitle: string;
  coverPath: string | null;
  number: number;
  chapterTitle: string | null;
  access: Enums<"chapter_access"> | null;
  hasText: boolean;
  hasAudio: boolean;
  /** When the chapter was added, on the server's clock. */
  createdAt: string;
  createdAtMs: number;
  /** Added after the reader last looked at Updates. */
  isNew: boolean;
};

function time(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : ms;
}

/**
 * The inbox's rows, newest first: chapters with text or narration, of books
 * still on My List, added after the book was put there. A chapter from
 * before the reader followed the book is not an update for them. `seenAt`
 * null (never looked, on this phone or the account) makes every row new.
 */
export function buildUpdates(
  rows: readonly UpdateRow[],
  myList: readonly LibraryItem[],
  seenAt: number | null,
): UpdateItem[] {
  const books = new Map(myList.map((item) => [item.book_id, item]));
  const items: UpdateItem[] = [];
  for (const row of rows) {
    if (row.id === null || row.book_id === null || row.number === null) continue;
    if (row.has_text !== true && row.has_audio !== true) continue;
    const item = books.get(row.book_id);
    const createdAtMs = time(row.created_at);
    if (item === undefined || createdAtMs === null || row.created_at === null) continue;
    const addedAtMs = time(item.created_at);
    if (addedAtMs !== null && createdAtMs < addedAtMs) continue;
    items.push({
      kind: "chapter",
      chapterId: row.id,
      bookId: row.book_id,
      bookTitle: item.book.title ?? "Untitled",
      coverPath: item.book.cover_path,
      number: row.number,
      chapterTitle: row.title,
      access: row.access,
      hasText: row.has_text === true,
      hasAudio: row.has_audio === true,
      createdAt: row.created_at,
      createdAtMs,
      isNew: seenAt === null || createdAtMs > seenAt,
    });
  }
  return items.sort((a, b) => b.createdAtMs - a.createdAtMs || b.number - a.number);
}

/**
 * A story published since the reader joined, that they don't follow: a row in
 * Updates and a dot on the bell (2026-10-06: Decisions — 2026-10-06, "The bell
 * announces new stories"). A story on My List shows its chapters instead.
 */
export type StoryUpdate = {
  kind: "story";
  bookId: string;
  title: string;
  author: string | null;
  genres: readonly string[];
  coverPath: string | null;
  chapterCount: number | null;
  /** When the story went live, on the server's clock (`books.published_at`). */
  publishedAt: string;
  publishedAtMs: number;
  /** Went live after the reader last looked at Updates. */
  isNew: boolean;
};

/** Everything the inbox lists: chapters and stories, newest first. */
export type InboxItem = UpdateItem | StoryUpdate;

/** When a row happened: a chapter when it was added, a story when it went live. */
export function inboxTime(item: InboxItem): number {
  return item.kind === "story" ? item.publishedAtMs : item.createdAtMs;
}

/**
 * The stories behind the bell's second kind of row: published (the rows are
 * `books_catalog`'s, which holds no draft), live within the inbox's window
 * and since this account joined (a story that was already there when the
 * reader arrived is not news), and not on My List. New when it went live after
 * the reader last looked; `seenAt` null (never looked) makes every one new.
 *
 * "Went live" is `published_at`: when the dashboard first published the story,
 * which is not when its draft was started (since 2026-10-06: Decisions —
 * 2026-10-06, "A story is new from when it went live"). The view reads
 * `created_at` for a story that went live before the dashboard kept one, and so
 * does this, for a row cached by an older build that never fetched the column.
 * `joinedAt` null (Clerk hasn't loaded) sets no floor. `now` is the phone's
 * clock, which only measures the window.
 */
export function buildNewStories(
  books: readonly CarouselBookRow[],
  myList: readonly LibraryItem[],
  { joinedAt, seenAt, now = Date.now() }: { joinedAt: number | null; seenAt: number | null; now?: number },
): StoryUpdate[] {
  const followed = new Set(myList.map((item) => item.book_id));
  const stories: StoryUpdate[] = [];
  for (const book of books) {
    // The view types every column as nullable; a row without an id or a time can't be shown.
    if (book.id === null || followed.has(book.id)) continue;
    const publishedAt = book.published_at ?? book.created_at;
    const publishedAtMs = time(publishedAt);
    if (publishedAtMs === null || publishedAt === null) continue;
    if (publishedAtMs < now - UPDATES_WINDOW_MS) continue;
    if (joinedAt !== null && publishedAtMs < joinedAt) continue;
    stories.push({
      kind: "story",
      bookId: book.id,
      title: book.title?.trim() || "Untitled",
      author: book.author?.trim() || null,
      genres: book.genres ?? [],
      coverPath: book.cover_path,
      chapterCount: book.chapter_count,
      publishedAt,
      publishedAtMs,
      isNew: seenAt === null || publishedAtMs > seenAt,
    });
  }
  return stories.sort((a, b) => b.publishedAtMs - a.publishedAtMs);
}

/** Chapters and stories as one list, newest first. A chapter ahead of a story added at the same moment. */
export function mergeInbox(chapters: readonly UpdateItem[], stories: readonly StoryUpdate[]): InboxItem[] {
  return [...chapters, ...stories].sort(
    (a, b) => inboxTime(b) - inboxTime(a) || (a.kind === b.kind ? 0 : a.kind === "chapter" ? -1 : 1),
  );
}

/** How many rows are new: the dot on the bell, and what it says to a screen reader. */
export function unreadCount(items: readonly { isNew: boolean }[]): number {
  return items.filter((item) => item.isNew).length;
}

/** The newest row's time: what "seen" moves to when the reader looks. Null with no rows. */
export function newestUpdateAt(items: readonly InboxItem[]): number | null {
  return items.reduce<number | null>((latest, item) => {
    const at = inboxTime(item);
    return latest === null || at > latest ? at : latest;
  }, null);
}

/** What is new, by kind: the bell's dot shows when either is above 0. */
export type UnreadCounts = { chapters: number; stories: number };

/**
 * The bell's spoken label, since a dot is colour alone: "Updates", then what
 * is new. "Updates, 1 new story and 2 new chapters".
 */
export function updatesBellLabel({ chapters, stories }: UnreadCounts): string {
  const parts = [
    stories > 0 ? `${stories} new ${stories === 1 ? "story" : "stories"}` : null,
    chapters > 0 ? `${chapters} new ${chapters === 1 ? "chapter" : "chapters"}` : null,
  ].filter((part) => part !== null);
  return parts.length === 0 ? "Updates" : `Updates, ${parts.join(" and ")}`;
}

/** "15 chapters", "1 chapter", or null when the count is unknown or zero. */
export function storyChapterCount(count: number | null): string | null {
  if (count === null || !Number.isFinite(count) || count < 1) return null;
  return `${count} ${count === 1 ? "chapter" : "chapters"}`;
}

/**
 * The account's copy of "seen": Clerk's `unsafeMetadata.updates.seenAt`, an
 * ISO time. The reader's own to write, so read as untrusted: anything but a
 * valid time is null.
 */
export function seenAtFromAccount(unsafeMetadata: unknown): number | null {
  if (typeof unsafeMetadata !== "object" || unsafeMetadata === null) return null;
  const updates = (unsafeMetadata as { updates?: unknown }).updates;
  if (typeof updates !== "object" || updates === null) return null;
  const seenAt = (updates as { seenAt?: unknown }).seenAt;
  return typeof seenAt === "string" ? time(seenAt) : null;
}

/** The later of two "seen" moments, either of which may be unknown. */
export function latestSeen(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return Math.max(a, b);
}

/** "Chapter 8: The Oath", or "Chapter 8" without a title. */
export function updateChapterLabel(number: number, title: string | null): string {
  const name = title?.trim();
  return name ? `Chapter ${number}: ${name}` : `Chapter ${number}`;
}

/**
 * How long ago, shown and spoken: "Just now", "5 min ago", "3 h ago",
 * "Yesterday", "4 days ago", then the date. A time a few seconds in the
 * future (the phone's clock behind the server's) reads "Just now".
 */
export function updateAge(createdAtMs: number, now: number, date: string | null): { shown: string; spoken: string } {
  const ago = Math.max(0, now - createdAtMs);
  if (ago < MINUTE) return { shown: "Just now", spoken: "Just now" };
  if (ago < HOUR) {
    const minutes = Math.floor(ago / MINUTE);
    return { shown: `${minutes} min ago`, spoken: `${minutes} ${minutes === 1 ? "minute" : "minutes"} ago` };
  }
  if (ago < DAY) {
    const hours = Math.floor(ago / HOUR);
    return { shown: `${hours} h ago`, spoken: `${hours} ${hours === 1 ? "hour" : "hours"} ago` };
  }
  if (ago < 2 * DAY) return { shown: "Yesterday", spoken: "Yesterday" };
  if (ago < 7 * DAY) {
    const days = Math.floor(ago / DAY);
    return { shown: `${days} days ago`, spoken: `${days} days ago` };
  }
  return date === null ? { shown: "", spoken: "" } : { shown: date, spoken: date };
}
