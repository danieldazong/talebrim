# Accessibility statement

Talebrim, version 1 (Android and iOS). Written 2026-10-08 by prompt 27, the
accessibility pass. It records what was checked, what holds, and what doesn't.

**This is not a claim of conformance.** The aim is WCAG 2.2 level AA, read for a
native app, and several things below don't meet it yet. No screen reader was
operated by the agent that wrote this: the VoiceOver and TalkBack pass is the
owner's, from [`accessibility-checklist.md`](accessibility-checklist.md), and its
findings are not in here until they are pasted in.

## What holds

| Area | Where it stands |
| --- | --- |
| **Text contrast** (1.4.3) | Every text pair the app draws is 4.5:1 or better on its own surface, measured from the tokens with tinted fills blended over what is beneath them. Two exceptions: `destructive` on `raised` (4.35), which is never drawn there, and the tab bar's labels over bright art (gap 3). |
| **Icons, progress, state marks** (1.4.11) | 3:1 or better, except the reader's progress bar on sepia (gap 3). |
| **Touch targets** (2.5.8, and AGENTS.md's 44dp) | Every control is 44dp, by size or `hitSlop`, and no slop reaches over a neighbouring control. `hitSlop` only counts inside a control's clipping ancestors (a scroll view drops touches outside itself, on both phones, read in React Native's `TouchTargetHelper` and `betterHitTest`), and every slop the app needs to reach 44dp now sits inside one that doesn't clip (M3's tab strip has a slop that doesn't, and needs none: its tabs are 44dp tall). M8's filter chips were 32dp for want of that, and are 44. Measured in the web preview where a screen renders there, and read from the code for M9's download bar, M4's download button, the mini player and the Downloads rows. Exempt: the Terms and Privacy words inside M1's legal sentence (an inline link). |
| **Names, roles, states** (4.1.2) | All 80 `Pressable`s carry a label and a role, or are `accessible={false}` (M5's page tap area, M1's code-box tap area). A test fails the build on a new one that doesn't. Labels say the action and its state: play or pause, locked, downloaded, selected, "In My List. Remove {title}…". |
| **Headings** (1.3.1, 2.4.6) | Every screen's title and every section title is a heading, including the welcome screen's two-colour headline (one heading) and the shared `Heading`. |
| **Messages that appear on their own** (4.1.3) | Said on both phones: a failed purchase, a purchase or restore that worked, a sign-in or code error, a message that wasn't sent or was, a failed deletion, alerts turned on or off, a download run finishing, a download failing, the handoff notice, a failed My List change. The state screens keep an Android live region, and parity saves stay silent by design (gap 5). |
| **Motion** (2.3.3, 2.2.2) | Reduce Motion: the tab bar's circle lands at once and a pressed tab doesn't sink; screens cross-fade and the player stops sliding up; the sheets appear without sliding; the hero stays on its page and settles a swipe at once; the marquee titles wrap; the reader's toolbar doesn't slide. The hero also stops for a screen reader, a finger and the first swipe. |
| **Reader text** | The reader scales its body to 1.5× and lets the reader pick size, theme, line spacing and Atkinson Hyperlegible (the original family), which changes the body only: on the web preview the body drew in Literata with it off and Atkinson with it on, headings stayed Fraunces, chrome stayed Inter, and no button moved. The setting is in the persisted `reader` slice. |
| **Dragging** (2.5.7) | M6's scrubber seeks on a tap, has ±15-second buttons and, for a screen reader, increment and decrement actions. The hero's dots are an adjustable control for a screen reader. The hero itself is the one place that still needs a swipe: see below. |
| **Accessible authentication** (3.3.8) | The code screen takes paste and autofill (`textContentType="oneTimeCode"`) and strips anything that isn't a digit, so nothing is typed from memory. |
| **Sheets** | M5a and the alerts sheet are modal on iOS (`accessibilityViewIsModal`) and are set to close on VoiceOver's two-finger escape; on Android `react-native-screens` hides every screen beneath a translucent one from TalkBack (read in `ScreenStack.updateA11yForVisibleScreens`). The reader, speed, sleep and chapter-row sheets are `Modal`s with the same escape handler, and close on Android back. The escape gesture is untested on a device. |

## What does not, yet

1. **Resize text to 200%** (1.4.4). Chrome stops at 1.3×, state screens at 1.5× and
   reader body text at 1.5×, by design. That does not meet 1.4.4. Raising the caps
   is a layout change: the tab bar (56dp, 12px labels), M9's rows (`getItemLayout`
   needs one height) and the 44dp pills were built for 1.3×.
2. **Boundaries** (1.4.11). Card, field and chip outlines are 1.1 to 2.1:1 on `bg`
   and `surface`: the unselected chip (`muted/40`) 2.13, `raised` hairlines 1.23 and
   1.14, M8's filter chip fill 1.08, a switch's off track 1.14, the reader's pill 1.53.
   Ruling: none of them is what identifies a control or its state. Each control has
   its own 4.5:1 text or icon, a selected chip is a solid `blush` fill (9.71:1 on
   `bg`), and a switch's thumb (`muted` on `raised`, 5.83) and track colour carry its
   state. **Owner's call:** the existing token that would pass is `muted` (7.18). It
   would change how M2's and M8's frames look, so it was not applied.
3. **Three marks that fail or can't be measured, not changed.**
   - The reader's ember progress bar on **sepia** is 2.64:1 (3.07 on light, 5.75 on
     dark). Ruled redundant: the toolbar and a screen reader say the same position
     in words, and the bar is 3dp. Ember is that bar's one job in AGENTS.md, so no
     existing token replaces it.
   - The tab bar's idle labels on its Android and web fill (`raised` at 90%) are
     4.31:1 over **pure white** art, 5.18 over mid grey and 5.98 on the app's own
     background. Only bright art directly beneath fails it. Raising the fill to 95%
     gives 5.05, but it is a `tabGlass` value the owner asked to be translucent.
   - On iOS before 26 the bar is a system blur under `raised` at 40%. What it
     measures depends on iOS's own material and on the art beneath, which can't be
     read from here. **Unmeasured.** Check it by scrolling a bright cover under the bar.
