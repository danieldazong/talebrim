Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it owns
the schema, and its rules apply to everything in that repository.

# D34 — Release: Clerk production, builds, testing and submission

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 10.10, § 12.5, § 12.6, § 14.6, § 15.1, § 15.3,
> § 17 stage 6, § 18.2, § 18.3, § 19.1, § 19.5, § 20), `docs/MICRO-DRAMA-DESIGN.md` (§ 10.1,
> § 12, § 14), prompt 28h (written, never run), the dashboard's
> `docs/PRODUCTION-CLERK-CUTOVER.md` and its Deferred Security Tasks, the hand-offs D15,
> D18, D19 and D30 leave here, `app.json` and `eas.json` on the `ios` branch that day, and
> Apple's, Google's and Clerk's pages as read on 2026-12-02. Review it against the code and
> AGENTS.md before building ("Review prompt D34 against the code and AGENTS.md, and revise
> it."), then stop.
>
> **Kind: release work, mostly the owner's.** Configuration, the store builds, the forms,
> and small code (the icon settings, the Share link). Everything outward-facing waits for
> the owner's yes, and **the owner presses every Submit and Release, never the agent.**
> **The App Store goes first; Google Play follows** (the owner, 2026-12-02: iPhone first).
>
> **Why here.** D33 proved every money path in both sandboxes. What § 18.3 still needs is
> Clerk's production instance (architecture § 20, risk 2), the pages published, the art,
> and the builds the stores will review.
>
> **The calls the owner may flip:**
> - **One Clerk instance for everything after the cutover.** Every function trusts one
>   issuer (`CLERK_ISSUER`), so once it is production's, a development-instance token is
>   refused by all of them. Development builds (`.env.local`) and the local dashboard
>   (`.env`) move to production keys too; the development instance stays, unused, for a
>   rollback. This replaces the runbook's "local `.env` stays on the development instance",
>   written when the dashboard was the only client. *(Flip: the functions accept both
>   issuers, a change to their shared token check with its own HTTP proofs.)*
> - **The review account uses Clerk's test mode on the production instance:** a
>   `+clerk_test` address and the fixed code, because guideline 2.1(a) wants a demo account
>   and the sign-in sheet has no password field. Clerk calls test mode on production
>   "highly discouraged": anyone could then make unverified `+clerk_test` accounts, and
>   anyone who learned the review address could use it. It holds nothing of value.
>   *(Flip: a password path for review accounts, as its own prompt before submitting.)*
> - **Comments are on at the first submission, with the owner as the moderator** who
>   checks the queue every day (decided by the owner on 2026-12-02), once D23's filter,
>   Report and Block are proven on both phones **and the word list isn't empty** (the owner,
>   2026-12-02). Otherwise
>   `comments_enabled` is off and the review notes say comments exist and are off
>   (guidelines 2.3.1(a), 2.5.19); turning them on later goes with a version whose notes
>   describe them. *(Flip: off for the first version whatever the moderator.)*
> - **Merge before building:** `micro-drama` fast-forwards into `dev` and `main` with the
>   owner's yes, so every store build comes from `main`'s committed head. A tag only on
>   approval, if the owner asks (*proposed* `drama-v1.0`). *(Flip: build from
>   `micro-drama`, merge after approval.)*
> - **Release by hand:** Apple's "Manually release this version" and Google Play's managed
>   publishing. *(Flip: release on approval.)*
> - **The Share link is the sharer's own store page:** the App Store on an iPhone, Google
>   Play on Android (§ 12.5); no talebrim.com page until v1.1. *(Flip: both links.)*
> - **No marketing URL** in App Store Connect until talebrim.com has a public home page:
>   its `/` sends visitors to the admin sign-in. *(Flip: `https://talebrim.com/help`.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D33 is done,** every money path proven in both sandboxes and recorded, and D32a with
   it: both phones have passed every checklist.
2. **D15's drafts are read and approved by the owner** (its record holds the date of the
   yes), and the owner has answered this page's first three calls and D01's question 11 (the
   moderator).
