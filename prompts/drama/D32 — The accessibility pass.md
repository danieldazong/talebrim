Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D32 — App: the accessibility pass

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-DESIGN.md` (§ 3.2, § 3.3, § 4, § 5.1, § 6, § 8, § 9, § 10, § 12),
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 1.1, § 4.2, § 7.4, § 19.3), prompt 27 and its
> record (the reader app's AGENTS.md, which D02 moves to `docs/AGENTS-READER-V1.md`:
> Decisions — 2026-10-07, "Prompt 27 (review)", and 2026-10-08, "Prompt 27 as built"),
> prompt 28d's iPhone layout checks, `docs/accessibility.md`,
> `docs/accessibility-checklist.md`, the code on the `ios` branch that day, and Apple's
> Accessibility Nutrition Labels pages as read on 2026-12-02. Review it against the code
> and AGENTS.md before building ("Review prompt D32 against the code and AGENTS.md, and
> revise it."), then stop.
>
> **Kind: a pass,** plus two documents rewritten (the accessibility statement and the
> screen-reader script) and Apple's Accessibility Nutrition Labels evaluated for D34. It
> changes no layout, navigation or query: a structural fix is listed and asked about first.
> **The iPhone is the device of record, and VoiceOver comes first** (the owner,
> 2026-12-02). TalkBack and Android's layout checks run in D32a, the Android pass.
>
> **Why here.** After D31 every state is final, so this pass sees what ships. It comes
> before D33, whose review screenshots are taken from these screens, and before D34, which
> declares on the App Store only what this pass proves (design § 12, item 43).
>
> **The calls the owner may flip:**
> - **Boundaries keep prompt 27's ruling.** Outlines of `muted` at 40% or 25% (chips,
>   outlined buttons, a locked episode tile) and `raised` hairlines don't identify a control
>   or its state, because its text, icon or fill does, so they may stay under 3:1.
>   *(Flip: `muted` outlines, a visible change to the boards.)*
> - **The statement and the script are rewritten in place;** the reader app's versions stay
>   at the `reader-v1-final` tag. *(Flip: keep them beside, as
>   `docs/accessibility-reader-v1.md` and `docs/accessibility-checklist-reader-v1.md`,
>   both *proposed*.)*
> - **Larger Text is recommended as not declared** on the App Store in v1. Apple's label
>   means the text of every common task reaches 200%, and the controls over the video and
>   the tab labels stop at 1.5× by the owner's choice (D01, question 7; design § 4.3).
>   *(Flip: declare it, with the caps stated in the app's accessibility page.)*
> - **iOS 26, the smallest iPhone (375 × 667) and the largest (430 × 932) are seen through
>   EAS Simulator,** a paid service with limited access, only with the owner's yes and a
>   stated cost. *(Flip: a borrowed iPhone for an hour, or recorded as not seen.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D31 is done:** its matrix has no "missing", no `TODO(...)` marker is left but the one
   D31 let through for D34 (the store link), and "D31 as built" is in AGENTS.md.
2. **The owner has answered D01's question 7** (the text-size caps: 2026-12-02, yes:
   content text to 200%, controls over video to 1.5×), and AGENTS.md § Accessibility
   carries the answer (D02).
3. **The iPhone runs the development build** (D18), and its iOS version is recorded. Expo Go
   stands in only if there is none, and the report says what it couldn't show.
4. **Test data as D31's:** a live series with captions and without, free and locked
   episodes, comments switched on.
5. **The owner can run the VoiceOver pass** (Owner task 1) once the agent's checks are in.

If any is false, say which and stop.

## Owner tasks for this prompt, one at a time

**1 · The VoiceOver pass** (the iPhone) — *blocks closing this prompt; about 40 minutes.*
The rewritten `docs/accessibility-checklist.md`, its VoiceOver column (Settings →
Accessibility → VoiceOver). Paste what you hear under its Findings. An agent can't operate a
screen reader. The TalkBack column is D32a's.

**2 · The iPhone's settings, one at a time** (Settings → Accessibility) — *about 15
minutes; the agent reads each result over Metro.* Display & Text Size → Larger Text, with
Larger Accessibility Sizes all the way up; then Bold Text; Increase Contrast; Reduce
Transparency; Differentiate Without Color. Motion → Reduce Motion, then Prefer Cross-Fade
Transitions. Put each back afterwards.

**3 · Other iPhones** — *decide before step 6.* EAS Simulator (the cost first) or a
borrowed iPhone SE (375 × 667), a Plus or Pro Max (430 × 932), and any iPhone on iOS 26.

## Steps

0. **Baseline.** Paste the counts of `npm run typecheck`, `npm run lint` and `npm test`.
   Read `docs/accessibility.md` and `docs/accessibility-checklist.md`: both describe the
   reader app, and step 13 and step 11 rewrite them.
1. **Contrast** (design § 3.2, § 3.3; WCAG 1.4.3 and 1.4.11).
   - Measure every pair the app draws from the tokens, with tinted fills blended over what
     is beneath. Over video, measure against a white frame (the worst case) and a black one.
   - Include design § 3.2's rows: text on the 85% scrim and on the 70% backings (the
     captions box, the rail's tags, the story block's weakest point); `body` and `teal` on
     glass (`raised` at 70%); `ink` on the filled Like and My List discs; `blush` on `raised`
     (a liked heart); `destructive` on the comment menu. Add what § 3.2 doesn't list: the
     pills, the episode tiles, the progress line and scrubber thumb over video, the chapter
     card's ring on its 72% dim, the streak chip, the composer's send button, Google's
     button text, and the tab bar's labels on its Android fill (prompt 27 measured 4.31 over
     white art: report it again).
   - `muted` never sits over video (§ 3.2): grep the components drawn over video for
     `text-muted`. Secondary text there is `body` at 85%.
   - **Increase Contrast** (§ 3.3; HIG checklist item 3), through D16's hook
     (`src/hooks/use-increase-contrast.ts`): with it on, every `muted` text turns `body` at
     80%, every hairline doubles and the bottom scrim reaches 92%, on every screen, not only
     the state screens and the tab bar D16 wired. Where one doesn't follow, the shared
     component applies the hook (a fix, not a feature). Measure its pairs too.
   - Liquid Glass's light pairs (§ 3.3): D16 keeps `GlassView` dark over bright content, so
     the pairs should never be needed. Confirm it on iOS 26 only if the fourth call above
     allows; otherwise record it as not seen.
   - `src/lib/__tests__/contrast.test.ts` gains each new pair (design § 16, "Tests") and
     keeps its check that `src/theme/colors.ts` mirrors `src/global.css`. Pairs of retired
     tokens go, if D16 left any.
   - Fix a failure with an existing token, or report it. Disabled controls, logos and
     decoration are exempt: say which rows were left out and why.
2. **Touch targets** (design § 5.1, § 9; WCAG 2.5.8; AGENTS.md's 44 pt). Measure on the
   iPhone over Metro (`nativeFabricUIManager.measureInWindow` on a fiber's node, plus the
   `hitSlop` prop: AGENTS.md § Running the development build on the phones, its iPhone
   notes): the rail (52), the glass header buttons, the episode capsule, the scrubber's
   44 pt touch area, the episode tiles, sheet close buttons (30 drawn, 44 to touch), a
   comment row's Reply, More and heart, the composer's send button, pack rows, plan cards,
   tag chips (32 drawn, 44 to touch), Discover's tab strip, the segmented controls, "I'm
   under 18", "Stay here" and the chapter card's ring. A `hitSlop` counts only inside its clipping
   ancestors (AGENTS.md § Accessibility), and no hit area may reach over a neighbour. Paste
   each one enlarged, with its size before and after.
   - **Dragging** (WCAG 2.5.7): the scrubber seeks on a tap and has adjustable actions; the
     feed's swipe has custom actions, and Discover and Search reach every series by tap; the
     Episodes sheet's ranges are tappable segments; every sheet has a close button. Record
     each.
3. **Names, roles, values and actions** (WCAG 4.1.2).
   - The feed card and the player carry the custom actions of architecture § 7.4 (next and
     previous story, play or pause, like, My List, episodes), because the swipes belong to
     the screen reader. The video surface itself is hidden; its card is read once (title,
     episode, logline).
   - The rail: each disc's name and state, and its number said exactly ("1.7K" shown, the
     whole number heard: design § 10.2). Like and My List say design § 11.3's words
     ("Liked", "Like removed", "Added to My List", "Removed from My List").
   - Episode tiles say "Episode 13, locked" and "Episode 7, playing now" (§ 10.5). A pack
     row says "Buy 550 coins for {price} and unlock episode 13" (§ 10.6). Plan cards are
     radios with the billed amount first. A comment is one element with Like, Reply, Report
     and Block as its actions (§ 10.15).
   - The chapter card's ring says "Play episode 8 now" (§ 11.3). The countdown is said once
     when the card appears, never every second.
   - Tabs use `TAB_ROLE` (`src/constants/accessibility.ts`) with their selected state; every
     screen and sheet title is a heading.
   - `src/__tests__/pressable-labels.test.ts` and `pressable-style.test.ts` pass; list any
     Pressable they let through on purpose.
4. **Never by colour alone** (design § 12, item 8): the locks, "New", selected chips, the
   claimed days, the filled discs (their icons change too), filled and outlined tiles, a
   liked comment's heart, the captions toggle (its label says on or off). Check each.
5. **Text size** (D01's question 7 as AGENTS.md § Accessibility records it; design § 4.3;
   WCAG 1.4.4).
   - `grep -rn maxFontSizeMultiplier src`: every value is one of D16's two caps in
     `src/constants/accessibility.ts` (*proposed* there `CONTENT_MAX_FONT_SCALE`, 2, and
     `OVER_VIDEO_MAX_FONT_SCALE`, 1.5, as the owner answered), never a bare number; content
     takes the first, the controls over the video and the tab labels the second. No
     `allowFontScaling={false}`.
   - With Larger Accessibility Sizes at the largest (Owner task 2), walk every screen: rows
     grow, chips wrap, the comments' count and sort move under the title when they don't fit
     (§ 10.15), sheets scroll inside themselves, nothing important leaves the screen, every
     control stays reachable. Captions at extra large (28) stay two lines, above the story
     block and clear of the rail. Bold Text moves nothing.
   - Paste bounds and measurements, not only screenshots.
6. **Layout on iPhones** (carried from prompt 28d; design § 5.1 and § 10's opening).
   - Phones: the owner's; the smallest, 375 × 667 (no notch, no home indicator); the
     largest, 430 × 932; a Dynamic Island iPhone on iOS 26 (the fourth call above).
   - Video fills under the status area and the tab bar (§ 5.1). The rail, the story block,
     the scrubber and the captions clear the home indicator and the tab bar; the header
     controls clear the notch or the Dynamic Island. The series player covers the tab bar,
     and its dismiss is reachable. The status bar is legible over video and on every screen.
     Portrait only; the launch screen is plain `bg` with no flash (§ 10.1).
   - Keyboard: the sign-in email and code (paste and autofill,
     `textContentType="oneTimeCode"`: WCAG 3.3.8), the comment composer above the keyboard
     inside its sheet (§ 10.15), Help.
   - System parts: native sheets (grabber, detents, swipe to dismiss: HIG item 20), the
     comment menu, the share sheet, the store's purchase sheet, the `Alert` confirmations,
     switches tinted `teal`. On iOS 26: the glass controls and the tab bar, or recorded as
     not seen.
7. **Order, focus and sheets** (WCAG 1.3.2, 2.4.3, 2.4.11). Reading order matches the eye
   on every screen. A sheet is modal: VoiceOver can't reach the paused episode behind it,
   the escape gesture closes it, and a locked tile swaps the Episodes sheet for the unlock
   sheet, never one on top of the other. Focus moves into the series player and into each
   sheet when it opens. The player's controls hide after 3 seconds (§ 10.3): check they
   stay while VoiceOver is on, as the reader's toolbar did (`useScreenReaderEnabled()`),
   and fix it if they don't. Nothing focused sits under the floating tab bar or the rail.
8. **Announcements** (architecture § 19.3; `useAnnounce()` in `src/hooks/use-announce.ts`).
   List every message that appears on its own and how it is said: an unlock ("Episode 13
   unlocked. 20 coins used, 100 left."), the auto-unlock note, a purchase that worked or
   failed, a reward claimed, a comment posted or refused, a report's thanks, a block,
   sign-in errors, the playback error card, going offline. Progress saves stay silent.
   `src/hooks/__tests__/use-announce.test.ts` pins any new hook behaviour.
9. **Motion** (design § 6.2; architecture § 4.2 and § 19.3; WCAG 2.2.2, 2.3.3). With
   Reduce Motion on: the chapter card's arc stays still and the number counts down alone;
   the double-tap heart fades in and out without growing; the tab circle moves without
   stretching; pushed screens and the player fade; autoplay stays. Grep `withSpring`,
   `withTiming`, `withRepeat` and `withSequence`, and check each against the setting.
   Autoplay can be stopped (design § 12, item 9): a tap pauses, and Settings' "Autoplay
   next episode" off gives Replay and Next.
10. **Captions** (design § 8; architecture § 6.7, § 7.7; WCAG 1.2.2). On by default; the
    four sizes; the `bg` 70% box, radius 8; at most two lines, above the story block; the
    app's language, then English. Count the live episodes without captions, read-only from
    the dashboard repo (`episodes_catalog` where `has_captions` is false: series ids and
    episode numbers only) and give the list to the owner (D12's "Generate captions"): the
    Captions label waits until it is empty. Watch the sync by eye on the iPhone (D29 measured
    it).
11. **The screen-reader script.** Read the props over Metro for the whole journey (labels,
    roles, states, actions, order). Then rewrite `docs/accessibility-checklist.md` for the
    micro-drama journey, with a VoiceOver column and a TalkBack column (D32a runs TalkBack),
    each row a gesture and what should be heard: the age check as a guest; Watch (the card,
    its custom actions, the rail); comments read as a guest; Like opening the sign-in sheet;
    signing in with a throwaway's email code; Like and My List as a viewer, and the alerts
    explanation's Continue; an episode's end, the chapter card, the series player (scrubber,
    captions, More); the Episodes sheet, a locked tile, the unlock sheet; Get coins and an
    unlock (Test Store); Unlimited (no purchase); Wallet; Rewards and a claim; Discover;
    Search; My List; Updates; Profile and Settings (caption size, data saver, autoplay off);
    posting, reporting and blocking between two throwaways; Help (not sent). Then short
    Reduce Motion, largest-text and Increase Contrast sections, and Findings per platform.
    Use throwaway accounts only; never sign the owner's account out without asking, and
    never mint a session for an admin. Fold the owner's VoiceOver findings in: fix what is
    small, list what is structural.
12. **Invariants after the fixes:** re-run D31 step 11's greps (one ember per screen, the
    gradients, tokens only, no raw hex, Inter only, `ink` on ember), because an
    accessibility fix can break the design.
13. **The statement, and Apple's labels.**
    - Rewrite `docs/accessibility.md` (the second call above): what holds, what doesn't, the
      boundary rulings, where it was tested and what wasn't (TalkBack and Android: D32a).
      Honest, not a claim: the controls over the video and the tab labels stop at 1.5×, so
      WCAG 1.4.4 isn't met for them.
    - A table for D34, one row per Accessibility Nutrition Label (VoiceOver, Voice Control,
      Larger Text, Dark Interface, Differentiate Without Color Alone, Sufficient Contrast,
      Reduced Motion, Captions, Audio Descriptions): Apple's criterion as its help pages say
      that day, whether every common task on the iPhone meets it (Apple's common tasks:
      the app's main job, the first launch, sign-in, a purchase, settings), the evidence,
      and "declare" or "don't". Only what this pass proves (design § 12, item 43).

## Checks

- `npm run typecheck`, `npm run lint` and `npm test` (the contrast test, both Pressable
  guards and the announce test among them).
- The Android bundle export, every time, so Android keeps building; the iOS export too if a
  platform file changed, one platform at a time (AGENTS.md's rule for platform files).

## iOS checklist (the device of record)

- The VoiceOver pass done, and its findings pasted and folded in.
- Largest text, Bold Text, Increase Contrast, Reduce Transparency, Differentiate Without
  Color and Reduce Motion: every screen readable and usable with each.
- The smallest and largest iPhones and iOS 26, as the fourth call above decides, or recorded
  as not seen.
- Captions at all four sizes, over a bright frame and a dark one.
- Every target measured, and none overlapping.

## Android checklist (run in D32a, the Android pass)

- TalkBack through the checklist's TalkBack column, on the owner's Android phone.
- `adb -d shell settings get system font_scale` first; then
  `adb -d shell settings put system font_scale 2.0`; then the owner's value put back.
- Remove animations; High contrast text (D16's hook, through Android's setting).
- `adb -d shell uiautomator dump` for labels, roles and bounds (dp = px ÷ (density ÷ 160)).
- A 360 × 640 dp phone, gesture and three-button navigation, a display cutout.
- Here, in D32: typecheck, lint, the tests and the Android bundle export pass.

## Record it

A Decisions entry in AGENTS.md, "D32 as built": the contrast table in brief, the targets
enlarged, the text-size evidence, the VoiceOver findings, the labels table, every temporary
change (a setting, a log) confirmed reverted, and what was not tested. Update AGENTS.md
§ Accessibility only for a rule this pass added. The report ends with § Owner reminders'
open items, one line each.

Do not:
- add a feature, route or dependency, or an accessibility-scanning SDK.
- invent a colour to fix a contrast failure.
- move a text-size cap away from the owner's answer, or add `allowFontScaling={false}`.
- claim screen-reader behaviour that no one heard: the agent reads props, the owner listens.
- run TalkBack or Android's layout checks here (D32a), or declare a label in App Store
  Connect (D34, the owner).
- start EAS Simulator, add its build profile or run its build without the owner's yes and a
  stated cost.
- alter a table, policy, view or function, or resolve an item D31 reported.

Sources: design § 3.2, § 3.3, § 4, § 5.1, § 6, § 8, § 9, § 10, § 12, § 16; architecture
§ 1.1, § 4.2, § 6.7, § 7.4, § 7.7, § 19.3; prompt 27 and its record; prompt 28d; WCAG 2.2,
https://www.w3.org/WAI/WCAG22/Understanding/ (contrast-minimum, non-text-contrast,
target-size-minimum, dragging-movements, resize-text, focus-not-obscured-minimum,
accessible-authentication-minimum, pause-stop-hide, captions-prerecorded); Apple's HIG,
https://developer.apple.com/design/human-interface-guidelines/accessibility ; Apple's
Accessibility Nutrition Labels, read 2026-12-02,
https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels ;
React Native's `AccessibilityInfo`, https://reactnative.dev/docs/accessibilityinfo .
