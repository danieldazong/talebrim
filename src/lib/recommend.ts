// "Picked for You": which stories a reader is likely to want next, from what
// they said (the genres they picked) and what they did (My List, what they
// started, what they downloaded). No React, no hooks, no JSX (AGENTS.md
// § lib/). Tested in `lib/__tests__/recommend.test.ts`.
//
// It runs on the phone over data the app already holds, so it is instant and
// works offline: no table, no migration, no server. The weights below are
// starting values, to be tuned once readers use it (Decisions — 2026-10-08,
// "Picked for You as built").
import { titleCase } from "@/lib/format";
import { genreLabel } from "@/lib/labels";
import type { CarouselBookRow } from "@/types/catalog";

/** The columns the ranking reads from a story. */
export type RecommendBook = Pick<
  CarouselBookRow,
  "id" | "title" | "author" | "genres" | "audio_count" | "published_at" | "created_at"
>;

export type SavedBook = { bookId: string; savedAt: string };
export type StartedBook = {
  bookId: string;
  /** The chapter the reader got to: more chapters, a stronger signal. */
  chapter: number;
  mode: "text" | "audio";
  /** When the reader last read or listened (the server's `updated_at`). */
  at: string;
};

/** Everything the ranking knows about the reader. */
export type Signals = {
  /** The genres picked on M2, or later on "Your genres". */
  picks: readonly string[];
  saved: readonly SavedBook[];
  started: readonly StartedBook[];
  downloaded: readonly string[];
  /** Epoch milliseconds: passed in, so a test can fix the time. */
  now: number;
};

/** Why a story is on the rail, in the words of the caption under it. */
export type Reason =
  | { kind: "pick"; genre: string }
  | { kind: "saved" | "read" | "listened" | "downloaded"; title: string }
  | { kind: "author"; author: string };

export type RankedBook<T> = { book: T; reason: Reason };

/**
 * - `ranked`: the rail, best first.
 * - `invite`: no picks and no habits yet, so nothing to rank by. The rail is
 *   never called "Picked for You" for a reader we know nothing about.
 * - `empty`: there is something to go on, but no story matches it yet.
 */
export type PickedForYou<T> =
  | { status: "ranked"; picks: RankedBook<T>[] }
  | { status: "invite" }
  | { status: "empty" };

/** How much one thing says about a reader's taste. */
const WEIGHT = { pick: 2, saved: 3, started: 2, downloaded: 1.5 } as const;
/** A habit counts half as much for each 30 days since, but never less than a quarter. */
const HALF_LIFE_DAYS = 30;
const DECAY_FLOOR = 0.25;
/** A story read to its fifth chapter says as much as it will; the first says a fifth. */
const CHAPTERS_FOR_FULL_WEIGHT = 5;
const AUTHOR_BOOST = 0.5;
/** Scaled by the share of what the reader started that they listened to. */
const AUDIO_BOOST = 0.2;
const FRESH_BOOST = 0.15;
const FRESH_DAYS = 30;
/** Of the first five, no genre fills more than two places. */
const FRONT_ROW = 5;
const MAX_PER_GENRE_IN_FRONT = 2;
export const PICKS_LIMIT = 20;

const DAY_MS = 24 * 60 * 60 * 1000;

function decay(at: string, now: number): number {
  const time = Date.parse(at);
  if (Number.isNaN(time)) return 1;
  const days = Math.max(0, now - time) / DAY_MS;
  return Math.max(DECAY_FLOOR, 0.5 ** (days / HALF_LIFE_DAYS));
}

type Source = { kind: "pick" } | { kind: "saved" | "read" | "listened" | "downloaded"; title: string };

/** A genre's total weight, and the one thing that said the most about it. */
type Interest = { weight: number; strongest: number; source: Source };

function addInterest(interests: Map<string, Interest>, genres: readonly string[] | null, weight: number, source: Source) {
  for (const genre of genres ?? []) {
    const interest = interests.get(genre);
    if (interest === undefined) {
      interests.set(genre, { weight, strongest: weight, source });
      continue;
    }
    interest.weight += weight;
    if (weight > interest.strongest) {
      interest.strongest = weight;
      interest.source = source;
    }
  }
}

function authorKey(author: string | null): string | null {
  const key = author?.trim().toLocaleLowerCase();
  return key ? key : null;
}

/**
 * The stories worth putting in front of this reader, best first, each with
 * the reason. `books` is the pool to choose from: the newest published
 * stories. A story the reader already saved, started or downloaded is never
 * offered back; it is in My List, Continue or Downloads already.
 *
 * Score, per story:
 * - the reader's weight for each genre it shares (the top genre counts 1),
 *   over the square root of the story's genre count, so a story that matches
 *   two of the reader's genres beats one that matches one, and a long tag
 *   list doesn't win by sheer length;
 * - a boost for an author the reader already follows;
 * - a small boost for narration, for readers who mostly listen;
 * - a small boost for a story that went live in the last 30 days.
 * A story sharing no genre and no author with the reader is left out: the
 * boosts alone never put it on the rail.
 *
 * Then a variety pass: at most two of the first five from one genre.
 */
