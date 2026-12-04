Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D19 — App: the Watch feed, its rail and likes

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 3.3, § 4.1, § 7.2–§ 7.6, § 8.5, § 12.1,
> § 12.2, § 12.5, § 12.7, § 13.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 3.2, § 5.3, § 6.2,
> § 6.3, § 9, § 10.2, § 11.3, § 13), the README's "Who builds what" and the code on the
> `ios` branch that day. Testing follows the owner's decision of 2026-12-02: the iPhone
> first; Android in D32a.
>
> **Reviewed 2026-12-04**, after D18's build (`micro-drama` at `1bc3137`), against the code,
> AGENTS.md ("D18 as built" and the phone notes of 2026-12-04), the canvas's [Watch] board
> (`project/Watch.dc.html` in the README's design canvas), D20, D21 and D23–D25's pages and
> the live project ("Before we Implement the Prompt D19 Go through the Prompt and check if
> there any thing worth changing"). Findings that changed the page:
> - **Nothing can play yet.** The live project (read 2026-12-04) holds one draft series, no
>   episode, no ready video and no active tag; `playback` answers 404; the dashboard's two
>   Cloudflare keys are empty. Precondition 3 was false. So D19 goes first, as D17 and D18
>   did (the first call): the agent makes four test series for the walk-through (D17's
>   way) and answers the app's `playback` calls in memory with Apple's three test streams,
>   over Metro. No app code knows about it, and the checks that need real signed playback
>   wait for D09.
> - **D18's engine as built:** the hook `usePlayerPool()`; the pool's `showItems(items,
>   active)`, `setPlaying()`, `setPlaybackRate()`, `firstFrameRendered()`,
>   `refreshCurrent()` and `PoolItem { key, source, refresh }`; `getPlayback()`,
>   `prefetchPlayback()` and `refreshPlayback()`. Since D18 the pool plays on by itself
>   when the app comes back, if the screen still wants it playing. On iOS a new speed
>   starts a player (`expo-video` sets AVPlayer's `rate`), so speed goes only through
>   `setPlaybackRate()`. A neighbour that has finished preloading showed its first frame
>   in about 200 ms; one still loading took 2–3 s.
> - **Expo Go can't open the project** (SDK 58): every check runs on D18's build (`8635ffdf`).
> - **Tastes are tag ids** (`viewer_profiles.taste_tag_ids`; D17's `SeriesTag.id`; D25), not
>   slugs.
> - **`isFinished()` gets one home:** `lib/video/rules.ts`, made here for
>   `episode_finished`. D21's page named its own `lib/progress/rules.ts` copy; it now reuses
>   this one.
> - **The catalogue sync** refreshes `series.list`, a named series' detail and its
>   episodes, never a feed key: the new episode-1 query joins `staleCatalogKeys()`.
> - **The order holds still** (D21, step 13: "never under the viewer's finger").
> - **The board:** the logline runs to two lines, not one; the geometry is in Part C. One
>   conflict: the board draws the progress track at `body` 25%, while design § 9 and
>   D16's `ProgressBar` use 20%. This page keeps 20% and flags it.
> - **`comments_enabled` is false until D34** (D08's default; D17 parses it), so the rail
>   draws four controls today. The walk-through turns it on in memory to see the fifth.
> - **`expo-haptics` is installed** (D18): the ticks are no longer "if approved".
> - **The head start's hand-over:** the age check's hold on the pool is let go only after
>   Watch holds it. Let go in between, the pool releases its players and the buffer is lost.
> - **D20 extends D19's focus handling** (its step 20: "never a second one"), so the focus
>   handling gets a named hook here. **D23 reuses `formatCount()`.**
> - **A real offline launch can't be seen on a development build** (its JavaScript comes
>   from Metro): the offline state at a start is simulated over Metro, and a real one
>   waits for TestFlight (D34).
> - **Corrected in AGENTS.md:** D18 recorded "NetInfo didn't report Airplane Mode". Its
>   recorder had read the `.cjs` copy of TanStack's `onlineManager`, which only Clerk's
>   bundled query client uses. The app's copy is the `.js` one. Nothing was learned about
>   NetInfo; this page's checks read the app's copy.
> - Smaller: no `material/` frame applies (they draw the read-and-listen app; the canvas
>   draws Watch); `.env.local` already holds every key D19 reads; the report asks the one
>   Git question; the README's D19 rows follow.
>
> Next: "Implement prompt D19."
>
> **Kind: new build work, and adapted.** New: the Watch feed, its overlay and rail, the
> double-tap heart, likes, Share. Adapted: `src/lib/recommend.ts` becomes
> `src/lib/feed/rank.ts`; the tab bar's glass becomes a shared component.
>
> **Why here.** Watch is where the app opens (§ 3.1), and it is the first screen on D18's
> engine. Likes are the first row a viewer writes, and Like is the first caller of
> `requireAccount()`.
>
> **The calls the owner may flip:**
> - **D19 goes before D09, D10 and D12.** The walk-through plays four test series the
>   agent makes and removes. Their episodes play Apple's three public HLS examples, which
>   the agent hands the app as `playback`'s answer, in memory, over Metro. No app code
>   knows about it; it never reaches another phone or a store build. The checks that need
>   `playback` itself (a real signed URL, a real refused segment and its one fresh call)
>   wait for D09. *(Flip: wait for D09's `playback`, Cloudflare and its test videos first.)*
> - **Each card plays its series' episode 1** until D21 brings the resume card. A series
>   is a card only when its episode 1 is live and free in the catalogue (D11's publish
>   checklist requires that). If `playback` still refuses it, that card shows the
>   one-card failure state. *(Flip: show locked series too, with D26's unlock path.)*
> - **No reason line on Watch.** Design § 10.2 draws none, while § 12.1 rule 4 puts reasons
>   "under the title where there is room". The reason still goes to `feed_card_viewed`,
>   and Discover shows reasons (D24). *(Flip: a reason line under the title.)*
> - **A signed thumbnail is cached in memory only** (rule 7; § 6.6), a public poster on
>   disk too; § 6.8 asks for memory-and-disk caching of the feed's placeholder. *(Flip: disk
>   for thumbnails too.)*
> - **Counts round down** ("1,799" reads "1.7K"), so a number is never overstated; screen
>   readers hear the exact number. *(Flip: round to the nearest.)*
> - **A double-tap on a liked episode shows the heart and writes nothing,** and a guest's
>   like isn't applied by itself after the sign-in. *(Flip: apply it once signed in.)*
> - **Comments, Episodes and My List are drawn, with their real tags, and do nothing** until
>   D23, D20 and D22 (the README). Comments is hidden while `comments_enabled` is false.
>   *(Flip: hide all three until then.)*
> - **The progress track is `body` 20%** (design § 9 and D16's `ProgressBar`), not the
>   board's 25%. *(Flip: 25% over video.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D18 is done:** the pool, the playback client, the `player-settings` store and the lab,
   proven on the iPhone's development build (committed and pushed on 2026-12-04,
   `1bc3137`).
2. **D04 and D08 are live:** `episode_likes` (own rows, a live episode only) and
   `like_count` in `episodes_catalog`; D08's `comment_count`; `reader_config()` returns
   `comments_enabled` (D17 parses it).
3. **The iPhone runs D18's development build** (`8635ffdf`) and reaches Metro (AGENTS.md
   § Running the development build on the phones).
4. **The owner said yes to the test data** (owner task 1).

If any is false, say which and stop.

**Needed only for the checks that need `playback` itself:** D09's `playback` live (read its
"as built" entry), and a series with real videos (D12's, or D09's test series). Without
them those checks wait, and everything else goes on.

## Owner tasks for this prompt

Never type a password or code into the chat. `.env.local` already holds every key D19
reads (checked 2026-12-04: Supabase's URL and anon key, Clerk's publishable key, PostHog's
key and host, RevenueCat's two keys, the developer address). The agent's scripts read the
dashboard's `.env` in their own process (the service key, Clerk's secret key) and print
none of it.

**1 · Your yes, in the chat** — *one reply, before the walk-through.* With it, the agent:
- publishes four test series on the live project for the test (flat-colour test posters,
  test tags, episodes 1 to 3 with test video rows, like and comment counts on one
  episode), D17's way, and removes every row and file afterwards;
- answers the app's `playback` calls in memory with Apple's three test streams, and forces
  one card's failure the same way;
- signs the iPhone out to a guest, signs reader B in through the app's own sign-in, and
  puts your everyday account back by a one-time sign-in link, as in D17 and D18, with New
  chapter alerts on again;
- turns comments on in the app's memory for a moment, to see the Comments control.

Reply: **"yes, run the test"**.

**2 · Your hands, during the walk-through** — *about 20 minutes, in a few messages.* The agent
drives everything else from the PC.
1. **Gestures** (only fingers test them): swipe up and down, tap, double-tap, press and
   hold, drag the progress line.
2. **VoiceOver** on, then off: Settings › Accessibility › VoiceOver.
3. **Reduce Motion** on, then off: Settings › Accessibility › Motion › Reduce Motion. Close
   Talebrim fully and reopen it after each change (it reads the setting at launch), then
   tap the PC under Development servers; the agent reconnects.
4. **The largest text:** Settings › Accessibility › Per-App Settings › Talebrim › Larger
   Text, slider fully right. Afterwards back to your own size ("Small", as it was).
5. **Home**, for picture-in-picture; **Airplane Mode** with Wi-Fi off while Watch plays.
6. **Your eyes and ears:** the share sheet, the tab bar over the brightest frame, the
   heart, the sound.

## Part A — the order of the feed (architecture § 12.1)

1. **`git mv src/lib/recommend.ts src/lib/feed/rank.ts`**, and its test to
   `src/lib/feed/__tests__/rank.test.ts`; then rewrite both for series.
   - Inputs: the series (`SeriesRow`: id, title, tags in order through `parseSeriesTags()`,
     `feature_rank`, `published_at`), the viewer's tastes (tag ids, as
     `viewer_profiles.taste_tag_ids` holds them; D25), follows (series ids; D22), history
     (per series: episodes finished, the series finished or not, when last watched; D21)
     and `now`.
   - Finished series are never offered (rule 2).
   - A series' score is the viewer's interest in its tags (tastes, then series finished,
     watched or saved, each fading with time, from `recommend.ts`'s weights), over the
     square root of its tag count. Series with no interest follow, by `feature_rank`
     (lowest first, nulls last), then newest `published_at`, then id, so the order never
     shuffles.
   - Variety: no tag fills more than two of the first five places (rule 3).
   - The reason (rule 4): `taste` ("Because you like {Tag}", the tag's own label) or
     `finished` ("Because you finished {Series}", in `titleCase()`); none otherwise. D24
     builds Picked for You and D20 its end card on the same scores.
   - The weights are starting values (rule 5). Tests for each rule, the order with no
     history, a stable order and both reasons.
2. **`firstEpisodesOptions()`** (*proposed*) in `src/lib/queries/series.ts`: every live
   episode 1 in one request (`episodes_catalog`, `number = 1`, D17's episode columns, at
   most 200 rows), under the key `queryKeys.episodes.first()` (*proposed*), in D17's
   persisted `episodes` root. `staleCatalogKeys()` (`lib/catalog-sync.ts`) adds it for every
   change, since any series' episode 1 can change; its test says so.
3. **`src/hooks/use-feed.ts`** (*proposed*): `seriesListOptions()` and
   `firstEpisodesOptions()`, ranked. A series is a card when its episode 1 is live and its
   catalogue `access` is `free` (call 2). Tastes, follows and history are empty until D25
   (`// TODO(tastes)`), D22 (`// TODO(my-list)`) and D21 (`// TODO(progress)`), and the
   resume card is D21's (rule 1, § 4.9).
   - **The order holds still** (D21 relies on it). It is built when Watch first loads and
     again only from a state's Try again. A catalogue refresh changes the cards' rows in
     place (titles, posters, counts), adds new series after the last card, and drops a
     series that left only if it isn't on screen or next to it.

## Part B — the feed (§ 7.2, § 7.3, § 7.6; design § 10.2)

1. **`src/app/(tabs)/index.tsx`** replaces D16's placeholder and its `TODO(watch)`: a vertical
   `FlatList`, `pagingEnabled`, one card per window height (`getItemLayout`), a small
   render window (`windowSize` 3, one item per batch). A card becomes active when the swipe
   settles (`onMomentumScrollEnd`), and only it plays. The video runs under the status area
   and the floating tab bar (design § 5.1); the overlay keeps clear of
   `useBottomTabBarHeight()`.
2. **The pool follows the active index,** through D18's names. `usePlayerPool()` holds the
   pool, and `showItems(items, active)` gets one `PoolItem` per card:
   - `key`: the episode id;
   - `source`: `{ uri: hlsUrl, contentType: "hls" }` from `getPlayback()`;
   - `refresh`: `refreshPlayback()`.

   The active card and its two neighbours hold the three players, rotated, never
   reloaded. Each of those three cards renders one `VideoView` with
   `snapshot.players[role]` only while `snapshot.keys[role]` is its episode: the role map
   is a permutation, so no player is in two views. Every card shows its picture until its
   own `onFirstFrameRender` (which also calls `firstFrameRendered(player)`), so no black
   frame shows:
   - the signed thumbnail, cached in memory only (`expo-image`, `cachePolicy="memory"`);
   - before its URL comes, the series' public poster (`posterUrl()`), cached as `Cover`
     caches it.

   Once the active card starts, `prefetchPlayback()` asks for the next five cards' URLs
   (§ 7.3).
3. **Focus,** in `src/hooks/use-play-when-focused.ts` (*proposed*; D20 extends it, never a
   second one): `setPlaying()` follows "Watch is focused and the viewer hasn't paused".
   - It pauses on another tab and under a modal (sign-in, later the sheets), and plays on
     from the same second on return.
   - Leaving the app pauses unless picture-in-picture starts (`expo-video`), and D18's pool
     plays on when the app comes back while the screen still wants it.
   - Picture-in-picture is allowed and starts automatically on the active card only
     (`allowsPictureInPicture`, `startsPictureInPictureAutomatically`), from the
     `player-settings` store's `pictureInPicture`; D29 adds its row.
   - The store's `dataSaver` already reaches the pool's buffers (D18).
4. **A head start on first launch** (§ 4.1; design § 10.1): `prepareFirstCard()`
   (*proposed*, in `src/lib/feed/`), called from D17's `age-check.tsx` while it shows. It
   fetches both catalogue queries (`queryClient.fetchQuery`), ranks them, asks
   `getPlayback()` for the first card, holds the pool (`holdPool()`) and calls
   `showItems([first], 0)` without playing, so episode 1 buffers during the check. Its hold
   is let go only after Watch's `usePlayerPool()` holds the pool (`releaseHeadStart()`,
   *proposed*): a hold let go in between releases the players and loses the buffer.
5. **At an episode's end** the chapter card is D20's (`// TODO(auto-advance)`). Until then
   the episode stops on its last frame, and a tap replays it through `replayCurrent()`
   (*proposed*, added to `lib/video/pool.ts`: from the start, playing), never a player
   touched from the screen. `loop` stays off.

## Part C — the overlay (design § 5.3, § 9, § 10.2; the [Watch] board)

The board, at 393 × 852: header controls 16 from each side just under the status area;
the rail 14 from the right edge; the story block 16 from the left and 290 wide (87 clear on
the right for the rail), ending about 22 above the progress line; the rail's last tag about
82 above it; the progress line 16 from each side, 10 above the tab bar. The story block and
the rail are anchored to the bottom, so smaller and larger phones keep these distances. The
caption box above the story block is D29's; D19 leaves its place empty.

1. **Glass.** Move the tab bar's `GlassSurface` to `src/components/ui/glass.tsx`
   (*proposed*): its second and third uses arrive here. `expo-blur` is still required inside
   that one file only, so AGENTS.md's line about where it may be imported moves with it. Add
   `controlGlass` (*proposed*) to `src/theme/colors.ts`: `raised` at 70% for tint, frost and
   fill alike (§ 3.2's ratios assume no help from the blur) and a `body` 18% rim (the
   board's values). On iOS 26 it draws clear Liquid Glass, with a 35% dim over bright
   content (§ 5.3); the owner's XR can't run iOS 26, so only the blur is seen.
2. **The scrims** (§ 5.3) as `videoScrimTop` and `videoScrimBottom` (*proposed*) in
   `src/theme/colors.ts`, the only gradients besides the collage fade and the tab bar's
   sheen: top, 65% to 0 over 130 pt; bottom, 440 pt tall, 0 at the story block's top edge,
   70% where the series title starts, 88% at the screen's foot. With Increase Contrast
   (D16's hook) the bottom one reaches 92%.
3. **The header,** glass, 44: the streak chip's place on the left for a signed-in viewer
   (`// TODO(rewards)`, D28; the board draws a 36-tall glass capsule) and Search on the
   right, which pushes today's `/search` (D24 rebuilds it). No bell: Updates lives in
   Discover.
4. **The story block,** bottom left, every word over the scrim:
   - the series title in Title 1, `champagne` (`titleCase()`). A tap on it opens the
     Episodes sheet: `// TODO(episodes)`, D20;
   - "Episode 1 of {episode_count}" in Subheadline, `body` at 85%, tabular figures;
   - the logline in Subheadline, two lines at most, with "More" at its end. "More" opens
     the synopsis and tags in place, and a tap outside folds them again;
   - the tags as glass chips (32 tall, Footnote 13/500). A tap opens Discover on that
     tag: `// TODO(discover)`, D24;
   - the progress line.
5. **The progress line** (§ 3.3, § 7.4; design § 9): 2 pt `ember` on a `body` 20% track; 4
   pt with a 14 pt `ember` thumb rimmed in `body` while dragging; a 44 pt touch area; drag
   to scrub. It follows the current player's `timeUpdate` (the pool's 0.5 s), with a
   linear tween between updates. Rebuild it from the tag's scrubber (`git show
   reader-v1-final:src/components/player/player-scrubber.tsx`, 239 lines: gesture-handler,
   Reanimated, an adjustable control for screen readers) as
   `src/components/video/progress-scrubber.tsx` (*proposed*); D20 uses it too.
6. **The rail,** `src/components/video/action-rail.tsx` (*proposed*), which D20's series
   player reuses: five glass controls of 52 with a 24 pt `body` icon, 12 apart, top to
   bottom Like, Share, Comments, Episodes, My List, each with its tag 4 beneath (Caption
   12/600, `body` on `bg` at 70%, radius 8, tabular figures). Icons from D16's `ICONS`
   (`like`/`liked`, `share`, `comments`, `episodes`, `addToMyList`/`inMyList`). A toggle
   that is on fills its disc and its icon turns `ink`: Like, a `blush` disc with
   `heart.fill`; My List, a `teal` disc with `checkmark` (D22 wires it). On Android the
   static Material font's `favorite` is an outline (D16): the filled disc carries the
   state there.
7. **Text over video stops at 1.5×** (D16's `OVER_VIDEO_MAX_FONT_SCALE`).
8. **The tab bar now sits over video.** D16 pinned `muted` on 90% `raised` over a white frame
   at 4.31:1, under 4.5:1, and before iOS 26 the bar is a blur under a 40% frost that no test
   can measure. Check it over the brightest frame you can find. If the labels are hard to
   read, show the owner and propose a fix (the bar at 92%, 4.6:1; or the labels in `body` at
   85%, the design's rule for secondary text over video); the owner decides.

## Part D — gestures, motion and screen readers (§ 7.4; design § 6.2, § 6.3)

1. **Gesture Handler** (installed):
   - a tap pauses or plays, with a centred 72 pt glass play button while paused, after
     waiting about 250 ms for a double-tap to fail;
   - a double-tap likes, exclusive with the tap and first;
   - press and hold plays at 2× while held (`setPlaybackRate(2)`, back to 1 on release),
     with a light haptic tick (`expo-haptics`, installed in D18) when 2× starts;
   - a vertical swipe is the list's own;
   - a horizontal drag on the progress line scrubs without taking the swipe (verify the
     thresholds on the phone).
2. **The double-tap heart,** `src/components/video/double-tap-heart.tsx` (*proposed*): one
   `blush` heart where the finger was, growing a little and fading over 400 ms (`like`,
   § 6.2); it never blocks the video. With Reduce Motion it fades in and out without
   growing.
3. **Screen readers:** the card is one element with custom actions "Next story", "Previous
   story", "Play" or "Pause", and "Like" or "Unlike" (§ 7.4's words, for the owner's review);
   D20 and D22 add "Episodes" and "My List" when they wire them. Each rail control has a role
   and a label with its state and exact count (the board: "Like episode 1, 2,431 likes",
   "Share {Title}", "Comments, 86", "Episodes, 1 of 66", "Add {Title} to My List"). A like is
   announced "Liked", an unlike "Like removed" (§ 11.3), through `useAnnounce()`.

## Part E — likes and Share (§ 12.7, § 12.5, § 8.5)

1. **`src/lib/likes.ts`** (*proposed*, pure, tested): the optimistic change to a cached
   `episodes` row's `like_count` (in `episodes.first()` and any `episodes.bySeries()` that
   holds it) and to the viewer's liked set, and its undo; never below 0.
2. **`formatCount()` and `formatCountSpoken()`** (*proposed*) in `src/lib/format.ts`: from 1,
   the number, shortened from 1,000 ("1.7K", "12K", "1.2M"), rounding down; spoken, the
   exact number. At 0 the caller shows its word ("Like", "Comments"). D23 reuses them.
   Tested, with `no-leaks.test.ts`'s bad numbers.
3. **`likedEpisodesOptions(userId, episodeIds)`** (*proposed*, under D17's `likes` root):
   the viewer's own `episode_likes` rows for the feed's episodes, in one request.
4. **`src/hooks/use-episode-like.ts`** (*proposed*), in `src/hooks/use-my-list.ts`'s pattern
   (its announcement goes through `useAnnounce()`, not `AccessibilityInfo` directly):
   - a guest goes through `requireAccount("like")` first;
   - a like upserts the viewer's own row `{ episode_id, series_id }`, ignoring a duplicate
     on the primary key, and never sends `user_id` (it defaults to the caller); an unlike
     deletes it;
   - both change the heart and the cached count at once, with `scope` per episode
     (`like:<episodeId>`), so a quick like and unlike run in order;
   - a refusal (the policy allows a live episode only) puts both back and says "Couldn't
     save your like. Try again." (*proposed*) through `useAnnounce()`;
   - settling refreshes only the viewer's likes, never a catalogue key; other viewers' likes
     arrive with the next catalogue refresh (§ 12.7);
   - a double-tap only ever adds; a light haptic tick on a like.
5. **Share:** React Native's `Share.share` with "{Title} on Talebrim" (*proposed*); the store
   link waits for the listings, `// TODO(store-link)` (D34). No coins for sharing.
6. **The controls wired later:**
   - Comments shows `comment_count` from 1 up, else "Comments". It isn't drawn at all while
     `reader_config()`'s `comments_enabled` is false (design § 10.15), which it is until
     D34.
   - Episodes reads "Episodes"; My List reads "My List" with `plus`.
   - Their presses are `// TODO(comments)` (D23), `// TODO(episodes)` (D20) and
     `// TODO(my-list)` (D22).

## Part F — analytics (§ 13.2)

Ids and fixed words only, each event added to `lib/analytics.ts`'s map:
- `feed_card_viewed { series_id, position, reason }`, once per card per visit (`reason`:
  `taste`, `finished` or `featured`, *proposed* words; D21 adds `resume`);
- `episode_started { series_id, episode_id, number, from: "feed", access }`, where `access` is
  `playback`'s status;
- `episode_finished { …, seconds_watched }`, at 90% or `playToEnd`, whichever is first.
  `FINISHED_AT = 0.9` and `isFinished(positionSeconds, durationSeconds)` (*proposed*) go in
  `lib/video/rules.ts`, their one home; D21's writer reuses them;
- `episode_left_early { …, percent }`, when the viewer swipes on before that;
- `episode_liked { series_id, episode_id, from: "button" | "double_tap" }`;
- `episode_unliked { …, from: "button" }`;
- `share_tapped { series_id }`.

`playback_quality` stays D30's (D18's `// TODO(playback-quality)`).

## The four states (design § 9, § 11)

Each from D16's `StateScreen`, over the card's picture where there is one:
- **loading:** the first card's poster or thumbnail, never a spinner on a blank screen;
- **empty** (no live series): *proposed* "Nothing to watch yet" and "New series are on
  their way.", with "Try again";
- **failed:** "Couldn't load Talebrim." and "Check your connection and try again.", with
  "Try again";
- **offline:** § 11.3's "You're offline" and "Talebrim plays again when you're back online.
  Your list is still here."; it plays again when the connection returns (`useIsOnline()`);
- **one card that fails:** "Couldn't load this episode. Check your connection and try
  again." (§ 11.1), with "Try again" (`refreshCurrent()`); the other cards go on.

## Checks

- Tests for `rank.ts`, `likes.ts`, `formatCount()`, `isFinished()`, `staleCatalogKeys()`
  with the new key, and `use-feed.ts`'s pure parts (cards from the catalogue, the order held
  through a refresh). `npm run typecheck`, `npm run lint`, `npm test`. Export iOS, then
  Android.
- **The originality check** (design § 13), its "Feed overlay" and "Signals" rows: glass
  discs with a name or a real number beneath, filled discs for toggles, the streak chip's
  place, no "Watch Full Series" button, no "Join membership", no "Hot", no invented count.
  The owner compares with the research screenshots, which stay out of the repositories.

## iOS checklist (the owner's iPhone, on D18's development build)

**How it runs.** The agent starts Metro, makes the test data, and drives the app over
Metro's inspector (AGENTS.md, "Learned on 2026-12-04"). It installs a recorder before each
batch of the owner's steps, and asks only for what needs hands, in as few messages as it
can. Numbers are development-mode numbers, on Apple's stand-in streams and the owner's
Wi-Fi.
- **The test data:** four published test series, D17's way (AGENTS.md, "D17 as built",
  "Test data"):
  - flat-colour WebP test posters (never art);
  - three active test tags shared between them, so chips and the variety rule show;
  - `feature_rank` set on two;
  - episodes 1 (free) to 3 (locked), each with a `ready` video row with a fake id;
  - `episode_like_counts` at 1,799 and `episode_comment_counts` at 86 on one episode 1, to
    see "1.7K" and "86".

  Afterwards no series, episode, video, tag, link, poster file, stats, alert, count, like
  or activity row remains, and the live counts match the start.
- **The stand-in:** `supabase.functions` makes a new client on every access, so the probe
  wraps `FunctionsClient.prototype.invoke` for the name `playback` only. It answers D09's
  shape: `{ episodes: [{ episode_id, status: "free", hls_url, thumbnail_url: null,
  caption_urls: {}, expires_at }] }`, with one of Apple's three examples per series. For
  step 13 it answers one card with a 401. The original is put back at the end, or by any
  reload.
- **Reading the connection:** the app's `onlineManager` is TanStack's `.js` copy (through
  `@tanstack/react-query`). The `.cjs` copy belongs to Clerk's own query client and never
  hears NetInfo.

1. Watch opens on the first card, playing at once with sound. On a first launch (the device
   store's `askAgeCheckAgain()` over Metro, as the probe's button does, then "I'm 18 or
   older" pressed through its own `onPress`), it was buffering during the age check: record
   the time from the press to the first frame (the target is 2.5 s, § 19.1).
2. Twenty swipes, up and down (the owner): each card's first frame comes at once once
   preloaded (target 300 ms), no black frame, never two sounds (the recorder: one unmuted
   player).
3. Tap: paused, with the play button; tap: playing. Double-tap: a heart where the finger
   was, the Like disc fills `blush`, the count rises by one. Double-tap again: a heart, and
   no second row. The rail's Like: unliked. Hold: 2×, with the tick.
4. As a guest, Like or a double-tap opens the sign-in modal (`signin_prompt_shown`, `like`);
   after signing in (reader B), back on the same card.
5. `episode_likes` rows come and go in the database; with the network off, a like rolls
   back and the announcement is made (the recorder wraps `announceForAccessibility`).
6. Share opens the system's share sheet with the series' title (the owner).
7. "More" opens the synopsis and tags; a tap outside folds them.
8. Leaving the app starts picture-in-picture (the owner); back in the app, the card plays
   on.
9. Another tab pauses the card; coming back, it plays on from the same second.
10. VoiceOver (the owner): the card's actions work, each rail control reads its name, state
    and count, and "Liked" and "Like removed" are heard.
11. Reduce Motion: the heart fades without growing. Largest text: the words over the video
    stop at 1.5×, and nothing runs into the rail.
12. The tab bar over the brightest frame (Part C, step 8): readable, or shown to the owner.
13. The states:
    - Airplane Mode with Wi-Fi off while Watch plays (the owner): the offline state, and
      play again on return;
    - the offline state at a start, simulated over Metro (the app's `onlineManager` set
      offline and the cached catalogue taken out of memory, then put back). A real offline
      launch waits for a TestFlight build (D34): a development build loads its JavaScript
      from Metro;
    - one card's failure (a refused token, from the stand-in);
    - the empty and failed feeds (the query's data set over Metro, in memory only, then
      put back).
14. The Comments control, with `comments_enabled` set on in memory: "86" on the test
    episode, "Comments" on the others; gone again when set back.
15. Put back: reader B signed out, the owner's everyday account in by a one-time sign-in
    link, New chapter alerts on, one `ios` row in `push_tokens`, the player settings at
    their defaults, every recorder and the stand-in removed, the test data gone.

**With D09 live** (else at D20's start, or when D09 lands): a free episode 1 plays from its
signed URL; a refused segment gets one fresh `playback` call and plays on from the same
second; a card `playback` refuses shows the one-card failure, the other cards going on.

## Android checklist (run in D32a, the Android pass)

1. Steps 1–7 and 9–14 on the itel.
2. Feed scrolling with `surfaceType="textureView"` (§ 7.10, item 4): twenty swipes without
   a stutter; `adb -d shell dumpsys gfxinfo com.talebrim.app` for dropped frames.
3. Picture-in-picture on Android 12 or later.
4. The tab bar's labels over the brightest frame, on the 90% fill; the liked heart's outline
   on its filled disc.

## Record it

A Decisions entry, "D19 as built": the ranking's rules and weights, the feed and the pool's
binding, the order held still, the head start, the overlay against the board, the glass
moved and the AGENTS.md line about `expo-blur` updated, the gestures, likes, Share, the
events, the states, what the tab bar measured over video, the first-frame numbers, the test
data made and removed, what was seen on the iPhone, what was simulated over Metro and what
wasn't seen. List every new string as copy for the owner. The report asks the one Git
question (AGENTS.md § Committing and pushing to GitHub) and ends with § Owner reminders'
open items, one line each.

Do not:
- write any table but the viewer's own `episode_likes`, or send `user_id`.
- show a number that isn't real, a count below 1, or a "Hot", "Trending" or "New" badge on
  the feed (§ 12.2).
- put a word on the bare picture: every word sits on a backing of 70% or more (design
  § 5.3).
- build the chapter card, the Episodes or Comments sheets, My List, the streak chip, the
  taste card or the resume card.
- persist or log a playback URL, or cache a signed thumbnail on disk.
- mount one player in two views, let a preloaded player be heard, or set a player's speed
  or source from a screen (the pool does: `setPlaybackRate()`, `replayCurrent()`).
- put the stand-in, a test series id or Apple's addresses in the app's code: they live in
  the walk-through's probes, in the scratchpad.
- publish, change or leave test data without the owner's yes (owner task 1).
- give a Pressable both a `className` and a `style` function, or add an ember action:
  Watch's ember is its progress line and the tab bar's circle.

Sources: architecture § 3.2, § 3.3, § 4.1, § 5.3, § 7.2–§ 7.6, § 8.5, § 8.6, § 12.1, § 12.2,
§ 12.5, § 12.7, § 13.2, § 19.1; design § 3.2, § 5.1, § 5.3, § 6.2, § 6.3, § 7, § 9, § 10.2,
§ 10.15, § 11, § 13; the canvas's [Watch] board (`project/Watch.dc.html`, the README's
canvas link, read 2026-12-04); the README ("Who builds what"); AGENTS.md (§ Accessibility,
the Pressable rule, "D17 as built", "D18 as built", "Learned on 2026-12-04");
`docs/AGENTS-READER-V1.md` (Decisions — 2026-10-08, "Picked for You as built"; 2026-10-07,
"Liquid Glass tab bar"); `src/lib/recommend.ts`, `src/hooks/use-my-list.ts`,
`src/components/nav/tab-bar.tsx`, `src/lib/catalog-sync.ts`, `src/lib/video/`; D20's and D21's
pages (the focus hook, `isFinished()`, the held order); Expo's expo-video page for SDK 57,
https://docs.expo.dev/versions/v57.0.0/sdk/video/ (read 2026-12-02).
