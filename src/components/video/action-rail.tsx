import { StyleSheet, Text, View, type AccessibilityState } from "react-native";

import { GlassControl } from "@/components/ui/glass";
import { OVER_VIDEO_MAX_FONT_SCALE } from "@/constants/accessibility";
import type { IconName } from "@/constants/icons";
import { formatCount, formatCountSpoken, titleCase } from "@/lib/format";
import { colors } from "@/theme";

/** The rail's discs: 52, with a 24 pt icon, 12 apart (design § 9, "Action rail"). */
export const RAIL_CONTROL_SIZE = 52;
const GAP = 12;
const TAG_GAP = 4;
/** The label tag's backing: `bg` at 70%, radius 8, the captions box in small (design § 5.3). */
const TAG_BACKING = `${colors.bg}B3`;
const TAG_RADIUS = 8;

export type ActionRailProps = {
  /** The episode's number, for Like's and Episodes' labels. */
  episodeNumber: number;
  /** The series' title, for Share's and My List's labels. */
  title: string;
  like: { liked: boolean; count: number; onPress: () => void };
  onShare: () => void;
  /** Null while comments are off (`reader_config()`'s `comments_enabled`): the control isn't drawn (design § 10.15). */
  comments: { count: number; onPress: () => void } | null;
  episodes: { total: number | null; onPress: () => void };
  myList: { saved: boolean; onPress: () => void };
};

/**
 * The action rail (design § 9, § 10.2; D19's Part C, step 6), which D20's
 * series player reuses: five glass controls stacked 12 apart, top to bottom
 * Like, Share, Comments, Episodes and My List, each with its name or its real
 * number in a tag beneath (Caption 12/600, `body` on `bg` at 70%, radius 8,
 * tabular figures). A toggle that is on fills its disc and its icon turns
 * `ink`: Like a `blush` disc with `heart.fill`, My List a `teal` disc with a
 * check. The Like tag is the number of likes from 1 up ("1.7K"), and the word
 * "Like" at none; Comments works the same way; Share and My List keep their
 * words. Each control's label says the action, its state and the exact count.
 */
export function ActionRail({ episodeNumber, title, like, onShare, comments, episodes, myList }: ActionRailProps) {
  const shownTitle = titleCase(title);
  const likes =
    like.count >= 1 ? `, ${formatCountSpoken(like.count)} ${like.count === 1 ? "like" : "likes"}` : "";
  const episodesLabel =
    episodes.total !== null && episodes.total >= 1
      ? `Episodes, ${episodeNumber} of ${formatCountSpoken(episodes.total)}`
      : "Episodes";

  return (
    <View style={styles.rail} pointerEvents="box-none">
      <RailItem
        icon={like.liked ? "liked" : "like"}
        tag={like.count >= 1 ? formatCount(like.count) : "Like"}
        label={`${like.liked ? "Unlike" : "Like"} episode ${episodeNumber}${likes}`}
        state={{ selected: like.liked }}
        fill={like.liked ? colors.blush : null}
        onPress={like.onPress}
      />
      <RailItem icon="share" tag="Share" label={`Share ${shownTitle}`} onPress={onShare} />
      {comments !== null ? (
        <RailItem
          icon="comments"
          tag={comments.count >= 1 ? formatCount(comments.count) : "Comments"}
          label={comments.count >= 1 ? `Comments, ${formatCountSpoken(comments.count)}` : "Comments"}
          onPress={comments.onPress}
        />
      ) : null}
      <RailItem icon="episodes" tag="Episodes" label={episodesLabel} onPress={episodes.onPress} />
      <RailItem
        icon={myList.saved ? "inMyList" : "addToMyList"}
        tag="My List"
        label={myList.saved ? `Remove ${shownTitle} from My List` : `Add ${shownTitle} to My List`}
        state={{ selected: myList.saved }}
        fill={myList.saved ? colors.teal : null}
        onPress={myList.onPress}
      />
    </View>
  );
}

type RailItemProps = {
  icon: IconName;
  /** The name or the real number beneath the disc. */
  tag: string;
  label: string;
  state?: AccessibilityState;
  fill?: string | null;
  onPress: () => void;
};

/** One control and its tag. The tag is in the control's label, so a screen reader skips it. */
function RailItem({ icon, tag, label, state, fill = null, onPress }: RailItemProps) {
  return (
    <View style={styles.item} pointerEvents="box-none">
      <GlassControl
        icon={icon}
        label={label}
        size={RAIL_CONTROL_SIZE}
        fill={fill}
        accessibilityState={state}
        onPress={onPress}
      />
      <Text
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no"
        className="type-caption font-ui-semibold text-body tabular-nums"
        style={styles.tag}
        numberOfLines={1}
        maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
      >
        {tag}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // As wide as a disc: a wider tag ("Comments") overhangs it evenly on both sides.
  rail: { width: RAIL_CONTROL_SIZE, alignItems: "center", gap: GAP },
  item: { alignItems: "center" },
  tag: {
    marginTop: TAG_GAP,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: TAG_RADIUS,
    borderCurve: "continuous",
    backgroundColor: TAG_BACKING,
  },
});
