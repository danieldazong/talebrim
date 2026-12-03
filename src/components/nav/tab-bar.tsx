import type { BlurView as BlurViewComponent } from "expo-blur";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";
import type { BottomTabBarProps } from "expo-router/tabs";
import { memo, useEffect, useRef } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { Icon } from "@/components/ui/icon";
import { OVER_VIDEO_MAX_FONT_SCALE, TAB_ROLE } from "@/constants/accessibility";
import type { IconName } from "@/constants/icons";
import { useIncreaseContrast } from "@/hooks/use-increase-contrast";
import { colors, tabGlass } from "@/theme";

/** Each tab's symbol (design § 7): the outline one idle, the filled one on the circle. */
const TAB_ICON: Record<string, { idle: IconName; selected: IconName }> = {
  index: { idle: "watch", selected: "watchSelected" },
  discover: { idle: "discover", selected: "discoverSelected" },
  "my-list": { idle: "myList", selected: "myListSelected" },
  profile: { idle: "profile", selected: "profileSelected" },
};

const ICON_SIZE = 22;
/** The ember circle behind the selected tab's icon: a touch target's 44dp. */
const CIRCLE_SIZE = 44;
/** Half the bar's 56dp: a capsule. */
const BAR_RADIUS = 28;
/** The circle's move: a spring that lands with a little give. */
const SLIDE = { duration: 520, dampingRatio: 0.72 };
/** While it moves the circle stretches along the bar, then wobbles back to round as it lands. */
const STRETCH_IN = { duration: 140, easing: Easing.out(Easing.quad) };
const STRETCH_OUT = { duration: 600, dampingRatio: 0.45 };
/** A touched tab sinks a little, and springs back when the finger lifts. */
const PRESS_IN = { duration: 160, dampingRatio: 1 };
const PRESS_OUT = { duration: 420, dampingRatio: 0.5 };
/**
 * How far the circle is from a tab, in tabs, while each of the tab's two looks
 * fades. With four tabs a slot is about 86dp on a 393dp phone, 91.5 on the
 * owner's 414dp iPhone (it was 115dp with three). The filled icon is gone by
 * 0.18, while the stretched circle still covers it, and starts fading only
 * past 0.08, so the spring's overshoot doesn't flicker it. The outline icon
 * and the label stay hidden until the stretched circle (57dp) has cleared the
 * widest label, "Discover" at the 1.5× text cap (76dp), at 0.72, and are back
 * by 0.92, before a neighbour the landing overshoots towards could dim.
 * Traced frame by frame on the iPhone (D16).
 */
const SELECTED_FADE = [0.08, 0.18];
const IDLE_FADE = [0.72, 0.92];
/** iOS 26 and later draw Liquid Glass themselves; elsewhere `GlassSurface` draws it. */
const LIQUID_GLASS = isLiquidGlassAvailable();
/** How strongly iOS before 26 blurs what scrolls beneath the glass (0–100). */
const BLUR_INTENSITY = 80;
const BlurView = loadBlurView();

/**
 * Before iOS 26, iOS blurs what's beneath the glass through expo-blur. Loaded
 * only there: Android's development build doesn't carry its native view.
 */
function loadBlurView(): typeof BlurViewComponent | null {
  if (Platform.OS !== "ios" || LIQUID_GLASS) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- iOS only, see above
  return (require("expo-blur") as { BlurView: typeof BlurViewComponent }).BlurView;
}

type TabRoute = BottomTabBarProps["state"]["routes"][number];

/**
 * Custom tab bar — design § 9 ("Tab bar"), and docs/AGENTS-READER-V1.md,
 * Decisions — 2026-10-03, "The tab bar's sliding circle", and 2026-10-07,
 * "Liquid Glass tab bar". A glass capsule with four tabs; the selected tab is
 * its filled symbol alone on an ember glass circle, the others an outline
 * symbol over their label. The circle springs to the tab just selected,
 * stretching as it travels and wobbling back to round as it lands. The labels
 * follow the system text size to 1.5×, and turn `body` at 80% with Increase
 * Contrast on.
 *
 * One shared value, `position`, says where the circle is, and the circle and
 * every tab's look follow it on the UI thread: a tab turns as the circle
 * reaches it or leaves it, the ones it passes over included, and a tap while it
 * moves sends it on from where it is. With Reduce Motion (Remove animations on
 * Android) the circle moves at once, and a pressed tab doesn't sink.
 *
 * Reads the bottom safe-area inset from `insets` (the `BottomTabBarProps`
 * React Navigation already measures) rather than hardcoding a bar height for
 * notched devices.
 */
