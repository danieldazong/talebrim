Read AGENTS.md first and follow it strictly. Do only what is on this page.

# 28h — App Store: TestFlight first, then App Review

> **Written 2026-10-08** by prompt 28 (the audit), from the code on the `ios` branch,
> `eas.json`, `app.json`, `lib/analytics.ts`, the public Privacy page and Apple's, Expo's
> and EAS's pages as read that day (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as
> built"; 2026-10-07, "Sharing the iPhone app with friends"). Review it against the code
> and AGENTS.md again before building ("Review prompt 28h against the code and AGENTS.md,
> and revise it."), then stop.
>
> **Kind: new build work, and mostly forms.** Part A makes the first **store build** and puts
> it in **TestFlight**, which is also how friends test (a friend can't be sent an `.ipa` as a
> file, and the development build is no use to them: it holds no app code). Part B fills the
> App Store listing and sends the app to **App Review**. Part A can run any time after 28a;
> **recommended after 28b and 28c**, so friends test a build whose audio and sign-in work (the
> answer to Q7 says when). Part B runs only when 28a to 28g are done, or the owner waives one.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **28a is done**, and the app record exists in App Store Connect (28g Owner task 2).
2. The owner has answered **Q5** (how the uncommitted `ios` work lands: a store build must
   come from a **committed tree** so it can be reproduced and tagged), **Q6** (the age gate)
   and **Q7** (when TestFlight).
3. **The icon is valid** (28a) and, for Part B, the owner has **screenshots at an accepted
   size** or a plan for them (Owner task 5).
4. For Part B: the **Paid Applications Agreement is active** and the three subscriptions
   exist (28g), because the first subscriptions are reviewed with the first version.

## Owner tasks for this prompt, one dashboard at a time

**1 · App Store Connect: an API key for `eas submit`** — *blocks Part A.* Users and Access →
Integrations → **App Store Connect API** → Team Keys → **+**: name "EAS Submit", access **App
Manager**; download the `.p8` once, note the Key ID and Issuer ID. The owner gives it to EAS in
their own terminal: `npx eas-cli credentials --platform ios` → App Store Connect API Key → set
up. It is never pasted into a chat or a file, and is not the 28g In-App Purchase key.

**2 · EAS: the production environment** — *blocks Part A.* The store build embeds its
JavaScript, so it can't read `.env.local`. In the owner's terminal, one at a time,
`npx eas-cli env:create --environment production` for each of these **public client values**:
`EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY`
(the **development** instance's: rule 5), `EXPO_PUBLIC_POSTHOG_KEY`, `EXPO_PUBLIC_POSTHOG_HOST`
and `EXPO_PUBLIC_REVENUECAT_IOS_KEY` (the `appl_…` key). **Never** `EXPO_PUBLIC_DEVELOPER_EMAIL`,
`EXPO_PUBLIC_POSTHOG_DEBUG` or a `test_…` RevenueCat key, and not `eas env:push` of
`.env.local`, which would carry them. (Android's `goog_…` key joins the same environment at
prompt 22's step 17.)

**3 · TestFlight testers** (App Store Connect → the app → TestFlight) — *Part A.*
- **Internal testing:** people added under Users and Access (up to 100), no Apple review. Create
  a group, add the build to it, and they install through the TestFlight app.
- **External testing** (friends, up to 10,000): create a group, add the build, give the testers'
  emails or turn on a **public link**. **The first build of a version goes through Beta App
  Review** (a short form: what to test, a contact, the demo account of Owner task 6). Each build
  lasts 90 days. Testers need only the TestFlight app; no device registration, no Developer Mode.

**4 · App Store Connect: the listing** — *Part B.* The agent drafts the text in the chat (or in
`docs/store-listing.md`: public words only); the owner pastes and decides:
- **Name** (30 characters, unique on the store), **subtitle** (30), **description** (up to 4,000;
  include the **Terms of Use** link, `https://talebrim.com/terms`, here or in the License
  Agreement field), **keywords** (100 characters, comma-separated, none repeating the name),
  **promotional text** (170), **category** (Books; a secondary of the owner's choice),
  **copyright** ("2026 Nouvrix LLC"), **support URL** `https://talebrim.com/help`, **marketing URL**
  `https://talebrim.com`, **privacy policy URL** `https://talebrim.com/privacy`. The account-deletion
  page `https://talebrim.com/delete-account` is Google's form field; Apple wants deletion *in the
  app*, which M11 has.
- **Content Rights:** App Information asks whether the app contains third-party content. The
  stories are Nouvrix LLC's "or their authors' and licensors'" (the Terms): the owner answers.
- **Availability:** the storefronts the owner wants. Under Pricing and Availability, the owner
  can switch off availability on **Apple silicon Macs and Apple Vision Pro** (an iPhone app is
  offered there by default; recommended off for version 1: the layout is a phone's).
- **Price:** Free, with the subscriptions from 28g.

**5 · Screenshots** — *Part B.* Apple's screenshot page (read 2026-10-08) requires, for the
iPhone with a Dynamic Island, **1179 × 2556 or 1206 × 2622 pixels**, one to ten images,
`.png` or `.jpg`, **no alpha channel**; larger phones' sizes are accepted and smaller ones scaled.
They must show the running app. **The owner's iPhone is a 414 × 896pt phone on iOS 18**: at
pixel ratio 2 (iPhone XR, 11) a capture is 828 × 1792, **not an accepted size**; at ratio 3
(XS Max) it is 1242 × 2688, a 6.5-inch capture. The agent reads the ratio over Metro
(`PixelRatio.get()`) and tells the owner. Routes: a borrowed iPhone 15 or later; **EAS Simulator**
screenshots of a current iPhone (28d: paid, limited access, the owner's yes first); or scaling a
capture to the exact size with its proportions kept. The agent never composes, edits or invents a
screenshot beyond that: this project generates no art (AGENTS.md § Image Generation Rules), and a
design frame is never a screenshot. Marketing frames and captions are the owner's.

**6 · The review reader** — *Part B, and Beta App Review.* Guideline 2.1(a) wants working
demo credentials and a live backend. The reader is a Clerk **development-instance** account whose
address is a `+clerk_test` address, which signs in with a **fixed code** and sends no email (Decisions
— 2026-09-28, "Audio storage policy": reader B). It has no `metadata.role`. The owner enters
its address and the code **in App Store Connect only** (App Review Information → Sign-in
required): no credential goes in AGENTS.md or a prompt (both repos are public). **This holds only
while the store build uses the Clerk development instance;** if the dashboard's production cutover
lands first, a reviewer can't receive an email code and the review reader needs another way in
(a decision then).

## Part A — the store build and TestFlight

### What the sources say

- `eas.json` has `development` and `production` (Node 24.15.0 pinned, environment `production`,
  `autoIncrement`, an Android `app-bundle`); no `submit` section. `appVersionSource` is remote, so
  EAS counts the iOS build number. A new store profile must repeat `"node": "24.15.0"`.
- Apple has required uploads built with Xcode 26 or later since 2026-04-28; confirm the build log's image.
- `eas submit` needs the app record to exist and the app's numeric **Apple ID** as `ascAppId`
  (a public number); the ASC API key (Owner task 1) is the recommended credential. A build appears
  in TestFlight after processing, usually 10 to 15 minutes. `eas build --auto-submit` hands a finished
  build to `eas submit`.
- **The export-compliance answer is already in `app.json`** (28a, `usesNonExemptEncryption:
  false`), so App Store Connect doesn't ask per build.
- **Privacy manifests.** Apple emails an ITMS-91053 "Missing API declaration" within minutes of an
  upload if a required-reason API has no declared reason; Expo's guide says to submit and answer,
  adding the reasons to `ios.privacyManifests`. A scan of `node_modules` on 2026-10-08 found a
  `PrivacyInfo.xcprivacy` inside expo-application, expo-constants, expo-device, expo-file-system,
  expo-notifications, expo-system-ui, async-storage and react-native, and none inside
  expo-audio, expo-blur, expo-secure-store, netinfo, posthog-react-native, reanimated, gesture-handler,
  screens, safe-area-context or react-native-purchases. A missing file isn't a finding (a pod can carry
  its own); it says where to look if the email names a category.
- **A purpose-string risk.** `microphonePermission: false` leaves `NSMicrophoneUsageDescription`
  out, and `expo-audio` links recording code (`AudioRecorder.swift`). Apple's upload check
  (ITMS-90683, "Missing purpose string") flags an app that references a privacy-sensitive API
  without its Info.plist string. *Unproven here: the first upload answers it.* If it fires, set
  `microphonePermission` to a truthful string ("Talebrim never records audio.") and upload again;
  Android keeps `recordAudioAndroid: false`.

### Steps

1. **Re-audit** `app.json`, `eas.json`, `.easignore`, `lib/analytics.ts` and the Privacy page
   (talebrim.com/privacy) against this page. Confirm the tree is committed (Q5) and which commit
   the build comes from.
2. **`eas.json`:** add an `ios` section to `production` only if the CLI needs one, and a
   `submit.production.ios.ascAppId` (the numeric id, public). Add a `testflight` profile only if the
   owner wants a build that differs from `production` (a different environment); otherwise TestFlight
   uses `production`. Do **not** touch the Android keys of `production` or add Android submit settings.
3. **The build, in the owner's terminal** (first credentials need their Apple login):
   `EAS_NO_VCS=1 npx eas-cli build --profile production --platform ios` (PowerShell:
   `$env:EAS_NO_VCS=1; …`), then `npx eas-cli submit --platform ios --profile production --id <BUILD_ID>`,
   or `--auto-submit` on the build. Confirm the **Xcode version** in the log and the build number.
   `EAS_NO_VCS=1` builds the working tree, so only a clean, committed tree is reproducible: say so.
4. **Read Apple's answer.** Check the emails for ITMS-91053 and ITMS-90683 and fix them (above).
   `eas submit:list --platform ios --json` and the App Store Connect → TestFlight page show the
   processing state; an upload is not "available to testers" until processing, compliance and the
   group's build assignment are done. Report the furthest state actually seen.
5. **TestFlight.** Add the build to the internal group, install it on the iPhone (it **replaces the
   development build**: same bundle ID), and run the iOS checklist. Then, if the owner wants friends:
   the external group, Beta App Review, and the invite or the public link.
6. **Record it** in AGENTS.md: build id, Xcode, commit, the emails Apple sent, what was seen.

### Part A iOS checklist (the TestFlight build, no Metro)

- It opens with its embedded JavaScript; sign in (email code; Google; Apple); Discover loads.
- **Production push:** Notify me, then an alert from the live job arrives and its tap opens the story:
  the token is for **production** APNs now (28e's second environment).
- **Background audio**, the lock screen and autoplay (28b's A to D) on this build.
- A **sandbox** subscription buys (TestFlight purchases are free sandbox purchases, and their
  renewals are far slower than a development build's: RevenueCat's sandbox page, read 2026-10-08).
- No development tools: Profile shows no "Development" group, even for the owner's account (they
  are `__DEV__`-only); no Test Store dialog; `billingAvailable()` is true with the `appl_…` key.
- The version line reads "Version 1.0.0 (N)" with N the EAS build number.

## Part B — the listing and App Review

### Steps

1. **Re-read Apple's pages that day**: the guidelines (1.1.4, 2.1, 2.3.6, 3.1.2, 4.8, 5.1.1,
   4.5.4), the age-rating values page, the screenshot specifications, and 28g's subscription
   pages. Apple changes them.
2. **The listing draft** (Owner task 4), from the app as it is: what it is (serialized romance,
   werewolf, vampire and fantasy fiction to read and listen to), what a reader gets (read/listen
   with one shared place, offline downloads, new-chapter alerts), what the subscription gives
   (Talebrim Unlimited opens every chapter). **Nothing invented**: no chapter counts, no ratings,
   no "#1", no price (prices come from App Store Connect), no claim the app can't back up.
3. **App Privacy** (App Store Connect → the app → App Privacy). A **draft to re-derive from the
   code and the live Privacy page at build time, for the owner to confirm line by line:**
   | Data | Where it comes from | Linked to the reader | Used for |
   | --- | --- | --- | --- |
   | Name, email address | Clerk (sign-in, Apple's private relay address included) | yes | account, support |
   | User ID (the Clerk id) | every service keys on it | yes | account, analytics |
   | Product interaction | PostHog events (`lib/analytics.ts`: ids and fixed words) | yes | analytics |
   | Purchase history | RevenueCat and the `entitlements` mirror | yes | unlocking chapters |
   | Other user content | reading places, My List, unlocks; support messages | yes | the app's function; support |
   | Push token | Expo push through `push_tokens` | yes | alerts |
   | **Check:** IP address, city and country | Clerk keeps them in session activity (check its dashboard) | — | if kept beyond the request, "Coarse Location" is collected |
   Not collected: precise location, contacts, photos, health, financial info, crash logs (no
   crash SDK). **Tracking: none** — no advertising ID, no cross-app tracking, no ATT prompt (version
   1 has no ads). The Privacy page must say the same (Decisions — 2026-10-01, "Legal pages…").
4. **Age rating** (App Information → Age Rating → Edit). Apple's tiers are now 4+, 9+, 13+, 16+ and
   18+ (the old 12+ and 17+ went), with questions on mature or suggestive themes, sexual content or
   nudity, graphic sexual content, profanity, horror, violence, substances and capabilities
   including **age assurance** (None / Infrequent / Frequent, or Yes / No). Apple's page (read
   2026-10-08): *frequent mature or suggestive themes force 16+; frequent sexual content or nudity
   force 18+.* **The owner answers honestly after reading what the live catalogue contains**
   (guideline 2.3.6: a wrong rating can trigger an inquiry). Every live book is `mature_17`,
   labelled "Mature 18+"; expect 18+. The EAS Metadata `advisory` schema predates this
   questionnaire (it still has `seventeenPlus`): do not set the rating through it. Apple's
   announcement says a developer can choose a higher rating than the one calculated; check the
   control in App Store Connect.
5. **Guideline 1.1.4 and the catalogue.** "Explicit descriptions or displays of sexual organs or
   activities intended to stimulate erotic rather than aesthetic or emotional feelings" is not
   allowed. App Review can open any free chapter (chapters 1 to 3 of every story are free) and
   the stories the reviewer reaches. **Before submitting, the owner reads the free chapters and
   the book descriptions of every published story against 1.1.4,** and keeps a draft anything
   doubtful. The agent cannot judge fiction for the owner and doesn't pretend to.
6. **The age gate (Q6).** Apple's guidelines (read 2026-10-08) contain no rule that an 18+ app
   build an age gate; the 18+ rating itself lets Apple restrict downloads by Apple Account age.
   AGENTS.md § Content Rules says "Show the age gate before content access", and M1 says "You must
   be 18+ to use Talebrim" beside the Continue buttons. The owner decides: **recommended: M1's line
   is enough for version 1, with the rating at 18+**, and an explicit one-tap "I am 18 or older"
   step added only if the owner wants it; a date-of-birth gate collects data nothing needs. Apple's
   age-assurance tools (the Declared Age Range API) and the state laws behind them (Texas, Utah,
   Louisiana, 2026) are moving: re-read Apple's developer news that day and record what applies.
7. **App Review Information** (the version page): the contact (name, phone, `support@nouvrix.com`
   as the email), the **review reader** (Owner task 6), and **notes**, which say, briefly: how to
   sign in (email → the fixed code; Apple and Google also work); that the app is a reader of
   serialized fiction with narration; where the mature content is and how it is gated (the "Mature
   18+" label on the story page, M1's 18+ line, the 18+ rating); **Profile → See plans** for the
   subscription and **Restore purchase**; **Profile → Delete account** for deletion; that alerts are
   opt-in per story; that background audio is the narration. A sandbox purchase works for the
   reviewer.
8. **Attach the subscriptions** to the version (the "In-App Purchases and Subscriptions" section of
   the version page); choose the TestFlight build that is the release candidate; pick **manual
   release** after approval (recommended: the owner presses the button when ready).
9. **Submit.** In App Store Connect: **Add for Review**, inspect the draft, **Submit for Review**
   (the owner does this; the agent never does). Answer App Review's messages the same day. Typical
   outcomes and the fixes (re-read Apple's reasons rather than guessing): 4.8 (Sign in with Apple
   missing or wrong: 28c), 3.1.2 (the paywall's disclosures: 28g), 2.1 (a crash or a login the
   reviewer can't pass), 5.1.1 (deletion hard to find), 1.1.4 or 5.x (content), 2.3.x (metadata that
   doesn't match the app).
10. **After approval:** release it; tag the commit (`ios-v1.0`) only if the owner asks; update
    AGENTS.md and the Owner reminders; the iOS series ends.

## iOS checklist (Part B)

The listing has no placeholder text and every URL answers 200; the screenshots are an accepted
size, show the running app, and have no alpha; the privacy answers match the Privacy page and the
code; the age rating is the owner's honest answer; the review reader signs in on the **TestFlight
build** with the credentials as typed into App Store Connect; the subscription products are Ready
to Submit and attached; Terms and Privacy open from M10; deletion works; Restore works; the build
is the one that was tested.

## Android checklist (prove Android unchanged)

- `npm run typecheck`, `npm run lint` and `npm test` pass, and the Android bundle exports
  (`npx expo export --platform android --no-minify --no-bytecode --output-dir <a folder outside
  the repo>`; one platform at a time, since two at once ran out of memory).
- `eas.json`'s Android settings, `app.json`'s `android` block and the Android introspection are
  unchanged from 28a's recording; the `production` profile still builds an app bundle.
- On the owner's Android development build: M10, M11 and delete account still speak Google Play,
  and a Test Store purchase works; a real new-chapter alert pops up; a download lands in
  `downloads/` and carries on after leaving the app; a chapter starts within a few seconds, shows
  its lock-screen controls, pauses on unplug and when YouTube starts, and autoplays into the next
  chapter with the screen off; the tab bar draws with no `expo-blur` error.

**How Android is protected:** this prompt adds an iOS `submit` section and (if needed) an iOS-only
profile, public listing text and EAS environment values; it edits no source file and no Android
key. The environment's RevenueCat Android key is set separately (prompt 22 step 17) and is never a
`test_…` key.

**Build rules** (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"): work on the `ios`
branch and commit only when the owner asks; Android stays exactly as at its baseline, with iOS
differences behind `Platform` checks or `.ios.tsx` files; no new library without the owner's
approval; a native change needs a new build, so say so; prove it where you can and say plainly what
was seen and what wasn't; `npm run typecheck`, `npm run lint` and `npm test` pass before you
finish; record the build in AGENTS.md and end the report with § Owner reminders' open items, one
line each.

Do not:
- submit for review, invite testers, release, set a price, or change App Store Connect or EAS
  environment values yourself: the owner does every outward-facing step, and a TestFlight build
  that friends can install is outward-facing too.
- put an Apple ID, a `.p8` key, an Issuer ID, the review reader's address or code, or any token in
  a prompt, AGENTS.md, a commit or the chat (both repos are public).
- use `eas env:push` of `.env.local`, ship a `test_…` RevenueCat key or `EXPO_PUBLIC_DEVELOPER_EMAIL`.
- use a design frame as a screenshot, or generate, caption or composite artwork.
- set the age rating or the privacy answers for the owner, or write claims the app can't prove.
- build from an uncommitted tree for a build that will be tagged, or commit unless asked.

Sources read on 2026-10-08, to re-read: https://developer.apple.com/app-store/review/guidelines/ ;
https://developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions ;
https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications ;
https://docs.expo.dev/submit/ios/ ; https://docs.expo.dev/guides/apple-privacy/ ;
https://docs.expo.dev/build/internal-distribution/ ;
https://developer.apple.com/help/app-store-connect/test-a-beta-version/testflight-overview/ ;
`.claude/skills/eas-app-stores/references/testflight.md` and `ios-app-store.md`.
