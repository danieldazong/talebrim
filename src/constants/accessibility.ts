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