4. **Android reading order on M4.** The floating top bar (Back, My List, Download,
   Share) sorts after the page for TalkBack: Android orders overlapping siblings by
   left edge, then top, and the page starts further left (read in
   `ViewGroup.ChildListForAccessibility`, API 36.1). iOS orders by position. React
   Native's `experimental_accessibilityOrder` is behind a native feature flag that is
   off in 0.86. A fix is structural (the bar in the page's flow), so it was not made.
5. **VoiceOver and live regions.** `accessibilityLiveRegion` is Android's only, and
   `role="alert"` is silent on both. The state screens (offline, empty, failed, no
   results) keep their live regions and so speak on Android; on iOS they are found
   by swiping. Messages after a tap use `announceForAccessibility` instead (above).
   A My List add, whose label changes in place, is not announced; the checklist asks
   whether VoiceOver says it.
6. **Focus not obscured** (2.4.11). Each tab screen pads its end by the floating
   bar's measured height, and scrolled to the end nothing sits under it (checked at
   1.3× and 2× on 393×852 and 360×640). An item near the bottom edge can be under the
   bar while a screen reader scrolls it into view: the scroll container runs under the
   bar. Not tested on a device.
7. **Focus on a new screen.** Whether focus moves to a pushed screen's content on
   each phone is not tested, and no `sendAccessibilityEvent` was added. The checklist
   asks; the fix is one line per screen if it is needed.
8. **The hero needs a swipe** (2.5.7). Its other stories come by a swipe, by a
   screen reader's adjust action, or by themselves every seven seconds. The dots
   are not tappable (they are 6dp), and with Reduce Motion on the timer is off, so a
   pointer user who can't swipe reaches those stories through Search or the lists
   below. Tappable dots would fix it and are a layout change.

## Text size, measured

The web preview has no system font size, so the text was scaled the way React
Native does it: every text node by `min(size, its own maxFontSizeMultiplier)`,
icons left alone, `adjustsFontSizeToFit` emulated. It is the browser's layout, not
Yoga's. 1.0× was the control; only what is new at 1.3× and 2.0× counts.

Screens, on 393×852 and 360×640: welcome, sign-in, its error, the code screen, M2,
Discover, Library, Profile, Updates, Downloads, Support, Search with results, M4,
M9, M5, its settings sheet, M6, its speed and sleep sheets, M5a, the alerts sheet's
unavailable state, M10 (its message, not its plans: billing doesn't run on the
web). Found and fixed: M3's hero ran "Audio Parity" 9dp past the screen at 1.3×
(its row now wraps); Updates' alerts row left its label 50dp wide at 1.3× (its two
texts now wrap); M5a on a 360×640 phone needs 605dp at 1.3× and 640dp at the
largest setting against 616dp of room (less the status bar, on a device), so its body
now scrolls inside its own height. Everything else:
nothing cut off, nothing off the edge, every control reachable by scrolling.
Not on the web, so measured from the code only: M9's download bar and row sheet, M4's
download button, the Downloads rows, M10's plan cards, the alerts sheet's other states.

By design, long titles stop at two lines (Discover's cards, Updates' rows), and the
account card ends a long email with an ellipsis at every size; the screen reader
hears each whole. One result isn't counted: at 1.3× Search's field ran 5dp past the
edge on the web, where a text input keeps a minimum width, and Yoga lets a
`flex: 1` input shrink.

## Tested where

| | Done |
| --- | --- |
| Web preview (react-native-web, headless Edge) | Sizes and `hitSlop` of every control, the accessibility tree's names, roles and headings, large text, Reduce Motion (emulated `prefers-reduced-motion`), the reader's fonts with Atkinson on and off, M2 on a throwaway account. **Not the native tree.** |
| Source | Android's accessibility traversal and visibility (API 36.1 framework sources), `react-native-screens`' hiding of covered screens, React Native's roles and traits on both platforms. |
| Jest | 603 tests in 38 suites, among them `contrast.test.ts` (59 pairs, and that `colors.ts` mirrors `global.css`), `pressable-labels.test.ts`, `use-announce.test.ts` and `pressable-style.test.ts`. |
| **Not done** | VoiceOver and TalkBack (an agent can't operate them). Android's `uiautomator dump`: no phone was attached. The iPhone's props and bounds over Metro: it was not connected. Real system font sizes, native transitions under Reduce Motion, the iOS 26 glass, and whether any announcement is actually spoken. |

## Found, not changed (outside this pass)

- After "Start reading" on a first run, **two sign-in screens are mounted**, one
  under the other (`markSplashSeen()` swaps the guarded route in, and `router.push`
  adds a second). Back from sign-in lands on an identical one. A navigation change.
- The welcome screen has several ember accents (headline, the free-chapters number,
  the icons), as its frame draws it, against "one ember element per screen".

## How it stays true

`src/lib/__tests__/contrast.test.ts` fails under 4.5:1 (3:1 for marks) on any token
change. `src/__tests__/pressable-labels.test.ts` fails on a `Pressable` with no
label or role. `src/hooks/__tests__/use-announce.test.ts` pins what is said and
when. AGENTS.md § Accessibility holds the rules for a screen built next. Tell us
about a barrier from Profile → Help.
