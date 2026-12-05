import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { Icon } from "@/components/ui/icon";
import { usePressed } from "@/hooks/use-pressed";
import { colors } from "@/theme";

/** The disc (design § 9, "Sheet close button"): 30 pt, with slop to a 44 touch target. */
const DISC = 30;
const SLOP = (44 - DISC) / 2;
const ICON = 14;
/** `muted` at 22% (design § 3.1's derived values). */
const DISC_FILL = `${colors.muted}38`;

type SheetCloseButtonProps = {
  onPress: () => void;
  /** Where the sheet puts it: 20 from the right and 30 from the top, by default. */
  style?: StyleProp<ViewStyle>;
};

/**
 * A sheet's close button (design § 9; the Episodes sheet first, D20; D22–D26's
 * sheets reuse it): a 30 pt disc of `muted` 22% with a 14 pt `xmark` in
 * `body`, 44 to touch, "Close". No className: the pressed look is a plain
 * style object (AGENTS.md § Style Exception Rules).
 */
export function SheetCloseButton({ onPress, style }: SheetCloseButtonProps) {
  const { pressed, handlers } = usePressed();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Close"
      hitSlop={SLOP}
      onPress={onPress}
      {...handlers}
      style={[styles.disc, style, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Icon name="closeSheet" size={ICON} color={colors.body} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  disc: {
    width: DISC,
    height: DISC,
    borderRadius: DISC / 2,
    backgroundColor: DISC_FILL,
    alignItems: "center",
    justifyContent: "center",
  },
});
