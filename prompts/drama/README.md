# The micro-drama prompt series

Step 3 of the micro-drama pivot, written 2026-12-01 after the owner approved the
design ("keep both, go ahead with step 3 prompt series"). It turns
`docs/MICRO-DRAMA-ARCHITECTURE.md` (the plan) and `docs/MICRO-DRAMA-DESIGN.md` (the
look) into build prompts, one feature at a time, in the format of the reader app's
series (`prompts/01` to `prompts/28h`).

**How each prompt is used**, as always:
1. "Review prompt D07 against the code and AGENTS.md, and revise it." The agent checks
   every file, name and section the page cites against the code as it stands, fixes the
   page in place, reports the decisions the owner may want to flip, and stops.
2. "Implement prompt D07." Only then is it built.

**Numbering.** Fresh, with a `D` prefix ("D" for drama), in this folder, so no number
can be confused with the reader app's prompts or with AGENTS.md entries that cite them.
A prompt added later takes a letter after the one it follows (D19a), and no number
ever shifts.

**File names** leave out the area word before a colon, because Windows forbids colons
in file names: the page titled "D03 — Database: the catalogue" is the file
`D03 — The catalogue.md`, and its first heading keeps the full title.

**Where the work runs.** Every session runs in this repository and reads this
repository's AGENTS.md first. Database, Edge Function and dashboard work happens in the
dashboard repository, `C:\Users\PC\Desktop\story-app-dashboad`, by path, as prompts
22a and 23a did; those prompts also read the dashboard's own `AGENTS.md`, which owns
the schema.

---

## The series

