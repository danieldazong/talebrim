Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D16 — App: design tokens and the shell

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-DESIGN.md` (§ 3–§ 9, § 13, § 16), `docs/MICRO-DRAMA-ARCHITECTURE.md`
> (§ 3.1, § 8.1–§ 8.4, § 16), the README's "Who builds what" and the code on the `ios`
> branch that day. Testing follows the owner's decision of 2026-12-02: the iPhone first;
> Android in D32a, the Android pass. Review it against the code and AGENTS.md before
> building ("Review prompt D16 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: adapted, and a removal.** The tokens stay; the type becomes Inter only; icons
> move to SF Symbols and Material Symbols; the tab bar gets four tabs; the read-and-listen
> code goes. No database, function or native change: `expo-audio` and `expo-keep-awake`
> stay installed until D18's new build removes them.
>
> **Why here.** It is the first app prompt. Every screen after it builds on these tokens,
> this type ramp, this icon component and these four tabs, and the reader, audio, parity
> and downloads code would otherwise stand in their way, with tests that keep the old
> shapes alive.
>
> **The calls the owner may flip:**
> - **The reader-era screens that later prompts adapt stay, trimmed so they compile**, with
>   `TODO(<feature>)` markers where they reached retired code: Search (D24), Updates and
>   the alerts sheet (D22), M10 (D27), Profile and Your genres (D17, D25). *(Flip: delete
>   them now, and let each prompt rebuild from the `reader-v1-final` tag.)*
> - **Icons come from `expo-symbols` on both phones.** It is installed (57.0.3) and, on
>   Android, draws Material Symbols from its own font dependency
>   (`@expo-google-fonts/material-symbols`), so nothing new is installed. *(Flip:
>   `@expo/vector-icons`' MaterialIcons on Android.)*
> - **ExtraBold uses Inter's 24pt cut**, because 800 is drawn only at 34 and 40 and
>   design § 4.1 gives titles of 22 and above the 24pt cuts; § 16's file list names only
>   the 24pt SemiBold and Bold. *(Flip: the 18pt ExtraBold.)*
> - **Tab labels stay 12px, as built.** Design § 9 says 11 pt, and § 4.2 says "tab labels
>   11 as built", but `nav__label` draws 12. *(Flip: 11.)*
> - **Every `Button` variant is 50 tall**, so buttons stacked together match (design § 9
>   gives 50 for the primary; § 10.13's three sign-in buttons are all 50). *(Flip: the
>   primary only.)*
> - **The new text-size caps (D01 question 7) go into the shared components and the shell
>   now**; each older screen takes them when its prompt rebuilds it, and D32 audits.
>   *(Flip: change all 224 `maxFontSizeMultiplier` values now.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D02 is done:** AGENTS.md is the micro-drama one, and the app is on `micro-drama` with
   a clean tree.
2. **The owner has answered D01's questions 7 and 8** (the text-size caps and the type
   rules); D02 recorded them. This page writes them into code.
3. **Stages 1–3 are done through D15, or through D12** (the README's "Overlap"). This page
   reads no new table: the order is the series', not a data need.
4. **The iPhone runs Expo Go for SDK 57**, signed in to the same Expo account as the
   terminal, and the old app's downloads are removed on every phone (Owner task 1).

If any is false, say which and stop.

## Owner tasks for this prompt

**1 · Remove the old downloads** (in the app as it is today, on the iPhone and on the
itel) — *blocks this page's code reaching a phone; a minute each.* Profile → Downloads &
offline storage → Remove all downloads. This page deletes the code that knows where those
files are, so after it they would stay on the phone with nothing to remove them.

## Part A — retire the read-and-listen code (architecture § 16; README "Who builds what")

1. **Record before:** `npm test` (tests and suites) and `npx tsc --noEmit`, for the report.
2. **Delete these** with `git rm`, their tests with them. Before deleting
   `src/types/reader.ts`, move `LibraryItemRow` and `UnlockRow` into `src/types/catalog.ts`
   (`lib/queries/library-items.ts` and `unlocks.ts` use them).
   - **The text reader:** `src/app/reader/`, `src/components/reader/`,
     `src/hooks/use-chapter-reader.ts`, `use-reading-position.ts`, `use-reader-chrome.ts`,
     `src/lib/chapter-text.ts`, `src/store/reader-store.ts`, `src/types/reader.ts`.
   - **The audio player and mini player:** `src/app/player/`, `src/components/player/`,
     `src/lib/audio/`, `src/hooks/use-audio.ts`, `use-audio-playback.ts`,
     `use-now-playing.ts`, `use-mini-player.ts`, `src/lib/mini-player-visibility.ts`,
     `src/store/playback-store.ts`, `src/lib/queries/audio.ts`.
   - **Parity:** `src/lib/parity/`, `src/hooks/use-parity-sync.ts`, `use-handoff-notice.ts`,
     `src/store/parity-store.ts`, `src/lib/queries/reading-position.ts`.
   - **The story page and chapter list:** `src/app/book/`, `src/app/chapters/`,
     `src/components/book/`, `src/components/chapters/`, `src/lib/chapter-list.ts`,
     `src/hooks/use-book-detail.ts`, `use-chapter-list.ts`, `src/lib/queries/book.ts`,
     `chapters.ts`.
   - **The paywall:** `src/app/paywall/`, `src/hooks/use-paywall-chapter.ts`, and
     `src/lib/paywall.ts` once step 3 has moved its M10 parts out.
   - **Seed data:** `src/data/seed-catalog.ts`.
   - **Audio and text downloads:** `src/lib/downloads/`, `src/app/downloads.tsx`,
     `src/components/downloads/`, `src/store/downloads-store.ts`, `src/hooks/use-downloads.ts`
     (after step 3 moves `useIsOnline`), `use-download-opening.ts`,
     `src/lib/queries/downloads.ts`. v1.1's downloads prompt brings the design back from the
     tag.
   - **What only the old Discover and Library used:** `src/app/(tabs)/library.tsx`,
     `src/components/library/`, `src/hooks/use-library.ts`, `use-continue.ts`,
     `use-picked-for-you.ts`, `use-hero-carousel.ts`, `use-row-check.ts`, `use-elapsed.ts`,
     `src/lib/hero.ts`, `src/components/discover/hero-card.tsx`, `hero-carousel.tsx`,
     `taste-invite.tsx`. § 16 marks Library, Continue and Picked for You "Adapt", but each
     is built on reading positions, the audio player or the hero, so none stands without
     the code above. Their prompts build the new versions and read the tag for the
     patterns: the resume card and History (D21), My List's rows (D22), Picked for You on
     `lib/feed/rank.ts` (D24). The hero gives way to the Tonight card (design § 10.10).
3. **Fix what remains.** Each of these imported a deleted file (an import graph of `src`,
   2026-12-01):

   | File | Change |
   | --- | --- |
   | `src/app/_layout.tsx` | Drop `useParitySync()`, `useDownloadsSync()` and the `Stack.Screen`s of `book/[id]`, `reader/[chapterId]`, `player/[chapterId]`, `chapters/[bookId]`, `paywall/[chapterId]` and `downloads`. The gate itself is D17's |
   | `src/app/(tabs)/_layout.tsx`, `src/app/(tabs)/index.tsx` | Do Part D, steps 1 and 3, now: the old Discover and the mini player go, and typecheck can't pass before |
   | `src/app/(tabs)/profile.tsx`, `src/lib/profile.ts` | Remove the reading rows (Reading preferences, Font, Theme), their sheet and the Downloads row; "Your genres" moves into the Account group; `signOutMessage()` loses its downloads count (tests follow) |
   | `src/lib/paywall.ts` → `src/lib/plans.ts` (*proposed*) | `SUBSCRIPTION_FROM` (without `paywall` and `chapter_list`), `isSubscriptionFrom` and `openPlans` move to the new file, their tests to `plans.test.ts`; Profile and M10 import from it |
   | `src/app/subscription.tsx` | Drop the return-to-chapter path (`openUnlockedChapter` and M5a's `chapterId`, `mode`, `bookId` and `from` params) |
   | `src/app/updates.tsx`, `src/hooks/use-alerts.ts` | A tap on a row, or on an alert, opens nothing yet: `// TODO(updates)`, `// TODO(alerts)` (D22) |
   | `src/app/search.tsx` | A result tap opens nothing yet: `// TODO(search)` (D24) |
   | `src/components/providers.tsx` | Drop `setParityUser` and `recheckLoaded`. The lapse watcher's only action was the audio player, so its subscription goes, with `// TODO(unlimited)` where D27 makes a lapse stop a locked episode (architecture § 4.5) |
   | `src/hooks/use-catalog-sync.ts`, `src/lib/catalog-sync.ts` (+ tests) | Drop `recheckLoaded`, the downloads check and `changeTouchesChapter`, and stop invalidating the deleted keys. D17 moves the sync to the new topic |
   | `src/hooks/use-sign-out.ts`, `use-delete-account.ts`, `src/lib/session.ts` | Drop the player, the parity flush and queue, the `parity`, `playback` and `downloads` slices and the download files; the rest of the order stands. D18 and D21 add the pool and the progress writer (§ 8.8) |
   | `src/hooks/use-contact-support.ts` | `useIsOnline()` moves to `src/hooks/use-is-online.ts` (*proposed*) |
   | `src/lib/library.ts` (+ test) | Keep only `withBookAdded`, `withBookRemoved` and their "optimistic My List" tests: `use-my-list.ts` uses them |
   | `src/lib/analytics.ts` (+ test) | Remove the events whose senders are gone (`chapter_opened`, `chapter_finished`, `continue_resumed`, `hero_opened`, `hero_swiped`, `handoff`, `paywall_shown`, `paywall_dismissed`, `download_requested`, `download_failed`, `download_removed`, `offline_chapter_opened`), `trackHandoffStart`, `trackHandoffLanded`, `StoryProps`, `restore_tapped`'s `paywall`, and the retired type imports |
   | `src/lib/query-keys.ts`, `src/lib/query-client.ts` (+ tests) | Remove the `book`, `chapters`, `readingPosition`, `downloads` and `audio` keys; `NEVER_PERSISTED` keeps `billing` |
   | `src/lib/__tests__/no-leaks.test.ts` | Drop the chapter-list, library and downloads cases |
   | `src/app/+not-found.tsx`, `src/components/error-fallback.tsx` | "Go to Discover" goes to `/discover` (it went to `/`, which is now Watch) |
