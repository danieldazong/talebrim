Read AGENTS.md first and follow it strictly. Do only what is on this page. This
is a PASS over screens that already exist, not new features. Change no layout,
no navigation, no colour token and no data query. If a fix requires a
structural change, list it and ask me before making it.

> **Reviewed 2026-10-07 against the code (everything through prompt 25 is
> built, with 21a, 22a and 23a, except prompt 22's Part C, which goes last,
> and prompt 23, which is version 2), AGENTS.md, the live routes and every
> frame in `material/`.** The review's calls are recorded in AGENTS.md §
> Decisions — 2026-10-07, "Prompt 26 (review)". What changed, and the calls
> the owner may want to flip:
> - **The frames are `material/N.png`.** This page named none. Each screen's
>   frame is listed in step 1, checked by viewing the file on 2026-10-07.
> - **More screens.** The audit now covers M1's code screen, the welcome
>   screen, Updates, Downloads, the Support form and the alerts sheet, which
>   were built after this page was written.
> - **Stale, fixed.** `danger` is `destructive` (#C9705F). There is no
>   `tailwind.config.js`: the tokens are in `src/global.css`'s `@theme` block.
>   Downloads are prompt 24's (this page said 25), accessibility is prompt
>   27's (it said 28), and `@react-native-community/netinfo` has been
>   installed and wired since prompt 15. Ember, gradients and teal follow
>   AGENTS.md as it stands (step 12), and locked content follows the server
>   rules built since (step 13).
> - **A wrong string.** M2's headline is "What do you love to read?"
>   (AGENTS.md § M2, `material/2.png`). The code says "What you love to
>   read": this page and the code shared the typo. Step 9 fixes it.
> - **Added: step 8, the Pressable bug.** AGENTS.md § Style Exception Rules
>   hands it to this prompt. A scan finds 17 Pressables in 13 files that still
>   pair a `className` with a `style` function, so their pressed and disabled
>   looks never render. (`grep` over-reports it: 51 of 79 Pressables use a
>   style function.)
> - **Added: step 6 names the parts.** Expo Router's `ErrorBoundary` export
>   and a `+not-found` route. Neither exists today.
> - **Dropped: "reuse one skeleton primitive".** All 18 skeletons already
>   share one idiom (flat `bg-surface` blocks with a radius class, labelled
>   and marked busy), so a `Skeleton` component would only forward a
>   `className`, which AGENTS.md § Code Simplicity Rules rules out. Step 3
>   checks the idiom instead. *(Flip: extract `components/ui/skeleton.tsx` and
>   move the 18 onto it: a large diff with no change on screen.)*
> - **Dropped: "consolidate all strings into one module".** It would touch
>   most screens and components, collide with the `ios` branch, and pull copy
>   out of the pure `lib/` modules that own and test their own (`billing`,
>   `alerts`, `paywall`, `profile`, `support`, `updates`). No localisation is
>   planned. Step 9 gives one shared constant to any message repeated on three
>   or more screens instead. *(Flip: the full consolidation, as its own prompt
>   after launch.)*
> - **Naming call (step 10).** "Talebrim" with a capital T in every sentence,
>   label and title, as the plan name ("Talebrim Unlimited"), the support
>   sender, the public pages and the welcome screen already write it.
>   Lowercase `talebrim` stays the logotype only. M1's legal line was the one
>   lowercase sentence. The name under the app icon is `talebrim-app` today
>   and becomes "Talebrim". *(Flip: lowercase everywhere, and leave the icon
>   name.)*
> - **Retry call (step 4).** One visible label, "Try again": ten buttons say
>   "Retry", and Updates' says "Try again", as the sentences beside them do
>   ("Couldn't download. Try again."). *(Flip: "Retry", changing Updates'
>   one.)*
> - **Not here, on purpose.** M5a's large-text gap, and every other text-size
>   fix, is prompt 27's. The age gate is not built and needs its own prompt:
>   step 11 reports it.

**BEFORE THIS PROMPT — check these:**
A. **The tree is shared.** Run `git status` and `git branch` first and say what
   is already modified. The `ios` branch holds other sessions' uncommitted
   work (iOS billing, alerts and downloads, the circle tab bar, banner
   titles). Touch only the files this pass needs, never revert or reformat
   theirs, and don't commit unless asked. AGENTS.md is edited by other
   sessions at the same time: make small anchored edits to it.
B. **Phones.** The owner's itel A662LM over USB and Metro (AGENTS.md §
   Running the development build), and the iPhone in Expo Go (`npx expo
   start --go`; its live state can be read over Metro: AGENTS.md "Learned on
   2026-10-06"). A state is "present" once you've seen it on a phone, or said
   why you couldn't.
C. **Accounts.** Reader B, `talebrim.reader.b+clerk_test@example.com` (code
   `424242`; no plan, no unlocks; it meets M2 first), is the free reader. The
   owner's account has a "View as a free reader" switch under "Development"
   on M11. It changes only what the screens draw: downloads and the player
   read the real plan, so the access tests in step 13 use reader B. **Signing
   the owner's account out deletes its downloads:** say so before you do it.
D. **Forcing a state, without touching `.env.local`.** A shell variable wins
   over the file. In PowerShell:
   - *Error:* `$env:EXPO_PUBLIC_SUPABASE_URL = "https://invalid.invalid";
     npx expo start --dev-client -c` (every request fails fast).
   - *Loading:* the same with `"http://10.255.255.1"` (nothing answers, so the
     skeletons hold).
   - *Offline:* airplane mode.
   - Restart Metro normally afterwards, and never print a key. The first
     screen showing its error state proves the override took.
E. **Frames.** No frame draws a loading, empty, error or offline state, so
   those come from AGENTS.md § UI Quality Bar. A frame's placeholder content
   is never data (AGENTS.md § UI Implementation Rules).
   `material/design-system.png` is the token board.

**THE STEPS**

1. **Audit every screen against its states, and paste the matrix before
   changing anything.** The screens, by route in `src/app/`, with the frame
   that draws each:
   - M1: `(auth)/sign-in.tsx`, its code screen `(auth)/verify.tsx`, and
     `sso-callback.tsx`. `material/1.png`.
   - The welcome screen: `(auth)/onboarding.tsx`. `material/Onborading-screen
     01.png` (the file's spelling).
   - M2: `(auth)/genres.tsx`. `material/2.png`.
   - M3: `(tabs)/index.tsx`, with the hero carousel, the Continue card and the
     tab strip. `material/3.png`.
   - M4: `book/[id].tsx`. `material/6.png`.
   - M5: `reader/[chapterId].tsx`. `material/7.png`.
   - M5a: `paywall/[chapterId].tsx`. No frame.
   - M6: `player/[chapterId].tsx`. `material/8.png`.
   - M7: `(tabs)/library.tsx`. `material/9.png`.
   - M8: `search.tsx`. `material/4.png`.
   - M9: `chapters/[bookId].tsx`. `material/5.png`.
   - M10: `subscription.tsx`. `material/11.png`.
   - M11: `(tabs)/profile.tsx`. `material/10.png`.
   - Added since this page was written, no frame: Updates (`updates.tsx`),
     Downloads (`downloads.tsx`), Support (`support.tsx`) and the alerts sheet
     (`alerts.tsx`).
   - Not audited: `health.tsx`, owner-only and development-only.

   The five states are loading, empty, no-results, offline and error. Add a
   column for any other state a screen already has: locked, not available
   (the story or chapter is gone or unpublished), no text or no audio,
   expired download, and unavailable on this platform (billing, alerts and
   downloads on the web preview and in Expo Go). Mark each cell *present*
   (name the file and component, and say you saw it on a phone), *missing*, or
   *not applicable* with a reason. States live in each screen's `*-states.tsx`
   (book, chapter-list, discover, library, reader, search, player) or inline
   (Updates, Downloads, Support, alerts, paywall, subscription, profile), and
   in the hooks that resolve them (`use-now-playing`, `use-chapter-reader`,
   `use-chapter-list`, `use-library`). Paste the matrix. Then fix the gaps,
   and paste it again. The matrix is the deliverable as much as the fixes are.
2. **Every state is SURFACE-MATCHED.** M5's on the reader's active theme,
   the cream `reader-light` included (`ReaderSkeleton` and the reader's
   failure pill already take the palette); M6's on its gradient; M5a's and the
   alerts sheet's on the `raised` sheet (`components/ui/sheet.tsx`); the tab
   screens, Updates, Downloads and Support on `bg` with `surface` cards; the
   error boundary and not-found of step 6 on `bg`. A state on the wrong
   background, a `bg` block on a `bg` screen that vanishes, or a `surface`
   block on a `surface` card is the tell that it was bolted on.
3. **Loading is a skeleton SHAPED LIKE THE REAL CONTENT:** cover-sized blocks,
   text-line bars, row-sized rows. There is no shared skeleton component, and
   none should be added. The 18 that exist (`DiscoverSkeleton`,
   `BookDetailSkeleton`, `ChapterRowsSkeleton` (two), `ChapterSortBarSkeleton`,
   `LibrarySegmentsSkeleton`, `LibraryGridSkeleton`, `ContinueCardSkeleton`,
   `SearchSkeleton`, `ReaderSkeleton`, `ScrubberSkeleton`,
   `AccountCardSkeleton`, `PlanCardsSkeleton`, `PlanStatusCardSkeleton`,
   `UpdatesSkeleton`, `DownloadsSkeleton` and the two `SheetSkeleton`s) share
   one idiom: flat `bg-surface` blocks with a radius class (`rounded-card`,
   `rounded-cover`, `rounded-pill`), the real screen's own size constants
   (`CHAPTER_ROW_HEIGHT`, `STORY_COVER_CARD_WIDTH`), and an `accessible`
   "Loading …" label with `accessibilityState={{ busy: true }}`. Check every
   one against that idiom and against the content it stands in for, fix
   drift, and build the missing ones the matrix finds the same way. Blocks on
   a `surface` card are `bg-raised`, so they don't vanish. No shimmer and no
   animation: AGENTS.md asks for restrained motion.
   A spinner belongs inside a control (a button, a row's trailing slot, the
   download buttons) or on `sso-callback.tsx`, a transient route with no
   content to shape, which must sit on `bg`. A spinner anywhere else is a bug.
4. **Empty, no-results and error are VISIBLY DIFFERENT from each other on
   every screen.** An empty library is a new account's default and must look
   intentional (M7's "Tap + My List on a story's page to save it here." under
   its icon is the model). M8's no-results must name the term typed and must
   not look like an empty search field or its recent-searches list. Updates
   already tells "Nothing to follow yet" from "No new chapters yet". A failed
   request offers a retry. If any two states on a screen look alike, that is
   a bug. **One retry label, "Try again"** (AGENTS.md asks for warm, adult
   copy): `grep -rn 'label="Retry"' src` finds ten (`paywall/[chapterId]`,
   `subscription`, `book-states` (two), `chapter-list-states`,
   `discover-states`, `library-states`, `player-states`, `reader-states`,
   `search-states`). Change them, and the "Retry …" accessibility labels
   beside them, to "Try again" (Updates' button already says it, and so do the
   sentences in the failure lines).
5. **Offline is its own state, not an error.** `@react-native-community/netinfo`
   (12.0.1) is installed and wired into TanStack's `onlineManager` in
   `lib/query-client.ts` (`isConnected` null counts as online). Check that
   wiring and leave it. Without it, queries fail as generic errors
   (https://tanstack.com/query/latest/docs/framework/react/react-native).
   Then check each rule:
   - Offline with a warm cache reads normally, with no banner over content
     that works.
   - Offline with a cold cache shows the offline state, never the error one.
     M3's `DiscoverOffline`, with "See your downloads", is the model.
   - A downloaded chapter opens and plays from the phone's copy: from M5, M6
     and the Downloads screen, and since 2026-10-07 even when the connection
     claims to be up and answers nothing (AGENTS.md § Decisions — 2026-10-07,
     "Downloaded chapters open from the phone"). Past its 30 days offline it
     says "Connect to the internet to keep this chapter offline."
   - An action that needs the network says so where it is: Support's Send is
     off and keeps the draft; delete account says it needs a connection;
     purchases and restore say the store couldn't be reached.
   - Report, never change, that a My List change made offline is not kept if
     the app is closed (accepted: AGENTS.md § Decisions — 2026-09-25, "M7").
6. **Add a root error boundary with a branded fallback and a way to recover,
   plus the unmatched-route screen.** A white React error screen is the worst
   outcome in production. Use Expo Router's own parts
   (https://docs.expo.dev/router/error-handling/):
   - Export `ErrorBoundary` from `src/app/_layout.tsx`. It gets `{ error,
     retry }` (`ErrorBoundaryProps`, `expo-router`). It renders on `bg`: a
     Fraunces heading, one plain line, an ember "Try again" that calls
     `retry`, and an outlined "Go to Discover" that replaces to `/`. The
     fallback shows no error message, code or stack. The console already has
     it.
   - Add `src/app/+not-found.tsx` on `bg`: a heading, one plain line, and a
     "Go to Discover" that goes to `/` (the routing gate sends a signed-out
     reader on to M1). It replaces Expo Router's own "Unmatched Route".
   - Each has exactly one ember element. Write plain, honest copy and flag it
     (step 9).
   - Prove both. For the boundary, make one screen throw while it renders
     (temporarily, then remove it), and see the fallback on a phone, then
     recover with "Try again". For not-found, open an unknown route
     (`talebrimapp://nowhere`). Report that the boundary catches the routes
     under the root layout, and does not catch an error thrown by the layout
     or its providers themselves.
   - Do not add Sentry, Bugsnag or any crash-reporting SDK. AGENTS.md does not
     specify one and it needs the owner's sign-off. PostHog stays explicit
     events only.
7. **Ban these across the whole app, and grep to prove it:**
   - `Alert.alert`, except where a confirmation needs the system's own: today
     `lib/confirm.ts` (`confirmDestructive()`: M11's sign-out and delete
     account), `hooks/use-downloads.ts` (the download size confirmation),
     `app/downloads.tsx` ("Remove all downloads?") and the development-only
     `app/health.tsx`. Anything else must be inline.
   - Any toast, red or not (none exists: keep it so).
   - A raw error message, code or stack trace shown to a user. Today none
     is: the SSO log in `(auth)/sign-in.tsx` is `__DEV__`-only, and
     `deletion.message` on M11 is the app's own sentence. Prove it for every
     catch path that feeds the screen, `lib/auth-errors.ts` included.
   - The strings "null", "undefined", "NaN" and "[object Object]" on screen.
     A grep can't prove this: list every template literal that reaches the
     screen or an accessibility label with a nullable or numeric value in it,
     check each has a fallback, and unit-test the pure formatters
     (`lib/format.ts`, `library.ts`, `chapter-list.ts`, `updates.ts`,
     `billing.ts`) with `null`, `NaN` and `Infinity`.
   - `00:00` for an unknown duration. `formatDuration()` returns "Duration
     unknown"; prove no hard-coded "00:00" reaches a screen (the seed data's
     timestamps are not on one).
   Paste the grep results.
8. **Fix the Pressables that pair a `className` with a `style` function.** On
   this NativeWind a `className` turns `style` into an array, and React Native
   only calls a `style` that is itself a function, so the pressed or disabled
   look silently never renders (AGENTS.md § Style Exception Rules; found
   2026-09-24). `Button` and `player-controls.tsx` are already right. A scan of
   every `<Pressable …>` opening tag on 2026-10-07 found 79 Pressables, 51
   with a style function and **17 with both**, in 13 files:
   - `components/book/`: `book-chapters.tsx` (1), `book-header.tsx` (2),
     `book-synopsis.tsx` (1), `chapter-preview-row.tsx` (1)
   - `components/reader/`: `chapter-body.tsx` (1), `reader-pill.tsx` (1),
     `reader-settings-sheet.tsx` (2), `reader-toolbar.tsx` (2),
     `reader-top-bar.tsx` (2)
   - `components/search/`: `search-result-row.tsx` (1), `search-states.tsx` (1)
   - `components/ui/`: `chip.tsx` (1), `segmented-control.tsx` (1)

   Re-run that scan first, since the tree moves. The fix, per Pressable: keep
   the `className` for layout and colour, and give the pressed or disabled
   look as a plain `style` *object* driven by `onPressIn` and `onPressOut`
   state, as `Button` does; or move the Pressable's whole style into the
   function through `StyleSheet`, as `player-controls.tsx` does. Layout must
   not move: compare each screen before and after. The only visible change is
   the pressed dim that never showed. `chapter-body.tsx`'s is M5's page-tap
   area (`accessible={false}`): keep it so. Then add the one allowed new test,
   `src/__tests__/pressable-style.test.ts`, which walks `src` and fails if any
   `<Pressable>` has both, so the bug can't return. Control-run it against the
   original code. On a phone, hold a finger on a chip and on a segment of a
   segmented control (both are shared components, used on several screens)
   and see them dim.
9. **COPY AND VOICE.** Talebrim's register is premium and nocturnal: warm,
   adult, never neon, girlish, saccharine or jokey.
   - Fix the strings AGENTS.md specifies. M1's "Pick up where you left off"
     is right. **M2's headline is wrong:** `(auth)/genres.tsx` says "What you
     love to read", and AGENTS.md § M2 and `material/2.png` say **"What do
     you love to read?"**.
   - Where AGENTS.md specifies no string, do not invent marketing language:
     write plain, honest copy, and FLAG every string you write or change in a
     list for my review. AGENTS.md's earlier "Copy, flagged for the owner"
     lists stand as written unless one breaks the register: report those.
   - Keep each string where it lives. The copy of `billing`, `alerts`,
     `paywall`, `profile`, `support` and `updates` stays in those pure `lib/`
     modules, which test it. Only where the same message appears on three or
     more screens in different words (the offline line, the "Couldn't …"
     failure line, "Try again"), give it one shared constant in
     `constants/copy.ts` and use it everywhere. Duplicate twice, extract on
     the third (AGENTS.md § Code Simplicity Rules).
   - Grep the user-facing strings for "Oops", "Uh-oh", "Whoops", "Yay",
     exclamation marks and emoji, and report what you find.
10. **NAMING, applied everywhere a user can see.**
    - **The product is "Talebrim"** in every sentence, label and title: "You
      must be 18+ to use Talebrim.", "Talebrim Unlimited" (the plan: always
      `PLAN_NAME` from `constants/plan.ts`, never retyped), "Talebrim
      Support". The lowercase `talebrim` is the logotype only (M3's header
      beside the logo; the frames' wordmark). Never "Talebrim Books". Fix
      `(auth)/sign-in.tsx`'s legal line, the one lowercase sentence; the
      welcome screen is right.
    - **The name under the app icon.** `app.json`'s `name` is `talebrim-app`.
      Set it to "Talebrim". Change nothing else there: `slug`, `scheme`, the
      package and the bundle id stay. It reaches the phone with the next
      native build.
    - **"Story" and "Stories" in all free copy;** "book" stays in code, schema
      and query keys. Two labels keep "Books": M7's "Books / Audiobooks"
      toggle (AGENTS.md § M7, `material/9.png`) and M8's "Books" chip
      (`material/4.png`), because the specs and frames set them. Flag both.
      Screen readers hear the same words.
    - **The plan is "Talebrim Unlimited"**, M11's pill "Unlimited". Grep proves
      no "Ad-Free" or "Go Ad-Free" is user-visible (only comments mention
      them today), and no free-unlock or rewarded-ad wording, which is version
      2.
    - **`maturity` `mature_17` displays as "Mature 18+"** (`maturityLabel()`).
      Grep proves the raw value never reaches a screen.
    - **Platform words match the platform:** "Google Play", "Android's
      settings" and "Play" only on Android; "App Store", "Apple Account" and
      "Settings" only on iOS; "the Talebrim mobile app" on the web preview and
      in Expo Go (`storeWords()`, `alertsSystem()`).
    - **Placeholder names.** Grep user-visible strings for "NovelNow",
      "Halaud", "lingua" and any other name left over from the design
      materials. Today only two code comments mention "NovelNow" (explaining
      a deviation): ignore comments, report anything on screen.
11. **Re-check every item earlier prompts were told to surface, and report its
    status. Resolve none.** This page's earlier list is out of date: most were
    settled by the owner since. Confirm each against the code and say if this
    page is wrong:
    - **17+ versus 18+ on M1:** settled in copy ("18+", the label "Mature
      18+", the enum `mature_17` unchanged). **Still open: the age gate.**
      AGENTS.md § Content Rules says to show one before content access, every
      live story is `mature_17`, and `src` has no age gate: M1's legal line is
      all there is. It needs its own prompt and the owner's decision on
      whether that line is enough (AGENTS.md "Open before M5 ships").
    - **The wordmark:** settled for M3 (`images.logo`, `assets/Image/logo.png`,
      beside the name: Decisions — 2026-10-03). Check M1 and the welcome
      screen draw the same logo. **Still missing:**
      `assets/Image/cover-placeholder.png` (`Cover` draws a flat `surface`
      box: `// MISSING ASSET: cover-placeholder`) and
      `assets/Image/notification-icon.png` (`lib/push.ts`).
    - **Six tab-strip entries against seven genres:** settled. The strip
      follows the genres of the published stories (Decisions — 2026-10-02).
    - **M2's eleven chips and "Pick 3 or more.":** settled. M2 offers the
      dashboard's twelve genres, has no minimum (Skip and Start Reading both
      work), and its subline differs from the frame on purpose.
    - **The undefined third onboarding step: open.** `(auth)/genres.tsx`
      draws three dots with `CURRENT_STEP_INDEX = 1` (the second active),
      while `material/2.png` draws the first active; the real flow is welcome,
      sign in, genres. Report it. Build no third step and move no dot.
    - **The omitted "#1 Trending":** settled ("★ New Serial": Decisions —
      2026-09-25).
    - **M9's sort default:** settled (oldest first, as the frame draws it).
    - **M6's "Audio sync active" and the hamburger:** settled. The label
      shows only while the sync is true (`syncActive`), and the hamburger is
      omitted on purpose. Confirm the label is never shown while false.
    - **M8's mini player: open.** M8 is a pushed screen outside the tab shell
      (`lib/mini-player-visibility.ts` covers the three tab routes), so it has
      none, and AGENTS.md does not say. Report.
    - **Legal URLs and the support address:** settled. `constants/legal.ts`
      gives talebrim.com's Terms and Privacy, live since 2026-10-01, and
      support is M11's Help form, which emails `support@nouvrix.com`. Confirm
      M1, M10 and M11 link both.
12. **Verify the app-wide invariants hold after all of the above, and paste
    evidence:**
    - **Exactly one ember element per screen,** on the primary action. Exempt:
      the tab bar's selected circle, progress bars and their fills, the
      active-tab underline, M2's active step dot, M9's Reading row edge and
      pill, and a spinner inside an ember button. List each screen's ember.
      The inline retry buttons are `secondary` or `outlined` so they never
      compete with a screen's own ember (M9's "See plans", M10's Subscribe);
      the error boundary and not-found, with no other ember, use it.
    - **Gradients:** M6's one soft `#150E1F → #2C1E42`, and the three
      approved in `src/theme/colors.ts` (the onboarding collage fade, M3's
      hero card fade, and the tab bar's glass sheen). Grep every
      `LinearGradient`: no others.
    - **Teal** is the secondary accent: audio affordances, badges, download
      controls, Updates' "New", the open lock. Never a primary action. **Blush**
      is decorative, never body text. **Status is a labelled pill, never
      colour alone.**
    - **`destructive` (#C9705F)** only on Sign out, Delete account and
      destructive links.
    - **No raw hex outside the `@theme` block of `src/global.css`,** mirrored
      in `src/theme/colors.ts` only for props that take no className. Grep
      `#[0-9a-fA-F]{3,8}` in `src`, outside those two files, tests and
      comments, and give a reason for every survivor.
    - **No white text on ember:** its labels are `ink` (#1A1420).
    - **Type:** Fraunces for headings, Inter for chrome, Literata only in the
      reader's body (Atkinson Hyperlegible is its optional font), no script
      or decorative font.
    - **Imagery:** nothing generated. Covers come only from the app's own
      Supabase Storage, through `Cover` (`expo-image`, 2:3, with a
      placeholder). The account's photo from Clerk's CDN is the one approved
      exception (AGENTS.md § Decisions — 2026-10-01, "M11's avatar is the
      account's photo"). No hotlinked third-party image, and local images only
      through `constants/images.ts`.
    - **Flat:** no shadow, glow, sparkle or text shadow. Grep `shadow`,
      `elevation` and `textShadow`.
13. **Confirm no locked content is reachable by a reader with no plan and no
    unlock. Test each path, as reader B.** The lock rule is `chapterStateFor()`
    and `lockStateFor()`: free by the chapter's own `access`, unlocked by the
    reader, or opened by Talebrim Unlimited, and never by a chapter's number.
    - **Every way to a locked chapter ends at M5a or the screen's own Locked
      state, never at the content:** M4's Read,
      Listen and preview rows; M9's rows; the Continue card on M3 and M7;
      Updates' rows; M5's end-of-chapter "Unlock chapter n"; M6's next and
      previous; autoplay (it stops before a locked chapter, and opens M5a only
      while M6 is focused); a deep link straight to `talebrimapp://reader/<id>`
      or `player/<id>`, which shows Locked, never the text or audio.
    - **A search result, a Library grid item and a notification tap open
      only M4**, never a chapter.
    - **The server agrees.** For this reader a locked chapter's `chapters` row
      comes back empty (so `chapterTextOptions()` gets nothing), and its audio
      won't sign. Run, from the dashboard repo
      (`C:\Users\PC\Desktop\story-app-dashboad`), `npx supabase db query
      --linked -f supabase/verify/<file>` for `locked_text_rls.sql`,
      `audio_read_policy.sql`, `entitlements_rls.sql` and
      `reader_tables_rls.sql` (29, 27, 31 and 47 checks when last run; each
      rolls back what it seeds), and paste their pass counts.
    - **Downloads:** the queue refuses a locked chapter, and the access check
      deletes a download that has turned locked.
    - **A lapse or a dashboard lock stops a loaded locked chapter:**
      `recheckLoaded()` pauses it, records the place and unloads it.
    - **The free-reader switch is no substitute.** It changes only what the
      screens draw (see "Before this prompt", item C).

Do not: add a feature, screen, route or dependency (the error boundary and
`+not-found` of step 6 are the only additions of that kind; netinfo is already
installed); add a skeleton wrapper, a shimmer or any animation; move strings
into one module; change a layout, token, query or navigation structure; add
analytics, crash reporting or A/B tooling; invent marketing, legal or support
copy; resolve any step-11 item on your own; alter any table, policy or view;
touch text-size or screen-reader work (prompt 27 owns it, M5a's large-text gap
included); change `slug`, `scheme`, the package name or the bundle id.

Finish by running `npm run typecheck`, `npm run lint` and `npm test` (the
Pressable guard included). If you touched a platform file (`*.ios.tsx`,
`*.android.tsx`, `*.native.ts`), also export that platform to a folder outside
the repo and look for its code in the bundle (AGENTS.md § Linting and
Validation). Then paste:
- the state matrix from step 1, before and after;
- the grep results from steps 7 and 10;
- the Pressable scan from step 8, before and after, with the on-phone
  pressed-state proof;
- the flagged-copy list from step 9;
- the status of every step-11 item;
- the invariant evidence from step 12;
- the locked-content results from step 13;
- every temporary change you made to force a state or an error, and that each
  was reverted.

**Record it.** In AGENTS.md: § Decisions, "Prompt 26 as built" (the matrix in
brief, every deviation from this page, the flagged copy and the open items);
and § Style Exception Rules' Pressable note, now that they are fixed. Add no
component to § Component Creation Rule unless the pass added one. Report the
copy for my review, every deviation from this page, and end with § Owner
reminders' open items, one line each.
