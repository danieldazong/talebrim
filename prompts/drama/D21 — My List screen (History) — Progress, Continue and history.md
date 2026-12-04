Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D21 — App: progress, Continue and history

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 2.2, § 4.9, § 4.10, § 8.3–§ 8.8, § 9.3, § 9.8,
> § 12.1, § 12.4, § 13.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 9, § 10.11, § 11.3, § 13),
> prompt 16 (the parity writer) and the code on the `ios` branch that day: `src/lib/parity/`,
> `src/hooks/use-continue.ts`, `use-library.ts`, `src/lib/library.ts` and
> `src/app/(tabs)/library.tsx`. Testing order: iPhone first, Android in D32a (the owner,
> 2026-12-02). Review it against the code and AGENTS.md before building ("Review prompt D21
> against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: adapted, plus one new part.** The parity writer's proven design, reduced to one
> medium (§ 8.7); Continue and M7's Library, turned to series. New: a guest's progress on the
> phone, and its merge at sign-in.
>
> **Why here.** The series player (D20) is what records. Everything that resumes reads this
> page's data: Watch's first card, History, the Episodes sheet's Watched and New marks (D20's
> `TODO(progress)`), My List's Saved rows (D22), alerts landing on the exact second (D22) and
> Discover's Continue shelf (D24).
>
> **The calls the owner may flip:**
> - **The writer's session copy is a session-only store, `src/store/progress-store.ts`
>   (*proposed*),** as the parity slice was; architecture § 8.4 lists none. Never persisted:
>   a stale copy that later loses to the server is worse than none (prompt 16). *(Flip:
>   module state in the writer, read through the query cache.)*
> - **`completed` is sticky:** the writer sends `completed: true` once and never `false`, so
>   a rewatch never un-watches an episode. *(Flip: a rewatch past its first seconds clears
>   it.)*
> - **A finished episode, or one within 5 s of its end, plays from its start** (the reader
>   app's `REPLAY_WITHIN_MS`). *(Flip: from where it stopped.)*
> - **An episode never waits for the network to start:** it starts from the newest place the
>   phone knows (this session's copy, else the cached row); a newer row from another device
>   applies at the next open, as the reader's text never moved under it. *(Flip: wait up to
>   a second for a fresh row.)*
> - **Sign-out flushes progress and releases alerts side by side, each within 2 s,** as
>   `use-sign-out.ts` does today, though § 8.8 lists them as steps 2 and 3. *(Flip: one
>   after the other, up to 4 s offline.)*
> - **A guest has History, from the phone's progress; Saved shows its empty state.** *(Flip:
>   History asks a guest to sign in.)*
> - **The tab opens on Saved,** its first segment, as M7 opened on Books. *(Flip: History.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D20 is done:** the series player, the chapter card and the Episodes sheet, with
   `TODO(progress)` where they need progress (`grep -rn "TODO(progress)" src`).
2. **D04's objects are live and typed:** `watch_progress` with its progress clock (a
   before-insert-or-update trigger setting `updated_at`), `merge_guest_progress(p_rows)` and
   `continue_watching(p_limit)`, in a regenerated `src/types/database.ts`. Read D04's
   migration for three facts this page depends on: `user_id` and `completed` defaults, the
   row shape `merge_guest_progress()` takes, and what `continue_watching()` returns (and
   whether it keeps series the viewer has caught up on: History needs them; if it drops them,
   stop and report).
3. **D19's feed order and D16's tab skeleton exist** (`src/app/(tabs)/my-list.tsx`).
4. **The iPhone can run it:** Expo Go (`npx expo start --go`) or D18's development build.
   Nothing here is native.
5. **Reader B, the second test account,** signs in by code on the development instance
   (`docs/AGENTS-READER-V1.md`, Decisions — 2026-09-28, "Audio storage policy").

If any is false, say which and stop.

## Steps

### Part A — the rules and the writer, tested first

