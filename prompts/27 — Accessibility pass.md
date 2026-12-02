Read AGENTS.md first and follow it strictly. Do only what is on this page. This
is a PASS over the finished app, not new features. Change no layout, no
navigation and no data query. If a fix needs a structural change, list it and
ask me before making it. Accessibility work has been scattered across earlier
prompts by design; this is where it becomes verifiable.

> **Reviewed 2026-10-07** against the code as built through prompt 26
> (AGENTS.md § Decisions — 2026-10-07, "Prompt 27 (review)"). The first draft
> was written on 2026-09-23 and named colours, files and rules that no longer
> exist. What changed: Atkinson is already wired (step 1 is a check, and the
> family is the original, not "Next"); the contrast step names the app's real
> tokens and carries a measured baseline; the touch-target, label and motion
> steps name the gaps found in the code; M5a's large-text fix is approved here;
> the manual test follows today's journey (version 1 has no ads) and says who
> does what; the invariants quote AGENTS.md as amended; this is no longer "the
> final prompt".

## Where things stand (do not rebuild any of this)

- **Already built, so check it, don't redo it:** the Atkinson switch; M6's
  scrubber (`adjustable`, with increment and decrement actions); the hero
  carousel's dots (`adjustable`); `Chip` and `SegmentedControl` selection state;
  the Downloads rows' labels (they name the story); live regions on the state
  screens; Reduce Motion in the tab bar's circle, the hero carousel, `MarqueeText`,
  M5's toolbar and the three `Modal` sheets; M5's toolbar never hiding with a
  screen reader on (`hooks/use-reader-chrome.ts`); skeletons that are one busy
  "Loading …" element or hidden (prompt 26); `Sheet`'s `accessibilityViewIsModal`.
- **Tokens** are the `@theme` block of `src/global.css`, mirrored in
  `src/theme/colors.ts`. There is no `tailwind.config.js`, and none may be made.
  The names are `bg`, `surface`, `raised`, `ember`, `teal`, `blush`, `champagne`,
  `body`, `muted`, `reader-light`, `reader-sepia`, `ink` and `destructive` (not
  `danger`). The first draft's `plum`, `plum-deep`, `muted-light`, `cream` and
  `#2F8C7F` / `#6E6478` do not exist.
- **Text-size caps are deliberate:** chrome stops at `maxFontSizeMultiplier` 1.3,
  state screens at 1.5, and reader body text at `BODY_MAX_FONT_SCALE` (1.5,
  `components/reader/chapter-body.tsx`). No `allowFontScaling={false}` exists.
- **Version 1 has no ads and no free unlock.** The only way past a lock is
  Talebrim Unlimited (AGENTS.md § M5a, Decisions — 2026-10-06).
