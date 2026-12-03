// Sign-in for a guest (D17; architecture § 4.1, § 15.2): why it was asked
// for, the screen that asked, and the way back once it is done. No React, no
// hooks (AGENTS.md § Where code goes); `hooks/use-require-account.ts` asks.
import { router, type Href } from "expo-router";

import { track } from "@/lib/analytics";

/** Why a guest was asked to sign in (architecture § 13.2): the `reason` of both sign-in events. */
export const SIGN_IN_REASONS = ["follow", "like", "comment", "unlock", "reward", "profile"] as const;
export type SignInReason = (typeof SIGN_IN_REASONS)[number];

export function isSignInReason(value: unknown): value is SignInReason {
  return SIGN_IN_REASONS.some((reason) => reason === value);
}

/**
 * The prompt waiting for its sign-in, in memory only: its reason, and the
 * path of the screen it was asked from. Read from here, so nothing has to be
 * threaded through `/verify`.
 */
let pending: { reason: SignInReason; openerPath: string } | null = null;

/** `requireAccount()` asked a guest to sign in, from the screen at `openerPath`. */
export function rememberSignInPrompt(reason: SignInReason, openerPath: string): void {
  pending = { reason, openerPath };
}

/**
 * Closes the sign-in screens: back to the screen that asked when one did;
 * otherwise everything above the app's first screen, or Watch when sign-in
 * was the app's first screen (opened by a link). `dismissAll()` rather than
 * one `dismiss()` at a time: Verify sits above Sign in, and the router runs a
 * dismissal only after the next render, so a loop on `canDismiss()` would
 * never end.
 */
export function closeSignIn(openerPath: string | null): void {
  // A path `usePathname()` gave: a route this app has.
  if (openerPath !== null) router.dismissTo(openerPath as Href);
  else if (router.canDismiss()) router.dismissAll();
  else router.replace("/");
}

/**
 * The session the last call finished for. On Android, a Google or Apple
 * sign-in ends twice: the sign-in screen's own call and `sso-callback`, which
 * the browser's redirect opens. Both name the same new session, and only the
 * first moves anything.
 */
let finishedSessionId: string | null = null;

/**
 * After a sign-in by email code, Google or Apple: sends `signin_completed`
 * with the prompt's reason when a prompt asked, forgets the prompt, and closes
 * the sign-in screens back to the screen that opened them. `sessionId` is the
 * new session's, or null when Clerk said one was already active.
 */
export function routeAfterAuth(sessionId: string | null): void {
  if (sessionId !== null) {
    if (sessionId === finishedSessionId) return;
    finishedSessionId = sessionId;
  }
  const prompt = pending;
  pending = null;
  if (prompt !== null) track("signin_completed", { reason: prompt.reason });
  closeSignIn(prompt?.openerPath ?? null);
}
