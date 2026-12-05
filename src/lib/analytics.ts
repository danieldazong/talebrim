// Product analytics — prompt 21a. PostHog, explicit events only.
// No React, no hooks, no JSX (AGENTS.md § lib/).
//
// One plain client, never `PostHogProvider`: the provider is where
// autocapture and navigation tracking live, and this app sends only the
// events named below. Every property is an id, a number or a fixed word:
// never a title, chapter text, a search term, an email or a name.
//
// Without `EXPO_PUBLIC_POSTHOG_KEY` the client is created disabled and every
// call is a no-op, so tests and a fresh clone run without it. Offline, events
// wait in PostHog's own persisted queue (at most 1000, the oldest dropped
// first) and go with the next flush once the network is back.
import PostHog, { PostHogPersistedProperty, type PostHogOptions } from "posthog-react-native";

import type { Genre } from "@/data/genres";
import type { AlertsFrom } from "@/lib/alerts";
import type { SignInReason } from "@/lib/auth-routing";
import type { PurchaseFailure } from "@/lib/billing";
import type { FeedReasonWord } from "@/lib/feed/rank";
import { isUuid } from "@/lib/ids";
import type { SubscriptionFrom } from "@/lib/plans";
import type { SupportTopic } from "@/lib/support";
import type { EpisodeAccessWord } from "@/lib/video/rules";
import type { PlaybackStatus } from "@/lib/video/tokens";

/**
 * Where an episode played from: the feed (D19), the series player or its end
 * card (D20). A visit to the player sends its own `from` with the first
 * `episode_started`, and `series` with each later one. D21, D22 and D24 add
 * theirs.
 */
export type EpisodeFrom = "feed" | "series" | "end_card";

/** What opened the Episodes sheet: the rail's Episodes, or the title (Watch's story block, the player's capsule). */
export type EpisodesSheetFrom = "rail" | "title";

/**
 * An episode's events share these (architecture § 13.2): ids, its number,
 * where from, and `access`, the status `playback` answered for it.
 */
type EpisodeEvent = {
  series_id: string;
  episode_id: string;
  number: number;
  from: EpisodeFrom;
  access: PlaybackStatus;
};

/**
 * Every event this app sends, and its properties. D16 removed the reader's,
 * the player's, the paywall's and the downloads' events with their senders;
 * D30 completes the micro-drama map (architecture § 13.2).
 */
