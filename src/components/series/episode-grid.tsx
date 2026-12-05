import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "@/components/ui/icon";
import { CONTENT_MAX_FONT_SCALE } from "@/constants/accessibility";
import type { IconName } from "@/constants/icons";
import { usePressed } from "@/hooks/use-pressed";
import { tileState, type Tile, type TileInputs, type TileState } from "@/lib/video/rules";
import { colors } from "@/theme";
import type { EpisodeRow } from "@/types/series";

/** Five tiles to a row, 10 between (design § 9, "Episode tile"; the [Episodes sheet] board). */
export const TILES_PER_ROW = 5;
const GAP = 10;
/** The loading state's tiles: a range's worth (design § 10.5). */
export const LOADING_TILES = 30;
/** 56 tall at the system size, taller with the text; radius 12. */
const TILE_RADIUS = 12;
/** The number's line (Headline, 22 tall) sits 3 above the centre of 56: 14 above it. */
const NUMBER_TOP = 14;
/** The mark beneath the number: 11 pt, 2 under the number's line and 7 above the foot. */
const MARK = 11;
const MARK_GAP = 2;
const MARK_BOTTOM = 7;
/** The playing tile's 2 pt `ember` ring; the locked tile's 1 pt `muted` 25% outline. */
const PLAYING_RING = 2;
const LOCKED_OUTLINE = 1;
const LOCKED_OUTLINE_COLOR = `${colors.muted}40`;
/** The playing tile's 10 pt `ember` play mark (the board). */
const PLAY_MARK = 10;
/** The `teal` dot of a new episode, at the tile's top right (*proposed*: 6 pt, 6 in). */
const NEW_DOT = 6;

type Mark = { icon: IconName; color: string; size: number } | null;

/** The board's tiles: the fill, the number's colour and the mark (D20, Part C, step 7). */
const TILES: Record<TileState, { filled: boolean; number: string; mark: Mark; spoken: string }> = {
  free: { filled: true, number: colors.body, mark: null, spoken: "free" },
  playing: {
    filled: true,
    number: colors.body,
    mark: { icon: "play", color: colors.ember, size: PLAY_MARK },
    spoken: "playing now",
  },
  watched: { filled: true, number: colors.muted, mark: { icon: "watched", color: colors.muted, size: MARK }, spoken: "watched" },
  unlocked: { filled: true, number: colors.body, mark: { icon: "unlocked", color: colors.body, size: MARK }, spoken: "unlocked" },
  locked: { filled: false, number: colors.muted, mark: { icon: "locked", color: colors.muted, size: MARK }, spoken: "locked" },
};

type EpisodeGridProps = {
  /** The range's live episodes, by number. One without a number isn't drawn. */
  episodes: readonly EpisodeRow[];
  inputs: TileInputs;
  /** Offline, a locked tile says it needs a connection and a tap does nothing (design § 10.5). */
  online: boolean;
  /** The group's name for screen readers: "Episodes 1 to 30" (the board's). */
  label: string;
  onPick: (episode: EpisodeRow, tile: Tile) => void;
};

/**
 * The Episodes sheet's grid (design § 9, "Episode tile"; § 10.5; D20): five
 * tiles to a row, each a button, "Episode 13, locked". A filled tile can be
 * played; an outlined tile is locked; the mark under the number says the
 * rest, so no state is colour alone (AGENTS.md § Accessibility).
 */
export function EpisodeGrid({ episodes, inputs, online, label, onPick }: EpisodeGridProps) {
  const numbered = episodes.filter((episode) => episode.number !== null);
  return (
    <View role="group" accessibilityLabel={label} style={styles.grid}>
      {rowsOf(numbered).map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map((episode) => (
            <EpisodeTile key={episode.id} episode={episode} tile={tileState(episode, inputs)} online={online} onPick={onPick} />
          ))}
          {fillers(row.length)}
        </View>
      ))}
    </View>
  );
}

/** Thirty `bg` tiles without numbers: the sheet's loading state (design § 10.5). */
export function EpisodeGridSkeleton() {
  const tiles = Array.from({ length: LOADING_TILES }, (_, index) => index);
  return (
    <View style={styles.grid} accessible={false} importantForAccessibility="no-hide-descendants">
      {rowsOf(tiles).map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map((tile) => (
            <View key={tile} style={[styles.tile, styles.tileFilled]} />
          ))}
        </View>
      ))}
    </View>
  );
}

function EpisodeTile({
  episode,
  tile,
  online,
  onPick,
}: {
  episode: EpisodeRow;
  tile: Tile;
  online: boolean;
  onPick: (episode: EpisodeRow, tile: Tile) => void;
}) {
  const { pressed, handlers } = usePressed();
  const look = TILES[tile.state];
  // Offline, a locked tile can't open the unlock sheet: it says so and does nothing.
  const needsConnection = tile.state === "locked" && !online;
  const label = `Episode ${episode.number}, ${look.spoken}${tile.isNew ? ", new" : ""}${needsConnection ? ". Needs a connection" : ""}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: needsConnection, selected: tile.state === "playing" }}
      disabled={needsConnection}
      onPress={() => onPick(episode, tile)}
      {...handlers}
      style={[
        styles.tile,
        look.filled ? styles.tileFilled : styles.tileLocked,
        tile.state === "playing" ? styles.tilePlaying : null,
        { opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Text
        className="type-headline font-ui-semibold tabular-nums"
        style={{ color: look.number }}
        maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
      >
        {episode.number}
      </Text>
      <View style={styles.mark}>{look.mark ? <Icon name={look.mark.icon} size={look.mark.size} color={look.mark.color} /> : null}</View>
      {tile.isNew ? <View style={styles.newDot} /> : null}
    </Pressable>
  );
}

/** Rows of five. */
function rowsOf<T>(items: readonly T[]): T[][] {
  const rows: T[][] = [];
  for (let start = 0; start < items.length; start += TILES_PER_ROW) rows.push(items.slice(start, start + TILES_PER_ROW));
  return rows;
}

/** Empty places that keep the last row's tiles the width of the others. */
function fillers(count: number) {
  return Array.from({ length: TILES_PER_ROW - count }, (_, index) => <View key={`filler-${index}`} style={styles.filler} />);
}

const styles = StyleSheet.create({
  grid: { gap: GAP },
  row: { flexDirection: "row", gap: GAP },
  tile: {
    flex: 1,
    alignItems: "center",
    paddingTop: NUMBER_TOP,
    paddingBottom: MARK_BOTTOM,
    borderRadius: TILE_RADIUS,
    borderCurve: "continuous",
  },
  tileFilled: { backgroundColor: colors.bg },
  tileLocked: { borderWidth: LOCKED_OUTLINE, borderColor: LOCKED_OUTLINE_COLOR },
  tilePlaying: { borderWidth: PLAYING_RING, borderColor: colors.ember },
  mark: { height: MARK, marginTop: MARK_GAP, alignItems: "center", justifyContent: "center" },
  newDot: {
    position: "absolute",
    top: NEW_DOT,
    right: NEW_DOT,
    width: NEW_DOT,
    height: NEW_DOT,
    borderRadius: NEW_DOT / 2,
    backgroundColor: colors.teal,
  },
  filler: { flex: 1 },
});
