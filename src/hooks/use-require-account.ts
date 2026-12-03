import { useAuth } from "@clerk/expo";
import { router, usePathname } from "expo-router";
import { useCallback } from "react";

import { track } from "@/lib/analytics";
import { rememberSignInPrompt, type SignInReason } from "@/lib/auth-routing";

/**
 * The gate in front of every account action (architecture § 15.2): Like
 * (D19), My List, comments, unlocks, rewards, Profile's Sign in.
 * `requireAccount(reason)` is true when signed in, and the action goes on.
 * For a guest it sends `signin_prompt_shown`, keeps the reason and this
 * screen's path in memory (`lib/auth-routing.ts`), opens sign-in, and is
 * false. Once signed in, sign-in closes back to this screen.
 *
 * `reason` also goes to the sign-in route as a parameter, for D25's reason
 * line. D25 turns the route into the designed sheet; callers don't change.
 */
export function useRequireAccount(): (reason: SignInReason) => boolean {
  const { isSignedIn } = useAuth();
  const pathname = usePathname();

  return useCallback(
    (reason: SignInReason) => {
      if (isSignedIn) return true;
      track("signin_prompt_shown", { reason });
      rememberSignInPrompt(reason, pathname);
      router.push({ pathname: "/sign-in", params: { reason } });
      return false;
    },
    [isSignedIn, pathname],
  );
}