type AnalyticsEvents = {
  // The age check (D17). No properties: no age, no date of birth, ever.
  age_check_passed: Record<string, never>;
  age_check_failed: Record<string, never>;
  // Guests and accounts (D17; architecture § 13.2): why a sign-in was asked for.
  /** `requireAccount()` opened sign-in for a guest. */
  signin_prompt_shown: { reason: SignInReason };
  /** The sign-in a prompt asked for finished. */
  signin_completed: { reason: SignInReason };
  // The Watch feed (D19; architecture § 13.2). Ids, numbers and fixed words:
  // never a title, a logline or a tag's label.
  /** A card came on screen, once per card per visit to Watch; `reason` is why it is where it is. */
  feed_card_viewed: { series_id: string; position: number; reason: FeedReasonWord };
  /** The episode's picture started. */
  episode_started: EpisodeEvent;
  /** 90% of its length, or its end (`isFinished()`); `seconds_watched` is the position then. */
  episode_finished: EpisodeEvent & { seconds_watched: number };
  /** The viewer moved on before 90%, at this whole percent of its length. */
  episode_left_early: EpisodeEvent & { percent: number };
  /** Once the server confirms, never at the optimistic change. */
  episode_liked: { series_id: string; episode_id: string; from: "button" | "double_tap" };
  episode_unliked: { series_id: string; episode_id: string; from: "button" };
  /** The share sheet opened; nothing about where it went. */
  share_tapped: { series_id: string };
  // The series player, the chapter card and the Episodes sheet (D20;
  // architecture § 13.2). § 13.2 has no event for speed, captions or the menu.
  /** The chapter card's countdown reached 0 or its ring was tapped (`played`), or "Stay here" or a swipe away stopped it (`cancelled`). */
  autoplay_next: { result: "played" | "cancelled" };
  /** The Episodes sheet opened, once per open. */
  episodes_sheet_opened: { series_id: string; from: EpisodesSheetFrom };
  /** A tile was tapped; `access` is the tile's word. */
  episode_picked: { series_id: string; from: EpisodesSheetFrom; number: number; access: EpisodeAccessWord };
  /** Once the server confirms, never at the optimistic change. */
  my_list_added: { book_id: string };
  my_list_removed: { book_id: string };
  /** Never the search text. */
  search_performed: { result_count: number };
  // Billing (prompt 22). Ids and fixed words only: never a price or a
  // currency. RevenueCat reports revenue; PostHog never sees a price.
  /** M10 opened, once per open, once the entitlement is known. */
  subscription_viewed: { from: SubscriptionFrom; subscribed: boolean };
  /** The reader picked a plan card on M10, not the preselection. */
  plan_selected: { package_id: string };
  purchase_started: { package_id: string };
  purchase_completed: { package_id: string };
  purchase_cancelled: { package_id: string };
  purchase_failed: { package_id: string; kind: PurchaseFailure };
  restore_tapped: { from: "subscription" | "profile" };
  restore_completed: { entitled: boolean };
  // New-chapter alerts (prompt 23a). Never a push token.
  /** The alerts sheet asked, once per open. */
  notify_prompt_shown: { from: AlertsFrom };
  notify_prompt_accepted: { from: AlertsFrom };
  /** "Not now", a refusal at the system's prompt, or closing the sheet while it asked. */
  notify_prompt_declined: { from: AlertsFrom };
  alerts_turned_off: Record<string, never>;
  /** A tap on an alert opened M4. */
  notification_opened: { book_id: string };
  // The Updates inbox (2026-09-30). Counts only.
  /** Updates opened from Discover's bell, with how many chapters were new. */
  updates_opened: { new_chapters: number; new_stories: number };
  // Picked for You (2026-10-08). The genre slugs of the app's own list: a fixed
  // vocabulary, so it shows which genres readers want that nothing carries yet.
  /** The reader saved their genres: Profile's "Your genres" or Discover's invitation (M2 retired with D17). */
  genres_saved: { genres: Genre[]; from: "profile" | "discover" };
  // M11 Profile (prompt 25). No properties: never a name or an email.
  /** The reader confirmed Sign out, just before it runs. */
  signed_out: Record<string, never>;
  /**
   * The server deleted the account, PostHog person and events included. Sent
   * under a new anonymous id (`useDeleteAccount()`), so it counts deletions
   * without making the deleted person again.
   */
  account_deleted: Record<string, never>;
  /** M11's Help form sent a message. The topic only: never the message. */
  support_message_sent: { topic: SupportTopic };
};

const KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY ?? "";

/** Every insight filters on `environment = production`: the Free plan's one project holds testing too. */
const ENVIRONMENT = __DEV__ ? "development" : "production";

type BeforeSend = Extract<NonNullable<PostHogOptions["before_send"]>, (event: never) => unknown>;
type OutgoingEvent = Parameters<BeforeSend>[0];

/**
 * Runs on every event, PostHog's own included. Adds `environment` here
 * rather than as a super property: `reset()` clears super properties at
 * every sign-out, and the first launch's Application Installed is captured
 * before a `register()` could land. Drops `url`, the launch link that
 * Application Opened carries, which could be a sign-in callback.
 *
 * `$geoip_disable` keeps the reader's location out of PostHog: no city,
 * postal code, coordinates or country, on the event or the person. The
 * project also discards the IP address ("Discard client IP data"), but its
 * GeoIP step reads the IP before that, so the setting alone kept the
 * location (owner's decision, 2026-09-25).
 *
 * Since `posthog-react-native` 4.90 (D18) PostHog never hands it null, only
 * takes null back to drop an event; the guard stays for anything older.
 */
function beforeSend(event: OutgoingEvent): ReturnType<BeforeSend> {
  if (!event) return null;
  const { url: _launchUrl, ...properties } = event.properties ?? {};
  return { ...event, properties: { ...properties, environment: ENVIRONMENT, $geoip_disable: true } };
}

/**
 * The web build renders every page in Node first (`web.output: "static"`),
 * where there is no `window`. A client there sent Application Opened for each
 * render, each under a new anonymous id: 217 of the first 223 (2026-09-25).
 */
const isServerRender = typeof window === "undefined";

