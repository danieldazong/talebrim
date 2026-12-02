Read AGENTS.md first and follow it strictly. Do only what is on this page.

# 28f — iOS: offline downloads, in the app's own container

> **Written 2026-10-08** by prompt 28 (the audit), from `src/lib/downloads/` and AGENTS.md
> (Decisions — 2026-10-06, "iOS downloads as built"; 2026-10-07, "Downloaded chapters open
> from the phone"; 2026-10-08, "Prompt 28 as built"). Review it against the code and
> AGENTS.md again before building ("Review prompt 28f against the code and AGENTS.md, and
> revise it."), then stop.
>
> **Kind: finish and verify on a build, and settle one trade-off.** Downloads run on iOS
> since 2026-10-06 and were proven on the owner's iPhone in Expo Go, including opening a
> download with every Supabase request hanging. What Expo Go can't show is the app's **own**
> container, pausing across the lock screen, the file protection class under background
> playback, and what iOS does to `Library/Caches`.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **28a is done** (a development build on the iPhone). 28b helps (lock-screen playback of a
   download is a check here) but is not required.
2. The owner has decided **Q4**, the backup trade-off (below).
3. A story with several chapters is downloadable by the owner's account, and the phone has
   at least 200 MB free (check Settings → General → iPhone Storage).

## What the sources say

- **Where the files live** (`lib/downloads/files.ts`): `Paths.cache/downloads/` on iOS
  (`Library/Caches` inside the app's container), `Paths.document/downloads/` on Android.
  One folder; nothing else in the cache is ever written or deleted (`expo-image` keeps the
  covers there). The index (`store/downloads-store.ts`) stores the extension, size and
  `audio_path` of each file, **never an absolute path or a URI**, so a changed container
  path can't break it; `localAudioUri()` builds the `file://` URI on each call.
- **Pausing on iOS** keeps URLSession resume data in memory (`pausedOnIos`), lost with the
  app; the bytes are in a system temp file, so no partial file shows. A pause with no resume
  data starts the chapter again from byte 0. Every task uses the **foreground** session
  (`sessionType: "foreground"`), so nothing downloads in the background by design.
- **The trade-off.** iCloud and iTunes back up `Documents`, so downloaded narration there
  would swell every reader's backup; `expo-file-system` 57.0.7 can't set the "do not back up"
  flag. `Library/Caches` is never backed up, but **iOS may empty it when the phone is low on
  space**. The index then names files that are gone, and reconciling on start drops those
  entries (`reconcileDownloads()`): the Downloaded disc vanishes and the reader downloads the
  chapter again, which is a bad moment to find out on a flight. *A correction:* AGENTS.md and
  the comment in `files.ts` cite "App Review 2.23" for this; the App Review Guidelines read on
  2026-10-08 carry no such item (the old iOS Data Storage rule is Apple's file-system
  guidance, not a review rule). So backup size is a cost to readers, not a rejection risk.
- **File protection.** A new file on iOS gets the default data protection class
  (complete until first user authentication, by general knowledge: verify), readable after the
  first unlock. Narration played from a file must keep playing with the phone locked: a
  check below.

## The decision (Q4), with a recommendation

| | What it costs | What readers see |
| --- | --- | --- |
| **A. `Library/Caches` (today)** | nothing new | a purge empties downloads without warning, only under storage pressure |
| **B. A small native module** (a local Expo module) puts the folder in `Library/Application Support` and sets `isExcludedFromBackup` | about 20 lines of Swift, a new development build, and a migration (none: nothing is in the field) | never purged by pressure, never backed up |
| C. `Documents` | nothing | never purged, backed up to iCloud (a 300 MB story is 300 MB of the reader's iCloud) |

**Recommended: A for version 1,** with the failure mode written down; build B if readers
report vanished downloads. A and B both stay out of the backup; only B stays through storage
pressure.

## Steps

1. **Re-audit.** Read `lib/downloads/files.ts`, `queue.ts`, `manage.ts`, `local.ts`,
   `rules.ts`, `store/downloads-store.ts`, `hooks/use-downloads.ts`, the Downloads screen and
   `lib/downloads/__tests__/downloads.test.ts` (its fake file system models both platforms).
2. **Run the iOS checklist** on the development build.
3. **Apply Q4.** If A: change nothing but the stale citation (the comment in `files.ts`, one
   sentence in AGENTS.md). If B: a local Expo module (the repo's `expo-module` skill), behind
   `Platform.OS === "ios"`, a new development build, `downloadsAvailable()` unchanged, and the
   tests' fake updated; **ask the owner before starting the module**.
4. **Fix only what fails, on iOS only.** Shared download code keeps Android byte-for-byte.
5. **Tests, bundles.** `npm run typecheck`, `npm run lint`, `npm test` (the downloads suite
   covers both platforms); export each platform, one at a time.
6. **Record it** in AGENTS.md: Q4's answer, what was seen and what wasn't.

## iOS checklist (on the development build; the owner holds the phone)

**Download**
- M4's download button, then M9's **Download all** with its size confirmation: chapters
  download, the Downloaded disc appears, the percentages run. Profile → Downloads lists the
  book with its size and the phone's free space; the numbers are plausible against Settings →
  General → iPhone Storage → Talebrim ("Documents & Data" grows).
- **Pause and resume:** start a large chapter (the 29 MB WAV, if it is still live; else the
  biggest m4a) and press Home at about 30%: come back, and it carries on from the same
  percentage (or, with no resume data, starts again). Do it with the screen locked, with
  another app in front, and with airplane mode toggled mid-chapter: it waits, and resumes.
- It **stops** in the background (by design) and never fails because of it.

**Use**
- **Airplane mode:** a downloaded chapter reads (M5) and plays (M6); Profile → Downloads opens it
  from the row and from the headphone; autoplay moves to the next downloaded chapter.
- **Locked phone:** play a downloaded chapter, lock the phone: it keeps playing, the lock
  screen card shows (the cover may be missing offline), and autoplay carries into the next
  downloaded chapter. This is the file-protection check.
- A chapter downloaded earlier **keeps working after the app is updated** (install a newer
  development build over the old one) and after a force-quit.

**Remove, sign out, purge**
- Remove one chapter and Remove all: the free space returns; **sign out** removes the
  downloads (the confirmation counts them) and nothing else (the covers still load).
- **Simulate a purge** with the owner's yes: `deleteFolder()` through the Metro connection
  (the method in AGENTS.md § Running the development build, "Learned on 2026-10-06"), then
  restart the app: the Downloaded discs are gone, no error shows, the free space is right,
  and a new download works. Say that this was simulated.
- If the owner wants to know how iOS treats Caches when the app is offloaded, Settings →
  General → iPhone Storage → Talebrim → Offload App, then reopen it from the Home screen: are
  the downloads still there? Record it; don't rely on it.

**A full disk** can't be staged on a phone; the tests cover it, including iOS's wording
("isn't enough space"), and the code stops the queue rather than retrying.

## Android checklist (prove Android unchanged)

- `npm run typecheck`, `npm run lint` and `npm test` pass (the downloads suite included),
  and the Android bundle exports (`npx expo export --platform android --no-minify
  --no-bytecode --output-dir <a folder outside the repo>`; one platform at a time, since two
  at once ran out of memory).
- On the owner's Android development build (made again after any native change): **a
  download lands in `downloads/` under the app's files and carries on after leaving the app**,
  survives a force-quit, and is removed at sign-out; M10, M11 and delete account still speak
  Google Play, and a Test Store purchase works; a real new-chapter alert pops up; a chapter
  starts within a few seconds, shows its lock-screen controls, pauses on unplug and when
  YouTube starts, and autoplays into the next chapter with the screen off; the tab bar draws
  with no `expo-blur` error.

**How Android is protected:** the iOS folder, resume data, foreground session and disk-full
wording are behind `Platform.OS === "ios"` in `files.ts` already; Option B adds only an
iOS-only module. No Android path, constant or permission changes (`allowBackup: false` and the
two blocked storage permissions stay).

**Build rules** (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"): work on the
`ios` branch and commit only when the owner asks; Android stays exactly as at its
baseline, with iOS differences behind `Platform` checks or `.ios.tsx` files; no new
library without the owner's approval; a native change needs a new development build, so
say so; prove it on the owner's iPhone over Metro where you can, with a control run that
fails without the fix, and say plainly what was seen and what wasn't; `npm run
typecheck`, `npm run lint` and `npm test` pass before you finish; record the build in
AGENTS.md and end the report with § Owner reminders' open items, one line each.

Do not:
- move Android's downloads, or touch `allowBackup` or the blocked storage permissions.
- write or delete anything in the cache outside `downloads/`, or in `Documents` outside it.
- store an absolute path, a URI or a signed URL in the index.
- start the native module (Option B) without the owner's yes.
- download in the background or add a background session: the queue is foreground by decision.

Sources read on 2026-10-08, to re-read: https://developer.apple.com/app-store/review/guidelines/
(confirm there is still no data-storage item); Apple's File System Programming Guide and
"Optimizing Your App's Data for iCloud Backup"; https://docs.expo.dev/versions/latest/sdk/filesystem/ ;
`lib/downloads/files.ts`.