- **Frames** (`material/`, 393 × 852dp Android frames): `1.png` M1, `2.png` M2,
  `3.png` M3, `4.png` M8, `5.png` M9, `6.png` M4, `7.png` M5, `8.png` M6, `9.png`
  M7, `10.png` M11, `11.png` M10, `Onborading-screen 01.png` the welcome screen
  (the file's spelling), `design-system.png` the token board. No frame draws M5a,
  the alerts sheet, Updates, Downloads, Support, M1's code screen, the error
  fallback, not-found, the tab bar's circle, M4's My List pill and download
  button, or any loading, empty, error or offline state. A frame is placeholder
  content and a layout guide, never a contrast or text-size source: measure the
  app's tokens, not the images.
- **Screens in scope** (walk all of them): M1 sign-in and its code screen,
  sso-callback, the welcome screen, M2, M3 (hero carousel, tab strip, carousels),
  Updates, M4, M5 (and its `Aa` sheet), M5a, M6 (and its speed and sleep sheets),
  M7, M8, M9 (and its row sheet), M10, M11, Downloads, Support, the alerts sheet,
  the error fallback, not-found, the mini player and the tab bar.

0. **Baseline.** You are on the `ios` branch in a tree other sessions share:
   don't commit, don't revert or reformat anyone else's work, and keep each diff
   small. Run `npm run typecheck`, `npm run lint` and `npm test` first and paste
   the counts (530 tests in 35 suites on 2026-10-07).

1. **Check the Atkinson Hyperlegible switch — it is wired since prompt 14; there
   are no `// TODO(28)` markers left.** The bundled family is the original
   (Regular, Italic, Bold, Bold Italic), not "Next" (AGENTS.md § Typography).
   Verify, and fix only a defect: the switch is in M5's `Aa` sheet
   (`components/reader/reader-settings-sheet.tsx`) and M11's Font row; it
   replaces Literata in READER BODY TEXT ONLY (`components/reader/reader-theme.ts`),
   including the `_italic_` and `**bold**` marks, and never Fraunces headings or
   Inter chrome; it lives in the persisted `reader` slice (`atkinsonEnabled`) and
   survives a restart; turning it on moves no chrome. Report what you checked.

2. **CONTRAST AUDIT** against WCAG 2.2 AA: 4.5:1 for body text, 3:1 for large
   text (24px, or 18.66px bold) and for non-text UI such as icons, progress and
   state indicators
   (https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html,
   https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html). Measure
   and tabulate every foreground-on-background pair the app actually draws, from
   `src/global.css` and the classes in use, not from the token table in the
   abstract. Include: every text token on `bg`, `surface` and `raised`; text on
   tinted fills, blended over what is beneath (`ember/10`, `blush/10`, `blush/15`,
   `blush/20`, `teal/10`, `teal/15`, `teal/20`, `bg/60`, `bg/70`); `ink` on `ember`
   and `blush`; the three reader themes (light, sepia, dark) with their secondary
   text (`ink/65` on light and sepia, `muted` on dark); `body/70`; placeholders
   in M8's field and Support's; the tab bar's `muted` labels on its glass; and
   the progress, scrubber and border strokes. Paste the table with pass/fail per
   pair. Where a pair fails, fix it by swapping to an existing token — do NOT
   invent a new colour — and if no existing token works, report it rather than
   improvising.
   - **Measured baseline, 2026-10-07 (re-measure it, don't trust it):** every
     text pair passes except `destructive` on `raised` (4.35; it is used on `bg`
     and `surface` only, so keep it off sheets and `raised`). Thin margins: `ember`
     on `raised` 4.67, `ember` on `ember/10` over `surface` 4.70, `destructive` on
     `surface` 4.94, `ink/65` on sepia 5.13. `ink` on `ember` is 5.50, `ink` on
     `blush` 9.29. The non-text boundaries are the real gap: the unselected chip
     border (`muted/40`) is 2.12 on `bg` and 2.14 on `surface`, and the `raised`
     hairlines (cards, M4's round buttons, M8's chips and field) are 1.23 on `bg`
     and 1.14 on `surface`.
   - **Rule for boundaries:** WCAG 1.4.11 asks 3:1 only for what is needed to
     identify a control or its state. A card or button whose own text or icon
     identifies it needs no border. An unselected chip's outline is how its state
     reads beside a selected one, so rule on that one. Record each ruling and its
     reason in the table. If a boundary must pass, the existing token is `muted`
     (7.18 on `bg`); tell me before applying it to M2 and M8, because it changes
     how the frame looks.
   - **Glass:** measure the tab bar on its Android/web fill (`raised` at 90%), and
     report the worst case on iOS before 26 over a bright cover (its blur varies
     with what scrolls beneath).
   - **Make it stay true:** add `src/lib/__tests__/contrast.test.ts`. It computes
     the ratio of each text pair in your table from `colors`
     (`src/theme/colors.ts`) and fails under 4.5 (3 for large text and non-text),
     with the helper inside the test file. A test is not a dependency, and a
     future token change can then no longer break AA unseen.
   - Disabled controls, logos and purely decorative shapes are exempt; say which
     rows you left out and why.

3. **TOUCH TARGETS.** WCAG 2.2 sets 24×24 CSS px as the AA minimum
   (https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), but
   AGENTS.md requires 44dp, which is stricter — apply 44dp. NativeWind's `rem`
   is 16 since 2026-10-01 (`inlineRem`), so `h-11` is 44. Audit every interactive
   element, including M6's transport controls either side of the 72dp play
   button, M5's floating toolbar icons, M8's clear button, M9's row affordances
   (the headphone, the Downloaded disc, the sort toggle and "Download all"),
   M4's back, share, download button and My List pill, carousel cards, the M3
   tab strip, the tab bar, M7's grid, the Downloads screen's rows and Remove,
   and the sheets' buttons. Use `hitSlop` where the visual must stay small. Known
   candidates:
   - **M2's genre chips are `h-9` (36dp) with no `hitSlop`.** M8's filter chips are
     32dp with 6dp above and below, which reaches 44.
   - **The mini player's play button sets `hitSlop={layout.minTouchTarget}` — 44dp
     on every side of a 44dp button — which reaches over the open target beside
     it** (`components/player/MiniPlayer.tsx`). Check it with a measurement. A
     hit area must never overlap a neighbouring control: fix it to the vertical
     slop the 56dp bar needs.
   - Measure, don't guess. **Android:** `adb -d shell uiautomator dump` lists
     every element's bounds in px, which divide by (density / 160) into dp.
     **iPhone (Expo Go, over Metro):** `nativeFabricUIManager.measureInWindow` on a
     fiber's node, as in AGENTS.md § Running the development build, "Learned on
     2026-10-07" (it doesn't include `hitSlop`: add it by reading the prop).
   - Also check WCAG 2.5.7 (dragging): nothing may need a drag. M6's scrubber has
     the ±15 buttons and the adjustable increment and decrement; the hero
     carousel has its dots. Say so in the statement.
   Paste the list of elements you enlarged, with before and after sizes.

4. **LABELS** on every interactive element, and they must describe the ACTION
   AND ITS CURRENT STATE, not the widget
   (https://reactnative.dev/docs/accessibility). The play/pause control's label
   changes with state; a locked chapter row says it is locked; a downloaded row
   says so; a selected genre chip announces selection via `accessibilityState`
   (it does); a segment announces which is active (it does); the remove actions
   name the story they remove (the Downloads rows and M4's My List pill do:
   "In My List. Remove {title} from My List"). Every label in a list must be unique
   so rows are distinguishable. Add `accessibilityHint` only where the outcome
   is not obvious from the label — do not pad every element with hints. Known
   gaps:
   - **`StoryCoverCard`'s label is only "Open {title}"** and, as a labelled
     `Pressable`, it hides its teal headphone badge's "Audio available". A
     listener can't tell a narrated story. Say so in the label.
   - **The tab bar's tabs are `role="button"`** with `selected`. Decide whether
     `tab` (with a `tablist`) reads better in TalkBack and VoiceOver, and report
     either way. The selected tab is its icon alone, so its label is all a screen
     reader has.
   - **M1's six code boxes** are a `Pressable` with role `none` over one hidden,
     labelled `TextInput` ("6 digit verification code"). Confirm the boxes are
     hidden from screen readers and the input is reachable, and that the active
     box's teal border isn't the only cue.
   - **Make it stay true:** add a guard like `src/__tests__/pressable-style.test.ts`
     (it walks `src` with the TypeScript parser): every `<Pressable>` carries an
     `accessibilityLabel` and an `accessibilityRole`, except `accessible={false}`
     ones. On 2026-10-07 two did not: `app/(auth)/verify.tsx` (the boxes, role
     `none`, intentional) and `components/reader/chapter-body.tsx` (M5's page tap
     area, `accessible={false}`, intentional — AGENTS.md § Component Creation
     Rule). Fail the build on any other.

5. **NEVER CONVEY MEANING BY COLOUR OR ICON ALONE.** Audit each, and give any
   that has none a text or label equivalent: M9's four row states (Reading Now,
   Unlocked, Downloaded, Locked, and "Unlimited" on a plan-opened row), the teal
   audio badge (step 4's gap), the selected tab (an ember circle), M3's active
   tab (an ember underline), selected chips (a blush fill), download progress
   (its percentage is text), the locked affordance, the bell's teal dot (its label
   counts), Updates' teal "New" pill, M10's selected plan (an ember border) and
   its "Best value" marker, the hero dots, M1's active code box, and the scrubber.

6. **DYNAMIC TYPE at the largest system setting.** Reader body text scales up to
   `BODY_MAX_FONT_SCALE` (1.5); chrome stops at 1.3 and state screens at 1.5, by
   design. Chrome must not break. Walk every screen in scope at the maximum
   setting and fix clipping, truncation of essential text, and overlapping
   elements. The known risk areas are M6's transport row, M10's plan cards, the
   tab bar's labels (12px, capped at 1.3), M9's row metadata (rows are sized from
   the font scale), M4's top bar (back, My List, download and share in one row),
   the Updates and Downloads rows, M11's rows, and the sheets.
   - **M5a is the known failure, and its fix is approved here.** At 1.3× text on a
     360 × 640 phone the sheet may run about 35dp past the room the screen leaves,
     cutting off its top (the cover). AGENTS.md § M5a assigned this to this
     prompt. Let `Sheet` (`components/ui/sheet.tsx`) scroll its body inside its
     own height when it is taller than the room, as the archived version did
     (`docs/v2/free-unlocks-app.patch`: `scrollable`, `maxHeight` of the window
     less the top inset and a 24dp scrim gap). Nothing else about the sheet
     changes, and M5a is the only caller that needs it on; check the alerts sheet
     and the three `Modal` sheets too.
   - **How:** on Android, read the current value first (`adb -d shell settings get
     system font_scale`), set 1.3 and then 2.0 (`settings put system font_scale
     2.0`), screenshot (`adb -d exec-out screencap -p`) and **restore the owner's
     value when you finish**. On the iPhone the owner sets Settings →
     Accessibility → Display & Text Size → Larger Text; you read the result over
     Metro. The web preview has no OS font scale.
   - **Say honestly in the statement:** because chrome stops at 1.3×, it does not
     meet WCAG 1.4.4 (resize text up to 200%) for that text; only reader body text
     goes further (1.5×). Raising the caps is a layout change: list what it would
     need and leave the decision to me.
   Paste before and after evidence (bounds and measurements, not just pictures)
   for anything you fixed.

7. **SCREEN READER ORDER AND FOCUS.** Verify reading order matches visual order
   on every screen; group related elements so a card reads as one coherent item
   rather than four fragments; ensure M5's auto-hiding toolbar stays reachable
   (with a screen reader on it never hides: confirm it on both phones); ensure
   M5a, the alerts sheet and the `Modal` sheets trap focus and are dismissible
   (Android back, the scrim's "Close", "Not now"); ensure a pushed screen moves
   focus to its own content rather than leaving it behind on the previous screen.
   - **`accessibilityViewIsModal` is iOS-only.** M5a and the alerts sheet are
     `transparentModal` routes drawn over a screen that stays mounted, so on
     TalkBack the screen beneath may still be reachable. Test it on the Android
     phone. If it is, report the smallest fix before making it (for example
     `importantForAccessibility` on what lies beneath) if it needs a structural
     change.
   - If focus does not move to a new screen on either platform, the smallest fix
     is to send the screen's heading `AccessibilityInfo.sendAccessibilityEvent(…,
     "focus")` on mount. Add it only where testing shows it is needed.
   - WCAG 2.4.11 (focus not obscured): the floating tab bar and mini player sit over
     the content. Confirm the focused element is scrolled clear of them (each tab
     screen pads its end by the bar's measured height).

8. **Announce important asynchronous changes** rather than leaving them silent.
   Version 1 has no ad or free unlock, so "a successful unlock" is a purchase or
   restore that opens a chapter. Audit and announce, with
   `AccessibilityInfo.announceForAccessibility`
   (https://reactnative.dev/docs/accessibilityinfo) or a polite live region: a
   completed purchase or restore, a completed download ("12 of 41" is silent today;
   the finish and a failure are not), a failed save the reader needs to know about
   (My List already announces "Couldn't update My List"; check Support's send, the
   alerts switch, sign-out and delete), and the handoff notice (already done).
   Do not announce routine background parity saves — those are deliberately
   invisible. Today only two call sites announce (`hooks/use-my-list.ts`,
   `hooks/use-handoff-notice.ts`); list every other message that appears on its
   own and whether a live region covers it.

9. **Respect reduce-motion.** Query `isReduceMotionEnabled`
   (`hooks/use-reduce-motion-enabled.ts`, or Reanimated's `useReducedMotion()`,
   which the tab bar and sheets already use) and disable or shorten the app's
   animations when it is on. Already covered: the hero carousel, `MarqueeText`
   (wraps instead), M5's toolbar, the tab bar's circle (moves at once, no
   stretch), and the three `Modal` sheets. Check and close the rest:
   - the navigator's own transitions in `app/_layout.tsx` (M5 `fade`, M6
     `slide_from_bottom`, M5a and the alerts sheet `fade`). Make them `none` or a
     fade when Reduce Motion is on, if the platform doesn't already;
   - the tab bar's press-in scale spring;
   - the scrubber and any other `with…` animation (`grep` for `withTiming`,
     `withSpring` and `withRepeat`);
   - M4 has no collapsing header and `Cover` omits `expo-image`'s `transition` on
     purpose (a known list glitch), so the first draft's two examples don't exist.
   Keep everything functional without the motion.

10. **MANUAL TESTING IS REQUIRED** — an automated check is not sufficient, and a
    screen reader can't be operated by an agent. So split it:
    - **You do, and paste:** the structural checks no screen reader is needed
      for — Android's `uiautomator dump` (labels, roles, bounds, which elements
      are focusable), the iPhone's accessibility props and bounds read over
      Metro, and the web preview's accessibility tree through the DevTools
      protocol (the web is not the native tree: say so).
    - **I do, and you write the script:** VoiceOver on the iPhone (Expo Go, iOS
      18.7) and TalkBack on the Android phone (itel A662LM, Android 12), across
      one complete journey: sign in with an email code, pick genres, browse
      Discover (hero, tabs, carousels), open a story, read a chapter, change the
      reader's settings, hand off to audio and back, hit a locked chapter (M5a),
      open M10 (a Test Store purchase in the development build or Expo Go),
      add to My List, download a chapter, open Updates, and sign out. Give me a
      one-page checklist with the exact gesture and what should be spoken at each
      step, and I paste the findings per platform.
    - **Accounts:** the iPhone is signed in as the owner's admin account, and
      signing out deletes the phone's downloads (AGENTS.md § Decisions — 2026-09-25,
    "Downloads"). Ask me
      before signing either phone out, and prefer a throwaway reader
      (`+clerk_test@example.com`, code `424242`) or reader B (Deferred setup step
      5). Never mint a session for the admin without my yes.
    - Report what you could not test and why — for example if a store sandbox
      flow is not screen-reader navigable, or Expo Go lacks a native feature.
    - WCAG 3.3.8 (accessible authentication): confirm the code screen accepts paste
      and autofill (`textContentType="oneTimeCode"`), so no memory test is needed.

11. **Verify accessibility did not break the design invariants** in AGENTS.md §
    Design System, as amended — not the first draft's list. Check, with evidence:
    exactly one ember element per screen on the primary action (the tab bar's
    circle, the M3 tab underline and the progress bars are exempt: see their
    decisions); no gradient but M6's, the onboarding collage fade, the M3 hero's
    cover fade and the tab bar's glass sheen; teal only where AGENTS.md uses it as
    the secondary accent (audio affordances and badges, download controls, "See
    all", Updates' "New" pill and the bell's dot, M6's speed and sleep controls,
    icons on M11's rows) and never as body text; `destructive` only on M11's Sign
    out and Delete account and the inline error lines; no white on ember (labels
    are `ink`); no raw hex outside the `@theme` block of `src/global.css` and its
    mirror `src/theme/colors.ts` (`grep` `#[0-9A-Fa-f]{6}` in `src`; on 2026-10-07
    the three other matches are comments); Literata in reader body only, with
    Atkinson as its permitted substitute; no `StyleSheet` where a class works.

12. **Produce a short accessibility statement for the repo**, at
    `docs/accessibility.md`: what conforms, what does not yet, and the known gaps.
    This is the honest record, not a marketing claim — do not write that the app
    is "fully accessible" or "WCAG compliant" if step 2 or step 6 found anything
    unresolved. Include the text caps and WCAG 1.4.4, the boundary rulings from
    step 2, what was tested on which device, and what was not tested.

Do not: add a feature, screen, route or dependency; change a layout, token,
query or navigation structure (M5a's scrolling `Sheet` is the one approved
exception); invent a new colour to fix a contrast failure; add analytics, crash
reporting or an accessibility-scanning SDK; apply Atkinson to headings or chrome;
disable font scaling outright on body text; alter any table, policy or view;
resolve any of the open conflicts from prompt 26 step 11 on your own (the age
gate, the undefined third onboarding step, M8's mini player, and the missing
`cover-placeholder.png` and `notification-icon.png`).

Finish by running `npm run typecheck`, `npm run lint` and `npm test`, then paste
the contrast table from step 2, the enlarged-target list from step 3, the
largest-text-size evidence from step 6, the structural findings from step 10 and
the VoiceOver and TalkBack findings I give you, the invariant check from step 11,
and the accessibility statement from step 12. List every temporary change you
made (a font scale, a TalkBack setting, a log) and confirm each was reverted.

This is the last of the Android passes, not the end of the sequence. After it
come prompt 22's Part C (the store setup and sandbox tests, once the Google Play
account exists), everything committed to `main` and tagged `android-v1.0`, and
then prompt 28 (the iOS audit). In your summary, also list every marker still in
the codebase, so nothing planted during the build is left behind. The pattern
must match the JSX comment form too:
`grep -rnE "(//|/\*|\{/\*)\s*(TODO|MISSING ASSET|UNBACKED|NO BACKING METRIC|UNDEFINED)" src`.
On 2026-10-07 it found eleven: one `UNDEFINED STEP 3` (`(auth)/genres.tsx`); five
`NO BACKING METRIC` (`(tabs)/index.tsx`, `book-header.tsx`, `hero-card.tsx`,
`lib/queries/catalog.ts`, `lib/query-keys.ts`); one `TODO` for a public book URL
(`app/book/[id].tsx`); one `UNBACKED` bookmark (`reader-toolbar.tsx`); and three
`MISSING ASSET`, for `cover-placeholder` (`hero-card.tsx`, `cover.tsx`) and
`notification-icon` (`lib/push.ts`). Each is a known gap in AGENTS.md; report
them, don't resolve them.