function createClient(): PostHog {
  return new PostHog(KEY, {
    host: process.env.EXPO_PUBLIC_POSTHOG_HOST,
    disabled: KEY.length === 0 || isServerRender,
    // Application Opened, Became Active and Backgrounded: what retention is built on.
    captureAppLifecycleEvents: true,
    enableSessionReplay: false,
    // No feature flags in this app, so no flags request: not at launch, and
    // not at the identify and reset that would otherwise reload them.
    preloadFeatureFlags: false,
    sendFeatureFlagEvent: false,
    disableRemoteFeatureFlags: true,
    personProfiles: "identified_only",
    // Both on by default once `@posthog/react-native-plugin` is installed (D18):
    // the native SDK would send this phone's push token to PostHog and its own
    // `$push_notification_opened`, which `before_send` never sees. Never a push
    // token, explicit events only. `app.json`'s
    // `com.posthog.posthog.CAPTURE_PUSH_NOTIFICATION_OPENED: false` also keeps
    // its launch hook out of the notification delegate.
    capturePushNotificationSubscriptions: false,
    capturePushNotificationOpened: false,
    before_send: beforeSend,
  });
}

/**
 * Kept on `globalThis`, so a Fast Refresh that runs this module again reuses
 * the one client. PostHog never removes the AppState listener it adds, so a
 * second client sent every lifecycle event twice, and events it sent had no
 * screen (2026-09-25). A change to the options above needs a full reload.
 */
const shared = globalThis as typeof globalThis & { __talebrimAnalytics?: PostHog };
const client = (shared.__talebrimAnalytics ??= createClient());

// Development only, and only when asked for: PostHog's own log in the Metro
// terminal, every event as it is captured and every batch as it is sent or
// fails. `EXPO_PUBLIC_POSTHOG_DEBUG=1` in `.env.local`, then `npx expo start -c`.
if (__DEV__ && process.env.EXPO_PUBLIC_POSTHOG_DEBUG === "1") client.debug();

/** Sends one event. Never waits: PostHog queues it and sends it in the background. */
export function track<E extends keyof AnalyticsEvents>(event: E, properties: AnalyticsEvents[E]): void {
  client.capture(event, properties);
}

export type TrackedScreen = { name: string; properties: Record<string, string> };

/**
 * A screen's name from Expo Router's segments, with its dynamic segments kept
 * as written ("/series/[id]", "/(tabs)/my-list"), and their values as
 * snake_case properties ("episode_id"). Only an id is sent: a hand-typed
 * link's text never is, and neither is any other parameter.
 */
export function screenFromRoute(
  segments: readonly string[],
  params: Readonly<Record<string, string | string[] | undefined>>,
): TrackedScreen {
  const properties: Record<string, string> = {};
  for (const segment of segments) {
    const param = /^\[(\w+)\]$/.exec(segment)?.[1];
    if (param === undefined) continue;
    const value = params[param];
    if (isUuid(value)) properties[param.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)] = value;
  }
  return { name: `/${segments.join("/")}`, properties };
}

/** One per route change, from the root layout (`hooks/use-screen-tracking.ts`). */
export function trackScreen({ name, properties }: TrackedScreen): void {
  void client.screen(name, properties);
}

/**
 * The signed-in reader, by Clerk user id: the id RevenueCat and every reader
 * table use. No person properties. Calling it again with the same id sends
 * nothing.
 */
export function identifyReader(userId: string): void {
  client.identify(userId);
}

/**
 * Sign-out, from `clearUserScopedState()`: the next account on this device
 * starts with a new anonymous id. The opt-out survives it, as the other
 * device-level choices do: signing out must never switch analytics back on.
 */
export function resetAnalytics(): void {
  client.reset([
    // PostHog's own defaults, which passing a list replaces.
    PostHogPersistedProperty.InstalledAppBuild,
    PostHogPersistedProperty.InstalledAppVersion,
    PostHogPersistedProperty.DeviceId,
    PostHogPersistedProperty.OptedOut,
  ]);
}

/**
 * Sends every queued event now, never waiting longer than `ms`. Account
 * deletion runs it first, so nothing captured before the deletion arrives
 * after it and makes the deleted person again.
 */
export function flushAnalyticsWithin(ms: number): Promise<void> {
  return Promise.race([
    client.flush().catch(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, ms)),
  ]);
}

/** For M11's Analytics switch (prompt 25). Persisted by PostHog, on this device. */
export function optOutOfAnalytics(): Promise<void> {
  return client.optOut();
}

export function optInToAnalytics(): Promise<void> {
  return client.optIn();
}

export function isAnalyticsOptedOut(): boolean {
  return client.optedOut;
}
