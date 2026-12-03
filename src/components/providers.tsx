import { useAuth } from "@clerk/expo";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { type ReactNode, useEffect, useMemo } from "react";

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

/**
 * Bridges Clerk into the four things that need it:
 *  - the Supabase singleton's `accessToken` callback
 *  - the analytics identity, the Clerk user id and nothing else about them
 *  - RevenueCat's App User ID, the same Clerk user id, so a subscription,
 *    every `unlocks` row and every reader table key off one id
 *  - the persisted Query cache key, namespaced by user id
 *
 * Must render INSIDE ClerkProvider (it calls useAuth).
 */
export function AuthedQueryProvider({ children }: { children: ReactNode }) {
  const { getToken, userId, isLoaded } = useAuth();

  // Set during render, not in an effect: child effects run before parent
  // effects, so a screen's first query could otherwise go out without a
  // token — and RLS answers that with an empty list, not an error, which
  // then gets cached as "no books".
  setClerkTokenGetter(getToken);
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
      persister: createPersister(userId),
      maxAge: PERSIST_MAX_AGE_MS,
      buster: userId ?? "anonymous",
      dehydrateOptions: {
        // Never RevenueCat's answers: `shouldPersistQuery()`.
        shouldDehydrateQuery: shouldPersistQuery,
        // Never a paused mutation. Restored, it has no `mutationFn` to run, so
        // a My List change made offline ends with the app (prompt 21 step 8).
        shouldDehydrateMutation: () => false,
      },
    }),
    [userId],
  );

  // Waiting for Clerk avoids restoring the anonymous bucket and then
  // immediately swapping it for the user's.
  if (!isLoaded) return null;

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
