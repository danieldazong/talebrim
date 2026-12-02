Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D30 — App: analytics, playback quality and errors

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 4.10, § 5.3, § 6.6, § 7.8, § 7.9, § 8.8, § 11.14,
> § 13, § 18.3, § 19.1, § 19.5, § 19.7), `docs/MICRO-DRAMA-DESIGN.md` (§ 11.1, § 12.2),
> `posthog-react-native` 4.77.1 as installed (its types, read 2026-12-02), PostHog's
> React Native error-tracking and source-map pages (read 2026-12-02) and the code on the
> `ios` branch that day. Review it against the code and AGENTS.md before building
> ("Review prompt D30 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: a pass, and new build work, app.** The event map completed and audited;
> `playback_quality`; playback errors and their retries; crash reporting; the targets of
> § 5.3 measured; and three records for the owner: the insights to build, the rule for
> experiments, and the privacy answers. One new library and a new development build only
> with the owner's yes (native crashes).
>
> **Why here.** Every feature is built, so the map can be audited whole and the player
> measured as viewers will meet it. The states and accessibility passes (D31, D32) come
> next, and § 18.3 needs crash reporting live and the privacy answers matching the
> events before anything is submitted (D34).
>
> **The calls the owner may flip:**
> - **Crash reporting is PostHog's error tracking** (§ 13.5). JavaScript errors need
>   nothing new: the installed SDK captures uncaught exceptions and unhandled promise
>   rejections. **Native crashes need `@posthog/react-native-plugin`, with your yes**: a
>   native library, a new development build, and, for its version 3, `posthog-react-native`
>   4.88.4 or later (4.77.1 is installed). Recommended, because "crash-free sessions"
>   (§ 19.1, at least 99.5%) is only honest if native crashes count. *(Flip: JavaScript
>   errors only; or another vendor, such as Sentry, with your approval.)*
> - **The Usage analytics switch also stops crash reports:** PostHog's opt-out stops
>   everything it sends. *(Flip: crash reports keep coming after an opt-out. That needs a
>   second client or vendor, and changes the privacy answers.)*
> - **`playback_quality` gains two properties § 13.2 doesn't list** (*proposed*):
>   `played_ms`, so § 19.1's "stalls under 1% of watch time" can be computed, and `start`
>   (`launch`, `swipe`, `next`, `auto_unlock`, `pick`), so each § 5.3 target is read on
>   its own path. *(Flip: § 13.2 as written; those targets are then checked by hand on the
>   owner's phones only.)*
> - **Events kept from today, under their names, though § 13.2 doesn't list them**,
>   because they still describe what the app does: `signed_out`, `account_deleted`,
>   `support_message_sent`, `restore_tapped`, `restore_completed`, `updates_opened`,
>   `alerts_turned_off` and `plan_selected`. *(Flip: § 13.2 exactly, and these go.)*
> - **No feature flags at launch** (§ 13.4): flags stay off until the first experiment is
>   written down; with no traffic yet, nothing could be read from one. *(Flip: turn them
>   on now.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D29 is done**, and with it every feature prompt from D16, each sending its own
   events.
2. **The Supabase compute upgrade is in** (D01's question 3): § 5.3's targets assume it.
   Note which compute size.
3. **The owner has answered the first call**, and approved the plugin (and the SDK
   version it needs) if chosen. **Approved 2026-12-02**, and D18 installed both, so the
   build already carries them: this page wires and proves the capture.
4. **Owner task 1 is done**, checked by name in PostHog's settings.
5. **The iPhone runs the app over Metro**: D18's iOS development build, or Expo Go on
   the iPhone until it exists (say which), with a test series of free and locked
   episodes and a test viewer with coins. The events, `playback_quality`, the timings and
   JavaScript error tracking run in Expo Go too; **native crash capture needs a
   development build made after the plugin.** Android is tested later, in D32a.
6. **`EXPO_PUBLIC_POSTHOG_DEBUG=1` in `.env.local`** for this prompt only, Metro restarted
   with `npx expo start -c`, and the line removed at the end (never in EAS).

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · PostHog, the project's settings** (us.posthog.com → the Talebrim project →
Settings) — *blocks native crash capture; minutes.* Error tracking → turn on "Enable
exception autocapture". Check that "Discard client IP data" is still on.

**2 · PostHog, a key for source maps** (Settings → Personal API keys) — *blocks readable
crash traces in store builds (D34), not this prompt; minutes.* A new key with only
`error_tracking:write`, on this project. Store it in EAS (expo.dev → the project →
Environment variables, a secret, in `production`) under the names the installed SDK's
README gives: PostHog's page of 2026-12-02 names `HOG_PERSONAL_API_KEY`,
`HOG_PROJECT_ID` and `HOG_HOST`, and `POSTHOG_CLI_*` for native symbols. Never in chat,
never in a file in either repository.

**3 · The numbers that matter** — *not blocking.* Build the dashboard of step 10 in
PostHog, or authorize the PostHog connector for a session and the agent builds it,
showing you the list first.

## Steps

1. **Re-audit the map.** List every `track(` call in `src` and every entry of
   `AnalyticsEvents` (`lib/analytics.ts`), against § 13.2: each event, where it is sent,
   its properties, and its status (right, missing, a wrong property, or from a retired
   feature). Show the table before changing anything.

2. **Complete the map.** § 13.1's rules stand: explicit events only; ids, counts and
   fixed words; never a title, comment text, a name, a search word or a price;
   `environment` and `$geoip_disable` on every event through `before_send`; no session
   replay; one client kept on `globalThis`, disabled without a key and in the web build's
   server render (`docs/AGENTS-READER-V1.md`, Decisions — 2026-09-25, "Analytics as
   built").
   - Remove the entries of retired features (`chapter_opened`, `chapter_finished`,
     `handoff`, `hero_*`, `paywall_*`, `download_*`, `offline_chapter_opened`,
     `continue_resumed`, `my_list_*`, `genres_saved`, `subscription_viewed`) and their
     helpers (`trackHandoffStart()`, `trackHandoffLanded()`), if D16 left any.
   - Add any § 13.2 event a feature prompt missed, at the place it describes, with
     § 13.2's properties (`search_performed` sends `results`).
   - Keep the events of the fourth call.
   - `feed_card_viewed`'s `reason` is a fixed code, never the caption under the title:
     "Because you finished {series}" holds a series title.
   - Every property is an id, a number, a boolean or a union of fixed words. A plain
     `string` is allowed only for ids and slugs (`*_id`, `task`, `tags`).

3. **The guard, `src/__tests__/analytics-events.test.ts`** (*proposed*), walking `src`
   with the TypeScript parser as `pressable-labels.test.ts` does: every `track()` names
   an event of § 13.2 or of the kept list; every event in the map is sent somewhere; no
   property is named `title`, `name`, `display_name`, `text`, `body`, `message`,
   `query`, `term`, `logline`, `synopsis`, `email`, `price` or `currency`. A control run
   with one such property must fail it.

4. **Screens and identity.** `useScreenTracking()` stays: one `screen` per route, ids
   only. Check each new route: `/series/[id]` sends its `id` as `series_id` (*proposed*),
   and the `episode` query parameter is never sent. A guest's events carry the anonymous
   id; at sign-in `identifyReader()` (or D17's rename) links them (§ 4.10), and at sign-out
   the reset runs in § 8.8's order. Prove it once in PostHog: one person, with the
   events from before the sign-in.

5. **`playback_quality`** (§ 7.9, § 13.2; it replaces D18's `TODO(playback-quality)`),
   measured in `src/lib/video/quality.ts`
   (*proposed*): a pure reducer over timestamped player facts (`performance.now()`), fed
   where D18 and D19 observe the player (the pool's status listener and the card's
   `onFirstFrameRender`):
   - one session per episode, from its activation (the swipe settling, the series player
     starting it, a pick) to its end (it ended, another took its place, the screen
     closed, the app went to the background), sent once at its end;
   - `ttff_ms`: from activation to the first `onFirstFrameRender` after it; 0 when a
     preloaded card had its frame already; null when none came (the viewer left first,
     or an error). A later `onFirstFrameRender`, which Expo's page says a quality switch
     can fire, never counts;
   - `stalls` and `stall_ms`: returns to `loading` after the first frame while playing,
     not counting one that starts within a second of a seek or a scrub (*proposed*);
   - `network`: NetInfo at activation, in fixed words: `wifi`, `cellular_2g` to
     `cellular_5g`, `cellular`, `other`, `none` (*proposed*);
   - `data_saver` (D29), `error` (step 6's code, or null), and the two properties of the
     third call.

6. **Playback errors and retries** (§ 6.6, item 5; § 7.8), `src/lib/video/errors.ts`
   (*proposed*, pure): a player error becomes one fixed code, `expired` (a refused
   segment, or an error at or after the grant's `expires_at`), `network` (no connection)
   or `other`. A grant `playback` refuses is not a player error: a locked episode goes to
   the lock moment (§ 4.3), an unavailable one to D20's own state. Then:
   - `expired`: one fresh `playback` call, and the error card if that fails too;
   - `network`: wait for `onlineManager`, show the offline state, play on when the
     connection is back;
   - anything else: the error card, "Couldn't load this episode. Check your connection
     and try again." (design § 11.1) with `TRY_AGAIN_LABEL`, on a backing of 70% or more,
     never the raw error text;
   - read what D18 already built and complete it: one retry, never a loop;
   - prove the refusal path with a development-only switch that breaks the next grant's
     token (*proposed*, in `lib/video/tokens.ts`, `__DEV__` only).

7. **Crash reporting** (§ 13.5):
   - `createClient()` gains `errorTracking: { autocapture: { uncaughtExceptions: true,
     unhandledRejections: true, console: false, nativeCrashes: <true only with the
     plugin> } }`, the option names of the installed 4.77.1. `console` stays off: a log
     line can carry anything;
   - `ErrorFallback` (`components/error-fallback.tsx`) reports the error it caught, once,
     through `reportError(error)` (*proposed*, `lib/analytics.ts`, calling
     `captureException`): a boundary catches an error before the global handler sees it;
   - no free text in an exception: search `src` for `new Error(` and `throw` with a title,
     a name, comment text or a search word in the message, and remove it;
     `captureException` gets no extra properties;
   - two development-only buttons on the owner's health probe (`app/health.tsx`, owner
     only already): "DEV: throw a test error" and "DEV: reject a test promise"
     (*proposed*). Each must reach PostHog's error tracking, tagged `development`;
   - **with the plugin**, after the owner's yes: `npx expo install
     @posthog/react-native-plugin` (and `posthog-react-native` at the version it needs),
     the lock rewritten with `npx npm@11.12.1 install --package-lock-only` (AGENTS.md,
     Standing lessons); `rageClickConfig: { enabled: false }`, because the native iOS SDK
     sends `$rageclick` by default, an event nobody named; `enableSessionReplay` still
     false. Then a new iOS development build, with the owner's yes
     (`EAS_NO_VCS=1 npx eas-cli build --profile development --platform ios`; Android's
     waits for D32a), and a native test crash if the plugin documents one; otherwise say
     none was seen;
   - **source maps**, for readable traces in store builds: `getPostHogExpoConfig` from
     `posthog-react-native/metro` in place of `getDefaultConfig` in `metro.config.js`,
     **still wrapped in `withNativewind(config, { inlineRem: 16 })`** (restart Metro with
     `-c` and check that a screen's sizes are unchanged), and `"posthog-react-native/expo"`
     in `app.json`'s plugins. Prove a development build still builds without the
     secrets; if it can't, leave the plugin to D34 and say so. D34's first store build
     proves the traces.

8. **The targets, measured on the iPhone** (§ 5.3, § 19.1), timed against a
   production-style bundle (`npx expo start --no-dev --minify`: a debug bundle runs
   slower than viewers will see), ten tries each, median and worst,
   on Wi-Fi and, if the owner can, on mobile data: the first frame after opening the app;
   a swipe; the next episode; auto-unlock; the unlock sheet's quote; the comments sheet;
   posting a comment; a like; a new guest from "I'm 18 or older" to the first frame (a
   fresh install: tell the owner first, since it signs the phone out). Read the first
   four from `playback_quality`, the rest from a temporary development log prefixed
   `[perf]` (*proposed*), removed before the end, so nothing prints `[perf]` afterwards.
   Coin purchase to balance is D33's, unless the Test Store sells coin packs (§ 20, risk
   4). § 19.1's Android targets are D32a's, on the itel.

9. **Volume.** Count one real half-hour session's events in the debug log, work out the
   events per active viewer per day, and compare them with the PostHog plan's monthly
   allowance (the Free plan, 1 million events, when it was chosen on 2026-09-25: confirm
   the plan). Report how many daily viewers that covers. Never sample or drop events to
   fit without the owner's yes.

10. **The numbers that matter** (§ 13.3), written as exact definitions for owner task 3,
    each filtered on `environment = production`:
    - activation: a funnel, `age_check_passed` then `episode_started` with `number` 3 or
      more, within a day;
    - retention: Application Opened returning on days 1, 7 and 30; episodes per active
      viewer per day, `episode_started` over daily active viewers;
    - money: viewers with `unlock_sheet_shown` over active viewers; a funnel to
      `purchase_completed` within 7 days; `purchase_completed` by `product_kind`. Revenue
      per daily active viewer is RevenueCat's revenue divided by PostHog's daily viewers:
      PostHog never sees a price (§ 13.1), so RevenueCat's PostHog integration stays off;
    - quality: the median `ttff_ms` by `start` and `network`; the stall rate, `stall_ms`
      over `played_ms`; errors per 1,000 episodes; crash-free sessions from error tracking
      (find how PostHog marks a fatal crash).

11. **Experiments** (§ 11.14, § 13.4): flags stay off (`preloadFeatureFlags` and
    `disableRemoteFeatureFlags` as they are). Write the rule into the Decisions entry: an
    experiment changes only what is shown, never a price, a coin amount or access; it is
    written down before it starts (its hypothesis, its main measure, when it stops); and
    turning flags on is a change to the client, with the owner's yes.

12. **The privacy answers** (§ 18.3, § 19.5), `docs/privacy-answers.md` (*proposed*):
    from the final map and the data the app keeps, Apple's privacy answers and Google's
    Data safety answers, each data type with what it is used for, whether it is linked
    to the account, and that nothing is used for tracking. Compare them with D15's draft
    Privacy page in the dashboard repository, and list every difference for the owner;
    edit neither repository's pages here.

## Checks

- **Tests**, with control runs for the guard and the retry rule:
  `src/lib/video/__tests__/quality.test.ts` (*proposed*: each way a session ends, a frame
  before activation, a stall and a seek, a background, an error);
  `src/lib/video/__tests__/errors.test.ts` (*proposed*: each code, one retry);
  `lib/__tests__/analytics.test.ts` (`errorTracking`, `rageClickConfig` with the plugin,
  `reportError()`, and the reuse and server-render guards still passing); and step 3's
  guard.
- **Android keeps building**, though it is tested later: `npm run typecheck`, `npm run
  lint` and `npm test` pass, and the bundles export, iOS then Android, one at a time, to
  a folder outside the repository.
- **Over Metro on the iPhone**, with PostHog's debug log: a session sends each event of
  the map once where it should, nothing unnamed (no `$rageclick`, no touch autocapture),
  and one `playback_quality` per episode with believable numbers. With Usage analytics
  off, nothing is sent, exceptions included.

**iOS checklist — it must pass before this prompt is done** (the owner's iPhone):
- a session's events in PostHog, tagged `development`, with the guest's events joined to
  the person after a sign-in;
- `playback_quality` for a swipe, a next episode and an auto-unlock;
- the broken-token switch: one retry, then the episode plays; airplane mode: the offline
  state, and play resumes when the connection comes back;
- both test errors in PostHog's error tracking (Expo Go or the development build);
- **on the iOS development build made after the plugin only:** the build installs, and a
  native test crash arrives, if the plugin offers one;
- the targets of step 8, recorded.

**Android checklist (run in D32a, the Android pass):** the same session's events;
`playback_quality` and the targets of § 5.3 and § 19.1 on the itel (the guest's first
frame over 4G within 2.5 s); the broken-token retry; the offline state; both test errors;
with the plugin, the Android build and a native test crash.

## Record it

A Decisions entry in AGENTS.md, "D30 as built": the map as it stands (a table), the
targets measured, the volume estimate, the crash route chosen and what proved it, the
rule for experiments, where `docs/privacy-answers.md` differs from the Privacy page
draft, the iOS checklist (what was seen, on which build, and what wasn't), and that the
Android checklist waits for D32a. The report ends with § Owner reminders' open items, one
line each.

Do not:
- send a title, comment text, a name, a search word, a price or a currency, or add a
  person property;
- turn on touch or screen autocapture, session replay, `console` capture or feature
  flags (exception autocapture is the only kind this page turns on);
- install anything but the plugin and the SDK version it needs, or start a build, without
  the owner's yes;
- change `metro.config.js` without keeping `inlineRem: 16`;
- show raw error text, or let a failed episode retry more than once on its own;
- edit the dashboard's pages or the stores' forms: write the answers, and the owner
  submits them (D34);
- leave a `[perf]` log, the broken-token switch or the test buttons reachable outside
  `__DEV__`, or `EXPO_PUBLIC_POSTHOG_DEBUG` in `.env.local`.

Sources: architecture § 1.3, § 4.10, § 5.3, § 6.6, § 7.8, § 7.9, § 8.8, § 11.14, § 13,
§ 18.3, § 19.1, § 19.5, § 19.7, § 20; design § 11.1, § 12.2; `docs/AGENTS-READER-V1.md`,
Decisions — 2026-09-25 ("Analytics as built"); `posthog-react-native` 4.77.1 in
`node_modules` (`dist/error-tracking/index.d.ts`, `dist/posthog-rn.d.ts`,
`dist/types.d.ts`); PostHog, https://posthog.com/docs/error-tracking/installation/react-native
and https://posthog.com/docs/error-tracking/upload-source-maps/react-native (read
2026-12-02); Expo, `expo-video` for SDK 57, https://docs.expo.dev/versions/v57.0.0/sdk/video/ .
