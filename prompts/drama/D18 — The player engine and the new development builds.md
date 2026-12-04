Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D18 — App: the player engine and the new development builds

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 6.6, § 6.7, § 6.10, § 7.1–§ 7.10, § 8.3, § 8.8,
> § 8.10, § 10.1), `docs/MICRO-DRAMA-DESIGN.md` (§ 10.1, § 12.1), prompt 28a's iOS steps,
> Expo's SDK 57 expo-video page and the code on the `ios` branch that day. Testing follows
> the owner's decision of 2026-12-02: the iPhone first; Android in D32a.
>
> **Reviewed 2026-12-04**, after D17's build (`micro-drama` at `94d4fda`), against the code,
> AGENTS.md (D17's "as built" entry and "Learned on 2026-12-04"), D09's page as revised,
> the live project and the packages themselves ("Before we implement the prompt D18, go
> through the prompt and check if there is anything worth changing"). Findings that
> changed the page:
> - **The iPhone already runs Talebrim's own development build, and the Apple Developer
>   Program is active** (Decisions — 2026-12-02, "The iPhone's development build"):
>   `app.json` has the `ios` block (`com.talebrim.app`, `supportsTablet: false`, and
>   `ITSAppUsesNonExemptEncryption: false`, which EAS wrote at that build), and EAS holds
>   the distribution certificate, the ad hoc profile with the XR and the push key. Expo Go
>   (SDK 58) can't open this project. So Part A checks the `ios` block rather than writing
>   it, Part C is a rebuild, every iPhone check runs on the new build, and the old owner
>   tasks 1 to 3 are done or D25's.
> - **Nothing can be signed yet.** D09's `playback` isn't deployed (the project's functions,
>   read 2026-12-04); the dashboard's `.env` has `CLOUDFLARE_ACCOUNT_ID` and
>   `CLOUDFLARE_STREAM_API_TOKEN` with no values (D09's owner tasks 1 and 2); D10 and D12
>   aren't built. The first call has this page go first, as D16 and D17 did: the lab proves
>   the engine on a stand-in stream, and the three checks that need a signed URL wait for
>   D09.
> - **A guest's call to a function carries no bearer:** supabase-js 2.116.0 sends an
>   `sb_publishable_` key to a function as `apikey` only (its `functionsFetch`,
>   `omitApiKeyAsBearer`), and D09's `playback` answers no bearer as a guest. A token that
>   doesn't verify answers 401, never as a guest. The page said the key went as the bearer.
> - **`playback`'s answer, as D09 now builds it:** `{ episodes: [{ episode_id, status,
>   hls_url?, thumbnail_url?, caption_urls?, expires_at? }] }` in the order asked;
>   `expires_at` is an ISO time, the token's `exp`, 6 hours ahead (§ 6.6); `caption_urls`
>   is an object of one signed URL by language, good for 6 hours; `kind` may be left out,
>   and `"download"` answers 400.
> - **PostHog:** `@posthog/react-native-plugin` 3.0.0 needs `posthog-react-native` 4.88.4
>   or later, iOS 15 and Xcode 26 (its MIGRATION.md), all met. `posthog-react-native` 5.0.0
>   is now npm's latest and a new major, so this page pins the newest 4.x, 4.90.1 (a call).
>   The plugin brings no Expo config plugin, so `app.json` gains no entry for it; it
>   installs `posthog-ios` through Swift Package Manager, the route that broke the first
>   iOS build until expo-modules-autolinking 57.0.14 (57.0.18 is installed). Native crash
>   capture is opt-in (`errorTracking.autocapture.nativeCrashes`): nothing is captured
>   before D30.
> - **expo-video 57.0.5,** SDK 57's pin, read from the package: `createVideoPlayer(null)`,
>   `replaceAsync`, `bufferOptions` (`preferredForwardBufferDuration`,
>   `waitsToMinimizeStalling`, `minBufferForPlayback`, `maxBufferBytes`,
>   `prioritizeTimeOverSizeThreshold`), `audioMixingMode`, `keepScreenOnWhilePlaying`,
>   `availableVideoTracks` and `availableSubtitleTracks` with a read-only `videoTrack`; no
>   `maxResolution` (SDK 58). Its plugin's `supportsPictureInPicture` adds `audio` to
>   `UIBackgroundModes` and Android's `supportsPictureInPicture`, with no media service.
> - **expo-splash-screen is 57.0.12,** not 57.0.9: it still merges each platform's block
>   over the root, and an iOS splash with no image removes the image set and the
>   storyboard's image view.
> - **Names the later pages read:** `usePlayerSettingsStore` and the caption sizes
>   `small`, `medium`, `large`, `extra_large` (D29); `prefetchPlayback()` (D19);
>   `src/lib/video/quality.ts`, where D30 builds `playback_quality`. This page's
>   `measure.ts` became `quality.ts`, so there is never a second module.
> - **From D17:** the app no longer remounts at a sign-in (`useClerkLoaded()`), so the URL
>   cache is cleared where the providers see the account change; the lab plays video, so
>   it sits behind the age check; the owner's everyday account isn't the developer
>   address, so the walk-through signs the developer account in with a one-time ticket,
>   with the owner's yes, and puts the phone back afterwards; a restart over Metro is the
>   inspector's `Page.reload` (AGENTS.md, "Learned on 2026-12-04").
> - Smaller: `app.json` sets no icon, so "the headphones mark retires" went; the README no
>   longer says Android goes first; the report asks the one Git question (AGENTS.md
>   § Committing and pushing to GitHub); `.env.local` holds every key the app reads, and
>   this page adds none.
>
> Next: "Implement prompt D18."
>
> **Kind: new build work, and one owner step.** New: `expo-video`, the three-player pool,
> the playback client and its memory cache, the `player-settings` store with its defaults
> (no screen: D29 adds Settings), the quality measurements, an owner-only lab. Removed:
> `expo-audio`, its patch and `buildFromSource` entry, `patch-package`, `expo-keep-awake`.
> Then the iOS development build again, carrying every approved native library.
>
> **Why here.** The feed (D19) and the series player (D20) both stand on the pool and the
> playback client, so they come first and are proven alone. Every native library the owner
> approved goes in at once, so one build carries them all (the README, "Who builds what").
>
> **The calls the owner may flip:**
> - **D18 goes before D09, D10 and D12, with a stand-in stream.** Nothing can be signed
>   until D09 is live, and D09 waits on Cloudflare. The owner-only lab plays Apple's public
>   HLS examples, streams Apple publishes for testing players (a 270p–1080p ladder with
>   English subtitles; all three answered from this PC on 2026-12-04), in development
>   builds only: never an episode, never for a reader, never through `tokens.ts`.
>   `tokens.ts` is proven by its tests against D09's contract. The three checks that need a
>   signed URL (a free episode through `playback`, a forced token refresh, a locked episode)
>   wait for D09 and run at D19's start, or here if D09 is live by then. *(Flip: wait for
>   D09's `playback` and a test series before building D18.)*
> - **One install carries every approved library** (all approved by the owner on
>   2026-12-02): `expo-video`, `expo-haptics`, `expo-apple-authentication`,
>   `expo-clipboard`, and `@posthog/react-native-plugin` with `posthog-react-native` at the
>   version it needs. D19, D23, D25 and D30 then use them without another build.
>   *(Flip: each library with the prompt that first uses it, one build each.)*
> - **`posthog-react-native` goes to 4.90.1,** the newest 4.x and 4.88.4 or later as the
>   plugin needs, not 5.0.0, a new major whose changes are D30's to read. *(Flip: 5.0 now.)*
> - **Picture-in-picture on, background audio off** (§ 7.6): `supportsPictureInPicture`
>   only; the plugin adds `audio` to iOS's background modes for it.
>   *(Flip: `supportsBackgroundPlayback` too.)*
> - **The launch screen goes plain `bg` on iOS now** (design § 10.1) by moving the splash
>   image into the plugin's `android` block. Android keeps the logo until D32a, because its
>   build failed at resource linking without one (AGENTS.md, "Development build").
>   *(Flip: keep the logo on both until D34's new mark.)*
> - **Playback URLs live in `lib/video/tokens.ts`'s own memory cache,** not in TanStack
>   Query (§ 8.8 names a separate "URL cache"), and only playable answers are cached, so an
>   unlock or a plan shows at once. *(Flip: TanStack keys that are never persisted.)*
> - **The owner-only lab `/player-lab` (*proposed*) stays** as a development tool, like the
>   health probe. *(Flip: delete it once D20's series player proves the same.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D17 is done:** the catalogue queries, guests, the age check (built, committed and
   pushed on 2026-12-04, `94d4fda`).
2. **The owner approved every library here** (D01 Part C; answered 2026-12-02: yes to all,
   with `expo-clipboard` and PostHog's native plugin; the series README, "The owner's
   decisions").
3. **The iPhone runs Talebrim's development build** and reaches Metro (AGENTS.md § Running
   the development build on the phones), and EAS holds the iOS credentials (Decisions —
   2026-12-02).

If any is false, say which and stop.

**Needed only for the three signed-playback checks** (the first call): D09's `playback`
live and proven (read its "as built" entry: its request, its answer, and how it treats a
call with no bearer), and a test series with real videos, episode 1 free and episode 2
locked (D12's, or one scripted through D09's `video-admin` with the owner's yes, as D17's
was). Without them those three wait, and everything else goes on.

## Owner tasks for this prompt

Never type an Apple ID, password, code or key into the chat.

**1 · The new development build, in your own terminal** (Part C) — *30 to 45 minutes, mostly
waiting; once, after the agent has finished Parts A and B and asks for it.* The agent can't
run it, because EAS may ask for your Apple login to add Sign in with Apple to the app's
identifier.
1. Open PowerShell (or VS Code's terminal) in `C:\Users\PC\Desktop\talebrim-app`.
2. Run `$env:EAS_NO_VCS=1; npx eas-cli build --profile development --platform ios`.
3. If EAS asks to log in to your Apple account, answer **Yes** and type your Apple ID, your
   password, then the six-digit code Apple shows on your devices. They go into that
   terminal only.
4. Let EAS reuse the distribution certificate and the push key it already holds (made on
   2026-12-02), and let it make a new profile for the iPhone XR if it says the old one
   lacks a capability. "Sign in with Apple" in the capabilities it syncs is expected
   (D25 needs it).
5. Wait for "Build finished" (15 to 30 minutes; the free plan can queue longer). On the
   iPhone, open the build's page (the link EAS prints, or its QR code with the Camera) and
   tap **Install**. It replaces the current development build and keeps the app's data.
6. Open Talebrim and reply **done**: the agent connects Metro.

**2 · Your yes, in the chat, before the walk-through** — *one reply.* The lab is the
owner's only (the developer address in `.env.local`), and your iPhone's everyday account
isn't that address. With your yes, the agent signs the developer account in with a
one-time Clerk ticket, as in D17, and at the end signs your everyday account back in the
same way, turns New chapter alerts back on and checks the iPhone's row in `push_tokens`.

**For later, not this page:** the three signed-playback checks need D09, and D09 needs its
owner tasks 1 and 2 (Cloudflare Stream turned on, and its API token and account id in the
dashboard's `.env`, both empty today). D09's page gives the steps.

## Part A — the libraries and native settings

1. **Record** `npx expo config --type introspect` for both platforms, outside the repo (the
   scratchpad), to compare in step 7.
2. **Remove:** check that `rg` finds no `expo-audio` or `expo-keep-awake` import in `src`
   (none on 2026-12-04: D16 removed the reader and the audio code). First drop
   `"postinstall": "patch-package"` and the `expo.autolinking` block (`buildFromSource:
   ["expo-audio"]`) from `package.json`, so nothing runs the patch on the way out; then
   `npm uninstall expo-audio expo-keep-awake patch-package`; `git rm
   patches/expo-audio+57.0.5.patch` and the empty `patches/`; drop the `expo-audio` plugin
   entry (with its `enableBackgroundPlayback: true`) from `app.json`.
3. **Install,** in one command: `npx expo install expo-video expo-haptics
   expo-apple-authentication expo-clipboard @posthog/react-native-plugin@^3.0.0
   posthog-react-native@^4.90.1`. Expect `expo-video` ~57.0.5, `expo-haptics` ~57.0.3,
   `expo-apple-authentication` ~57.0.2 and `expo-clipboard` ~57.0.2 (SDK 57's pins).
   Plugins: `["expo-video", { "supportsPictureInPicture": true }]` and
   `"expo-apple-authentication"`; none for `expo-haptics`, `expo-clipboard` or PostHog's
   plugin. D25 writes the Apple code, D19 uses haptics, D23 the clipboard, D30 wires the
   crash capture. After the PostHog upgrade, run `src/lib/__tests__/analytics.test.ts`;
   one event reaching PostHog is checked on the iPhone (checklist 11).
4. **Rewrite the lock** with `npx npm@11.12.1 install --package-lock-only` (AGENTS.md,
   "Development build"); its diff shows only these packages and their own dependencies.
5. **The splash:** keep `backgroundColor` `#150E1F` at the plugin's root and move `image`
   (`./assets/Image/logo.png`) into its `android` block, so iOS's launch screen is plain
   `bg`:
   ```json
   ["expo-splash-screen", { "backgroundColor": "#150E1F", "android": { "image": "./assets/Image/logo.png" } }]
   ```
