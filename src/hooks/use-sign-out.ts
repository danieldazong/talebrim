import { useClerk } from "@clerk/expo";
import { useCallback } from "react";

import { releaseAlertsWithin } from "@/lib/push";
import { clearUserScopedState } from "@/lib/session";
import { releasePool } from "@/lib/video/pool";

/** How long sign-out waits for the phone's alerts to be released on the server. */
const SIGN_OUT_FLUSH_MS = 2_000;

/**
 * The app's only sign-out path.
 *
 * Clearing local state is not optional: a sign-out that leaves the persisted
 * TanStack cache behind shows the previous account's rows to the next user on
 * this device. The progress writer's flush joins this order with D21
 * (architecture § 8.8).
 */
export function useSignOut() {
  const { signOut } = useClerk();

  return useCallback(async () => {
    // First, the player pool (§ 8.8): nothing plays on through the steps
    // below, and no player keeps this account's signed URLs.
    releasePool();
    // Stop this phone's new-chapter alerts while this account's token still
    // works, bounded so sign-out never hangs on the network. Alerts not
    // released offline are released or claimed by the next sign-in here.
    await releaseAlertsWithin(SIGN_OUT_FLUSH_MS);
    try {
      await signOut();
    } finally {
      // Runs even if signOut throws — local rows must not survive the attempt.
      await clearUserScopedState();
    }
  }, [signOut]);
}
