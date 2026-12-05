import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";

import { CONTENT_MAX_FONT_SCALE } from "@/constants/accessibility";
import { colors } from "@/theme";

export type SegmentedOption<T extends string> = {
  value: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  /** The current value. The control always opens on it. */
  value: T;
  onChange: (value: T) => void;
  /** Names the group for screen readers, e.g. "Episode range". */
  accessibilityLabel: string;
  /** Layout only (margins, width). Never restyle. */
  style?: StyleProp<ViewStyle>;
};

/** The track (design § 9, "Segmented control"; the [Episodes sheet] board): 40 tall, radius 12, 3 inside and between. */
const TRACK_HEIGHT = 40;
const TRACK_RADIUS = 12;
const PADDING = 3;
const SEGMENT_RADIUS = 9;
/** Above and below each segment, to a 44 touch target. */
const SLOP = (44 - (TRACK_HEIGHT - 2 * PADDING)) / 2;
/** Up to this many segments share the width; past it the control scrolls sideways. */
const SHARED = 5;
/** A scrolling segment is its label's width plus this on each side (*proposed*). */
const SEGMENT_SIDE = 16;
/** The selected segment's fill: `muted` at 25% (design § 3.1). */
const SELECTED_FILL = `${colors.muted}40`;

/**
 * The segmented control (design § 9), as the [Episodes sheet] board draws it
 * (D16's control, restyled in D20 rather than a second one): a `bg` track,
 * the selected segment filled `muted` 25% with a Subheadline semibold `body`
 * label, the others clear with `muted` Subheadline medium labels, tabular
 * figures. A radio group; each segment is 44 to touch.
 *
 * Up to five segments share the width. Past five, or when a label no longer
 * fits its share (the largest text sizes), the control scrolls sideways in a
 * `ScrollView` at least 44 tall, so the slop stays inside it (AGENTS.md
 * § Accessibility), each segment its label's width plus 16 a side, scrolled
 * to the selected one.
 *
 * No className on the Pressables: the pressed look is a plain style object
 * (AGENTS.md § Style Exception Rules).
 */
export function SegmentedControl<T extends string>({ options, value, onChange, accessibilityLabel, style }: SegmentedControlProps<T>) {
  const [pressedValue, setPressedValue] = useState<T | null>(null);
  // A shared segment whose label filled its whole width was cut: then every segment takes its label's width and the control scrolls.
  const [overflowing, setOverflowing] = useState(false);
  const scrolls = options.length > SHARED || overflowing;
  const scrollRef = useRef<ScrollView>(null);
  const positions = useRef(new Map<T, { x: number; width: number }>());
  const [viewport, setViewport] = useState(0);

  // The selected segment in view, centred where the content allows.
  useEffect(() => {
    if (!scrolls || viewport <= 0) return;
    const at = positions.current.get(value);
    if (at === undefined) return;
    scrollRef.current?.scrollTo({ x: Math.max(0, at.x + at.width / 2 - viewport / 2), animated: false });
  }, [scrolls, value, viewport]);

  const segmentWidths = useRef(new Map<T, number>());
  function checkFit(option: T, textWidth: number) {
    const segmentWidth = segmentWidths.current.get(option);
    if (segmentWidth !== undefined && textWidth >= segmentWidth - 2 * PADDING - 1) setOverflowing(true);
  }

  const track = (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={[styles.track, scrolls ? styles.trackFitted : styles.trackShared]}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityLabel={option.label}
            accessibilityState={{ selected }}
            hitSlop={{ top: SLOP, bottom: SLOP }}
            onPress={() => {
              if (!selected) onChange(option.value);
            }}
            onPressIn={() => setPressedValue(option.value)}
            onPressOut={() => setPressedValue(null)}
            onLayout={(event: LayoutChangeEvent) => {
              const { x, width } = event.nativeEvent.layout;
              positions.current.set(option.value, { x, width });
              segmentWidths.current.set(option.value, width);
            }}
            style={[
              styles.segment,
              scrolls ? styles.segmentFitted : styles.segmentShared,
              selected ? styles.segmentSelected : null,
              { opacity: pressedValue === option.value && !selected ? 0.7 : 1 },
            ]}
          >
            <Text
              className={
                selected
                  ? "type-subheadline font-ui-semibold text-body tabular-nums"
                  : "type-subheadline font-ui-medium text-muted tabular-nums"
              }
              numberOfLines={1}
              maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
              onLayout={scrolls ? undefined : (event) => checkFit(option.value, event.nativeEvent.layout.width)}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  if (!scrolls) return <View style={style}>{track}</View>;
  return (
    <ScrollView
      ref={scrollRef}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.scroll, style]}
      contentContainerStyle={styles.scrollContent}
      onLayout={(event) => setViewport(event.nativeEvent.layout.width)}
    >
      {track}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  track: {
    height: TRACK_HEIGHT,
    flexDirection: "row",
    padding: PADDING,
    gap: PADDING,
    borderRadius: TRACK_RADIUS,
    borderCurve: "continuous",
    backgroundColor: colors.bg,
  },
  trackShared: { alignSelf: "stretch" },
  trackFitted: { alignSelf: "flex-start" },
  segment: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: SEGMENT_RADIUS,
    borderCurve: "continuous",
  },
  segmentShared: { flex: 1, paddingHorizontal: 4 },
  segmentFitted: { paddingHorizontal: SEGMENT_SIDE },
  segmentSelected: { backgroundColor: SELECTED_FILL },
  // At least 44 tall, the track centred, so each segment's slop stays inside the scroll view.
  scroll: { flexGrow: 0 },
  scrollContent: { paddingVertical: SLOP - PADDING },
});
