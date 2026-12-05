import { LinearGradient } from "expo-linear-gradient";
import type { VideoPlayer } from "expo-video";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { GlassControl } from "@/components/ui/glass";
import { StateScreen } from "@/components/ui/state-screen";
import { ActionRail } from "@/components/video/action-rail";
import type { HeartBurst } from "@/components/video/double-tap-heart";
import { EpisodePicture } from "@/components/video/episode-picture";
import { ProgressScrubber, SCRUBBER_HEIGHT, SCRUBBER_HIT_SLOP } from "@/components/video/progress-scrubber";
import { StoryBlock } from "@/components/video/story-block";
import { useIncreaseContrast } from "@/hooks/use-increase-contrast";
import type { FeedCard } from "@/lib/feed/cards";
import { titleCase } from "@/lib/format";
import { colors, videoScrimBottom } from "@/theme";
import type { SeriesTag } from "@/types/series";

// The [Watch] board, at 393 × 852 (D19's Part C): the rail 14 from the right
// edge; the story block 16 from the left, with 87 clear on the right for the
// rail; the progress line 16 from each side and 10 above the tab bar. The
// story block and the rail are anchored to the foot, so every phone keeps
// these distances.
const GUTTER = 16;
const RAIL_RIGHT = 14;
const RAIL_CLEARANCE = 87;
/** The progress line's foot above the tab bar. */
const LINE_ABOVE_BAR = 10;
/** The scrubber's view holds the 2 pt line centred, so its foot is 4 nearer the bar than the line's. */
const SCRUBBER_ABOVE_BAR = LINE_ABOVE_BAR - (SCRUBBER_HEIGHT - 2) / 2;
/**
 * The story block ends 34 above the line (the board draws about 22): the
 * line's 44 pt touch area reaches 30 above it, and a chip's and the line's
 * touch areas never overlap (AGENTS.md § Accessibility).
 */
const STORY_TO_SCRUBBER = SCRUBBER_HIT_SLOP.top + 2;
/** The rail's last tag ends about 82 above the line. */
const RAIL_ABOVE_LINE = 82;
const RAIL_ABOVE_BAR = LINE_ABOVE_BAR + 2 + RAIL_ABOVE_LINE;
/** The centred play button while paused (Part D, step 1). */
const PLAY_BUTTON = 72;

/** A state screen over a card's picture sits on `bg` at 92%: `muted` text passes AA on it over a white frame (`contrast.test.ts`). */
const STATE_BACKING = `${colors.bg}EB`;

export type FeedCardActions = {
  /** A single tap on the picture: play or pause, or fold the opened synopsis. */
  onTap: () => void;
  /** A screen reader's "Play" or "Pause". */
  onPlayPause: () => void;
  onDoubleTap: (x: number, y: number) => void;
  onHoldStart: () => void;
  onHoldEnd: () => void;
  onRetry: () => void;
  onLike: () => void;
  onShare: () => void;
  onComments: () => void;
  onEpisodes: () => void;
  onMyList: () => void;
  onSeek: (seconds: number) => void;
  onTitlePress: () => void;
  onTagPress: (tag: SeriesTag) => void;
  onToggleExpanded: () => void;
  onNext: () => void;
  onPrevious: () => void;
};

type FeedCardViewProps = {
  card: FeedCard;
  tags: readonly SeriesTag[];
  /** One window: the list pages by it. */
  height: number;
  /** The room the floating tab bar takes at the foot. */
  bottomInset: number;
  isActive: boolean;
  /** This card's player while the pool holds its episode, else null. */
  player: VideoPlayer | null;
  /** The signed thumbnail, kept in memory only (rule 7), and the series' public poster before it. */
  thumbnailUri: string | null;
  posterUri: string | null;
  paused: boolean;
  ended: boolean;
  /** `playback` refused the episode, or its player failed twice: the one-card failure state. */
  failed: boolean;
  liked: boolean;
  likeCount: number;
  /** Null while comments are off: the control isn't drawn. */
  commentCount: number | null;
  saved: boolean;
  pictureInPicture: boolean;
  burst: HeartBurst | null;
  expanded: boolean;
  /**
   * D20's chapter card at the episode's end, over the picture in place of the
   * rail, the story block, the scrubber and the play button; the header and
   * the tab bar stay. Null while the episode plays.
   */
  endCard?: ReactNode;
  actions: FeedCardActions;
};

