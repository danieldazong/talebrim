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
> **Reviewed 2026-12-03**, after D16's build (`micro-drama` at `541b7d1`), against the code,
> AGENTS.md, the live database, the design canvas's [First launch] board and the iPhone's
> development build ("Before we implement the prompt D17, go through the prompt and check
> if there is anything worth changing"). Findings that changed the page:
> - **The iPhone runs Talebrim's development build,** not Expo Go (since 2026-12-02).
>   Precondition 5, the checklist's Metro command, its "close Expo Go" and its `exp://` link
>   change. Google sign-in returns to `talebrimapp://sso-callback`, already on Clerk's
>   allowlist, so the old Owner task 1 (an `exp://` allowlist entry) is gone.
> - **No series is live:** one draft, no episode, no video, no active tag (read 2026-12-03),
>   and D12 waits on Cloudflare (D09). The checks use a scripted test series (the first call).
> - **`reader_config()` generates as `Json`,** so `ReaderConfig` is parsed as untrusted data,
>   not derived. It answers five keys: `poster_cdn_domain`, `default_coins_per_episode`,
>   `min_supported_app_version` (null today), `social_proof` and `comments_enabled` (D08).
> - **Each tag is `{ id, slug, label, kind, sort }`** (`kind` `genre` or `trope`, D03's view):
>   `parseSeriesTags` keeps all five, since D25 stores the ids and D24 orders by `sort`.
> - **The [First launch] board** (`FirstLaunch.dc.html`, read 2026-12-03) puts the small mark
>   below the 400 pt collage at the left gutter, while `CoverCollage` draws its own corner
>   mark today: the age check turns that off, so the mark shows once. The board draws
>   "I'm under 18" 44 tall at Headline 17/600 in `body`, so `Button`'s `text` variant stands,
>   and the second line in `body` at 85%. The images are right as named:
>   `assets/Image/covers/Onboarding-banner.png` is the board's three-cover collage and
>   `assets/Image/logo.png` its mark.
> - **The footnote:** the board says "turn it off in Settings", but the analytics switch is
>   a Profile row (design § 10.12): the page says "Profile" (a call).
> - **Settled from the installed expo-router (57.0.32):** a `Stack.Protected` inside another
>   hides its screens when either guard is false (`layouts/withLayoutContext.js`);
>   `router.dismissTo`, `dismiss`, `dismissAll` and `canDismiss` exist
>   (`global-state/router.d.ts`); `unstable_settings.anchor` is read (`getRoutesCore.js`).
> - **What guests already get right** was checked and needs no work: `useEntitlement()` runs
>   only with a user id, RevenueCat configures only as a Clerk user (`lib/revenuecat.ts`),
>   PostHog identifies only with a user id, the persisted cache uses the `anonymous` bucket,
>   and a guest's request carries the anon key, which reads both views and `reader_config()`.
> - **The minimum version:** talebrim.com doesn't have D13's App settings until the owner
>   moves the dashboard's `main`, so the agent sets and clears the value in the database
>   for the check, and the owner has no dashboard step.
> - **The app's version** comes from `expo-application` (the installed binary's, as
>   Profile's version line), not `expo-constants`.
> - **`images.covers` loses its last user** with the welcome screen: its four files go.
> - **A guest's interim Search fails:** `books_catalog` has no `anon` grant (checked). D24
>   rebuilds Search on `series_catalog`; until then a guest who reaches it sees its error.
> - **Signing out on the iPhone releases its alerts** (§ 8.8), so the checklist ends with the
>   owner signed in again and New chapter alerts back on (AGENTS.md, "Learned on
>   2026-12-03").
> - **Keys:** `.env.local` holds every key the app reads, and D17 adds none. The proofs read
>   `CLERK_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` from the dashboard's `.env` inside
>   scratch scripts (names checked 2026-12-03, values never printed).
>
> Next: "Implement prompt D17."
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
> - **D17 goes before D09, D10 and D12, with a scripted test series.** Nothing is published
>   yet, and D12 waits on Cloudflare. For the checks the agent makes a throwaway series
>   straight in the database, with the owner's "yes, run the test": published, a WebP
>   poster, one genre tag, episode 1 free and episode 2 locked, each with a `ready` video
>   row whose vendor ids are fake. Nobody follows it, so no alert goes out. It is deleted
>   afterwards, as D14's was. *(Flip: wait for D12's real series.)*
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
>   Updates, My List's books) stop updating live until D22 and D24 rebuild them. *(Flip:
>   listen to both topics until then.)*
> - **The footnote names Profile,** where the analytics switch is (design § 10.12), not the
>   board's "Settings". *(Flip: the board's words.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D16 is done:** four tabs, Inter, and the read-and-listen code gone (built, committed
   and pushed on 2026-12-03).
2. **D03 is live, with D04's and D08's columns** (checked 2026-12-03): `series_catalog`
   (22 columns, `tags` as JSON) and `episodes_catalog` (11, with `like_count` and
   `comment_count`) answer `anon` and `authenticated`; `reader_config()` answers both, with
   its five keys; the `posters` bucket exists; `src/types/database.ts` holds them. The
   broadcast, as D03 built it: the private topic `drama_catalog`, the event
   `catalog_changed`, the payload `{"series_ids": [...], "episode_ids": [...]}` with
   `series_ids` never empty, `episode_ids` `[]` for a series or tag change and `null` past
   100, and an `id` key that `realtime.send()` adds; D07's `notify-new-episodes` sends the
   same when a scheduled episode goes live.
3. **A published series for the checks:** D12's when one is live, or else the scripted one
   of the first call, made at the walk-through with the owner's yes.
4. **The Supabase compute upgrade is done** (Owner task 1), or the owner replies "run on
   t3.nano" and accepts about 450 ms a request on the phone.
5. **The iPhone runs Talebrim's development build** and reaches Metro (AGENTS.md
   § Running the development build on the phones). D17 has no native change and needs no
   new build.

