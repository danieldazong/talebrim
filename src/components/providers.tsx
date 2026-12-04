import { useAuth } from "@clerk/expo";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { type ReactNode, useEffect, useMemo } from "react";

import { useClerkLoaded } from "@/hooks/use-clerk-loaded";
import { identifyReader } from "@/lib/analytics";
import { entitlementOptions, watchEntitlementStarts } from "@/lib/queries/billing";
import {
  PERSIST_MAX_AGE_MS,
  createPersister,
  queryClient,
  shouldPersistQuery,
} from "@/lib/query-client";
import { identifyBillingReader, onEntitlementChange } from "@/lib/revenuecat";
import { syncServerPlan } from "@/lib/server-plan";
import { setClerkTokenGetter } from "@/lib/supabase";
import { setPlaybackViewer } from "@/lib/video/tokens";

/**
 * Bridges Clerk into the five things that need it:
 *  - the Supabase singleton's `accessToken` callback
 *  - the analytics identity, the Clerk user id and nothing else about them
 *  - RevenueCat's App User ID, the same Clerk user id, so a subscription,
 *    every `unlocks` row and every reader table key off one id
 *  - the persisted Query cache key, namespaced by user id
 *  - the playback URL cache (`lib/video/tokens.ts`), cleared whenever the
 *    account changes (D18)
 *
 * Must render INSIDE ClerkProvider (it calls useAuth).
 */
export function AuthedQueryProvider({ children }: { children: ReactNode }) {
  const { getToken, userId } = useAuth();
  const clerkLoaded = useClerkLoaded();
  // Undefined for a moment while Clerk switches sessions: the same bucket as
  // a guest's, so a sign-in or sign-out restores no extra one in between.
  const cacheUserId = userId ?? null;

  // Set during render, not in an effect: child effects run before parent
  // effects, so a screen's first query could otherwise go out without a
  // token — and RLS answers that with an empty list, not an error, which
  // then gets cached as "no books".
  setClerkTokenGetter(getToken);
  // The playback URLs answer for one viewer: a guest's never serve the
  // account that signs in, nor one account's another (architecture § 8.8).
  // Since D17 the app stays mounted through a sign-in, so this follows the
  // account rather than a remount, and it runs during render for the reason
  // above: a screen's effect asking for the next episode runs before this
  // provider's would. The episode on screen plays on; the next is asked for
  // again.
  setPlaybackViewer(cacheUserId);
  useEffect(
    () => () => {
      setClerkTokenGetter(null);
    },
    [],
  );
  // Sign-out's reset is `clearUserScopedState()`'s, with the other per-account
  // state. Each change to the reader's customer info lands in the entitlement
  // query, so a purchase opens every locked chapter at once: no polling.
  useEffect(() => {
    if (!userId) return;
    identifyReader(userId);
    identifyBillingReader(userId);
    const stopListening = onEntitlementChange(userId, (entitlement) =>
      queryClient.setQueryData(entitlementOptions(userId).queryKey, entitlement),
    );
    // TODO(unlimited): D27 makes a plan that ends stop a locked episode that
    // is playing (architecture § 4.5), through `watchEntitlementLapses()`.
    // The audio player it stopped is retired (D16).
    // The server keeps its own copy of the plan, for the locked narration and
    // text it serves (prompt 22a). Once a session, and whenever the plan
    // turns active, it is asked to check its copy with RevenueCat: that
    // catches a renewal whose webhook it missed. Never waited on.
    const stopStarts = watchEntitlementStarts(queryClient, userId, () => {
      void syncServerPlan();
    });
    return () => {
      stopListening();
      stopStarts();
    };
  }, [userId]);

  // Re-created per user so one account never restores another's rows.
  const persistOptions = useMemo(
    () => ({
      persister: createPersister(cacheUserId),
      maxAge: PERSIST_MAX_AGE_MS,
      buster: cacheUserId ?? "anonymous",
      dehydrateOptions: {
        // Never RevenueCat's answers: `shouldPersistQuery()`.
        shouldDehydrateQuery: shouldPersistQuery,
        // Never a paused mutation. Restored, it has no `mutationFn` to run, so
        // a My List change made offline ends with the app (prompt 21 step 8).
        shouldDehydrateMutation: () => false,
      },
    }),
    [cacheUserId],
  );

  // Waiting for Clerk's first load avoids restoring the anonymous bucket and
  // then immediately swapping it for the user's. Its first load only: a gate
  // on `useAuth().isLoaded` unmounted the whole app at every sign-in and
  // sign-out (`useClerkLoaded()`).
  if (!clerkLoaded) return null;

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={persistOptions}
      onSuccess={() => {
        void queryClient.resumePausedMutations();
      }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