| # | Prompt | Repo | Builds | Needs first |
| --- | --- | --- | --- | --- |
| **Stage 0** | **Prepare** | | | |
| D01 | Commit, tag and branch | both | Both trees clean; tag `reader-v1-final`; branch `micro-drama`; these docs and prompts committed there; the stage 0 answers recorded | The owner's go |
| D02 | Rewrite AGENTS.md for the micro-drama app | both | The app's AGENTS.md for micro-drama; a pointer section in the dashboard's | D01 |
| **Stage 1** | **Database** (dashboard repo; each group with the owner's yes) | | | |
| D03 | Database: the catalogue | dashboard | `series`, `episodes`, `video_assets`, `tags`, `series_tags`, `app_config`, `reader_config()`, the two catalogue views, the poster and caption storage, the catalogue broadcast | D02 |
| D04 | Database: viewer rows and likes | dashboard | `watch_progress`, `follows`, `viewer_profiles`, `episode_likes`, `episode_like_counts`, `merge_guest_progress()`, `continue_watching()` | D03 |
| D05 | Database: money and the lock rule | dashboard | The coin ledger, `coin_packs`, `episode_unlocks`, `can_watch_episode()`, `playback_grants()`, the unlock and wallet functions, expiry | D04 |
| D06 | Database: rewards and free after a wait | dashboard | `daily_checkins`, `task_claims`, `reward_tasks`, the reward and wait functions | D05 |
| D07 | Database: statistics and new-episode alerts | dashboard | `series_stats` and its job; the alert tables, steps and the `notify-new-episodes` function | D06 |
| D08 | Database: comments, and account deletion for every new table | dashboard | The comment tables and functions (architecture § 12.6); `delete-account` extended (§ 10.7) | D07 |
| **Stage 2** | **Video** | | | |
| D09 | Video: Cloudflare Stream and the three functions | dashboard | `video-admin`, `video-webhook`, `playback`; signed playback proven over HTTP | D08; a Cloudflare account |
| D10 | Video: the vendor test | dashboard | The one-week Cloudflare against Mux test (§ 6.4); captions, MP4 and billing checks; the vendor decided | D09 |
| **Stage 3** | **Dashboard** | | | |
| D11 | Dashboard: series and tags | dashboard | Series table and editor, posters, each series' pricing, publishing, tags; the Legacy menu group | D08 (the owner, 2026-12-02: it may go before D09 and D10) |
| D12 | Dashboard: episodes, bulk upload, captions and schedule | dashboard | Episodes table, tus bulk upload, Replace video, captions, scheduling; Home's catalogue attention list | D10, D11 |
| D13 | Dashboard: money, app settings and viewer support | dashboard | Money section, App settings (all but comments), Viewer support | D11 (the owner, 2026-12-03: it may go before D09, D10 and D12) |
| D14 | Dashboard: the moderation queue | dashboard | Moderation section; the comments switch, limits and word list; reports on Home | D13 |
| D15 | Dashboard: the public pages | dashboard | Privacy, Terms, Community guidelines (new), Help and Delete account drafted; published at D34 | D14 |
| **Stage 4** | **The new app** (branch `micro-drama`) | | | |
| D16 | App: design tokens and the shell | app | Inter and the tokens, the four tabs, the route skeleton, the reader and audio code retired, with the modules that can't compile without it (Library, Continue, Picked for You: rebuilt by D21, D22 and D24) | D15 (or D12, see below) |
| D17 | App: the catalogue, guests and the age check | app | Series and episode queries, the new catalogue sync, guest mode, the age check, `requireAccount(reason)` | D16 (it may go before D09, D10 and D12, its checks on a scripted test series: D17's first call) |
| D18 | App: the player engine and the new development builds | app | `expo-video`, the player pool, playback tokens, `expo-audio` removed, the iOS development build (Android's is D32a's) | D17; approvals; the Apple Developer Program (active since 2026-12-02). It may go before D09, D10 and D12: its lab plays a stand-in stream, and its three signed-playback checks wait for D09 (D18's first call) |
| D19 | App: the Watch feed, its rail and likes | app | The feed, the overlay, the five-control rail, likes and double-tap, Share | D18. It may go before D09, D10 and D12: its walk-through plays test series the agent makes and removes, with Apple's stand-in streams answered for `playback` in memory over Metro, and the checks that need `playback` itself wait for D09 (D19's first call) |
| D20 | App: the series player, the Episodes sheet and auto-advance | both | The series player, the chapter card, the Episodes sheet; the support form's topics for video, with the dashboard's `contact-support` function | D19. It may go before D09, D10 and D12: its walk-through plays test series the agent makes and removes, with Apple's stand-in streams answered for `playback` in memory over Metro and the locked episodes answered locked, and the checks that need `playback` itself wait for D09 (D20's first call) |
| D21 | App: progress, Continue and history | app | The progress writer, guest progress and its merge, the resume card, History | D20 |
| D22 | App: My List and new-episode alerts | app | Follows, My List, the alerts explanation, push wording, Updates | D21 |
| D23 | App: comments | app | The Comments sheet, composer, report, block, the comment name | D22 |
| D24 | App: Discover and search | app | Discover (Tonight card, tag strip, shelves, the Updates bell) and Search | D23 |
| D25 | App: the sign-in sheet, tastes and Profile | app | The sign-in sheet (Apple's own button on iOS), the taste card and Your tastes, Profile | D24 |
| D26 | App: the unlock sheet, coins and the wallet | app + dashboard | The unlock sheet, Get coins, Wallet, auto-unlock; `sync-purchases` and the webhook's coin events | D25 |
| D27 | App: Talebrim Unlimited | app + dashboard | The Unlimited screen, the member state, the entitlement renamed `unlimited` | D26 |
| D28 | App: the daily reward, tasks and free after a wait | app | Rewards, the streak chip, tasks, the wait on the unlock sheet | D27 |
| D29 | App: settings, the data saver and captions | app (+ dashboard, if the data saver's cap needs `playback`) | Settings, the data saver, captions drawn from WebVTT | D28 |
| D30 | App: analytics, playback quality and errors | app | The event map completed, `playback_quality`, errors and retries, crash reporting | D29 |
| D31 | App: the states pass | app | Every screen's loading, empty, error and offline; copy; no marker left | D30 |
| D32 | App: the accessibility pass | app | WCAG 2.2 AA, screen readers, text size, motion, contrast over video | D31 |
| D32a | App: the Android pass | app | The Android development build; every prompt's Android checklist run on the owner's Android phone; Android-only fixes; TalkBack | D32 |
| **Stage 5** | **Purchases and the stores** | | | |
| D33 | Stores: products, prices per country, RevenueCat and sandbox tests | both | Plans and coin packs in both stores (the App Store first), offerings, every money path proven in both sandboxes | D32a; the store accounts |
| **Stage 6** | **Launch** | | | |
| D34 | Release: Clerk production, builds, testing and submission | both | Clerk cutover, Supabase compute, the pages published, the icon, listings, TestFlight and internal testing, submission | D33 |
| **Stage 7** | **After a stable launch** | | | |
| D35 | Remove the legacy | both | The old catalogue exported, then every books-and-chapters object removed (§ 17, stage 7) | 2–4 weeks of stable launch |
| **v1.1** | **Written after launch** | | Offline downloads (MP4), share links that open the episode, "Rising" lists | Launch data |

**Overlap.** Stage 4 can start once D12 has put a real test series live, instead of
waiting for D15: the app needs content, not the money or moderation screens. The
order inside stage 4 stays as listed.

**The v1.1 prompts are written after launch,** because they depend on what launch
teaches (architecture § 2.4, § 6.11 and § 12.2).

---

## The owner's decisions (2026-12-02: "yes to all")

Settled before any prompt is reviewed. D01 copies them into AGENTS.md; every page below
treats them as given, and a page that offered them as calls records them as decided.

| Topic | Decision | Prompts |
| --- | --- | --- |
| Content | **Talebrim creates every series itself; only Talebrim's admins upload them, through the dashboard** (the owner: "Talebrim is the one that will create all the series"). No licensed studio content and no video from viewers, so no DRM. AI-made series not before launch | D09–D12, D15, D34 |
| Video vendor | Cloudflare Stream, the account and Stream turned on now; D10's test decides on speed and cost only | D09, D10 |
| Database | Supabase Pro with Small compute before the app's phone tests; Medium only if videos start slowly | D17 onward |
| Libraries | Approved: `expo-video`, `expo-apple-authentication` (Apple's own button on iOS), `expo-haptics`, `expo-clipboard`, `@posthog/react-native-plugin` with `posthog-react-native` at the version it needs. D18 installs them all, so one build carries them | D18, D19, D23, D25, D30 |
| Text and type | Content text to 200%, controls over video to 1.5×. Inter replaces Fraunces, Literata and Atkinson Hyperlegible | D02, D16, D32 |
| iOS | Bundle ID `com.talebrim.app`; iPhone only in v1 | D18, D34 |
| Testing order | The iPhone first; Android in D32a | All app prompts |
| Comments | On at the first submission, with the owner checking reports every day | D08, D14, D34 |
| Daily tasks | "Watch 5 episodes" stays, with limits: once a day, paying at most half the daily check-in, counting only episodes the viewer could open, its coins expiring like other earned coins | D06, D28 |
| Public pages | "Terms of Service" becomes "Terms of Use" (the path stays `/terms`). A significant change is announced **by email** before it takes effect | D15 |
| Owner tasks now | Enrol Nouvrix LLC in the Apple Developer Program (D-U-N-S number first); open Cloudflare with Stream; upgrade Supabase; brief a designer on the logo and app icon | D01 |

---

## Who builds what

Each object has one owner. A prompt that needs something a later prompt builds draws
it and marks the gap with a `TODO(<feature>)` marker, which the owning prompt
replaces. Nothing is released between prompts, and D31 fails on any marker left except
`TODO(store-link)`, which waits for D34 because the store listings don't exist before
it.

| Thing | Built by | Notes |
| --- | --- | --- |
| `can_watch_episode()`, `playback_grants()` | D05 | They need `episode_unlocks` and `has_active_plan()`; `can_watch_episode()` is created once, whole |
| `merge_guest_progress()`, `continue_watching()` | D04 | |
| `episode_likes`, `episode_like_counts`, `like_count` in `episodes_catalog` | D04 | Design § 10.2; architecture § 12.7 |
| `comment_count` in `episodes_catalog` | D08 | |
| `delete-account`, extended for every new viewer table | D08 | The app's confirmation (coins lost) is D25's |
| `notify-new-episodes` and its schedule | D07 | |
| `playback`, `video-admin`, `video-webhook` | D09 | |
| `sync-purchases` (plans and coin packs), the webhook's coin events and refunds | D26 | Architecture § 10.4, § 10.5 |
| The entitlement renamed `ad_free` → `unlimited` (RevenueCat, `has_active_plan()`, the secret, the app constant) | D27 | § 11.2 |
| Retiring the reader, audio, parity, story page, chapter list, paywall, seed data and audio/text downloads | D16 (code), D18 (`expo-audio`, its patch, `expo-keep-awake`: native, so with the new build) | v1.1's downloads prompt brings the downloads design back from the `reader-v1-final` tag |
| `requireAccount(reason)` (`src/hooks/use-require-account.ts`): true when signed in; otherwise opens `/sign-in` with the reason and returns false | D17 | Reasons are § 13.2's: `follow`, `like`, `comment`, `unlock`, `reward`, `profile`. D25 turns the route into the designed sheet; callers don't change |
| The query-key roots for the new data (`src/lib/query-keys.ts`) | D17 | Later prompts add keys under them |
| The rail's five controls | D19 draws all five | Like and Share are wired in D19; My List `TODO(my-list)` → D22; Comments `TODO(comments)` → D23; Episodes `TODO(episodes)` → D20 |
| The unlock route `/unlock/[episodeId]` | D26 | D20's locked tiles and the chapter card use `TODO(unlock)` until then |
| The streak chip on Watch | D28 | |
| The wait row on the unlock sheet ("Free in 6 h 12 min", "Watch free now") | D28 | D26 builds the sheet with `TODO(wait)` in the row's place |
| The `player-settings` store (autoplay next, data saver, captions on and size, picture-in-picture: architecture § 8.4) | D18 creates it with its defaults and no screen | D19 reads it; D20's series player switches `captionsOn` and `dataSaver`; D29 adds the Settings screen and its rows |
| The reward tasks in the dashboard (`reward_tasks`) | D13, in the Money section | D06 creates the table |
| The Search button on Watch | D19 draws it to today's `/search` | D24 rebuilds Search for series |
| The Updates screen | D22 adapts it | D24 places the bell and its dot in Discover's header |
| The taste card in the feed, Your tastes | D25 | |
| Profile's wallet row, rewards row and Unlimited row | D25 draws them with `TODO(wallet)`, `TODO(rewards)`, `TODO(unlimited)` | D26, D28, D27 replace them |
| Comment name, Blocked accounts | D23, including their Profile rows | D29's Settings links to them |
| Captions drawn from WebVTT | D29 | D18 passes the caption URLs through |
| Analytics events | Each feature prompt sends its own (§ 13.2) | D30 completes and audits the map |
| Native libraries (`expo-video`, `expo-apple-authentication`, `expo-haptics`, `expo-clipboard`, `@posthog/react-native-plugin` with the PostHog upgrade it needs; all approved 2026-12-02) | D18 installs them all, so one build carries them | `react-native-keyboard-controller`, if D23 finds it needed, needs its own yes and one more build |
| The series player's More menu, its "Report a problem" (the support form, with the episode named), and the support form's topics rewritten for video | D20 | The support form itself is today's `src/app/support.tsx`; the dashboard's `contact-support` function accepts the new topics, the old ones and the episode's context, redeployed with the owner's yes (D20, Part F) |
| More gap markers | D11: `TODO(dashboard-episodes)` (→ D12). D18 and D25: `TODO(settings)` (→ D29). D26: `TODO(unlimited)` where the sheet offers the plan (→ D27). D16: `TODO(watch)` (→ D19), `TODO(updates)` and `TODO(alerts)` (→ D22). D18: `TODO(playback-quality)` (→ D30) | |
| D10a, only if D10 picks Mux | Written then: moving the video functions to Mux (architecture § 6.12) | Not part of the series unless the test says so |
| The other gap markers, and who replaces them | D19 replaces D16's `TODO(watch)` and adds `TODO(tastes)` (→ D25), `TODO(my-list)` (→ D22), `TODO(progress)` (→ D21), `TODO(rewards)` (→ D28), `TODO(discover)` (→ D24), `TODO(episodes)` and `TODO(auto-advance)` (→ D20), `TODO(comments)` (→ D23) and `TODO(store-link)` (→ D34). D20: `TODO(progress)` (→ D21), `TODO(captions)` (→ D29; D20's More menu switches the data saver itself), `TODO(unlock)` (→ D26), the end card's `TODO(my-list)` (→ D22) | Each is replaced by the prompt that owns its feature; D31 searches for any left |
| The iOS setup (bundle ID, Apple credentials, Clerk's iOS entry, the first iOS build) | Done on 2026-12-02 for the first development build (the bundle ID, the certificate, the iPhone's profile, the push key: AGENTS.md); D18 builds again with its native libraries; Clerk's iOS entry before D25 | Expo Go (SDK 58) can't open the project, so the iPhone tests on the development build |
| The Android development build, and every Android check | D32a | Each app prompt writes its Android checklist for D32a and keeps Android compiling |
| Native Sign in with Apple | D25, from prompt 28c | |
| Store products, prices, offerings, sandbox tests | D33, from prompt 22's Part C and 28g | |
| The app icon, the logo, store screenshots and listings | D34, from 28h | The owner supplies all art |

**Where the reader app's unbuilt prompts went** (architecture § 17, "What happens to
the existing prompts"): 22's Part C → D33; 28a → D18; 28c → D25; 28d → D31 and D32;
28e → D22; 28g → D33; 28h → D34; 28b and 28f (audio, audio downloads) no longer apply;
23 stays the design source for rewarded ads in v2. The old files stay in `prompts/` as
history.

---

## Rules every prompt follows

These sit on top of AGENTS.md; where they differ, AGENTS.md (rewritten by D02) wins.

**The page's shape** (the reader series' format; `prompts/28a` and `prompts/22a` are
good models):
1. First line: `Read AGENTS.md first and follow it strictly. Do only what is on this
   page.` Dashboard prompts add: `Read the dashboard's AGENTS.md too
   (C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md): it owns the schema, and its
   rules apply to everything in that repository.`
2. `# D07 — Database: statistics and new-episode alerts`: the full title from the
   table above.
3. A blockquote: **Written 2026-12-01** by step 3, from the two docs and the code on the
   `ios` branch that day; the review instruction; **Kind** (new build work, adapted, a
   pass, owner setup); **Why here**; **The calls the owner may flip**, each with
   *(Flip: …)*.
4. **BEFORE THIS PROMPT — STOP until all of these are true:** a numbered list,
   ending "If any is false, say which and stop."
5. **Owner tasks for this prompt, one dashboard at a time**, when there are any: exact
   menus and fields, what blocks what, and how long it takes.
6. **Steps** (split into Parts when two repositories or a server and an app are
   involved), each step specific: the file, the function, the rule, the section it
   comes from.
7. The checks: tests for every pure module; for the database, a verify script in
   `supabase/verify/` and the dashboard's three gates; for functions, HTTP proofs; for
   the app, an **iOS checklist**, which must pass before the prompt is done, and what
   the agent reads over Metro; then a short **Android checklist (run in D32a, the
   Android pass)**.
8. **Record it**: a Decisions entry in AGENTS.md ("D07 as built"), and the report ends
   with § Owner reminders' open items, one line each.
9. **Do not:** the traps specific to this page.
10. **Sources** read, with links where they are public pages.

**Length.** As long as the work needs and no longer: most pages land between 120 and
280 lines. Cite the docs' sections instead of copying them; copy only what the builder
must not miss.

**Names.** Every table, column, function, route, file, store, event and string comes
from the two docs or the code. A name a prompt needs that neither gives is marked
*proposed* in the page and listed in its review notes. Never two names for one thing.

**The standing rules this series repeats where they bite:**
- **Nothing is committed unless the owner asks.** D01 is the owner's instruction for
  its own commits.
- **No new library without the owner's yes**; a native change needs a new development
  build, and the page says so.
- **Migrations live only in the dashboard repository**: additive until D35, each with
  the owner's yes, a verify script that plays a guest, two viewers, a subscriber, an
  admin and `service_role` and rolls back, regenerated types diffed to show additions
  only (in both repositories, against a baseline regenerated before the migration, since
  the generator itself drifts: D03, step 12), and the dashboard's `typecheck`, `lint` and
  `build`. Every existing verify script still passes.
- **Secrets by name only.** Never printed, never in chat, never in a file that is
  committed; both GitHub repositories are public, so no personal email address either
  (AGENTS.md, "The GitHub repos are public").
- **The server decides access and money.** The app shows; `can_watch_episode()`,
  `playback` and the money functions decide.
- **Prices never appear in code.** They come from the stores through RevenueCat, in the
  viewer's own currency; coin amounts come from the database. Prices are global, never
  set for one country.
- **Real numbers only, no invented urgency** (the owner's rule of 2026-09-25): no
  countdowns on offers, no "Hot", no counts below their thresholds (architecture
  § 12.2).
- **The design is binding for layout and tokens** (`docs/MICRO-DRAMA-DESIGN.md` and
  the canvas at https://claude.ai/artifact/AkEEL8aLHASFgX9tGssZRB, private to the
  owner): Talebrim's twelve tokens, Inter only, no serif, one ember action per screen,
  every word over video on a backing of 70% or more, glass at 70% over video.
  Sample content on the boards (titles, counts, prices) is never hard-coded.
- **Each screen prompt runs the originality check** (design § 13) for its own screen
  before calling it done, and copies no other app's look or words.
- **Every screen has its four states** (loading, empty, error, offline) and meets
  AGENTS.md § Accessibility from the start; the passes (D31, D32) verify, they don't
  start the work.
- **iPhone first, then Android** (the owner, 2026-12-02: "we will be testing on
  iPhone, then later, after we are done with the iPhone, we will test the Android").
  Every app prompt is proven on the owner's iPhone, over Metro: on the iOS development
  build once D18 has made it, and in Expo Go before that, where the feature runs
  there. Android is tested in one pass, D32a, after D32. Until then every prompt keeps
  Android compiling (`typecheck`, `lint`, tests and the Android bundle export) and
  writes its Android checklist for D32a. A step that can't be seen on a phone says so;
  nothing is reported as seen that wasn't.
- **Strings** come from design § 11.3 where it has them; any new user-facing words are
  listed for the owner as copy to review.
- **After changing a platform file** (`.ios.tsx`, `.android.ts`, `.native.ts`), export
  that platform's bundle and find the file's code in it (AGENTS.md § Linting and
  Validation).

---

## The docs each prompt leans on

| Area | Architecture | Design |
| --- | --- | --- |
| Principles, honesty rules | § 1 | § 0, § 2 |
| Screens and routes | § 3.2, § 8.2 | § 10 |
| Journeys | § 4 | § 10 |
| Request targets | § 5.3 | — |
| Video, playback security, captions | § 6 | § 8 |
| The player in the app | § 7 | § 6.1, § 10.3 |
| App code, stores, cache, guests | § 8 | § 16 |
| Data model, functions, access, verify scripts | § 9 | — |
| Edge Functions and jobs | § 10 | — |
| Money | § 11 | § 10.6–10.9 |
| Engagement, social proof, comments, likes | § 12 | § 10.2, § 10.15 |
| Analytics | § 13 | — |
| Dashboard | § 14 | — |
| Identity, guests, age check, AGENTS.md rules | § 15 | § 10.1, § 10.13 |
| What carries over | § 16 | § 16 |
| Stages | § 17 | — |
| Owner tasks by vendor | § 18.2 | — |
| Quality targets | § 19 | § 12 |
| Colour, type, space, motion, icons, components | — | § 3–§ 9 |
| Copy | — | § 11 |
| Apple checklist, originality | — | § 12, § 13 |
