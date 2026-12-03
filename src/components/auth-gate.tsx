import * as SplashScreen from "expo-splash-screen";
import { type ReactNode, useEffect } from "react";

import { useClerkLoaded } from "@/hooks/use-clerk-loaded";
import { useStoresHydrated } from "@/hooks/use-stores-hydrated";

/**
 * Holds the splash until BOTH Clerk has loaded and every persisted Zustand
 * store has rehydrated from AsyncStorage.
 *
 * Clerk alone is not enough: AsyncStorage rehydrates after first render, so a
 * persisted store's initial value is always its pre-hydration default.
 * Hiding the splash on Clerk alone would let the `Stack.Protected` gate in
 * `app/_layout.tsx` read `ageCheckPassed: false` for one frame and flash the
 * age check at a returning viewer on every cold start.
 *
 * Clerk's first load only (`useClerkLoaded()`), never `useAuth().isLoaded`,
 * which reads false for a moment at every sign-in and sign-out: gated on it,
 * the whole app unmounted then and came back on Watch.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const clerkLoaded = useClerkLoaded();
  const storesHydrated = useStoresHydrated();

  const ready = clerkLoaded && storesHydrated;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  // Nothing renders until both Clerk and the stores have resolved — no
  // protected frame leaks out, and the routing gate never reads a stale
  // default.
  if (!ready) return null;

  return <>{children}</>;
}