/**
 * One card of the Watch feed (design § 10.2; D19's Parts B to D): the episode
 * edge to edge with its gestures (`EpisodePicture`, shared with D20's series
 * player), the two scrims, the rail, the story block and the progress line,
 * all anchored to the foot. Every control is a sibling of the picture's view
 * (see `EpisodePicture`), and all of them are children of the list's item, so
 * a vertical swipe that starts on any of them is still the list's. A card off
 * screen hides its elements, so a swipe through VoiceOver's rotor stays on the
 * one on screen.
 */
export function FeedCardView({
  card,
  tags,
  height,
  bottomInset,
  isActive,
  player,
  thumbnailUri,
  posterUri,
  paused,
  ended,
  failed,
  liked,
  likeCount,
  commentCount,
  saved,
  pictureInPicture,
  burst,
  expanded,
  endCard = null,
  actions,
}: FeedCardViewProps) {
  const contrast = useIncreaseContrast();

  const title = titleCase(card.series.title ?? "");
  const number = card.episode.number ?? 1;
  const count = card.series.episode_count;
  const label = count !== null && count >= 1 ? `${title}, episode ${number} of ${count}` : `${title}, episode ${number}`;
  const playing = !paused && !ended;

  return (
    <View
      style={{ height }}
      accessibilityElementsHidden={!isActive}
      importantForAccessibility={isActive ? "auto" : "no-hide-descendants"}
    >
      <EpisodePicture
        player={player}
        thumbnailUri={thumbnailUri}
        posterUri={posterUri}
        isActive={isActive}
        playing={playing}
        liked={liked}
        pictureInPicture={pictureInPicture}
        burst={burst}
        accessibilityLabel={label}
        nextLabel="Next story"
        previousLabel="Previous story"
        actions={actions}
      />

      <LinearGradient
        colors={contrast ? videoScrimBottom.contrastColors : videoScrimBottom.colors}
        locations={videoScrimBottom.locations}
        style={[styles.scrim, { height: videoScrimBottom.height }]}
        pointerEvents="none"
      />

      {endCard !== null ? (
        <View style={styles.endCard}>{endCard}</View>
      ) : (
        <>
        <View style={[styles.rail, { bottom: bottomInset + RAIL_ABOVE_BAR }]} pointerEvents="box-none">
          <ActionRail
            episodeNumber={number}
            title={card.series.title ?? ""}
            like={{ liked, count: likeCount, onPress: actions.onLike }}
            onShare={actions.onShare}
            comments={commentCount === null ? null : { count: commentCount, onPress: actions.onComments }}
            episodes={{ total: count, onPress: actions.onEpisodes }}
            myList={{ saved, onPress: actions.onMyList }}
          />
        </View>

        <View style={[styles.foot, { bottom: bottomInset + SCRUBBER_ABOVE_BAR }]} pointerEvents="box-none">
          <View style={styles.story} pointerEvents="box-none">
            <StoryBlock
              title={card.series.title ?? ""}
              episodeNumber={number}
              episodeCount={count}
              logline={card.series.logline}
              synopsis={card.series.synopsis}
              tags={tags}
              expanded={expanded}
              onToggleExpanded={actions.onToggleExpanded}
              onTitlePress={actions.onTitlePress}
              onTagPress={actions.onTagPress}
            />
          </View>
          <View style={styles.storyGap} />
          <ProgressScrubber
            player={isActive ? player : null}
            durationSeconds={card.episode.duration_seconds}
            onSeek={actions.onSeek}
          />
        </View>

        {isActive && !failed && paused ? (
          <View style={styles.centre} pointerEvents="box-none">
            <GlassControl icon="play" label="Play" size={PLAY_BUTTON} onPress={actions.onTap} />
          </View>
        ) : null}
        </>
      )}

      {failed ? (
        <View style={styles.state}>
          <StateScreen
            icon="watch"
            title="Couldn't load this episode."
            line="Check your connection and try again."
            action={{ label: "Try again", onPress: actions.onRetry }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { position: "absolute", left: 0, right: 0, bottom: 0 },
  rail: { position: "absolute", right: RAIL_RIGHT },
  foot: { position: "absolute", left: GUTTER, right: GUTTER },
  story: { marginRight: RAIL_CLEARANCE - GUTTER },
  storyGap: { height: STORY_TO_SCRUBBER },
  centre: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  endCard: StyleSheet.absoluteFill,
  state: { ...StyleSheet.absoluteFill, backgroundColor: STATE_BACKING },
});
