import { SymbolView } from "expo-symbols";
import { Platform, type StyleProp, type ViewStyle } from "react-native";

import { ICONS, type IconName, type SymbolPair } from "@/constants/icons";
import { symbolFont } from "@/lib/fonts";

/** Medium, the weight of the text beside an icon (design § 7). Android's font is loaded at start (`lib/fonts.ts`). */
const WEIGHT = symbolFont ? { ios: "medium" as const, android: symbolFont } : "medium";

/** Android draws Share's `reply` arrow mirrored, so it points right (design § 7). */
const MIRRORED = { transform: [{ scaleX: -1 }] } as const;

type IconProps = {
  /** A meaning from `ICONS`, never a symbol name. */
  name: IconName;
  /** In points; § 9 gives 22 on glass, 24 on the rail, 34 on a state screen. */
  size?: number;
  /** A token from `theme/colors.ts`: `SymbolView` takes no className. */
  color: string;
  style?: StyleProp<ViewStyle>;
};

/**
 * One symbol: SF Symbols on iOS, Material Symbols on Android, never emoji
 * (design § 7), through `expo-symbols`. Decorative: the control around it
 * carries the label, so screen readers skip the symbol itself.
 */
export function Icon({ name, size = 24, color, style }: IconProps) {
  const pair: SymbolPair = ICONS[name];
  return (
    <SymbolView
      // An object: a plain name would draw on iOS only.
      name={{ ios: pair.ios, android: pair.android, web: pair.android }}
      size={size}
      tintColor={color}
      weight={WEIGHT}
      accessible={false}
      style={Platform.OS === "android" && pair.mirrorOnAndroid ? [MIRRORED, style] : style}
    />
  );
}
