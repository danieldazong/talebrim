import { useClerk } from "@clerk/expo";
import { useCallback, useSyncExternalStore } from "react";

/**
 * Whether Clerk has loaded: true once, and from then on.
 *
 * `useAuth().isLoaded` is not that. It also reads false for a moment whenever
 * Clerk switches sessions: a sign-in or a sign-out first sets the session and
 * the user to `undefined`. A gate on it unmounted the whole app at that
 * moment, so a sign-out on Profile came back on Watch, and a guest signing in
 * over a screen would lose that screen (D17's walk-through, 2026-12-03).
 * Clerk's own `loaded` follows its status, which a session change leaves
 * alone. Read through `useSyncExternalStore`, so it is never a stale value.
 */
export function useClerkLoaded(): boolean {
  const clerk = useClerk();
  const subscribe = useCallback((onChange: () => void) => clerk.addListener(onChange), [clerk]);
  return useSyncExternalStore(subscribe, () => clerk.loaded);
}
