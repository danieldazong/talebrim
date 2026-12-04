import AsyncStorage from "@react-native-async-storage/async-storage";

import { resetAnalytics } from "@/lib/analytics";
import { setFreeReaderPreview } from "@/lib/dev-preview";
import { QUERY_CACHE_PREFIX, queryClient } from "@/lib/query-client";
import { logOutBilling } from "@/lib/revenuecat";
import { clearPlaybackCache } from "@/lib/video/tokens";
import {
  ONBOARDING_STORAGE_KEY,
  useOnboardingStore,
} from "@/store/onboarding-store";
import {
  NOTIFICATIONS_STORAGE_KEY,
  useNotificationsStore,
} from "@/store/notifications-store";
import { SEARCH_STORAGE_KEY, useSearchStore } from "@/store/search-store";
import { UPDATES_STORAGE_KEY, useUpdatesStore } from "@/store/updates-store";

/**
 * Removes every user-scoped local artifact.
 *
 * This is the ONLY place that erases per-user local state. Sign-out and the
 * dev clear-storage button (prompt 07 step 9) both call this — do not add a
 * second implementation. D16 retired the player, the parity queue and the
 * downloads from it; D21 adds the progress writer's state (architecture
 * § 8.8). The player pool is released before the sign-out starts
 * (`useSignOut()`).
 *
 * Cleared (user-scoped):
 *  - the persisted TanStack Query cache, every user's bucket
 *    (`QUERY_CACHE_PREFIX.*` in AsyncStorage, plus the in-memory client)
 *  - the playback URL cache (`clearPlaybackCache()`, D18): this account's
 *    signed URLs, in memory only
 *  - the persisted `onboarding` Zustand slice — `hasCompletedOnboarding` and
 *    `selectedGenres` are per-account choices; the next person on this
 *    device must not inherit the previous account's genres
 *  - the persisted `search` Zustand slice — M8's recent searches are what
 *    one account typed, not something the next account should see
 *  - the analytics identity (`resetAnalytics()`): the next account starts
 *    with a new anonymous id. Events already queued keep the id they were
 *    captured under
 *  - RevenueCat's App User ID (`logOutBilling()`), so the next account on
 *    this device never inherits this one's subscription. Its entitlement
 *    query goes with the Query cache; TanStack never persisted it
 *  - the persisted `notifications` slice — whether this account turned
 *    new-chapter alerts on and answered the ask. `useSignOut` already
 *    released the phone's token on the server; the next account is asked
 *    once, and starts with alerts off
 *  - the persisted `updates` slice: when this account last looked at
 *    Updates. The account keeps its own copy in Clerk, so the next sign-in
 *    picks it up (2026-09-30)
 *  - the development-only free-reader view (`setFreeReaderPreview(false)`):
 *    session state of the owner's account, never the next account's
 *    (2026-10-02)
 *
 * Kept (device-scoped, not user data):
 *  - the analytics opt-out: signing out must never switch analytics back on
 *  - the `device` store's age check (architecture § 8.8): asked once per
 *    phone, never again at a sign-out
 *  - the `player-settings` store (D18): autoplay, the data saver, captions
 *    and picture-in-picture are this phone's
 */
export async function clearUserScopedState(): Promise<void> {
  // In-memory first, and unconditionally: a storage failure below must
  // never leave the previous account's rows or onboarding state live in
  // memory, even if the disk write can't be cleared.
  queryClient.clear();
  clearPlaybackCache();
  resetAnalytics();
  logOutBilling();
  useSearchStore.getState().clear();
  useNotificationsStore.getState().clear();
  useUpdatesStore.getState().clear();
  setFreeReaderPreview(false);
  useOnboardingStore.setState({
    hasCompletedOnboarding: false,
    selectedGenres: [],
  });

  try {
    const keys = await AsyncStorage.getAllKeys();

    const userScoped = keys.filter(
      (key) =>
        // Every persisted Query bucket, whichever user id it is namespaced by.
        key.startsWith(QUERY_CACHE_PREFIX) ||
        key === ONBOARDING_STORAGE_KEY ||
        key === SEARCH_STORAGE_KEY ||
        key === NOTIFICATIONS_STORAGE_KEY ||
        key === UPDATES_STORAGE_KEY,
    );

    if (userScoped.length > 0) {
      await AsyncStorage.multiRemove(userScoped);
    }
  } catch {
    // Best-effort: a storage failure must never block sign-out.
  }
}
