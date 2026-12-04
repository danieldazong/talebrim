// Live catalogue changes (architecture § 8.9, § 9.12): the app side of the
// dashboard's `broadcast_series_change()` (D03) and of `notify-new-episodes`
// (D07), which sends the same when a scheduled episode goes live. No React, no
// hooks (AGENTS.md § Where code goes). The subscription itself lives in
// `hooks/use-catalog-sync.ts`.
//
// The message carries ids, never content: it only says what went stale, and
// the app refetches through the views. The read-and-listen topic, `catalog`,
// keeps serving the old app until D35; this app listens to the new one only,
// so the interim book screens (Search, Updates) stop updating live until D22
// and D24 rebuild them.
import type { QueryClient, QueryKey } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";

/** Private: signed-in viewers receive, no client can send. */
export const CATALOG_TOPIC = "drama_catalog";
export const CATALOG_CHANGED_EVENT = "catalog_changed";

/**
 * Which series, and which of their episodes, just changed. `episodeIds` is
 * empty for a change to a series or its tags, and null when there were too
 * many to list (over 100).
 */
export type CatalogChange = {
  seriesIds: string[];
  episodeIds: string[] | null;
};

function isIdList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((id) => typeof id === "string" && id !== "");
}

/**
 * Reads a broadcast payload, `{ series_ids, episode_ids }`. `series_ids` is
 * never empty in a real message. Other keys are ignored, the `id` that
 * `realtime.send()` adds included. Anything malformed returns null, which
 * callers treat as "refresh everything".
 */
export function parseCatalogChange(payload: unknown): CatalogChange | null {
  if (typeof payload !== "object" || payload === null) return null;
  const { series_ids: seriesIds, episode_ids: episodeIds } = payload as Record<string, unknown>;
  if (!isIdList(seriesIds) || seriesIds.length === 0) return null;
  if (episodeIds !== null && !isIdList(episodeIds)) return null;
  return { seriesIds, episodeIds };
}

/** Folds a burst of changes (a bulk upload, a save in several steps) into one. */
export function mergeCatalogChanges(a: CatalogChange, b: CatalogChange): CatalogChange {
  return {
    seriesIds: [...new Set([...a.seriesIds, ...b.seriesIds])],
    episodeIds:
      a.episodeIds === null || b.episodeIds === null ? null : [...new Set([...a.episodeIds, ...b.episodeIds])],
  };
}

/**
 * The keys a change makes stale. The series list and the feed's episode-1
 * query always go: a title, poster, tag or count can change any shelf, and
 * any series' episode 1 can change (D19). Each named series' own page and
 * episodes go with them. `null` is the three catalogue roots: everything, the
 * settings included.
 */
export function staleCatalogKeys(change: CatalogChange | null): QueryKey[] {
  if (change === null) return [queryKeys.series.all(), queryKeys.episodes.all(), queryKeys.config.all()];
  return [
    queryKeys.series.list(),
    queryKeys.episodes.first(),
    ...change.seriesIds.flatMap((seriesId) => [
      queryKeys.series.detail(seriesId),
      queryKeys.episodes.bySeries(seriesId),
    ]),
  ];
}

/**
 * Marks what a change could affect as stale (`staleCatalogKeys()`): queries
 * on screen refetch now, the rest when their screen next mounts.
 *
 * `null` means the scope is unknown (messages may have been missed while
 * away), so the whole catalogue is refreshed, the settings too.
 */
export async function invalidateCatalog(queryClient: QueryClient, change: CatalogChange | null): Promise<void> {
  await Promise.all(staleCatalogKeys(change).map((queryKey) => queryClient.invalidateQueries({ queryKey })));
}
