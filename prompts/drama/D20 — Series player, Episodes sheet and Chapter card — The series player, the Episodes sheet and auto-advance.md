Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D20 — App: the series player, the Episodes sheet and auto-advance

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 3.3, § 4.2, § 4.3, § 6.6, § 7.2–§ 7.5,
> § 8.2–§ 8.4, § 11.5, § 13.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 5, § 6.1, § 9,
> § 10.2–§ 10.5, § 11.3, § 13, § 15 change 16), react-native-screens 4.26.2 as installed,
> and the code on the `ios` branch that day. Testing order: iPhone first, Android in D32a
> (the owner, 2026-12-02). Review it against the code and AGENTS.md before building
> ("Review prompt D20 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work** on D18's player engine and D19's overlay. It replaces D19's
> `TODO(episodes)` and `TODO(auto-advance)`. No migration, no new library.
>
> **Why here.** Watch plays one episode per series (D19). Everything after this page opens
> the series player: progress resumes in it (D21), alerts open it (D22), comments sit over
> it (D23), Discover and Search start it (D24), and the unlock sheet rises in it (D26).
>
> **The calls the owner may flip:**
> - **The Episodes sheet is a route, `src/app/episodes/[seriesId].tsx` (*proposed*),
>   shown as a native form sheet.** Architecture § 8.2 lists no route for it, but a native
>   form sheet in Expo Router is a route. *(Flip: an in-screen sheet from `@expo/ui`, which
>   the focus rule below can't pause for.)*
> - **Every sheet pauses the player through focus:** a player pauses when its screen loses
>   focus, and plays on from the same frame when focus returns, if it was playing. One rule
>   covers the Episodes, Comments, unlock, sign-in and alerts sheets. *(Flip: each sheet
>   pauses the player itself.)*
> - **The countdown waits while a screen reader is on:** the card stays on "Play episode 8
>   now" and "Stay here" (WCAG 2.2.1). *(Flip: run it, and say it once.)*
> - **Back from a series player that auto-advance opened leaves the Watch card on Replay
>   and Next,** so it never counts down into the player again. *(Flip: the card plays its
>   episode again from the start.)*
> - **The end card has no ember button:** two Picked for You posters, My List for an
>   ongoing unsaved series, and an outlined "Back to Watch", which Watch's own end card
>   leaves out. *(Flip: the first pick's Play is ember.)*
> - **Speed lasts one visit to the series player** and is 1× again when it closes (§ 8.4
>   keeps no speed setting). *(Flip: keep it for the app session.)*
> - **A locked episode's page shows the series poster, dimmed, behind a lock,** because a
>   locked episode gets no URL and no thumbnail (§ 6.6, § 10.1). *(Flip: the last frame of
>   the episode before it.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D19 is done.** Watch plays through D18's pool; its rail draws Like, Share, Comments,
   Episodes and My List; `grep -rn "TODO(episodes)\|TODO(auto-advance)" src` finds the
   markers this page replaces, and `TODO(my-list)` and `TODO(comments)` wait for D22 and
   D23.
2. **D17's and D18's parts exist:** the series and episode queries on `series_catalog` and
   `episodes_catalog`, the poster URL helper, `requireAccount(reason)`
   (`src/hooks/use-require-account.ts`), the pool and its token prefetch
   (`src/lib/video/pool.ts`, `tokens.ts`), and `src/app/series/[id].tsx` registered as the
   route skeleton. Record each name as built: this page uses them and invents no second one.
3. **The iPhone can run it:** D18's iOS development build is on it, or Expo Go is
   (`npx expo start --go`; `expo-video` runs in Expo Go, architecture § 7.1). Nothing here
   is native.
4. **Test content is live** (owner task 1).

If any is false, say which and stop.

## Owner tasks for this prompt

**1 · The dashboard** (talebrim.com → Series, built in D11 and D12) — *blocks the phone
checks; minutes if the videos are up.* One series with **more than 30 live episodes**, the
first few free and the rest locked; one with **one or two live episodes**, set `ongoing`;
and one set `complete`. Thirty-one short test clips are enough. Without the long series
the range control is proven by tests only, and its phone check stays open.

## Read first

- D18's pool (how a player gets a source, preloads, starts at a second, reports
  `playToEnd`, `timeUpdate` and the first frame) and D19's feed list and overlay: glass
  controls, the rail, the story block and its scrim, the scrubber, tap and double-tap, the
  error card. Build on them; never a second pool, list, rail or overlay.
- `src/components/ui/segmented-control.tsx`, `button.tsx`; `src/hooks/use-pressed.ts`,
  `use-reduce-motion-enabled.ts`, `use-screen-reader-enabled.ts`, `use-is-foreground.ts`,
  `use-entitlement.ts`; `src/constants/plan.ts` (`PLAN_NAME`).
- `src/lib/audio/rules.ts` at the tag (`git show reader-v1-final:src/lib/audio/rules.ts`,
  since D16 removed it): the shape § 8.3 gives `src/lib/video/rules.ts`.
- `node_modules/react-native-screens/src/types.tsx`: form sheets take
  `sheetAllowedDetents` (Android keeps the first three) and `sheetInitialDetentIndex`;
  `sheetGrabberVisible` and `sheetCornerRadius` are iOS-only; `fullScreenModal` is iOS's
  full screen and Android's `modal`. `router.dismissTo()` is in expo-router 57.0.22.

## Steps

### Part A — the rules, pure and tested first

1. **`src/lib/video/rules.ts`** (architecture § 8.3: "next episode, countdown, end card and
   preload decisions"; D18 created it for preloading, or create it). No React. Add, each
   *proposed*:
   - `nextEpisode(episodes, number)`: the live episode with the next higher number, never
     number + 1 (numbers can skip).
   - `afterEpisode(...)`: `countdown`, `locked` (the next is locked to this viewer: D18's
     prefetched `playback` status when it has one, else the display rule below), `waiting`
     (autoplay off: Replay and Next, § 4.2 step 5), `end_complete` or `end_ongoing` (no
     live episode follows; `release_status`).
   - `countdownAt(startedAt, now)`: the number the card shows and when it next changes,
     **both from the same two readings** of the monotonic clock (`performance.now()`), so
     the words never disagree with the timer (`docs/AGENTS-READER-V1.md`, Decisions —
     2026-10-03, "Prompt 23, Part A as built": the countdown bug and its fix).
   - `episodeRanges(numbers)`: thirty by number ("1–30", "31–60", "61–66", en dashes), the
     last ending at the highest live number, a range with no live episode left out; none
     for thirty or fewer; and the index of the range holding a given number.
   - `tileState(episode, inputs)`: one state, in this order: playing, locked, watched,
     unlocked, free; `isNew` on top, never with watched (design § 10.5). Locked here is the
     display rule only (free by its own `access`, an `episode_unlocks` row, or an active
     entitlement); the server decides (`can_watch_episode()`).
   - `episodesLine(...)`: "66 episodes. The first 12 are free." only when the free
     episodes are exactly 1 to 12; "66 episodes. The first is free."; "66 episodes. 12 are
     free." when they aren't the first; "66 episodes." with none; "66 episodes. All open
     with Talebrim Unlimited." for a member; "1 episode.". Counted from the episode rows,
     so the sentence is exact (§ 12.2).
   - `endCardPicks(ranked, seriesId, finishedIds)`: at most two, never this series or a
     finished one.
2. **Tests,** `src/lib/video/__tests__/rules.test.ts` (*proposed*): skipped numbers, the
   last episode, a locked next, autoplay off; the countdown at 0, 0.9, 1, 2.99 and 3 s, and a
   sweep proving no number is left standing; ranges for 30, 31, 66 and 200 episodes and a
   gap; every tile state and their order; every sentence; picks. Break each rule once: a
   test must fail.

### Part B — the Episodes sheet

3. **The route** `src/app/episodes/[seriesId].tsx` (*proposed*), params `seriesId`,
   `playing` (the number on screen) and `from` (`rail` or `title`, § 13.2), registered in
   `src/app/_layout.tsx` with `presentation: "formSheet"`, `sheetAllowedDetents: [0.7, 1]`
   (design § 10.5), `sheetGrabberVisible: true` and `contentStyle: { backgroundColor:
   colors.raised }`. Never a transparent background: on iOS 26 that makes the sheet Liquid
   Glass, which design § 5.3 keeps off sheet content. Leave `sheetCornerRadius` unset (the
   system's own, design § 5.2). Android shows no grabber: draw a 36 × 4 `muted` handle
   there, hidden from screen readers (*proposed*; checked in D32a).
4. **Contents,** 20 pt gutters (design § 5.1), from the top:
   - the **Sheet close button** (design § 9: a 30 pt `muted` 22% disc, `xmark`, 44 pt to
     touch, "Close"); put it in `src/components/ui/` if D16–D19 didn't, for every sheet
     after this one;
   - the series title (Title 3) and `episodesLine()`;
   - the ranges: today's `SegmentedControl` on its `bg` track, opening on the range holding
     `playing`. Past five segments it scrolls sideways in a horizontal `ScrollView` tall
     enough for the segments' 5 dp of hit slop (a scroll view drops touches outside itself:
     AGENTS.md § Accessibility);
   - the grid, five tiles to a row (design § 9, Episode tile: 56 tall, radius 12, the number
     in Headline with tabular figures, the mark beneath). Filled `bg` when playable,
     outlined `muted` 25% when locked; playing: a 2 pt `ember` ring and a small ember play
     mark; watched: `muted` number and a check; unlocked: an open lock; locked: `muted`
     number and a lock; new: a `teal` dot at the top right. Icons through D16's icon
     component (design § 7). Tiles grow taller with text up to 200%; five to a row stays.
5. **Data:** the series row and its live episodes (D17's queries and keys); the viewer's
   own `episode_unlocks` rows for the series, read-only, signed in only (*proposed*
   `unlocksBySeriesOptions(userId, seriesId)`); `useEntitlement()`. Watched and New need
   progress, which D21 builds: pass empty inputs, marked `// TODO(progress)` (*proposed*
   marker; D21 replaces it).
6. **A tap on a tile:**
   - playable, in the series player: the sheet closes and the player moves to that page.
     Try `router.dismissTo({ pathname: "/series/[id]", params: { … episode } })`, and
     **verify** it lands on the open player rather than opening a second one; if it doesn't,
     hand the pick over in memory and `router.back()`;
   - playable, from Watch: the sheet is replaced by the series player at that episode
     (`router.replace`, never stacked), `from: "feed"`;
   - locked: the lock moment (step 12), which replaces this sheet, never stacks on it;
   - offline, a locked tile's label says it needs a connection, and a tap does nothing.
   Send `episodes_sheet_opened` (`series_id`, `from`) once per open, and `episode_picked`
   (`series_id`, `from`, `number`, `access`) per pick.
7. **Openers** (D19's `TODO(episodes)`): the rail's Episodes control (`from: "rail"`), the
   series title on Watch and in the player, and the player's "Episode 7 of 66" capsule
   (`from: "title"`).
8. **States** (design § 10.5): loading is the header and thirty `bg` tiles without numbers;
   a failure is one line and "Try again" in place of the grid; offline, the grid comes from
   the cache. **Screen readers:** "Episode 13, locked" and "Episode 7, playing now" (the
   design's), and "Episode 3, watched", "Episode 9, unlocked", "Episode 14, new"
   (*proposed*); the ranges stay a radio group.

### Part C — the series player

9. **`src/app/series/[id].tsx`** (design § 10.3): `presentation: "fullScreenModal"`,
   `animation: "slide_from_bottom"` (a fade with Reduce Motion, as `_layout.tsx` does
   today) and **`gestureEnabled: false`**: a downward swipe is the previous episode, never
   a dismiss. Params: `id`, `episode` (a number, § 3.2) and `from` (*proposed*: `feed`,
   `resume`, `alert`, `discover`, `search`, the values `episode_started` takes, § 13.2).
   Without `episode` it opens episode 1, marked `// TODO(progress)`: D21 makes it the
   resume point.
10. **A vertical paging list** of the live episodes, one page per screen height, built as
    D19's feed list is (exact `getItemLayout`, opening at `episode`'s index), with pool
    players for the page on screen and its neighbours only. While the series player is
    up, Watch's cards give up their players: no player in two views (§ 7.2). Prefetch the
    next three episodes' URLs (§ 7.3). On each page, with D19's parts: the top scrim; the
    close button (`chevron.down`); a glass capsule "Episode 7 of 66" (the count is
    `episode_count`) with a small chevron; the captions toggle (`teal` when on); More; the
    rail, as on Watch; the bottom scrim (360 pt, design § 5.3), the series title, one line
    of logline, and the scrubber with elapsed and remaining time in tabular figures.
    Paused: the centred 72 pt glass play button.
11. **Controls hide** after 3 s of playback, with a 250 ms fade (none under Reduce Motion).
    A tap toggles play and pause and shows them; double-tap likes, as on Watch. **With a
    screen reader on, they never hide.**
12. **The lock moment,** one hook (*proposed* `useLockMoment()`): a guest gets
    `requireAccount("unlock")`; a member never reaches it; anyone else reaches
    `// TODO(unlock)`, where D26 opens `/unlock/[episodeId]` (§ 11.5), replacing the
    Episodes sheet when the tap came from it. Callers: a locked tile, the chapter card
    before a locked episode, and a swipe that settles on a locked page. A locked page: the
    series poster dimmed to 72% `bg`, a lock, "Episode 13 is locked" (design § 11.3), the
    top bar, no rail and no scrubber.
13. **More,** a native menu (*verify* `MenuView` from `@expo/ui/community/menu`, installed,
    in Expo Go and the build): Speed (0.75×, 1×, 1.25×, 1.5×, 2×, *proposed*;
    `playbackRate`, pitch kept), for this visit; "Data saver", marked `// TODO(data-saver)`
    for D29; "Report a problem", opening `/support` with the episode named (the series
    and episode ids go in the message's context, never typed by the viewer). This page
    also rewrites the support form's topics for video in `src/lib/support.ts` (*proposed*:
    "Watching", "Coins and Unlimited", "Account", "Something else"; today's name reading
    and listening), with its tests. The captions toggle flips
    `captionsOn` in the `player-settings` store (§ 8.4); if D18 and D19 didn't create it,
    create `src/store/player-settings-store.ts` with `autoplayNext` and `captionsOn`
    (*proposed*, as D29 names them), both on, a version and a `migrate`. The caption layer
    is D29's: `// TODO(captions)`.
14. **States:** loading is the poster under D19's loading look, never a spinner on black;
    no live episodes, "No episodes yet"; a series no longer published, "This series isn't
    available" with "Back to Watch" (both *proposed*); a playback error is D19's card with
    Try again; offline, design § 11.3's "You're offline" · "Talebrim plays again when
    you're back online. Your list is still here."

### Part D — auto-advance

15. **The chapter card** (design § 6.1; *proposed* `src/components/series/chapter-card.tsx`),
    on Watch (D19's `TODO(auto-advance)`) and in the player, at `playToEnd` (`loop` stays
    off): the last frame dims to 72% `bg`; the series name (Subheadline); "Episode 8"
    (Display); the 80 pt ring (a 4 pt `body` 20% track, an `ember` arc filling linearly over
    3,000 ms, a play icon, labelled "Play episode 8 now"); "Next episode in 2" beneath;
    "Stay here", which leaves Replay and Next. Under Reduce Motion the arc doesn't move; the
    number counts down alone. At 0, or a tap on the ring: in the player, the next page plays
    (no scroll animation under Reduce Motion); on Watch, the series player opens at the next
    episode with `from: "feed"`, already buffered: hand it to a pool player when the card
    appears (§ 4.2, § 7.3). Send `autoplay_next` (`played` or `cancelled`).
16. **The countdown runs** only while its screen is focused, the app is in front
    (`useIsForeground()`) and no screen reader is on. A sheet opening stops it; focus
    returning starts it again from 3. Autoplay off shows Replay and Next at once.
17. **Before a locked episode** the card shows "Episode 13" with a lock in the ring's place
    and calls the lock moment: "the unlock sheet rises over the card instead".
18. **The end card** (§ 7.5 step 4, design § 6.1), when no live episode follows: "You've
    finished {series}"; for an `ongoing` series also "New episodes are coming" and, if it
    isn't saved, the My List control, marked `// TODO(my-list)` for D22; two Picked for You
    posters from D19's ranking (`endCardPicks()`, with their reasons), each opening the
    series player with `from: "feed"` (*proposed*); an outlined "Back to Watch".
19. **Back** (the close button, Android back) returns to Watch at the same card (§ 4.2
    step 3); a card that opened the player by auto-advance comes back on Replay and Next.
20. **A sheet pauses the story** (§ 7.5 step 6, design § 15 change 16): Watch and the
    player pause when their screen loses focus, and play on from the same frame when it
    returns, if they were playing. Extend D19's focus handling; never a second one.

## Checks

- `npm run typecheck`, `npm run lint`, `npm test`; `grep -rn
  "TODO(episodes)\|TODO(auto-advance)" src` finds nothing. Export the iOS bundle, then the
  Android one, one at a time, outside the repo (AGENTS.md § Linting and Validation): Android
  must keep building.
- **Read over Metro, on the iPhone** (AGENTS.md § Running the development build on the
  phones): `currentTime` just before a sheet opens and just after it closes (the same frame,
  within 0.25 s); the countdown stopping while a sheet is up; from the countdown's end to
  the next first frame (`onFirstFrameRender`), five times (target 500 ms, § 5.3); no player
  held by two views.
- **Originality** (design § 13, "Episode list" and "Between episodes"): five wide tiles with
  the mark under the number, an ember ring on the tile playing, a segmented range control,
  no synopsis tab, no "Watch Full Series" button. List the differences; the owner compares
  with the research screenshots, which never enter either repository.

## iOS checklist (must pass: the owner's iPhone)

Every step runs in Expo Go or on the development build: nothing here is native.
1. Watch's rail → Episodes: the sheet opens at about 70%, the episode pauses; closing it
   plays on from the same frame. The same from the series title.
2. The long series: "1–30 | 31–60 | …", opening on the playing range; free, locked and
   playing tiles; VoiceOver says each.
3. A tile from Watch opens the series player at that episode; a tile from the player's
   capsule moves the page, with one player.
4. An episode ends: the card, the ring, "Next episode in 3, 2, 1", then the next episode
   with no black frame. "Stay here" leaves Replay and Next; Replay starts it again.
5. Open the Episodes sheet during the countdown: it stops; close it: it starts from 3.
6. As a guest, the countdown into a locked episode opens the sign-in sheet; signed in, the
   card shows the lock (`TODO(unlock)` until D26). A swipe onto a locked page shows it.
7. The last episode: the end card; "New episodes are coming" on the ongoing series.
8. A downward swipe on the first episode never closes the player; the close button returns
   to Watch at the same card, on Replay and Next after an auto-advance.
9. Reduce Motion: no arc, no fades. VoiceOver: the countdown waits; the controls stay.
10. The largest text size: the sheet reflows; nothing over the video passes 1.5×. On iOS 26
    the sheet is `raised`, not glass.

## Android checklist (run in D32a, the Android pass)

Steps 1–9 on the itel with TalkBack and Remove animations, plus: the drawn grabber; Android
back closes the sheet, then the player; no feed card flickers when the player takes its
player (`textureView`, § 7.2).

## Record it

A Decisions entry, "D20 as built": the routes and their options; how a pick reaches the open
player; the markers left (`TODO(progress)`, `TODO(my-list)` on the end card, `TODO(unlock)`,
`TODO(captions)`, `TODO(data-saver)`); the times to first frame; what was and wasn't seen on
the iPhone; and the new copy for the owner (step 1's sentences, "No episodes yet", "This
series isn't available", the speeds, the tile labels). Commit only if the owner asks. End
the report with § Owner reminders' open items, one line each.

Do not:
- open the unlock sheet, write `episode_unlocks` or spend coins (D26); record progress
  (D21); save a series (D22); open comments (D23); draw captions (D29).
- stack two sheets, present a sheet from a sheet, or put one player in two views.
- run the countdown behind a sheet, in the background, or animated under Reduce Motion.
- hard-code a count, a title or a price: every number comes from the data (§ 12.2).
- give a Pressable both a `className` and a `style` function (`usePressed()`).
- add a library, or let the Android bundle stop exporting.

Sources: architecture § 3.2, § 3.3, § 4.2, § 4.3, § 5.3, § 6.6, § 7.2–§ 7.5, § 8.2–§ 8.4,
§ 11.5, § 12.1, § 13.2; design § 3.1, § 5, § 6.1, § 6.2, § 7, § 9, § 10.2–§ 10.5, § 11, § 13,
§ 15; react-native-screens 4.26.2 (`src/types.tsx`); expo-router 57.0.22
(`build/global-state/router.d.ts`); `.claude/skills/expo-router/references/form-sheet.md`;
expo-video for SDK 57, https://docs.expo.dev/versions/v57.0.0/sdk/video/ .
