Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D29 — App: settings, the data saver and captions

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 3.3, § 4.2, § 6.6, § 6.7, § 6.10, § 6.12,
> § 7.3, § 7.6, § 7.7, § 7.10, § 8.4, § 8.8, § 13.1, § 15.3), `docs/MICRO-DRAMA-DESIGN.md`
> (§ 3.2, § 4.2, § 4.3, § 8, § 9, § 10.2, § 10.3, § 10.12, § 11.3, § 13), Expo's
> `expo-video` page for SDK 57 (read 2026-12-02) and the code on the `ios` branch that
> day. Review it against the code and AGENTS.md before building ("Review prompt D29
> against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work, app.** The `player-settings` store, the Settings screen, the
> caption layer drawn from WebVTT, and the data saver, picture-in-picture and autoplay as
> settings. Part B, a small change to the `playback` function in the dashboard
> repository, runs only if D18 found that the quality cap needs it.
>
> **Why here.** Captions need the player (D18 to D20) and the caption URLs D18 passes
> through. Settings links to D22's alerts sheet, D23's comment name and blocked accounts,
> and D25's tastes. D30 reads the data saver into `playback_quality`.
>
> **The calls the owner may flip:**
> - **One home per setting** (architecture § 3.2, as revised on 2026-12-02 to follow
>   design § 10.12). Settings holds Playback and Captions only, behind Profile's two rows
>   of those names. Notifications, Your tastes, Comment name, Blocked accounts and Usage
>   analytics live on Profile alone, where D22, D23 and D25 put them. *(Flip: Settings
>   repeats every setting, with Profile's rows as ways in.)*
> - **The defaults:** autoplay next on (§ 4.2), captions on at medium (§ 7.7, design § 8),
>   picture-in-picture on (§ 7.6), and **the data saver off**, since no document gives
>   its default. *(Flip: the data saver on by default.)*
> - **The caption language is the phone's when the episode has captions in it, otherwise
>   English** (architecture § 7.7). *(Flip: always the app's language, English in v1, as
>   design § 8 puts it.)*
> - **Captions grow with the phone's text size, to 200%** (design § 4.3 counts captions as
>   content text), and the box grows rather than cut a word, even past design § 8's two
>   lines. *(Flip: captions stop at 1.5×, as controls over video do.)*
> - **No analytics event for settings:** § 13.2 lists none, and D30's `playback_quality`
>   carries `data_saver`. *(Flip: one `setting_changed` event, a proposed name, with the
>   setting and its new value, to see how many viewers turn captions off.)*
> - **A guest sees every row.** The account rows (new episode alerts, comment name,
>   blocked accounts) open the sign-in sheet through `requireAccount()`. *(Flip: hide them
>   from guests.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D28 is done**, and before it: D18's player pool, with each episode's `caption_urls`
   passed through from `playback` and its `bufferOptions` per role; D19's and D20's
   overlays (the captions toggle and More, with their markers if any); D22's alerts
   sheet; D23's comment name and blocked accounts screens; D25's `/tastes` and Profile.
2. **D18 recorded architecture § 7.10's findings** in AGENTS.md: item 2 (the caption
   layer's sync, and whether `availableSubtitleTracks` lists Cloudflare's captions), item
   3 (how quality is capped) and item 5 (picture-in-picture on iOS). D10 recorded
   whether Cloudflare lists captions in the HLS manifest.
3. **A live test series** (D12, owner task 1): English captions on at least one episode,
   a second language on one if possible, and one episode with none.
4. **The iPhone runs the app over Metro.** Captions, the data saver, autoplay and the
   Settings screen run in Expo Go on the iPhone; **picture-in-picture needs D18's iOS
   development build**, with `supportsPictureInPicture: true` in `app.json`'s `expo-video`
   entry. If that option is missing, this page needs a new development build: say so,
   and wait for the owner's yes. Android is tested later, in D32a.
5. **If D18's quality lever is the `playback` function**, the owner's yes for Part B.

If any is false, say which and stop.

## Owner tasks for this prompt

**1 · Captions for the test series** (talebrim.com → Series → Episodes, built by D12) —
*blocks the caption checks; minutes.* One episode with English captions you have read,
one with a second language if you want the language rule tested, and one with none.

## Part A — the app

1. **Re-audit this page against the code.** Find what D16 to D28 left:
   - whether `src/store/player-settings-store.ts` exists (an earlier prompt may have made
     it for the captions toggle, autoplay or the buffers): extend it, never make a second;
   - how `lib/video/tokens.ts` holds `caption_urls`, and its shape (one URL per language);
   - the active player's `timeUpdateEventInterval`, and D18's `bufferOptions` per role;
   - markers for captions and settings (`TODO(captions)` from D20, `TODO(settings)` from
     D18 and D25): this page replaces both. D20's More menu already switches `dataSaver`,
     whose shorter buffers D18's pool applies at once; the quality cap is D18's
     `TODO(settings)`;
   - how D20's countdown reads autoplay; Profile's rows; D23's and D25's routes.

2. **The `player-settings` store** (architecture § 8.4), in
   `src/store/player-settings-store.ts` with the hook `usePlayerSettingsStore`
   (*proposed* names), built as today's `reader-store.ts` is (retired by D16; read it at
   the `reader-v1-final` tag if it is gone): `persist` over AsyncStorage, the key
   `talebrim.store.player-settings` (*proposed*), `version: 1` and a `migrate`, and
   registered with `store/hydration.ts`, so no episode starts before the viewer's data
   saver and captions are known. Fields (*proposed*): `autoplayNext`, `dataSaver`,
   `captionsOn`, `captionSize` (`small`, `medium`, `large`, `extra_large`) and
   `pictureInPicture`. It belongs to the phone: sign-out and deletion keep it (§ 8.8), so
   `clearUserScopedState()` never touches it.

