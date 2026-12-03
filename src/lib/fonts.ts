// Font registration data for expo-font's useFonts().
//
// The KEYS are the React Native family names and MUST match the --font-*
// token values in src/global.css exactly. RN resolves fontFamily by this
// string; a typo fails silently to the system font rather than erroring.
//
// One family per weight: RN cannot select a weight from a family, so there
// is no "Inter" entry that font-semibold could thicken. See global.css.
import { Platform } from "react-native";

/** What `expo-symbols/androidWeights/<weight>` exports: a font's family name and its file. */
type SymbolFont = { name: string; font: number };

/**
 * Material Symbols in medium, the weight `Icon` draws on Android (design § 7).
 * Android only: iOS draws SF Symbols, and the font is nearly 1 MB. Required
 * here, not imported, so an iOS build never loads it.
 */
export const symbolFont: SymbolFont | null =
  Platform.OS === "android"
    ? // eslint-disable-next-line @typescript-eslint/no-require-imports -- Android only, see above
      (require("expo-symbols/androidWeights/medium") as { default: SymbolFont }).default
    : null;

export const fontMap = {
  // Static files from Google Fonts' Inter download (its static/ folder),
  // never the variable ones beside them: those filenames contain commas (a
  // Metro asset-resolution hazard) and their weight axes are unreliable on
  // Android. The 18pt optical size is the cut drawn for text; the 24pt cut
  // tightens titles of 22 and above (design § 4.1). Licence:
  // assets/fonts/Inter-OFL.txt, which must ship with the files.
  "Inter-Regular": require("@/assets/fonts/Inter_18pt-Regular.ttf"),
  "Inter-Medium": require("@/assets/fonts/Inter_18pt-Medium.ttf"),
  "Inter-SemiBold": require("@/assets/fonts/Inter_18pt-SemiBold.ttf"),
  "Inter-Bold": require("@/assets/fonts/Inter_18pt-Bold.ttf"),
  // 800 is drawn only at 34 and 40, so its 24pt cut alone.
  "Inter-ExtraBold": require("@/assets/fonts/Inter_24pt-ExtraBold.ttf"),
  "Inter-Title-SemiBold": require("@/assets/fonts/Inter_24pt-SemiBold.ttf"),
  "Inter-Title-Bold": require("@/assets/fonts/Inter_24pt-Bold.ttf"),

  // Loaded with the app's own fonts, under the family name `SymbolView` asks
  // for, so a symbol has its font before the first screen draws rather than
  // an empty box while `SymbolView` loads it.
  ...(symbolFont ? { [symbolFont.name]: symbolFont.font } : {}),
};
