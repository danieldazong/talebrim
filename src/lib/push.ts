// New-chapter alerts — prompt 23a. The app's one push client.
// No React, no hooks, no JSX (AGENTS.md § lib/).
//
// Android and iOS (iOS since 2026-10-06: Decisions — 2026-10-06, "iOS alerts
// as built"). Push runs in an Android build made from this project, and on
// the iPhone in a build made from it or in Expo Go (the same day: Decisions —
// 2026-10-06, "Alerts in Expo Go on the iPhone"). Not in the web build's
// server render (no `window`: the trap prompt 21a's analytics fell into), not
// on the web, and not in Expo Go on Android, which dropped remote push in SDK
// 53 and throws when asked for a token. Everywhere else every call below is a
// no-op.
//
// In Expo Go on the iPhone the token belongs to Expo Go, not to Talebrim: an
// alert arrives as Expo Go's, over Expo's own Apple key. That is how an iPhone
// without the Apple Developer Program tests alerts. A reader's phone never
// runs Expo Go, so it changes nothing for them.
//
// Android's alerts go through Firebase, iOS's through Apple's push service
// (APNs), whose key EAS makes for the app at its first iOS build. Both give
// the same kind of Expo push token, and the server holds both through the one
// `set_push_token()`.
//
// `expo-notifications` (57.0.21) is `require`d on first use, never imported
// at the top: importing it logs a warning in Expo Go, and it starts its own
// token bookkeeping at import.
//
// This module makes the app's one permission request, from the alerts
// sheet's "Notify me" and nowhere else; playback never asks. On Android the
// "New chapters" channel is created there, and when a reader with alerts on
// signs in, never at launch: on Android 13+ the system ties its prompt to the
// first channel. iOS has no channels, and shows its prompt once: a refusal
// there can only be undone in Settings.
//
// The server knows a phone's token only through `set_push_token()`
// (dashboard migration 20260928120000), which keeps one account per phone.
// Calls to it run one at a time, so a sign-out's release never lands after
// the next account's registration.
//
// MISSING ASSET: notification-icon — until `assets/Image/notification-icon.png`
// (a white logo on a transparent background, 96 × 96) is supplied, `app.json`'s
// `expo-notifications` entry has no `icon`, and Android draws the alert with a
// plain square. JSON takes no comment, so the marker lives here.
import { isRunningInExpoGo } from "expo";
import Constants from "expo-constants";
import type * as Notifications from "expo-notifications";
import { LogBox, Platform } from "react-native";

import { alertBookId, permissionFrom, type AlertsPermission, type AlertsSystem } from "@/lib/alerts";
import { supabase } from "@/lib/supabase";

/**
 * Screens in front that want no alert banner (M5 and M6, through
 * `useQuietAlertBanners()`). A count, not a flag: in a handoff one replaces
 * the other, and the new one can come into focus before the old one leaves.
 */
let quietScreens = 0;

/** No banner while the caller is in front. Returns the release. */
export function quietAlertBanners(): () => void {
  quietScreens += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    quietScreens -= 1;
  };
}

/** The channel the server sends on (`notify-new-chapters`). */
export const ALERTS_CHANNEL_ID = "chapter-alerts";

/**
 * The first channel, at default importance, which Android shows in the shade
 * with no banner: the owner's first alerts arrived and went unseen
 * (2026-09-30). An app can never raise a channel's importance once created,
 * so it is deleted and `ALERTS_CHANNEL_ID` replaces it.
 */
const OLD_ALERTS_CHANNEL_ID = "new-chapters";

const AVAILABLE =
  typeof window !== "undefined" &&
  (Platform.OS === "ios" || (Platform.OS === "android" && !isRunningInExpoGo()));

export function pushAvailable(): boolean {
  return AVAILABLE;
}

/**
 * The system this phone runs, for the words around its notification settings
 * (`lib/alerts.ts`). Meaningful where push runs; the web gets Android's, and
 * never shows them.
 */
export function alertsSystem(): AlertsSystem {
  return Platform.OS === "ios" ? "ios" : "android";
}

/**
 * What iOS is asked for: an alert and its sound, never a badge (no alert sets
 * one). iOS shows its prompt once, whatever is asked, so the options are
 * settled here. Android reads none of it: `expo-notifications` passes only the
 * running platform's own key to the system.
 */