If any is false, say which and stop.

## Owner tasks for this prompt

**1 · Supabase: Pro with Small compute** (D01's question 3: "before D17's phone tests";
Owner reminders, item 2) — *blocks only the phone checks' speed; about 15 minutes, and the
database restarts for a few minutes.*
1. Open https://supabase.com/dashboard and sign in.
2. Open the organization that holds the project `story-app-dashboad` (the typo is the real
   name), then its **Billing** settings.
3. Change the plan to **Pro**, add a card if asked, and confirm. Supabase shows the
   monthly price before you confirm.
4. Open the project `story-app-dashboad`, then **Project Settings**, then **Compute and
   Disk**.
5. Under **Compute size** choose **Small**, then confirm. The database restarts:
   talebrim.com's dashboard and the app can't reach it for a few minutes.
6. Reply "done" in the chat. The agent checks it with a read-only query (`show
   max_connections`: 90 on Small, 60 on Nano).

Or reply "run on t3.nano", and the phone checks run on today's instance.

**Nothing else to set up.** Clerk already allows the development build's
`talebrimapp://sso-callback`; `.env.local` holds every key the app reads; the agent makes
and removes the test data and the minimum-version change itself.

## Part A — the catalogue in the app (architecture § 8.5, § 9.7)

1. **Types:** `src/types/series.ts` (*proposed*):
   - `SeriesRow` and `EpisodeRow`: `Pick`s of the generated `Views` rows of `series_catalog`
     and `episodes_catalog`, for the columns the app selects. The views type every column
     as nullable: the fetchers drop a row whose `id` is null and keep the rest as typed.
   - `ReaderConfig` and `parseReaderConfig(value: unknown)`: `reader_config()` generates as
     `Json`, so its answer is read as untrusted data. A string or null for
     `poster_cdn_domain` and `min_supported_app_version`, a number for
     `default_coins_per_episode`, a boolean for `comments_enabled`, and `social_proof`'s six
     numbers (`like_count_min`, `comment_count_min`, `new_label_days`,
     `rising_top_percent`, `rising_min_viewers_24h`, `top_in_tag_min_series`). Anything
     that isn't an object is null; a wrong key is that key's null.
   - `parseSeriesTags(value: unknown)` returns `{ id, slug, label, kind, sort }` in order,
     `kind` `genre` or `trope`, and drops anything malformed.

   Never hand-edit `database.ts`.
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
   config.ts` (*proposed*): `readerConfigOptions()` calls `reader_config()` and parses it.
   Each works for a guest: with no Clerk token, supabase-js sends the anon key (an
   `sb_publishable_` key) and the views answer (§ 8.6). Never a query on `series` or
   `episodes` themselves (rule 3).
4. **Posters:** `src/lib/posters.ts` (*proposed*) `posterUrl(domain, path)` builds
   `<poster_cdn_domain>/storage/v1/object/public/posters/<poster_path>`, today's
   `lib/covers.ts` rule with the `posters` bucket. D11 stores `<series id>/<uuid>.webp`
   (AGENTS.md, "D11 as built"). Null for a missing path or domain, which `Cover` draws as
   its `surface` box.
5. **Tests** for `parseSeriesTags`, `parseReaderConfig`, `posterUrl` and the
   never-persisted roots.

## Part B — the catalogue sync (§ 8.9, § 9.12)

1. **`src/lib/catalog-sync.ts`:** the topic becomes `drama_catalog` and the event stays
   `catalog_changed` (precondition 2). `parseCatalogChange` reads `series_ids` (a non-empty
   id list) and `episode_ids` (an id list or null), ignores every other key (`id`
   included), and returns null, "refresh everything", for anything malformed, as today.
   `invalidateCatalog()`: always the `series` list; for each named series its detail and
   episodes; `null` refreshes `series`, `episodes` and `config`. The legacy library and
   updates predicates go (D22 brings Updates back on episodes). A new
   `catalog-sync.test.ts` covers the parse, the merge and the keys (D16 deleted the old
   one with `changeTouchesChapter`).
2. **`src/hooks/use-catalog-sync.ts`:** signed in, unchanged in design (one private channel
   in the foreground, fresh tokens, backoff, a catch-up on every join). **Guests don't
   join Realtime:** each return to the foreground runs `invalidateCatalog(queryClient,
   null)` instead (§ 8.9).

## Part C — the age check and the gate (§ 4.1, § 15.3; design § 10.1)

1. **The `device` store** (§ 8.4): `src/store/device-store.ts` (*proposed* file) replaces
   `splash-store.ts` (deleted). It holds `ageCheckPassed`, persisted per phone (key
   `talebrim.store.device`, *proposed*), with a `version` and a `migrate` from its first
   commit, and registers with the hydration gate, so `AuthGate` holds the splash until it
   is read and a returning viewer never sees the check flash. `app/_layout.tsx` imports it
   for that, as it imports `splash-store` today. Sign-out never clears it (§ 8.8:
   phone-level settings stay). § 8.4 also lists "splash seen": nothing reads it now that the
   age check is the only first-launch screen, so it is left out (reported).
2. **`src/app/age-check.tsx`**, design § 10.1 as the [First launch] board draws it, in a
   `ScrollView` whose content grows to the screen (as today's welcome screen), so a short
   phone or large text scrolls instead of losing a button:
   - `CoverCollage` across the top 400 pt, fading into `bg` (the approved collage fade). It
     gains `height` and `logo` props (*proposed*): the age check passes 400 and turns the
     collage's corner mark off; the sign-in screen keeps today's collage;
   - the mark, small (`images.logo`, `assets/Image/logo.png`, the current mark until
     D34's), below the collage at the left gutter, about 40 pt wide, decorative;
   - "Stories worth staying up for" (`type-large-title font-ui-extrabold
     text-champagne`, a header);
   - "Talebrim's series are made for adults. Are you 18 or older?" (`type-body font-ui`,
     in `body` at 85%, `text-body/85`, as the board draws it);
   - the primary "I'm 18 or older" and, under it, the text button "I'm under 18" (`Button`
     gains a `text` variant, *proposed*: design § 9's Text button, no fill, a `body`
     Headline label, 44 tall, so its `btn--text` utility sets a 44 minimum in place of
     `btn`'s 50);
   - a footnote, Footnote 13/18 in `muted`, centred, linking the Terms of Use and the
     Privacy Policy (`LEGAL_URLS`, both names in `body`) and saying anonymous usage data
     is collected (guideline 5.1.1). Its words, *proposed*: the board's, with "Profile"
     for "Settings" (a call): "By continuing you agree to the Terms of Use and Privacy
     Policy. Talebrim collects anonymous usage data to improve the app, which you can turn
     off in Profile."
3. **"I'm 18 or older"** sets `ageCheckPassed` and sends `age_check_passed`; the gate then
   shows the tabs, on Watch. **"I'm under 18"** sends `age_check_failed` and turns the
   screen into the calm exit: a title and one line, *proposed* "Talebrim is for adults" and
   "Talebrim's series are made for people 18 and older.", with no button into the content.
   The age check collects no date of birth, ever.
4. **The gate,** `src/app/_layout.tsx`, by `Stack.Protected` as today:
   - `!ageCheckPassed`: `age-check` only;
   - `ageCheckPassed`: `(tabs)`, `search`, `your-genres`, `sign-in` and `verify`, signed in
     or not; nested inside it, `isSignedIn` guards `subscription`, `updates`, `support`
     and `alerts` (nesting works in expo-router 57.0.32, the review found);
   - outside every guard, as today: `sso-callback` and `health`.
   **Sign-in and verify are not wrapped in a `!isSignedIn` guard:** Expo Router redirects
   to the anchor when a guard flips, which would close a series player (D20) under the
   sign-in. They close themselves instead (Part D, step 2). Check on the phone that passing
   the check, and a guest's link to a closed screen, land on Watch; if not, the root layout
   exports `unstable_settings = { anchor: "(tabs)" }`. The onboarding guard and
   `useOnboardingComplete()` go; `useOnboardingSync()` stays for Your genres until D25;
   `useAlertTaps()` takes `isSignedIn` alone.
5. **Retired with the old first launch:**
   - `src/app/(auth)/_layout.tsx`, `onboarding.tsx` (the "Read it. Or hear it." screen) and
     `genres.tsx` (no taste picker at launch, design § 15, change 1);
   - `images.covers` and its four files, `assets/Image/covers/eternal-eclipse.jpg`,
     `reign-of-ashes.jpg`, `shadow-of-the-moon.jpg` and `whispers-in-the-mist.jpg`, whose
     last user was the welcome screen (`Onboarding-banner.png` and `logo.png` stay), with
     `constants/images.ts`' stale notes about the seed catalogue.

   `git mv` `(auth)/sign-in.tsx` and `verify.tsx` to `src/app/`, as § 8.2 lists them; their
   links follow (`/verify`). `+not-found.tsx` goes to `/age-check` before the check,
   `/discover` after; so does the error fallback's "Go to Discover" (the device store reads
   without a provider). After the moves, regenerate the route types before typecheck
   (AGENTS.md § Linting and Validation).
6. **The launch screen** becomes plain `bg` with D18's build (a native change): nothing here.

## Part D — guests and `requireAccount(reason)` (§ 8.6, § 15.2)

1. **`src/hooks/use-require-account.ts`** (the README fixes it): `useRequireAccount()`
   returns `requireAccount(reason)`, true when signed in. Otherwise it sends
   `signin_prompt_shown { reason }`, keeps the reason and the screen it was called from
   (its path) in memory in `src/lib/auth-routing.ts`, pushes `/sign-in` with `reason` as a
   route parameter (for D25's reason line), and returns false. `SignInReason` and
   `isSignInReason()` (§ 13.2's six: `follow`, `like`, `comment`, `unlock`, `reward`,
   `profile`) live in `src/lib/auth-routing.ts`, tested. D25 turns the route into the
   designed sheet; callers don't change.
2. **Sign-in as a modal:** `sign-in` and `verify` present as modals over whatever opened
   them; their screens and words stay today's until D25. `routeAfterAuth()` stops going to
   `/` or the genre picker. After a sign-in by email code, Google or Apple (`sso-callback`
   included, once only), it sends `signin_completed { reason }` when a prompt set a reason,
   clears it, and closes the sign-in screens back to the screen that opened them:
   `router.dismissTo(<that path>)`; with no opener kept, `router.dismiss()` while
   `router.canDismiss()`, else `router.replace("/")` (the app opened straight onto
   sign-in). The reason is read from memory, so nothing has to be threaded through
   `/verify`. A signed-in viewer who opens `/sign-in` by link is sent back at once.
3. **Profile for a guest** (design § 10.12): in place of the account card, "Sign in to save
   series, unlock episodes and keep your coins" and the ember "Sign in" →
   `requireAccount("profile")`. Hidden for a guest: the upsell, Manage subscription,
   Restore, New chapter alerts, Help (with the Support heading it leaves empty), the
   Development group, Sign out and Delete account. Kept: Your genres (per phone for a
   guest, § 8.4), Usage analytics, Terms, Privacy, the version. D25 designs the rest.
4. **Analytics:** add `age_check_passed`, `age_check_failed`, `signin_prompt_shown` and
   `signin_completed` to the event map, with § 13.2's properties (`reason` on the two
   sign-in events, none on the age check's).

## Part E — the minimum supported version (§ 9.2, § 14.2)

1. **`src/lib/app-version.ts`** (*proposed*): `isBelowMinimum(current, minimum)` compares
   dotted numbers (`1.2.10` is above `1.2.9`) and is false for a missing or malformed value.
   Tested, including the fail-open cases.
2. **The app's version** is `expo-application`'s `nativeApplicationVersion`: the installed
   binary's, as Profile's version line shows. The development build reports `1.0.0`
   (`app.json`); the web reports none, and nothing blocks.
3. **`src/components/update-required.tsx`** (*proposed*), drawn by `RootNavigator` in place
   of the stack once `readerConfigOptions()` says the build is below
   `min_supported_app_version` (`reader_config()` returns it: null today). Words
   (*proposed*): "Update Talebrim", "This version of Talebrim is no longer supported.
   Update the app to keep watching." and the primary "Update", which opens
   `https://play.google.com/store/apps/details?id=com.talebrim.app` on Android; on iOS the
   App Store link needs the app's id, so the button waits for it: `// TODO(store-link)`
   (D34). Unknown, offline or failed: nothing blocks.

