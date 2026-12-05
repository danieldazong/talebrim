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
 * The address of the screen a prompt is asked from: its path, then its search
 * params as a query (encoded as expo-router encodes its own). A route's params
 * hold its path params too (`id` of `/series/[id]`), which the path already
 * carries, so a param named by a `[segment]` or `[...segment]` stays out.
 */
export function openerHref(
  pathname: string,
  params: Record<string, string | string[]>,
  segments: readonly string[],
): string {
  const query = Object.entries(params)
    .filter(([key]) => !segments.includes(`[${key}]`) && !segments.includes(`[...${key}]`))
    .flatMap(([key, value]) =>
      (Array.isArray(value) ? value : [value]).map((item) => `${encodeURIComponent(key)}=${encodeURIComponent(item)}`),
    )
    .join("&");
  return query === "" ? pathname : `${pathname}?${query}`;
}

/**
 * The prompt waiting for its sign-in, in memory only: its reason, and the
 * address of the screen it was asked from. Read from here, so nothing has to
 * be threaded through `/verify`.
 */
let pending: { reason: SignInReason; openerHref: string } | null = null;

/**
 * `requireAccount()` asked a guest to sign in, from the screen at `openerHref`:
 * its path with its search params (`/series/<id>?episode=5&from=feed`), never
 * the path alone. Closing runs React Navigation's `popTo`, which replaces the
 * screen's params with the href's rather than merging them: given the bare
 * path, the series player lost its `episode` and fell back to the first one
 * (found on the iPhone, D20).
 */
export function rememberSignInPrompt(reason: SignInReason, openerHref: string): void {
  pending = { reason, openerHref };
}

/**
 * Closes the sign-in screens: back to the screen that asked when one did;
 * otherwise everything above the app's first screen, or Watch when sign-in
 * was the app's first screen (opened by a link). `dismissAll()` rather than
 * one `dismiss()` at a time: Verify sits above Sign in, and the router runs a
 * dismissal only after the next render, so a loop on `canDismiss()` would
 * never end.
 */
export function closeSignIn(openerHref: string | null): void {
  // An address the router gave for a screen of this app, search params included.
  if (openerHref !== null) router.dismissTo(openerHref as Href);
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
  closeSignIn(prompt?.openerHref ?? null);
}
