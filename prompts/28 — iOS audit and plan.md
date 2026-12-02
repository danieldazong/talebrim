Read AGENTS.md first and follow it strictly. Do only what is on this page.

# 28 — iOS: audit and plan (no code)

> **Reviewed 2026-10-08** against the code on the `ios` branch, AGENTS.md as
> amended (Decisions — 2026-10-08, "Prompt 28 (review)") and Apple's App Review
> Guidelines as published that day. The first draft (2026-09-29) was written when
> iOS was a future phase. What changed: the owner started iOS early (2026-10-06),
> so billing, alerts and downloads already run on the iPhone and the audit starts
> from what is built; the gate no longer waits for Android's tag, a Play build or
> an Apple account; audio moves to second in the series; Sign in with Apple, the
> app icon, privacy, the age rating and App Review are named with what Apple
> requires; the frame and asset paths are the real ones; and "ads, if built" is
> gone (version 2).

**BEFORE THIS PROMPT — one condition.** iOS is confirmed in scope. **Done
2026-09-29** (AGENTS.md § Decisions — 2026-09-29, "iOS in scope"). Nothing else
blocks this prompt. The first draft's other conditions (Android tagged
`android-v1.0`, a production build on Google Play's internal track, the device
checks of prompts 26 and 27) are dropped: the owner started iOS on 2026-10-06
(Decisions — 2026-10-06, "iOS starts: the development build"), this prompt only
reads code and writes text, and its longest-lead results (Apple's enrolment, the
D-U-N-S number, the Paid Applications Agreement) are owner tasks that should
start now. Whatever only a device build can prove is written into the plan as
"verify on the first development build". It is never claimed as done.

**Android is the reference: nothing it does may change or break.** Its baseline
is `android-v1.0` once that tag exists. Until then it is the owner's Android
development build, and the `ios` branch's starting point (`bdde930`) plus prompts
26 and 27.

**Do NOT write any code in this step.** No change to `src/`, `app.json`,
`eas.json`, `package.json` or `patches/`, no install, no EAS build, and no
commit unless the owner asks (the tree is shared with other sessions, and the
`ios` branch holds uncommitted work). The only files you write are the new
prompts in `prompts/` and the AGENTS.md entry.

## Where iOS stands on 2026-10-08 (check every line against the code, which moves)

- **The phone.** The owner's iPhone runs iOS 18.7.10 (414 × 896dp) and Expo Go for
  SDK 57 (`npx expo start --go`: `expo-dev-client` is installed, so a plain
  `npx expo start` aims at the development build). No device runs iOS 26, so
  Liquid Glass is unseen. There is no Mac: iOS builds run on EAS, and the first
  one asks the owner for their Apple login and two-factor code.
