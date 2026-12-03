import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  type PressableProps,
} from "react-native";

import { CONTENT_MAX_FONT_SCALE } from "@/constants/accessibility";
import { colors } from "@/theme";

type Variant = "primary" | "secondary" | "outlined" | "accent" | "text";

const VARIANT_CLASS: Record<Variant, string> = {
  primary: "btn--primary",
  secondary: "btn--secondary",
  outlined: "btn--outlined",
  // Teal outlined: a secondary action beside a primary (design § 9).
  accent: "btn--accent",
  // No fill, 44 tall: the age check's "I'm under 18" (design § 9, "Text button").
  text: "btn--text",
};

// Ember labels are ink, never white — AGENTS.md § Colors.
const LABEL_CLASS: Record<Variant, string> = {
  primary: "text-ink",
  secondary: "text-body",
  outlined: "text-body",
  accent: "text-teal",
  text: "text-body",
};

const SPINNER_COLOR: Record<Variant, string> = {
  primary: colors.ink,
  secondary: colors.body,
  outlined: colors.body,
  accent: colors.teal,
  text: colors.body,
};

type ButtonProps = {
  label: string;
  variant?: Variant;
  /** Leading element — an icon or brand glyph. */
  icon?: React.ReactNode;
  loading?: boolean;
  /** Extra layout classes only (margin, width). Never restyle. */
  className?: string;
} & Omit<PressableProps, "children" | "style" | "className">;

/**
 * The app's only button implementation — AGENTS.md § Component Creation Rule.
 * Composes the `.btn` utilities in global.css; callers pass layout classes,
 * never colors. Design § 9: a 50dp capsule in every variant, so buttons
 * stacked together match, with a Headline 17/600 label. The text button is
 * the one exception: no fill, 44 tall.
 *
 * While `loading`, the spinner takes the leading icon slot and the label stays,
 * visible and read by screen readers, so the capsule keeps a stable width
 * instead of resizing mid-submit. Disabled is 40%. A pressed primary fills
 * with `ember-pressed`; the other variants dim a little.
 *
 * Pressed is tracked in state and `style` is a plain object: beside a
 * className, this NativeWind drops a `style` function, so the pressed and
 * disabled opacity never rendered (AGENTS.md § Style Exception Rules).
 */
export function Button({
  label,
  variant = "primary",
  icon,
  loading = false,
  disabled,
  className = "",
  onPressIn,
  onPressOut,
  ...pressable
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const [pressed, setPressed] = useState(false);
  const pressedLook =
    !pressed || isDisabled ? null : variant === "primary" ? { backgroundColor: colors.emberPressed } : { opacity: 0.85 };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      className={`btn ${VARIANT_CLASS[variant]} ${className}`}
      style={{ opacity: isDisabled ? 0.4 : 1, ...pressedLook }}
      onPressIn={(event) => {
        setPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        onPressOut?.(event);
      }}
      {...pressable}
    >
      {loading ? (
        <ActivityIndicator size="small" color={SPINNER_COLOR[variant]} />
      ) : (
        icon
      )}
      <Text
        className={`type-headline font-ui-semibold text-center ${LABEL_CLASS[variant]}`}
        maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
      >
        {label}
      </Text>
    </Pressable>
  );
}
