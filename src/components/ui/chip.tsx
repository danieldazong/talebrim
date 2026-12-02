import { Pressable, Text, type PressableProps } from "react-native";

import { usePressed } from "@/hooks/use-pressed";

type Variant = "outlined" | "filled";

const VARIANT_CLASS: Record<Variant, string> = {
  outlined: "",
  filled: "chip--filled",
};

/**
 * The chip is 36dp (`outlined`, `h-9`) or 32dp (`filled`, `h-8`): the slop above
 * and below brings each to AGENTS.md's 44dp touch target, with the picture
 * unchanged. It only counts inside the chip's parents: a `ScrollView` (or an
 * `overflow: hidden` view) drops a touch outside itself, so a caller gives the
 * chip that room: M2's and Support's chips sit in 44dp wrappers, and M8's
 * horizontal scroll view is padded to hold them.
 */
const TOUCH_SLOP: Record<Variant, { top: number; bottom: number }> = {
  outlined: { top: 4, bottom: 4 },
  filled: { top: 6, bottom: 6 },
};

type ChipProps = {
  label: string;
  selected?: boolean;
  /** `outlined` — M2's genre picker. `filled` — M8's filter row. */
  variant?: Variant;
  className?: string;
} & Omit<PressableProps, "children" | "style" | "className">;

/**
 * Pill chip; blush-filled when selected — AGENTS.md § Design System.
 * Used by M2's genre picker and M8's filters.
 */
export function Chip({
  label,
  selected = false,
  variant = "outlined",
  className = "",
  onPressIn,
  onPressOut,
  ...pressable
}: ChipProps) {
  const { pressed, handlers } = usePressed(onPressIn, onPressOut);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      hitSlop={TOUCH_SLOP[variant]}
      className={`chip ${VARIANT_CLASS[variant]} ${selected ? "chip--selected" : ""} ${className}`}
      // A plain object: beside a className, a style function never renders (usePressed).
      style={{ opacity: pressed ? 0.85 : 1 }}
      {...pressable}
      {...handlers}
    >
      <Text
        className={`font-ui-medium text-sm ${selected ? "text-ink" : "text-body"}`}
        maxFontSizeMultiplier={1.3}
      >
        {label}
      </Text>
    </Pressable>
  );
}