- **Built on the `ios` branch, not committed** (about 120 changed or new files in
  a tree other sessions share), and run in Expo Go on the iPhone:
  - *Billing* (Decisions — 2026-10-06, "iOS billing as built" and "Test Store
    purchases in Expo Go"): `lib/revenuecat.ts` and `lib/billing.ts` are
    store-aware; M10, M11 and delete account speak the App Store; a plan bought
    through the other store shows "managed in {store}";
    `EXPO_PUBLIC_REVENUECAT_IOS_KEY` is today a copy of the Test Store key. Test
    Store purchases are proven in a scratch test, not yet seen on the phone.
  - *Alerts* (2026-10-06, "iOS alerts as built", "Alerts in Expo Go on the
    iPhone", "The alert's platform label and sound"): `lib/push.ts` runs on iOS,
    in Expo Go with Expo Go's own token. Real alerts reached the iPhone (banner,
    lock screen, and a tap opens the story). `push_tokens.platform` accepts
    `ios`, and messages carry `sound: "default"` (not yet confirmed audible).
  - *Downloads* (2026-10-06, "iOS downloads as built"; 2026-10-07, "Downloaded
    chapters open from the phone"): under `Paths.cache` on iOS, with URLSession
    resume data and a foreground session. Opening a download is proven on the
    iPhone.
  - *The tab bar* (2026-10-07, "The circle bar on iOS", "Liquid Glass tab bar"):
    the circle bar over `expo-blur` before iOS 26 and `expo-glass-effect` on iOS
    26 and later; the native tabs are gone. Traced frame by frame on the iPhone,
    not seen by eye; the iOS 26 glass is not seen at all.
- **Cannot run in Expo Go, so unproven** (each needs a development build, so the
  Apple Developer Program): background audio and the lock screen (Expo Go's
  iPhone build can't keep a chapter playing once the app leaves the screen:
  Decisions — 2026-10-07, "Background audio on the iPhone needs a development
  build"), the player's iOS load path, Talebrim's own push identity (the APNs
  key), native Sign in with Apple, the `talebrimapp://` redirect, real StoreKit
  purchases (which also need App Store Connect), downloads in the app's own
  container, and the owner's VoiceOver pass.
- **Missing today** (checked 2026-10-08): `app.json` has no `ios` block (no bundle
  ID: Expo's placeholder is `com.placeholder.appid`); it sets no app icon, iOS or
  Android, because the Expo template's icons were removed in commit `8b16ad2` and
  `assets/Image/` holds none; `eas.json` has no iOS settings and no `submit`
  section; `expo-apple-authentication` is not installed; the age gate is not built.
- **Version 1 is subscription-only**: no ads and no free unlock, so there is no
  App Tracking Transparency prompt to plan (AGENTS.md § M5a; Decisions —
  2026-10-06, "Version 1 is subscription-only"; version 2's steps are in
  `docs/v2/README.md`).

## Frames and assets (the real paths)

- **Frames** (`material/`, 393 × 852dp Android frames; none is an iOS reference):
  `1.png` M1 (it draws the Apple button; its legal line still reads "17+" and
  "NovelNow"), `2.png` M2, `3.png` M3, `4.png` M8, `5.png` M9, `6.png` M4, `7.png`
  M5, `8.png` M6, `9.png` M7, `10.png` M11, `11.png` M10, `Onborading-screen
  01.png` the welcome screen (the file's spelling), `design-system.png` the token
  board. No frame draws M5a, the alerts sheet, Updates, Downloads, Support, M1's
  code screen, the tab bar's circle, or any loading, empty, error or offline
  state. `material/thumbnails/thumbnail-1.png` to `thumbnail-4.png` are four story
  covers, not screens.
- **A frame is never an App Store screenshot.** It carries placeholder content
  ("NovelNow", "17+"), an Android status bar and no real data. Screenshots come
  from the running app.
- **Assets** live in `assets/Image/` (capital I): `logo.png` (the splash and M3's
  header) and `covers/` (four seed covers and `Onboarding-banner.png`). The owner
  supplies what is missing, because this project never generates art (AGENTS.md
  § Image Generation Rules): the **app icon**, expected at `assets/Image/app-icon.png`,
  1024 × 1024, PNG, **no alpha channel** (App Store Connect fails a build whose
  large icon has transparency: ITMS-90717), plus `notification-icon.png`
  (Android's) and `cover-placeholder.png`. The iOS icon goes in `ios.icon`, so
  Android's launcher icon doesn't change. Android has the same icon gap, which
  prompt 22's Part C meets for Google Play.

## Steps

1. **Re-audit.** Check the section above against the code, then list everything
   that is still Android-only, has never run on iOS, or is missing. For each, say
   where it is, what it does today on Android and on the iPhone, what iOS needs,
   and which series prompt owns it. At least:
   - **Every `Platform.OS` and `Platform.select` in `src/`.** Known on
     2026-10-08: `lib/revenuecat.ts`, `lib/push.ts`, `lib/downloads/files.ts`,
     `lib/audio/player.ts` (`SEEK_WHILE_LOADING`), `components/nav/tab-bar.tsx`,
     `constants/accessibility.ts` (`TAB_ROLE`), three `KeyboardAvoidingView`s
     (M1, the code screen, Support), `hooks/use-contact-support.ts` and
     Profile's version line. The rest are web guards.
   - **Config and build.** `app.json` needs an `ios` block: `bundleIdentifier`
     (`com.talebrim.app` unless the owner says otherwise; permanent once on the
     App Store), the iPhone-only decision (`supportsTablet` defaults to false, so
     the app would run on an iPad in compatibility mode), `ios.icon`,
     `ios.config.usesNonExemptEncryption` (export compliance: the owner confirms
     the answer), the privacy manifest's required-reason entries if the first
     upload asks for them (`ios.privacyManifests`), and any `ios.infoPlist`
     string. The plugins' iOS options already resolve: `expo-audio`
     (`UIBackgroundModes` audio from `enableBackgroundPlayback`; no microphone
     string from `microphonePermission: false`), `expo-notifications`
     (`aps-environment`) and `@clerk/expo` (the Sign in with Apple entitlement).
     `eas.json` has no iOS block and no `submit` section. A new iOS profile
     repeats `"node": "24.15.0"` (Decisions — 2026-09-25, "Development build"),
     and the development one is internal distribution, which is ad hoc: the
     iPhone must be registered (`eas device:create`) and have Developer Mode on.
     Native folders are generated by EAS (`/ios` is in `.gitignore` and
     `.easignore`): configure through `app.json` and plugins, never a native
     project. On this PC builds use `EAS_NO_VCS=1`, and after any `npm install`
     the lock is rewritten with `npx npm@11.12.1 install --package-lock-only`.
     Apple has required uploads built with Xcode 26 or later (the iOS 26 SDK)
     since 2026-04-28. Expo says SDK 54 and 55 already do by default on EAS and
     this app is on SDK 57: confirm the Xcode version in the first build's log.
   - **Audio** (never run on an iPhone, and the product's core).
     `lib/audio/player.ts` makes one player and sets `shouldPlayInBackground`,
     `playsInSilentMode` and `interruptionMode: "doNotMix"` (which matters only on
     iOS). `SEEK_WHILE_LOADING` is Android's, so iOS loads, seeks, checks, then
     plays. The `expo-audio` patch (`patches/expo-audio+57.0.5.patch`) and
     `buildFromSource` are Android-only; if iOS ever needs a patch, find out first
     whether iOS builds that module from source (Android didn't: Decisions —
     2026-09-25, "Development build"). List the checks for a development build:
     playing in the background and with the phone locked for longer than three
     minutes; the lock-screen and Control Center controls and the Now Playing card
     (title, author, cover); the skip interval (Android's lock screen skips 10
     seconds); a call, Siri and another app's audio pausing the narration and
     resuming it where they should; headphones and Bluetooth (iOS pauses on
     unplug by itself); the silent switch; and autoplay into the next chapter
     with the phone locked (Expo Go can't show this: it stops once the app leaves
     the screen). If autoplay stalls, try `keepAudioSessionActive`, an iOS-only
     option of `createAudioPlayer()` that stops the audio session being released
     when a chapter ends: iOS may suspend the app in the gap between chapters (a
     guess from reading `AudioModule.swift`, not a finding). Parity must hold
     through all of it: the M5 ↔ M6 handoff, and the position written at a
     lock-screen pause.
   - **Sign-in and account.** Guideline 4.8: an app that offers a third-party
     login (M1 offers Google) must also offer an equivalent login service that
     limits data to name and email, lets the user hide their email, and doesn't
     collect interactions for advertising without consent. Sign in with Apple is
     that service. M1's "Continue with Apple" is Clerk's browser flow
     (`startSSOFlow` with `oauth_apple`), which needs an Apple Services ID and key
     on a production Clerk instance. The native flow is `useSignInWithApple()`
     from `@clerk/expo/apple` (installed 4.6.8 exports it). It needs
     `expo-apple-authentication` (**not installed: the owner's approval comes
     first**), a native build (not Expo Go), the iOS app in Clerk's Native
     applications (Team ID and bundle ID) and Apple enabled under SSO
     connections. Guideline 5.1.1(v): M11's `delete-account` already offers
     account deletion in the app; verify it on iOS. Apple's developer forums
     record App Review's expectation, since 2022-06-30, that an app offering
     Sign in with Apple revokes the user's token with Apple's REST API when it
     deletes the account. `delete-account` removes the Clerk user, and Clerk's
     Sign in with Apple page says nothing about revocation: settle with Clerk's
     docs or support whether Clerk revokes it, or whether the function must call
     Apple (the key would be a function secret, never in the app). Readers who
     hide their email get a `privaterelay.appleid.com` address, and Apple relays
     mail only from registered sending domains with SPF or DKIM passing, so
     support replies, which come from a nouvrix.com mailbox, bounce until that
     domain is registered (Certificates, Identifiers & Profiles → More →
     Configure Sign in with Apple for Email Communication). Clerk's token cache
     is `expo-secure-store`, and iOS keeps Keychain items across an uninstall
     (general knowledge: verify), so check first run, sign-out and switching test
     accounts. Which Clerk instance a store build uses (development until the
     dashboard's cutover is settled: rule 5) decides which Apple credentials Clerk
     needs and whether the review account can use the fixed test code.
   - **Billing.** `billingAvailable()` is true in the Talebrim app on iOS and in
     Expo Go with a Test Store key. A store build needs the real `appl_…` key
     (owner reminder 4) and must never carry a `test_…` key (`billingKeyUsable()`).
     Check M10, M11 and delete account against guideline 3.1.2(c) (say what the
     reader gets for the price before asking them to subscribe) and the notes in
     Decisions — 2026-10-06, "iOS billing as built" (its "For App Review" note):
     the billed price the most prominent amount with per-week figures
     subordinate, Terms and Privacy reachable in the app, and Restore working.
     The Terms URL also goes in App Store Connect's license-agreement field.
   - **Alerts.** The app on a build needs the APNs key (EAS offers to create it at
     the first iOS build: owner reminder 3). An Expo Go token stays on the account
     until alerts are turned off or the account signs out, so turn alerts off in
     Expo Go before the first development build or the iPhone gets each alert
     twice. Confirm `sound: "default"` is audible and `channelId` is ignored
     (alerts arrived with it on 2026-10-06). Lock-screen content follows the
     reader's "Show Previews" setting, and a refusal of the permission is final on
     iOS (the sheet offers `Open settings`).
   - **Downloads.** iOS keeps `downloads/` in `Paths.cache`, which iOS may empty
     when space runs low (reconciling on start then drops the entries), because
     `expo-file-system` 57.0.7 can't set the iCloud-backup exclusion flag. Decide
     with the owner whether that trade-off ships, or whether a small native module
     (a development build, not Expo Go) puts the folder in Application Support
     with the flag. Check the resume data and the foreground session on a build,
     in the app's own container.
   - **Layout and VoiceOver** (seen in Expo Go on iOS 18 at 414 × 896dp). Re-check
     on a Dynamic Island phone and on the smallest iPhone the app will support
     (decide the oldest iOS version too: Expo SDK 57's deployment target is the
     floor): safe areas (notch, island, home indicator); Dynamic Type against the
     `maxFontSizeMultiplier` caps (§ Accessibility); the keyboard on M1, the code
     screen and Support (`KeyboardAvoidingView` uses `padding` on iOS); the status
     bar (light content on the dark `bg`); `Alert.alert`, `Switch` and the `Modal`
     sheets; the swipe-back gesture on pushed screens and the sheet routes; the
     launch screen (`expo-splash-screen`: the logo on `bg`); how system controls
     look when built with the iOS 26 SDK and run on iOS 26 (check once a device or
     simulator is available); and VoiceOver, which prompt 27 couldn't run
     (`TAB_ROLE` is `button` on iOS, the sheets' `onAccessibilityEscape`,
     `accessibilityViewIsModal`). The owner's script is
     `docs/accessibility-checklist.md`. The app is portrait-only and dark-only
     already (`orientation` and `userInterfaceStyle` are set).
   - **Store listing and review.**
     - *Listing:* the icon, screenshots from the running app, the description and
       keywords, and four URLs that are live: Support `https://talebrim.com/help`,
       Privacy `https://talebrim.com/privacy`, Terms `https://talebrim.com/terms`
       and account deletion `https://talebrim.com/delete-account`.
     - *App Privacy answers:* from the events in `lib/analytics.ts` and the public
       Privacy page. Clerk holds name and email. Supabase holds reading places, My
       List, unlocks and the push token. PostHog gets events, with no IP or
       location. RevenueCat holds purchases. Support messages go through Resend.
       Nothing tracks across apps, so there is no ATT prompt.
     - *Age rating:* Apple's questionnaire now ends in 4+, 9+, 13+, 16+ or 18+,
       with new required questions. The catalogue is mature romance (every live
       book is `mature_17`, labelled "Mature 18+"). Answer honestly (guideline
       2.3.6), expect 18+, and plan for guideline 1.1.4: explicit sexual content is
       not allowed, and suggestive romance fiction is judged against the rating.
       The review notes say where mature content is and how it is gated. **The age
       gate is not built** (AGENTS.md § Build order, "Open before M5 ships").
     - *Demo account:* guideline 2.1(a) wants working demo credentials for an app
       with a login, and the backend on. Reader B's fixed test code works only on
       the development Clerk instance (§ Deferred setup, step 5). No credential
       goes in AGENTS.md or a prompt: both repos are public.
   - **Anything else the audit finds.**

2. **Write the iOS work as a numbered prompt series** in `prompts/`: `28a`, `28b`,
   and on (AGENTS.md § Decisions — 2026-09-23, "Prompt numbers"). One feature per
   prompt. Billing, alerts and downloads are already built, so their prompts are
   "finish and verify on a build" prompts: say which each one is, and don't plan
   to rebuild what the iPhone has already shown working. Recommended order (change
   it only with a reason):
   - **28a — Setup and the first development build.** Needs the owner's Apple
     Developer Program account. The bundle ID, the `ios` block, the icon, iOS
     profiles in `eas.json`, device registration, Clerk's native-app entry, the
     APNs key at the first build, and a smoke test on the iPhone (it loads, signs
     in, plays a chapter in the foreground). It ends by asking the owner: "Do you
     want to run TestFlight so friends can test?" (the owner asked for this on
     2026-10-07).
   - **28b — Audio.** Second because it is the product's core and the likeliest to
     need native work, so surprises come early.
   - **28c — Sign in with Apple.** Native or browser (see the questions below).
   - **28d — Layout, safe areas and VoiceOver.**
   - **28e — Alerts (APNs).** Verify.
   - **28f — Downloads.** Verify and decide the backup trade-off.
   - **28g — Billing.** App Store Connect, RevenueCat's iOS app, sandbox tests.
     Needs owner reminder 4.
   - **28h — App Store submission,** TestFlight first: privacy answers, age rating,
     screenshots, review notes and the demo account, then App Review.

   There is no ads prompt: ads are version 2. Each prompt must state its
   preconditions, how Android is protected (iOS differences behind `Platform`
   checks or `.ios.tsx` files, never by changing shared behaviour), and two
   checklists: one for the iOS feature, and one proving Android unchanged (the
   standing checklist below, plus anything the prompt could affect).

3. **List everything the owner must do themselves.** The Apple Developer Program
   (an individual account, or an organization account for Nouvrix LLC, which
   needs a D-U-N-S number and takes days to weeks); the bundle ID's confirmation;
   the Team ID; the app icon; the iPhone's registration and Developer Mode (Apple
   can take 24 to 72 hours to accept a new device on a new membership); Clerk
   (the iOS app in Native applications, Apple enabled under SSO connections, and
   Apple's own Services ID and key for a production instance); Apple Developer
   (the private-relay sending domain); Expo (the APNs key, and an App Store
   Connect API key for `eas submit`); App Store Connect (the Paid Applications
   Agreement with bank and tax details, the app record, one subscription group
   "Talebrim Unlimited" holding all three products, the listing, the privacy
   answers, the age rating, the export-compliance answer, the review notes and
   demo account, TestFlight testers); RevenueCat (the App Store app, the
   In-App Purchase key, the products on `ad_free` and the `default` offering, the
   `appl_…` key in `.env.local` and in EAS's `production` environment); and a
   sandbox tester. AGENTS.md § Owner reminders 3 and 4 already list most of
   these: extend them, never contradict them. Give step-by-step directions for
   each vendor dashboard, one dashboard at a time, mark which prompt each item
   blocks, and say which have long lead times. Apple's enrolment, the D-U-N-S
   number and the Paid Applications Agreement are the longest.

4. **Record the plan** in AGENTS.md under a new Decisions entry, then **stop for
   the owner's review**. Build nothing. Ask these, each with a recommendation:
   - *The bundle ID:* confirm `com.talebrim.app` (permanent).
   - *Sign in with Apple:* native on iOS only, keeping Clerk's browser flow for
     Android and the web (recommended: Apple's own sheet, no web view, and no doubt
     about guideline 4.8; it needs `expo-apple-authentication`), or the browser flow
     alone. The browser flow already offers Sign in with Apple, so it may pass
     review; that is an assumption, because App Review's view of it isn't
     documented.
   - *iPhone only* for version 1 (recommended: every frame is a phone), or iPad too.
   - *Downloads in the cache folder* (recommended for now) or a native module for the
     backup flag.
   - *How the uncommitted `ios` work lands.* Recommended: commit it on `ios` in
     logical commits, run the standing Android checklist, merge to `dev` and
     `main`, build Android from there (prompt 22's Part C), tag `android-v1.0`,
     and continue the iOS series from `main`. The alternative, splitting prompts
     26 and 27 out of the iOS work first, means picking apart about 120 files that
     both touched.
   - *The age gate:* build it before App Review, or decide M1's 18+ line is enough.
   - *TestFlight:* from the first build, or later.

## How each iOS prompt is built afterwards (for reference)

The owner sends each prompt through the usual two steps.

**Review:** "Review prompt 28a against the code and AGENTS.md, and revise it."
Then stop.

**Build:** "Implement prompt 28a." Every build follows these rules:
- Work on the `ios` branch (it exists: cut from `dev` at `bdde930` on 2026-10-06).
  Never commit to `main`, and commit only when the owner asks.
- Android must behave exactly as at its baseline (above). Keep iOS differences
  behind `Platform` checks or `.ios.tsx` files, never by changing shared
  behaviour. After adding, changing or deleting a platform file, export that
  platform and look for its code in the bundle (AGENTS.md § Linting and
  Validation).
- No new library without the owner's approval (AGENTS.md § Decision Making &
  Clarifications). A native change needs a new development build: say so.
- Prove it where you can: on the owner's iPhone over Metro, with a control run that
  fails without the fix, and say plainly what was seen and what wasn't.
- Before finishing: `npm run typecheck`, `npm run lint` and `npm test` pass; give
  the owner the standing Android checklist and an iOS checklist for the new
  feature.
- Record the build in AGENTS.md, and end the report with § Owner reminders' open
  items, one line each.

**The standing Android checklist** (every series prompt reuses and extends it):
- `npm run typecheck`, `npm run lint` and `npm test` pass, and the Android bundle
  exports (`npx expo export --platform android --no-minify --no-bytecode
  --output-dir <a folder outside the repo>`; one platform at a time, since two at
  once ran out of memory).
- On the owner's Android development build (made again after any native change):
  M10, M11 and delete account still speak Google Play, and a Test Store purchase
  works; a real new-chapter alert pops up; a download lands in `downloads/` and
  carries on after leaving the app; a chapter starts within a few seconds, shows
  its lock-screen controls, pauses on unplug and when YouTube starts, and
  autoplays into the next chapter with the screen off; the tab bar draws with no
  `expo-blur` error.

Sources read on 2026-10-08, to re-read (Apple changes its rules):
https://developer.apple.com/app-store/review/guidelines/ (1.1.4, 2.1, 2.3.6, 3.1.2,
4.8, 5.1.1),
https://developer.apple.com/forums/thread/707364 (token revocation),
https://developer.apple.com/forums/thread/810473 (the age-rating change),
https://developer.apple.com/forums/thread/794410 (the icon's alpha channel),
https://expo.dev/blog/app-store-connect-minimum-sdk-26,
https://clerk.com/docs/expo/guides/configure/auth-strategies/sign-in-with-apple and
https://resend.com/docs/knowledge-base/sending-apple-private-relay.

Do not:
- write code, change configuration, install anything or start a build in this
  prompt.
- install `expo-apple-authentication` or any library: ask first.
- create a second Clerk application for iOS (AGENTS.md rule 5).
- change Android's behaviour, its build profiles, or its native patches.
- plan anything that needs the service-role key in the app (rule 1).
- use a design frame as an App Store screenshot, or generate artwork for the icon.
- put an Apple ID, a password, a key, a token or a personal email address in a
  prompt or in AGENTS.md: both repos are public (AGENTS.md § Decisions —
  2026-10-02, "The GitHub repos are public").
