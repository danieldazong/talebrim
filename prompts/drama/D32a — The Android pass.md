Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D32a — App: the Android pass

> **Written 2026-12-02** by step 3 of the micro-drama pivot, after the owner set the
> testing order: "we will be testing on iPhone, then later, after we are done with the
> iPhone, we will test the Android, since we are building on React Native." Written from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 7, § 17 stage 4, § 19), the series README and
> the reader app's Android history in AGENTS.md. Review it against the code and
> AGENTS.md before building ("Review prompt D32a against the code and AGENTS.md, and
> revise it."), then stop.
>
> **Kind: a pass, and the Android development build.** It adds no feature. It brings
> Android to the bar the iPhone reached prompt by prompt.
>
> **Why here.** Every app prompt from D16 to D32 was proven on the iPhone and kept
> Android compiling, and each wrote an "Android checklist (run in D32a)". This page runs
> them all at once, on one Android build, before D33 needs Android for Google Play's
> sandbox tests. One build and one pass cost less than seventeen small ones.
>
> **The calls the owner may flip:**
> - **The owner's itel A662LM (Android 12) is the phone of record**, because it is a
>   low-end device and the audience's phones often are. A borrowed Android 14 or newer
>   phone is recommended as well, for what Android 12 can't show (the notification
>   permission prompt, predictive back, edge-to-edge by default). *(Flip: the itel
>   only.)*
> - **Android-only fixes stay Android-only:** a `Platform.OS === "android"` branch or an
>   `.android.tsx` file. A fix in shared code is allowed only when it is right for both
>   phones, and then the iPhone checklist items it touches are run again. *(Flip:
>   shared fixes without the iPhone re-check, which risks breaking what passed.)*
> - **What can't be fixed in this pass is listed, not hidden**: each open item gets an
>   owner decision (fix now, fix before D34, or accept) rather than a silent TODO.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D32 is done**, and AGENTS.md records each of D16 to D32 "as built" with its iOS
   checklist passed.
2. **The owner's Android phone is on USB** with USB debugging allowed
   (`adb devices` lists it; AGENTS.md § Running the development build on the phones).
3. **The owner is logged in to EAS on the PC** (`npx eas-cli whoami`). The Android
   keystore has lived on EAS since 2026-09-25, under the package `com.talebrim.app`,
   which doesn't change.
4. **Every native library D18 installed is still the set in `package.json`**, and any
   added later (for example `react-native-keyboard-controller`, if D23 needed it) was
   approved by the owner.

If any is false, say which and stop.

## Owner tasks for this prompt

1. **Keep the Android phone on USB** for the session, unlocked, with the screen timeout
   long. Allow "USB debugging" and tick "Always allow from this computer" if it asks.
2. **Optional, recommended:** borrow an Android 14+ phone for an hour of step 5.
3. **The build** (step 3) runs in the owner's terminal or the agent's, as the owner
   prefers; it asks for nothing secret, because the keystore lives on EAS.

## Steps

1. **Collect the checklist.** Read every prompt file from D16 to D32 and its "as built"
   entry in AGENTS.md. Gather each "Android checklist (run in D32a)" into one list,
   `docs/android-pass.md` (*proposed*), each item with the prompt it came from. Add the
   areas in step 5. This list is the pass's record.
