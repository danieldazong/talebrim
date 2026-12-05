import type { VideoPlayer } from "expo-video";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { OVER_VIDEO_MAX_FONT_SCALE } from "@/constants/accessibility";
import { useReduceMotionEnabled } from "@/hooks/use-reduce-motion-enabled";
import { formatDuration, formatDurationSpoken } from "@/lib/format";
import { colors } from "@/theme";

/** The line: 2 pt at rest, 4 pt under a finger (design § 9, "Progress line"). */
const LINE = 2;
const LINE_DRAGGING = 4;
const THUMB = 14;
/** The scrubber's own height; the line sits centred in it. */
export const SCRUBBER_HEIGHT = 10;
/**
 * Above and below the view, to a 44 pt touch area: the feed lays the view 6
 * above the tab bar, so the area ends where the bar begins and never overlaps
 * it (AGENTS.md § Accessibility), and the rest is above the line.
 */
export const SCRUBBER_HIT_SLOP = { top: 44 - SCRUBBER_HEIGHT - 6, bottom: 6 } as const;
/**
 * The series player's times row (D20, Part D, step 14): 8 beneath the line,
 * Footnote 13/18. Its room is kept while the controls are hidden, so the line
 * never moves.
 */
const TIMES_GAP = 8;
const TIMES_LINE = 18;
/** The scrubber with its times row, for what sits above it (D20). */
export const SCRUBBER_EXPANDED_HEIGHT = SCRUBBER_HEIGHT + TIMES_GAP + TIMES_LINE;
/** The controls' fade (design § 6, `fade`). */
const FADE_MS = 250;
/** A screen reader's increment and decrement, in seconds (*proposed*). */
const STEP_SECONDS = 10;
/** The pool reports the time every 0.5 s: the line glides to each report (Part C, step 5). */
const TWEEN = { duration: 500, easing: Easing.linear };
/**
 * A finger moving this far sideways scrubs; this far up or down hands the
 * touch to the feed's swipe (*proposed*; the thresholds are checked on the
 * phone).
 */
const ACTIVATE_X = 6;
const FAIL_Y = 12;
const TAP_MS = 250;
const ACCESSIBILITY_ACTIONS = [{ name: "increment" }, { name: "decrement" }];
/** The track: `body` at 20% (design § 9). */
const TRACK = `${colors.body}33`;

/** Where along the track `x` falls, from 0 to 1. */
function fractionAt(x: number, width: number): number {
  "worklet";
  if (width <= 0) return 0;
  return Math.min(1, Math.max(0, x / width));
}

type ProgressScrubberProps = {
  /** The player on screen. Null draws the line at its start, with no scrubbing: a card off screen. */
  player: VideoPlayer | null;
  /** The catalogue's length, until the player knows its own. Null is no measured length: no scrubbing. */
  durationSeconds: number | null;
  onSeek: (seconds: number) => void;
  /**
   * The series player's shown state (D20): the 4 pt line with its thumb, and
   * the times row beneath, "0:42" and "1:18 left". Absent (Watch), the line
   * alone, 2 pt at rest. False fades the thumb and the times out with the
   * controls; their room stays.
   */
  expanded?: boolean;
  /** A finger is dragging the line (true) or has let go (false): the player keeps its controls shown meanwhile. */
  onScrubbing?: (dragging: boolean) => void;
};

/** The player's time as a screen reader hears it, re-read when the whole second changes. */
type Tracked = { player: VideoPlayer | null; position: number; duration: number | null };

/** The player's own length once it knows it, else the catalogue's. */
function lengthOf(player: VideoPlayer, durationSeconds: number | null): number | null {
  return player.duration > 0 ? player.duration : durationSeconds;
}

function fractionOf(position: number, length: number | null): number {
  if (length === null || length <= 0 || !Number.isFinite(position)) return 0;
  return Math.min(1, Math.max(0, position) / length);
}

