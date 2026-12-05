import { useAuth } from "@clerk/expo";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";

import { useAnnounce } from "@/hooks/use-announce";
import { useRequireAccount } from "@/hooks/use-require-account";
import { track } from "@/lib/analytics";
import type { FeedEpisode } from "@/lib/feed/cards";
import { lightTick } from "@/lib/haptics";
import { withLikeCount, withLiked } from "@/lib/likes";
import { likedEpisodesBySeriesOptions, likedEpisodesOptions, likeEpisode, unlikeEpisode } from "@/lib/queries/likes";
import { queryKeys } from "@/lib/query-keys";
import type { EpisodeRow } from "@/types/series";

/** How the like was given: the rail's button, or a double-tap on the picture. */
export type LikeFrom = "button" | "double_tap";

type LikeChange = { change: "like" | "unlike"; from: LikeFrom };

/** What the screen reader hears (design § 11.3), and the refusal (*proposed*). */
const LIKED = "Liked";
const LIKE_REMOVED = "Like removed";
const LIKE_FAILED = "Couldn't save your like. Try again.";

const NONE: ReadonlySet<string> = new Set();

export type LikedEpisodes = {
  /** The episodes, among `episodeIds`, this viewer has liked; empty for a guest. */
  liked: ReadonlySet<string>;
  /** The query's key, for the optimistic change. */
  queryKey: readonly unknown[];
};

/**
 * The viewer's own likes among the feed's episodes, in one request
 * (`likedEpisodesOptions()`; D19's Part E, step 3). A guest asks nothing.
 */
export function useLikedEpisodes(episodeIds: readonly string[]): LikedEpisodes {
  const { userId } = useAuth();
  const options = likedEpisodesOptions(userId ?? "", episodeIds);
  const query = useQuery({ ...options, enabled: Boolean(userId) && episodeIds.length > 0 });
  const data = userId ? query.data : undefined;
  const liked = useMemo(() => (data === undefined ? NONE : new Set(data)), [data]);
  return { liked, queryKey: options.queryKey };
}

/**
 * The viewer's own likes in one series, in one request
 * (`likedEpisodesBySeriesOptions()`; D20's Part D): the series player's rail,
 * whatever page is on screen. A guest asks nothing.
 */
export function useLikedEpisodesBySeries(seriesId: string): LikedEpisodes {
  const { userId } = useAuth();
  const options = likedEpisodesBySeriesOptions(userId ?? "", seriesId);
  const query = useQuery({ ...options, enabled: Boolean(userId) && seriesId !== "" });
  const data = userId ? query.data : undefined;
  const liked = useMemo(() => (data === undefined ? NONE : new Set(data)), [data]);
  return { liked, queryKey: options.queryKey };
}

export type EpisodeLike = {
  /** The rail's Like: likes, or takes the like back. */
  toggle: () => void;
  /** A double-tap only ever adds. True when the viewer is signed in, so the heart shows. */
  likeByDoubleTap: () => boolean;
};

/**
 * One episode's like (design § 10.2; architecture § 12.5, § 12.7; D19's Part
 * E), in `useMyList()`'s pattern. The one code that writes `episode_likes`.
 *
 * A guest goes through `requireAccount("like")` first. A like upserts the
 * viewer's own row, ignoring a duplicate; an unlike deletes it; neither sends
 * `user_id`. Both change the heart and the cached count at once, in the
 * viewer's liked set and the catalogue rows that hold the episode, and a
 * refusal (the policy allows a live episode only) puts both back and says so.
 * Changes to one episode share a scope, so a quick like and unlike run in
 * order. Settling refreshes only the viewer's likes, never a catalogue key:
 * other viewers' likes arrive with the next catalogue refresh.
 */
export function useEpisodeLike(episode: FeedEpisode, likesKey: readonly unknown[], liked: boolean): EpisodeLike {
  const { userId } = useAuth();
  const queryClient = useQueryClient();
  const requireAccount = useRequireAccount();
  const [message, setMessage] = useState<string | null>(null);
  useAnnounce(message);

  const episodeId = episode.id;
  const seriesId = episode.series_id;
  const mutationKey = queryKeys.likes.all(userId ?? "");
  const firstKey = queryKeys.episodes.first();
  const seriesKey = queryKeys.episodes.bySeries(seriesId);

  const mutation = useMutation({
    // The viewer's likes root: `onSettled` counts the changes still running by it.
    mutationKey,
    scope: { id: `like:${episodeId}` },
    mutationFn: ({ change }: LikeChange) =>
      change === "like" ? likeEpisode(episodeId, seriesId) : unlikeEpisode(episodeId),
    onMutate: async ({ change }) => {
      // Cleared first, in its own render, so the same words are said again.
      setMessage(null);
      await queryClient.cancelQueries({ queryKey: likesKey });
      const previous = {
        liked: queryClient.getQueryData<string[]>(likesKey),
        first: queryClient.getQueryData<EpisodeRow[]>(firstKey),
        series: queryClient.getQueryData<EpisodeRow[]>(seriesKey),
      };
      const delta = change === "like" ? 1 : -1;
      queryClient.setQueryData<string[]>(likesKey, (ids) => withLiked(ids ?? [], episodeId, change === "like"));
      for (const key of [firstKey, seriesKey]) {
        queryClient.setQueryData<EpisodeRow[]>(key, (rows) =>
          rows === undefined ? undefined : withLikeCount(rows, episodeId, delta),
        );
      }
      setMessage(change === "like" ? LIKED : LIKE_REMOVED);
      return previous;
    },
    // Once the server confirms, never at the optimistic change.
    onSuccess: (_data, { change, from }) => {
      if (change === "like") track("episode_liked", { series_id: seriesId, episode_id: episodeId, from });
      else track("episode_unliked", { series_id: seriesId, episode_id: episodeId, from: "button" });
    },
    onError: (_error, _change, previous) => {
      if (previous !== undefined) {
        if (previous.liked !== undefined) queryClient.setQueryData(likesKey, previous.liked);
        if (previous.first !== undefined) queryClient.setQueryData(firstKey, previous.first);
        if (previous.series !== undefined) queryClient.setQueryData(seriesKey, previous.series);
      }
      setMessage(LIKE_FAILED);
    },
    onSettled: () => {
      // The last change to settle refetches. An earlier one would bring back
      // a set that lacks the change still running.
      if (queryClient.isMutating({ mutationKey }) === 1) {
        void queryClient.invalidateQueries({ queryKey: likesKey });
      }
    },
  });

  const { mutate } = mutation;
  const like = useCallback(
    (from: LikeFrom): boolean => {
      if (!requireAccount("like")) return false;
      if (liked) {
        // A double-tap only ever adds; taking a like back is the rail's job (design § 10.2).
        if (from === "button") mutate({ change: "unlike", from });
        return true;
      }
      lightTick();
      mutate({ change: "like", from });
      return true;
    },
    [requireAccount, liked, mutate],
  );

  return {
    toggle: useCallback(() => {
      like("button");
    }, [like]),
    likeByDoubleTap: useCallback(() => like("double_tap"), [like]),
  };
}
