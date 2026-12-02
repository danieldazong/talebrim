Read AGENTS.md first and follow it strictly. Do only what is on this page.

# 28b — iOS: audio (background, lock screen, interruptions)

> **Written 2026-10-08** by prompt 28 (the audit), from `lib/audio/player.ts` and the
> installed `expo-audio` 57.0.5 iOS sources (`AudioModule.swift`, `AudioPlayer.swift`,
> `MediaController.swift`), read that day (AGENTS.md § Decisions — 2026-10-08,
> "Prompt 28 as built"). Review it against the code and AGENTS.md again before
> building ("Review prompt 28b against the code and AGENTS.md, and revise it."),
> then stop.
>
> **Kind: finish and verify on a build.** Nothing here rebuilds the player: it plays
> on the iPhone in Expo Go already. What no one has seen is the part Expo Go can't
> run: background playback, the lock screen and Control Center, autoplay with the
> phone locked, interruptions. **Code changes only where a check fails**, on iOS
> only.
>
> **Why second.** Audio is the product's core, the owner already saw it stop on the
> iPhone (Decisions — 2026-10-07, "Background audio on the iPhone needs a development
> build"), and it is the likeliest place for native work, so surprises come early.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **28a is done**: a development build runs on the owner's iPhone and plays a chapter
   in the foreground.
2. The owner has the iPhone to hand with **wired or Bluetooth headphones**, **a second
   phone to call it** (a call is a check), and Siri switched on (another). A Bluetooth
   speaker or car is welcome, not required.
3. Metro runs (`npx expo start`) and the iPhone is on it. Its `console.log` lines,
   `[audio] chapter started …` among them, print in the Metro terminal, even with the
   phone locked while audio plays.

## What the sources say (expo-audio 57.0.5, iOS; re-verify if the package changed)

Read on 2026-10-08. File and line numbers are `node_modules/expo-audio/ios/`.

1. **The audio session is released on every in-app pause and at every chapter's end.**
   `AudioModule.swift` `Function("pause")` (244–249) pauses and calls
   `deactivateSession()` unless the player was made with `keepAudioSessionActive`; the
   player's end-of-item observer (`AudioPlayer.swift` 442–472) sets `didJustFinish` and
   calls `onPlaybackComplete`, which does the same (`AudioModule.swift` 135–139).
   `deactivateSession()` (828–842) waits 100 ms, and with nothing playing calls
   `setActive(false, .notifyOthersOnDeactivation)`. `Function("play")` (212–216)
   activates the session again. **`player.ts` `load()` calls `target.pause()` first
   for every chapter it loads, autoplay included.** With the app in the background an
   iOS app with no active audio session can be suspended; the JavaScript that moves on
   (`advance()` → `await flush()` → `resolveNextChapter()` → `load()` → `play()`) needs
   the network and several seconds. *Whether iOS suspends the app inside that gap is
   unproven: it is the check below.*
2. **The lock screen's six command handlers are added again on every
   `setActiveForLockScreen()` call and never removed.** `MediaController.swift`
   `enableRemoteCommands` (234–312) calls `addTarget` on six commands each time, and
   `disableRemoteCommands` (314–329) calls `removeTarget(self)`, which doesn't remove
   block handlers. **`player.ts` `showOnLockScreen()` calls
   `setActiveForLockScreen(true, …)` after every chapter load.** If iOS runs every
   registered handler for one press (the usual behaviour: this is a known trap), then
   after N chapters in one session a lock-screen skip moves 10 s × N, and a
   play/pause toggle can cancel itself. *Unproven on a device: a check below.*
3. **Facts that need no fix.** The lock screen's skip interval is fixed at **10
   seconds on iOS too** (`preferredIntervals = [10.0]`, 278 and 292), so it matches
   Android's; the scrub bar works (`changePlaybackPositionCommand` seeks the player,
   and the listener's "paused place moved by a second or more" rule records it).
   Headphones unplugged and Bluetooth disconnecting pause the narration because
   `expo-audio` does it (route change `.oldDeviceUnavailable`, `AudioModule.swift`
   626–639), and nothing resumes it on return. A phone call, Siri or another app's audio
   **pauses** it (`interruptionMode: "doNotMix"`, 589–613) and it **resumes only when
   iOS says to** (`.shouldResume`, 615–624): the system decides, not the rule Android
   follows (another app's audio pauses it for good). With `playsInSilentMode: true` the
   category is `.playback` (781–799), so the silent switch doesn't mute it.
4. **iOS source or prebuilt.** `node_modules/expo-modules-autolinking` accepts
   `expo.autolinking.apple.buildFromSource` (falling back to `…ios`), the iOS twin of the
   Android entry in `package.json`. Whether `expo-audio` is compiled from source on iOS
   is in 28a's build log. Only then can a patch change iOS behaviour.

## Steps

1. **Re-audit.** Re-read `lib/audio/player.ts`, `lib/audio/rules.ts`,
   `lib/audio/__tests__/player.test.ts` and the three Swift files above against this
   page. If `expo-audio` was upgraded since 57.0.5, re-check each numbered fact and the
   Android patch (`patches/expo-audio+57.0.5.patch`, which must still apply).
2. **Run the device checks**, in this order, on the development build. For each: do it,
   say what happened, and record the `[audio]` lines. Stop at the first failure and fix
   it (step 3) before going on.
   - **A.** Foreground: a chapter starts within a few seconds (`loadedAfterMs` and
     `readyAfterMs` in the log); seek, skip ±15 s, speed 0.75–2.0, the sleep timer.
   - **B.** Home screen, then wait: it keeps playing for **10 minutes**, not three.
   - **C.** Lock the phone: it keeps playing. The lock screen and Control Center show the
     **Now Playing** card: title "Chapter N: Title", the author, the book, the cover; the
     bar moves; pause/play and ±10 s work; scrubbing the bar moves the audio.
   - **D. Autoplay with the phone locked, the whole time.** Seek to the last 30
     seconds of a chapter, lock the phone, wait. The next chapter must start by itself,
     and the one after. Twice in a row, and on a downloaded chapter too. This is the
     check Expo Go can't show (Decisions — 2026-10-02, "Autoplay with the screen off
     stalled; fixed" is Android's version of it).
   - **E. The stacking check.** After three or more chapters have loaded in one session,
     press skip-forward on the lock screen once: the place must move **10 seconds, not
     20 or 30**. Press play/pause (and an AirPods double-press): it must toggle, not
     cancel itself. Then sign out, sign in, play, and press skip again.
   - **F. Interruptions.** An incoming call (answered, then ended); a call declined; an
     alarm or timer ringing; "Hey Siri"; the Music or YouTube app playing, then
     stopped. After each: did the narration pause, did it resume, and where? Record the
     behaviour; the owner decides whether any of it should differ.
   - **G. Routes.** Unplug wired headphones, or switch Bluetooth off: it pauses, and
     stays paused. Plug in again: it stays paused.
   - **H. The silent switch** on: it plays. **Ringer volume** doesn't change it.
   - **I. The sleep timer** with the phone locked: it pauses on time.
   - **J. A re-mint:** set `DEV_FORCE_EXPIRY` (`lib/queries/audio.ts`, a 60-second
     signing) for the check only, play past 60 seconds with the phone locked, and
     confirm the chapter carries on (revert the flag; it is a temporary edit).
   - **K. Offline:** a downloaded chapter plays in airplane mode, with the lock-screen
     card (the cover may be missing offline: that's fine).
   - **L. Seek accuracy:** after a seek the place is within 1.5 seconds of the
     request (`seekVerified()` logs "seek did not take" otherwise). Include an `.mp3`
     chapter if the catalogue has one.
3. **Parity through all of it.** (a) Pause from the lock screen; the saved place reaches
   `reading_positions` (`audio_ms`, `last_mode = audio`) and M5 opens at the equivalent
   place. (b) Read to a place in M5, tap Listen: M6 starts near it and says so. (c) Force-quit
   the app while paused: Discover's Continue card still shows the place. (d) A lock-screen
   skip while paused records (the "moved by a second" rule).
4. **Fixes, iOS only, smallest first.** Each behind `Platform.OS === "ios"`, as
   `SEEK_WHILE_LOADING` is, with its control run (the check fails without the fix):
   - **If D fails (autoplay stalls):** pass `keepAudioSessionActive: true` to
     `createAudioPlayer()` on iOS only. Its price, to tell the owner: after an in-app
     pause the session stays ours, so another app that was interrupted (Music) isn't
     told to resume. If it still stalls, shorten the gap on iOS: don't `await flush()`
     before `resolveNextChapter()` in `advance()`, and cache the next chapter's verdict
     at the 90% prefetch so `advance()` needs no network. If it still stalls, use
     `expo-audio`'s `preload()` at 90% so `replace()` swaps the next chapter in at once.
     If it **still** stalls, stop: the remaining routes are a two-item `createAudioPlaylist`
     (a rewrite of this module) or a native background task, and both are the owner's call.
   - **If E fails (stacking):** call `setActiveForLockScreen(true, …)` **once per
     player** on iOS and `updateLockScreenMetadata(…)` for every later chapter
     (Android keeps its call on every load: it keeps the media service alive). If the
     skip still multiplies after a sign-out and sign-in, the handlers outlive the player;
     the fix is a hunk in `patches/expo-audio+57.0.5.patch` that removes the targets it
     added, plus `expo.autolinking.apple.buildFromSource: ["expo-audio"]` if 28a showed
     iOS builds it prebuilt, and a new development build. **That extends an approved
     patch to iOS: ask the owner first.** Weigh it: the doubling then only follows a
     sign-out and sign-in in one app run.
   - **If F or G differ from what the owner wants,** report; change nothing without the
     owner's word.
   - **If a check shows something else,** write it down, fix only what the failing check
     needs, and keep it behind a platform check.
5. **Tests.** Extend `lib/audio/__tests__/player.test.ts` for each new iOS branch, with
   only `Platform.OS` swapped, as `lib/__tests__/push.test.ts` does; add the Android case
   beside it (the call is unchanged).
6. **Bundles and static checks.** After adding or changing a platform check, export both
   platforms one at a time and look for the new code in the iOS bundle and its absence in
   Android's where it should be absent (AGENTS.md § Linting and Validation). `npm run
   typecheck`, `npm run lint`, `npm test`.
7. **Record it** in AGENTS.md: each check's result as seen (and what wasn't), what was
   changed and why, the control runs, whether a new development build is needed (any
   patch is), and the owner's decisions on F and G.

## iOS checklist (the owner repeats A–L on their own, once, at the end)

The twelve checks above, A to L, plus parity (a)–(d). Mark each seen, not seen, or
failed with what happened.

## Android checklist (prove Android unchanged)

- `npm run typecheck`, `npm run lint` and `npm test` pass, and the Android bundle
  exports (`npx expo export --platform android --no-minify --no-bytecode
  --output-dir <a folder outside the repo>`; one platform at a time, since two at once
  ran out of memory).
- On the owner's Android development build (made again after any native change): M10,
  M11 and delete account still speak Google Play, and a Test Store purchase works; a
  real new-chapter alert pops up; a download lands in `downloads/` and carries on after
  leaving the app; a chapter starts within a few seconds, shows its lock-screen
  controls, pauses on unplug and when YouTube starts, and autoplays into the next
  chapter with the screen off; the tab bar draws with no `expo-blur` error.
- This prompt's additions: `createAudioPlayer()` is called with exactly its old options
  on Android; `showOnLockScreen()` still runs after every load there; `advance()` still
  awaits the flush before resolving on Android; `SEEK_WHILE_LOADING` is untouched; and
  the Android patch still applies (`npm install` prints `expo-audio@57.0.5 ✔`).

**How Android is protected:** every change sits behind `Platform.OS === "ios"`, with a
test for each branch on both platforms. No shared function's behaviour changes. The
patch file is extended only with the owner's yes, and only with hunks in `ios/`.

**Build rules** (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"): work on the
`ios` branch and commit only when the owner asks; Android stays exactly as at its
baseline, with iOS differences behind `Platform` checks or `.ios.tsx` files; no new
library without the owner's approval; a native change needs a new development build, so
say so; prove it on the owner's iPhone over Metro where you can, with a control run that
fails without the fix, and say plainly what was seen and what wasn't; `npm run
typecheck`, `npm run lint` and `npm test` pass before you finish; record the build in
AGENTS.md and end the report with § Owner reminders' open items, one line each.

Do not:
- change Android's audio behaviour, its `SEEK_WHILE_LOADING`, its patch hunks or its
  `buildFromSource` entry.
- replace `expo-audio` or bring back `react-native-track-player` (Decisions —
  2026-09-24, "Audio").
- upgrade `expo-audio`, or extend its patch, without the owner's approval.
- keep the audio session active on Android, or leave `DEV_FORCE_EXPIRY` or a temporary
  log in the tree.
- claim a check passed that wasn't run on the iPhone. A lock-screen control can't be
  pressed from the PC: the owner presses it, and says what happened.
- write code for a check that passes.

Sources read on 2026-10-08, to re-read: `node_modules/expo-audio/ios/AudioModule.swift`,
`AudioPlayer.swift` and `MediaController.swift` (57.0.5);
https://developer.apple.com/documentation/avfaudio/avaudiosession ;
https://docs.expo.dev/versions/latest/sdk/audio/ .