3. **WebVTT, `src/lib/video/captions.ts`** (*proposed*; pure, no React):
   - `parseWebVtt(text)` → cues sorted by start, `{ start, end, text }`. It handles the
     `WEBVTT` header and a byte-order mark, CRLF, cue identifiers, `hh:mm:ss.ttt` and
     `mm:ss.ttt`, cue settings after the times (ignored), `NOTE`, `STYLE` and `REGION`
     blocks (skipped), tags such as `<v Ada>`, `<i>`, `<b>`, `<c.x>` and timestamps inside
     a cue (removed), and the entities `&amp;`, `&lt;`, `&gt;`, `&nbsp;`, `&lrm;` and
     `&rlm;` (decoded). Line breaks inside a cue stay. A malformed cue is skipped; the
     parser never throws.
   - `cuesAt(cues, seconds)` → the cues on screen at that moment, overlapping ones
     included, in order, by a binary search (a long episode has hundreds).
   - `pickCaptionLanguage(available, phoneLanguage)` → the phone's language when the
     episode has it (`pt-BR` matching `pt`), else English, else none.
   - `CAPTION_SIZE` (*proposed*): small 18, medium 20, large 24, extra large 28 pt, with
     design § 4.2's line heights (26 at medium).

4. **Captions data, `src/lib/queries/captions.ts`** (*proposed*):
   `captionCuesOptions(episodeId, language, url)`, keyed by the episode and the language,
   **never by the URL**, which is a signed credential (architecture § 6.6; rule 7 of
   § 15.4). Its root, `captions` (*proposed*), joins `NEVER_PERSISTED`. It fetches the
   file from the URL `playback` gave, parses it and keeps the cues in memory. A 401 or
   403 asks D18's tokens module for one fresh grant, then gives up quietly (§ 6.6, item
   5). Fetch for the active episode and the preloaded next one, never further ahead.

5. **The caption layer**, `components/video/caption-layer.tsx` (*proposed*, beside D18's
   player parts), over the active card on Watch and in the series player (design § 8):
   - `body` text in Inter SemiBold on a `bg` box at 70%, radius 8, centred, above the
     story block and clear of the rail, at `CAPTION_SIZE[captionSize]`, with
     `maxFontSizeMultiplier={2}`; a long cue makes the box taller, and is never cut;
   - its place follows the story block's measured top (`onLayout`) and moves only between
     cues, never during one;
   - **sync** through the active player's `timeUpdate`, with `timeUpdateEventInterval` at
     0.1 s or less while captions show (preloaded players keep D18's value); it redraws
     only when the cues on screen change, and a seek or a scrub updates it at once;
   - hidden from screen readers (`accessibilityElementsHidden` and
     `importantForAccessibility="no-hide-descendants"`): a screen reader user hears the
     dialogue, and reading every cue aloud would talk over it;
   - no fade and no motion;
   - nothing drawn when captions are off, when the episode has none, or when its file
     failed: the episode plays on, with no error card;
   - **picture-in-picture shows only the video**, so this layer can't follow it there. If
     D18 found Cloudflare's captions among `availableSubtitleTracks` (§ 7.10, item 2),
     set the player's own `subtitleTrack` to the same language on
     `onPictureInPictureStart`, and back to none on `onPictureInPictureStop`. If it
     didn't, captions are missing in picture-in-picture: say so in the report.

6. **The captions toggle** on the overlays (§ 3.3; design § 10.3), replacing D19's and
   D20's marker: it switches `captionsOn`, and its icon turns `teal` when on (design § 9,
   "Glass control"). For an episode without captions (`has_captions` false) it is
   disabled and says "Captions not available for this episode" (*proposed*); otherwise
   "Captions, on" or "Captions, off".

