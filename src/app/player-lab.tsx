import { useNetInfo } from "@react-native-community/netinfo";
import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { VideoView, type VideoPlayer, type VideoSource } from "expo-video";
import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button, Chip } from "@/components/ui";
import { OVER_VIDEO_MAX_FONT_SCALE } from "@/constants/accessibility";
import { useIsDeveloper } from "@/hooks/use-is-developer";
import { usePlayerPool } from "@/hooks/use-player-pool";
import { episodesBySeriesOptions, seriesListOptions } from "@/lib/queries/series";
import {
  firstFrameRendered,
  qualityOf,
  readPool,
  refreshCurrent,
  setPlaybackRate,
  setPlaying,
  showItems,
  type PoolItem,
} from "@/lib/video/pool";
import { getPlayback, PlaybackError, refreshPlayback, type Playback } from "@/lib/video/tokens";
import { usePlayerSettingsStore } from "@/store/player-settings-store";

// The owner's player lab (D18): the engine proven on its own before the feed
// (D19) and the series player (D20) stand on it. A development tool, like the
// health probe that links to it: the owner's account in a development build,
// and nobody else (`useIsDeveloper()`). It plays video, so `app/_layout.tsx`
// keeps it inside the age check's guard and the signed-in one. Its words are
// development words, and never reach a reader.

/**
 * The stand-in until D09 signs episodes: Apple's public HLS examples
 * (developer.apple.com, "HTTP Live Streaming Examples"), a 270p–1080p ladder
 * with English subtitles. In this lab only, and never through
 * `lib/video/tokens.ts`.
 */
const APPLE_EXAMPLES = "https://devstreaming-cdn.apple.com/videos/streaming/examples";
const STAND_INS = [
  { key: "stand-in-fmp4", name: "Apple fMP4", uri: `${APPLE_EXAMPLES}/img_bipbop_adv_example_fmp4/master.m3u8` },
  { key: "stand-in-ts", name: "Apple TS", uri: `${APPLE_EXAMPLES}/img_bipbop_adv_example_ts/master.m3u8` },
  { key: "stand-in-hevc", name: "Apple HEVC", uri: `${APPLE_EXAMPLES}/bipbop_adv_example_hevc/master.m3u8` },
] as const;

/** With D09 live: how many of the first published series' episodes are asked for. */
const SIGNED_EPISODES = 3;

/** How often the readings refresh. */
const READ_EVERY_MS = 500;

type LabEntry = {
  key: string;
  name: string;
  /** `stand-in`, or what `playback` answered. */
  status: string;
  captionUrls: number;
  /** Null: nothing to play. */
  item: PoolItem | null;
};

type LabReading = {
  lines: { key: string; text: string; onScreen: boolean }[];
};

function hls(uri: string): VideoSource {
  return { uri, contentType: "hls" };
}

const STAND_IN_ENTRIES: LabEntry[] = STAND_INS.map(({ key, name, uri }) => ({
  key,
  name,
  status: "stand-in",
  captionUrls: 0,
  // A fresh source is the same stream: no token stands in for it.
  item: { key, source: hls(uri), refresh: async () => hls(uri) },
}));

function signedEntry(answer: Playback, number: number | null): LabEntry {
  const name = number === null ? "Episode" : `Episode ${number}`;
  const { episodeId, status, urls } = answer;
  if (urls === null) return { key: episodeId, name, status, captionUrls: 0, item: null };
  return {
    key: episodeId,
    name,
    status,
    captionUrls: Object.keys(urls.captionUrls).length,
    item: {
      key: episodeId,
      source: hls(urls.hlsUrl),
      refresh: async () => {
        const fresh = await refreshPlayback(episodeId);
        return fresh.urls === null ? null : hls(fresh.urls.hlsUrl);
      },
    },
  };
}

