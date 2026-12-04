import { Pressable, StyleSheet, Text, View } from "react-native";

import { GlassSurface } from "@/components/ui/glass";
import { OVER_VIDEO_MAX_FONT_SCALE } from "@/constants/accessibility";
import { usePressed } from "@/hooks/use-pressed";
import { titleCase } from "@/lib/format";
import { controlGlass } from "@/theme";
import type { SeriesTag } from "@/types/series";

/** The chips folded show this many, as the board does; "More" shows them all. */
const FOLDED_TAGS = 2;
/** The synopsis, opened in place, stops here; the Episodes sheet shows none (design § 10.5), so a longer one is cut. */
const SYNOPSIS_LINES = 8;
/** A glass chip over video: 32 tall (design § 9), 12 of slop above to a 44 touch target; none below, where the progress line's area begins. */
const CHIP_HEIGHT = 32;
const CHIP_SLOP = { top: 44 - CHIP_HEIGHT, bottom: 0 } as const;
const MORE_SLOP = { top: 12, bottom: 12, left: 8, right: 8 } as const;

type StoryBlockProps = {
  title: string;
  episodeNumber: number;
  episodeCount: number | null;
  logline: string | null;
  synopsis: string | null;
  tags: readonly SeriesTag[];
  /** "More" was pressed: the synopsis and every tag show in place. */
  expanded: boolean;
  onToggleExpanded: () => void;
  /** A tap on the title (the Episodes sheet, D20). */
  onTitlePress: () => void;
  /** A tap on a tag (Discover on that tag, D24). */
  onTagPress: (tag: SeriesTag) => void;
};

/**
 * The story block at the foot of a card (design § 10.2; D19's Part C, step
 * 4), every word over the bottom scrim: the series title in Title 1
 * `champagne`, "Episode 1 of 66" in Subheadline `body` at 85% with tabular
 * figures, the logline on two lines with "More" at its end, and the tags as
 * glass chips. "More" opens the synopsis and the rest of the tags in place;
 * the card's tap outside folds them, and so does the same control, which
 * then reads "Less" so a screen reader can fold them too.
 */
export function StoryBlock({
  title,
  episodeNumber,
  episodeCount,
  logline,
  synopsis,
  tags,
  expanded,
  onToggleExpanded,
  onTitlePress,
  onTagPress,
}: StoryBlockProps) {
  const shownTitle = titleCase(title);
  const text = expanded ? (synopsis ?? logline) : logline;
  const hasMore = synopsis !== null || tags.length > FOLDED_TAGS;
  const shownTags = expanded ? tags : tags.slice(0, FOLDED_TAGS);

  return (
    <View pointerEvents="box-none">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={shownTitle}
        accessibilityHint="Opens the episodes"
        onPress={onTitlePress}
        style={styles.title}
      >
        <Text
          className="type-title-1 font-title-bold text-champagne"
          numberOfLines={expanded ? 3 : 2}
          maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
        >
          {shownTitle}
        </Text>
      </Pressable>

      {episodeCount !== null && episodeCount >= 1 ? (
        <Text
          pointerEvents="none"
          className="type-subheadline font-ui text-body/85 tabular-nums"
          style={styles.line}
          maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
        >
          {`Episode ${episodeNumber} of ${episodeCount}`}
        </Text>
      ) : null}

      {text !== null || hasMore ? (
        <View style={styles.textRow} pointerEvents="box-none">
          {text !== null ? (
            <Text
              pointerEvents="none"
              className="type-subheadline font-ui text-body"
              style={styles.text}
              numberOfLines={expanded ? SYNOPSIS_LINES : 2}
              maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
            >
              {text}
            </Text>
          ) : null}
          {hasMore ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={expanded ? "Less" : "More"}
              accessibilityHint={expanded ? "Folds the synopsis and tags" : "Shows the synopsis and tags"}
              hitSlop={MORE_SLOP}
              onPress={onToggleExpanded}
              style={styles.more}
            >
              <Text className="type-subheadline font-ui-semibold text-body" maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
                {expanded ? "Less" : "More"}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {shownTags.length > 0 ? (
        <View style={[styles.tags, expanded ? styles.tagsWrapped : null]} pointerEvents="box-none">
          {shownTags.map((tag) => (
            <TagChip key={tag.id} tag={tag} onPress={() => onTagPress(tag)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/** A tag as a glass capsule over video (design § 9, "Chip"): 32 tall, Footnote 13/500. */
function TagChip({ tag, onPress }: { tag: SeriesTag; onPress: () => void }) {
  const { pressed, handlers } = usePressed();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={tag.label}
      accessibilityHint="Opens Discover on this tag"
      hitSlop={CHIP_SLOP}
      onPress={onPress}
      {...handlers}
      style={[styles.chip, { opacity: pressed ? 0.85 : 1 }]}
    >
      <GlassSurface glass={controlGlass} radius={CHIP_HEIGHT / 2} blur clear />
      <Text className="type-footnote font-ui-medium text-body" numberOfLines={1} maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
        {tag.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { alignSelf: "flex-start" },
  line: { marginTop: 6 },
  textRow: { marginTop: 6, flexDirection: "row", alignItems: "flex-end" },
  text: { flexShrink: 1 },
  more: { marginLeft: 8 },
  // One row, clipped at the block's edge; opened, the chips wrap.
  tags: { marginTop: 10, flexDirection: "row", gap: 8, overflow: "hidden" },
  tagsWrapped: { flexWrap: "wrap" },
  chip: { height: CHIP_HEIGHT, paddingHorizontal: 12, justifyContent: "center", borderRadius: CHIP_HEIGHT / 2 },
});