7. **The data saver** (§ 6.10; design § 11.3: "Data saver", "Plays at lower quality and
   buffers less ahead, to use less mobile data."):
   - **Buffers:** D18's pool gets shorter `bufferOptions` (always a whole object, never
     one field): about half D18's forward buffer for the active player, and about 2
     seconds for preloaded cards (*proposed* numbers, measured below).
   - **Quality**, by the lever D18 recorded. Expo's SDK 57 page makes `videoTrack`
     read-only and documents no bitrate or resolution cap, so the app can't pick a track
     itself. If the lever is a vendor URL option (Cloudflare's `clientBandwidthHint` on
     the manifest, to verify), only `playback` may build it (§ 6.12): Part B. The app then
     asks for saver grants, and switching the saver drops the cached grants.
   - It applies from the next episode; the one playing keeps its source.
   - The series player's More carries the same switch (§ 3.3; design § 10.3), on the
     same store.

8. **Picture-in-picture** (§ 7.6), D18's iOS development build only: the setting sets
   `allowsPictureInPicture` and `startsPictureInPictureAutomatically` on the active
   `VideoView`; off, leaving the app pauses the episode. Hide the row where
   picture-in-picture can't start by itself: Android below 12
   (`startsPictureInPictureAutomatically` is Android 12 and later, and iOS), and wherever
   `expo-video` reports no support (find its check in the SDK 57 API at review).

9. **Autoplay next** (§ 4.2): D20's chapter card reads `autoplayNext`; off, it shows
   Replay and Next instead of the countdown. Check D20 does; wire it if D20 left a marker.

