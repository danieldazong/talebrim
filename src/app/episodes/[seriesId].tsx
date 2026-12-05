import { useAuth } from "@clerk/expo";
import { useQuery } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EpisodeGrid, EpisodeGridSkeleton } from "@/components/series/episode-grid";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { SheetCloseButton } from "@/components/ui/sheet-close-button";
import { StateScreen } from "@/components/ui/state-screen";
import { CONTENT_MAX_FONT_SCALE } from "@/constants/accessibility";
import { useEntitlement } from "@/hooks/use-entitlement";
import { useIsOnline } from "@/hooks/use-is-online";
import { track, type EpisodesSheetFrom } from "@/lib/analytics";
import { titleCase } from "@/lib/format";
import { unlocksBySeriesOptions } from "@/lib/queries/episode-unlocks";
import { episodesBySeriesOptions, seriesDetailOptions } from "@/lib/queries/series";
import { handOver } from "@/lib/series/hand-over";
import { episodeAccessWord, episodeRanges, episodesLine, rangeIndexOf, type Tile, type TileInputs } from "@/lib/video/rules";
import { colors } from "@/theme";
import type { EpisodeRow } from "@/types/series";

// The Episodes sheet (architecture § 3.2, § 11.5; design § 10.5; the
// [Episodes sheet] board; D20): a native form sheet over Watch or the series
// player, opening at 70% and growing to full height. The series title, one
// sentence from the data, the ranges of thirty and the grid of tiles. A tap
// hands the pick to the screen beneath (`lib/series/hand-over.ts`) and closes
// the sheet: never a sheet over a sheet, never a second player.

/** The sheet's inner gutter (design § 5.1). */
const GUTTER = 20;
/** The close button: 20 from the right and 30 from the sheet's top (the board). */
const CLOSE_TOP = 30;
/** The title starts 20 below the grabber, level with the close button, and keeps 44 clear of it. */
const TITLE_TOP = 30;
const TITLE_CLEAR = 44;
/** Android draws no grabber: the board's, 36 × 5, radius 3, `muted` 50%, 8 from the top. */
const GRABBER = { width: 36, height: 5, top: 8 };
const GRABBER_COLOR = `${colors.muted}80`;

/** No progress is read yet (D21): nothing is watched or new. */
// TODO(progress): D21 fills `watchedIds` and `newIds` from `watch_progress`.
const NO_IDS: ReadonlySet<string> = new Set();
const NO_ROWS: EpisodeRow[] = [];

