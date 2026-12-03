import { useEffect, useState } from "react";
import { AccessibilityInfo, Platform } from "react-native";

/**
 * True while the system asks for more contrast, following it live: Increase
 * Contrast on iOS (`isDarkerSystemColorsEnabled`), High contrast text on
 * Android. With it on (design § 3.3), `muted` text becomes `body` at 80% and
 * hairlines double their opacity; the scrims over video follow in D19.
 * Always false on the web, which has neither setting.
 */
export function useIncreaseContrast(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "ios" && Platform.OS !== "android") return;
    let active = true;
    const read =
      Platform.OS === "ios" ? AccessibilityInfo.isDarkerSystemColorsEnabled() : AccessibilityInfo.isHighTextContrastEnabled();
    read
      .then((value) => {
        if (active) setEnabled(value);
      })
      .catch(() => {
        // Unknown counts as off; the listener below still corrects it.
      });
    const subscription = AccessibilityInfo.addEventListener(
      Platform.OS === "ios" ? "darkerSystemColorsChanged" : "highTextContrastChanged",
      setEnabled,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return enabled;
}
