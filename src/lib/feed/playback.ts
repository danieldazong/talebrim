// A `playback` answer as the pool plays it (D19): the feed and the head start
// build the same item. No React, no hooks, no JSX (AGENTS.md § lib/).
import type { VideoSource } from "expo-video";

import type { PoolItem } from "@/lib/video/pool";
import { refreshPlayback, type Playback } from "@/lib/video/tokens";

function hls(uri: string): VideoSource {
  return { uri, contentType: "hls" };
}

/**
 * The pool's item for an episode: its key is the episode id, its source the
 * signed HLS URL, and a fresh source is one fresh `playback` call. Null when
 * the answer carried nothing to play (locked, unavailable, or an answer whose
 * URLs didn't read): the card shows its failure state.
 */
export function poolItemFor(answer: Playback): PoolItem | null {
  if (answer.urls === null) return null;
  const { episodeId } = answer;
  return {
    key: episodeId,
    source: hls(answer.urls.hlsUrl),
    refresh: async () => {
      const fresh = await refreshPlayback(episodeId);
      return fresh.urls === null ? null : hls(fresh.urls.hlsUrl);
    },
  };
}
