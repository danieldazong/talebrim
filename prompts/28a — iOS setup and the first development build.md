Read AGENTS.md first and follow it strictly. Do only what is on this page.

# 28a — iOS: setup and the first development build

> **Written 2026-10-08** by prompt 28 (the audit), from the code on the `ios`
> branch, the installed Expo SDK 57 sources and Apple's, Expo's and Clerk's pages as
> read that day (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"). Review
> it against the code and AGENTS.md again before building ("Review prompt 28a
> against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work.** App configuration, Apple's credentials and the first
> development build. It rebuilds nothing the iPhone has already shown working in
> Expo Go (billing, alerts, downloads, the tab bar).
>
> **Why it is first.** Every later prompt needs a build on the iPhone: background
> audio and the lock screen (28b), native Sign in with Apple (28c), Talebrim's own
> push identity (28e). And it holds the longest lead time of the series, Apple's
> enrolment, which is the owner's and does not wait for any code.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **The owner has answered prompt 28's questions that this page needs** (AGENTS.md
   § Decisions — 2026-10-08, "Prompt 28 as built"): the bundle ID (Q1), the Sign in
   with Apple route (Q2: if native, this page installs its library before the first
   build, so 28c needs no second build), and iPhone-only (Q3). The commit question
   (Q5) does not block a development build: EAS builds the working tree.
2. **The Apple Developer Program membership is active**, and the Team ID is known.
3. **The app icon exists** at `assets/Image/app-icon.png`: 1024 × 1024, PNG, **no
   alpha channel** (Owner reminders 3). This project never generates art.
4. **The iPhone is registered with EAS** (`eas device:create`), runs iOS 16.4 or
   later (Expo SDK 57's floor; the owner's runs 18.7.10), and Developer Mode can be
   turned on (step 7).
5. **The owner is logged in to EAS on the PC** (`npx eas-cli whoami` prints their
   Expo account).
6. **Alerts are turned off in Expo Go** (Profile → New chapter alerts → Turn off),
   or the account holds Expo Go's push token and the new build as well, and the
   iPhone gets every alert twice (Decisions — 2026-10-06, "Alerts in Expo Go on the
   iPhone").

If any is false, say which and stop. The first three are the owner's; the agent
never asks the owner to paste an Apple ID, a password, a code or a key into the
chat, and puts none in a file.

## Owner tasks for this prompt, one dashboard at a time

Start the first today: it has the longest lead time of the whole series.

**1 · Apple Developer Program** (developer.apple.com) — *blocks everything on the
iPhone; days to weeks for an organization.*
1. Choose the account type. **Organization (recommended): Nouvrix LLC**, the
   operator the Terms name, so the company, not a person, is the App Store seller.
   Apple's requirements (its enrolment page, 2026-10-08): a legal entity (no DBAs
   or trade names), a **D-U-N-S Number**, legal binding authority for the person
   enrolling (they become the Account Holder), a public website with a domain, and
   a work email and phone on that domain. **Individual** is quicker: an Apple
   Account with two-factor authentication and the person's legal name, which is
   then the seller's name on the App Store.
2. Organization only: look up Nouvrix LLC's D-U-N-S Number at
   developer.apple.com/enroll/duns-lookup. If it has none, request one through that
   page; the same number serves the Google Play organization account
   (Owner reminders 1).
3. Enrol at developer.apple.com/programs/enroll: sign in with the Apple Account,
   start the enrolment, choose the entity type, fill in the details, pay US$99 for
   the membership year, and wait for Apple's approval email (Apple verifies an
   organization, sometimes by phone).
4. When active: developer.apple.com/account → Membership details → **Team ID**
   (ten characters). Tell the agent the Team ID; it is not a secret.

**2 · The app icon** — *blocks this prompt's build and 28h.* A 1024 × 1024 PNG at
`assets/Image/app-icon.png`, saved as RGB with **no alpha channel**. Apple fails a
large icon with transparency, and an all-opaque RGBA file can fail too, so export
it without alpha rather than with a solid background. The existing
`assets/Image/logo.png` (192 × 172, RGBA) is the splash and header logo, not an icon.
Google Play needs its own icon and graphics later (prompt 22's Part C).

**3 · The iPhone** (in the PC's terminal, then on the phone) — *blocks the build.*
1. `npx eas-cli device:create`. Choose **Website**, and open the link it prints on
   the iPhone in Safari. Allow the configuration profile, then Settings → Profile
   Downloaded → Install. That registers the phone's UDID with your Apple team.
2. Apple can take 24 to 72 hours to accept a new device on a new membership. A
   device added after a build needs the build re-signed or rebuilt.
3. **Developer Mode:** Settings → Privacy & Security → Developer Mode → on, then
   restart. If the switch is missing, install the build first (step 7): iOS adds
   it when the first developer-signed app arrives, then asks for the restart.

**4 · Clerk** (dashboard.clerk.com → the Talebrim application, **development
instance**: rule 5) — *blocks 28c; do it now so the first sign-in works.*
1. Configure → Native applications → **iOS** → add the app: the **Team ID** (App ID
   Prefix) and the **bundle ID**.
2. Configure → SSO connections → **Apple** → enable it for sign-up and sign-in.
3. Leave the existing allowlist entry `talebrimapp://sso-callback` as it is: the
   iPhone's browser sign-in (Google) returns to the same scheme.
Do not create a second Clerk application (rule 5).

**5 · EAS credentials, during the build itself** (step 6). EAS asks for the Apple
login and a two-factor code **in the owner's own terminal**; the owner types them
there. EAS then creates the distribution certificate, the ad hoc provisioning
profile for the registered phone and, when it offers, the **push key (APNs): say
yes** (28e needs it).

## Steps

1. **Re-audit this page against the code.** `app.json` has no `ios` block today (the
   bundle ID Expo reports is its placeholder, `com.placeholder.appid`), no icon on
   either platform, and plugins `expo-router`, `expo-splash-screen`, `@clerk/expo`,
   `expo-secure-store`, `expo-audio` (`enableBackgroundPlayback`,
   `microphonePermission: false`) and `expo-notifications`. `eas.json` holds
   `development` (internal distribution, `developmentClient`) and `production`, each
   with `"node": "24.15.0"` at the profile level, so both already apply to iOS.
   Record the Android introspection first, to compare after: `npx expo config --type
   introspect` (write its output outside the repo, in the scratchpad).
2. **`app.json`'s `ios` block**, and nothing else in the file except the plugin below:
   ```json
   "ios": {
     "bundleIdentifier": "com.talebrim.app",
     "supportsTablet": false,
     "icon": "./assets/Image/app-icon.png",
     "config": { "usesNonExemptEncryption": false }
   }
   ```
   - The bundle ID is the owner's answer to Q1; `com.talebrim.app` matches Android.
   - `supportsTablet: false` is Q3. The app then runs on an iPad in compatibility
     mode; App Store Connect lets the owner opt out of Mac and Vision availability
     (28h).
   - `ios.icon`: before writing the path, read the PNG's header: width and height
     1024, colour type 2 (RGB) or a type with no alpha. **If it has an alpha
     channel, stop and tell the owner; do not flatten it yourself** (that changes
     their artwork).
   - `usesNonExemptEncryption: false` declares that the app uses only the system's
     encryption for HTTPS and sign-in, which is exempt. It is a legal declaration:
     **the owner confirms it**, and it spares App Store Connect's per-build
     question.
   - **Leave `ios.deploymentTarget` alone** (Expo SDK 57's floor is iOS 16.4, from
     the `ExpoModulesCore` and `expo-audio` podspecs; React Native's own is 15.1).
     The oldest supported iPhone is then the iPhone 8 / X generation, and the
     smallest screen 375 × 667pt (iPhone 8, SE 2nd and 3rd generation): 28d tests it.
   - Add **no** `infoPlist` strings, no `googleServicesFile` for iOS (Firebase is
     Android's push path; iOS uses APNs), and no `associatedDomains`.
   - **If Q2 was "native on iOS"** and the owner approved the library: `npx expo
     install expo-apple-authentication`, add `"expo-apple-authentication"` to
     `plugins` (Clerk's page names it), and rewrite the lock file with `npx
     npm@11.12.1 install --package-lock-only` (Decisions — 2026-09-25,
     "Development build"). This only puts the native module into the first build;
     28c writes the code. Otherwise add nothing.
3. **`eas.json`: expect no change.** `development` already builds a signed iOS app
   for registered devices (internal distribution is ad hoc on iOS). Do not add a
   simulator profile (there is no Mac), and leave `production` and `submit` for 28h.
   If `eas build` offers to add keys, review them first. Confirm the build image's
   Xcode in the first build's log (step 6): Apple has required uploads built with
   Xcode 26 or later since 2026-04-28, and Expo's default image for SDK 54 and 55
   does; this app is on SDK 57.
4. **Prove the configuration without a Mac.** `npx expo config --type introspect` for
   iOS must show: bundle ID `com.talebrim.app`; `UIBackgroundModes` containing
   `audio` (from `expo-audio`); `ITSAppUsesNonExemptEncryption` false; the
   `aps-environment` entitlement (`expo-notifications`); the Sign in with Apple
   entitlement (`@clerk/expo`, plus `expo-apple-authentication` if installed);
   `UIUserInterfaceStyle` dark; portrait only; iPhone only; **no
   `NSMicrophoneUsageDescription`** (28h: Apple may flag it). The **Android part of
   the introspection must equal step 1's recording**, byte for byte. Run `npx
   expo-doctor`. Then export each platform, one at a time:
   `npx expo export --platform ios --no-minify --no-bytecode --output-dir <folder
   outside the repo>`, then the same for `android`.
5. **Typecheck, lint, tests** (`npm run typecheck`, `npm run lint`, `npm test`): no
   source changed, so they pass as before.
6. **The build, run by the owner in their terminal** (it needs their Apple login).
   Give the owner this command, and walk them through its prompts:
   - PowerShell: `$env:EAS_NO_VCS=1; npx eas-cli build --profile development --platform ios`
   - Git Bash: `EAS_NO_VCS=1 npx eas-cli build --profile development --platform ios`

   Expect, in order: the Apple login and code; "Generate a new Apple Distribution
   Certificate": yes; the registered iPhone listed for the ad hoc profile;
   **"Set up push notifications": yes**; EAS syncing capabilities onto the App ID
   (Push Notifications, Sign in with Apple, In-App Purchase is on by default). When
   the log appears, read these lines: the Xcode version; `Applying patches`
   (`patch-package` runs on EAS and applies the Android-only `expo-audio` patch to
   files iOS never compiles: harmless); and whether **ExpoAudio compiled from
   source or came prebuilt** (search the log for `ExpoAudio`): 28b needs the answer
   to know whether an iOS patch is possible (`expo.autolinking.apple.buildFromSource`).
   The build takes 15 to 30 minutes and uses EAS plan resources; say so.
7. **Install:** the build page gives a QR code and an install link. Open it on the
   iPhone, install, then turn on Developer Mode if iOS asks (Owner task 3). Start
   Metro with `npx expo start` (a development build is the default target; `--go`
   is Expo Go). The first launch asks for **Local Network** access to find Metro:
   Allow. Open the project from the launcher. If the PC's Wi-Fi blocks the phone,
   use `npx expo start --tunnel`.
8. **Smoke test** (the iOS checklist below). Fix nothing outside this prompt's
   scope: list what is wrong and which prompt owns it.
9. **Record it** in AGENTS.md under Decisions: the Team ID is not recorded (not a
   secret, but not needed), the build id, the Xcode version, whether ExpoAudio was
   compiled from source, and anything the smoke test found. Update § Owner
   reminders: remove only what the owner confirms done. Then ask the owner:
   **"Do you want to run TestFlight so friends can test?"** (Owner reminders 3;
   Decisions — 2026-10-07, "Sharing the iPhone app with friends"; the answer to Q7
   says when).

## iOS checklist

The owner runs it on the iPhone; the agent reads the app over Metro where it can.

- The app icon shows on the Home screen, and its name reads "Talebrim".
- Launch: the splash is the logo on the dark `bg`, with no white flash, and the
  app opens to the sign-in screen.
- The launcher finds Metro and the app loads (the bundle is about 18 MB).
- Sign in with an **email code**, then sign out and sign in with **Google**: the
  browser sheet opens and returns to the app through `talebrimapp://sso-callback`.
- Discover loads real data, with covers; a story opens (M4).
- A chapter plays **in the foreground**, with the silent switch on (the player sets
  `playsInSilentMode`), and its time runs.
- Profile reads "Version 1.0.0 (1)"; New chapter alerts shows Off (do not turn on:
  28e).
- No red box, and no LogBox notice that Expo Go did not show: list each new one.
- Not checked here, and owned elsewhere: background and lock-screen audio (28b),
  Apple sign-in (28c), layout on other phones (28d).

## Android checklist (prove Android unchanged)

- The Android half of `npx expo config --type introspect` equals step 1's recording.
- `npm run typecheck`, `npm run lint` and `npm test` pass, and the Android bundle
  exports (`npx expo export --platform android --no-minify --no-bytecode
  --output-dir <a folder outside the repo>`; one platform at a time, since two at
  once ran out of memory).
- On the owner's Android development build (made again after any native change; this
  prompt changes none of Android's): M10, M11 and delete account still speak Google
  Play, and a Test Store purchase works; a real new-chapter alert pops up; a
  download lands in `downloads/` and carries on after leaving the app; a chapter
  starts within a few seconds, shows its lock-screen controls, pauses on unplug and
  when YouTube starts, and autoplays into the next chapter with the screen off; the
  tab bar draws with no `expo-blur` error.

**How Android is protected:** only `app.json`'s `ios` block (and, if approved, an
iOS-inert plugin) changes. Nothing under `android`, no source file, no patch and no
Android profile is touched.

**Build rules** (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"): work on
the `ios` branch and commit only when the owner asks; Android stays exactly as at its
baseline; no new library without the owner's approval (the Q2 library is the one
approved exception, and only after the owner says yes); a native change needs a new
development build, and this prompt makes the first; prove it on the owner's iPhone
over Metro where you can, and say plainly what was seen and what wasn't; record the
build in AGENTS.md and end the report with § Owner reminders' open items, one line
each.

Do not:
- ask for, print, store or commit an Apple ID, password, two-factor code, `.p8` key,
  certificate or token; or put a personal email address in a file (both repos are
  public: Decisions — 2026-10-02, "The GitHub repos are public").
- start any EAS build the owner did not ask for, or any build outside this page.
- generate, edit or flatten artwork for the icon.
- create a second Clerk application, or point the iOS app at another Clerk instance
  (rule 5).
- add Firebase, a `GoogleService-Info.plist`, associated domains or an `infoPlist`
  string.
- change `production`, add a `submit` section or a `store` profile (28h), or touch
  Android's profile, package, patch or permissions.
- change source code to make the smoke test pass.

Sources read on 2026-10-08, to re-read: https://developer.apple.com/programs/enroll/ ,
https://docs.expo.dev/develop/development-builds/create-a-build/ ,
https://docs.expo.dev/build/internal-distribution/ ,
https://docs.expo.dev/versions/latest/config/app/ ,
https://expo.dev/blog/app-store-connect-minimum-sdk-26 and
https://clerk.com/docs/expo/guides/configure/auth-strategies/sign-in-with-apple .