export function rankPicks<T extends RecommendBook>(books: readonly T[], signals: Signals): PickedForYou<T> {
  const byId = new Map<string, T>();
  for (const book of books) if (book.id) byId.set(book.id, book);

  const interests = new Map<string, Interest>();
  const owned = new Set<string>();
  const authors = new Map<string, string>();

  function learnFrom(bookId: string, weight: number, kind: "saved" | "read" | "listened" | "downloaded") {
    const book = byId.get(bookId);
    if (book === undefined) return;
    owned.add(bookId);
    addInterest(interests, book.genres, weight, { kind, title: book.title ?? "a story" });
    const key = authorKey(book.author);
    if (key !== null && book.author) authors.set(key, book.author.trim());
  }

  addInterest(interests, signals.picks, WEIGHT.pick, { kind: "pick" });
  for (const item of signals.saved) learnFrom(item.bookId, WEIGHT.saved * decay(item.savedAt, signals.now), "saved");
  for (const item of signals.started) {
    const read = Math.min(Math.max(item.chapter, 1), CHAPTERS_FOR_FULL_WEIGHT) / CHAPTERS_FOR_FULL_WEIGHT;
    const weight = WEIGHT.started * read * decay(item.at, signals.now);
    learnFrom(item.bookId, weight, item.mode === "audio" ? "listened" : "read");
  }
  for (const bookId of signals.downloaded) learnFrom(bookId, WEIGHT.downloaded, "downloaded");

  if (interests.size === 0 && authors.size === 0) return { status: "invite" };

  const strongest = Math.max(0, ...Array.from(interests.values(), (interest) => interest.weight));
  const audioShare =
    signals.started.length === 0
      ? 0
      : signals.started.filter((item) => item.mode === "audio").length / signals.started.length;

  const scored: { book: T; score: number; lead: string; reason: Reason; time: number }[] = [];
  for (const book of byId.values()) {
    if (book.id === null || owned.has(book.id)) continue;

    let genreScore = 0;
    let lead: { genre: string; weight: number } | null = null;
    for (const genre of book.genres ?? []) {
      const interest = interests.get(genre);
      if (interest === undefined) continue;
      const weight = interest.weight / strongest;
      genreScore += weight;
      if (lead === null || weight > lead.weight) lead = { genre, weight };
    }
    genreScore /= Math.sqrt(Math.max(1, book.genres?.length ?? 1));

    const authorKeyOfBook = authorKey(book.author);
    const followed = authorKeyOfBook === null ? undefined : authors.get(authorKeyOfBook);
    if (lead === null && followed === undefined) continue;

    const time = Date.parse(book.published_at ?? book.created_at ?? "");
    const ageDays = Number.isNaN(time) ? Infinity : (signals.now - time) / DAY_MS;
    const score =
      genreScore +
      (followed === undefined ? 0 : AUTHOR_BOOST) +
      ((book.audio_count ?? 0) > 0 ? AUDIO_BOOST * audioShare : 0) +
      (ageDays <= FRESH_DAYS ? FRESH_BOOST : 0);

    scored.push({
      book,
      score,
      lead: lead?.genre ?? book.genres?.[0] ?? "",
      time: Number.isNaN(time) ? 0 : time,
      reason:
        followed !== undefined
          ? { kind: "author", author: followed }
          : reasonFor(lead?.genre ?? "", interests.get(lead?.genre ?? "")),
    });
  }

  if (scored.length === 0) return { status: "empty" };

  // Best first; newer, then id, so the order never shuffles between renders.
  scored.sort((a, b) => b.score - a.score || b.time - a.time || (a.book.id ?? "").localeCompare(b.book.id ?? ""));

  const picks: RankedBook<T>[] = [];
  const perGenre = new Map<string, number>();
  const pool = [...scored];
  while (pool.length > 0 && picks.length < PICKS_LIMIT) {
    let index = 0;
    if (picks.length < FRONT_ROW) {
      const free = pool.findIndex((entry) => (perGenre.get(entry.lead) ?? 0) < MAX_PER_GENRE_IN_FRONT);
      if (free !== -1) index = free;
    }
    const [next] = pool.splice(index, 1);
    if (next === undefined) break;
    perGenre.set(next.lead, (perGenre.get(next.lead) ?? 0) + 1);
    picks.push({ book: next.book, reason: next.reason });
  }
  return { status: "ranked", picks };
}

/** The story that said the most about this genre, or the reader's own pick of it. */
function reasonFor(genre: string, interest: Interest | undefined): Reason {
  if (interest === undefined || interest.source.kind === "pick") return { kind: "pick", genre };
  return interest.source;
}

/** The caption under a card. */
export function reasonText(reason: Reason): string {
  switch (reason.kind) {
    case "pick":
      return `Because you like ${genreLabel(reason.genre)}`;
    case "author":
      return `More from ${reason.author}`;
    case "saved":
      return `Because you saved ${titleCase(reason.title)}`;
    case "read":
      return `Because you read ${titleCase(reason.title)}`;
    case "listened":
      return `Because you listened to ${titleCase(reason.title)}`;
    case "downloaded":
      return `Because you downloaded ${titleCase(reason.title)}`;
  }
}
