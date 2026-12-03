import { Text, type TextProps } from "react-native";

import { CONTENT_MAX_FONT_SCALE } from "@/constants/accessibility";

type Props = {
  className?: string;
} & Omit<TextProps, "className">;

/** Large title (design § 4.2): Inter 24pt Bold, 34/41, in champagne. A heading to screen readers. */
export function Heading({ className = "", ...rest }: Props) {
  return (
    <Text
      accessibilityRole="header"
      className={`type-large-title font-title-bold text-champagne ${className}`}
      maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
      {...rest}
    />
  );
}

/** Body (design § 4.2): Inter Regular, 17/24, in `muted`. */
export function Body({ className = "", ...rest }: Props) {
  return (
    <Text
      className={`type-body font-ui text-muted ${className}`}
      maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
      {...rest}
    />
  );
}