/** With D09 live: the first published series' first episodes, through `playback`. */
function useSignedEpisodes(): { entries: LabEntry[]; problem: string | null } {
  const series = useQuery(seriesListOptions());
  const seriesId = series.data?.[0]?.id ?? null;
  const episodes = useQuery({ ...episodesBySeriesOptions(seriesId ?? ""), enabled: seriesId !== null });
  const asked = useMemo(() => (episodes.data ?? []).slice(0, SIGNED_EPISODES), [episodes.data]);
  const [answers, setAnswers] = useState<Playback[]>([]);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (asked.length === 0) return;
    let current = true;
    getPlayback(asked.map((episode) => episode.id)).then(
      (result) => {
        if (!current) return;
        setAnswers(result);
        setProblem(null);
      },
      (error: unknown) => {
        if (current) setProblem(error instanceof PlaybackError ? error.message : "playback failed");
      },
    );
    return () => {
      current = false;
    };
  }, [asked]);

  const entries = useMemo(
    () =>
      answers.map((answer) =>
        signedEntry(answer, asked.find((episode) => episode.id === answer.episodeId)?.number ?? null),
      ),
    [answers, asked],
  );
  return { entries, problem };
}

/** Seconds buffered ahead of the picture, or a dash when the player can't tell. */
function bufferedAhead(player: VideoPlayer): string {
  const buffered = player.bufferedPosition;
  return buffered < 0 ? "–" : Math.max(0, buffered - player.currentTime).toFixed(1);
}

function tracksOf(player: VideoPlayer): string {
  const video = player.availableVideoTracks
    .map((track) => `${track.size.height}p${track.bitrate === null ? "" : ` ${(track.bitrate / 1e6).toFixed(1)} Mbps`}`)
    .join(", ");
  const subtitles = player.availableSubtitleTracks.map((track) => track.language || track.label).join(", ");
  return `video ${video || "none"} · subtitles ${subtitles || "none"}`;
}

export default function PlayerLab() {
  const isDeveloper = useIsDeveloper();
  // `AuthGate` renders nothing until Clerk has loaded, so "not the owner" is
  // never just "not known yet" here.
  if (!isDeveloper) return <Redirect href="/" />;
  return <Lab />;
}

