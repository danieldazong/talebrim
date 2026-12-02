Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D19 — App: the Watch feed, its rail and likes

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 3.3, § 4.1, § 7.2–§ 7.6, § 8.5, § 12.1,
> § 12.2, § 12.5, § 12.7, § 13.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 3.2, § 5.3, § 6.2,
> § 6.3, § 9, § 10.2, § 11.3, § 13), the README's "Who builds what" and the code on the
> `ios` branch that day. Testing follows the owner's decision of 2026-12-02: the iPhone
> first; Android in D32a. Review it against the code and AGENTS.md before building ("Review
> prompt D19 against the code and AGENTS.md, and revise it."), then stop.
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
> - **Each card plays its series' episode 1** until D21 brings the resume card; a series
>   whose episode 1 `playback` won't open for this viewer is left out of the feed. *(Flip:
>   show it, with D26's unlock path.)*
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
>   D23, D20 and D22 (the README). *(Flip: hide them until then.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D18 is done:** the pool, the playback client and the lab, proven at least in Expo Go
   on the iPhone.
2. **D04 is live:** `episode_likes` (own rows, a live episode only) and `like_count` in
   `episodes_catalog`; and D08's `comment_count`. Read D08's entry for whether
   `reader_config()` returns `comments_enabled`.
3. **At least three series are live,** each with a poster, tags and a free episode 1 with a
   ready video, so the feed can be swiped.
4. **The iPhone has the iOS development build** (D18, Part C), or the checks below run in
   Expo Go except the one marked for the build.

If any is false, say which and stop.

## Part A — the order of the feed (architecture § 12.1)

1. **`git mv src/lib/recommend.ts src/lib/feed/rank.ts`**, and its test to
   `src/lib/feed/__tests__/rank.test.ts`; then rewrite both for series.
   - Inputs: the series (id, title, tags in order, `feature_rank`, `published_at`), the
     viewer's tastes (tag slugs), follows, history (per series: episodes finished, the
     series finished or not, when last watched) and `now`.
   - Finished series are never offered (rule 2).
   - A series' score is the viewer's interest in its tags (tastes, then series finished,
     watched or saved, each fading with time, from `recommend.ts`'s weights), over the
     square root of its tag count. Series with no interest follow, by `feature_rank`
     (lowest first, nulls last), then newest `published_at`, then id, so the order never
     shuffles.
   - Variety: no tag fills more than two of the first five places (rule 3).
   - The reason (rule 4): `taste` ("Because you like {Tag}", the tag's own label) or
     `finished` ("Because you finished {Series}", in `titleCase()`); none otherwise. D24
     builds Picked for You on the same scores.
   - The weights are starting values (rule 5). Tests for each rule, the order with no
     history, a stable order and both reasons.
2. **`src/hooks/use-feed.ts`** (*proposed*): `seriesListOptions()` (D17), the series' first
   episodes in one request (`firstEpisodesOptions(seriesIds)`, *proposed*, under D17's
   `episodes` root: `episodes_catalog` rows numbered 1, with `like_count` and
   `comment_count`), ranked. Tastes, follows and history are empty until D25
   (`// TODO(tastes)`), D22 (`// TODO(my-list)`) and D21 (`// TODO(progress)`), and the
   resume card is D21's (rule 1, § 4.9). A series with no live episode 1 isn't a card.

## Part B — the feed (§ 7.2, § 7.3, § 7.6; design § 10.2)

1. **`src/app/(tabs)/index.tsx`** replaces D16's placeholder and its `TODO(watch)`: a vertical `FlatList`,
   `pagingEnabled`, one card per window height (`getItemLayout`), a small render window
   (`windowSize` 3, one item per batch). A card becomes active when the swipe settles
   (`onMomentumScrollEnd`), and only it plays. The video runs under the status area and the
   floating tab bar (design § 5.1); the overlay keeps clear of `useBottomTabBarHeight()`.
2. **The pool follows the active index:** the active card and its two neighbours hold
   D18's three players, rotated, never reloaded; every other card shows its thumbnail
   (`expo-image`), which stays until `onFirstFrameRender`, so no black frame shows. A signed
   thumbnail is cached in memory only (`cachePolicy="memory"`); before its URL comes, the
   series' public poster stands in, cached as `Cover` caches it. Once the active card
   starts, `prefetchPlayback()` asks for the next five cards' URLs (§ 7.3).
3. **Pause** on another tab, under a modal, and on leaving the app unless picture-in-picture
   starts (`allowsPictureInPicture` and `startsPictureInPictureAutomatically` on the active
   card, from D18's `player-settings` store, on by default; D29 adds its row); play on from
   the same second. The store's `dataSaver` reaches the pool's buffers through D18's rules.
4. **A head start on first launch** (§ 4.1; design § 10.1): while the age check shows, the
   first card's URL is fetched and its player loaded (`prepareFirstCard()`, *proposed*, in
   `src/lib/feed/`, called from D17's `age-check.tsx`), so episode 1 buffers during the
   check.
5. **At an episode's end** the chapter card is D20's (`// TODO(auto-advance)`). Until then
   the episode stops on its last frame and a tap replays it; `loop` stays off.

## Part C — the overlay (design § 5.3, § 9, § 10.2)

1. **Glass.** Move the tab bar's `GlassSurface` to `src/components/ui/glass.tsx`
   (*proposed*): its second and third uses arrive here. `expo-blur` is still required inside
   that one file only, so AGENTS.md's line about where it may be imported moves with it. Add
   `controlGlass` (*proposed*) to `src/theme/colors.ts`: `raised` at 70% for tint, frost and
   fill alike (§ 3.2's ratios assume no help from the blur) and a `body` 18% rim. On iOS 26
   it draws clear Liquid Glass, with a 35% dim over bright content (§ 5.3).
2. **The scrims** (§ 5.3) as `videoScrimTop` and `videoScrimBottom` (*proposed*) in
   `src/theme/colors.ts`, the only gradients besides the collage fade and the tab bar's
   sheen: top, 65% to 0 over 130 pt; bottom, 440 pt tall, 0 at the story block's top edge,
   70% where the series title starts, 88% at the screen's foot. With Increase Contrast
   (D16's hook) the bottom one reaches 92%.
3. **The header,** glass, 44: the streak chip's place for a signed-in viewer
   (`// TODO(rewards)`, D28) and Search, which pushes today's `/search` (D24 rebuilds it).
   No bell: Updates lives in Discover.
4. **The story block,** bottom left, every word over the scrim: the series title in Title 1
   (`titleCase()`); "Episode 1 of {episode_count}" in Subheadline, `body` at 85%; the
   logline on one line, whose "More" opens the synopsis and tags in place, folded again by a
   tap outside; the tags as glass chips (a tap opens Discover on that tag:
   `// TODO(discover)`, D24); and the progress line. A tap on the title opens the Episodes
   sheet: `// TODO(episodes)`, D20.
5. **The progress line** (§ 3.3, § 7.4; design § 9): 2 pt `ember` on a `body` 20% track; 4
   pt with a 14 pt `ember` thumb rimmed in `body` while dragging; a 44 pt touch area; drag
   to scrub. Rebuild it from the tag's scrubber (`git show reader-v1-final:src/components/
   player/player-scrubber.tsx`: gesture-handler, Reanimated, an adjustable control for
   screen readers) as `src/components/video/progress-scrubber.tsx` (*proposed*); D20 uses
   it too.
6. **The rail,** `src/components/video/action-rail.tsx` (*proposed*), which D20's series
   player reuses: five glass controls of 52 with a 24 pt `body` icon, 12 apart, top to
   bottom Like, Share, Comments, Episodes, My List, each with its tag beneath (Caption
   12/600, `body` on `bg` at 70%, radius 8). Icons from D16's `ICONS`. A toggle that is on
   fills its disc and its icon turns `ink`: Like, a `blush` disc with `heart.fill`; My List,
   a `teal` disc with `checkmark` (D22 wires it).
7. **Text over video stops at 1.5×** (D16's `OVER_VIDEO_MAX_FONT_SCALE`).
8. **The tab bar now sits over video.** D16 pinned `muted` on 90% `raised` over a white frame
   at 4.31:1, under 4.5:1, and before iOS 26 the bar is a blur under a 40% frost that no test
   can measure. Check it over the brightest frame you can find. If the labels are hard to
   read, show the owner and propose a fix (the bar at 92%, 4.6:1; or the labels in `body` at
   85%, the design's rule for secondary text over video); the owner decides.

## Part D — gestures, motion and screen readers (§ 7.4; design § 6.2, § 6.3)

1. **Gesture Handler** (installed): a tap pauses or plays, with a centred 72 pt glass play
   button while paused, after waiting about 250 ms for a double-tap to fail; a double-tap
   likes, exclusive with the tap and first; press and hold plays at 2× while held, with a
   light haptic tick when 2× starts if `expo-haptics` was approved; a vertical swipe is the
   list's own; a horizontal drag on the progress line scrubs without taking the swipe
   (verify the thresholds on the phone).
2. **The double-tap heart,** `src/components/video/double-tap-heart.tsx` (*proposed*): one
   `blush` heart where the finger was, growing a little and fading over 400 ms (`like`,
   § 6.2); it never blocks the video. With Reduce Motion it fades in and out without
   growing.
3. **Screen readers:** the card is one element with custom actions "Next story", "Previous
   story", "Play" or "Pause", and "Like" or "Unlike" (§ 7.4's words, for the owner's review);
   D20 and D22 add "Episodes" and "My List" when they wire them. Each rail control has a role
   and a label with its state and exact count. A like is announced "Liked", an unlike "Like
   removed" (§ 11.3), through `useAnnounce()`.

## Part E — likes and Share (§ 12.7, § 12.5, § 8.5)

1. **`src/lib/likes.ts`** (*proposed*, pure, tested): the optimistic change to a cached
   `episodes` row's `like_count` and to the viewer's liked set, and its undo; never below 0.
2. **`formatCount()` and `formatCountSpoken()`** (*proposed*) in `src/lib/format.ts`: from 1,
   the number, shortened from 1,000 ("1.7K", "12K", "1.2M"), rounding down; spoken, the
   exact number. At 0 the caller shows its word ("Like", "Comments"). D23 reuses them.
   Tested.
3. **`likedEpisodesOptions(userId, episodeIds)`** (*proposed*, under D17's `likes` root):
   the viewer's own `episode_likes` rows for the feed's episodes, in one request.
4. **`src/hooks/use-episode-like.ts`** (*proposed*), in `src/hooks/use-my-list.ts`'s pattern:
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
   - a double-tap only ever adds; a light haptic tick on a like, if approved.
5. **Share:** React Native's `Share.share` with "{Title} on Talebrim" (*proposed*); the store
   link waits for the listings, `// TODO(store-link)` (D34). No coins for sharing.
6. **The controls wired later:** Comments shows `comment_count` from 1 up, else "Comments",
   and isn't drawn when comments are off (if `reader_config()` has `comments_enabled`;
   design § 10.15); Episodes reads "Episodes"; My List reads "My List" with `plus`. Their
   presses are `// TODO(comments)` (D23), `// TODO(episodes)` (D20) and `// TODO(my-list)`
   (D22).

## Part F — analytics (§ 13.2)

Ids and fixed words only: `feed_card_viewed { series_id, position, reason }` once per card
per visit (`reason`: `taste`, `finished` or `featured`, *proposed* words); `episode_started
{ series_id, episode_id, number, from: "feed", access }`; `episode_finished { …,
seconds_watched }` at 90% or `playToEnd`, whichever is first (`isFinished()` in
`lib/video/rules.ts`, which D21's writer reuses); `episode_left_early { …, percent }` when
the viewer swipes on before that; `episode_liked { series_id, episode_id, from: "button" |
"double_tap" }`; `episode_unliked { …, from: "button" }`; `share_tapped { series_id }`.

## The four states (design § 9, § 11)

Each from D16's `StateScreen`, over the card's thumbnail where there is one:
- **loading:** the first card's poster or thumbnail, never a spinner on a blank screen;
- **empty** (no live series): *proposed* "Nothing to watch yet" and "New series are on
  their way.", with "Try again";
- **failed:** "Couldn't load Talebrim." and "Check your connection and try again.", with
  "Try again";
- **offline:** § 11.3's "You're offline" and "Talebrim plays again when you're back online.
  Your list is still here."; it plays again when the connection returns;
- **one card that fails:** "Couldn't load this episode. Check your connection and try
  again." (§ 11.1), with "Try again"; the other cards go on.

## Checks

- Tests for `rank.ts`, `likes.ts`, `formatCount()`, `isFinished()` and `use-feed.ts`'s pure
  parts. `npm run typecheck`, `npm run lint`, `npm test`. Export iOS, then Android.
- **The originality check** (design § 13), its "Feed overlay" and "Signals" rows: glass
  discs with a name or a real number beneath, filled discs for toggles, the streak chip's
  place, no "Watch Full Series" button, no "Join membership", no "Hot", no invented count.
  The owner compares with the research screenshots, which stay out of the repositories.

## iOS checklist (the owner's iPhone)

On the development build if D18 made one; otherwise in Expo Go, except step 8, which needs
the build. The agent reads the feed, the pool and the cache over Metro.
1. Watch opens on the first card, playing at once with sound. On a first launch it was
   buffering during the age check: record the time from "I'm 18 or older" to the first
   frame (the target is 2.5 s, § 19.1).
2. Twenty swipes, up and down: each card's first frame comes at once (target 300 ms), no
   black frame, never two sounds.
3. Tap: paused, with the play button; tap: playing. Double-tap: a heart where the finger
   was, the Like disc fills `blush`, the count rises by one, "Liked" is heard. Double-tap
   again: a heart, and no second row. The rail's Like: unliked, "Like removed". Hold: 2×.
4. As a guest, Like or a double-tap opens the sign-in modal (`signin_prompt_shown`, `like`);
   after signing in, back on the same card.
5. `episode_likes` rows come and go in the database; with the network off, a like rolls
   back and the announcement is heard.
6. Share opens the system's share sheet with the series' title.
7. "More" opens the synopsis and tags; a tap outside folds them.
8. (Development build) Leaving the app starts picture-in-picture; back in the app, the card
   plays on.
9. Another tab pauses the card; coming back, it plays on from the same second.
10. VoiceOver: the card's actions work, and each rail control reads its name, state and
    count.
11. Reduce Motion: the heart fades without growing. Largest text: the words over the video
    stop at 1.5×, and nothing runs into the rail.
12. The tab bar over the brightest frame (Part C, step 8): readable, or shown to the owner.
13. The states: airplane mode at launch (offline), one card's failure (a refused token,
    forced over Metro), and the empty and failed feeds (the query's data set over Metro, in
    memory only, then put back).

## Android checklist (run in D32a, the Android pass)

1. Steps 1–7 and 9–13 on the itel.
2. Feed scrolling with `surfaceType="textureView"` (§ 7.10, item 4): twenty swipes without
   a stutter; `adb -d shell dumpsys gfxinfo com.talebrim.app` for dropped frames.
3. Picture-in-picture on Android 12 or later.
4. The tab bar's labels over the brightest frame, on the 90% fill.

## Record it

A Decisions entry, "D19 as built": the ranking's rules and weights, the feed and the pool's
binding, the overlay, the glass moved and the AGENTS.md line about `expo-blur` updated, the
gestures, likes, Share, the events, the states, what the tab bar measured over video, the
first-frame numbers, what was seen on the iPhone and what wasn't. List every new string as
copy for the owner. Commit only if the owner asks. End the report with § Owner reminders'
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
- mount one player in two views, or let a preloaded player be heard.
- give a Pressable both a `className` and a `style` function, or add an ember action:
  Watch's ember is its progress line and the tab bar's circle.

Sources: architecture § 3.2, § 3.3, § 4.1, § 5.3, § 7.2–§ 7.6, § 8.5, § 8.6, § 12.1, § 12.2,
§ 12.5, § 12.7, § 13.2, § 19.1; design § 3.2, § 5.1, § 5.3, § 6.2, § 6.3, § 7, § 9, § 10.2,
§ 10.15, § 11, § 13; the README ("Who builds what"); AGENTS.md (§ Accessibility, the
Pressable rule, "Picked for You as built", "Liquid Glass tab bar"); `src/lib/recommend.ts`,
`src/hooks/use-my-list.ts`, `src/components/nav/tab-bar.tsx`; Expo's expo-video page for
SDK 57, https://docs.expo.dev/versions/v57.0.0/sdk/video/ (read 2026-12-02).