const PERMISSION_REQUEST: Notifications.NotificationPermissionsRequest = {
  ios: { allowAlert: true, allowBadge: false, allowSound: true },
};

type Sdk = typeof Notifications;

let sdk: Sdk | null = null;
/** This phone's Expo push token, once fetched this session. */
let phoneToken: string | null = null;
/**
 * The device token behind it (Firebase's on Android, APNs's on iOS): the last
 * one this module fetched or the SDK reported. A report of the same token is
 * no change (`onPushTokenChange()`).
 */
let deviceToken: string | null = null;
/** Calls to `set_push_token()`, one at a time. */
let serverQueue: Promise<unknown> = Promise.resolve();
/** Alert taps already handled, by notification id: each opens once. */
const handledTaps = new Set<string>();

function log(...args: unknown[]) {
  if (__DEV__) console.log("[push]", ...args);
}

/**
 * The SDK, loaded where push runs. Its foreground handler is set as it loads,
 * before any alert can arrive: the banner, without a sound (prompt 23a step 8).
 */
function load(): Sdk {
  if (sdk !== null) return sdk;
  // In Expo Go the SDK warns, in development, that it isn't fully supported
  // there (on import, and again at the first token). Push is meant to run
  // there on the iPhone, so the two are kept out of LogBox, before either fires.
  if (isRunningInExpoGo()) {
    LogBox.ignoreLogs([
      "functionality is not fully supported in Expo Go",
      "Android Push notifications (remote notifications)",
    ]);
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- loaded only where push can run (see above)
  const loaded = require("expo-notifications") as Sdk;
  loaded.setNotificationHandler({
    handleNotification: async () => ({
      // With the app open: a banner, except over a story being read or heard.
      shouldShowBanner: quietScreens === 0,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  sdk = loaded;
  return loaded;
}

/**
 * "New chapters": high importance, so an alert pops up on screen with the
 * phone's notification sound, as a message app's does; its content is hidden
 * on a secure lock screen (every live book is `mature_17`). Creating it again
 * only updates its name and description; the reader's own settings for it
 * stand. The first, default-importance channel is deleted on the way.
 * Channels are Android's: iOS has none, and shows every alert as the app's.
 */
async function ensureChannel(client: Sdk): Promise<void> {
  if (Platform.OS !== "android") return;
  await client.setNotificationChannelAsync(ALERTS_CHANNEL_ID, {
    name: "New chapters",
    description: "New chapters of the stories on your My List.",
    importance: client.AndroidImportance.HIGH,
    lockscreenVisibility: client.AndroidNotificationVisibility.PRIVATE,
  });
  await client.deleteNotificationChannelAsync(OLD_ALERTS_CHANNEL_ID).catch(() => undefined);
}

/** A device token as text; null for the web's push subscription, which never runs here. */
function deviceTokenText(token: Notifications.DevicePushToken): string | null {
  return typeof token.data === "string" ? token.data : null;
}

/**
 * The phone's Expo push token. Asks Expo's server the first time in a session,
 * so it needs the network then. It needs no permission on either system: the
 * permission only lets an alert show. (iOS also builds it for the right Apple
 * environment, development or production, from the build's own profile.)
 *
 * The device token is fetched here and handed on, so the Expo token is made
 * from exactly that token, and the report the fetch sets off is known as no
 * change before it arrives.
 */
async function getPhoneToken(client: Sdk): Promise<string> {
  if (phoneToken !== null) return phoneToken;
  const projectId =
    Constants.easConfig?.projectId ??
    (Constants.expoConfig?.extra?.eas?.projectId as string | undefined);
  const device = await client.getDevicePushTokenAsync();
  deviceToken = deviceTokenText(device);
  const { data } = await client.getExpoPushTokenAsync({
    ...(projectId ? { projectId } : {}),
    devicePushToken: device,
  });
  phoneToken = data;
  return data;
}

/** Gives this phone's token to the signed-in reader (true), or releases it (false). */
function setServerToken(enabled: boolean): Promise<void> {
  const run = serverQueue.then(async () => {
    const token = await getPhoneToken(load());
    // The platform is the server's label for the token (dashboard migration
    // 20261006190000). A build before it sent none, and the server then read
    // 'android'; an iPhone's alerts would have carried that wrong label.
    const { error } = await supabase.rpc("set_push_token", {
      p_token: token,
      p_enabled: enabled,
      p_platform: alertsSystem(),
    });
    if (error) throw error;
  });
  serverQueue = run.catch(() => undefined);
  return run;
}

/** The system's notification permission for this app, without asking. */
export async function getAlertsPermission(): Promise<AlertsPermission> {
  if (!AVAILABLE) return "can_ask";
  return permissionFrom(await load().getPermissionsAsync());
}

/**
 * "Notify me": Android's channel, then the system's prompt if it can still be
 * shown, then, once granted, the token to the server. Returns the permission
 * it ended with; alerts are on only when that is "granted". The registration
 * isn't waited for: offline, the next start registers (`syncAlerts()`).
 */
export async function requestAlerts(): Promise<AlertsPermission> {
  if (!AVAILABLE) return "can_ask";
  const client = load();
  await ensureChannel(client);
  let permission = permissionFrom(await client.getPermissionsAsync());
  if (permission === "can_ask") permission = permissionFrom(await client.requestPermissionsAsync(PERMISSION_REQUEST));
  if (permission === "granted") {
    setServerToken(true).catch((error: unknown) => log("register failed", error));
  }
  return permission;
}

/** "Turn off": this phone stops alerting the reader. Throws when the server can't be reached. */
export function turnOffAlerts(): Promise<void> {
  if (!AVAILABLE) return Promise.resolve();
  return setServerToken(false);
}

/**
 * Each sign-in, each start signed in, and each change of the phone's token:
 * tells the server whether this phone alerts this account. `on` registers it,
 * with Android's channel created again in case its data was cleared.
 * Otherwise it is released, so a token another account left on this phone (a
 * sign-out that never reached the server) stops alerting it. Throws when the
 * server can't be reached; the next start tries again.
 */
export async function syncAlerts(on: boolean): Promise<void> {
  if (!AVAILABLE) return;
  if (on) await ensureChannel(load());
  await setServerToken(on);
}

/**
 * Sign-out, before Clerk's: this phone stops alerting the account leaving,
 * while its token still works. Bounded like the parity flush, so sign-out
 * never hangs on the network; offline, the next sign-in on this phone
 * releases or claims the token.
 */
export function releaseAlertsWithin(ms: number): Promise<void> {
  if (!AVAILABLE) return Promise.resolve();
  const release = setServerToken(false).catch((error: unknown) => log("release failed", error));
  return Promise.race([release, new Promise<void>((resolve) => setTimeout(resolve, ms))]);
}

/**
 * Every change of the phone's push token (Firebase can rotate it). Returns the
 * unsubscribe.
 *
 * `expo-notifications` 57.0.21 reports the device token each time it is
 * fetched, not only when it changes, and `getPhoneToken()` fetches it. So a
 * report of the token already known is ignored. Reacting to every report ran
 * the sync again and again: offline, each attempt failed and set off the
 * next, 33,794 times in 12 minutes on the owner's phone (2026-10-01).
 */
export function onPushTokenChange(listener: () => void): () => void {
  if (!AVAILABLE) return () => {};
  const subscription = load().addPushTokenListener((token) => {
    const reported = deviceTokenText(token);
    if (reported !== null && reported === deviceToken) return;
    deviceToken = reported;
    phoneToken = null;
    listener();
  });
  return () => subscription.remove();
}

/**
 * Each tap on an alert, once, with the book it names: the tap that launched
 * the app (a cold start) straight away, then every later one. The listener
 * decides whether to open it. Returns the unsubscribe.
 */
export function onAlertOpened(listener: (bookId: string) => void): () => void {
  if (!AVAILABLE) return () => {};
  const client = load();
  const forward = (response: Notifications.NotificationResponse) => {
    const id = response.notification.request.identifier;
    if (handledTaps.has(id)) return;
    handledTaps.add(id);
    if (response.actionIdentifier !== client.DEFAULT_ACTION_IDENTIFIER) return;
    const bookId = alertBookId(response.notification.request.content.data);
    if (bookId !== null) listener(bookId);
  };

  const subscription = client.addNotificationResponseReceivedListener(forward);
  const launch = client.getLastNotificationResponse();
  if (launch) {
    client.clearLastNotificationResponse();
    forward(launch);
  }
  return () => subscription.remove();
}
