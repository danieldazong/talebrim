Read AGENTS.md first and follow it strictly. Do only what is on this page.

# 28e — iOS: new-chapter alerts through Talebrim's own Apple push identity

> **Written 2026-10-08** by prompt 28 (the audit), from `src/lib/push.ts`,
> `src/hooks/use-alerts.ts` and AGENTS.md (Decisions — 2026-10-06, "iOS alerts as
> built", "Alerts in Expo Go on the iPhone", "The alert's platform label and sound";
> 2026-10-08, "Prompt 28 as built"). Review it against the code and AGENTS.md again
> before building ("Review prompt 28e against the code and AGENTS.md, and revise it."),
> then stop.
>
> **Kind: finish and verify on a build. Nothing is rebuilt.** The code, the server's
> `platform` label and `sound: "default"` are done, and real alerts reached the owner's
> iPhone in Expo Go on 2026-10-06 (banner, lock screen, and a tap opening the story).
> What has never run is **Talebrim's own app**: its token belongs to
> `com.talebrim.app`, not to Expo Go, so Expo sends it with the APNs key EAS made for
> the app at 28a's build. This prompt proves that path, end to end.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **28a is done** and EAS created the **APNs key** at the first build (the owner said yes).
   Check, without printing anything: `npx eas-cli credentials --platform ios` shows a
   push key (its "Push Notifications" entry) for the project. The owner runs it if it
   needs their Apple login, and nothing it shows is pasted anywhere.
2. **Alerts are off in Expo Go** and the account holds no Expo Go token. Check the server,
   read-only, **counting rows and reading `platform` only; never print a token**:
   the owner's `push_tokens` rows (`npx supabase db query --linked`, as the dashboard
   repo's scripts do). More than one row for the phone means duplicates: have the owner
   open Expo Go and turn alerts off, or sign out there.
3. A story is on the owner's **My List**, and the owner can add a chapter to it in the
   dashboard (the live job announces any readable chapter within about a minute: Decisions
   — 2026-09-30, "Alerts go out right away"), or says so.

## What the sources say

- **The token path is the same on both systems** (`lib/push.ts`): the device token (APNs'
  on iOS) is fetched and handed to `getExpoPushTokenAsync({ devicePushToken })`, and the
  Expo token goes to the server's `set_push_token(p_token, p_enabled, p_platform)` with
  `p_platform = "ios"`. On iOS the Expo token is built for the right Apple environment,
  development or production, from the build's own profile (`lib/push.ts` comment; the SDK's
  source, read 2026-10-06).
- **iOS has no channels** (`ensureChannel()` returns on iOS), asks its permission **once**
  (a refusal can only be undone in Settings), and the app asks for the alert and its sound,
  never a badge (`PERMISSION_REQUEST`). The foreground handler shows a banner except over M5
  and M6 (`quietAlertBanners()`).
- **The server sends** `priority: "high"`, `channelId: "chapter-alerts"` and
  `sound: "default"` to every token (`notify-new-chapters`, the dashboard repo). Expo documents
  `channelId` as Android's only and `sound` as iOS's only; what Expo does with a field
  that does not apply to a token was never documented, and the 2026-10-06 alerts arrived with
  both, so it is ignored. *The first alert to Talebrim's own token still proves it.*
- **Apple's rule** (guideline 4.5.4, read 2026-10-08): push notifications must not be
  required for the app to function and must not carry sensitive personal or confidential
  information, and not be used for promotion or direct marketing unless the reader opted in
  with consent language in the app and can opt out in the app. These alerts are opt-in
  (the sheet), per story on My List, opt-out in the sheet and Profile, and are not marketing.

## Steps

1. **Re-audit.** Read `lib/push.ts`, `lib/alerts.ts`, `hooks/use-alerts.ts`,
   `app/alerts.tsx` and the three tests (`push.test.ts`, `alerts.test.ts`), then the
   dashboard repo's `supabase/functions/notify-new-chapters/` (read-only). Confirm the
   sources above for what is installed.
2. **Run the checks on the development build** (the iOS checklist). For each: do it, say
   what happened.
3. **Fix only what fails, on iOS only:** in `lib/push.ts`/`alerts.ts` behind a platform
   check. **Anything in `notify-new-chapters` is shared with Android:** change it only with
   the owner's yes, redeploy with `--no-verify-jwt --use-api` as the dashboard repo records,
   and re-run Android's real-alert check afterwards. Do not edit `chapter_alerts`,
   `push_tokens` or any server table by hand; to re-send an alert for a test, ask the
   owner to add a chapter in the dashboard.
4. **Tests.** Cover any new branch in `lib/__tests__/push.test.ts` (it already runs the
   token tests on both systems with only `Platform.OS` swapped). `npm run typecheck`,
   `npm run lint`, `npm test`; export each platform, one at a time.