export function TabBar({ state, descriptors, navigation, insets }: BottomTabBarProps) {
  const reduceMotion = useReducedMotion();
  const contrast = useIncreaseContrast();
  // In tabs: 0 is under the first tab, 1 under the second.
  const position = useSharedValue(state.index);
  // 0 at rest, 1 at the height of a move, briefly below 0 in the landing wobble.
  const stretch = useSharedValue(0);
  // One tab's width, from the row's layout; until it is known, the circle hides.
  const tabWidth = useSharedValue(0);
  const shownIndex = useRef(state.index);
  const count = state.routes.length;

  useEffect(() => {
    if (shownIndex.current === state.index) return;
    shownIndex.current = state.index;
    if (reduceMotion) {
      position.set(state.index);
      return;
    }
    position.set(withSpring(state.index, SLIDE));
    stretch.set(withSequence(withTiming(1, STRETCH_IN), withSpring(0, STRETCH_OUT)));
  }, [position, stretch, reduceMotion, state.index]);

  const circleStyle = useAnimatedStyle(() => {
    const width = tabWidth.get();
    return {
      opacity: width > 0 ? 1 : 0,
      transform: [
        { translateX: (position.get() + 0.5) * width - CIRCLE_SIZE / 2 },
        { scaleX: 1 + 0.3 * stretch.get() },
        { scaleY: 1 - 0.12 * stretch.get() },
      ],
    };
  });

  function onLayout(event: LayoutChangeEvent) {
    tabWidth.set(event.nativeEvent.layout.width / count);
  }

  return (
    <View
      className="nav mx-4"
      style={{ marginBottom: Math.max(insets.bottom, 8) }}
    >
      <GlassSurface glass={tabGlass.bar} radius={BAR_RADIUS} blur />
      <View className="flex-1 flex-row" onLayout={onLayout}>
        {/* Under the tabs, so the selected tab's icon draws on it; touches pass through. */}
        <View className="absolute inset-0 justify-center" style={{ pointerEvents: "none" }}>
          <Animated.View style={[styles.circle, circleStyle]}>
            <GlassSurface glass={tabGlass.circle} radius={CIRCLE_SIZE / 2} />
          </Animated.View>
        </View>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label =
            typeof options.tabBarLabel === "string"
              ? options.tabBarLabel
              : (options.title ?? route.name);

          return (
            <TabItem
              key={route.key}
              route={route}
              index={index}
              label={label}
              isFocused={state.index === index}
              contrast={contrast}
              position={position}
              navigation={navigation}
            />
          );
        })}
      </View>
    </View>
  );
}

/**
 * A glass layer filling its parent: Liquid Glass where iOS 26 has it. Before
 * iOS 26 (`blur`, the bar), a blur of what scrolls beneath under a light tint
 * (`frost`). The circle (no `blur`) moves and stretches, which a blur doesn't
 * like, so it is a translucent tint over the bar's blur. Android and the web,
 * with no blur, lay a stronger tint (`fill`). All get a light rim and a sheen
 * along the top and bottom edges.
 */
function GlassSurface({
  glass,
  radius,
  blur = false,
}: {
  glass: (typeof tabGlass)[keyof typeof tabGlass];
  radius: number;
  blur?: boolean;
}) {
  if (LIQUID_GLASS) {
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor={glass.tint}
        colorScheme="dark"
        style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
      />
    );
  }
  const frosted = blur && BlurView !== null;
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        {
          borderRadius: radius,
          borderWidth: 1,
          borderColor: glass.rim,
          backgroundColor: frosted ? undefined : BlurView ? glass.frost : glass.fill,
          overflow: "hidden",
        },
      ]}
    >
      {frosted && BlurView ? (
        <>
          <BlurView tint="systemUltraThinMaterialDark" intensity={BLUR_INTENSITY} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: glass.frost }]} />
        </>
      ) : null}
      <LinearGradient colors={glass.sheen} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
    </View>
  );
}

type TabItemProps = {
  route: TabRoute;
  index: number;
  label: string;
  isFocused: boolean;
  /** Increase Contrast is on: the label is `body` at 80% rather than `muted`. */
  contrast: boolean;
  position: SharedValue<number>;
  navigation: BottomTabBarProps["navigation"];
};

/**
 * One tab, the whole width of its slot. Memoized, so a switch renders only the
 * two tabs whose state changed: the bar renders on every navigation, and
 * everything it renders adds to the time before the next screen shows. The
 * slide itself renders nothing.
 */
const TabItem = memo(function TabItem({
  route,
  index,
  label,
  isFocused,
  contrast,
  position,
  navigation,
}: TabItemProps) {
  const icons = TAB_ICON[route.name];
  const reduceMotion = useReducedMotion();
  // 1 while a finger is down on the tab.
  const pressed = useSharedValue(0);

  const selectedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(position.get() - index), SELECTED_FADE, [1, 0], Extrapolation.CLAMP),
    transform: [{ scale: 1 - 0.12 * pressed.get() }],
  }));
  const idleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(position.get() - index), IDLE_FADE, [0, 1], Extrapolation.CLAMP),
    transform: [{ scale: 1 - 0.12 * pressed.get() }],
  }));

  function onPress() {
    const event = navigation.emit({
      type: "tabPress",
      target: route.key,
      canPreventDefault: true,
    });
    if (!isFocused && !event.defaultPrevented) {
      navigation.navigate(route.name);
    }
  }

  return (
    <Pressable
      accessibilityRole={TAB_ROLE}
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={label}
      onPress={onPress}
      // The sink under a finger is motion: with Reduce Motion on, the tab holds still.
      onPressIn={() => {
        if (!reduceMotion) pressed.set(withSpring(1, PRESS_IN));
      }}
      onPressOut={() => {
        if (!reduceMotion) pressed.set(withSpring(0, PRESS_OUT));
      }}
      className="nav__item"
    >
      <Animated.View style={[styles.idle, idleStyle]}>
        {icons ? <Icon name={icons.idle} size={ICON_SIZE} color={colors.muted} /> : null}
        <Text
          className={`nav__label ${contrast ? "text-body/80" : "text-muted"}`}
          numberOfLines={1}
          maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
        >
          {label}
        </Text>
      </Animated.View>
      <Animated.View style={[styles.selected, selectedStyle]}>
        {icons ? <Icon name={icons.selected} size={ICON_SIZE} color={colors.ink} /> : null}
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  circle: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
  },
  idle: { alignItems: "center", gap: 2 },
  // Centred on the slot, where the circle stops.
  selected: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: "center",
    justifyContent: "center",
  },
});