2. **Check the Android configuration before building.** `npx expo config --type
   introspect`, Android part, and compare with D18's record:
   - the package `com.talebrim.app`; `allowBackup` false; the blocked storage
     permissions still blocked; no `RECORD_AUDIO`;
   - `POST_NOTIFICATIONS` (from `expo-notifications`), and whatever `expo-video`'s
     plugin adds for background playback and picture-in-picture as D18 configured it;
   - `googleServicesFile` present (Firebase is Android's push path);
   - no trace of `expo-audio`, its patch, its `buildFromSource` entry, `patch-package`
     or `expo-keep-awake` (D18 removed them).
   Then `npx expo-doctor`, `npm run typecheck`, `npm run lint`, `npm test`, and the
   Android bundle export.
3. **The Android development build.** On this PC:
   `EAS_NO_VCS=1 npx eas-cli build --profile development --platform android` (Git Bash;
   in PowerShell `$env:EAS_NO_VCS=1; npx eas-cli build ...`). The `development` profile
   pins Node 24.15.0; if any package was installed since the last lock rewrite, rewrite
   it with `npx npm@11.12.1 install --package-lock-only` first (AGENTS.md, standing
   lessons). In the build log, confirm the native modules compiled and note the build
   id. It uses EAS plan resources; say so before starting.
4. **Install over USB** with `adb -d install -r <apk>`. The phone still holds the
   read-and-listen development build's data under the same package, so **test both
   paths**: first the upgrade (installed over the old app: the persisted stores must
   migrate or reset cleanly, never crash on a reader-era value), then a clean install
   (`adb -d uninstall com.talebrim.app` first, with the owner's yes, since it deletes
   that phone's local data). Start Metro, link it (`adb -d reverse tcp:8081 tcp:8081`)
   and open the app as AGENTS.md describes.
5. **Run the list**, the agent doing everything it can itself: screenshots
   (`adb -d exec-out screencap -p`), the log (`adb -d logcat`, after raising the buffer
   with `-G 16M`), the running app over Metro's inspector, the database through the
   CLI. The owner does only what needs hands, one instruction at a time (the
   `automated-walkthrough` skill's method, if it is installed). Besides each prompt's
   items, check these areas Android does differently:
   - **Back:** Android back and the back gesture close every sheet (unlock, comments,
     episodes, sign-in, alerts) and the series player, one level at a time, and never
     leave the app from the middle of a flow. Predictive back on Android 14+.
   - **Edge to edge:** video under the status and navigation bars; the floating tab bar
     and the story block clear the gesture area; nothing hides behind a display cutout.
   - **Playback on a low-end phone:** time to first frame and stalls against
     architecture § 19.1 and § 5.3, measured by D30's `playback_quality` events; the
     three-player pool's memory (`adb -d shell dumpsys meminfo com.talebrim.app`); the
     data saver's effect.
   - **Audio focus and noise:** another app's audio (YouTube) pauses the episode; a
     phone call pauses it and it resumes after; unplugging headphones pauses it. The
     old `expo-audio` patch did the last for narration; whether `expo-video` does it on
     its own is unknown. If it doesn't, report it with a fix for the owner's yes.
   - **Leaving the app:** what § 7.6 says happens (pause, picture-in-picture if D18
     turned it on), including with the screen off.
   - **Notifications:** Android 13+'s permission prompt comes only from the alerts
     explanation's Continue; the channel's name and importance (heads-up); an alert
     from the live job arrives through Firebase with the app's own token, with the phone
     idle; a tap opens the series player, from a cold start too.
   - **Purchases:** RevenueCat's Test Store with the test key; Google Play's words on
     Unlimited and in the delete-account warning; coin packs where the Test Store
     supports them (architecture § 0.7, risk 4).
   - **Sign-in:** the email code and Google (returning through
     `talebrimapp://sso-callback`); what D25 decided Android shows for Apple.
   - **Accessibility:** TalkBack through D32's script, its Android part; the largest
     font size and display size; "Remove animations"; the 44 pt targets measured from
     `uiautomator dump`.
   - **Type:** Inter in every weight, no fallback to Roboto (Android names fonts by
     file).
   - **The keyboard:** the comment composer stays above it.
   - **Sheets:** Android draws no system grabber (`sheetGrabberVisible` is iOS-only), so
     the app's own grabber must show on Android's sheets, and dragging down still closes
     them.
   - **The launch screen:** design § 10.1 asks for plain `bg` with no logo, but Android
     12+'s splash screen always shows an icon. Use the closest Android allows (the app
     icon, small, on `bg`), and record the difference.
   - **Offline:** airplane mode on each tab, and coming back.
6. **Fix what fails**, under the calls above. Each fix gets a test where the logic is
   pure, and the iPhone items it touches are run again on the iPhone. Export both
   bundles after any platform file changes.
7. **Run the gates once more:** typecheck, lint, tests, both bundle exports.

## Record it

- `docs/android-pass.md`: every item with pass, fixed (how) or open (the owner's
  decision).
- `docs/accessibility.md`: the TalkBack results beside D32's VoiceOver results.
- AGENTS.md: "D32a as built", with the build id, the phones, the numbers measured and
  the fixes; the "Running the development build" section updated with anything learned
  about this build.
- The report ends with § Owner reminders' open items, one line each.

Do not:
- change how the app behaves on the iPhone without running the touched iPhone items
  again.
- start Google Play, Play Console or RevenueCat store setup: that is D33's.
- add a library, a permission or a native setting without the owner's yes; each means
  another build.
- uninstall the app or clear its data without the owner's yes.
- leave a failure undocumented, or mark an item passed that wasn't seen.

Sources: architecture § 5.3, § 7, § 17 (stage 4), § 19; design § 12; the series
README; AGENTS.md § Running the development build on the phones and the standing
lessons on EAS builds; the reader app's Android decisions on audio focus and noise
(2026-09-25, 2026-09-30) in `docs/AGENTS-READER-V1.md`.
