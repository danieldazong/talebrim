import { useEffect } from "react";
import { AccessibilityInfo } from "react-native";

/**
 * Says `message` to a screen reader each time it appears or changes. For a line
 * that shows up on its own, after something the reader did elsewhere on the
 * screen (a failed purchase, a message that wasn't sent): focus stays on the
 * button they pressed, so the line is never reached unless it is told.
 *
 * It is the one way that works on both phones: a polite live region is
 * Android's only, and iOS ignores it; `role="alert"` has no spoken effect in
 * React Native on either. So a line announced here carries no live region of
 * its own, or TalkBack would say it twice. `null` says nothing, and clearing
 * the line first lets the same words be said again.
 */
export function useAnnounce(message: string | null | undefined): void {
  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
