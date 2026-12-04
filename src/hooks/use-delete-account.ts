import { useClerk } from "@clerk/expo";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { onlineManager } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { useEntitlement } from "@/hooks/use-entitlement";
import { useIsOnline } from "@/hooks/use-is-online";
import { flushAnalyticsWithin, resetAnalytics, track } from "@/lib/analytics";
import { storeOfEntitlement } from "@/lib/billing";
import { confirmDestructive } from "@/lib/confirm";
import { DELETE_PROBLEMS, deleteAccountMessage, deleteOutcome, type DeleteOutcome } from "@/lib/profile";
import { clearUserScopedState } from "@/lib/session";
import { supabase } from "@/lib/supabase";
import { releasePool } from "@/lib/video/pool";

/** How long deletion waits for queued analytics to reach PostHog first. */
const DELETE_FLUSH_MS = 2_000;

type DeleteProblem = keyof typeof DELETE_PROBLEMS;

function log(...args: unknown[]) {
  if (__DEV__) console.log("[delete-account]", ...args);
}

/**
 * The `delete-account` Edge Function (the dashboard repo). The client sends
 * the reader's Clerk token as the bearer, as its `accessToken` does for every
 * request; the function deletes the reader's rows, then the Clerk user.
 */
async function requestDeletion(): Promise<DeleteOutcome> {
  try {
    const { error } = await supabase.functions.invoke("delete-account", { method: "POST" });
    if (!error) return "deleted";
    const status = error instanceof FunctionsHttpError ? (error.context as Response).status : null;
    log("refused or failed", status);
    return deleteOutcome(status);
  } catch (error) {
    log("failed", error);
    return "failed";
  }
}

/**
 * M11's Delete account — prompt 25 step 9. The app's one deletion path.
 *
 * Asks first. Before the call, queued analytics go, so none of them reaches
 * PostHog after the server has deleted the reader's person there. (The
 * player pool and the progress writer join this order with D18 and D21,
 * architecture § 8.8.) Deleted: analytics starts
 * over under a new anonymous id before `account_deleted` is sent, then the
 * app signs out and clears the phone as sign-out does, and the auth gate
 * shows M1. Refused or failed: the reader stays signed in, a line says why,
 * and a retry is safe.
 */
export function useDeleteAccount() {
  const { signOut } = useClerk();
  const online = useIsOnline();
  const entitlement = useEntitlement();
  const [deleting, setDeleting] = useState(false);
  const [problem, setProblem] = useState<DeleteProblem | null>(null);
  // A second tap lands before the re-render that disables the link.
  const busy = useRef(false);

  async function deleteNow() {
    if (busy.current) return;
    if (!onlineManager.isOnline()) {
      setProblem("offline");
      return;
    }
    busy.current = true;
    setDeleting(true);
    setProblem(null);

    await flushAnalyticsWithin(DELETE_FLUSH_MS);

    const outcome = await requestDeletion();
    if (outcome !== "deleted") {
      busy.current = false;
      setDeleting(false);
      setProblem(outcome);
      return;
    }

    // The account's PostHog person is gone: an event under its id would make
    // it again. A new anonymous id counts the deletion without a person.
    resetAnalytics();
    track("account_deleted", {});
    // The sign-out order's first step (architecture § 8.8), as `useSignOut()`.
    releasePool();
    try {
      await signOut();
    } catch (error) {
      // The session died with the user, so Clerk may refuse to end it. Its
      // next request then finds no session, and the app lands on M1 anyway.
      log("sign-out after deletion failed", error);
    } finally {
      await clearUserScopedState();
    }
  }

  function confirmDelete() {
    if (busy.current) return;
    if (!onlineManager.isOnline()) {
      setProblem("offline");
      return;
    }
    setProblem(null);
    const renews = entitlement.data?.active === true && entitlement.data.willRenew;
    // The plan is cancelled where it is billed, not where the phone buys: a Google
    // Play plan opened on an iPhone is still cancelled in Google Play. A plan with
    // no store page (the Test Store, a promotional grant) keeps the Play words.
    const billedBy = storeOfEntitlement(entitlement.data?.store ?? null) ?? "play";
    confirmDestructive({
      title: "Delete your account?",
      message: deleteAccountMessage(renews, billedBy),
      action: "Delete account",
      onConfirm: () => void deleteNow(),
    });
  }

  // "Connect to the internet" holds only while it is true.
  const shown = problem === "offline" && online ? null : problem;
  return { deleting, message: shown === null ? null : DELETE_PROBLEMS[shown], confirmDelete };
}
