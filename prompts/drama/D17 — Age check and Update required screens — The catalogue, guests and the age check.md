Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D17 — App: the catalogue, guests and the age check

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 4.1, § 8.5, § 8.6, § 8.9, § 9.7, § 9.8,
> § 9.12, § 13.2, § 15.2, § 15.3), `docs/MICRO-DRAMA-DESIGN.md` (§ 10.1, § 10.12, § 11.3),
> the README's "Who builds what" and the code on the `ios` branch that day. Testing follows
> the owner's decision of 2026-12-02: the iPhone first; Android in D32a. Review it against
> the code and AGENTS.md before building ("Review prompt D17 against the code and
> AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work, and adapted.** New: the series and episode queries, the age
> check, `requireAccount(reason)`, the minimum-version check. Adapted: the routing gate,
> the catalogue sync, sign-in (now a modal any guest can open) and Profile for a guest.
>
> **Why here.** Every later prompt reads series and episodes through these queries and
> keys, and every account action (Like in D19 first) calls `requireAccount()`. Guests must
> reach content before the feed can play for them, and the age check must stand in front
> of all content before any is shown (§ 15.3).
>
> **The calls the owner may flip:**
> - **"I'm under 18" is not remembered:** the exit screen has no way in, and reopening the
>   app asks again, so an adult who mis-tapped isn't locked out. *(Flip: remember it, so
>   the exit screen shows at every launch.)*
> - **Sign-in stays today's screen, shown as a modal,** until D25 turns it into the
>   designed sheet; this page only carries the reason. *(Flip: show design § 10.13's reason
>   line now.)*
> - **Account-only screens are closed to guests:** M10, Updates, Help and the alerts
>   sheet sit behind the signed-in guard, and a guest's link to one lands on Watch.
>   *(Flip: open them and ask for sign-in inside.)*
> - **A guest's Profile** shows design § 10.12's line and an ember "Sign in"; the upsell is
>   hidden, because a guest can't buy. *(Flip: keep the upsell, with See plans asking for
>   sign-in.)*
> - **An outdated build is blocked by a full-screen update screen** (*proposed*: the docs
>   say only that "a release can ask older builds to update", § 9.2), and the check fails
>   open: no config, offline or a malformed value never blocks. *(Flip: a banner the viewer
>   can dismiss.)*
> - **The app listens to the new catalogue topic only.** The interim book screens (Search,
>   Updates) stop updating live until D22 and D24 rebuild them. *(Flip: listen to both
>   topics until then.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D16 is done:** four tabs, Inter, and the read-and-listen code gone.
2. **D03 is live, and D04's and D08's columns with it:** `series_catalog` and
   `episodes_catalog` (with `like_count` and `comment_count`), `reader_config()`, the
   `posters` bucket, the catalogue broadcast on its new topic, and `anon`'s grants;
   `src/types/database.ts` in this repository is regenerated with them. Read D03's "as
   built" entry for the topic's name, its event and its payload.
3. **D12 has put at least one complete test series live:** published, a poster, episode 1
   free, ready videos.
4. **The Supabase compute upgrade is done** (D01 Part C, question 3), or the owner accepts
   that the phone checks run on the `t3.nano` at about 450 ms a request.
5. **The iPhone runs Expo Go for SDK 57** on the same Wi-Fi as the PC.

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · Clerk** (dashboard.clerk.com → Talebrim → the **development** instance: rule 5) —
*needed only for the Google and Apple checks in Expo Go; minutes.* Configure → Native
applications → Allowlist for mobile SSO redirect → add `exp://<the PC's address>:8081/--/
sso-callback`. The agent reads the address from Metro's output; the entry there today is
from an older network address (AGENTS.md, 2026-10-06). The email-code checks need nothing.

**2 · The dashboard's App settings** (talebrim.com, D13) — *for the update-screen check;
minutes.* Set the minimum supported app version above `1.0.0` when the agent asks, then
back to `1.0.0`.

## Part A — the catalogue in the app (architecture § 8.5, § 9.7)

1. **Types:** `src/types/series.ts` (*proposed*) derives `SeriesRow` and `EpisodeRow` from
   the generated `Views` of `series_catalog` and `episodes_catalog` (the columns the app
   selects), and `ReaderConfig` from `reader_config()`'s return type. Never hand-edit
   `database.ts`. `parseSeriesTags(value: unknown)` reads the `tags` JSON as untrusted data
   and returns `{ slug, label, kind }` in order, dropping anything malformed.
2. **The query-key roots** (`src/lib/query-keys.ts`; the README makes this page fix them).
   *Proposed* names, each with `all()`; later prompts add keys under them:
   - the catalogue, shared by every viewer and persisted 24 hours as today: `series`,
     `episodes`, `config`;
   - one viewer's rows, keyed by the Clerk user id and persisted in that viewer's bucket:
     `likes` (D19), `progress` (D21), `follows` (D22), `tastes` (D25), `rewards` (D28);
   - never persisted (§ 8.5): `billing` (exists), `coins` and `unlockQuote` (D26),
     `comments` (D23). `NEVER_PERSISTED` in `src/lib/query-client.ts` lists all four now,
     so no later prompt can forget one; `query-client.test.ts` pins each.
   - Playback URLs are not a query: D18 keeps them in `lib/video/tokens.ts`'s own memory
     cache (§ 6.6, § 8.8's "URL cache").
   The legacy `catalog`, `search`, `updates`, `appSettings`, `unlocks` and `libraryItems`
   keys stay for the interim screens until D22 and D24.
3. **Fetchers:** `src/lib/queries/series.ts` (*proposed*): `seriesListOptions()` (every
   published series, explicit columns, never `*`, ordered by `feature_rank` with nulls
   last, then `published_at` newest first; at most 200 rows, well inside PostgREST's 1,000);
   `seriesDetailOptions(seriesId)`; `episodesBySeriesOptions(seriesId)` (that series' live
   episodes by `number`, with `like_count` and `comment_count`). `src/lib/queries/
   config.ts` (*proposed*): `readerConfigOptions()` calls `reader_config()`. Each works
   for a guest: with no Clerk token, supabase-js sends the anon key and the views answer
   (§ 8.6). Never a query on `series` or `episodes` themselves (rule 3).
4. **Posters:** `src/lib/posters.ts` (*proposed*) `posterUrl(domain, path)` builds
   `<poster_cdn_domain>/storage/v1/object/public/posters/<poster_path>` (today's
   `lib/covers.ts` rule; confirm the path form against D11's uploads); null for a missing
   path or domain, which `Cover` draws as its `surface` box.
5. **Tests** for `parseSeriesTags`, `posterUrl` and the never-persisted roots.

## Part B — the catalogue sync (§ 8.9, § 9.12)

1. **`src/lib/catalog-sync.ts`:** the topic and event become D03's; `parseCatalogChange`
   reads `{ series_ids, episode_ids }` as D03 sends it, and anything malformed means
   "refresh everything", as today. `invalidateCatalog()`: always `series` list; for each
   named series its detail and episodes; `null` refreshes `series`, `episodes` and `config`.
   The legacy library and updates predicates go (D22 brings Updates back on episodes).
   Tests rewritten for the new shape.
2. **`src/hooks/use-catalog-sync.ts`:** signed in, unchanged in design (one private channel
   in the foreground, fresh tokens, backoff, a catch-up on every join). **Guests don't
   join Realtime:** each return to the foreground runs `invalidateCatalog(queryClient,
   null)` instead (§ 8.9).

## Part C — the age check and the gate (§ 4.1, § 15.3; design § 10.1)

1. **The `device` store** (§ 8.4): `src/store/device-store.ts` (*proposed* file) replaces
   `splash-store.ts` (deleted). It holds `ageCheckPassed`, persisted per phone (key
   `talebrim.store.device`, *proposed*), with a `version` and a `migrate` from its first
   commit, and registers with the hydration gate, so `AuthGate` holds the splash until it
   is read and a returning viewer never sees the check flash. Sign-out never clears it
   (§ 8.8: phone-level settings stay). § 8.4 also lists "splash seen": nothing reads it now
   that the age check is the only first-launch screen, so it is left out (reported).
2. **`src/app/age-check.tsx`**, design § 10.1, in a `ScrollView` whose content grows to
   the screen (as today's welcome screen), so a short phone or large text scrolls instead
   of losing a button:
   - `CoverCollage` across the top 400 pt (it gains a `height` prop, *proposed*; the
     sign-in screen keeps its own), fading into `bg` (the approved collage fade);
   - the logo, small (`images.logo`, the current mark until D34's);
   - "Stories worth staying up for" (`type-large-title font-ui-extrabold`, champagne);
   - "Talebrim's series are made for adults. Are you 18 or older?";
   - the primary "I'm 18 or older" and, under it, the text button "I'm under 18" (`Button`
     gains a `text` variant, *proposed*: design § 9's "Text button", body text, 44 tall);
   - a footnote that links the Terms of Use and the Privacy Policy (`LEGAL_URLS`) and says
     anonymous usage data is collected and can be turned off in Settings (guideline 5.1.1).
     Its words are new (*proposed*): "By continuing you agree to the Terms of Use and
     Privacy Policy. Talebrim collects anonymous usage data, which you can turn off in
     Settings."
3. **"I'm 18 or older"** sets `ageCheckPassed` and sends `age_check_passed`; the gate then
   shows the tabs, on Watch. **"I'm under 18"** sends `age_check_failed` and turns the
   screen into the calm exit: a title and one line, *proposed* "Talebrim is for adults" and
   "Talebrim's series are made for people 18 and older.", with no button into the content.
   The age check collects no date of birth, ever.
4. **The gate,** `src/app/_layout.tsx`, by `Stack.Protected` as today:
   - `!ageCheckPassed`: `age-check` only;
   - `ageCheckPassed`: `(tabs)`, `search`, `your-genres`, `sign-in` and `verify`, signed in
     or not; nested inside it, `isSignedIn` guards `subscription`, `updates`, `support`
     and `alerts` (check at review that a nested `Stack.Protected` behaves; else list the
     two conditions on each);
   - outside every guard, as today: `sso-callback` and `health`.
   **Sign-in and verify are not wrapped in a `!isSignedIn` guard:** Expo Router redirects
   to the anchor when a guard flips, which would close a series player (D20) under the
   sign-in. They close themselves instead (Part D, step 2). The onboarding guard and
   `useOnboardingComplete()` go; `useOnboardingSync()` stays for Your genres until D25;
   `useAlertTaps()` takes `isSignedIn` alone.
5. **Retired with the old first launch:** `src/app/(auth)/_layout.tsx`, `onboarding.tsx` (the
   "Read it. Or hear it." screen) and `genres.tsx` (no taste picker at launch, design
   § 15, change 1). `git mv` `(auth)/sign-in.tsx` and `verify.tsx` to `src/app/`, as § 8.2
   lists them; their links follow (`/verify`). `+not-found.tsx` goes to `/age-check`
   before the check, `/discover` after.
6. **The launch screen** becomes plain `bg` with D18's build (a native change): nothing here.

## Part D — guests and `requireAccount(reason)` (§ 8.6, § 15.2)

1. **`src/hooks/use-require-account.ts`** (the README fixes it): `useRequireAccount()`
   returns `requireAccount(reason)`, true when signed in; otherwise it sends
   `signin_prompt_shown { reason }`, keeps the reason in memory, pushes `/sign-in` with it
   and returns false. `SignInReason` and `isSignInReason()` (§ 13.2's six: `follow`, `like`,
   `comment`, `unlock`, `reward`, `profile`) live in `src/lib/auth-routing.ts`, tested.
   D25 turns the route into the designed sheet; callers don't change.
2. **Sign-in as a modal:** `sign-in` and `verify` present as modals over whatever opened
   them; their screens and words stay today's until D25. `routeAfterAuth()` stops going to
   `/` or the genre picker: after a sign-in, by email code, Google or Apple (`sso-callback`
   included, once only), it sends `signin_completed { reason }` and closes the sign-in
   screens back to the screen that opened them (`router.dismiss(count)` or similar: verify
   at review). A signed-in viewer who opens `/sign-in` by link is sent back at once.
3. **Profile for a guest** (design § 10.12): in place of the account card, "Sign in to save
   series, unlock episodes and keep your coins" and the ember "Sign in" →
   `requireAccount("profile")`. Hidden for a guest: the upsell, Manage subscription,
   Restore, New chapter alerts, Help, the Development group, Sign out and Delete account.
   Kept: Your genres (per phone for a guest, § 8.4), Usage analytics, Terms, Privacy, the
   version. D25 designs the rest.
4. **What guests already get right, to check:** `useEntitlement()` and RevenueCat run only
   with a user id (no anonymous customer); PostHog keeps its anonymous id and identifies at
   sign-in (`components/providers.tsx`); the persisted cache uses the `anonymous` bucket.
5. **Analytics:** add `age_check_passed`, `age_check_failed`, `signin_prompt_shown` and
   `signin_completed` to the event map, with § 13.2's properties.

## Part E — the minimum supported version (§ 9.2, § 14.2)

1. **`src/lib/app-version.ts`** (*proposed*): `isBelowMinimum(current, minimum)` compares
   dotted numbers (`1.2.10` is above `1.2.9`) and is false for a missing or malformed value.
   Tested, including the fail-open cases.
2. **The app's version** is `expo-constants`' `expoConfig.version`, which Expo Go reports
   as the project's own; `expo-application` reports Expo Go's (verify both at review).
3. **`src/components/update-required.tsx`** (*proposed*), drawn by `RootNavigator` in place
   of the stack once `readerConfigOptions()` says the build is below
   `min_supported_app_version` (confirm `reader_config()` returns it). Words (*proposed*):
   "Update Talebrim", "This version of Talebrim is no longer supported. Update the app to
   keep watching." and the primary "Update", which opens
   `https://play.google.com/store/apps/details?id=com.talebrim.app` on Android; on iOS the
   App Store link needs the app's id, so the button waits for it: `// TODO(store-link)`
   (D34). Unknown, offline or failed: nothing blocks.

## Part F — the owner's probe

`src/app/health.tsx` (owner-only, development builds) gains a "Catalogue" section (the
number of series and episodes cached, the config's version and poster host, whether the
channel joined) and an "Ask the age check again" button that clears `ageCheckPassed`.
Nothing a reader sees changes.

## Checks

- `npm run typecheck`, `npm run lint`, `npm test`; the new tests named above, and the
  catalogue-sync tests rewritten.
- **Over HTTP, as a guest and as a signed-in viewer** (read `EXPO_PUBLIC_SUPABASE_URL` and
  the anon key from `.env.local` inside a scratch script; never print a value): the two
  views answer rows, `reader_config()` answers, and the app's own selects (the exact
  columns) succeed for both roles.
- Export each bundle, one at a time: iOS, then Android. Neither holds `onboarding`'s "Read
  it." or the genre picker.

## iOS checklist (the owner's iPhone, in Expo Go)

All of it runs in Expo Go (`npx expo start --go`); none needs a development build. The
plain launch screen arrives with D18's build.
1. A first launch (the probe's "Ask the age check again", or a phone that never passed it):
   the age check, not the tabs; the collage, logo, title, line, both buttons and the
   footnote, whose links open talebrim.com's Terms and Privacy.
2. "I'm under 18": the exit screen, with no way in. Close Expo Go fully and reopen: the age
   check again.
3. "I'm 18 or older", signed out: Watch, and all four tabs work as a guest.
4. Profile as a guest: the line and "Sign in"; none of the hidden rows.
5. "Sign in" opens the sign-in modal; an email code (a test reader, AGENTS.md's reader B)
   signs in and lands back on Profile, now with the account card. Over Metro:
   `signin_prompt_shown` and `signin_completed`, both with `profile`. Google, if Owner task
   1 is done: the same.
6. Sign out: a guest again, on Profile, with no age check.
7. Over Metro, as a guest: the `series`, `episodes` and `config` cache entries hold the
   test series (read the QueryClient as AGENTS.md's 2026-10-06 note shows); requests carry
   no Clerk token.
8. Signed in, the owner changes the test series' logline in the dashboard: the cached row
   changes within about a second (`[catalog-sync]` in the log). As a guest: leave the app
   and come back, and one catch-up refresh runs.
9. The update screen: the owner sets the minimum above `1.0.0` (Owner task 2); the next
   time the app comes back to the foreground (the catch-up refreshes `config`) it covers
   everything, and its button is hidden on iOS until D34. Set back: gone at the next
   catch-up. Offline at start: nothing blocks.
10. A guest's link to an account-only route (`exp://…/--/subscription`) lands on Watch.
11. At the largest text size the age check scrolls, and nothing is cut off.

## Android checklist (run in D32a, the Android pass)

1. Steps 1–6 and 9 above on the Android development build.
2. Android back on the age check leaves the app; on the sign-in modal it closes the modal.
3. The update screen's "Update" opens Google Play's page for `com.talebrim.app`.

## Record it

A Decisions entry, "D17 as built": the roots and which are never persisted; the fetchers
and their columns; the topic and payload as wired; the gate; the age check's words and the
exit screen; `requireAccount()` and the sign-in return; the update screen; what was seen on
the iPhone and what wasn't. List every new string as copy for the owner. Commit only if the
owner asks. End the report with § Owner reminders' open items, one line each.

Do not:
- read `series`, `episodes`, `tags` or `app_config` directly, or write any of them.
- collect a date of birth, or show any content (a poster, a title, an episode) before the
  age check passes, beyond the collage the design draws on the check itself.
- configure RevenueCat, identify PostHog or join Realtime for a guest.
- put `sign-in` or `verify` behind a guard that flips at sign-in.
- persist a playback URL, an unlock quote, a coin balance or comments.
- design the sign-in sheet, the taste card or Profile's signed-in screen (D25).
- block the app on a missing, malformed or unreachable minimum version.

Sources: architecture § 3.2, § 4.1, § 8.4–§ 8.9, § 9.2, § 9.7, § 9.8, § 9.10, § 9.12, § 13.2,
§ 15.2, § 15.3; design § 9, § 10.1, § 10.12, § 11.3, § 15; the README ("Who builds what");
AGENTS.md (the routing gate, Clerk Rules, "Learned on 2026-10-06"); Expo Router's protected
routes, https://docs.expo.dev/router/advanced/protected/ (read 2026-12-02: a guard that
turns false sends the viewer to the anchor route).
