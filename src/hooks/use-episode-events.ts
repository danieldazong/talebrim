import type { VideoPlayer } from "expo-video";
import { useEffect, useRef } from "react";

import { track, type EpisodeFrom } from "@/lib/analytics";
import type { FeedEpisode } from "@/lib/feed/cards";
import { isFinished } from "@/lib/video/rules";
import type { PlaybackStatus } from "@/lib/video/tokens";

/** The episode on screen and its series: a Watch card, or the series player's page. */
export type WatchedEpisode = { series: { id: string }; episode: FeedEpisode };

type Base = {
  series_id: string;
  episode_id: string;
  number: number;
  from: EpisodeFrom;
  access: PlaybackStatus;
};

type Watching = {
  base: Base;
  position: number;
  duration: number | null;
  started: boolean;
  finished: boolean;
};

export type EpisodeEventCallbacks = {
  /** The episode has started on screen: its picture is moving. */
  onStarted: () => void;
  /** 90% of its length (`isFinished()`), or its end: Watch readies the next episode here (D20). */
  onFinished?: () => void;
  /** The episode played to its end. */
  onPlayToEnd: () => void;
};

/**
 * The card on screen's episode events (architecture § 13.2; D19's Part F):
 * `episode_started` at the player's first time report on screen (the picture
 * is moving, at most half a second after its first frame), `episode_finished`
 * at 90% of its length or its end (`isFinished()`, `playToEnd`), whichever
 * comes first, and `episode_left_early` when the viewer moves on before that,
 * with the whole percent reached. One set per time the card comes on screen:
 * swiping back starts it again. Ids and fixed words only.
 *
 * `player` is the pool's current player while it holds the card's episode,
 * else null, so the events follow the pool's own switch between cards.
 *
 * `from` is read when an episode's tracking starts (D20, Part G): the series
 * player passes its own `from` until its first episode has started, then
 * `series`, so a change never restarts the episode under way.
 */
export function useEpisodeEvents(
  player: VideoPlayer | null,
  card: WatchedEpisode | null,
  access: PlaybackStatus | null,
  callbacks: EpisodeEventCallbacks,
  from: EpisodeFrom = "feed",
): void {
  // The latest card, callbacks and origin for the effect below, which starts
  // over only when the episode changes, not on every refresh of the card's
  // rows. This effect is declared first, so it runs first in every commit.
  const latest = useRef({ card, callbacks, from });
  useEffect(() => {
    latest.current = { card, callbacks, from };
  });
  const episodeId = card?.episode.id ?? null;

  useEffect(() => {
    const current = latest.current.card;
    if (player === null || current === null || access === null || current.episode.id !== episodeId) return;
    const state: Watching = {
      base: {
        series_id: current.series.id,
        episode_id: current.episode.id,
        number: current.episode.number ?? 1,
        from: latest.current.from,
        access,
      },
      position: 0,
      duration: current.episode.duration_seconds,
      started: false,
      finished: false,
    };

    const finish = () => {
      if (state.finished) return;
      state.finished = true;
      track("episode_finished", { ...state.base, seconds_watched: Math.round(state.position) });
      latest.current.callbacks.onFinished?.();
    };
    const time = player.addListener("timeUpdate", ({ currentTime }) => {
      if (Number.isFinite(currentTime) && currentTime >= 0) state.position = currentTime;
      if (player.duration > 0) state.duration = player.duration;
      if (!state.started && state.position > 0) {
        state.started = true;
        track("episode_started", state.base);
        latest.current.callbacks.onStarted();
      }
      if (isFinished(state.position, state.duration)) finish();
    });
    const end = player.addListener("playToEnd", () => {
      finish();
      latest.current.callbacks.onPlayToEnd();
    });

    return () => {
      time.remove();
      end.remove();
      if (state.started && !state.finished && state.duration !== null && state.duration > 0) {
        track("episode_left_early", {
          ...state.base,
          percent: Math.min(100, Math.max(0, Math.floor((100 * state.position) / state.duration))),
        });
      }
    };
  }, [player, episodeId, access]);
}
