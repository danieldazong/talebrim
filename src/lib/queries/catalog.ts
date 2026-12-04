import { queryOptions } from "@tanstack/react-query";

import { genresInUse } from "@/lib/discover-tabs";
import { queryKeys } from "@/lib/query-keys";
import { supabase } from "@/lib/supabase";
import type { CarouselBookRow } from "@/types/catalog";

/**
 * Columns every M3 carousel needs. Explicit, never `select('*')` — serials
 * run 85–200 chapters and the catalogue will grow, so a list screen must not
 * pull columns it doesn't render (prompt 11 step 2). `script_text` is not a
 * `books_catalog` column at all — the view never carries prose.
 */
const CAROUSEL_COLUMNS =
  "id, title, author, genres, cover_path, chapter_count, audio_count, free_chapter_count, total_duration_seconds, created_at, updated_at, published_at";

/** Every carousel/tab-strip query on this screen is capped — a list screen never needs an unbounded select. */
const CAROUSEL_LIMIT = 20;

/**
 * Published books for one M3 tab-strip entry ("Discover", "New", or a genre
 * tab). `tab` is the entry's id (`DiscoverTab.id`); it keys the query
 * separately from `genre` because "Discover" and "New" both pass `genre: null`
 * but must not share a cache entry (prompt 11 step 9); both currently return
 * the same newest-first list — "New" has no distinct backing signal beyond
 * newest first, which is already this query's order, so there is nothing
 * further to filter on. Newest is by `published_at`, when the story went live
 * (`created_at` for a story that went live before the dashboard kept one: the
 * view reads it so), not when its draft was started; since 2026-10-06
 * (Decisions — 2026-10-06, "A story is new from when it went live"). `genre`
 * is whatever slug a story carries, so a genre the app has never heard of
 * filters like any other.
 *
 * Reads `books_catalog` only (never `books`) — the view already filters
 * `status = 'published'` by construction and pre-computes chapter/audio
 * counts, which is what makes this a single query instead of an N+1
 * (AGENTS.md Data Contract).
 */
export const catalogByTabOptions = (tab: string, genre: string | null) =>
  queryOptions({
    queryKey: queryKeys.catalog.byTab(tab, genre),
    queryFn: async (): Promise<CarouselBookRow[]> => {
      let query = supabase
        .from("books_catalog")
        .select(CAROUSEL_COLUMNS)
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(CAROUSEL_LIMIT);

      if (genre) {
        query = query.contains("genres", [genre]);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });

/**
 * The genres with at least one published story: they are M3's genre tabs, so
 * the strip holds exactly the genres the dashboard's stories carry, a new one
 * included, with no app update, and none opens onto an empty screen. One
 * request for the `genres` column of every published book, a few dozen bytes
 * each. A tab's own list is capped at 20 books, so no tab's answer can stand
 * in for the others.
 *
 * Under `queryKeys.catalog`, so every catalog change (a story published or
 * unpublished, a genre edited) refreshes it and the strip follows within a
 * second. PostgREST caps a response at 1,000 rows (Supabase's default), far
 * above this catalogue; past that, replace this with a distinct-genres view in
 * the dashboard repo's migrations.
 */
export const genresInUseOptions = () =>
  queryOptions({
    queryKey: queryKeys.catalog.genresInUse(),
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase.from("books_catalog").select("genres");
      if (error) throw error;
      return genresInUse(data);
    },
    staleTime: 5 * 60 * 1000,
  });

/** How many of the newest stories "Picked for You" chooses from. */
const CANDIDATE_LIMIT = 100;

/**
 * The pool "Picked for You" ranked (`lib/recommend.ts`, now `lib/feed/rank.ts` for series: D19): the newest published
 * stories with their genres, authors and narration. The reader's picks and
 * habits are matched against it on the phone, so one answer serves every
 * reader and a change of picks needs no request.
 *
 * It replaced prompt 11's containment query (`genres @> picks`), which asked
 * for stories carrying every picked genre at once: a reader who picked two
 * genres, or one no story carries, got an empty rail, and the Skip fallback
 * was the whole catalogue under a "Picked for You" heading (Decisions —
 * 2026-10-08, "Picked for You as built").
 *
 * Past 100 published stories, a story older than the newest 100 is never
 * offered and a saved one's genres go unread: move the ranking to the server
 * then, a view in the dashboard repo.
 */
export const recommendCandidatesOptions = () =>
  queryOptions({
    queryKey: queryKeys.catalog.recommendCandidates(),
    queryFn: async (): Promise<CarouselBookRow[]> => {
      const { data, error } = await supabase
        .from("books_catalog")
        .select(CAROUSEL_COLUMNS)
        .order("published_at", { ascending: false, nullsFirst: false })
        .limit(CANDIDATE_LIMIT);

      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });

// NO BACKING METRIC — `queryKeys.catalog.trending()` exists for future
// invalidation but has no fetcher here. There is no view-counts or reads
// table to rank by (AGENTS.md Data Contract); inventing one is explicitly
// out of scope for this prompt. The screen renders this section's empty
// state rather than a fake ranking — see app/(tabs)/index.tsx.

/**
 * "New Audio Releases" — published books with at least one audio chapter,
 * ordered by `updated_at`.
 *
 * `created_at` is when the book row was first published, which can predate
 * audio entirely (a text-only book that later gains narration keeps its
 * original `created_at`). `updated_at` moves when the row changes — the
 * dashboard bumps it on any edit, including attaching audio — so it tracks
 * "most recently became an audio release" far closer than "when the book was
 * first added" does. Ordering by `created_at` here would surface old
 * text-only-at-launch books that just got audio behind newer text-only
 * books, which is the opposite of what this section promises (prompt 11
 * step 6).
 */
export const newAudioReleasesOptions = () =>
  queryOptions({
    queryKey: queryKeys.catalog.newAudioReleases(),
    queryFn: async (): Promise<CarouselBookRow[]> => {
      const { data, error } = await supabase
        .from("books_catalog")
        .select(CAROUSEL_COLUMNS)
        .gt("audio_count", 0)
        .order("updated_at", { ascending: false })
        .limit(CAROUSEL_LIMIT);

      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });
