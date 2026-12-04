Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D20 — App: the series player, the Episodes sheet and auto-advance

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 3.3, § 4.2, § 4.3, § 6.6, § 7.2–§ 7.5,
> § 8.2–§ 8.4, § 11.5, § 13.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 5, § 6.1, § 9,
> § 10.2–§ 10.5, § 11.3, § 13, § 15 change 16), react-native-screens 4.26.2 as installed,
> and the code on the `ios` branch that day. Testing order: iPhone first, Android in D32a
> (the owner, 2026-12-02).
>
> **Reviewed 2026-12-04**, after D19's build (`micro-drama` at `1bc3137`, with D19's work in
> the working tree and recorded in AGENTS.md as "D19 as built"), against the code,
> AGENTS.md, the canvas's three boards for this page ([Series player]
> `project/SeriesPlayer.dc.html`, [Chapter card] `project/ChapterCard.dc.html` and
> [Episodes sheet] `project/Episodes.dc.html`, in the README's design canvas), D21–D26's
> and D29's pages, the dashboard's `contact-support` function and the live project ("Before
> we Implement the Prompt D20 Go through the Prompt and check if there any thing worth
> changing"). Findings that changed the page:
> - **Nothing can play yet,** as at D19: the live project (read 2026-12-04) has no
>   published series and no live episode, `playback` answers 404, and the dashboard's two
>   Cloudflare keys are empty. The old owner task (a long, an ongoing and a complete series
>   uploaded through the dashboard) can't be done. So D20 goes before D09, D10 and D12, as
>   D17–D19 did (the first call): the agent makes three test series and answers `playback`
>   in memory over Metro, a locked episode answered locked with no URL, as D09's function
>   will answer it.
> - **The image paths:** the page named no board and described the layout from the design
>   text alone. The three boards above are the layout's source; their geometry is in Parts
>   C–E. No `material/` frame applies (they draw the read-and-listen app).
> - **D18's and D19's parts as built** (AGENTS.md, "D18 as built", "D19 as built"):
>   `lib/video/rules.ts` exists (preloading, `isFinished()`), so Part A adds to it; the
>   `player-settings` store exists with `autoplayNext`, `dataSaver`, `captionsOn`,
>   `captionSize` and `pictureInPicture`, so nothing creates it; the focus handling is
>   `usePlayWhenFocused()`; the picture, its gestures and the overlay are `FeedCardView`'s.
>   **`src/app/series/[id].tsx` was never made or registered:** the old precondition 2 was
>   false, and this page makes it.
> - **Architecture § 8.2 lists both routes:** `series/[id].tsx` (a full-screen modal,
>   `?episode=N`) and `episodes/[seriesId].tsx` (a native form sheet). The page said it
>   listed no route for the sheet.
> - **One pool, one owner.** Watch stays mounted under the full-screen player, and both
>   screens would drive D18's one pool of three players: Watch's focus effect would pause
>   the player's episode, and a card and a page showing one episode would put one player
>   in two views (§ 7.2). The pool gains an owner (Part B).
> - **Speed for one visit needs the pool:** D18 gives each new episode on screen normal
>   speed (a neighbour is set to 1, then paused, since a speed starts an iOS player), and
>   D19's hold sets 1 at its end. The pool now carries the visit's speed (Part B).
> - **The data saver is already live:** D18's pool re-applies its buffers when `dataSaver`
>   changes. More's "Data saver" switches it, and no `TODO(data-saver)` is left; the
>   quality cap stays D18's `TODO(settings)` for D29 (D29's page and the README follow).
> - **The support form's new topics need the dashboard:** `contact-support` keeps its own
>   copy of the topics, refuses any other (400, `invalid_message`) and keeps exactly five
>   context strings. The function changes and is redeployed, with the owner's yes (Part F,
>   owner task 1).
> - **"Report a problem" is for accounts:** `/support` is signed-in only, and § 13.2's
>   sign-in reasons have none for support.
> - **The end card's picks send `from: "end_card"`** (§ 13.2), not `feed`, and the
>   episodes after the first of a visit send `series`.
> - **No SVG library is installed** (`react-native-svg` isn't a dependency): the ring is
>   drawn with views. AGENTS.md's style-exception table named it, and no longer does.
> - **The countdown's clock:** the reader app's fixed `countdownAt()` was never committed
>   (`git log -S` finds nothing); only its record survives (`docs/AGENTS-READER-V1.md`,
>   Decisions — 2026-10-03, "Prompt 23, Part A as built"). It is written fresh here.
> - **`unlocksBySeriesOptions()` keeps its name** (D26 refetches it), in a new module and
>   key root: `src/lib/queries/unlocks.ts` and the `unlocks` key read the legacy `unlocks`
>   table until D35.
> - **The player's likes are read by series** (`episode_likes.series_id`, D04's index), not
>   by a list of up to 155 ids in a URL.
> - **The design flags:** the boards draw the progress track at `body` 25% (kept at 20%,
>   as D19 did); the board's sheet corner is 32 (the system's own is kept, design § 5.2);
>   the board labels My List "Shadow of the Moon is in My List. Remove" (D19's "Remove
>   {Title} from My List" is kept: one label for one control); the captions toggle turns
>   its icon `teal` (design § 9), while AGENTS.md said every toggle that is on fills its
>   disc. AGENTS.md now carries the design's exception (a call below).
> - **D19's comment in `story-block.tsx`** said the whole synopsis is the Episodes sheet's;
>   design § 10.5 says the sheet has none. Corrected in this review. Found, not changed: the
>   dashboard allows a 600-character synopsis, about 15 lines in Watch's story block, and
>   the opened block stops at 8, so a long synopsis is cut. Left for the owner (D31's states
>   pass at the latest).
> - **D19's walk-through left four checks to a real finger** (the hold, a drag of the line
>   against the swipe, a real Airplane Mode, VoiceOver's speech): step 0 of this page's.
> - Smaller: Expo Go can't open the project, so every check runs on D18's build
>   (`8635ffdf`); `MenuView` (`@expo/ui/community/menu`, native view `ExpoUI`) is in that
>   build, since `@expo/ui` was installed before it, and is checked on the phone before
>   More is built on it; `.env.local` holds every key D20 reads, and the function's change
>   needs no new secret; expo-router is 57.0.32; "Commit only if the owner asks" became the
>   one Git question; the README's D20 rows, D29's marker line and AGENTS.md's
>   `VideoView`, `expo-haptics`, SVG and toggle lines follow.
>
> Next: "Implement prompt D20."
>
> **Kind: new build work** on D18's player engine and D19's overlay. It replaces D19's
> `TODO(episodes)` and `TODO(auto-advance)`. No migration and no new library; one change to
> the dashboard's `contact-support` function.
>
> **Why here.** Watch plays one episode per series (D19). Everything after this page opens
> the series player: progress resumes in it (D21), alerts open it (D22), comments sit over
> it (D23), Discover and Search start it (D24), and the unlock sheet rises in it (D26).
>
> **The calls the owner may flip:**
> - **D20 goes before D09, D10 and D12.** The walk-through plays three test series the
>   agent makes and removes, with Apple's stand-in streams answered for `playback` in
>   memory over Metro (D19's way), and the locked episodes answered locked with no URL. No
>   app code knows about it. The checks that need `playback` itself wait for D09. *(Flip:
>   wait for D09, D10 and D12, and test on your own uploads.)*
> - **The Episodes sheet is a route,** `src/app/episodes/[seriesId].tsx`, a native form
>   sheet (§ 8.2). *(Flip: an in-screen sheet from `@expo/ui`, which focus can't pause
>   for.)*
> - **Every sheet pauses the story through focus:** a player pauses when its screen loses
>   focus and plays on from the same frame when focus returns, if it was playing. One rule
>   covers the Episodes, Comments, unlock, sign-in and alerts sheets. *(Flip: each sheet
>   pauses the player itself.)*
> - **A pick or a lock from the sheet is handed to the screen beneath in memory,** then the
>   sheet closes: one sheet at a time, and never a second player. *(Flip:
>   `router.dismissTo()` with the episode in the player's params.)*
> - **The countdown waits while a screen reader is on:** the card stays on "Play episode 8
>   now" and "Stay here" (design § 6.1; WCAG 2.2.1). *(Flip: run it, and say it once.)*
> - **Back from a series player that auto-advance opened leaves Watch's card on Replay and
>   Next,** so it never counts down into the player again. *(Flip: the card plays its
>   episode again from the start.)*
> - **What hides after 3 s of playback:** the top row, the play button, and the scrubber's
>   thumb and times; the rail, the title and the 2 pt line stay, as on Watch. *(Flip: the
>   rail and the title hide too.)*
> - **The end card has no ember button:** two Picked for You posters, My List for an
>   ongoing unsaved series, and an outlined "Back to Watch" in the player. *(Flip: the
>   first pick's Play is ember.)*
> - **Speed lasts one visit to the series player** and is 1× again when it closes (§ 8.4
>   keeps no speed setting). *(Flip: keep it for the app session.)*
> - **A locked episode's page shows the series poster, dimmed, behind a lock,** because a
>   locked episode gets no URL and no thumbnail (§ 6.6, § 10.1). *(Flip: the last frame of
>   the episode before it.)*
> - **"Report a problem" is shown to accounts only.** *(Flip: a guest gets the sign-in
>   sheet first, with a new sign-in reason.)*
> - **The support topics become "Watching", "Coins and Unlimited", "Account" and
>   "Something else"** (*proposed*), and the function still accepts the three old topics
>   from older builds. *(Flip: your own topics.)*
> - **The captions toggle turns its icon `teal`** (design § 9, § 10.3), not a filled disc;
>   AGENTS.md § Accessibility now says so. *(Flip: fill the disc, as the rail's toggles
>   do.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D19 is done and committed:** the feed, the overlay, the rail, likes and the focus hook,
   proven on the iPhone (AGENTS.md, "D19 as built"). If `git status` still shows D19's files
   uncommitted, stop and ask the one Git question first, so D20's commits are its own.
2. **D04, D05 and D08 are live:** `episode_likes` with `series_id`; `episode_unlocks`
   (viewers select their own rows); `can_watch_episode()` and `playback_grants()`;
   `comment_count` and `comments_enabled` (D17 parses it).
3. **The iPhone runs D18's development build** (`8635ffdf`) and reaches Metro (AGENTS.md
   § Running the development build on the phones). Nothing here is native.
4. **The owner said yes** to the test data and the function's change (owner task 1).

If any is false, say which and stop.

**Needed only for the checks that need `playback` itself:** D09's `playback` live (read its
"as built" entry), and a series with real videos (D12's, or D09's test series). Without
them those checks wait, and everything else goes on.

## Owner tasks for this prompt

Never type a password or code into the chat. `.env.local` already holds every key D20 reads
(checked 2026-12-04: Supabase's URL and anon key, Clerk's publishable key, PostHog's key
and host, RevenueCat's two keys, the developer address). The function's change needs no new
secret: `contact-support` keeps the five it has. The agent's scripts read the dashboard's
`.env` in their own process (the service key, Clerk's secret key) and print none of it.

**1 · Your yes, in the chat** — *one reply, before the work on the phone.* With it, the
agent:
- publishes three test series on the live project for the test, D17's way (flat-colour test
  posters, two test tags), and removes every row and file afterwards:
  - "long", 155 episodes, 1 to 5 free and the rest locked, complete (six ranges, so the
    range control scrolls);
  - "ongoing", 2 free episodes, ongoing (the end card's "New episodes are coming");
  - "short", 3 free episodes, complete;
- gives reader B one unlock, episode 6 of "long" (an `episode_unlocks` row made with the
  service key, source `admin`), removed first at the end;
- answers the app's `playback` calls in memory over Metro, as in D19: Apple's three test
  streams and NASA's public-domain 9:16 clip, and the locked episodes locked with no URL;
- sets a member's plan and autoplay off in the app's memory for a moment (never RevenueCat
  and never saved), to see "All open with Talebrim Unlimited" and Replay and Next;
- signs the iPhone out to a guest, signs reader B in through the app's own sign-in, and puts
  your everyday account back by a one-time sign-in link, as in D17–D19, with New chapter
  alerts on again;
- changes the dashboard's `contact-support` function (Part F), shows you the diff before
  deploying it, and sends one test message from reader B to the support inbox.

Reply: **"yes, run the test"**.

**2 · Your hands, during the walk-through** — *about 25 minutes, in a few messages.* The agent
drives everything else from the PC.
1. **D19's four leftovers on Watch:** press and hold, drag the progress line, Airplane Mode
   with Wi-Fi off while Watch plays (then back on), and VoiceOver on a card and the rail.
2. **Gestures:** swipe between episodes in the series player, tap, double-tap, pull the
   Episodes sheet up to full height and down.
3. **VoiceOver** on, then off: Settings › Accessibility › VoiceOver.
4. **Reduce Motion** on, then off: Settings › Accessibility › Motion › Reduce Motion. Close
   Talebrim fully and reopen it after each change (it reads the setting at launch), then tap
   the PC under Development servers; the agent reconnects.
5. **The largest text:** Settings › Accessibility › Per-App Settings › Talebrim › Larger
   Text, slider fully right; afterwards back to your own size ("Small", as it was).
6. **Your eyes:** the chapter card's ring, the sheet's look, the More menu, and the test
   email in the support inbox.

## Read first

- AGENTS.md: "D18 as built", "D19 as built" and the phone notes of 2026-12-04 (a probe scoped
  to the active card or page, a fiber found again after every change, `CALL_MS`, Hermes's
  loop binding, a stand-in for an Edge Function).
- D18's pool, `src/lib/video/pool.ts` (`holdPool()`, `releasePool()`, `showItems()`,
  `setPlaying()`, `setPlaybackRate()`, `seekCurrent()`, `replayCurrent()`,
  `refreshCurrent()`, `firstFrameRendered()`, `getPoolSnapshot()`, `subscribePool()` and
  the private `applyRoles()`), with its tests; `src/lib/video/rules.ts` (`roleIndices()`,
  `assignPlayers()`, `bufferOptionsFor()`, `isFinished()`, `FINISHED_AT`); `tokens.ts`
  (`getPlayback()`, `prefetchPlayback()`, `peekPlayback()`, `refreshPlayback()`).
- D19's screen and parts: `src/app/(tabs)/index.tsx` (its `TODO(episodes)` and
  `TODO(auto-advance)`); `src/components/video/` (`FeedCardView`, `StoryBlock`,
  `ActionRail`, `ProgressScrubber`, `DoubleTapHeart`); `src/components/ui/glass.tsx`
  (`GlassSurface`, `GlassControl`); `src/hooks/use-player-pool.ts`,
  `use-play-when-focused.ts`, `use-episode-events.ts`, `use-episode-like.ts`, `use-feed.ts`;
  `src/lib/feed/` (`rank.ts`, `cards.ts`, `playback.ts`, `head-start.ts`);
  `src/lib/queries/likes.ts`. Build on them: never a second pool, list, rail, overlay or
  focus hook.
- `src/components/ui/segmented-control.tsx`, `button.tsx`, `state-screen.tsx`, `icon.tsx`;
  `src/constants/icons.ts`, `accessibility.ts`, `plan.ts` (`PLAN_NAME`); `src/theme/colors.ts`
  (`videoScrimTop`, `videoScrimBottom`); `src/hooks/use-pressed.ts`,
  `use-reduce-motion-enabled.ts`, `use-screen-reader-enabled.ts`, `use-is-foreground.ts`,
  `use-is-online.ts`, `use-entitlement.ts`, `use-announce.ts`, `use-require-account.ts`;
  `src/lib/auth-routing.ts`, `src/lib/query-keys.ts`, `src/lib/support.ts`,
  `src/app/support.tsx`, `src/hooks/use-contact-support.ts`.
- The dashboard's `supabase/functions/contact-support/index.ts` and `email.ts`.
- `git show reader-v1-final:src/lib/audio/rules.ts` (removed in D16): the shape of a pure
  rules module. `docs/AGENTS-READER-V1.md`, Decisions — 2026-10-03, "Prompt 23, Part A as
  built": the countdown bug and its fix.
- `node_modules/react-native-screens/src/types.tsx`: form sheets take `sheetAllowedDetents`
  (Android keeps the first three) and `sheetInitialDetentIndex`; `sheetGrabberVisible` and
  `sheetCornerRadius` are iOS-only; `fullScreenModal` is iOS's full screen and Android's
  `modal`. `node_modules/@expo/ui/src/community/menu/` for `MenuView` (`actions`,
  `subactions`, `state: "on"` for a checkmark, `displayInline`; SF Symbol images on iOS
  only).
- The three boards (the README's design canvas): [Series player]
  `project/SeriesPlayer.dc.html`, [Chapter card] `project/ChapterCard.dc.html` and
  [Episodes sheet] `project/Episodes.dc.html`. Each is a 393 × 852 frame with a 47 status
  area and a 34 home area; Parts C–E give their geometry. Sample titles, numbers and counts
  on them are data, never constants.

## Part A — the rules, pure and tested first (architecture § 8.3)

1. **Add to `src/lib/video/rules.ts`** ("next episode, countdown, end card and preload
   decisions"). No React. Each *proposed*:
   - `nextEpisode(episodes, number)`: the live episode with the next higher number, never
     number + 1 (numbers can skip), or null.
   - `afterEpisode({ next, nextLocked, autoplay, releaseStatus })`: `countdown`; `locked`
     (the next is locked to this viewer: its `playback` status when the app has one, else
     `tileState()`'s display rule); `waiting` (autoplay off: Replay and Next, § 4.2 step 5);
     `end_complete` or `end_ongoing` (no live episode follows; the series'
     `release_status`).
   - `COUNTDOWN_MS` (3,000, design § 6.2's `countdown`) and `countdownAt(startedAt, now)`:
     the number shown (3, 2, 1; 0 means play) and the moment it next changes, **both from
     the same two readings** of a monotonic clock (`performance.now()`), so the words never
     disagree with the timer and no number is left standing. The reader app's bug: its
     words came from a clock read when the sheet mounted, its timer from a fresher one.
   - `episodeRanges(numbers)`: thirty by number ("1–30", "31–60", "61–66", en dashes), the
     last ending at the highest live number, a range with no live episode left out; none for
     thirty or fewer; and `rangeIndexOf(ranges, number)`.
   - `tileState(episode, inputs)`: one state, in this order: `playing`, `locked`, `watched`,
     `unlocked`, `free`; `isNew` added on top, never with `watched` (design § 10.5). Locked
     here is the display rule only: an episode is open when its `access` is `free`, the
     viewer has an `episode_unlocks` row for it, or an active plan. The server decides at
     play time (`can_watch_episode()`, through `playback`).
   - `episodesLine(...)`: "66 episodes. The first 12 are free." only when the free episodes
     are exactly the first twelve live ones; "66 episodes. The first is free."; "66
     episodes. 12 are free." when they aren't the first; "66 episodes." with none; "66
     episodes. All open with Talebrim Unlimited." for a member (`PLAN_NAME`); "1 episode."
     Counted from the live episode rows, so the sentence is exact (§ 12.2).
   - `endCardPicks(series, signals, seriesId, now)`: D19's `rankSeries()` with this series
     added to `signals.history` as finished, so it is never offered and a pick that shares
     its tags carries "Because you finished {Title}" (`reasonText()`); the first two. The
     viewer's other finished series wait for D21's progress (`// TODO(progress)`).
2. **Tests,** in `src/lib/video/__tests__/rules.test.ts` beside D18's and D19's: skipped
   numbers, the last episode, a locked next, autoplay off; the countdown at 0, 0.9, 1, 2.99
   and 3 s, and a sweep in 1 ms steps proving the number changes exactly when the timer
   fires; ranges for 30, 31, 66, 155 and 200 episodes and a gap; every tile state and their
   order; every sentence; picks (never this series, at most two, the reason). Break each
   rule once: a test must fail.

## Part B — one pool, one owner (§ 7.2, § 7.3)

3. **The owner** (in `src/lib/video/pool.ts`; *proposed* shape, recorded as built):
   `holdPool(name)` takes the holder's name (`watch`, `series`, `head-start`, `lab`) and the
   newest hold owns the pool; letting go gives it back to the hold before. The calls that
   drive players (`showItems()`, `setPlaying()`, `setPlaybackRate()`, `seekCurrent()`,
   `replayCurrent()`, `refreshCurrent()`) carry the caller's name and do nothing for any
   other; the snapshot carries `owner`. `usePlayerPool(name)` returns whether its screen
   owns the pool. A screen that doesn't renders its `VideoView`s with `player={null}` (its
   poster stands in) and calls nothing. D19's order is kept: Watch takes its hold, then the
   head start lets go; D19's re-hold after `releasePool()` keeps working. Tests: two
   holders, the newest drives, the other's calls are ignored, a release hands back, the
   last release frees the players.
4. **Speed for the visit:** the pool keeps the speed last set and gives it to each new player
   on screen in `applyRoles()`; a neighbour stays at normal speed and paused (set only when
   it differs, then paused: D18's fix). The hold's end sets the screen's own speed back, not
   1: Watch's is 1, the player's is the visit's. When the series player lets go, the speed is
   1 again. Tests, including a role change at 1.5×.
5. **The hand-over at 90%** (§ 4.2, § 7.3): once Watch's episode passes `FINISHED_AT`, Watch
   reads the series' episodes (`episodesBySeriesOptions()`, from the cache when it can),
   finds `nextEpisode()` and its `playback` answer, and when it is playable shows it in the
   pool's `previous` slot. The card before loses its buffer (a swipe back loads it again).
   When the countdown ends, the series player takes the pool with that episode on screen,
   and `assignPlayers()` keeps the player that already holds it. Test: the same player
   before and after the owner changes.

## Part C — the Episodes sheet (design § 10.5; the [Episodes sheet] board)

6. **The route** `src/app/episodes/[seriesId].tsx` (§ 8.2), params `seriesId`, `playing`
   (the number on screen), `from` (`rail` or `title`, § 13.2) and `opener` (`watch` or
   `series`, *proposed*). Registered in `src/app/_layout.tsx` inside the age check's guard
   and outside `isSignedIn` (a guest browses episodes): `presentation: "formSheet"`,
   `sheetAllowedDetents: [0.7, 1]` (the board's sheet starts at 264 of 852, 69%),
   `sheetInitialDetentIndex: 0`, `sheetGrabberVisible: true` and `contentStyle: {
   backgroundColor: colors.raised }`. Never a transparent background: on iOS 26 that makes
   the sheet Liquid Glass, which design § 5.3 keeps off sheet content. `sheetCornerRadius`
   stays unset: the system's own (design § 5.2; the board draws 32). Android shows no
   grabber: draw the board's, 36 × 5, radius 3, `muted` 50%, 8 from the top, hidden from
   screen readers (checked in D32a).
7. **Contents,** as the board draws them, 20 from each side (design § 5.1), the whole
   labelled "Episodes of {Title}":
   - **the Sheet close button,** a new shared part that D22–D26 reuse (*proposed*
     `src/components/ui/sheet-close-button.tsx`, `SheetCloseButton`): a 30 pt disc of
     `muted` 22% with a 14 pt `xmark` (`ICONS.closeSheet`) in `body`, 20 from the right and
     30 from the sheet's top, 44 to touch, "Close";
   - **the series title,** Title 3 (`type-title-3`, semibold) in `champagne`, 20 below the
     grabber and clear of the close button (44 on its right), wrapping;
   - **`episodesLine()`,** Subheadline `body` with tabular figures, 4 below;
   - **the ranges,** 16 below: D16's `SegmentedControl`, which no screen uses yet, restyled
     to the board and design § 9 rather than a second control: a 40-tall `bg` track, radius
     12, 3 inside and 3 between; segments radius 9, the selected filled `muted` 25% with a
     Subheadline semibold `body` label, the others clear with `muted` Subheadline medium
     labels; tabular figures; 5 of slop above and below, so each is 44 to touch; content
     text, so it scales to 2× (`CONTENT_MAX_FONT_SCALE`, not today's 1.3). It stays a radio
     group, "Episode range". It opens on the range holding `playing`. Up to five segments
     share the width; past five it scrolls sideways, in a horizontal `ScrollView` at least
     44 tall so the slop stays inside it (AGENTS.md § Accessibility), each segment its
     label's width plus 16 on each side (*proposed*), scrolled to the selected one;
   - **the grid,** 16 below: five tiles to a row, 10 between (design § 9, Episode tile): 56
     tall, and taller with the text (five to a row always), radius 12 with `borderCurve:
     "continuous"`, the number in Headline (semibold) with tabular figures, 3 above the
     centre, and the mark beneath it, 11 pt, 7 above the tile's foot:

     | State | The tile (the board) |
     | --- | --- |
     | Free, not watched | `bg` fill; `body` number; no mark |
     | Playing now | `bg` fill; a 2 pt `ember` ring; `body` number; a 10 pt `ember` play mark |
     | Watched | `bg` fill; `muted` number; a `muted` check |
     | Unlocked | `bg` fill; `body` number; a `body` open lock (not on the board) |
     | Locked | no fill; a 1 pt `muted` 25% outline; `muted` number; a `muted` lock |
     | New | a `teal` dot at the top right, with the other state (not on the board) |

     Icons through `Icon` and `ICONS` (design § 7): `play`, `locked`, `unlocked`, and two new
     keys (*proposed*): `watched` (`checkmark`, `check`) and `openEpisodes` (`chevron.down`,
     `expand_more`, for the player's capsule);
   - the bottom padding is the home area (34 on the board); the content scrolls when it is
     taller than the sheet.
8. **Data:** the series row and its live episodes (`seriesDetailOptions()`,
   `episodesBySeriesOptions()`, D17); the viewer's own `episode_unlocks` rows for the
   series, read-only, signed in only: `unlocksBySeriesOptions(userId, seriesId)`
   (*proposed* module `src/lib/queries/episode-unlocks.ts`; key
   `episodeUnlocks.bySeries(userId, seriesId)` under a new root `episodeUnlocks` with
   `all(userId)`, persisted in the viewer's bucket; D26 refetches it after an unlock);
   `useEntitlement()`. Watched and New need progress, which D21 builds: empty inputs, marked
   `// TODO(progress)`.
9. **A tap on a tile:**
   - **playable:** the pick is handed over in memory (*proposed*
     `src/lib/series/hand-over.ts`: `handOver({ kind: "play" | "lock", seriesId, episodeId,
     number })` and `takeHandOver(seriesId)`, read once) and the sheet closes
     (`router.back()`). The screen beneath takes it as its focus returns, before it plays
     on: the series player moves to that page (a jump, without scrolling through) and plays
     it from its start (`// TODO(progress)`: from where the viewer left it, D21); Watch
     opens the series player at that episode with `from: "feed"`. No sheet is stacked and
     no second player opens;
   - **locked:** handed over the same way (`kind: "lock"`), and the screen beneath runs the
     lock moment (step 16): one sheet at a time (§ 11.5), never the sign-in or unlock sheet
     over the Episodes sheet;
   - **offline,** a locked tile's label adds "Needs a connection" (*proposed*) and a tap
     does nothing.
10. **Openers** (D19's `TODO(episodes)`): Watch's rail Episodes (`from: "rail"`) and Watch's
    title (`from: "title"`, D19's "Opens the episodes"); in the player, its rail Episodes
    (`rail`) and the "Episode 7 of 66" capsule (`title`). Each pushes `/episodes/[seriesId]`
    with `playing` and `opener`; an opener does nothing while a sheet is up.
11. **States** (design § 10.5): loading is the header and thirty `bg` tiles without numbers;
    a failure is one line, "Couldn't load the episodes." (*proposed*), and "Try again" in
    place of the grid; offline, the grid comes from the cache; a series that has gone is
    "This series isn't available" (*proposed*) with the close button. **Screen readers:**
    each tile is a button: "Episode 13, locked", "Episode 7, playing now", "Episode 8,
    free" and "Episode 1, watched" (the board's), "Episode 9, unlocked" and ", new" added
    (*proposed*); the grid is a group, "Episodes 1 to 30" (the board's).

## Part D — the series player (design § 10.3; the [Series player] board)

12. **The route** `src/app/series/[id].tsx` (§ 8.2), registered inside the age check's guard
    and outside `isSignedIn` (a guest watches free episodes): `presentation:
    "fullScreenModal"`, `animation: "slide_from_bottom"`, or `"fade"` under Reduce Motion
    (the root's `screenOptions` fade every screen under Reduce Motion, but a screen's own
    `animation` wins, so this registration reads it too), and `gestureEnabled: false`: a
    downward swipe is the previous episode, never a dismiss. Params: `id`, `episode` (a
    number, § 3.2) and `from` (`feed` or `end_card` here; D21, D22 and D24 add theirs).
    Without `episode`, or with one that isn't a live number, it opens episode 1, marked
    `// TODO(progress)`: D21 makes it the resume point.
13. **A vertical paging list** of the live episodes, one page per screen height, built as
    D19's feed is (the measured height, exact `getItemLayout`, `pagingEnabled`,
    `initialScrollIndex` at `episode`), keyed by episode id. It holds the pool as `series`
    while it is up (Part B): the page on screen and its neighbours hold the three players,
    and Watch's cards draw their posters. `getPlayback()` for the page on screen and its
    neighbours; once the page on screen has started, `prefetchPlayback()` for the next three
    episodes (§ 7.3). Each page reuses D19's picture with its gestures and poster: extract it
    from `FeedCardView` (*proposed* `src/components/video/episode-picture.tsx`), so Watch and
    the player share one; tap, double-tap and hold work as on Watch. **A locked page** (its
    `playback` status `locked`, or the display rule before the answer) has no player: the
    series poster under 72% `bg`, a lock (`ICONS.locked`), "Episode 13 is locked" (design
    § 11.3) in Title 3 `champagne`, the top row, and no rail or scrubber; settling on it runs
    the lock moment.
14. **The overlay,** as the board draws it on its 393 × 852 frame:
    - **Scrims:** the top one 130 tall (`videoScrimTop`, as Watch); the bottom one 360 tall
      (design § 5.3) with Watch's stops: `videoScrimBottom` gains `playerHeight: 360`
      (*proposed*), not a second gradient.
    - **The top row,** `insets.top + 6` from the top (53 on the board) and 16 from each side:
      the close button (`GlassControl` 44, `ICONS.closeModal`, "Close"); the capsule in the
      middle: glass, 36 tall (44 to touch), radius 18, 14 inside on the left and 10 on the
      right, "Episode 7 of 66" in Subheadline semibold `body` with tabular figures, and a
      16 pt `openEpisodes` chevron 4 after it, labelled "Episode 7 of 66. Opens the episode
      list" (the board's); at the right, 8 apart, the captions toggle (44; the `captions`
      icon, then `captionsOn` in `teal` when on, labelled "Captions" with its selected
      state: `GlassControl` gains an icon colour, *proposed* `iconColor`) and More (44,
      `ICONS.more`, "More").
    - **Paused:** D19's centred 72 pt glass play button.
    - **The rail:** D19's `ActionRail`, 14 from the right, its last tag 18 above the scrubber
      (the board: 352 to 760). Like and the double-tap like as on Watch (`useEpisodeLike()`),
      the likes read by series: *proposed* `likedEpisodesBySeriesOptions(userId, seriesId)`
      in `src/lib/queries/likes.ts`, key `likes.series(userId, seriesId)`, one request on
      `episode_likes.series_id`. Share as on Watch; Comments `TODO(comments)` (D23) and My
      List `TODO(my-list)` (D22), as on Watch; Episodes opens the sheet.
    - **The title block,** 16 from the left and 290 wide (87 clear for the rail), its foot 16
      above the scrubber: the title in Title 1 `champagne` through `titleCase()`, one line,
      and 4 below it one line of logline in Subheadline `body` 85%, cut with an ellipsis.
    - **The scrubber,** 16 from each side, its foot at the home area: D19's
      `ProgressScrubber` with a new shown state (*proposed* `expanded`): while the controls
      show, the 4 pt line with the 14 pt `ember` thumb rimmed in `body`, and 8 beneath a
      times row in Footnote (medium) `body` 85% with tabular figures: the time played at the
      left ("0:42") and the time left at the right ("1:18 left", *proposed*). Hidden, the
      2 pt line alone. Its touch area, steps and drag are D19's.

    Every word over the video stops at 1.5× (`OVER_VIDEO_MAX_FONT_SCALE`) and sits on a
    backing of 70% or more.
15. **Controls hide** after 3 s of playback (the call above): the top row, the play button,
    the thumb and the times fade out over 250 ms (`fade`; at once under Reduce Motion), then
    take no touches and are hidden from screen readers: never a control left reachable at
    `opacity: 0` (AGENTS.md § Accessibility). A tap shows them and toggles play and pause; a
    double-tap likes. Paused, scrubbing, or with a sheet or the menu up, they stay. **With a
    screen reader on they never hide.**
16. **The lock moment,** one hook (*proposed* `src/hooks/use-lock-moment.ts`,
    `useLockMoment()`): a guest gets `requireAccount("unlock")`; a member never reaches it;
    anyone else reaches `// TODO(unlock)`, where D26 opens `/unlock/[episodeId]` (§ 11.5).
    Callers: a locked tile's hand-over, the chapter card before a locked episode, and
    settling on a locked page. It runs in the series player or on Watch, never in a sheet,
    so the sign-in sheet returns to the screen that asked.
17. **More,** a native menu: `MenuView` from `@expo/ui/community/menu`. First confirm on the
    phone, over Metro, that the build has its native module
    (`requireOptionalNativeModule("ExpoUI")`); if it doesn't, stop and report. Its actions:
    - **Speed,** a submenu: 0.75×, 1.0×, 1.25×, 1.5×, 2.0× (*proposed*; `formatSpeed()` and
      "×"), the current one checked (`state: "on"`), set through the pool for this visit
      (Part B), the pitch kept;
    - **Data saver,** checked when on: switches `dataSaver` in the `player-settings` store,
      whose buffers D18's pool applies at once (the quality cap is D18's `TODO(settings)`,
      D29's);
    - **Report a problem,** signed in only: `/support` with the episode named (Part F).

    A menu isn't a sheet: it pauses nothing.
18. **Captions:** the toggle flips `captionsOn` in the `player-settings` store (§ 8.4). The
    caption layer is D29's: `// TODO(captions)` where it goes.
19. **Back** (the close button, Android back) returns to Watch at the same card (§ 4.2 step
    3): the player lets the pool go, and Watch shows its items again and plays on, or shows
    Replay and Next after an auto-advance (step 21).

## Part E — auto-advance (design § 6.1; the [Chapter card] board)

20. **The chapter card** (*proposed* `src/components/series/chapter-card.tsx`), in the
    player and on Watch (D19's `TODO(auto-advance)`, in place of D19's "Play again" end
    state), at `playToEnd` (`loop` stays off). As the board draws it in the player:
    - the last frame dims to 72% `bg` over 250 ms (`fade`; at once under Reduce Motion), and
      the overlay gives way to the card: in the player only the close button stays; on
      Watch the header and the tab bar stay;
    - a centred column 24 from each side, its top at 300 of 852 (*proposed*: a little above
      the middle, scrolling when taller than the room):
      - the series name, Subheadline `body` 85%;
      - "Episode 8", Display (`type-display`, `font-ui-extrabold`) in `champagne`, 6 below;
      - the ring, 40 below: an 80 pt button labelled "Play episode 8 now": a `raised` 70%
        disc, a 4 pt `body` 20% track on a 68 pt circle, and an `ember` arc with round ends
        filling clockwise from the top, linearly over `COUNTDOWN_MS`, with a 30 pt `body`
        play icon in the middle. No SVG library is installed: draw the arc with views on
        the UI thread (two half-rings turned by Reanimated, the round ends two 4 pt dots;
        *proposed*), started from `countdownAt()`'s reading, never a JavaScript timer per
        frame;
      - "Next episode in 2", 14 below, Subheadline `body` with tabular figures, its number
        from `countdownAt()`;
      - "Stay here", 20 below, a 44 pt text button in Headline `body`.

    At 0, or a tap on the ring: in the player, the next page plays (the list scrolls to it,
    at once under Reduce Motion); on Watch, the series player opens at the next episode with
    `from: "feed"`, already buffered (step 5). `autoplay_next { result: "played" }`; "Stay
    here", or a swipe away on Watch, sends `cancelled`.
21. **Replay and Next** (autoplay off, at once; after "Stay here"; on Watch after a return
    from an auto-advanced player): the ring's place holds two glass capsules, 44 tall and 12
    apart (*proposed*): "Replay" (D19's `replayCurrent()`) and "Play episode 8" (as the
    ring). No ember.
22. **The countdown runs** only while its screen is focused, the app is in front
    (`useIsForeground()`), no screen reader is on (`useScreenReaderEnabled()`) and the app is
    online (`useIsOnline()`; offline, D19's offline state stands over the card). A sheet
    opening or the app leaving stops it; focus returning starts it again from 3. Under
    Reduce Motion the arc doesn't move (the track alone) and the number counts down alone.
    With a screen reader on the card waits: the ring and "Stay here", with no "Next episode
    in" line.
23. **Before a locked episode** (`afterEpisode()`'s `locked`), the card shows "Episode 13"
    with a lock in the ring's place and calls the lock moment: "the unlock sheet rises over
    the card instead" (design § 6.1). A guest gets the sign-in sheet; signed in,
    `// TODO(unlock)` until D26, and the card stays.
24. **The end card** (§ 7.5 step 4, design § 6.1), when no live episode follows: "You've
    finished {Title}" in Title 1 `champagne`; for an `ongoing` series also "New episodes are
    coming" (Subheadline `body`) and, if it isn't saved, D19's My List control,
    `// TODO(my-list)` for D22; two Picked for You posters from `endCardPicks()` (2:3, 120
    wide, 16 apart, *proposed*; under each its title in Footnote and its reason in Caption
    `body` 85%), each opening the series player at its episode 1 with `from: "end_card"`
    (`router.replace` in the player, so never a second player; `router.push` on Watch); and
    in the player an outlined "Back to Watch" (`Button`, `outlined`), which closes it.
    Watch's own end card leaves that out. With fewer than two picks, the ones there are.
25. **A sheet pauses the story** (§ 7.5 step 6, design § 15 change 16): D19's
    `usePlayWhenFocused()` pauses Watch and the player when their screen loses focus, and
    plays on from the same frame when focus returns, if they were playing. Extend it for the
    owner rule (step 3); never a second focus hook.

## Part F — Report a problem and the support form

26. **The app** (*proposed* keys and words): `SUPPORT_TOPICS` (`src/lib/support.ts`) become
    `watching` ("Watching"), `coins` ("Coins and Unlimited"), `account` ("Account") and
    `other` ("Something else"). `SupportContext` gains optional `seriesId` and
    `episodeNumber`, filled by "Report a problem" and never typed by the viewer. `/support`
    takes `topic`, `seriesId` and `episode` params: from More it opens on "Watching" with one
    line naming the episode, "About episode 7 of {Title}" (*proposed*).
    `support_message_sent { topic }` keeps its one property. The tests follow.
27. **The dashboard** (`supabase/functions/contact-support/`), shown to the owner as a diff
    and deployed with their yes (owner task 1): `TOPICS` gains `watching` and `coins` with
    the app's words and keeps `account` and `other`, and the old `reading`, `downloads` and
    `subscription` stay accepted for older builds; the context gains `seriesId` and
    `episodeNumber` through `contextText()`; the email gains an "Episode" row ("Series {id}
    · episode 7") when both are there, escaped as the others. Gates: `deno check`, the
    dashboard's `typecheck`, `lint` and `build`; deployed `--no-verify-jwt --use-api`, as
    before; its AGENTS.md lines about `contact-support` follow. Proven with one message from
    reader B, read in the support inbox by the owner, and a made-up topic still answered
    400.

## Part G — the events (§ 13.2, `src/lib/analytics.ts`)

28. `EpisodeFrom` gains `series` and `end_card`: a visit's first `episode_started` carries
    the player's `from`, each later one `series`. `useEpisodeEvents()` runs in the player as
    on Watch (`episode_started`, `episode_finished`, `episode_left_early`). New:
    `autoplay_next { result }`; `episodes_sheet_opened { series_id, from }` once per open;
    `episode_picked { series_id, from, number, access }`, `access` the tile's word (`free`,
    `unlocked`, `member` or `locked`). Ids and fixed words only; § 13.2 has no event for
    speed, captions or the menu, so none is added.

## The states (design § 9, § 11)

- **The player:** loading is the poster under D19's loading look, never a spinner on black;
  no live episode, "No episodes yet" (*proposed*); a series no longer published, "This
  series isn't available" (*proposed*) with "Back to Watch"; a page whose `playback` call or
  player failed, D19's one-card failure with "Try again"; offline, design § 11.3's "You're
  offline" · "Talebrim plays again when you're back online. Your list is still here.", the
  page paused and playing on at the return.
- **The sheet:** step 11. Whole-screen states use `StateScreen`.

## Checks

- Tests for every Part A rule, the pool's owner and speed (Part B), the new keys
  (`query-client.test.ts`: `episodeUnlocks` in the viewer's bucket), `support.ts`, the
  analytics types; D18's and D19's tests still pass. `npm run typecheck`, `npm run lint`,
  `npm test`; `grep -rn -e "TODO(episodes)" -e "TODO(auto-advance)" src` finds nothing.
  Regenerate the route types after adding the two routes, then export iOS, then Android, one
  at a time, outside the repository (AGENTS.md § Linting and Validation).
- **The originality check** (design § 13, "Episode list" and "Between episodes"): the title
  and one sentence, a segmented range control, five wide tiles with the mark under the
  number, filled tiles to play and outlined tiles locked, an ember ring on the tile playing,
  the chapter card's ember ring; no poster or view count in the sheet, no "Synopsis" tab, no
  "Watch Full Series" button. The owner compares with the research screenshots, which stay
  out of the repositories.

## iOS checklist (the owner's iPhone, on D18's development build)

**How it runs.** As D19's: the agent starts Metro, makes the test data, drives the app over
Metro's inspector (AGENTS.md, "Learned on 2026-12-04"), installs a recorder before each batch
of the owner's steps, and asks only for what needs hands, in as few messages as it can.
Numbers are development-mode numbers, on Apple's stand-in streams and the owner's Wi-Fi.
- **The test data** (owner task 1), D17's way: flat-colour WebP test posters (never art), two
  test tags, the three series with a `ready` video row with a fake id for each episode, and
  reader B's unlock. Afterwards the unlock row goes first (its key restricts the episode's
  delete), then every series, episode, video, tag, link, poster file, stats, alert, count,
  like and activity row; the live counts match the start.
- **The stand-in** (D19's): the probe wraps `FunctionsClient.prototype.invoke` for `playback`
  only and answers D09's shape, `{ episodes: [{ episode_id, status, hls_url, thumbnail_url:
  null, caption_urls: {}, expires_at }] }`: `free`, `unlocked` or `member` with one of
  Apple's examples (NASA's 9:16 clip for "short"), and `locked` with no URL, following the
  display rule for the account signed in. Removed at the end, or by any reload.
- **Reading the connection:** the app's `onlineManager` is TanStack's `.js` copy.

0. **D19's leftovers on Watch** (the owner's fingers, the recorder reading): a press and hold
   plays at 2× with the tick and returns to 1×; a drag of the line seeks and the list
   doesn't swipe; Airplane Mode with Wi-Fi off shows the offline state, and Watch plays on at
   the return; VoiceOver reads a card's actions and each rail control's name, state and
   count.
1. Watch's rail → Episodes: the sheet opens at about 70%, the episode paused on its frame;
   closing it plays on from the same frame (`currentTime` within 0.25 s). The same from the
   title. VoiceOver reads the tiles' labels.
2. "long": six ranges scrolling sideways, opening on the playing range; free, locked, playing
   and (reader B) unlocked tiles; "155 episodes. The first 5 are free."; with a member's plan
   in memory, "155 episodes. All open with Talebrim Unlimited." and no lock.
3. A tile from Watch opens the series player at that episode (`from: "feed"`), Watch's card
   drawing its poster (the recorder: one view per player); a tile from the player's capsule
   moves the page, the sheet closed, one player on screen.
4. In the player: a tap shows the controls and pauses; after 3 s of playback they hide; a
   double-tap likes (one `episode_likes` row); swipes change episode; a downward swipe on
   episode 1 never closes it; the captions toggle switches `captionsOn`, its icon `teal`;
   More's speed 1.5× holds across a swipe and is 1× on Watch after closing; Data saver
   changes the buffers (`bufferOptions` read); Report a problem opens the form on "Watching"
   with the episode named.
5. An episode ends: the dim, the ring, "Next episode in 3, 2, 1", then the next episode with
   no black frame; from the countdown's end to the next first frame, five times (target
   500 ms, § 5.3). "Stay here" leaves Replay and Next; Replay starts it again. Autoplay off
   (in memory): Replay and Next at once.
6. The Episodes sheet during the countdown stops it; closing the sheet starts it from 3. The
   app to the background stops it; back in front, from 3.
7. Watch's card of "short" ends: the countdown opens the series player at episode 2, already
   buffered (the recorder: the same player before and after); closing it returns to Watch on
   Replay and Next.
8. As a guest, the countdown from episode 5 of "long" into 6 opens the sign-in sheet
   (`signin_prompt_shown`, `unlock`); reader B signed in: back in the player, episode 6 plays
   (unlocked), and episode 7's card shows the lock (`TODO(unlock)` until D26). A swipe onto a
   locked page shows it; a locked tile closes the sheet and runs the lock moment.
9. The last episode: the end card; "New episodes are coming" on "ongoing"; two picks with
   their reasons, each opening its series (`from: "end_card"`); "Back to Watch" closes the
   player.
10. Reduce Motion: no arc, no fades, the player opens with a fade. VoiceOver: the countdown
    waits on "Play episode 8 now" and "Stay here"; the controls never hide.
11. The largest text: the sheet reflows (taller tiles, five to a row); nothing over the video
    passes 1.5×.
12. The support message from reader B: the email shows "Watching" and the Episode row (the
    owner reads the inbox); a made-up topic still answers 400.
13. Put back: reader B out through the app's own sign-out, the owner's everyday account in by
    a one-time sign-in link, New chapter alerts on, one `ios` row in `push_tokens`, the
    player settings at their defaults, every recorder and the stand-in removed, the test data
    gone.

**With D09 live** (else when D09 lands): a page plays from its signed URL; a locked episode
gets no URL and shows the locked page; a refused segment gets one fresh `playback` call; the
next three episodes' URLs come in one batch.

## Android checklist (run in D32a, the Android pass)

1. Steps 0–11 on the itel, with TalkBack and with Remove animations.
2. The drawn grabber; Android back closes the sheet, then the player; the tiles' marks in
   Material Symbols (outlined glyphs: D16's note).
3. No feed card flickers when the player takes the pool (`textureView`, § 7.2); `MenuView`'s
   menu on Android, without SF Symbols.

## Record it

A Decisions entry, "D20 as built": the routes and their options; the pool's owner and speed;
the hand-over at 90% and from the sheet; the ring drawn without SVG; what hides; the markers
left (`TODO(progress)`, `TODO(my-list)` on the end card, `TODO(unlock)`, `TODO(captions)`);
the first-frame numbers; the function's change and its deploy; the test data made and
removed; what was seen on the iPhone, what was simulated over Metro and what wasn't seen.
List every new string as copy for the owner. AGENTS.md's `@expo/ui` line names its first use
(More). The report asks the one Git question (AGENTS.md § Committing and pushing to GitHub;
both repositories this time) and ends with § Owner reminders' open items, one line each.

Do not:
- open the unlock sheet, write `episode_unlocks` from the app or spend coins (D26); record
  progress (D21); save a series (D22); open comments (D23); draw captions (D29).
- stack two sheets, present a sheet from a sheet, open a second series player, or put one
  player in two views.
- run the countdown behind a sheet, in the background, offline, with a screen reader on, or
  animated under Reduce Motion.
- hard-code a count, a title or a price: every number comes from the data (§ 12.2).
- persist or log a playback URL, or cache a signed thumbnail on disk.
- set a player's speed or source from a screen: the pool does.
- put the stand-in, a test series id or Apple's and NASA's addresses in the app's code.
- deploy the function, send a test email or publish test data without the owner's yes.
- give a Pressable both a `className` and a `style` function (`usePressed()`), or add an
  ember button: the player's ember is its progress line and the chapter card's ring.
- add a library (no SVG), or let the Android bundle stop exporting.

Sources: architecture § 3.2, § 3.3, § 4.2, § 4.3, § 5.3, § 6.6, § 7.2–§ 7.5, § 8.2–§ 8.5,
§ 11.5, § 12.1, § 12.2, § 13.2; design § 3.1, § 3.2, § 5, § 6.1, § 6.2, § 7, § 9,
§ 10.2–§ 10.5, § 11, § 13, § 15; the canvas's [Series player], [Chapter card] and [Episodes
sheet] boards (`project/SeriesPlayer.dc.html`, `project/ChapterCard.dc.html`,
`project/Episodes.dc.html`, the README's canvas link, read 2026-12-04); AGENTS.md
(§ Accessibility, the Pressable rule, "D18 as built", "D19 as built", "Learned on
2026-12-04"); `docs/AGENTS-READER-V1.md` (Decisions — 2026-10-03, "Prompt 23, Part A as
built"); the dashboard's `supabase/functions/contact-support/`; D21's, D22's, D23's, D26's
and D29's pages; react-native-screens 4.26.2 (`src/types.tsx`); expo-router 57.0.32
(`build/global-state/router.d.ts`); `@expo/ui` 57.0.26 (`src/community/menu/`);
`.claude/skills/expo-router/references/form-sheet.md`; Expo's expo-video page for SDK 57,
https://docs.expo.dev/versions/v57.0.0/sdk/video/ .
