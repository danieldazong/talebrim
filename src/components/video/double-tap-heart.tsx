import { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming } from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { useReduceMotionEnabled } from "@/hooks/use-reduce-motion-enabled";
import { colors } from "@/theme";

/** `like`, design § 6.2: 400 ms in all. */
const DURATION_MS = 400;
const SIZE = 96;
/** It grows a little: from this to its size. */
const FROM_SCALE = 0.8;
const TO_SCALE = 1.1;

/** One double-tap: where the finger was, in the card, and a fresh id so a second burst at the same place shows. */
export type HeartBurst = { x: number; y: number; id: number };

/**
 * The double-tap heart (design § 6.2, § 10.2; D19's Part D, step 2): one
 * `blush` heart where the finger was, growing a little and fading over
 * 400 ms. It never blocks the video: touches pass through it. With Reduce
 * Motion it fades in and out without growing. The one like animation in the
 * app: a double-tap has no button to show that it worked.
 */
export function DoubleTapHeart({ burst }: { burst: HeartBurst | null }) {
  const reduceMotion = useReduceMotionEnabled();
  const opacity = useSharedValue(0);
  const scale = useSharedValue(1);

  useEffect(() => {
    if (burst === null) return;
    opacity.set(0);
    opacity.set(
      withSequence(
        withTiming(1, { duration: DURATION_MS * 0.3, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: DURATION_MS * 0.7, easing: Easing.in(Easing.quad) }),
      ),
    );
    if (reduceMotion) {
      scale.set(1);
      return;
    }
    scale.set(FROM_SCALE);
    scale.set(withTiming(TO_SCALE, { duration: DURATION_MS, easing: Easing.out(Easing.quad) }));
  }, [burst, reduceMotion, opacity, scale]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ scale: scale.get() }] }));

  if (burst === null) return null;
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.heart, { left: burst.x - SIZE / 2, top: burst.y - SIZE / 2 }, style]}
    >
      <Icon name="liked" size={SIZE} color={colors.blush} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  heart: { position: "absolute", width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" },
});
