Read AGENTS.md first and follow it strictly. Do only what is on this page.

# 28d — iOS: layout, safe areas, system controls and VoiceOver

> **Written 2026-10-08** by prompt 28 (the audit), from the code on the `ios` branch,
> `docs/accessibility.md` (prompt 27) and what the owner's iPhone showed in Expo Go
> (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"). Review it against the
> code and AGENTS.md again before building ("Review prompt 28d against the code and
> AGENTS.md, and revise it."), then stop.
>
> **Kind: verify and fix, small.** The screens have been seen on one iPhone only:
> iOS 18.7.10, 414 × 896pt, in Expo Go. App Review runs current iPhones (a Dynamic
> Island, iOS 26 and the new system look) and sometimes an iPad, and nobody has run
> VoiceOver on this app (prompt 27 couldn't). This prompt finds what differs and fixes
> only that, on iOS.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **28a is done** (a development build on the iPhone). 28b to 28c are not required.
2. The owner has decided how to see **other phones and iOS 26**, because no device they
   own runs iOS 26 or has a Dynamic Island (see "Which screens", below).
3. The owner can run the VoiceOver script (Owner task 1) once the agent's checks are in.

## Which screens, and how to see them

Expo SDK 57's floor is **iOS 16.4**, so the app runs from the iPhone 8 / X generation
on: the smallest screen is **375 × 667pt** (iPhone 8, SE 2nd and 3rd generation), and
the newest have a Dynamic Island (393 × 852 and 402 × 874pt). `supportsTablet: false`
(28a) means an iPad runs the iPhone layout in compatibility mode.

| What to see | How |
| --- | --- |
| The owner's iPhone (iOS 18.7.10, 414 × 896pt) | the development build, over Metro |
| A Dynamic Island iPhone, iOS 26 and Liquid Glass | a borrowed iPhone on iOS 26, or **EAS Simulator** |
| The smallest iPhone (375 × 667pt) | a borrowed iPhone SE, or EAS Simulator |
| An iPad in compatibility mode | EAS Simulator |

**EAS Simulator** runs an iOS simulator on EAS's servers, driven from the PC with
`agent-device` (the repo's `eas-simulator` skill has the syntax). It is **a paid EAS
service, limited-access and experimental**: check `npx --yes eas-cli@latest simulator:availability
--json` first and stop if it says no. It needs a **simulator build**, which is a new
`eas.json` profile (`"extends": "development"`, `"ios": { "simulator": true }`) and one more EAS
build. **Ask the owner before any of it**, state the cost, and stay inside what they allow.
It is the only way to see iOS 26 without a device.

## Owner tasks for this prompt

**1 · The VoiceOver pass** (the iPhone) — *blocks closing this prompt; about 15 minutes.*
Open `docs/accessibility-checklist.md` ("Screen reader check — one journey, both
phones") and follow it on the iPhone with VoiceOver on (Settings → Accessibility →
VoiceOver). An agent can't operate VoiceOver. Write the findings in the checklist's own
"Findings" section; the agent folds them into `docs/accessibility.md`. Also try, one
at a time: **Larger Accessibility Sizes** at the largest setting (Settings →
Accessibility → Display & Text Size → Larger Text), **Bold Text**, **Reduce Motion**,
**Reduce Transparency** and **Increase Contrast**.

**2 · Decide the cloud simulator** (above), and whether a smaller or newer iPhone can be
borrowed for an hour.

**3 · Say whether a 375 × 667pt phone is in scope.** Recommended: yes, since iOS 16.4
reaches it and App Review may use any current phone; M2's and the welcome screen's
scrolls were built for 360 × 740 Android.

## Steps

1. **Re-audit the code that touches the device's edges.** `src/components/ui/screen.tsx`
   (`SafeAreaView` with `edges`), `components/nav/tab-bar.tsx` (the bar sits at
   `Math.max(insets.bottom, 8)`; the mini player and the bar report their height through
   `BottomTabBarHeightCallbackContext`), `components/player/MiniPlayer.tsx`, M5's floating
   toolbar, M6's gradient, the three `Modal` sheets, `components/ui/sheet.tsx`, and the
   three `KeyboardAvoidingView`s (`(auth)/sign-in.tsx`, `(auth)/verify.tsx`,
   `support.tsx`, all `padding` on iOS). `StatusBar` is `light` globally, M5 sets its own
   from the theme, M6 sets `light`. List what each does on an iPhone with no home
   indicator (`insets.bottom` 0), a notch or a Dynamic Island (`insets.top` ≥ 47).
2. **Run the iOS checklist below** on every phone you can see. Write the result of each
   line: seen, not seen, or failed with what happened and a screenshot saved **outside the
   repo** (the scratchpad).
3. **Fix only what fails, on iOS only.** A fix in a shared component must keep Android
   pixel-for-pixel: prefer `Platform.select`, an `.ios.tsx` file, or an inset that is 0
   on Android already. For a fix in a shared file, capture Android screenshots of the
   screens that file draws **before and after** (`adb -d exec-out screencap -p`) and
   compare them. Candidates the audit expects, each unproven:
   - the sliding tab bar and mini player over a phone with **no** home indicator (the
     bar's 8dp floor) and with one (34pt);
   - the caret and selection colour in text fields, which iOS draws in the system blue
     unless `selectionColor` is set: a small polish the owner may want (set it for iOS only);
   - the swipe-back gesture on `reader` (`animation: "fade"`) and `player`
     (`animation: "slide_from_bottom"`), which may not be the default edge swipe on iOS;
   - the longest chapter in the reader: Man of Ashes 001's chapters 8–10 and 13 hold about
     315,000 characters (AGENTS.md § Before production), laid out as paragraph `Text`s in one
     `ScrollView`; open one on the iPhone, scroll to the end, and watch memory and frame drops;
   - the `Modal` sheets (speed and sleep, chapter row, reader settings), which draw over the
     status bar on iOS.
   If iOS 26 makes a system control misbehave, note that Apple's Info.plist key
   `UIDesignRequiresCompatibility` (`ios.infoPlist`) opts an app out of the new look
   *temporarily*; verify it still exists before relying on it, and ask the owner first.
4. **VoiceOver, from the agent's side.** Read the props the screens give iOS over Metro
   (the method in AGENTS.md § Running the development build, "Learned on 2026-10-06") for
   the journey in the checklist: the tab bar (`TAB_ROLE` is `button` on iOS, so each tab
   reads as a button, with its selected state in the label), the sheets
   (`accessibilityViewIsModal`, `onAccessibilityEscape`), M1's hidden code input, the hero
   carousel's adjustable control, M5's paragraphs, M6's scrubber. The owner's pass decides
   what VoiceOver actually says.
5. **Fold the owner's findings in.** Fix the ones that are iOS-only and small, report the
   rest to the owner as separate prompts, and update `docs/accessibility.md` ("Not done"
   shrinks). Raising the text-size caps is the owner's decision (prompt 27 left it).
6. **Bundles, tests, record.** Export each platform, one at a time, and look for each new
   platform file's code (AGENTS.md § Linting and Validation). `npm run typecheck`,
   `npm run lint`, `npm test`. Record in AGENTS.md what was seen and what wasn't, on which
   phones and OS versions.

## iOS checklist

Run on each phone you have. Screenshots go in the scratchpad.

**Edges and chrome**
- No content under the notch, Dynamic Island or home indicator on any screen; the tab bar
  and the mini player clear the home indicator, and on an iPhone SE sit above the bottom
  edge by their floor; the last row of every list scrolls clear of both.
- The status bar is legible on every screen, including M5 in light, sepia and dark and M6
  (white content on dark, dark on the light page), and returns to light on leaving M5.
- Portrait only; rotating does nothing. The launch screen is the logo on the dark `bg`
  with no flash into the first screen.
- The swipe-back edge gesture pops pushed screens (M4, M9, search, Downloads, Updates,
  Support, subscription) and does nothing on the tab roots; check the reader and the player
  specially. Dragging M6's scrubber from its left end never starts a back swipe.

**Text**
- **Larger Text at the largest accessibility size**: nothing is cut off or off the edge on
  the welcome screen, M1, M2, M3, M4, M5 (reader body to 1.5×), M5a, M6, M7, M9, M10, M11,
  Updates, Downloads, Support. Controls stay reachable by scrolling. Bold Text changes
  nothing's layout.

**Keyboard**
- M1's email field, the code screen and Support: the keyboard doesn't cover the field or
  its button; the return key reads "Go" or "Send" where the code says; the email-code field
  offers the code from Mail (`textContentType="oneTimeCode"`) and accepts a paste; tapping
  outside doesn't lose a draft.

**System controls**
- `Alert.alert` (sign out, delete account, Download all) shows Cancel and the destructive
  button in red; `Switch` (Usage analytics, Atkinson) shows its on and off colours;
  scroll indicators are visible on the dark `bg`; the three `Modal` sheets dismiss from the
  scrim and from VoiceOver's escape gesture.
- Rotate **Reduce Motion** on: navigator transitions are cross-fades, the player fades, the
  tab circle jumps, the hero stays put. **Reduce Transparency** and **Increase Contrast** on:
  the tab bar's labels and the circle stay legible.

**iOS 26 (a device or cloud simulator)**
- The tab bar draws `GlassView` (`isLiquidGlassAvailable()`), the bead moves and stretches,
  the labels pass contrast over a bright cover; the system alerts, switches and keyboard
  look right when the app is built with the iOS 26 SDK; nothing crashes.

**Other phones**
- iPhone SE (375 × 667pt): M2, the welcome screen, M5a and the sheets scroll instead of
  cutting off; M6's controls are reachable; the tab bar and mini player don't swallow the
  screen.
- iPad (compatibility mode): the app opens, scales, and is usable; note anything broken.
  This decides how much App Review's iPad run matters (28h).

**VoiceOver** — the owner's pass, plus the agent's reading of the props (step 4).

## Android checklist (prove Android unchanged)

- `npm run typecheck`, `npm run lint` and `npm test` pass, and the Android bundle exports
  (`npx expo export --platform android --no-minify --no-bytecode --output-dir <a folder
  outside the repo>`; one platform at a time, since two at once ran out of memory).
- Android screenshots **before and after** for every screen whose file changed: identical.
- On the owner's Android development build (made again after any native change): M10, M11
  and delete account still speak Google Play, and a Test Store purchase works; a real
  new-chapter alert pops up; a download lands in `downloads/` and carries on after leaving
  the app; a chapter starts within a few seconds, shows its lock-screen controls, pauses on
  unplug and when YouTube starts, and autoplays into the next chapter with the screen off;
  the tab bar draws with no `expo-blur` error.

**How Android is protected:** fixes are `Platform.select`, `.ios.tsx` files or iOS-only
insets, never edits to a shared value; the screenshots prove it.

**Build rules** (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"): work on the
`ios` branch and commit only when the owner asks; Android stays exactly as at its
baseline, with iOS differences behind `Platform` checks or `.ios.tsx` files; no new
library without the owner's approval; a native change needs a new development build, so
say so; prove it on the owner's iPhone over Metro where you can, with a control run that
fails without the fix, and say plainly what was seen and what wasn't; `npm run
typecheck`, `npm run lint` and `npm test` pass before you finish; record the build in
AGENTS.md and end the report with § Owner reminders' open items, one line each.

Do not:
- start an EAS Simulator session, add its profile or run its build without the owner's
  yes and a stated cost.
- change a colour, a token, a font size, a spacing value or a layout for Android, or
  "fix" a frame's design: record the difference and ask.
- claim VoiceOver behaviour that no one heard. The agent reads props; the owner listens.
- raise the `maxFontSizeMultiplier` caps, or add `allowFontScaling={false}`.
- install a library (a component test library, a gesture or keyboard library) without asking.

Sources read on 2026-10-08, to re-read: `docs/accessibility.md` and
`docs/accessibility-checklist.md`; `.claude/skills/eas-simulator/SKILL.md`;
https://developer.apple.com/design/human-interface-guidelines/ (layout, accessibility).
