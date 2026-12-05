import type { BlurView as BlurViewComponent } from "expo-blur";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";
import { Platform, Pressable, StyleSheet, View, type AccessibilityState } from "react-native";

import { Icon } from "@/components/ui/icon";
import type { IconName } from "@/constants/icons";
import { usePressed } from "@/hooks/use-pressed";
import { colors, controlGlass } from "@/theme";

/** A glass surface's colours, from `theme/colors.ts` (`tabGlass`, `controlGlass`). */
export type Glass = {
  /** Colours iOS 26's Liquid Glass. */
  tint: string;
  /** Before iOS 26, laid over the blur of what is beneath. */
  frost: string;
  /** Android and the web, with no blur. */
  fill: string;
  rim: string;
  /** The tab bar's light along its top and bottom edges; a control has none. */
  sheen?: readonly [string, string, string];
};

/** iOS 26 and later draw Liquid Glass themselves; elsewhere `GlassSurface` draws it. */
export const LIQUID_GLASS = isLiquidGlassAvailable();
/** How strongly iOS before 26 blurs what is beneath the glass (0–100). */
const BLUR_INTENSITY = 80;
const BlurView = loadBlurView();
/** Clear Liquid Glass over video or poster art sits on "a dark dimming layer of 35% opacity" (design § 5.3). */
const CLEAR_DIM = `${colors.bg}59`;

/**
 * Before iOS 26, iOS blurs what's beneath the glass through expo-blur. Loaded
 * only here, and only there: Android's development build doesn't carry its
 * native view (AGENTS.md § Tech Stack).
 */
function loadBlurView(): typeof BlurViewComponent | null {
  if (Platform.OS !== "ios" || LIQUID_GLASS) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- iOS only, see above
  return (require("expo-blur") as { BlurView: typeof BlurViewComponent }).BlurView;
}

type GlassSurfaceProps = {
  glass: Glass;
  radius: number;
  /**
   * Before iOS 26, blur what scrolls or plays beneath. Off for a surface that
   * moves and stretches (the tab bar's circle), which a blur doesn't like: it
   * is then a translucent tint over the bar's blur.
   */
  blur?: boolean;
  /**
   * On iOS 26, clear Liquid Glass with the 35% dim beneath it: the controls
   * over video and poster art (design § 5.3). The tab bar keeps the regular
   * style.
   */
  clear?: boolean;
};

/**
 * A glass layer filling its parent (design § 5.3; moved here from the tab bar
 * in D19, where its second and third uses arrived). Liquid Glass where iOS 26
 * has it. Before iOS 26, a blur of what's beneath under a light tint
 * (`frost`). Android and the web, with no blur, lay a stronger tint
 * (`fill`). All get a light rim, and the tab bar's a sheen along its edges.
 */
export function GlassSurface({ glass, radius, blur = false, clear = false }: GlassSurfaceProps) {
  if (LIQUID_GLASS) {
    if (!clear) {
      return (
        <GlassView
          glassEffectStyle="regular"
          tintColor={glass.tint}
          colorScheme="dark"
          style={[StyleSheet.absoluteFill, { borderRadius: radius }]}
        />
      );
    }
    return (
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: "hidden" }]}>
        <View style={[StyleSheet.absoluteFill, { backgroundColor: CLEAR_DIM }]} />
        <GlassView glassEffectStyle="clear" tintColor={glass.tint} colorScheme="dark" style={StyleSheet.absoluteFill} />
      </View>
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
      {glass.sheen ? <LinearGradient colors={glass.sheen} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} /> : null}
    </View>
  );
}

type GlassControlProps = {
  icon: IconName;
  /** The action and its state, unique within a list (AGENTS.md § Accessibility). */
  label: string;
  onPress: () => void;
  /** 44 by default; the rail's are 52 (design § 9), the feed's play button 72. */
  size?: number;
  /**
   * A toggle that is on fills its disc with this colour and draws its icon in
   * `ink`, as iOS Control Center's round toggles do (design § 9, "Action
   * rail"): Like's `blush`, My List's `teal`.
   */
  fill?: string | null;
  /**
   * The icon's colour on glass when it isn't `body`: the series player's
   * captions toggle turns its icon `teal` while captions are on (design § 9,
   * § 10.3; D20). Ignored while `fill` is set, where the icon is `ink`.
   */
  iconColor?: string;
  accessibilityState?: AccessibilityState;
  accessibilityHint?: string;
};

/** The icon by the disc: 22 on 44, 24 on the rail's 52, 32 on the play button's 72 (design § 9). */
function iconSizeFor(size: number): number {
  if (size >= 72) return 32;
  return size >= 52 ? 24 : 22;
}

/**
 * A round glass control over video or poster art (design § 9, "Glass
 * control"): `raised` at 70% with a rim, a `body` icon, pressed at 85%. The
 * disc is the touch target, so a 44 is the least it is.
 *
 * No className: the whole look is a plain style object, so the pressed state
 * renders (AGENTS.md § Style Exception Rules).
 */
export function GlassControl({
  icon,
  label,
  onPress,
  size = 44,
  fill = null,
  iconColor = colors.body,
  accessibilityState,
  accessibilityHint,
}: GlassControlProps) {
  const { pressed, handlers } = usePressed();
  const radius = size / 2;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={accessibilityState}
      accessibilityHint={accessibilityHint}
      onPress={onPress}
      {...handlers}
      style={[styles.control, { width: size, height: size, borderRadius: radius, opacity: pressed ? 0.85 : 1 }]}
    >
      {fill === null ? (
        <GlassSurface glass={controlGlass} radius={radius} blur clear />
      ) : (
        <View style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: fill }]} />
      )}
      <Icon name={icon} size={iconSizeFor(size)} color={fill === null ? iconColor : colors.ink} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  control: { alignItems: "center", justifyContent: "center" },
});