1. **Read prompt 16's design at the tag** (D16 removed it): `git show
   reader-v1-final:src/lib/parity/writer.ts`, `reconcile.ts`, their tests,
   `src/hooks/use-parity-sync.ts` and `src/store/parity-store.ts`; and the record,
   `docs/AGENTS-READER-V1.md`, Decisions — 2026-09-24, "Parity writer (prompt 16)". Carry the
   design over; leave reading, listening and `last_mode` behind.
2. **`src/lib/progress/rules.ts`** (*proposed*, like every name in it), pure:
   - `FINISHED_AT = 0.9` and `isFinished(positionSeconds, durationSeconds)` (§ 8.7) are
     D19's, in `lib/video/rules.ts` (made there for `episode_finished`): import them, never
     a second copy (D19's review, 2026-12-04);
   - `reconcile(session, server)`, prompt 16's rule unchanged: no server row, keep; no
     session copy, adopt; session dirty, keep (it lands last, so it is the newest by the
     server's clock); session clean and the row's `updated_at` later than its `syncedAt`
     (or never synced), adopt. Server times are compared as microseconds
     (`serverTimeMicros()`, from the old `reconcile.ts`); a device clock never is;
   - `startSeconds(place, durationSeconds)`: 0 when finished or within 5 s of the end;
   - `resumeEpisode(rows, episodes)`: the newest row of the series (by the server's
     `updated_at`; a guest's by the phone's own record order); if it is finished, the next
     live episode by number; with none after it, caught up (null);
   - `episodeProgress(number, count)`: "Episode 13 of 66" and the fraction 13/66, clamped;
     "Episode 13" and no line without a count (M7's `chapterProgress()` rule);
   - `hasNewEpisode({ latestEpisodeAt, followedAt, lastWatchedAt })`: the series'
     `latest_episode_at` later than the later of the other two (all server times; D22
     passes `followedAt`);
   - `leftEarlyPercent()`, and a played-seconds counter that adds only forward steps of at
     most 2 s while playing, so a scrub never counts.
3. **The session store,** `src/store/progress-store.ts` (*proposed*, not persisted): per
   episode `positionSeconds`, `durationSeconds`, `completed`, `syncedAt` (a server time) and
   `dirty`; `clear()`. Only the writer writes it.
4. **The guest store,** § 8.4's `guest-progress`, in `src/store/guest-progress-store.ts`,
   persisted per phone as `talebrim.store.guest-progress` (both *proposed*), with
   `version: 1` and a `migrate` from its first commit: per episode `episodeId`, `seriesId`,
   `positionSeconds`, `durationSeconds`, `completed` and `recordedAt` (the phone's clock,
   used only to keep the newest 200 and order a guest's own rows). Not on the hydration
   gate; its readers wait for it.
5. **`src/lib/progress/writer.ts`** (§ 8.3, § 8.7), the one writer of `watch_progress`;
   module state, no React. Its function names are *proposed*, after their parity namesakes:
   - `recordProgress({ episodeId, seriesId, positionSeconds, durationSeconds })`, in whole
     seconds, ignoring a record equal to the copy it holds. The session copy is written
     first, dirty; signed in, one write per episode is queued (a newer one replaces it); a
     guest's goes to the guest store and never to the server (§ 8.6).
   - `markFinished(...)`, at 90% or `playToEnd`: `completed: true`, then `flush()`.
   - `DEBOUNCE_MS = 2_000`, `MAX_WAIT_MS = 10_000`, `MAX_ATTEMPTS = 3`, retries after 2 and
     8 s (§ 8.7; the parity constants). **Each record also checks the wait itself:**
     Android runs no timer in the background (AGENTS.md § Standing lessons), and
     picture-in-picture plays there.
   - The upsert: `.upsert(row, { onConflict: "user_id,episode_id" }).select(COLUMNS)
     .single()`, sending `episode_id`, `series_id`, `position_seconds`, `duration_seconds`
     (the catalogue's, else the player's) and, only when finished, `completed: true`. Never
     `user_id` (the column's default), `updated_at` (the server's clock) or `completed:
     false`.
   - One request per episode at a time; offline it waits for `onlineManager`; a refusal
     coded 22 or 23 (bad data, a deleted episode) is dropped and the copy marked clean;
     anything else stays dirty and retries; a write recorded under another account is
     dropped (`setProgressUser()`, set during render in `src/components/providers.tsx` beside
     the token getter, as `setParityUser()` was).
   - `flush()`, `flushWithin(ms)`, `clearProgressQueue()` and `adoptServerProgress()`, as
     their parity namesakes.
   - On a save, the returned row goes into the series' progress cache (`setQueryData`, no
     refetch) and the Continue key is marked stale with `refetchType: "none"`: a flush never
     fetches.
6. **Tests,** in `src/lib/progress/__tests__/` (Supabase stubbed at its one call, as the old
   writer test did): the session copy first; ten records sending one write, of the last;
   only those columns, `completed: true` once and never `false` after a lower place; a flush
   sending at once; the max wait with timers and with none running; a failure staying dirty
   and retrying, three attempts per trigger; a 23 refusal dropped; another account's write
   dropped; offline waiting and sending on reconnect; a newer place staying dirty when an
   older one is confirmed; one row per episode however they interleave; a guest never
   reaching Supabase; the guest store keeping 200; every rule of step 2. Break each once: a
   test fails.

### Part B — wiring

7. **Record from the active player only,** where D18's pool reports `timeUpdate` (Watch's
   card on screen, or the player's page). Every write names its own episode, never "the
   current one". Pause, a change of episode (a swipe, the chapter card moving on, closing the
   player) and the end of a seek record and flush.
8. **`src/hooks/use-progress-sync.ts`** (*proposed*, the old `use-parity-sync.ts`), in the
   root layout: leaving the foreground (`background` or `inactive`) flushes; returning
   invalidates the viewer's progress keys, so another device's newer row wins next time.
9. **The merge at sign-in** (§ 4.10), in the same hook: once a user id appears, the phone is
   online and the guest store holds rows, call `merge_guest_progress(p_rows)` once, with
   every row in the shape D04 takes. Success clears the guest store and invalidates the
   progress keys; a failure keeps it for the next start or return. The server's own rows win
   (§ 9.8), so no time is compared. The store belongs to the phone: sign-out leaves it.
10. **Sign-out** (§ 8.8): `useSignOut()` runs `flushWithin(2_000)` beside
    `releaseAlertsWithin(2_000)`; `clearUserScopedState()` calls `clearProgressQueue()` and
    clears the session store, after D18 has released the pool, so nothing records under the
    next account.

### Part C — reading it

11. **Queries,** `src/lib/queries/progress.ts`, under D17's key roots
    (`progress.bySeries(userId, seriesId)` and `progress.continue(userId)`; persisted, as
    the catalogue is). The file, the keys and the two functions are *proposed*:
    - `progressBySeriesOptions(userId, seriesId)`: the viewer's rows of one series
      (`episode_id, position_seconds, duration_seconds, completed, updated_at`; the
      `(user_id, series_id)` index);
    - `continueWatchingOptions(userId)`: `continue_watching(100)`, one row per series,
      newest first, with the episode to resume.
    A guest's equivalents come from the guest store through the same rules.
12. **The series player and the Episodes sheet** (every D20 `TODO(progress)`): without
    `episode`, the player opens at `resumeEpisode()`; any episode starts at
    `startSeconds()` of the newer of the session copy and the cached row (`reconcile()`),
    fetched fresh on open and **never waited for**; a tile plays from where the viewer left
    it. Watched is `completed`; New is an episode whose `published_at` is later than the
    viewer's newest `updated_at` in that series (signed in only: a guest's rows carry no
    server time).
13. **Watch's first card** (§ 4.9, § 12.1 rule 1): when D19's feed builds its order (a cold
    start or a refresh, never under the viewer's finger), a returning viewer's newest Continue
    row with an episode to resume goes first, at its second, and its series isn't repeated
    later. `feed_card_viewed`'s `reason` for it is `resume` (*proposed*). A locked resume
    episode shows D20's locked page and lock moment: the cliffhanger is the money moment
    (§ 2.2).
14. **The My List tab,** `src/app/(tabs)/my-list.tsx` (§ 8.2, design § 10.11), adapted from
    `src/app/(tabs)/library.tsx`, `src/hooks/use-library.ts` and `src/lib/library.ts` (at the
    tag if D16 removed them): the large title "My List", then today's `SegmentedControl` on
    the `surface` track, "Saved | History", over one list.
    - **Saved** is design § 10.11's empty state, "Add a series with My List, on Watch or
      Discover, and it shows up here.", with a secondary "Go to Discover"; its data is
      `// TODO(my-list)` for D22.
    - **History** lists every Continue row, newest first. The row, for both segments
      (*proposed* `src/components/my-list/series-row.tsx`): 104 tall, `raised` hairlines;
      the poster, 56 × 84, radius 10; the title (Headline); "Episode 13 of 66" (Subheadline
      `muted`, of `episode_count`); a 120 pt `ember` line at 13 of 66; the `teal` "New
      episode" pill when `hasNewEpisode()`. A tap opens the series player at the resume
      point (`from: "resume"`); a caught-up series opens its last episode from the start.
      One element for a screen reader: "{title}. Episode 13 of 66. New episode.", with only
      the parts that are known.
    - **States:** loading, skeleton rows under the real header; History empty, "Series you
      watch show up here." (*proposed*); failed, one line and "Try again"; offline, the
      cached rows, or design § 11.3's offline lines with nothing cached.
    - **On focus,** `flush()` first, then refetch Continue if stale (the old
      `use-continue.ts` order), so a row never shows the place before the one just left.