6. **`app.json`'s `ios` block** is already there (2026-12-02): `bundleIdentifier`
   `com.talebrim.app`, `supportsTablet` `false` and `infoPlist.ITSAppUsesNonExemptEncryption`
   `false`. Check it and keep it. No icon (none is set; D34 brings the designer's), no other
   `infoPlist` strings, no Firebase file for iOS.
7. **Introspect again.** iOS: the bundle ID; `UIBackgroundModes` exactly `["audio"]`, now
   from the picture-in-picture option (before, from `expo-audio`); `aps-environment`; the
   Sign in with Apple entitlement (`com.apple.developer.applesignin`); no
   `NSMicrophoneUsageDescription`; `ITSAppUsesNonExemptEncryption` false; dark, portrait,
   iPhone only; a launch storyboard with no image. Android: no `expo-audio` service, no
   `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, no `RECORD_AUDIO`; the main activity has
   `android:supportsPictureInPicture`; the splash keeps its image; everything else equals
   step 1. Then `npx expo-doctor` (its one note of 2026-12-02, `expo-asset` as a peer of
   `expo-audio`, should be gone).

## Part B — the engine (architecture § 6.6, § 7)

1. **`src/lib/video/tokens.ts`** (§ 8.3): the client of `playback` (§ 10.1), on D09's
   contract:
   - Calls `supabase.functions.invoke("playback", { body: { episode_ids, kind: "stream" } })`
     with 1 to 10 ids; the feed asks for its next 5 items and the series player for its next
     3 episodes (§ 7.3). It adds no header: a guest's call goes with `apikey` only, which
     D09 answers as a guest, and a signed-in viewer's with their Clerk token. A 401 (a
     token that didn't verify) is an error, never retried as a guest.
   - Reads the answer, `{ episodes: [...] }`, as untrusted data: each episode's
     `episode_id` and `status` (`free`, `unlocked`, `member`, `locked`, `unavailable`) and,
     for a playable one, `hls_url`, `thumbnail_url`, `caption_urls` (an object, language to
     URL) and `expires_at` (an ISO time). A missing or malformed field drops that
     episode's URLs.
   - Keeps each playable answer in memory until 10 minutes before its `expires_at` (§ 6.6,
     rule 4), shares requests in flight, and asks again for `locked` and `unavailable` ones.
   - *Proposed* names: `getPlayback(ids)` (from the cache or one call), `prefetchPlayback(ids)`
     (the same without waiting, for D19), `refreshPlayback(id)` (bypasses the cache once)
     and `clearPlaybackCache()`.
   - Never AsyncStorage or a file; logs hold counts and codes, never a URL or a token.
2. **The `player-settings` store** (§ 8.4), `src/store/player-settings-store.ts` with
   `usePlayerSettingsStore`, so D19 and D20 read the viewer's choices from the start and
   D29 only adds the Settings screen and its rows:
   - `autoplayNext` on, `dataSaver` off, `captionsOn` on (§ 7.7), `captionSize` `medium`
     (of `small`, `medium`, `large`, `extra_large`: design § 4.2, § 8), `pictureInPicture`
     on (§ 7.6);
   - persisted per phone (key `talebrim.store.player-settings`), with `partialize`, a
     `version` and a `migrate` from its first commit, registered with the hydration gate as
     the `device` store is, so the first player already uses the saved choices;
   - never cleared at sign-out (§ 8.8: phone-level settings stay);
   - no screen and no row here. A test pins the defaults and the migrate.
3. **`src/lib/video/rules.ts`** (pure, tested; the shape of the retired `lib/audio/
   rules.ts`): which episode each pool role holds around the active index; buffer options
   per role (the active player buffers more, a preloaded one a few seconds; `bufferOptions`
   is set as a whole object), both shorter when `dataSaver` is on (§ 6.10); when a cached URL
   must be refreshed; the one fresh call after a player error (§ 6.6, item 5). D20 adds the
   next episode, the countdown and the end card.
   - **The data saver's quality cap is D29's to settle.** In SDK 57 expo-video can't choose
     a video track or cap the bitrate (`videoTrack` is read-only), so the cap will likely be
     a Cloudflare URL option that `playback` builds. This page only passes the setting
     through to the buffer rule: `// TODO(settings)` where the cap goes.
4. **`src/lib/video/pool.ts`** (§ 7.2): three players from `createVideoPlayer(null)`, in the
   roles previous, current and next.
   - Sources go in with `replaceAsync` only: Expo's page says `replace` "can block" iOS's UI
     thread and "will be deprecated".
   - Moving forward or back rotates the roles; no player reloads what it already holds.
   - Only `current` is unmuted, so one player is ever heard (design § 12.1, item 14).
   - `keepScreenOnWhilePlaying` (true by default) replaces `expo-keep-awake`.
   - `audioMixingMode` `doNotMix`, so playing pauses another app's sound and another app's
     playing pauses ours (checklist 7).
   - Listeners are added with `addListener` and removed by hand (`lib/` has no React).
   - `releasePool()` calls `release()` on all three at sign-out and when no screen holds the
     pool: Expo's page says it is "your responsibility to call the release() method".
   - One player is handed to one view at a time: on Android, mounting one player in two
     `VideoView`s "will not work". A test proves the role map never gives a player to two
     slots.
5. **`src/lib/video/quality.ts`** (pure, tested; § 7.9): from the moment a slot becomes
   active, its `onFirstFrameRender`, and its `statusChange` and `timeUpdate` events, the
   time to first frame, the stalls (returns to `loading` after the first frame) and their
   total time, and the error. D30 builds `playback_quality` on this module, never a second
   one: `// TODO(playback-quality)` where these numbers are ready.
6. **Errors** (§ 6.6, item 5; § 7.8): a player error gets one `refreshPlayback()` and
   `replaceAsync` at the same second (iOS doesn't tell a refused segment from other
   failures reliably; D30's `errors.ts` sorts them by code); a second error is an error
   state the screen draws, in the interface's words; no network waits for `onlineManager`.
7. **Sign-out and sign-in** (§ 8.8): `useSignOut()` stops and releases the pool first, and
   `clearUserScopedState()` clears the URL cache with the query cache. Since D17 the app
   stays mounted through a sign-in, so the account effect in `components/providers.tsx`
   calls `clearPlaybackCache()` whenever the signed-in account changes: a guest's answers
   never serve the account. The episode on screen plays on; the next one is asked for again.
8. **Captions** (§ 6.7): `caption_urls` pass through the cache for D29, which draws them.
9. **The lab,** `src/app/player-lab.tsx` (*proposed*, `/player-lab`), owner-only exactly as
   `health.tsx` is (`useIsDeveloper()`; anyone else is sent home), registered in
   `app/_layout.tsx` inside the age check's guard and the signed-in one (it plays video),
   and linked from the probe:
   - **Sources:** the stand-in, three of Apple's HLS examples as three entries, so each swap
     loads another stream:
     `https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8`,
     `.../img_bipbop_adv_example_ts/master.m3u8` and
     `.../bipbop_adv_example_hevc/master.m3u8`. With D09 live, also the test series'
     episodes through `tokens.ts`. The stand-in never goes through `tokens.ts`.
   - One full-screen `VideoView` (`nativeControls={false}`, `contentFit="cover"`,
     `surfaceType="textureView"` on Android) holding the current player; Next and Previous
     rotate the pool.
   - For each entry: its status (`stand-in`, or `playback`'s), time to first frame, stalls,
     buffered seconds, the network type, `availableVideoTracks`, `availableSubtitleTracks`
     and how many caption URLs came.
   - Buttons for 2× (`playbackRate`; `preservesPitch` is on by default) and, with D09, a
     forced token refresh; and the `player-settings` store's `dataSaver` and
     `pictureInPicture` switches, which reach `bufferOptions`, `allowsPictureInPicture` and
     `startsPictureInPictureAutomatically` as the feed will (the real rows are D29's).
   Its words are development words for the owner and never reach a reader. After adding
   the route, regenerate the route types (AGENTS.md § Linting and Validation).

## Part C — the iOS development build

1. **When Parts A and B pass their checks,** ask the owner for owner task 1, saying it
   takes 15 to 30 minutes of EAS plan resources. The build in their terminal:
   - PowerShell: `$env:EAS_NO_VCS=1; npx eas-cli build --profile development --platform ios`
   - Git Bash: `EAS_NO_VCS=1 npx eas-cli build --profile development --platform ios`

   In the log: the Xcode version (26 or later, Apple's floor since 2026-04-28); no
   "Applying patches" line; `ExpoVideo` compiled; `posthog-ios` resolved by Swift Package
   Manager with no "damaged project" error (2026-12-02's failure); capabilities synced,
   Sign in with Apple among them.
2. **Install** from the build's page on the iPhone (owner task 1, step 5). Developer Mode
   is on already. The agent starts Metro (`REACT_NATIVE_PACKAGER_HOSTNAME=<the PC's Wi-Fi
   IPv4> npx expo start --dev-client`) and the owner taps the PC under Development servers.
3. **Android's development build is D32a's,** with every prompt's Android checklist.

## Checks

- Tests for `tokens.ts` (batches of at most 10, a request in flight shared, the freshness
  window from `expires_at`, `locked` and `unavailable` never cached, a malformed answer
  read as untrusted, nothing written to storage, clearing), `rules.ts` (roles around an
  index, rotation, buffers per role with and without the data saver, one retry),
  `quality.ts` (time to first frame, stalls, errors), the pool's one-view rule, and the
  `player-settings` store's defaults and migrate.
- `npm run typecheck`, `npm run lint`, `npm test`. Export iOS, then Android, one at a
  time: `expo-video` is in both, `expo-audio` in neither.
- `rg -n "expo-audio|expo-keep-awake|patch-package|buildFromSource" package.json app.json
  src` finds nothing. Part A's introspection matches step 7.

## iOS checklist (the owner's iPhone, on the new development build)

The agent drives it from the PC over Metro (AGENTS.md, "Learned on 2026-12-04"): it starts
Metro, signs the developer account in by ticket to open the lab (owner task 2), restarts
the JavaScript with `Page.reload`, reads the players, and asks the owner only for what
needs hands, all in as few messages as it can. Record the numbers as development-mode
numbers.
1. The lab opens from the probe; the stand-in plays; its time to first frame shows.
2. Next and Previous: a preloaded entry starts at once (the target is 300 ms, § 5.3).
   Twenty swaps, no error, and no player is ever in two views.
3. 2× plays faster, voices at their pitch (the owner listens).
4. Airplane mode mid-play (the owner): it stalls, then resumes on reconnect from the same
   second.
5. Leave the app while playing (the owner): it pauses, unless picture-in-picture starts;
   with it on, the video goes on in the floating window and comes back into the app
   (§ 7.10, item 5).
6. Unplug the headphones, or turn off Bluetooth ones (the owner): it pauses (§ 7.10,
   item 6).
7. Play a video in another app (the owner): ours pauses.
8. With the silent switch on, the sound still plays (the owner listens).
9. The screen stays awake while playing, past the phone's Auto-Lock time.
10. The launch screen is plain `bg`: no logo, no text (the owner closes Talebrim fully and
    opens it).
11. One event reaches PostHog after the upgrade: PostHog's API with the dashboard's
    `POSTHOG_PERSONAL_API_KEY`, read in-process; if that key can't read events, the owner
    looks at PostHog's Activity once.
12. **Put back:** the developer account signed out, the owner's everyday account signed in
    by ticket, New chapter alerts on, one `ios` row in `push_tokens` for that account.

**With D09 live** (else at D19's start):
13. A free episode of the test series plays from its signed URL; its time to first frame
    shows.
14. A forced token refresh makes one `playback` call and playback carries on at the same
    second.
15. A locked episode: with no plan and no unlock, `playback` answers `locked` and nothing
    plays; with the owner's test plan, `member`.

Record the answers to § 7.10 that this page can give: item 2's fallback (what
`availableSubtitleTracks` lists: the stand-in's now, a Cloudflare stream's with D09);
item 3 (SDK 57 can't choose a track or cap the bitrate, so the cap is D29's to settle,
likely as a Cloudflare URL option that `playback` builds; record what `availableVideoTracks`
lists); item 5; item 6; item 1 only if D10 enabled an MP4 for a test video, else v1.1's.
Items 4 and 7 are Android's (D32a).

## Android checklist (run in D32a, the Android pass)

1. D32a makes the Android development build; its manifest (`aapt dump permissions`) has no
   `RECORD_AUDIO` and no media-playback service permission, and the splash builds.
2. Steps 1–9 above in the lab on the itel, with `surfaceType="textureView"`, and 13–15
   once D09 is live.
3. Three pooled players stay within memory on the itel (§ 7.10, item 7):
   `adb -d shell dumpsys meminfo com.talebrim.app` before and after twenty swaps.
4. Picture-in-picture on Android 12 or later.

## Record it

A Decisions entry, "D18 as built": the libraries and versions installed and removed, the
lock's diff, both introspections, the engine's modules, the `player-settings` store and its
defaults, the lab, the answers to § 7.10 item by item, the measurements, the build (its id,
the Xcode version, what the iPhone showed), and which checks wait for D09. AGENTS.md's
"Development build" lesson then names the splash `image` in the plugin's `android` block.
List every new string as copy for the owner. The report asks the one Git question
(AGENTS.md § Committing and pushing to GitHub) and ends with § Owner reminders' open items,
one line each.

Do not:
- build for Android here (D32a), or start any build the owner didn't ask for.
- call `replace()`, give one player to two views, or put a playback URL or token on disk
  or in a log.
- turn on `supportsBackgroundPlayback`, `staysActiveInBackground` or
  `showNowPlayingNotification`: background audio is off in v1 (§ 7.6).
- patch `expo-video`, install a library the owner didn't approve, or move
  `posthog-react-native` to 5.x (the call).
- add an app icon, a `submit` section or a production build (D34);
  `ITSAppUsesNonExemptEncryption: false` stays as EAS wrote it.
- show the lab, or any video, before the age check or to any account but the owner's.
- send the stand-in through `tokens.ts`, or use it anywhere but the lab.
- ask for, print, store or commit an Apple ID, a password, a code, a key, a certificate or
  a sign-in ticket, or put a personal email address in a file (both repositories are
  public).
- build the feed, the rail or the series player (D19, D20).

Sources: architecture § 5.3, § 6.6, § 6.7, § 6.10, § 7.1–§ 7.10, § 8.3, § 8.4, § 8.8,
§ 8.10, § 10.1, § 19.1; design § 4.2, § 8, § 10.1, § 12.1; the README ("Who builds what");
D09's page as revised (Part C, `playback`); prompt `prompts/28a — iOS setup and the first
development build.md`; AGENTS.md ("Development build", § Running the development build on
the phones, Decisions — 2026-12-02 "The iPhone's development build", "D17 as built",
"Learned on 2026-12-04"); expo-video 57.0.5 (the package, read 2026-12-04) and Expo's
page for SDK 57, https://docs.expo.dev/versions/v57.0.0/sdk/video/; `@posthog/react-native-plugin`
3.0.0's README and MIGRATION.md; `posthog-react-native` 4.90.1's error-tracking types;
expo-splash-screen 57.0.12's plugin (`getIosSplashConfig`, `getAndroidSplashConfig`,
`withIosSplashAssets`); supabase-js 2.116.0's `fetchWithAuth` and `functionsFetch`;
Apple's HLS examples (developer.apple.com, "HTTP Live Streaming Examples").