10. **The Settings screen, `src/app/settings.tsx`** (architecture § 8.2), pushed over the
    tabs. Its rows are the list rows Profile uses (`SettingsRow` and `SettingsGroup`
    today; design § 9, "List row"), in sentence case, with no ember action. Two groups,
    in architecture § 3.2's order (headings and lines *proposed* unless a source is
    given); the groups after them in this list are Profile's rows (step 11), built here
    only if the flip above is taken:
    - **Playback:** Autoplay next episode (a switch; "Plays the next episode after a
      short countdown."), Data saver (a switch; design § 11.3's line), Picture-in-picture
      (a switch; "Keeps the episode playing in a small window when you leave Talebrim.");
    - **Captions:** Captions (a switch), then the four sizes as rows with a check (role
      `radio`: Small, Medium, Large, Extra large) and, under them, a caption box at the
      chosen size: "This is how captions look.";
    - **Notifications:** the alerts row in D22's words, opening the alerts sheet
      (`/alerts` with `from: "settings"`, a new `ALERTS_FROM` value, *proposed*);
    - **Your tastes:** opens `/tastes` (D25), with its value in D25's words;
    - **Comments:** Comment name (its value, such as "Ada O.") and Blocked accounts,
      opening D23's screens;
    - **Privacy:** Usage analytics (a switch; today's line "Helps us improve
      Talebrim."), on PostHog's opt-out (`optOutOfAnalytics()`, `optInToAnalytics()`,
      `isAnalyticsOptedOut()`): it belongs to the phone, stays after a sign-out, and is
      the switch the age check's notice points to (§ 15.3).

    `?section=captions` (*proposed*) opens it scrolled to Captions. Guests: as the last
    call at the top says. **States:** only the values wait on the network; a value not
    loaded yet, or failed, shows none, and offline every phone setting still works.

11. **Profile's ways in** (design § 10.12): Playback opens `/settings`, and Captions
    `/settings?section=captions`, each replacing its marker if D25 left one. Usage
    analytics is a switch row on Profile itself (the PostHog opt-out described above), and
    Notifications, Your tastes, Comment name and Blocked accounts stay where D22, D23 and
    D25 put them: one home for each setting.

12. **Accessibility** (AGENTS.md § Accessibility): each switch row is one control (role
    `switch`, as today's `SettingsRow`); the sizes are radios that say which is chosen;
    44 pt targets; rows reflow to 200%; the caption box's pair (`body` on `bg` at 70% over
    a white frame, 6.5:1, design § 3.2) is pinned in `src/lib/__tests__/contrast.test.ts`
    if D16 hasn't pinned it.

## Part B — the dashboard repository, only if D18's lever is `playback`

Read the dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`):
it owns the schema and the functions. Show the owner the change and get a yes before
deploying.
1. `playback` (D09) accepts the data saver in its input (*proposed*: `quality:
   "saver"`) and builds the vendor's lower-quality URL itself. Nothing else changes, and
   the app still receives only a URL (§ 6.12).
2. `deno check`, deploy as D09 did, and prove over HTTP that a saver grant's manifest
   lists only the lower rendition and a normal grant lists them all. Run the dashboard's
   three gates.

## Checks

- **Tests**, with control runs (a parser that keeps tags, a lookup that misses an
  overlap):
  - `src/lib/video/__tests__/captions.test.ts` (*proposed*): a fixture written by hand in
    the shape of a Cloudflare file read from the test episode (never the episode's own
    words: both repositories are public), every case of step 3, overlapping cues, a cue
    at exactly its end time, an empty file and garbage; `pickCaptionLanguage()`;
  - the store's defaults and its `migrate`;
  - `lib/__tests__/query-client.test.ts`: the captions root is never persisted.
- **Android keeps building**, though it is tested later: `npm run typecheck`, `npm run
  lint` and `npm test` pass, and the bundles export, iOS then Android, one at a time, to
  a folder outside the repository.
- **Sync, over Metro on the iPhone** (§ 6.7: "within about 0.1 s"): log each cue change
  with the `currentTime` that showed it, through a temporary development log removed
  before the end. Each cue appears at most 0.15 s after its start (*proposed* bar). If
  the owner has a clip with a visible running clock, a screen recording checks it against
  the picture too. If the layer can't keep sync, stop and report: the fallback is the
  player's own tracks (§ 6.7), which depends on D10's and D18's findings.
- **The data saver, over Metro:** with it off and on, the playing `videoTrack` (its size
  and `peakBitrate`) and how far ahead the next card has buffered (`bufferedPosition`);
  and, if the owner can test on mobile data, the iPhone's Settings → Mobile Data figure
  for Talebrim after ten minutes with each setting.
- **The originality check** (design § 13): the owner puts the Settings screen and the
  caption box beside the research screenshots, which stay outside both repositories.

**iOS checklist — it must pass before this prompt is done** (the owner's iPhone):
- captions on by default, at each size, on Watch and in the series player, in sync, never
  under the rail or the story block; a seek and a scrub; the toggle and its state; an
  episode without captions;
- the data saver on and off: the quality reported over Metro, and the buffer ahead;
- autoplay off: Replay and Next in place of the countdown;
- every Settings row, as a viewer and as a guest, and Profile's two ways in;
- the largest text size, with captions growing and nothing cut; VoiceOver on every row,
  and silent over the captions;
- **on D18's iOS development build only:** picture-in-picture on (leaving the app keeps
  the episode in a window, with captions if step 5's own tracks exist) and off (leaving
  pauses it). Before that build exists, mark it not seen.

**Android checklist (run in D32a, the Android pass):** captions at each size and in
sync; the data saver's quality and buffer; picture-in-picture on Android 12 and later,
and its row hidden below 12; autoplay off; the Settings rows; the largest font size and
TalkBack.

## Record it

A Decisions entry in AGENTS.md, "D29 as built": the sync measured on the iPhone, the data
saver's lever and its numbers, picture-in-picture and what captions do in it, the
store's fields, the *proposed* names kept, the iOS checklist (what was seen, on which
build, and what wasn't), that the Android checklist waits for D32a, and the new words,
listed as copy for the owner to review. The report ends with § Owner reminders' open
items, one line each.

Do not:
- put a vendor's URL option, a caption URL or a token in the app's code, a query key or
  the persisted cache (§ 6.12; rule 7 of § 15.4);
- show the player's own subtitle track and the caption layer at the same time;
- clear the player settings at sign-out, or move them to the account;
- stop or reload a playing episode to apply a setting;
- add a setting the documents don't list (a theme, a default speed);
- set `allowFontScaling={false}` anywhere, or give a `Pressable` both a `className` and a
  `style` function.

Sources: architecture § 3.2, § 3.3, § 4.2, § 6.6, § 6.7, § 6.10, § 6.12, § 7.3, § 7.6,
§ 7.7, § 7.10, § 8.4, § 8.5, § 8.8, § 13.1, § 15.3, § 15.4; design § 3.2, § 4.2, § 4.3,
§ 8, § 9, § 10.2, § 10.3, § 10.12, § 11.3, § 13; Expo, `expo-video` for SDK 57,
https://docs.expo.dev/versions/v57.0.0/sdk/video/ (read 2026-12-02: `videoTrack` is
read-only, no quality cap, `startsPictureInPictureAutomatically` on Android 12+ and iOS,
`onFirstFrameRender` can fire again at a quality switch); Cloudflare, "Use your own
player" (`clientBandwidthHint`),
https://developers.cloudflare.com/stream/viewing-videos/using-own-player/ ; W3C, WebVTT,
https://www.w3.org/TR/webvtt1/ .
