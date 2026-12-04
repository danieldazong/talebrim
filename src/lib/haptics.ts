// Haptics (design § 6.3; D19), through `expo-haptics` (approved, D01's
// question 6). No React, no hooks, no JSX (AGENTS.md § lib/).
import * as Haptics from "expo-haptics";

/**
 * One light tick: a like landing, the hold for 2× starting. Never on a
 * frequent action's every step, and never a failure: the web, and a phone
 * with no haptic engine, do nothing, quietly.
 */
export function lightTick(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}
