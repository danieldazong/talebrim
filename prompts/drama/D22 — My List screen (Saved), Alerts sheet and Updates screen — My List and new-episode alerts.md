Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D22 — App: My List and new-episode alerts

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.1, § 3.3, § 4.8, § 8.5, § 9.3, § 9.5, § 10.6,
> § 12.2–§ 12.4, § 13.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 9, § 10.2, § 10.11, § 10.14,
> § 11.3, § 15 changes 3, 7, 8 and 13), prompts 21, 23a and 28e, and the code on the `ios`
> branch that day: `src/hooks/use-my-list.ts`, `src/lib/push.ts`, `src/lib/alerts.ts`,
> `src/hooks/use-alerts.ts`, `src/app/alerts.tsx`, `src/store/notifications-store.ts` and
> the Updates files. Testing order: iPhone first, Android in D32a (the owner, 2026-12-02).
> Review it against the code and AGENTS.md before building ("Review prompt D22 against the
> code and AGENTS.md, and revise it."), then stop.
>
> **Kind: adapted, then verified on a build.** My List's writer, the alerts client and
> Updates, turned to series and episodes; then prompt 28e's proof of Apple's push service,
> carried here, once the iOS development build exists. The server side is D07's.
>
> **Why here.** Progress (D21) gives Saved its rows and an alert its exact second; the
> series player (D20) is where a tap lands; D07's `notify-new-episodes` is live. Discover
> (D24) puts the bell on this page's Updates.
>
> **The calls the owner may flip:**
> - **A guest's My List opens the sign-in sheet** (reason `follow`); nothing is kept on the
>   phone for later. *(Flip: keep a guest's saves and upload them at sign-in, as progress
>   is.)*
> - **Saved lists newest saved first.** *(Flip: series with a new episode first.)*
> - **An unwatched saved series reads "66 episodes", with no line** (*proposed* copy).
>   *(Flip: "Episode 1 of 66".)*
> - **The alerts sheet keeps its other states** (on, blocked, unavailable), reworded, for
>   the rows that open it from Profile, Updates and later Settings; only the first-time
>   explanation is designed (§ 10.14). *(Flip: those rows open the phone's settings.)*
> - **No banner over a player:** with Watch or the series player in front, an alert goes to
>   the notification list only, today's quiet-banner rule extended (§ 12.3). *(Flip: hide
>   only the banner for the series on screen.)*
> - **An Updates row opens the series at the viewer's resume point** (§ 12.4: the unfinished
>   episode appears in Updates); **an alert opens its own episode** (§ 4.8, § 10.6).
>   *(Flip: Updates rows open their episode too.)*
> - **Updates needs an account:** a guest sees the `follow` reason and Sign in. *(Flip:
>   guests see new series, "seen" kept on the phone.)*
> - **`episode_started`'s `from` gains `updates`** (*proposed*; § 13.2 has no value for it).
>   *(Flip: report it as `alert`.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D21 is done:** progress, `useContinueWatching()`, and the My List tab with History;
   `grep -rn "TODO(my-list)" src` finds the rail's (D19), the end card's (D20) and Saved's
   (D21).
2. **D04's `follows` and D07's alert side are live:** `episode_alerts`, `series_alerts`,
   the three steps and `notify-new-episodes` on its schedule. Read the function, read only,
   in `C:\Users\PC\Desktop\story-app-dashboad\supabase\functions\notify-new-episodes\`, and
   note the Android channel id it sends on and the data each alert carries (the series, and
   the episode as an id or a number). This page matches both and changes neither.
3. **`push_tokens` and `set_push_token(p_token, p_enabled, p_platform)` are unchanged**
   (§ 9.5).
4. **The iPhone:** Expo Go runs alerts with Expo Go's own token, over Expo's Apple key
   (`docs/AGENTS-READER-V1.md`, Decisions — 2026-10-06, "Alerts in Expo Go on the iPhone").
   Talebrim's own token, through Apple's push service (APNs), needs D18's iOS development
   build and the push key EAS made at its first iOS build. With both on one account, turn
   alerts off in Expo Go first, or every alert arrives twice.

If any is false, say which and stop.

## Owner tasks for this prompt

**1 · The dashboard** (talebrim.com → Series → a series → Episodes, D12) — *during the
checks, a minute each time.* Publish an episode (now) in a series on the account's My List;
the job announces it within about a minute (§ 10.6). A series alerts at most once in 2
hours (§ 12.3), so each test uses a series that hasn't alerted in that time, or the agent
reads D07's job report to show the episode was held, not lost. The agent never publishes:
the app's side writes no catalogue table (rule 2).

**2 · Expo Go on the iPhone** — signed in to the same Expo account as the terminal (`npx
expo login`; the avatar in Expo Go), with Metro started by `npx expo start --go`.

## Steps

### Part A — My List

1. **Queries,** `src/lib/queries/follows.ts` (*proposed*; from `library-items.ts`):
   - `followsByUserOptions(userId)`: `follows` with the series embedded from
     `series_catalog` (`!inner`, so a series taken down leaves the list), newest first.
     **Verify the embed over HTTP** under a viewer's token, as M7's was
     (`docs/AGENTS-READER-V1.md`, "M7 as built"); otherwise two requests, never one per row.
   - `addToMyList(seriesId)`: `.upsert({ series_id }, { onConflict: "user_id,series_id",
     ignoreDuplicates: true })`, so a repeated add is a no-op. Never `user_id`: check D04
     gives the column the caller's id as its default, as `library_items` had; if not, stop
     and report.
   - `removeFromMyList(seriesId)`: `.delete().eq("series_id", seriesId)`; RLS scopes it.
2. **The writer,** `src/hooks/use-my-list.ts` adapted: `useMyList(seriesId, from)`
   (*proposed*) returns whether the series is saved (unknown while My List loads) and
   `toggle()`.
   - A guest: `requireAccount("follow")`, nothing else.
   - Optimistic, as today: cancel, snapshot, write the new list (an add goes first, built
     from the series row the caller holds), roll back on an error and say "Couldn't update
     My List"; `scope: { id: \`my-list:${seriesId}\` }`; the list's own `mutationKey`, so
     only the last change to settle refetches; paused offline and never persisted.
   - While unknown, a tap adds (an add is idempotent) and never removes.
   - A screen reader hears "Added to My List" or "Removed from My List" at the tap
     (design § 11.3).
   - After the server confirms: `series_followed` or `series_unfollowed` (`series_id`,
     `from`: *proposed* `rail` or `end_card`); the first confirmed add asks about alerts
     (step 10).
3. **The controls** (D19's and D20's `TODO(my-list)`): the rail's My List and the end
   card's. `plus`, then a `teal` disc with an `ink` `checkmark` (design § 9, Action rail);
   the tag reads "My List" in both states and never shows a number (§ 12.2); the same toggle
   semantics D19 gave Like. A second tap removes, with no question (design § 10.2).
   **Viewers never read "follow"** (design § 15 change 13); `follows` and `series_followed`
   stay in code and data.
4. **Saved** (D21's `TODO(my-list)`): D21's row, with "Episode 13 of 66" and its line from
   the Continue rows, or "66 episodes" and no line for an unwatched series; the "New
   episode" pill from `hasNewEpisode()` with the save time as `followedAt`; a tap opens the
   series player at the resume point (`from: "resume"`); design § 10.11's empty state.
   Refetch on focus.
5. **Catalogue sync** marks My List's key stale on every catalogue change (a title, a
   poster, a series taken down), as `isLibraryQuery()` did; add it if D17's sync lacks it.
6. **Tests** (`src/lib/__tests__/library.test.ts`, adapted): an add goes first once, a second
   add changes nothing, a remove drops it; the unknown-state rule; Saved's line and pill.

### Part B — alerts

7. **`src/lib/push.ts`:** `ALERTS_CHANNEL_ID` becomes the channel `notify-new-episodes` sends
   on (D07; *proposed* `episode-alerts`), named "New episodes", described "New episodes of
   the series on your My List." (*proposed* copy), high importance, its content hidden on a
   secure lock screen (adult series). `ensureChannel()` also deletes `chapter-alerts` and
   `new-chapters`. The comments speak of episodes. Everything else stays: the token path,
   `set_push_token()` with the platform, one server call at a time, the token-loop fix
   (2026-10-01), and Expo Go running push on the iPhone.
8. **`src/lib/alerts.ts`:** `alertTarget(data)` (*proposed*) replaces `alertBookId()`: the
   series id (it must pass `isUuid()`) and the episode as D07 sends it (an id passing
   `isUuid()`, or a whole number above 0); anything else is null. `ALERTS_UNAVAILABLE_LINE`
   reads "New episode alerts work in the Talebrim mobile app."; `shouldAskForAlerts()` and
   `alertsStatusWords()` keep their rules.
9. **The explanation sheet,** `src/app/alerts.tsx` (design § 10.14, § 15 changes 3 and 7):
   a native form sheet (`presentation: "formSheet"`, `sheetAllowedDetents:
   "fitToContents"`, *verify* on both phones; the grabber; `raised` content), with D20's
   Sheet close button.
   - **Off:** "Know when new episodes arrive" (Title 2); "We'll send an alert when a series
     on your My List gets a new episode. You can turn this off anytime in Settings."; one
     ember "Continue", which opens the system's prompt (already granted, it turns alerts
     on). No "Not now": the close button, a swipe or Android back declines, counted once
     when the screen goes without Continue (a native swipe may not send `beforeRemove`:
     *verify*, and count it on unmount if not). Nothing is offered for saying yes (Apple
     5.1.2(i)).
   - **On** (*proposed*): "New episode alerts are on", "We'll let you know when a series on
     your My List gets a new episode.", an outlined "Turn off".
   - **Blocked:** `alertsBlockedLine()` and an outlined "Open settings". **Unavailable:**
     the line and "Close". **Loading:** the skeleton.
10. **`src/hooks/use-alerts.ts`** (replacing D16's `TODO(alerts)`):
    - `useAskForAlerts()` keeps its rule: once per account, after the first add the server
      confirms, only where push runs, alerts off, not blocked, the screen in front. The
      sheet opens over the player, which pauses (D20).
    - `useAlertTaps()` opens `/series/[id]` with the alert's series, `episode` and `from:
      "alert"`, only signed in and past the age check (D17's gate), each tap once, a cold
      start included. A tap carrying no series (a `book_id` alert from the legacy
      `notify-new-chapters`, which still serves accounts with books on `library_items`
      until stage 7) opens nothing. `notification_opened` carries `series_id`.
11. **No banner over a player:** Watch and the series player call
    `useQuietAlertBanners()`.
12. **Words:** rows that say "New chapter alerts" (Profile, Updates) say "New episode
    alerts".
13. **Tests:** `push.test.ts` (the new channel made on Android only and the two old ones
    deleted; one registration when the fake reports the token after every fetch);
    `alerts.test.ts` (`alertTarget()` with good, malformed and legacy data; the words).

### Part C — Updates

14. **`src/lib/updates.ts`,** adapted: `buildUpdates(rows, follows, seenAt)` keeps episodes
    of saved series that went live within 30 days and after the series was saved;
    `buildNewSeries(series, follows, { joinedAt, seenAt })` (*proposed*, from
    `buildNewStories()`) keeps series published within 30 days and since the account joined,
    not on My List, dated by `published_at`. Rows are of kind `episode` and `series`
    (*proposed*). "Seen" stays a time on the server's clock, the `published_at` of the newest
    row looked at, kept on the phone (`updates-store`) and in the account's
    `unsafeMetadata.updates.seenAt`, the later winning. Words: "Episode 8: {title}" or
    "Episode 8", "New series", "{n} episodes", and the bell's label "Updates, 1 new series
    and 2 new episodes" (*proposed*).
15. **`src/lib/queries/updates.ts`:** `episodes_catalog` for the saved series' ids,
    `published_at` within 30 days, newest first, at most 100; its key under
    `updates.all(userId)` (*proposed* `updates.bySeries`), which catalogue sync marks stale
    (`isUpdatesQuery()`; check D17 kept it).
16. **`src/hooks/use-updates.ts`, `src/app/updates.tsx` and
    `src/components/updates/update-row.tsx`** (replacing D16's `TODO(updates)`): an episode row (the poster, the series title
    in `muted`, "Episode 8: {title}", its age, the `teal` "New" pill, a lock on an episode
    locked to the viewer); a series row ("New series", the title, "{age} · {n} episodes");
    a tap on either opens the series player at the resume point (`from: "updates"`); the
    alerts row on top; today's states, reworded; a guest gets the `follow` reason and Sign
    in. `useUnreadUpdates()` keeps returning the counts D24's bell shows. `updates_opened`
    carries `new_episodes` and `new_series` (*proposed*; § 13.2 doesn't list the event).
17. **Tests:** `updates.test.ts` adapted (episodes before the save left out, the window, new
    against seen, the new-series rules, the order, the label, the account copy read as
    untrusted) and catalogue sync marking the keys stale.

## Checks

- `npm run typecheck`, `npm run lint`, `npm test`; `grep -rn "TODO(my-list)" src` finds
  nothing; export the iOS bundle, then the Android one: Android must keep building.
- **The server, read only** (the dashboard repo's CLI; counts and `platform` only, never a
  token): the account's `push_tokens` rows; its `follows` rows; the job's report for the run
  after a published episode (`ticket_errors`, `receipt_errors` in `net._http_response`).
- **Read over Metro, on the iPhone:** the `notifications` store, the permission, My List's
  cache, the Updates rows and "seen".
- **Originality** (architecture § 1.2): no "Enable Daily Dramas?", no "Reminder Set", no
  notification card with a toggle; one Continue button.

## iOS checklist (must pass: the owner's iPhone)

In Expo Go, with Expo Go's token, unless marked **build**.
1. A guest taps My List: the sign-in sheet, with the `follow` reason.
2. Signed in: My List fills `teal` with a check and VoiceOver says "Added to My List"; a
   second tap removes it. In airplane mode the change shows at once and lands on reconnect.
3. The first add: the explanation sheet over the paused episode, once; Continue shows
   Apple's prompt; Allow; Profile's row reads On. Another account on the phone is asked once.
4. My List → Saved: the series, "Episode n of m" or "n episodes", and the pill after a new
   episode.
5. The owner publishes an episode in a saved series: within about a minute, a banner over
   Discover, none over Watch or the series player (it waits in Notification Center), and
   the alert on the Lock Screen with the app closed. A tap opens the series player at that
   episode, from a cold start too.
6. Updates: the episode, then a new series; the counts (over Metro, until D24 draws the
   bell); a tap lands at the resume second.
7. On a fresh install, Don't Allow: the sheet closes, the row reads "Off in Settings", Open
   settings opens them.
8. **Build:** steps 3, 5 and 7 again with Talebrim's own token through APNs (prompt 28e):
   `push_tokens` holds `platform = 'ios'`; the alert makes its sound; Turn off and sign-out
   release the token; delete the app, have an episode published, and the dead token is gone
   after that run. A development build's token is for Apple's sandbox: a TestFlight or App
   Store build is checked once more (D34).

## Android checklist (run in D32a, the Android pass)

- `adb -d shell dumpsys notification --noredact` lists the new channel at high importance,
  and neither old one.
- An alert pops up as a banner, except over a player; a tap opens the series player.
- Android 13 and later prompt only at Continue; the itel (Android 12) asks nothing.

## Record it

A Decisions entry, "D22 as built": the channel id and the alert data as matched with D07,
the embed's proof, what was and wasn't seen in Expo Go and on the build, and the copy for
the owner ("66 episodes", the sheet's on state, the channel's name and description, the
Updates words). Commit only if the owner asks. End the report with § Owner reminders' open
items, one line each.

Do not:
- show viewers the word "follow".
- reward turning alerts on, ask at launch, or ask more than once on the app's own initiative
  (Apple 4.5.4, 5.1.2(i)); send marketing alerts.
- write `push_tokens` by hand, or call `set_push_token()` outside `src/lib/push.ts`.
- change `notify-new-episodes`, its schedule or any server object: if the payload doesn't
  fit, report it for D07.
- send a test alert to anyone but the owner's accounts, or print a push or access token.
- draw the bell or its dot (D24), or let the Android bundle stop exporting.

Sources: architecture § 3.1, § 4.8, § 8.5, § 9.3, § 9.5, § 10.6, § 12.2–§ 12.4, § 13.2;
design § 9, § 10.2, § 10.11, § 10.14, § 11.3, § 15; `prompts/21 — M7 Library.md`,
`23a — New-chapter notifications.md`, `28e — iOS alerts (APNs).md`;
`docs/AGENTS-READER-V1.md`, Decisions — 2026-09-28 ("New-chapter alerts as built"),
2026-09-30 ("Alerts arrived but didn't pop up", "Updates inbox") and 2026-10-06 ("iOS alerts
as built", "Alerts in Expo Go on the iPhone", "The bell announces new stories"); Apple's App
Review Guidelines 4.5.4 and 5.1.2(i), https://developer.apple.com/app-store/review/guidelines/ .