3. **The owner has supplied the art** (Owner task 1). The agent never generates, edits or
   flattens art.
4. **The Apple Developer Program, App Store Connect's app record and the Play app exist**
   (D18, D33), and the owner can be at the PC for Part A: the dashboard and the development
   builds stop working for a few minutes during the cutover.
5. **Nobody else is editing either working tree.**

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · The art** (design § 14) — *blocks Part C.* The new logo (for the age check, Discover's
header and the dashboard's pages); the app icon at `assets/Image/app-icon.png`, 1024 ×
1024 PNG, RGB with no alpha channel (Apple fails an icon with one); for iOS 26's dark,
clear and tinted looks, an Icon Composer file if you have one; Android's adaptive icon
(foreground, background, monochrome layer); Android's notification icon, a white shape on
transparency; Google Play's 512 × 512 icon and 1024 × 500 feature graphic.

**2 · Clerk, the keys first** (the dashboard's Deferred Security Task 1; copy buttons only,
never the reveal eye) — *blocks Part A.* Production → API keys → + Add new key: it goes
into Vercel and Supabase at the cutover (task 4). Then delete the key exposed on 2026-09-19:
since the rollback nothing uses it (Vercel's Production scope holds the development keys;
check). Google Cloud → the OAuth client → Add secret → Clerk's production Google connection
→ delete the old secret (the runbook). The development key is rotated after the cutover,
wherever development is still used (nowhere, if the first call above stands).

**3 · Clerk, the production instance for the app** (dashboard.clerk.com → Talebrim →
Production; the runbook set most of this on 2026-09-19: confirm each) — *blocks Part A.*
1. Sessions → the claim `{"metadata": "{{user.public_metadata}}"}`; Integrations →
   Supabase on; email code sign-in on; the application name "Talebrim".
2. Native applications: the iOS app (Team ID, bundle ID `com.talebrim.app`); the allowlist
   `talebrimapp://sso-callback`; what Clerk asks for Android.
3. SSO connections: Google (custom credentials; the OAuth app published); Apple with
   custom credentials (Services ID, Team ID, Key ID, private key, and Clerk's return URL in
   Apple's portal), because Android uses Apple's browser flow (D25); what native Sign in
   with Apple on the iPhone needs on production (verify Clerk's page at review).
4. Settings → test mode (the second call above).
5. Users → the dashboard's admins: Metadata → Public → `{"role": "admin"}` each.

**4 · Vercel and Supabase, at the cutover** (Part A, step 3). Vercel: the runbook's steps 5
to 7 (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` as Config and `CLERK_SECRET_KEY` as Secret, in two
saves; `NEXT_PUBLIC_APP_URL`; redeploy). Supabase → Edge Functions → Secrets:
`CLERK_SECRET_KEY`, the production key. Supabase → Authentication → Third-Party Auth: both
issuers listed and enabled.

**5 · EAS** (in your own terminal; nothing pasted into a chat) — *blocks Part D.*
`EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` in the `production` environment becomes the `pk_live_`
key (`npx eas-cli env:update`). An App Store Connect API key for `eas submit`: App Store
Connect → Users and Access → Integrations → App Store Connect API → Team Keys → + (name
"EAS Submit", access App Manager), the `.p8` downloaded once, then
`npx eas-cli credentials --platform ios` → App Store Connect API Key. For Part E, a Google
service account for submissions (`npx eas-cli credentials --platform android`), or upload
each `.aab` by hand.

**6 · App Store Connect** (the app) — *Part D, steps 4 to 9; the forms and the buttons are
yours.*

**7 · Screenshots** (design § 14) — *Part D.* Apple requires the iPhone size "with Dynamic
Island (medium display)", 1179 × 2556 or 1206 × 2622 pixels (read 2026-12-02), one to ten,
no alpha, from the running app; every poster shown suitable for a 4+ audience, fictional
names, no prices (guidelines 2.3.3, 2.3.7, 2.3.8, 2.3.9). Your 414 × 896 pt iPhone captures
no accepted size: borrow an iPhone 15 or later, use EAS Simulator (the cost first), or scale
a capture keeping its proportions. Google Play's come from the Android build.

**8 · Google Play Console** (the app) — *Part E, after the App Store submission.* The store
listing (name, short and full description, icon, feature graphic, screenshots, category,
`support@nouvrix.com`, the privacy policy URL); App content (privacy policy; App access with
the review account; Ads: none; the content rating questionnaire; target audience 18 and
over; Data safety; the deletion URL `https://talebrim.com/delete-account`; Advertising ID;
a foreground service only if the manifest has one); managed publishing on; the production
release and Send for review.

## Steps

### Part A — Clerk production, with the dashboard (§ 15.1)

1. **Read** the runbook (`C:\Users\PC\Desktop\story-app-dashboad\docs\PRODUCTION-CLERK-CUTOVER.md`),
   Deferred Security Tasks 1 and 3, and every function that reads `CLERK_ISSUER` or
   `CLERK_SECRET_KEY` (`grep -rn "CLERK_" supabase/functions` in the dashboard repo; § 10.10
   adds `playback`, `video-admin` and `sync-purchases` to today's three). List them, and
   confirm each trusts one issuer. Read the issuer from
   `https://clerk.talebrim.com/.well-known/openid-configuration`, printing the issuer only.
2. **Owner tasks 2 and 3 are done:** confirm each by name, never by value.
3. **The cutover, in one sitting:**
   - Vercel's two keys and a redeploy; then the runbook's six verifications on
     talebrim.com. If the sign-in card fails as on 2026-09-19, run the runbook's "Start
     here next time" first, then roll everything back and stop.
   - The functions: the owner sets `CLERK_SECRET_KEY`; the agent sets `CLERK_ISSUER` to
     `https://clerk.talebrim.com` (a public value) with the owner's yes. Confirm both by
     `npx supabase secrets list`'s digests, never by printing.
   - The owner swaps `.env.local`'s publishable key and the dashboard's `.env` keys (the
     first call above); Metro restarts with `npx expo start -c`.
   - Proofs: on the iPhone's development build, sign in with an email code, Google and
     Apple; a viewer's `playback`, `sync-purchases` and `contact-support` (a labelled test);
     `delete-account` on a throwaway production account (200, then gone from Clerk), as on
     2026-10-01; in the dashboard, an admin's `video-admin` call and real counts. A
     development-instance token is now refused by a function (401): expected.
4. Rows written under development-instance ids belong to no production account. They stay;
   the owner decides whether the new tables' test rows go.

### Part B — the pages, the compute, comments and the review account

1. **The public pages,** by D15's hand-off: check every statement against the built app,
   "where to tap" lines included; move the drafts into `src/data/public-pages.ts` with
   `PUBLIC_PAGES` holding all five; add `src/app/(public)/community-guidelines/page.tsx`;
   delete the draft module and the preview route; set `updated` to the day of
   publication; put the new logo in the pages' header; the dashboard's `typecheck`, `lint`
   and `build`. Then, with the owner's yes, publish the established way (`dev` pushed,
   `main` fast-forwarded, Vercel deploys) and check live: the five pages answer 200,
   `/drafts/privacy` 404, each gives `support@nouvrix.com`, and the app's links (age check,
   sign-in sheet, Unlimited, Get coins, Profile) open them.
2. **The compute** (§ 17 stage 6, § 19.1): the owner reads the size (Supabase → Project
   Settings → Compute and Disk); the agent puts it beside D30's measured targets; the owner
   decides any upgrade (a few minutes' restart).
3. **Comments** (the third call above): the moderator's name, never an email, recorded.
   **The word list first:** read only its size (`select cardinality(comment_blocked_words)
   from public.app_config`), never its words. At 0, comments stay off, and the owner fills
   the list in or submits with comments off. Then the owner sets `comments_enabled` in the
   dashboard's App settings (D14).
4. **The review account** (the second call above): with test mode on, the owner signs up a
   fictional `…+clerk_test@example.com` address with the code `424242` (in the development
   build, which now uses production; in the TestFlight build if the first call is flipped):
   a free viewer, no plan, no coins. Its address and code are typed only into App Store
   Connect and Play Console. It signs in again on the TestFlight build (Part D).

### Part C — the art, the Share link and the merge

1. **The art** (Owner task 1). Read the icon's PNG header with a script (1024 × 1024, colour
   type 2: no alpha); if it has alpha, stop and tell the owner. In `app.json`: `icon`,
   `ios.icon` (an Icon Composer file if supplied and Expo SDK 57 takes one: verify),
   `android.adaptiveIcon` (foreground, background, monochrome), `expo-notifications`'
   `icon`, and `ios.config.usesNonExemptEncryption: false` once the owner confirms the app
   uses only exempt encryption (HTTPS and sign-in), a legal answer D18 left here. The splash
   stays as D18 set it (plain on iOS, the image the plugin needs under `android`). The logo
   through `src/constants/images.ts` on the age check (D17) and Discover's header (D24).
   `npx expo config --type introspect` to confirm; no `MISSING ASSET` marker left.
2. **The Share link** (the sixth call above; D19's `// TODO(store-link)`): one constant,
   *proposed* `src/constants/store.ts`, with the App Store's page
   (`https://apps.apple.com/app/id` and the app's numeric Apple ID) and Google Play's
   (`https://play.google.com/store/apps/details?id=com.talebrim.app`); the platform's link
   follows D19's "{Title} on Talebrim"; a pure helper, tested; the marker gone; the words
   flagged for the owner.
3. **Gates:** `npm run typecheck`, `npm run lint`, `npm test`, both bundle exports one at a
   time; D31's marker grep finds no `TODO(` in `src`.
4. **Commit and merge** (the fourth call above), only when the owner asks: this page's
   changes on `micro-drama`, then `git merge --ff-only` into `dev` and `main`, pushed with
   the owner's yes; if it isn't a fast-forward, stop. Never force-push. `EAS_NO_VCS=1`
   builds the working tree, so it must be clean.

### Part D — the App Store (first)

1. **`eas.json`:** `submit.production.ios.ascAppId`, the app's numeric Apple ID (public);
   nothing else in `production` changes. Audit EAS's `production` environment with a
   script that prints names and true or false only: the seven public values D33 listed,
   the Clerk key `pk_live_`, the RevenueCat keys `appl_` and `goog_`; no
   `EXPO_PUBLIC_DEVELOPER_EMAIL`, no `EXPO_PUBLIC_POSTHOG_DEBUG`, no `test_` key; D30's
   source-map secrets present by the names D30 recorded.
2. **The build,** in the owner's terminal (Apple may ask for a login only the owner types):
   `$env:EAS_NO_VCS=1; npx eas-cli build --profile production --platform ios`. Report the
   build id, the build number and the Xcode version (Apple wants Xcode 26 or later: prompt
   28h, re-check). Then `npx eas-cli submit --platform ios --profile production --id <BUILD_ID>`.
3. **Apple's answer:** read Apple's emails after the upload. ITMS-91053 (a required-reason
   API with no declared reason) is answered in `ios.privacyManifests` (Expo's guide); a
   missing purpose string likewise; rebuild. Report the furthest TestFlight state seen.
4. **TestFlight:** the internal group; install on the iPhone (it replaces the development
   build: same bundle ID); the iOS store-build checklist. Friends only if the owner wants:
   an external group, Beta App Review, the public link.
5. **The listing,** drafted in `docs/store-listing.md` (*proposed*; public words only) for
   the owner to paste: name, subtitle (30), description (4,000, with the Terms of Use
   link), keywords (100), promotional text (170), category (the owner's), support URL
   `https://talebrim.com/help`, privacy URL `https://talebrim.com/privacy`, no marketing URL
   (the seventh call above), copyright "2026 Nouvrix LLC", Content Rights (D01 question 1's
   answer), iPhone only (Mac and Vision off), free with in-app purchases. Nothing invented:
   no counts, ranks, prices or competitor words (§ 1.2; guideline 2.3.7).
6. **The owner's answers,** with the agent's drafts: App Privacy from D30's
   `docs/privacy-answers.md`, matching the published Privacy page and the event map, with
   no tracking; the age rating, answered honestly after the content review (guideline
   2.3.6; expect 18+); Accessibility Nutrition Labels, only what D32's table proved (if App
   Store Connect takes them only for a live version, right after release).
7. **The content review** (Apple 1.1.4, § 18.3): the owner watches every free episode of
   every live series and reads every logline, synopsis and poster, and takes down anything
   doubtful in the dashboard. The agent can't judge fiction for the owner and doesn't
   pretend to. Read Apple's current age-assurance pages that day and report what applies;
   changing the age check is its own prompt.
8. **App Review Information:** the contact (name, phone, `support@nouvrix.com`); the review
   account; notes saying what the app is (vertical drama for adults; guests watch the free
   episodes; the age check), where money is (the unlock sheet at a locked episode; Profile
   → Get coins; Talebrim Unlimited and Restore purchases), that bought coins never expire,
   the daily reward, comments (on, with the filter, Report, Block, the moderation queue and
   the Community guidelines; or off, as the third call says), Profile → Delete account,
   alerts asked for after My List, picture-in-picture as the one background mode
   (`UIBackgroundModes` `audio`, D18; guideline 2.5.4), captions on by default. Attach the
   plans and every coin pack to the version; choose the build tested; manual release.
9. **Before submitting:** the table below, every row with its evidence. Then the owner
   presses Add for Review and Submit for Review. Answer App Review the same day; a
   rejection is fixed in a new build, with Apple's words quoted in AGENTS.md.

### Part E — Google Play (after Part D)

1. `eas.json`: `submit.production.android` (track `internal`; the key in EAS's credentials,
   never the repo). The build, then `eas submit` or the owner's upload:
   `$env:EAS_NO_VCS=1; npx eas-cli build --profile production --platform android`.
   Play Console → App bundle explorer: list the permissions (`POST_NOTIFICATIONS`,
   billing; no `AD_ID` unless declared; no `FOREGROUND_SERVICE_MEDIA_PLAYBACK`: D18).
2. **Internal testing:** testers opt in and install from Play. Uninstall the development
   build first, with the owner's yes (Play signs with Google's key, so Android refuses one
   over the other, and the old data goes). The Android store-build checklist.
3. **The listing and App content** (Owner task 8), drafted in `docs/store-listing.md`; Data
   safety from `docs/privacy-answers.md`; the content rating answered honestly.
4. **Before submitting:** the same table for Google Play. Then the owner promotes the tested
   build to production and sends it for review. A personal developer account first needs 12
   testers opted in to a closed test for 14 days (Google's page, read 2026-12-02); an
   organization account doesn't.

## Before submitting (§ 18.3), once per store

| Check | Evidence |
| --- | --- |
| Every money path proven in both sandboxes | D33's record |
| Clerk production live for the app and the dashboard | Part A |
| The public pages updated and published | Part B, step 1 |
| The privacy answers match the analytics events | `docs/privacy-answers.md` against `src/lib/analytics.ts` and the Privacy page |
| Content reviewed against 1.1.4; the age rating honest | Part D, steps 6 and 7 (the owner) |
| Time to first frame and stalls meet § 19.1 | `playback_quality` from the TestFlight and internal-testing builds |
| Crash reporting live | an error from a store build reaches PostHog with a readable trace (D30) |
| The originality check done for every screen | each screen prompt's record, D16 to D30 |
| Comments | the third call above |
| No `TODO(` marker; no test key or developer email in the build | Part C step 3; Part D step 1 |

## iOS store-build checklist (TestFlight, no Metro)

- A plain launch screen; the age check with the new logo; a guest's episode 1 starts.
- Sign-in with an email code (the review account), Google and Apple.
- A real alert from the live job, through Apple's production push service, opens the series
  player at that episode.
- A sandbox coin pack and an unlock; Unlimited, then Restore (TestFlight renews once a day:
  RevenueCat's sandbox page).
- Comments as the third call decides; Share with the App Store link; captions; the data
  saver; picture-in-picture on leaving the app.
- Profile: no development tools; the version line with the build number.
- Help, from an Apple sign-in that hides its email: the reply arrives (D25's private-relay
  registration).
- Delete account on a throwaway: the coins line, then the account is gone.

## Android store-build checklist (internal testing, no Metro)

- The same lines, in Google Play's words, with the Play link, Firebase's alerts and
  Android back closing every sheet.

## Part F — after approval

- The owner releases (Apple: Release this version; Google: publish the changes).
- Accessibility Nutrition Labels, if they waited for a live version.
- The first day: RevenueCat's events and webhook deliveries, `playback_quality`,
  crash-free sessions and, if comments are on, the moderation queue.
- A tag only if the owner asks. D35 waits for 2 to 4 weeks of a stable launch.

## Record it

AGENTS.md, "D34 as built": the cutover (time, issuer, secrets by name), the merge commit,
the build ids and numbers, Apple's emails and their fixes, the forms in summary (never a
credential), what was seen and what wasn't, the submission and approval dates. The
dashboard's AGENTS.md: Deferred Security Tasks 1 and 3 closed with the date, and the pages
published. Owner reminders: remove an item only when the owner says it is done. The report
ends with § Owner reminders' open items, one line each.

Do not:
- press Submit, Release, Send for review or Publish; invite external testers; set a price;
  or answer the age rating, the privacy forms or Content Rights for the owner.
- type, print or store an Apple ID, a password, a code, a `.p8`, a Clerk key, a Google
  secret, a service-account key, or the review account's address or code: both
  repositories are public, and the owner types logins in their own terminal.
- run `eas env:push`, or put a `test_` key or `EXPO_PUBLIC_DEVELOPER_EMAIL` in
  `production`.
- delete Clerk's development instance, or an old key before its replacement works.
- build for a store from an uncommitted tree, force-push or rewrite history.
- generate, edit, flatten or caption art, or use a design board as a screenshot.
- install the Play build over the development build, or uninstall either without the
  owner's yes.
- switch comments on outside a submission whose notes describe them.
- change the age check: that is its own prompt.

Sources: architecture § 1.2, § 10.10, § 12.5, § 12.6, § 14.6, § 15.1, § 15.3, § 17 (stage
6), § 18.2, § 18.3, § 19.1, § 19.5, § 20; design § 10.1, § 10.13, § 12, § 14; prompt 28h;
the dashboard's runbook and Deferred Security Tasks; D15's, D18's, D19's and D30's
hand-offs; `.agents/skills/eas-app-stores/references/`. Read 2026-12-02: Apple's App Review
Guidelines, https://developer.apple.com/app-store/review/guidelines/ , and screenshot
specifications, https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications ;
Clerk, https://clerk.com/docs/testing/test-emails-and-phones and
https://clerk.com/docs/authentication/social-connections/apple ; Google Play,
https://support.google.com/googleplay/android-developer/answer/14151465 ; Expo,
https://docs.expo.dev/submit/ios/ and https://docs.expo.dev/guides/apple-privacy/ .
