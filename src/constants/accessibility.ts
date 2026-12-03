import { Platform, type AccessibilityRole } from "react-native";

/**
 * The role of a tab, for the bottom bar and M3's genre strip: `tab` in TalkBack
 * ("Tab"), `button` in VoiceOver. React Native maps `tab` to no trait at all on
 * iOS, so VoiceOver would read only the label and lose the cue that it can be
 * pressed. React Navigation's own tab bar makes the same choice, and its source
 * says why: "role: 'tab' doesn't seem to work as expected on iOS". The selected
 * one is told apart by `accessibilityState.selected` on both.
 */
export const TAB_ROLE = Platform.select<AccessibilityRole>({ ios: "button", default: "tab" });

/**
 * How far text follows the system text size (D01's question 7, approved on
 * 2026-12-02; design § 4.3), as `maxFontSizeMultiplier`. Never
 * `allowFontScaling={false}`.
 *
 * Content text (sheets, lists, rows, explanations, captions) scales to 200%,
 * and its layout reflows.
 */
export const CONTENT_MAX_FONT_SCALE = 2;

/** Controls over the video and the tab labels stop at 1.5×: their space is fixed. */
export const OVER_VIDEO_MAX_FONT_SCALE = 1.5;
