import { queryOptions } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { supabase } from "@/lib/supabase";
import type { EpisodeRow, SeriesRow } from "@/types/series";

// The catalogue, read through the two views only (AGENTS.md rule 3): they
// hold what is published, live and ready, so no filter here can leak a draft.
// Never `series` or `episodes` themselves. A guest's request carries no Clerk
// token, so supabase-js sends the anon key, and `anon` reads both views
// (architecture § 8.6, § 9.7). Explicit columns, never `*`: add one only when
// a screen draws it.

/** `SeriesRow`'s columns. */
const SERIES_COLUMNS =
  "id, title, logline, synopsis, poster_path, release_status, feature_rank, published_at, tags, episode_count, free_episode_count, latest_episode_at";

/** `EpisodeRow`'s columns. */
const EPISODE_COLUMNS =
  "id, series_id, number, title, access, duration_seconds, published_at, has_captions, like_count, comment_count";

/** Every published series at once, well inside PostgREST's 1,000-row ceiling. */
const SERIES_LIMIT = 200;

/** The views type `id` as nullable: a row without one is dropped, the rest kept as typed. */
function withIds<Row extends { id: string | null }>(rows: Row[]): (Row & { id: string })[] {
  return rows.filter((row): row is Row & { id: string } => row.id !== null);
}

/**
 * Every published series: the editorial order first (`feature_rank`, lowest
 * first, unranked last), then the newest. The id breaks ties, so the same 200
 * come back on every call. Discover's shelves and the feed sort on the phone
 * (D19, D24).
 */
export const seriesListOptions = () =>
  queryOptions({
    queryKey: queryKeys.series.list(),
    queryFn: async (): Promise<SeriesRow[]> => {
      const { data, error } = await supabase
        .from("series_catalog")
        .select(SERIES_COLUMNS)
        .order("feature_rank", { ascending: true, nullsFirst: false })
        .order("published_at", { ascending: false, nullsFirst: false })
        .order("id", { ascending: true })
        .limit(SERIES_LIMIT);
      if (error) throw error;
      return withIds(data);
    },
  });

/** One published series, or null when it isn't (a draft, taken down, or no such id). */
export const seriesDetailOptions = (seriesId: string) =>
  queryOptions({
    queryKey: queryKeys.series.detail(seriesId),
    queryFn: async (): Promise<SeriesRow | null> => {
      const { data, error } = await supabase
        .from("series_catalog")
        .select(SERIES_COLUMNS)
        .eq("id", seriesId)
        .maybeSingle();
      if (error) throw error;
      return data === null ? null : (withIds([data])[0] ?? null);
    },
  });

/**
 * Every live episode 1 in one request, for the Watch feed (D19): each series
 * is a card when its episode 1 is here and free. The same cap as the series
 * list, so the two match.
 */
export const firstEpisodesOptions = () =>
  queryOptions({
    queryKey: queryKeys.episodes.first(),
    queryFn: async (): Promise<EpisodeRow[]> => {
      const { data, error } = await supabase
        .from("episodes_catalog")
        .select(EPISODE_COLUMNS)
        .eq("number", 1)
        .order("series_id", { ascending: true })
        .limit(SERIES_LIMIT);
      if (error) throw error;
      return withIds(data);
    },
  });

/** A series' live episodes by number, each with its like and comment counts. */
export const episodesBySeriesOptions = (seriesId: string) =>
  queryOptions({
    queryKey: queryKeys.episodes.bySeries(seriesId),
    queryFn: async (): Promise<EpisodeRow[]> => {
      const { data, error } = await supabase
        .from("episodes_catalog")
        .select(EPISODE_COLUMNS)
        .eq("series_id", seriesId)
        .order("number", { ascending: true });
      if (error) throw error;
      return withIds(data);
    },
  });