## Part F — the owner's probe

`src/app/health.tsx` (owner-only: the owner's account in a development build) gains a
"Catalogue" section (the number of series and episodes cached, the config's version and
poster host, whether the channel joined) and an "Ask the age check again" button that
clears `ageCheckPassed`. Nothing a reader sees changes.

## Checks

- Regenerate the route types (the moves change them), then `npm run typecheck`, `npm run
  lint` and `npm test`; the new tests named above, and the new catalogue-sync tests.
- **Over HTTP, as a guest and as a signed-in viewer** (a throwaway viewer made through
  Clerk's Backend API and deleted afterwards; `EXPO_PUBLIC_SUPABASE_URL` and the anon key
  from this app's `.env.local`, `CLERK_SECRET_KEY` and `SUPABASE_SERVICE_ROLE_KEY` from the
  dashboard's `.env`, never this app's (rule 1), each read inside a scratch script outside
  both repositories and never printed): the two views answer the test series' rows,
  `reader_config()` answers, the app's own selects (the exact columns) succeed for both
  roles, and `posterUrl()`'s URL for the test poster answers 200. The test series and the
  throwaway viewer need the owner's "yes, run the test", asked once, in the chat, before
  these proofs and the walk-through.
- Export each bundle, one at a time: iOS, then Android. Neither holds `onboarding`'s "Read
  it.", the genre picker or the four retired cover files.

## iOS checklist (the owner's iPhone, on Talebrim's development build)

All of it runs on the development build the iPhone already has; none needs a new build.
The agent starts Metro (`npx expo start --dev-client`, with `REACT_NATIVE_PACKAGER_HOSTNAME`
set to the PC's Wi-Fi IPv4) and runs the automated walk-through, driving and reading the
app over Metro (AGENTS.md, "Learned on 2026-12-02" and "2026-12-03"). Every step that needs
the owner is written in the chat and waits for "done" (AGENTS.md § Communication Style).
The "yes, run the test" asked before the HTTP proofs covers the walk-through too: the
throwaway series, reader B's sign-in on the phone (AGENTS.md's test account, code
`424242`) and the minimum-version change, each put back.
1. **A first launch:** once D17 reaches the phone, the age check shows, not the tabs (no
   phone has passed it yet): the collage, the mark below it, the title, the line, both
   buttons and the footnote, whose links open talebrim.com's Terms and Privacy. Every
   `Text` is Inter.
2. **At the largest text size** (the owner sets it, then puts it back), the age check
   scrolls, and nothing is cut off.
3. **"I'm under 18":** the exit screen, with no way in. The owner closes Talebrim fully
   (the app switcher) and reopens it: the age check again.
4. **"I'm 18 or older":** Watch, and all four tabs work. The probe's "Ask the age check
   again" (the owner signed in as themselves) brings the check back; passing it lands on
   Watch again.
5. **Sign out** from Profile: a guest, on Profile, with no age check. Profile shows the
   line and "Sign in", and none of the hidden rows.
6. **As a guest, over Metro:** the `series`, `episodes` and `config` cache entries hold the
   test series (read the QueryClient as AGENTS.md's 2026-10-06 note shows); requests carry
   no Clerk token; `talebrimapp://subscription`, opened with `Linking.openURL()`, lands on
   Watch. The owner leaves the app and comes back: one catch-up refresh runs.
7. **"Sign in"** opens the sign-in modal; reader B's email code signs in and lands back on
   Profile, now with the account card. Over Metro: `signin_prompt_shown` and
   `signin_completed`, both with `profile`.
8. **Signed in,** the agent changes the test series' logline in the database: the cached
   row changes within about a second (`[catalog-sync]` in the log).
9. **The update screen:** the agent sets the minimum to `99.0.0`; the owner leaves
   Talebrim and comes back (the catch-up refreshes `config`), and it covers everything,
   its button hidden on iOS until D34. The agent clears the value: gone at the next
   return. Offline can't be seen at start on this build, whose code loads from Metro over
   Wi-Fi: over Metro, with TanStack's `onlineManager` set offline and the `config` entry
   removed (in memory, put back at once), no update screen shows; `isBelowMinimum()`'s
   fail-open tests cover the rest.
10. No red box, and LogBox holds nothing new: list anything that appears.
11. **The originality check** (design § 13), for the age check and the update screen:
    Talebrim's words and look.
12. **Put back:** reader B signs out; the owner signs in as themselves and turns New chapter
    alerts back on in Profile, since signing out released this phone's alerts; the agent
    confirms the iPhone's row in `push_tokens` (a count) and deletes the throwaway series
    and viewer. Nothing else is left changed.

## Android checklist (run in D32a, the Android pass)

1. Steps 1–7 and 9 above on the Android development build.
2. Android back on the age check leaves the app; on the sign-in modal it closes the modal.
3. The update screen's "Update" opens Google Play's page for `com.talebrim.app`.

## Record it

A Decisions entry, "D17 as built": the roots and which are never persisted; the fetchers
and their columns; the topic and payload as wired; the gate; the age check's words and the
exit screen; `requireAccount()` and the sign-in return; the update screen; what was seen on
the iPhone and what wasn't; the test data made and removed. List every new string as copy
for the owner. The report asks the one Git question (AGENTS.md § Committing and pushing to
GitHub) and ends with § Owner reminders' open items, one line each.

Do not:
- read `series`, `episodes`, `tags` or `app_config` from the app, or write any of them from
  the app (the walk-through's test data is the agent's, through the database, and is put
  back).
- collect a date of birth, or show any content (a poster, a title, an episode) before the
  age check passes, beyond the collage the design draws on the check itself.
- configure RevenueCat, identify PostHog or join Realtime for a guest.
- put `sign-in` or `verify` behind a guard that flips at sign-in.
- persist a playback URL, an unlock quote, a coin balance or comments.
- design the sign-in sheet, the taste card or Profile's signed-in screen (D25).
- block the app on a missing, malformed or unreachable minimum version.
- leave the owner's phone signed out, signed in as reader B, or with its alerts off.

Sources: architecture § 3.2, § 4.1, § 8.4–§ 8.9, § 9.2, § 9.7, § 9.8, § 9.10, § 9.12, § 13.2,
§ 15.2, § 15.3; design § 9, § 10.1, § 10.12, § 11.3, § 15, and the canvas's [First launch]
board (`project/FirstLaunch.dc.html`, read 2026-12-03); the README ("Who builds what");
AGENTS.md (the routing gate, Clerk Rules, "D03 as built", "D11 as built", "D16 as built",
"Learned on 2026-10-06", "2026-12-02" and "2026-12-03"); expo-router 57.0.32's
`layouts/withLayoutContext.js`, `global-state/router.d.ts` and `getRoutesCore.js`; Expo
Router's protected routes, https://docs.expo.dev/router/advanced/protected/ (read
2026-12-02: a guard that turns false sends the viewer to the anchor route).