export default function EpisodesSheet() {
  const params = useLocalSearchParams<{ seriesId: string; playing?: string; from?: string }>();
  const seriesId = params.seriesId ?? "";
  const playing = Number(params.playing);
  const playingNumber = Number.isFinite(playing) ? playing : null;
  const from: EpisodesSheetFrom = params.from === "title" ? "title" : "rail";
  const insets = useSafeAreaInsets();
  const isOnline = useIsOnline();

  const series = useQuery(seriesDetailOptions(seriesId));
  const episodes = useQuery(episodesBySeriesOptions(seriesId));
  const { userId } = useAuth();
  const unlocks = useQuery({ ...unlocksBySeriesOptions(userId ?? "", seriesId), enabled: Boolean(userId) });
  const member = useEntitlement().data?.active === true;

  // Once per open (Part G).
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || seriesId === "") return;
    opened.current = true;
    track("episodes_sheet_opened", { series_id: seriesId, from });
  }, [seriesId, from]);

  const rows = useMemo(() => episodes.data ?? NO_ROWS, [episodes.data]);
  const ranges = useMemo(() => episodeRanges(rows.map((episode) => episode.number)), [rows]);
  // The viewer's own choice of range; until one is made, the range holding the episode playing.
  const [chosenRange, setChosenRange] = useState<number | null>(null);
  const rangeIndex = Math.min(chosenRange ?? rangeIndexOf(ranges, playingNumber), Math.max(0, ranges.length - 1));
  const range = ranges[rangeIndex];
  const shown = useMemo(
    () => (range === undefined ? rows : rows.filter((episode) => episode.number !== null && episode.number >= range.from && episode.number <= range.to)),
    [rows, range],
  );
  const numbers = shown.map((episode) => episode.number).filter((number): number is number => number !== null);
  const groupLabel =
    numbers.length === 0
      ? "Episodes"
      : numbers.length === 1
        ? `Episode ${numbers[0]}`
        : `Episodes ${Math.min(...numbers)} to ${Math.max(...numbers)}`;

  const inputs: TileInputs = useMemo(
    () => ({
      playingId: rows.find((episode) => episode.number === playingNumber)?.id ?? null,
      unlockedIds: new Set(unlocks.data ?? []),
      member,
      watchedIds: NO_IDS,
      newIds: NO_IDS,
    }),
    [rows, playingNumber, unlocks.data, member],
  );

  function onPick(episode: EpisodeRow, tile: Tile) {
    if (episode.number === null) return;
    track("episode_picked", { series_id: seriesId, from, number: episode.number, access: episodeAccessWord(episode, inputs) });
    handOver({ kind: tile.state === "locked" ? "lock" : "play", seriesId, episodeId: episode.id, number: episode.number });
    router.back();
  }

  const title = series.data?.title ? titleCase(series.data.title) : null;
  const episodesState: "ready" | "loading" | "failed" =
    episodes.data !== undefined ? "ready" : episodes.fetchStatus === "fetching" ? "loading" : "failed";

  return (
    <View style={styles.sheet} accessibilityLabel={title === null ? "Episodes" : `Episodes of ${title}`}>
      {Platform.OS === "android" ? (
        <View style={styles.grabber} accessible={false} importantForAccessibility="no" />
      ) : null}
      {series.data === null ? (
        <StateScreen icon="episodes" title="This series isn't available" line="It isn't in Talebrim any more." />
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, GUTTER) }]}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            {title !== null ? (
              <Text className="type-title-3 font-ui-semibold text-champagne" maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}>
                {title}
              </Text>
            ) : null}
            {episodesState === "ready" ? (
              <Text className="type-subheadline font-ui text-body tabular-nums" style={styles.line} maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}>
                {episodesLine(rows, member)}
              </Text>
            ) : null}
          </View>

          {episodesState === "loading" ? (
            <View style={styles.grid}>
              <EpisodeGridSkeleton />
            </View>
          ) : episodesState === "failed" ? (
            <View style={styles.grid}>
              <Text className="type-subheadline font-ui text-muted" maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}>
                {"Couldn't load the episodes."}
              </Text>
              <Button label="Try again" variant="secondary" onPress={() => episodes.refetch()} className="mt-4 self-start" />
            </View>
          ) : (
            <>
              {ranges.length > 0 ? (
                <SegmentedControl
                  options={ranges.map((item, index) => ({ value: String(index), label: item.label }))}
                  value={String(rangeIndex)}
                  onChange={(value) => setChosenRange(Number(value))}
                  accessibilityLabel="Episode range"
                  style={styles.ranges}
                />
              ) : null}
              <View style={styles.grid}>
                <EpisodeGrid episodes={shown} inputs={inputs} online={isOnline} label={groupLabel} onPick={onPick} />
              </View>
            </>
          )}
        </ScrollView>
      )}
      <SheetCloseButton onPress={() => router.back()} style={styles.close} />
    </View>
  );
}

const styles = StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.raised },
  grabber: {
    position: "absolute",
    top: GRABBER.top,
    alignSelf: "center",
    width: GRABBER.width,
    height: GRABBER.height,
    borderRadius: GRABBER.height / 2,
    backgroundColor: GRABBER_COLOR,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: GUTTER, paddingTop: TITLE_TOP },
  header: { marginRight: TITLE_CLEAR },
  line: { marginTop: 4 },
  ranges: { marginTop: 16 },
  grid: { marginTop: 16 },
  close: { position: "absolute", top: CLOSE_TOP, right: GUTTER },
});