15. **Continue for Discover:** export `useContinueWatching()` (*proposed*, adapted in
    `src/hooks/use-continue.ts`) with the rows and their state; D24 draws the shelf.

### Part D — events (§ 13.2)

16. `episode_started` at an episode's first frame, once per start (a swipe away and back is
    a new start; a pause or a trip to the background isn't), with `series_id`,
    `episode_id`, `number`, `from` (the player's route param for its first episode, `series`
    for the next ones; `feed` or `resume` on Watch) and `access` (`playback`'s status).
    `episode_finished` once per start, at 90% or `playToEnd`, with `seconds_watched` from
    the played-seconds counter. `episode_left_early` once per start when the episode stops
    being the active one unfinished, with `percent` (0–89); never for a trip to the
    background. Ids and numbers only (§ 13.1).

## Checks

- `npm run typecheck`, `npm run lint`, `npm test`; `grep -rn "TODO(progress)" src` finds
  nothing; export the iOS bundle, then the Android one, outside the repo: Android must keep
  building.
- **The database, read only** (the dashboard repo's linked CLI; counts and flags, nothing
  else): after rapid swipes, one row per `(user_id, episode_id)`; `updated_at` moves with
  each write; a finished episode is still `completed` after a rewatch.
- **Read over Metro, on the iPhone** (AGENTS.md § Running the development build on the
  phones): the session store and the writer's queue while watching; the guest store before
  and after sign-in; the Continue rows.
- **Originality** (design § 13, "Signals"): no counts, no flames, a "New episode" pill at
  most.

## iOS checklist (must pass: the owner's iPhone)

Every step runs in Expo Go or on the development build: nothing here is native.
1. Watch an episode for 20 s, swipe to the next series and back: it starts at the same
   second (±1).
2. Mid-episode, go to the Home Screen, then force-quit; reopen: Watch's first card is that
   episode at that second.
3. Let an episode pass 90%: its tile shows Watched; at the next launch the first card is the
   next episode.
4. Rewatch a watched episode halfway: its tile stays Watched.
5. As a guest, watch two episodes, then sign in by email code: History lists them, the
   database holds them, and the guest store is empty (read over Metro).
6. Turn off Wi-Fi and data mid-episode: it plays its buffer; reconnect: the place lands
   (the queue empties).
7. Sign out with a place queued, then sign in as reader B: neither account shows the
   other's History.
8. My List → History: the rows, lines and pills; a tap lands on the exact second.
9. VoiceOver reads each row as one element; at the largest text size the rows grow.

## Android checklist (run in D32a, the Android pass)

Steps 1, 2, 3, 6 and 8 on the itel, plus, once picture-in-picture works (D18, D29): an
episode playing in it, with Talebrim in the background, still sends its place within about
10 s (the record-side wait; Android runs no JS timer there).

## Record it

A Decisions entry, "D21 as built": the constants, the two stores, the merge's row shape and
its proof, what `continue_watching()` returns, the times measured, what was and wasn't seen
on the iPhone, and the copy for the owner ("Series you watch show up here.", the row's spoken
label). Commit only if the owner asks. End the report with § Owner reminders' open items,
one line each.

Do not:
- write `watch_progress` anywhere but `src/lib/progress/writer.ts`, or send `user_id`,
  `updated_at` or `completed: false`.
- compare a device clock with a server time.
- persist the session store, or keep a guest's progress anywhere but its store.
- wait on the network before an episode starts, or move a playing episode when a newer row
  arrives.
- show a toast, an alert or a spinner for a background save.
- build Saved's data (D22), Discover's shelf (D24) or anything to do with unlocking (D26).
- let the Android bundle stop exporting.

Sources: architecture § 2.2, § 4.9, § 4.10, § 5.2, § 8.3–§ 8.8, § 9.3, § 9.8, § 12.1,
§ 12.4, § 13.1, § 13.2; design § 9, § 10.11, § 11.3, § 13; `prompts/16 — The parity
writer.md`; `docs/AGENTS-READER-V1.md`, Decisions — 2026-09-24 ("Parity writer (prompt
16)"), 2026-09-25 ("M7 as built") and 2026-10-02 ("Autoplay with the screen off stalled;
fixed"); the tag's `src/lib/parity/` and its tests.