5. **Record it** in AGENTS.md: what was seen, what wasn't, the environment the token was
   made for, and whether the first alert was audible.

## iOS checklist (on the development build; the owner holds the phone)

**Register**
- Profile's alerts row reads Off. Add a story to My List: the sheet opens by itself, once.
  **Notify me** shows Apple's prompt: **Allow**. The row reads On.
- `push_tokens` now holds one row for the account with `platform = 'ios'` (count and
  platform only, never the token).

**Arrive**
- The owner adds a chapter in the dashboard to a story on My List. Within about a minute:
  - with the app **in front**: a banner, except over M5 and M6;
  - with the app **closed (swiped away)**: the alert on the lock screen and in Notification
    Center, **with a sound** (the owner says whether they heard it: the first confirmation
    `sound: "default"` is audible);
  - the function's report for that run shows no `ticket_errors` and no `receipt_errors`
    (Supabase dashboard → Edge Functions → `notify-new-chapters`, or `net._http_response`,
    read-only).
- **Tap it** with the app closed (cold start), then with it in the background: both open
  the story's page (M4), once each; a second tap on the same alert opens nothing new.
- The lock screen's text follows the phone's Settings → Notifications → Talebrim → Show
  Previews. Tell the owner what a stranger holding the locked phone would read ("New
  chapter of {title}"), since Android hides it on a secure lock screen and iOS can't per
  notification. Whether a generic text for iOS tokens is wanted is the owner's call; it
  would be a change to the shared function (step 3).

**Refuse, turn off, leave**
- A fresh install, **Don't Allow**: the sheet closes with no flash of the blocked message;
  the row reads "Off in Settings"; **Open settings** opens the app's page there. Turn
  notifications on in Settings and come back: the row reads Off, and **Notify me** then
  registers with no prompt.
- **Turn off** (sheet or row) releases the token: the row count drops to zero. Sign-out
  releases it too, and a sign-in on a phone that was never asked releases a stale one and
  asks nothing (the log shows no `[alerts] sync failed`).
- **Delete the app, then have an alert sent** (the owner adds a chapter): after the run
  that follows, the dead token is gone (`tokens_removed` in the report, or the row count).

**Environments**
- This build is a **development** build, so its token is for Apple's sandbox. The same APNs
  key serves production. *A TestFlight or App Store build (28h) must be checked once more:
  its token is made for production, and the first alert to it is the proof.*

## Android checklist (prove Android unchanged)

- `npm run typecheck`, `npm run lint` and `npm test` pass, and the Android bundle exports
  (`npx expo export --platform android --no-minify --no-bytecode --output-dir <a folder
  outside the repo>`; one platform at a time, since two at once ran out of memory).
- On the owner's Android development build (made again after any native change): M10, M11
  and delete account still speak Google Play, and a Test Store purchase works; **a real
  new-chapter alert pops up** (and, if the shared function changed, arrives within a minute,
  still on the `chapter-alerts` channel with its banner); a download lands in `downloads/`
  and carries on after leaving the app; a chapter starts within a few seconds, shows its
  lock-screen controls, pauses on unplug and when YouTube starts, and autoplays into the
  next chapter with the screen off; the tab bar draws with no `expo-blur` error.
- A phone with both the Android token and an iPhone token for one account receives on each
  (the server holds many tokens per account).

**How Android is protected:** `lib/push.ts`'s Android paths (the channel, the permission)
are untouched; iOS changes sit behind `Platform.OS === "ios"`; the shared Edge Function is
not edited without the owner's yes and an Android re-check.

**Build rules** (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"): work on the
`ios` branch and commit only when the owner asks; Android stays exactly as at its
baseline, with iOS differences behind `Platform` checks or `.ios.tsx` files; no new
library without the owner's approval; a native change needs a new development build, so
say so; prove it on the owner's iPhone over Metro where you can, with a control run that
fails without the fix, and say plainly what was seen and what wasn't; `npm run
typecheck`, `npm run lint` and `npm test` pass before you finish; record the build in
AGENTS.md and end the report with § Owner reminders' open items, one line each.

Do not:
- print, log, commit or paste a push token, an access token or an APNs key.
- write to `push_tokens`, `chapter_alerts`, `book_alerts` or `push_tickets` by hand, or call
  `set_push_token()` outside the app.
- edit or redeploy `notify-new-chapters` without the owner's yes.
- turn on badges, sounds in the foreground handler, marketing alerts or silent pushes.
- send a test alert to a reader other than the owner's accounts.

Sources read on 2026-10-08, to re-read: https://developer.apple.com/app-store/review/guidelines/
(4.5.4) ; https://docs.expo.dev/push-notifications/overview/ ;
https://docs.expo.dev/push-notifications/sending-notifications/ (fields and `channelId`) ;
AGENTS.md § Decisions — 2026-10-06, "iOS alerts as built".
