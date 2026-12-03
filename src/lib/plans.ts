// The ways into M10, the plans screen. Moved from `lib/paywall.ts` when D16
// retired the paywall; D27 turns M10 into Talebrim Unlimited. No React, no
// hooks, no JSX (AGENTS.md § Where code goes).
import { router } from "expo-router";

/** Where M10 was opened from: analytics' `from` on `subscription_viewed`. */
export const SUBSCRIPTION_FROM = ["profile_upsell", "profile_manage"] as const;
export type SubscriptionFrom = (typeof SUBSCRIPTION_FROM)[number];

export function isSubscriptionFrom(value: unknown): value is SubscriptionFrom {
  return SUBSCRIPTION_FROM.some((from) => from === value);
}

/** Opens M10. Pushed, so back returns where it was opened. */
export function openPlans(from: SubscriptionFrom): void {
  router.push({ pathname: "/subscription", params: { source: from } });
}