/**
 * The progress line (design § 9; D19's Part C, step 5), rebuilt from the
 * read-and-listen app's scrubber: 2 pt of `ember` on a `body` 20% track; 4 pt
 * with a 14 pt `ember` thumb rimmed in `body` while a finger drags it; a 44 pt
 * touch area. It follows the player's `timeUpdate` with a linear tween between
 * two reports, and a drag or a tap along it seeks when the finger lifts.
 *
 * Screen readers get an adjustable control whose increment and decrement move
 * 10 seconds, so it is operable without dragging.
 *
 * In the series player (`expanded`), the line is 4 pt with its thumb while the
 * controls show, and a times row sits 8 beneath it (D20, Part D, step 14).
 */
export function ProgressScrubber({ player, durationSeconds, onSeek, expanded, onScrubbing }: ProgressScrubberProps) {
  const reduceMotion = useReduceMotionEnabled();
  const hasTimes = expanded !== undefined;
  // A new player starts the time over, during the render that brings it
  // (React's "adjusting state when a prop changes"), never in an effect.
  const [tracked, setTracked] = useState<Tracked>({ player, position: 0, duration: durationSeconds });
  let current = tracked;
  if (tracked.player !== player) {
    current = { player, position: 0, duration: durationSeconds };
    setTracked(current);
  }
  const duration = current.duration !== null && current.duration > 0 ? current.duration : null;
  const canScrub = player !== null && duration !== null;

  const progress = useSharedValue(0);
  const trackWidth = useSharedValue(0);
  const dragging = useSharedValue(false);
  const dragFraction = useSharedValue(0);
  // The shown state, faded on the UI thread: 1 while the controls show.
  const shown = useSharedValue(expanded === true ? 1 : 0);
  useEffect(() => {
    const to = expanded === true ? 1 : 0;
    if (reduceMotion) shown.set(to);
    else shown.set(withTiming(to, { duration: FADE_MS }));
  }, [expanded, reduceMotion, shown]);

  useEffect(() => {
    if (player === null) {
      progress.set(0);
      return;
    }
    // Where the player already is (a card scrolled back to), at once; then
    // gliding to each report, and backwards (a seek, a replay) at once. The
    // line moves on the UI thread, with no render.
    progress.set(fractionOf(player.currentTime, lengthOf(player, durationSeconds)));
    const subscription = player.addListener("timeUpdate", ({ currentTime }) => {
      const position = Number.isFinite(currentTime) && currentTime > 0 ? currentTime : 0;
      const length = lengthOf(player, durationSeconds);
      const fraction = fractionOf(position, length);
      if (fraction < progress.get()) progress.set(fraction);
      else progress.set(withTiming(fraction, TWEEN));
      // The spoken time changes once a second.
      setTracked((previous) =>
        previous.player === player && previous.duration === length && Math.floor(previous.position) === Math.floor(position)
          ? previous
          : { player, position, duration: length },
      );
    });
    return () => subscription.remove();
  }, [player, durationSeconds, progress]);

  const secondsAt = (at: number) => {
    "worklet";
    return duration === null ? 0 : at * duration;
  };

  const pan = Gesture.Pan()
    .enabled(canScrub)
    .activeOffsetX([-ACTIVATE_X, ACTIVATE_X])
    .failOffsetY([-FAIL_Y, FAIL_Y])
    .hitSlop(SCRUBBER_HIT_SLOP)
    .onStart((event) => {
      dragging.set(true);
      dragFraction.set(fractionAt(event.x, trackWidth.get()));
      if (onScrubbing) scheduleOnRN(onScrubbing, true);
    })
    .onUpdate((event) => {
      dragFraction.set(fractionAt(event.x, trackWidth.get()));
    })
    .onEnd((_event, success) => {
      if (!success) return;
      // Holds the line where the finger left it until the seek comes back.
      progress.set(dragFraction.get());
      scheduleOnRN(onSeek, secondsAt(dragFraction.get()));
    })
    .onFinalize(() => {
      dragging.set(false);
      if (onScrubbing) scheduleOnRN(onScrubbing, false);
    });

  // A tap along the line seeks too, as the read-and-listen app's did.
  const tap = Gesture.Tap()
    .enabled(canScrub)
    .maxDuration(TAP_MS)
    .hitSlop(SCRUBBER_HIT_SLOP)
    .onEnd((event, success) => {
      if (!success) return;
      const at = fractionAt(event.x, trackWidth.get());
      progress.set(at);
      scheduleOnRN(onSeek, secondsAt(at));
    });

  const gesture = Gesture.Race(pan, tap);

  // Heights, widths and positions are run-time values (AGENTS.md § Style Exception Rules).
  // The line is 4 pt under a finger, or while the player's controls show.
  const trackStyle = useAnimatedStyle(() => {
    const height = dragging.get() || shown.get() > 0.5 ? LINE_DRAGGING : LINE;
    return { height, top: (SCRUBBER_HEIGHT - height) / 2, borderRadius: height / 2 };
  });
  const fillStyle = useAnimatedStyle(() => {
    const height = dragging.get() || shown.get() > 0.5 ? LINE_DRAGGING : LINE;
    const at = dragging.get() ? dragFraction.get() : progress.get();
    return { height, top: (SCRUBBER_HEIGHT - height) / 2, borderRadius: height / 2, width: at * trackWidth.get() };
  });
  const thumbStyle = useAnimatedStyle(() => {
    const at = dragging.get() ? dragFraction.get() : progress.get();
    return {
      opacity: dragging.get() ? 1 : shown.get(),
      transform: [{ translateX: at * trackWidth.get() - THUMB / 2 }],
    };
  });
  const timesStyle = useAnimatedStyle(() => ({ opacity: shown.get() }));

  const spoken =
    duration === null
      ? formatDurationSpoken(current.position)
      : `${formatDurationSpoken(current.position)} of ${formatDurationSpoken(duration)}`;

  const line = (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Playback position"
        accessibilityValue={{ text: spoken }}
        accessibilityActions={ACCESSIBILITY_ACTIONS}
        onAccessibilityAction={(event) => {
          if (!canScrub || duration === null) return;
          const step = event.nativeEvent.actionName === "increment" ? STEP_SECONDS : -STEP_SECONDS;
          onSeek(Math.min(duration, Math.max(0, current.position + step)));
        }}
        onLayout={(event) => trackWidth.set(event.nativeEvent.layout.width)}
        hitSlop={SCRUBBER_HIT_SLOP}
        style={styles.scrubber}
      >
        <Animated.View style={[styles.track, trackStyle]} />
        <Animated.View style={[styles.fill, fillStyle]} />
        <Animated.View style={[styles.thumb, thumbStyle]} />
      </View>
    </GestureDetector>
  );
  if (!hasTimes) return line;

  // The time played and the time left, from the same second the spoken time
  // uses. Hidden with the controls, they take no touches and aren't read.
  const left = duration === null ? null : Math.max(0, duration - current.position);
  return (
    <View>
      {line}
      <Animated.View
        style={[styles.times, timesStyle]}
        pointerEvents="none"
        accessibilityElementsHidden={expanded !== true}
        importantForAccessibility={expanded === true ? "auto" : "no-hide-descendants"}
      >
        <Text className="type-footnote font-ui-medium text-body/85 tabular-nums" maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
          {formatDuration(current.position)}
        </Text>
        {left !== null ? (
          <Text className="type-footnote font-ui-medium text-body/85 tabular-nums" maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
            {`${formatDuration(left)} left`}
          </Text>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrubber: { height: SCRUBBER_HEIGHT },
  times: { height: TIMES_LINE, marginTop: TIMES_GAP, flexDirection: "row", justifyContent: "space-between" },
  track: { position: "absolute", left: 0, right: 0, backgroundColor: TRACK },
  fill: { position: "absolute", left: 0, backgroundColor: colors.ember },
  thumb: {
    position: "absolute",
    left: 0,
    top: (SCRUBBER_HEIGHT - THUMB) / 2,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: colors.ember,
    borderWidth: 1.5,
    borderColor: colors.body,
  },
});
