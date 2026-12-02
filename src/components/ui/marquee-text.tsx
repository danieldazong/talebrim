import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { useReduceMotionEnabled } from "@/hooks/use-reduce-motion-enabled";
import { useScreenReaderEnabled } from "@/hooks/use-screen-reader-enabled";

/** Dp per second: slow enough to read the title as it moves. */
const SPEED = 28;
/** Held still before each pass, so the start of the title can be read. */
const HOLD_MS = 1500;
/** The empty space between the end of the title and its next copy. */
const GAP = 32;
/** A title wider than its box by less than this stays still. */
const MIN_OVERFLOW = 2;
/** Wider than any title, so its text never wraps or is cut: the box clips it. */
const ROW_WIDTH = 4000;

type MarqueeTextProps = {
  children: string;
  className?: string;
  maxFontSizeMultiplier?: number;
};

/**
 * A title on one line. When it is wider than its box it runs sideways in a
 * loop, slowly: the end of the title leaves on the left as its next copy comes
 * in on the right, with a hold before each pass. A title that fits stays still.
 * With Reduce Motion or a screen reader on, nothing moves and the title wraps
 * to two lines ending in an ellipsis (AGENTS.md § UI Quality Bar: restrained
 * motion).
 *
 * No scroll view: one inside a scrolling row (the carousel) can take the
 * touch, and the row then won't pan.
 */
export function MarqueeText(props: MarqueeTextProps) {
  const reduceMotion = useReduceMotionEnabled();
  const screenReader = useScreenReaderEnabled();

  if (reduceMotion || screenReader) {
    return (
      <Text className={props.className} numberOfLines={2} maxFontSizeMultiplier={props.maxFontSizeMultiplier}>
        {props.children}
      </Text>
    );
  }
  return <RunningLine {...props} />;
}

function RunningLine({ children, className, maxFontSizeMultiplier }: MarqueeTextProps) {
  const offset = useSharedValue(0);
  const [boxWidth, setBoxWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const overflowing = textWidth - boxWidth >= MIN_OVERFLOW;
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: -offset.get() }] }));

  // Only while the screen is focused: a tab behind another one holds still.
  useFocusEffect(
    useCallback(() => {
      if (!overflowing) return;
      // One pass moves the title by its own width plus the gap, which leaves
      // its next copy exactly where the title started: the restart can't be seen.
      const pass = textWidth + GAP;
      const run = withTiming(pass, { duration: (pass / SPEED) * 1000, easing: Easing.linear });
      offset.set(withRepeat(withDelay(HOLD_MS, run), -1));
      return () => {
        cancelAnimation(offset);
        offset.set(0);
      };
    }, [overflowing, textWidth, offset]),
  );

  return (
    <View
      pointerEvents="none"
      style={{ overflow: "hidden" }}
      onLayout={(event) => setBoxWidth(event.nativeEvent.layout.width)}
    >
      <Animated.View style={[{ width: ROW_WIDTH, flexDirection: "row" }, slide]}>
        <Text
          className={className}
          numberOfLines={1}
          maxFontSizeMultiplier={maxFontSizeMultiplier}
          onLayout={(event) => setTextWidth(event.nativeEvent.layout.width)}
        >
          {children}
        </Text>
        {overflowing ? (
          <Text
            className={className}
            numberOfLines={1}
            maxFontSizeMultiplier={maxFontSizeMultiplier}
            style={{ marginLeft: GAP }}
          >
            {children}
          </Text>
        ) : null}
      </Animated.View>
    </View>
  );
}
