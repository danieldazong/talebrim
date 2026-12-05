import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/constants/icons";
import { usePressed } from "@/hooks/use-pressed";
import { useReduceMotionEnabled } from "@/hooks/use-reduce-motion-enabled";
import { COUNTDOWN_MS } from "@/lib/video/rules";
import { colors } from "@/theme";

/** The ring (the [Chapter card] board): an 80 pt button, a 68 pt circle with a 4 pt track, a 30 pt icon. */
export const RING_SIZE = 80;
const CIRCLE = 68;
const STROKE = 4;
const ICON = 30;
/** The disc beneath: `raised` at 70%; the track: `body` at 20% (design § 3.1). */
const DISC = `${colors.raised}B3`;
const TRACK = `${colors.body}33`;
const HALF = CIRCLE / 2;

type CountdownRingProps = {
  /** The arc fills clockwise from the top over `COUNTDOWN_MS` while true; false shows the track alone. */
  running: boolean;
  /** The action: "Play episode 8 now". */
  label: string;
  /** `play`, or `locked` before a locked episode. */
  icon: IconName;
  onPress: () => void;
};

/**
 * The chapter card's countdown ring (design § 6.1; D20's Part E, step 20): an
 * `ember` arc with round ends filling clockwise from the top, linearly over
 * `COUNTDOWN_MS`, on a `body` 20% track. No SVG library is installed, so the
 * arc is two half-rings turned on the UI thread (the right half for the first
 * half of the turn, the left for the second), each clipped to its half, with
 * two 4 pt dots for the round ends. Under Reduce Motion the arc isn't drawn.
 *
 * No className: the pressed look is a plain style object (AGENTS.md § Style
 * Exception Rules).
 */
export function CountdownRing({ running, label, icon, onPress }: CountdownRingProps) {
  const reduceMotion = useReduceMotionEnabled();
  const { pressed, handlers } = usePressed();
  /** 0 at the top, 1 once around. */
  const turn = useSharedValue(0);

  useEffect(() => {
    if (!running || reduceMotion) {
      cancelAnimation(turn);
      turn.set(0);
      return;
    }
    turn.set(0);
    turn.set(withTiming(1, { duration: COUNTDOWN_MS, easing: Easing.linear }));
    return () => {
      cancelAnimation(turn);
      turn.set(0);
    };
  }, [running, reduceMotion, turn]);

  // Each half-ring covers 180° from its own top; turned by (angle − 180°) it
  // shows, inside its half, exactly the arc from the top to `angle`.
  const rightHalf = useAnimatedStyle(() => {
    const angle = Math.min(turn.get() * 360, 180);
    return { transform: [{ rotate: `${angle - 180 + 45}deg` }] };
  });
  const leftHalf = useAnimatedStyle(() => {
    const angle = turn.get() * 360;
    return { transform: [{ rotate: `${angle - 180 + 45}deg` }] };
  });
  const endDot = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 360}deg` }] }));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      {...handlers}
      style={[styles.button, { opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={styles.circle}>
        <View style={styles.track} />
        {running && !reduceMotion ? (
          <>
            <View style={[styles.clip, styles.clipRight]}>
              <Animated.View style={[styles.halfRing, styles.halfRingRight, rightHalf]} />
            </View>
            <View style={[styles.clip, styles.clipLeft]}>
              <Animated.View style={[styles.halfRing, leftHalf]} />
            </View>
            <View style={[styles.dotTurn]} pointerEvents="none">
              <View style={styles.dot} />
            </View>
            <Animated.View style={[styles.dotTurn, endDot]} pointerEvents="none">
              <View style={styles.dot} />
            </Animated.View>
          </>
        ) : null}
        <Icon name={icon} size={ICON} color={colors.body} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    backgroundColor: DISC,
    alignItems: "center",
    justifyContent: "center",
  },
  circle: { width: CIRCLE, height: CIRCLE, alignItems: "center", justifyContent: "center" },
  track: { ...StyleSheet.absoluteFill, borderRadius: HALF, borderWidth: STROKE, borderColor: TRACK },
  clip: { position: "absolute", top: 0, width: HALF, height: CIRCLE, overflow: "hidden" },
  clipLeft: { left: 0 },
  clipRight: { left: HALF },
  // A full circle whose top and right borders are `ember`: turned 45°, they cover the half from the top down.
  halfRing: {
    position: "absolute",
    top: 0,
    left: 0,
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: HALF,
    borderWidth: STROKE,
    borderTopColor: colors.ember,
    borderRightColor: colors.ember,
    borderBottomColor: "transparent",
    borderLeftColor: "transparent",
  },
  halfRingRight: { left: -HALF },
  // A frame the size of the circle, turned about its centre, with a dot at the top of the track.
  dotTurn: { ...StyleSheet.absoluteFill },
  dot: {
    position: "absolute",
    top: 0,
    left: HALF - STROKE / 2,
    width: STROKE,
    height: STROKE,
    borderRadius: STROKE / 2,
    backgroundColor: colors.ember,
  },
});
