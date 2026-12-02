Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D18 — App: the player engine and the new development builds

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 6.6, § 6.7, § 6.10, § 7.1–§ 7.10, § 8.3, § 8.8,
> § 8.10, § 10.1), `docs/MICRO-DRAMA-DESIGN.md` (§ 10.1, § 12.1), prompt 28a's iOS steps,
> Expo's SDK 57 expo-video page and the code on the `ios` branch that day. Testing follows
> the owner's decision of 2026-12-02: **the first development build is iOS**; the Android
> one is D32a's. Review it against the code and AGENTS.md before building ("Review prompt
> D18 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work, and owner setup.** New: `expo-video`, the three-player pool, the
> playback client and its memory cache, the `player-settings` store with its defaults (no
> screen: D29 adds Settings), the measurements, an owner-only lab. Removed:
> `expo-audio`, its patch and `buildFromSource` entry, `patch-package`, `expo-keep-awake`.
> Then the iOS development build, once the Apple Developer Program is active.
>
> **Why here.** The feed (D19) and the series player (D20) both stand on the pool and the
> playback client, so they come first and are proven alone. Every native library the owner
> approved goes in at once, so one build carries them all (the README, "Who builds what").
>
> **The calls the owner may flip:**
> - **One install carries every approved library** (all approved by the owner on
>   2026-12-02): `expo-video`, `expo-haptics`, `expo-apple-authentication`,
>   `expo-clipboard`, and `@posthog/react-native-plugin` with `posthog-react-native` at
>   the version it needs. D19, D23, D25 and D30 then use them without another build.
>   *(Flip: each library with the prompt that first uses it, one build each.)*
> - **Picture-in-picture on, background audio off** (§ 7.6): `supportsPictureInPicture`
>   only. Expo's page says that option adds `audio` to iOS's background modes by itself.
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
> - **The bundle ID `com.talebrim.app` and iPhone-only go into `app.json` now** (D01 Part C,
>   questions 9 and 10), before the Apple account is active; neither matters until the App
>   Store. *(Flip: wait for the account.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D17 is done:** the catalogue queries, guests, the age check.
2. **D09 and D10 are done:** the `playback` function is live, proven over HTTP for a guest,
   a viewer, a member and a locked episode, on the vendor D10 chose. Read D09's "as built"
   entry: its request and answer, and how it treats a call with no Clerk token.
3. **D12 has a live test series** with ready videos and captions, episode 1 free and at
   least one locked episode.
4. **The owner approved `expo-video`** (D01 Part C, question 4), and answered questions 5,
   6, 9 and 10 (Sign in with Apple, haptics, the bundle ID, iPhone only). **Answered
   2026-12-02: yes to all**, with `expo-clipboard` and PostHog's native plugin approved too
   (the series README, "The owner's decisions").
5. **The iPhone runs Expo Go for SDK 57.** Part C also needs the Apple Developer Program
   (below); without it, this page stops before Part C.

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time (Part C only)

From prompt 28a. Never type an Apple ID, password, code or key into the chat.

**1 · Apple Developer Program** (developer.apple.com) — *blocks Part C; days to weeks for an
organization.* Enrol (Nouvrix LLC needs its D-U-N-S number; an individual account is
quicker). When it is active: Membership details → **Team ID**, which you tell the agent (it
is not a secret).

**2 · The iPhone** (the PC's terminal, then the phone) — *blocks the build; Apple can take
24 to 72 hours to accept a new device on a new membership.* `npx eas-cli device:create`,
choose Website, open the link in Safari and install the profile. Then Settings → Privacy &
Security → Developer Mode → on, and restart (iOS adds the switch when the first
developer-signed app arrives, if it is missing).

**3 · Clerk** (dashboard.clerk.com → Talebrim → the **development** instance: rule 5) —
*minutes.* Configure → Native applications → iOS → add the Team ID and the bundle ID. SSO
connections → Apple → on (D25 needs it). No second Clerk application.

**4 · EAS, during the build, in your own terminal** — EAS asks for the Apple login and a
two-factor code; it creates the distribution certificate and the ad hoc profile, and offers
the push key (APNs): **say yes** (D22 needs it).

## Part A — the libraries and native settings

1. **Record** `npx expo config --type introspect` for both platforms, outside the repo (the
   scratchpad), to compare in step 7.
2. **Remove:** check that `rg` finds no `expo-audio` or `expo-keep-awake` import in `src`
   (D16 removed the reader and the audio code); `npm uninstall expo-audio expo-keep-awake
   patch-package`; `git rm patches/expo-audio+57.0.5.patch` and the empty `patches/`; drop
   `"postinstall": "patch-package"` and the `expo.autolinking` block from `package.json`;
   drop the `expo-audio` plugin entry from `app.json`.
3. **Install,** in one command: `npx expo install expo-video` (Expo's page gives `~57.0.5`)
   plus `expo-haptics`, `expo-apple-authentication`, `expo-clipboard` and
   `@posthog/react-native-plugin`, with `posthog-react-native` at the version the plugin
   needs (4.88.4 or later for its version 3, as D30 found; *verify* on the plugin's page).
   Plugins: `["expo-video", { "supportsPictureInPicture": true }]`,
   `"expo-apple-authentication"`, and the PostHog plugin's entry if its page asks for one
   (`expo-haptics` and `expo-clipboard` have none). D25 writes the Apple code, D19 uses
   haptics, D23 the clipboard, D30 wires the crash capture. After the PostHog upgrade, run
   `src/lib/__tests__/analytics.test.ts` and check one event reaches PostHog.
4. **Rewrite the lock** with `npx npm@11.12.1 install --package-lock-only` (AGENTS.md,
   "Development build"); its diff shows only these packages.
5. **The splash:** keep `backgroundColor` `#150E1F` at the plugin's root and move `image`
   into its `android` block, so iOS's launch screen is plain `bg` (expo-splash-screen
   57.0.9 merges each platform's block over the root).
6. **`app.json`'s `ios` block:** `bundleIdentifier` `com.talebrim.app` and `supportsTablet`
   `false`. No icon (D34 brings the new one; the headphones mark retires), no `infoPlist`
   strings, no Firebase file, no `usesNonExemptEncryption` (D34).
7. **Introspect again.** iOS: the bundle ID; `UIBackgroundModes` exactly `["audio"]`, from
   the picture-in-picture option; `aps-environment`; the Sign in with Apple entitlement; no
   `NSMicrophoneUsageDescription`; dark, portrait, iPhone only; a launch storyboard with no
   image. Android: no `expo-audio` service, no `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, no
   `RECORD_AUDIO`; the main activity has `android:supportsPictureInPicture`; everything else
   equals step 1. Then `npx expo-doctor`.

## Part B — the engine (architecture § 6.6, § 7)

1. **`src/lib/video/tokens.ts`** (§ 8.3): the client of `playback` (§ 10.1).
   - Calls `supabase.functions.invoke("playback", { body: { episode_ids, kind: "stream" } })`
     with 1 to 10 ids; the feed asks for its next 5 items and the series player for its next
     3 episodes (§ 7.3). A guest's call carries the anon key as its bearer (supabase-js's
     fallback, read 2026-12-02): confirm D09's function treats it as a guest.
   - Reads the answer as untrusted data: each episode's `status` (`free`, `unlocked`,
     `member`, `locked`, `unavailable`) and, for a playable one, `hls_url`,
     `thumbnail_url`, `caption_urls` and `expires_at`.
   - Keeps each playable answer in memory until 10 minutes before it expires (§ 6.6, rule
     4), shares requests in flight, and asks again for `locked` and `unavailable` ones.
   - `refreshPlayback(id)` bypasses the cache once; `clearPlaybackCache()` empties it.
   - Never AsyncStorage or a file; logs hold counts and codes, never a URL or a token.
2. **The `player-settings` store** (§ 8.4), `src/store/player-settings-store.ts`
   (*proposed* file and field names), so D19 and D20 read the viewer's choices from the
   start and D29 only adds the Settings screen and its rows:
   - `autoplayNext` on, `dataSaver` off, `captionsOn` on (§ 7.7), `captionSize` medium (of
     small, medium, large and extra large: design § 4.2, § 8), `pictureInPicture` on
     (§ 7.6);
   - persisted per phone (key `talebrim.store.player-settings`, *proposed*), with a
     `version` and a `migrate` from its first commit, registered with the hydration gate so
     the first player already uses the saved choices;
   - never cleared at sign-out (§ 8.8: phone-level settings stay);
   - no screen and no row here. A test pins the defaults and the migrate.
3. **`src/lib/video/rules.ts`** (pure, tested; the shape of the retired `lib/audio/
   rules.ts`): which episode each pool role holds around the active index; buffer options
   per role (the active player buffers more, a preloaded one a few seconds; `bufferOptions`
   is set as a whole object), both shorter when `dataSaver` is on (§ 6.10); when a cached URL
   must be refreshed; the one fresh call after a refused segment (§ 7.8). D20 adds the next
   episode, the countdown and the end card.
   - **The data saver's quality cap is D29's to settle.** In SDK 57 expo-video can't choose
     a video track or cap the bitrate (`videoTrack` is read-only on Expo's page), so the cap
     will likely be a Cloudflare URL option that `playback` builds. This page only passes
     the setting through to the buffer rule: `// TODO(settings)` where the cap goes.
4. **`src/lib/video/pool.ts`** (§ 7.2): three players from `createVideoPlayer(null)`, in the
   roles previous, current and next.
   - Sources go in with `replaceAsync` only: Expo's page says `replace` "can block" iOS's UI
     thread and "will be deprecated".
   - Moving forward or back rotates the roles; no player reloads what it already holds.
   - Only `current` is unmuted, so one player is ever heard (design § 12.1, item 14).
   - `keepScreenOnWhilePlaying` (true by default) replaces `expo-keep-awake`.
   - `audioMixingMode` makes another app's sound pause ours: start with `doNotMix`, and
     verify (Part C).
   - Listeners are added with `addListener` and removed by hand (`lib/` has no React).
   - `releasePool()` calls `release()` on all three at sign-out and when no screen holds the
     pool: Expo's page says it is "your responsibility to call the release() method".
   - One player is handed to one view at a time: on Android, mounting one player in two
     `VideoView`s "will not work". A test proves the role map never gives a player to two
     slots.
5. **`src/lib/video/measure.ts`** (*proposed*; pure, tested; § 7.9): from the moment a slot
   becomes active, its `onFirstFrameRender`, and its `statusChange` and `timeUpdate` events,
   the time to first frame, the stalls (returns to `loading` after the first frame) and
   their total time, and the error. The `playback_quality` event is D30's:
   `// TODO(playback-quality)` where these numbers are ready.
6. **Errors** (§ 7.8): a refused segment gets one `refreshPlayback()` and `replaceAsync` at
   the same second; a second failure, or any other error, is an error state the screen
   draws, in the interface's words; no network waits for `onlineManager`.
7. **Sign-out and sign-in** (§ 8.8): `useSignOut()` stops and releases the pool first, and
   `clearUserScopedState()` clears the URL cache with the query cache. A sign-in clears the
   URL cache too: a guest's answers don't hold for the account.
8. **Captions** (§ 6.7): `caption_urls` pass through the cache for D29, which draws them.
9. **The lab,** `src/app/player-lab.tsx` (*proposed*, `/player-lab`), owner-only exactly as
   `health.tsx` is (`useIsDeveloper()`; anyone else is sent home), linked from the probe:
   - the test series' episodes through the pool, in one full-screen `VideoView`
     (`nativeControls={false}`, `contentFit="cover"`, `surfaceType="textureView"` on
     Android) holding the current player; Next and Previous rotate the pool;
   - for each episode: its status, time to first frame, stalls, buffered seconds, the
     network type, `availableVideoTracks`, `availableSubtitleTracks` and how many caption
     URLs came;
   - buttons for 2× (`playbackRate`; `preservesPitch` is on by default) and a forced token
     refresh, and the `player-settings` store's `dataSaver` and `pictureInPicture` switches,
     which reach `bufferOptions`, `allowsPictureInPicture` and
     `startsPictureInPictureAutomatically` as the feed will (the real rows are D29's).
   Its words are development words for the owner and never reach a reader.

## Part C — the iOS development build (only with the Apple Developer Program active)

1. **If the account isn't active, stop here.** Record what Expo Go proved; testing goes on
   in Expo Go on the iPhone, and this part runs once the account exists.
2. **The build,** run by the owner, who types the Apple login there:
   - PowerShell: `$env:EAS_NO_VCS=1; npx eas-cli build --profile development --platform ios`
   - Git Bash: `EAS_NO_VCS=1 npx eas-cli build --profile development --platform ios`

   Expect the Apple login and code, a new distribution certificate, the registered iPhone
   in the ad hoc profile, "Set up push notifications" (yes), and capabilities synced to the
   App ID. In the log: the Xcode version (26 or later, Apple's floor since 2026-04-28), no
   "Applying patches" line, and `ExpoVideo` compiled. It takes 15 to 30 minutes of EAS plan
   resources: say so before it starts.
3. **Install** from the build page's QR code; turn on Developer Mode if iOS asks; start
   Metro with `npx expo start` (a development build is the default target); allow Local
   Network when the app asks.
4. **Android's development build is D32a's,** with every prompt's Android checklist.

## Checks

- Tests for `tokens.ts` (batches of at most 10, a request in flight shared, the freshness
  window, `locked` never cached, answers read as untrusted, nothing written to storage,
  clearing), `rules.ts` (roles around an index, rotation, buffers per role with and without
  the data saver, one retry), `measure.ts` (time to first frame, stalls, errors), the pool's
  one-view rule, and the `player-settings` store's defaults and migrate.
- `npm run typecheck`, `npm run lint`, `npm test`. Export iOS, then Android, one at a
  time: `expo-video` is in both, `expo-audio` in neither.
- `rg -n "expo-audio|expo-keep-awake|patch-package|buildFromSource" package.json app.json
  src` finds nothing. Part A's introspection matches step 7.

## iOS checklist (the owner's iPhone)

Steps 1–6 run in Expo Go (`npx expo start --go`; expo-video is in Expo Go). Steps 7–12 need
the development build, because they depend on the config plugin (§ 7.1). The agent reads
the lab and the players over Metro.
1. The lab opens from the probe; a free episode plays from a signed URL; its time to first
   frame shows.
2. Next and Previous: a preloaded episode starts at once (the target is 300 ms, § 5.3;
   record the numbers as development-mode numbers). Twenty swaps, no error.
3. 2× plays faster, voices at their pitch.
4. A forced token refresh makes one `playback` call and playback carries on at the same
   second.
5. A locked episode: with no plan and no unlock, `playback` answers `locked` and nothing
   plays; with the owner's test plan, `member`. Both are right.
6. Airplane mode mid-episode: it stalls, then resumes on reconnect from the same second.
7. Leave the app while playing: it pauses, unless picture-in-picture starts; with it on,
   the episode goes on in the floating window and comes back into the app (§ 7.10, item 5).
8. Unplug the headphones, or turn off Bluetooth ones: it pauses (§ 7.10, item 6).
9. Play a video in another app: ours pauses.
10. With the silent switch on, the episode's sound still plays.
11. The screen stays awake through a whole episode.
12. The launch screen is plain `bg`: no logo, no text.

Record the answers to § 7.10 that this page can give: item 2's fallback (what
`availableSubtitleTracks` lists for a Cloudflare stream); item 3 (in SDK 57 expo-video can't
choose a track or cap the bitrate, so the cap is D29's to settle, likely as a Cloudflare URL
option that `playback` builds; record what `availableVideoTracks` lists); item 1 only if D10
enabled an MP4 for a test video, else v1.1's.

## Android checklist (run in D32a, the Android pass)

1. D32a makes the Android development build; its manifest (`aapt dump permissions`) has no
   `RECORD_AUDIO` and no media-playback service permission, and the splash builds.
2. Steps 1–11 above in the lab on the itel, with `surfaceType="textureView"`.
3. Three pooled players stay within memory on the itel (§ 7.10, item 7):
   `adb -d shell dumpsys meminfo com.talebrim.app` before and after twenty swaps.
4. Picture-in-picture on Android 12 or later.

## Record it

A Decisions entry, "D18 as built": the libraries and versions installed and removed, the
lock's diff, both introspections, the engine's modules, the `player-settings` store and its
defaults, the lab, the answers to § 7.10 item
by item, the measurements, and either the build (its id, the Xcode version, what the iPhone
showed) or "not built: the Apple Developer Program isn't active yet". Note that the README's
"Android goes first if it isn't" gave way to the owner's 2026-12-02 decision. Commit only if
the owner asks. End the report with § Owner reminders' open items, one line each.

Do not:
- build for Android here (D32a), or start any build the owner didn't ask for.
- call `replace()`, give one player to two views, or put a playback URL or token on disk
  or in a log.
- turn on `supportsBackgroundPlayback`, `staysActiveInBackground` or
  `showNowPlayingNotification`: background audio is off in v1 (§ 7.6).
- patch `expo-video`, or install a library the owner didn't approve.
- add an app icon, `usesNonExemptEncryption`, a `submit` section or a production build
  (D34).
- ask for, print, store or commit an Apple ID, a password, a code, a key or a certificate,
  or put a personal email address in a file (both repositories are public).
- build the feed, the rail or the series player (D19, D20).

Sources: architecture § 5.3, § 6.6, § 6.7, § 6.10, § 7.1–§ 7.10, § 8.3, § 8.8, § 8.10,
§ 10.1, § 19.1; design § 10.1, § 12.1; the README ("Who builds what"); prompt
`prompts/28a — iOS setup and the first development build.md`; AGENTS.md ("Development
build", "Running the development build on the owner's phone", Decisions 2026-10-06 to
2026-10-08); Expo's expo-video page for SDK 57,
https://docs.expo.dev/versions/v57.0.0/sdk/video/ (read 2026-12-02); expo-splash-screen
57.0.9's plugin (`getIosSplashConfig`, `getAndroidSplashConfig`); supabase-js 2.116.0's
`fetchWithAuth`.