4. **Kept, compiling, until their prompt.** After step 3 none of these imports a deleted
   file. Some are reached by no screen for a few prompts; that is expected, and each owning
   prompt adapts them (architecture § 16, "Adapt"):

   | Kept | Adapted by |
   | --- | --- |
   | `src/lib/recommend.ts` (+ test) | D19, as `lib/feed/rank.ts` |
   | `src/lib/discover-tabs.ts`, `src/hooks/use-discover-tabs.ts`, `src/components/discover/` (header, tab strip, shelf, cover card, states) | D24 |
   | `src/app/search.tsx`, `src/lib/search.ts`, `src/lib/queries/search.ts`, `src/store/search-store.ts`, `src/components/search/` | D19 links it, D24 rebuilds it |
   | `src/app/updates.tsx`, `src/lib/updates.ts`, `src/hooks/use-updates.ts`, `src/store/updates-store.ts`, `src/components/updates/`, `src/app/alerts.tsx`, `src/lib/push.ts`, `src/lib/alerts.ts`, `src/hooks/use-alerts.ts`, `src/hooks/use-my-list.ts`, `src/lib/queries/library-items.ts` | D22 (D19 follows `use-my-list.ts`'s pattern for likes) |
   | `src/app/subscription.tsx`, `src/components/subscription/`, the billing modules | D26, D27 |
   | `src/app/(tabs)/profile.tsx`, `src/components/profile/`, `src/app/your-genres.tsx`, `src/store/onboarding-store.ts`, `src/lib/onboarding.ts`, `src/data/genres.ts`, `src/lib/labels.ts` | D17 (guests), D25 |
   | `src/types/states.ts`, `src/lib/queries/unlocks.ts`, `catalog.ts`, `app-settings.ts`, `src/lib/covers.ts` | Serve the screens above until their prompts replace them |
5. **Prove the removal:** `npm run typecheck` is clean, and `rg` over `src` finds no
   `@/lib/(audio|parity|downloads)`, `reader-store`, `parity-store`, `playback-store`,
   `downloads-store`, `use-downloads` or `expo-audio` import.

## Part B — tokens and type (design § 3, § 4, § 16)

1. **`src/global.css`'s `@theme`:** remove `--color-reader-light`, `--color-reader-sepia`,
   `--font-display`, the `--font-body*` and `--font-reader-accessible*` tokens and
   `--text-reader*`. Add `--font-ui-bold` and `--font-ui-extrabold` (design § 4.1) and
   `--font-title-semibold` and `--font-title-bold` (*proposed*: Inter's 24pt cuts, for
   sizes of 22 and above). The colours are otherwise unchanged ("Nothing is added").
2. **Fonts.** Add `Inter_18pt-Bold.ttf`, `Inter_24pt-SemiBold.ttf`, `Inter_24pt-Bold.ttf`
   and `Inter_24pt-ExtraBold.ttf` from the same Google Fonts Inter download the 18pt files
   came from (its `static/` folder; `assets/fonts/Inter-OFL.txt` covers them). If you can't
   download them, ask the owner to put them there. Register them in `src/lib/fonts.ts` as
   `Inter-Bold`, `Inter-ExtraBold`, `Inter-Title-SemiBold` and `Inter-Title-Bold`
   (*proposed*), matching the tokens exactly. Delete every `Fraunces*`, `Literata*` and
   `AtkinsonHyperlegible*` file and its OFL file from `assets/fonts/`. `src/theme/
   typography.ts` mirrors the tokens and loses `readerFontFamily`, `readerType` and
   `ReaderFont`.
3. **The ramp** (design § 4.2) as `@utility` classes that set size, line height and
   tracking only: `type-display`, `type-large-title`, `type-title-1`, `type-title-2`,
   `type-title-3`, `type-headline`, `type-body`, `type-subheadline`, `type-footnote` and
   `type-caption` (*proposed*). The face comes from a `font-*` class beside it, so two
   classes never set the same property (Title 1 is `type-title-1 font-title-bold`).
   Captions' four sizes are D29's. Numbers use `tabular-nums` (§ 4.3).
4. **Retarget the serif.** `text-heading` keeps its name for the screens later prompts
   rebuild, now `--font-title-bold` in champagne. `Heading` becomes Large title
   (`type-large-title font-title-bold`, champagne) and `Body` becomes Body (`type-body
   font-ui`). `_layout.tsx`'s `headerTitleStyle` and the welcome screen's two
   `font-display` (D17 deletes that screen) move to Inter. Afterwards `rg
   "font-display|font-body|font-reader|text-reader"` over `src` finds nothing.
5. **`src/theme/colors.ts`:** remove `readerLight`, `readerSepia`, `readerColors`,
   `nowPlayingGradient` and `heroCardFadeGradient`. Keep `collageFadeGradient` (the age
   check, D17) and `tabGlass`. The two scrims over video arrive with their first use, D19.
6. **Text size** (§ 4.3, D01 question 7): `src/constants/accessibility.ts` gains the two
   caps as the owner answered (recommended: `CONTENT_MAX_FONT_SCALE = 2` and
   `OVER_VIDEO_MAX_FONT_SCALE = 1.5`, *proposed* names). `Heading`, `Body`, `Button`,
   `StateScreen` and the tab bar use them.
7. **Increase Contrast** (§ 3.3): `src/hooks/use-increase-contrast.ts` (*proposed*) reads
   the system setting and its change event (React Native's `AccessibilityInfo`:
   `isDarkerSystemColorsEnabled` on iOS, `isHighTextContrastEnabled` on Android — verify
   both in RN 0.86). With it on, `muted` text becomes `body` at 80% and hairlines double;
   scrims follow in D19. `StateScreen` and the tab bar's labels use it.

## Part C — icons (design § 7)

1. **`src/components/ui/icon.tsx`** (*proposed* `Icon`): `SymbolView` from `expo-symbols`
   with `name={{ ios, android }}` (a plain string draws on iOS only), `size`, `tintColor`,
   and the Android weight from `expo-symbols/androidWeights/medium` (the design's medium).
   Decorative by default (`accessible={false}`): the control around it carries the label.
2. **The names live in one typed map,** `ICONS` (*proposed*), holding § 7's rows; screens
   never write a symbol name inline. SF Symbol names are checked by `sf-symbols-typescript`
   (installed with `expo-symbols`). Pin them to iOS 16.4, the app's floor, by declaring
   `SFSymbolsVersion: "4.2"` on the package's `Overrides` interface in
   `src/types/sf-symbols.d.ts` (*proposed*), so a newer symbol fails typecheck. Every § 7
   symbol was in SF Symbols 1.0 or 2.0 on 2026-12-01.
3. **Android:** `SymbolView` loads its font asynchronously and draws an empty box until
   then, so register the medium weight with the app's fonts, through expo-symbols' own
   export (`expo-symbols/androidWeights/medium` gives its `name` and `font`; its font
   package is a dependency of expo-symbols, not of the app), and check whether a blank
   frame still shows (D32a). Material Symbols' fill is a font axis: check whether
   `favorite` draws filled and `favorite_border` outlined, and report what it does (the
   rail's on-state is the filled disc, D19).
4. `@expo/vector-icons` stays for the screens later prompts rebuild; new code uses `Icon`.

## Part D — the shell (architecture § 3.1, § 8.2; design § 9, "Tab bar")

1. **`src/app/(tabs)/_layout.tsx`:** four `Tabs.Screen`s in this order: `index` "Watch",
   `discover` "Discover", `my-list` "My List", `profile` "Profile". `TabBarArea` loses the
   mini player, so `useBottomTabBarHeight()` is the bar alone. `TabPreloader` stays.
2. **`src/components/nav/tab-bar.tsx`:** `TAB_ICON` becomes `ICONS`' four tab rows (Watch
   `play.rectangle`/`.fill` and `smart_display`; Discover `square.grid.2x2`/`.fill` and
   `grid_view`; My List `bookmark`/`.fill` and `bookmark_border`/`bookmark`; Profile
   `person.crop.circle`/`.fill` and `account_circle`). Labels stop at
   `OVER_VIDEO_MAX_FONT_SCALE`. A slot is now about 86dp on a 393dp phone (it was 115), so
   re-tune `SELECTED_FADE` and `IDLE_FADE` until no label or idle icon shows through the
   circle mid-slide. Everything else stays: the spring, the stretch, Reduce Motion, the
   press sink, the glass. `GlassView` keeps `colorScheme="dark"`, which holds the glass
   dark over bright content, so § 3.3's light-appearance pair is never drawn while it
   does: verify on an iOS 26 device when there is one.
3. **The placeholders:** `src/app/(tabs)/index.tsx` (Watch, `// TODO(watch)`, D19),
   `discover.tsx` (`// TODO(discover)`, D24) and `my-list.tsx` (`// TODO(my-list)` for
   Saved, D22; `// TODO(progress)` for History, D21). Each is a `StateScreen` with the
   tab's symbol, its name and "Not built yet.", words that never ship (D31 fails on any
   marker left).
4. **Watch is the first tab** and the one the app opens on (§ 3.1). The shell is otherwise
   as built: the bar floats, and the screens run under it.

## Part E — components (design § 9, § 16)

The rule: restyle what `components/ui/` already has, and add only `Icon` and `StateScreen`.
Every other component in § 9 is built by the prompt that first draws it: the glass control
and the rail (D19), the episode tile and the sheets (D20), the comment row and composer
(D23), the pill and the list row with their first screens.

1. **`Button`:** labels Headline 17/600; every variant 50 tall; `audio` folds into
   `accent`; `inverted` goes if nothing uses it after Part A. Disabled 40%; loading keeps
   the label for screen readers.
2. **`Chip`:** 32 visible in both variants, hit slop to 44.
3. **`ProgressBar`:** 2 pt `ember` on a `body` 20% track by default (the `progress`
   utility); the scrubbing state is D19's.
4. **`StateScreen`** (`src/components/ui/state-screen.tsx`, *proposed*), from today's state
   screens (for example `components/discover/discover-states.tsx`): a 34 pt `Icon` in
   `muted`, a Headline title, one Subheadline line, one optional action, a polite live
   region, text to the content cap.
5. **Every Pressable** keeps the rule: never both `className` and a `style` function
   (`usePressed()`); `pressable-style.test.ts` and `pressable-labels.test.ts` pass.

## Part F — the record of the system

1. **`docs/design-system.md`:** colours without the reader rows, with design § 3.1's
   roles; the ramp as a table of class pairs; `Icon` and `ICONS`; radius (and
   `borderCurve: "continuous"` on every non-capsule corner, § 5.2); the component list. It
   stays a usage guide; `global.css` stays the source.
2. **`src/lib/__tests__/contrast.test.ts`:** drop the reader, M7, M9 and hero pairs. Add
   § 3.2's pairs: `body` on `bg` at 85% and at 70% over a white frame; `body` (text) and
   `teal` (a mark) on `raised` at 70% over white; `ink` on `blush` and on `teal` (the
   filled rail discs, as marks); `ink` on `teal` and on `champagne` (text); `blush` on
   `raised` (a liked heart). Pin these as known failures, so they are never forgotten: a
   `blush` heart on 70% glass over white (2.97, why a toggle fills its disc); glass at 55%
   (3.3 and 2.3, why it is 70%); `muted` on `raised` at 90% over white (4.31: the tab bar's
   labels over video, which D19 meets first and decides).

## Checks

- `npm run typecheck`, `npm run lint` and `npm test` pass. Report the counts before and
  after and every deleted test file.
- Export each bundle to a folder outside the repo, one at a time (two at once ran out of
  memory): `npx expo export --platform ios --no-minify --no-bytecode --output-dir <folder>`,
  then `--platform android`. Neither holds `Fraunces`, `Literata`, `Atkinson`, `MiniPlayer`
  or `expo-audio`; both hold `Inter-Title-Bold` and the four tab symbols.
- **The compiled stylesheet** that Metro serves (as AGENTS.md's 2026-10-01 entry proved
  `inlineRem`): every `type-*` class carries its size, line height and `letterSpacing`;
  `tabular-nums` becomes `fontVariant`.
- `rg -n "TODO\((watch|discover|my-list|progress|search|updates|alerts|unlimited)\)" src`
  lists exactly the markers this page added.

## iOS checklist (the owner's iPhone, in Expo Go)

All of it runs in Expo Go (`npx expo start --go`); none needs a development build. The
agent reads the app over Metro (AGENTS.md, "Learned on 2026-10-06" and "2026-10-07").
1. The app opens, signed in, on the four-tab shell, with Watch selected.
2. The tabs: SF Symbols, outline when idle and filled on the circle; the labels Watch,
   Discover, My List, Profile in Inter Medium; no serif anywhere (read every `Text`'s font
   family over Metro).
3. The circle slides and stretches across all four tabs; traced frame by frame over Metro,
   it lands on each tab and no label shows through it mid-slide. With Reduce Motion it
   jumps. At the largest text size the labels stop at 1.5× and still fit.
4. Each placeholder shows its state screen. Profile: no Reading rows and no Downloads row;
   Manage subscription opens M10 in Inter; Restore and the alerts row work; sign-out's
   confirmation says nothing about downloads.
5. With Increase Contrast on, the state screens' secondary line turns `body` at 80%.
6. No red box, and LogBox holds nothing new: list anything that appears.
7. The originality check (design § 13), "Tab bar" row: Talebrim's floating glass capsule
   with the sliding ember circle, four tabs, none of DramaBox's flat five-tab bar. The owner
   compares against the research screenshots, which stay out of the repositories.

## Android checklist (run in D32a, the Android pass)

1. Material Symbols draw on the four tabs at the first frame; note whether `favorite` draws
   filled (Part C, step 3).
2. The circle across four tabs on the itel's 360dp-wide screen: no label shows through it.
3. Labels at the largest text size fit their 86dp slots.
4. Profile and M10 as on the iPhone.

## Record it

A Decisions entry in AGENTS.md, "D16 as built": the files removed and the test counts
before and after; the tokens and fonts added and removed; `Icon`, `ICONS` and the SF Symbols
pin; the tab bar's four tabs and the re-tuned fade; `StateScreen`; the interim screens kept
and their markers; the contrast pairs and the pinned gaps; what was seen on the iPhone and
what wasn't. Update `docs/design-system.md` (Part F). Commit only if the owner asks. End the
report with § Owner reminders' open items, one line each.

Do not:
- uninstall `expo-audio` or `expo-keep-awake`, touch `patches/`, `app.json` or `eas.json`,
  or start a build: the native changes are D18's.
- build the rail, a glass control, a sheet, a poster card or any later prompt's screen.
- generate, redraw or recolour an icon, a logo or any image.
- add a colour token, a gradient or a shadow (design § 3.1: nothing is added).
- give a Pressable both a `className` and a `style` function.
- delete a module that Part A's step 4 keeps, or keep one that imports retired code.
- change `inlineRem: 16` in `metro.config.js`.
- leave a marker this page didn't list, or fix a later prompt's gap here.

Sources: design § 3–§ 9, § 13, § 16; architecture § 3.1, § 8.1–§ 8.4, § 16; the README
("Who builds what", "Rules every prompt follows"); AGENTS.md § Styling Rules, § NativeWind
Rule, § Style Exception Rules, § Accessibility and Decisions 2026-10-01 ("NativeWind's rem is
14 on native"), 2026-10-03 ("The tab bar's sliding circle"), 2026-10-07 ("Liquid Glass tab
bar", "The circle bar on iOS"); `node_modules/expo-symbols` 57.0.3 (types, Android
implementation) and `sf-symbols-typescript` 2.2.0; Expo's SDK 57 Symbols page,
https://docs.expo.dev/versions/v57.0.0/sdk/symbols/ (read 2026-12-02).
