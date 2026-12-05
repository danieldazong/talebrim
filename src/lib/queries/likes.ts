import { queryOptions } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { supabase } from "@/lib/supabase";

// A viewer's likes on episodes (architecture § 12.7; D19): the one table of
// its own the app writes here, `episode_likes`, as `use-my-list.ts` writes
// `library_items`. The count is `episodes_catalog.like_count`, kept by the
// server's trigger: the app never writes it.

/**
 * The viewer's own likes among `episodeIds`, in one request: the feed's
 * episodes, or the series open in the player. RLS scopes the rows to the
 * caller; `userId` keys the cache per account (D17's `likes` root).
 */
export const likedEpisodesOptions = (userId: string, episodeIds: readonly string[]) =>
  queryOptions({
    queryKey: queryKeys.likes.episodes(userId, episodeIds),
    queryFn: async (): Promise<string[]> => {
      if (episodeIds.length === 0) return [];
      const { data, error } = await supabase.from("episode_likes").select("episode_id").in("episode_id", [...episodeIds]);
      if (error) throw error;
      return data.map((row) => row.episode_id);
    },
  });

/**
 * Likes an episode: the viewer's own row, `{ episode_id, series_id }`. A
 * repeat is ignored on the primary key (`user_id, episode_id`), never a
 * duplicate or an error. `user_id` is never sent: the column defaults to the
 * caller's `sub`, and the policy allows a live episode only (D04).
 */
export async function likeEpisode(episodeId: string, seriesId: string): Promise<void> {
  const { error } = await supabase
    .from("episode_likes")
    .upsert({ episode_id: episodeId, series_id: seriesId }, { onConflict: "user_id,episode_id", ignoreDuplicates: true });
  if (error) throw error;
}

/** Takes a like back. RLS scopes the delete to the caller's own row. */
export async function unlikeEpisode(episodeId: string): Promise<void> {
  const { error } = await supabase.from("episode_likes").delete().eq("episode_id", episodeId);
  if (error) throw error;
}

/**
 * The viewer's own likes in one series, in one request on
 * `episode_likes.series_id`: the series player's rail (D20), whatever page is
 * on screen. Under `likes.series(userId, seriesId)`, in the viewer's bucket.
 */
export const likedEpisodesBySeriesOptions = (userId: string, seriesId: string) =>
  queryOptions({
    queryKey: queryKeys.likes.series(userId, seriesId),
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase.from("episode_likes").select("episode_id").eq("series_id", seriesId);
      if (error) throw error;
      return data.map((row) => row.episode_id);
    },
  });