function Lab() {
  const pool = usePlayerPool("lab");
  const insets = useSafeAreaInsets();
  const network = useNetInfo();
  const dataSaver = usePlayerSettingsStore((state) => state.dataSaver);
  const pictureInPicture = usePlayerSettingsStore((state) => state.pictureInPicture);
  const updateSettings = usePlayerSettingsStore((state) => state.update);
  const signed = useSignedEpisodes();
  const entries = useMemo(() => [...STAND_IN_ENTRIES, ...signed.entries], [signed.entries]);
  const items = useMemo(() => entries.flatMap((entry) => (entry.item === null ? [] : [entry.item])), [entries]);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [fast, setFast] = useState(false);
  // § 7.10, item 5: whether leaving the app started picture-in-picture.
  const [floating, setFloating] = useState(false);
  const [reading, setReading] = useState<LabReading>({ lines: [] });
  /** Each entry's tracks, kept once a player has held it. */
  const tracks = useRef(new Map<string, string>());
  const player = pool.players.current;
  const ready = player !== null;

  useEffect(() => {
    if (ready && items.length > 0) showItems("lab", items, Math.min(active, items.length - 1));
  }, [ready, items, active]);

  useEffect(() => {
    if (ready) setPlaying("lab", !paused);
  }, [ready, paused]);

  // Read on a timer, never while rendering: the players change on their own.
  useEffect(() => {
    const read = () => {
      const players = readPool();
      const lines = entries.map((entry) => {
        const held = players.find((reading) => reading.key === entry.key) ?? null;
        if (held !== null) tracks.current.set(entry.key, tracksOf(held.player));
        const quality = qualityOf(entry.key);
        const parts = [entry.name, entry.status];
        if (held !== null) parts.push(held.role, held.status, `buffered ${bufferedAhead(held.player)} s`);
        if (quality !== null) {
          parts.push(
            `first frame ${quality.timeToFirstFrameMs === null ? "–" : `${quality.timeToFirstFrameMs} ms`}`,
            `stalls ${quality.stalls} (${quality.stallMs} ms)`,
          );
        }
        if (held !== null && held.refreshes > 0) parts.push(`fresh sources ${held.refreshes}`);
        parts.push(`caption URLs ${entry.captionUrls}`, tracks.current.get(entry.key) ?? "tracks not read yet");
        if (quality?.error) parts.push(`error ${quality.error}`);
        return { key: entry.key, text: parts.join(" · "), onScreen: held?.role === "current" };
      });
      setReading({ lines });
    };
    read();
    const timer = setInterval(read, READ_EVERY_MS);
    return () => clearInterval(timer);
  }, [entries]);

  function move(step: 1 | -1) {
    if (items.length === 0) return;
    // The player coming on screen plays at normal speed.
    setFast(false);
    setActive((index) => (index + step + items.length) % items.length);
  }

  function toggleFast() {
    setPlaybackRate("lab", fast ? 1 : 2);
    setFast(!fast);
  }

  return (
    <View className="flex-1 bg-bg">
      {player !== null ? (
        <VideoView
          style={StyleSheet.absoluteFill}
          player={player}
          nativeControls={false}
          contentFit="cover"
          // Android only (§ 7.2); iOS ignores it.
          surfaceType="textureView"
          allowsPictureInPicture={pictureInPicture}
          startsPictureInPictureAutomatically={pictureInPicture}
          onFirstFrameRender={() => firstFrameRendered(player)}
          onPictureInPictureStart={() => setFloating(true)}
          onPictureInPictureStop={() => setFloating(false)}
        />
      ) : null}

      {pool.failed ? (
        <View style={StyleSheet.absoluteFill} className="items-center justify-center bg-bg px-8">
          <Text className="type-body font-ui text-center text-body">{"Couldn't play this video."}</Text>
          <Button label="Try again" variant="secondary" className="mt-4 w-40" onPress={() => refreshCurrent("lab")} />
        </View>
      ) : null}

      <View style={{ paddingTop: insets.top + 8 }} className="flex-row px-4">
        <Chip label="Close" variant="filled" onPress={() => router.back()} />
      </View>

      <View
        style={{ paddingBottom: insets.bottom + 12 }}
        className="absolute bottom-0 left-0 right-0 bg-bg/85 px-4 pt-3"
      >
        <Text
          className="type-footnote font-ui-semibold text-champagne"
          maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
        >
          Player lab · {network.type} · {items.length === 0 ? "nothing to play" : `${active + 1} of ${items.length}`}
          {floating ? " · picture in picture" : ""}
        </Text>
        <ScrollView style={{ maxHeight: 220 }}>
          {reading.lines.map((line) => (
            <Text
              key={line.key}
              className={`type-footnote font-ui mt-1 ${line.onScreen ? "text-body" : "text-body/85"}`}
              maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
            >
              {line.text}
            </Text>
          ))}
          {signed.problem !== null ? (
            <Text className="type-footnote font-ui mt-1 text-body" maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
              Test series: {signed.problem}
            </Text>
          ) : null}
        </ScrollView>
        <View className="mt-3 flex-row gap-2">
          <Button label="Previous" variant="secondary" className="flex-1" onPress={() => move(-1)} />
          <Button
            label={paused ? "Play" : "Pause"}
            variant="secondary"
            className="flex-1"
            onPress={() => setPaused(!paused)}
          />
          <Button label="Next" variant="secondary" className="flex-1" onPress={() => move(1)} />
        </View>
        <View className="mt-3 flex-row flex-wrap gap-2">
          <Chip label="2×" selected={fast} onPress={toggleFast} />
          <Chip label="Data saver" selected={dataSaver} onPress={() => updateSettings({ dataSaver: !dataSaver })} />
          <Chip
            label="Picture in picture"
            selected={pictureInPicture}
            onPress={() => updateSettings({ pictureInPicture: !pictureInPicture })}
          />
          <Chip label="Fresh source" onPress={() => refreshCurrent("lab")} />
        </View>
      </View>
    </View>
  );
}
