Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D28 — App: the daily reward, tasks and free after a wait

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 4.3, § 4.6, § 4.7, § 8.3 to § 8.5,
> § 9.8, § 11.5, § 11.7 to § 11.9, § 12.3, § 13.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 9,
> § 10.2, § 10.6, § 10.9, § 10.12, § 11.3, § 13), the archived free-unlock code
> (`docs/v2/free-unlocks-app.patch`) and the code on the `ios` branch that day. Review it
> against the code and AGENTS.md before building ("Review prompt D28 against the code and
> AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work, app only; the wait adapted from the archive.** The Rewards
> screen (the daily reward and its tasks), the streak chip on Watch, Profile's rewards
> row, the free-after-a-wait row on the unlock sheet, and the two local notifications
> they offer. No migration, no new library and no new build: `expo-notifications` is
> already in D18's builds.
>
> **Why here.** D06 built the server side; this page shows what it answers and never
> decides. The wait row sits on D26's unlock sheet, which a member never meets (D27).
> Profile's `TODO(rewards)` waits for this page (D25), and a claim refreshes the
> wallet's balance (D26).
>
> **The calls the owner may flip:**
> - **The reminder is the design's switch, "Remind me in the evening", at 20:00 local
>   time** (*proposed*), sent only on evenings when that day's reward still waits, and at
>   most three evenings ahead. *(Flip: a time row under the switch, since architecture
>   § 4.6 and § 11.8 say "a chosen time"; `@expo/ui`'s date-time picker is installed and
>   unused. Or one daily repeating notification, which also fires after the day's claim.)*
> - **The reminder never shows the system prompt itself.** Allowed: it schedules. Not
>   asked yet: its row opens the alerts explanation sheet (`/alerts`, `from: "rewards"`,
>   *proposed*), the app's one way to the system prompt (design § 10.14). Blocked: it says
>   where the phone's own settings are. *(Flip: the switch asks directly. iOS shows its
>   prompt once, so a "Don't Allow" here would also close the door on new-episode
>   alerts.)*
> - **The "free episode ready" notification follows the system permission only**, as
>   architecture § 11.9 and § 12.3 say. *(Flip: also only while new-episode alerts are on
>   in the app, so "Turn off" silences every Talebrim notification; iOS has no switch per
>   kind.)*
> - **Both local notifications use their own Android channel**, "Reminders" (*proposed*
>   id `reminders`), so a viewer can silence them and keep new-episode alerts. *(Flip:
>   D22's new-episodes channel.)*
> - **Auto-unlock still spends coins when a free episode is waiting**, as architecture
>   § 4.3 and § 11.7 are written. *(Flip: auto-unlock claims the free episode first. It is
>   kinder to the viewer, and it changes D26's auto-unlock.)*

**BEFORE THIS PROMPT — STOP until all of these are true** (check each by name in the
code or the database, never from a page's word alone):
1. **D27 is done**, and with it what this page builds on: D06's
   `claim_daily_reward(p_timezone)`, `daily_reward_status(p_timezone)`,
   `claim_task(p_slug)`, `task_status()`, `claim_wait_unlock(p_episode_id)` and
   `wait_unlock_status(p_series_id)`, live, in the regenerated `src/types/database.ts`,
   with `drama_rewards.sql` passing; D26's unlock sheet (`/unlock/[episodeId]`) with its
   wait row and `unlock_quote()`'s wait fields; D25's Profile with `TODO(rewards)`; D22's
   `lib/push.ts` and its tap routing; D19's Watch header; D17's `requireAccount(reason)`
   and query-key roots.
2. **The numbers are in `app_config`** (owner task 1): the seven ladder values, the
   streak saver, the earned-coin expiry, and the wait (on, and its hours). The app shows
   what the server returns and holds no default of its own.
3. **At least one active row in `reward_tasks`**, for the task checks. Without one the
   Tasks group is hidden, which is right, and its checks wait.
4. **The iPhone runs the app over Metro**: D18's iOS development build, or Expo Go on the
   iPhone until D18 has made it (say which). Everything on this page runs in Expo Go;
   there, a local notification arrives under Expo Go's name. Android is tested later, in
   D32a, the Android pass.
5. **A throwaway test viewer with no plan** (a plan hides the wait), made through Clerk's
   Backend API as the reader app's proofs were, and deleted through `delete-account`
   afterwards. Tell the owner before signing their own account out of a phone.

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · The dashboard's Money section** (talebrim.com → Money, built by D13) — *blocks the
phone checks; minutes.* Set the daily reward ladder (seven values, the largest on day 7;
architecture § 11.8 suggests about one episode's coins a day), the streak saver per
week, the earned-coin expiry in days, and free after a wait (on, and its hours).

**2 · The launch tasks** — *not blocking.* Read the rows D06 put in `reward_tasks` and
say which are live at launch. No dashboard screen edits tasks (architecture § 14.2 lists
none), so a change is a migration in the dashboard repository, with your yes. No task
may reward allowing notifications or tracking, a rating, or anything outside the app
(Apple 5.1.2(i) and 5.6.1; design § 10.9).

## Steps

1. **Re-audit this page against the code.** List what D16 to D27 left that this page
   touches, and stop on any difference that changes a step:
   - the exact answers of D06's six functions (their migration and `drama_rewards.sql` in
     the dashboard repository, and the regenerated types): nothing below may read a
     field D06 doesn't return;
   - D26's wait row and its marker (`TODO(wait)` if D26 followed the README's pattern),
     the quote's wait fields, and the path D26 runs after an unlock to play the episode;
   - the query-key roots, `NEVER_PERSISTED` (`lib/query-client.ts`), and the balance and
     history keys D26 invalidates;
   - D22's `onAlertOpened()` and the data its alerts carry; D27's start watcher
     (`watchEntitlementStarts()` today).

2. **The wait's pure parts, `src/lib/rewards/wait.ts`** (*proposed*; the archive's
   `lib/unlock.ts`). Port them from `docs/v2/free-unlocks-app.patch` with their names, a
   story and a chapter becoming a series and an episode:
   - `parseWaitClaim()`, `parseWaitSeconds()` and `claimFailureKind()`: the answers read as
     untrusted data, anything unknown `failed`. Check the statuses against D06 (the
     archive had `claimed`, `cooldown` with `seconds_left`, `not_locked`, `subscribed`,
     `unavailable`).
   - `remainingSeconds()`, `redrawDelayMs()` and **`countdownAt()`, unchanged**: the words
     on screen and the timer behind them come from one reading of the clock. Two readings
     left a label standing for a whole minute, found only live
     (`docs/AGENTS-READER-V1.md`, Decisions — 2026-10-03, "Prompt 23, Part A as built").
   - `formatCountdown()` and `formatCountdownSpoken()` in design § 11.3's words: "6 h 12
     min", "42 min", "1 h", "less than a minute" (*proposed*); spoken, "6 hours 12
     minutes". Whole minutes, never seconds.
   - `waitOption()` and the row's words: counting, "Free in 6 h 12 min"; over, "Watch
     free now"; under either, "One free episode of this series every 24 hours", with the
     hours from the quote or `reader_config()`, never in code. Offline, "Connect to the
     internet to watch free."; failed, "Couldn't unlock this episode. Check your
     connection and try again." (both *proposed*).

3. **The reward's pure parts, `src/lib/rewards/rules.ts`** (architecture § 8.3):
   - readers of D06's answers (`parseRewardStatus()`, `parseRewardClaim()`,
     `parseTaskStatus()`, `parseTaskClaim()`, *proposed*), each `failed` on anything it
     can't read;
   - the seven-step track (`ladderTrack()`): each day's coins and its state, `claimed`,
     `today` or `ahead` (design § 10.9);
   - the chip (`streakChipView()`): "Day 3", whether today's reward waits, and its spoken
     label, "Daily reward, day 3, waiting" (*proposed*);
   - the screen's words, exactly as design § 10.9 and § 11.3 give them ("3 days in a
     row", "Claim 20 coins", "Claimed. Come back tomorrow for 20 coins.", the saver and
     expiry lines, a task's "2 of 3" and "Claim 20"), every number from the server;
   - `reminderPlan()` (*proposed*): when to remind, from the phone's time, whether today
     is claimed and the hour. Today at 20:00 if that is still ahead and today is
     unclaimed, then the next evenings, three at most, each with a stable identifier.

4. **Data, `src/lib/queries/rewards.ts`** (*proposed*):
   - `dailyRewardStatusOptions(userId, timezone)`, `taskStatusOptions(userId)` and the
     archive's `waitUnlockStatusOptions(userId, seriesId)`, which stamps `receivedAt` from
     `performance.now()` as the answer lands, with `staleTime: 0`;
   - `claimDailyReward(timezone)`, `claimTask(slug)` and `claimWaitUnlock(episodeId)`, each
     returning the answer unread and throwing when the request fails;
   - keys under D17's roots, *proposed*: `rewards.status(userId)`, `rewards.tasks(userId)`
     and `waitUnlock.status(userId, seriesId)`. Both roots join `NEVER_PERSISTED`: the
     status changes at the viewer's midnight and on other phones, and the countdown's
     clock restarts with the app (§ 8.5 keeps coin balances out for the same reason);
   - the timezone is `Intl.DateTimeFormat().resolvedOptions().timeZone`, read at each call.
     Verify on the iPhone (and on Android in D32a) that it gives the phone's IANA name; if
     it can give none, do what D06's functions expect then. The app never invents one.

5. **The Rewards screen, `src/app/rewards.tsx`** (architecture § 8.2), pushed over the
   tabs, with `hooks/use-daily-reward.ts` and `hooks/use-reward-tasks.ts`, its parts in
   `components/rewards/` (all *proposed*). Design § 10.9, top to bottom:
   - the title "Daily reward" (*proposed*: the Profile row's words, design § 10.12);
   - the week: design § 10.9's seven-step track in a `surface` card, its line `ember` up
     to today, each day's coins under its circle beside D26's coin;
   - "3 days in a row" (Title 2) and the primary "Claim 20 coins", the screen's one ember
     action; once claimed, "Claimed. Come back tomorrow for 20 coins." in its place, and
     under it the next reset in the phone's local time, "A new day starts at 00:00."
     (*proposed*), if D06 returns the reset;
   - the streak saver line;
   - **Tasks**, the grouped list Profile uses (`SettingsGroup` today), only when
     `task_status()` returns one: the task's `label` and `description` from the database,
     its progress ("2 of 3"), its coins, an outlined "Claim 20" when done, and "Claimed"
     with a check once a `once` task is claimed (*proposed*);
   - the reminder switch (step 9), then the expiry line.

   **A claim**, the day's or a task's: its button busy, the screen still usable, nothing
   shown as claimed before the server answers (§ 8.5). Claimed: refetch the status,
   invalidate D26's balance and history keys, say "Claimed 20 coins." with `useAnnounce()`
   (*proposed* words), and a success haptic if D18 installed `expo-haptics` (design
   § 6.3). Already claimed: refetch quietly. A failure: one line under the button, which
   is ready again.

   **States** (no board draws them): loading, the card with seven `raised` circles and no
   numbers, and the button disabled; failed, "Couldn't load your daily reward."
   (*proposed*) with `CHECK_CONNECTION_LINE` and `TRY_AGAIN_LABEL` (`constants/copy.ts`);
   offline with nothing loaded, `OFFLINE_TITLE` and "Your daily reward needs a
   connection." (*proposed*), and with a status loaded, the screen with its claims
   disabled; a guest, design § 10.13's "Sign in to collect your daily reward." and Sign
   in, through `requireAccount("reward")`.

6. **The streak chip on Watch** (design § 10.2; § 9, "Glass control"). At the left of
   D19's header, with Search still at the right; signed-in viewers only. A glass capsule
   like the series player's "Episode 7 of 66", reading "Day 3", with an ember dot (8 pt,
   *proposed*) before the words while today's reward waits; no dot once it is claimed. A
   tap pushes `/rewards`. It refetches when the app comes back to the foreground and when
   Watch regains focus, and draws nothing while loading, after a failure or for a guest.
   The dot never pulses (design § 6.2); the words stop at 1.5× (design § 4.3).

7. **Profile's rewards row** replaces `TODO(rewards)` (D25): "Daily reward", the value
   "Day 3" in Subheadline `muted`, a chevron, opening `/rewards`; for a guest,
   `requireAccount("reward")`. Spoken: "Daily reward, day 3, reward waiting. Opens Daily
   reward." (*proposed*).

8. **The wait on the unlock sheet**, `hooks/use-wait-unlock.ts` (*proposed*, adapted from
   the archive's `hooks/use-unlock-options.ts`), replacing D26's marker. The sheet's
   layout, its one ember action and its other rows are D26's and don't change.
   - **The count starts from the quote's seconds**, with no second request when the sheet
     opens, measured from the moment the quote landed (`performance.now()`). If D26's
     quote query doesn't stamp that moment, add the stamp there: the one change this page
     makes to D26's code. Redraw only through `countdownAt()`, at most once a minute. Ask
     `wait_unlock_status(p_series_id)` when the count reaches 0, when the app comes back
     to the foreground, and after a `cooldown` answer. Never carry a count across a
     background: JavaScript timers stop there on Android (AGENTS.md, Standing lessons).
   - **The row** (design § 10.6): counting, it isn't a button; over, "Watch free now" is a
     real choice below the paid ones (architecture § 11.5), and never ember. Hidden when
     the quote says the wait is off. Its words are not a live region: a screen reader
     reads the count on focus, never as it changes.
   - **The claim**, `claim_wait_unlock(p_episode_id)`, one at a time. `claimed` or
     `not_locked`: D26's own path after an unlock (a fresh grant from `playback`, the sheet
     closes, the episode plays from its start); the server's grant decides, never
     `claimed` alone. `subscribed`: `syncServerPlan()` (`lib/server-plan.ts`, calling
     `sync-purchases` since D26), then refetch the entitlement and the quote, with the
     archive's `subscribedLine()` adapted (*proposed* words). `cooldown`: refetch the
     status. `unavailable` or a failure: the failed line.
   - After `claimed`, and whenever a count is shown, schedule step 9's notice.

9. **Local notifications, in `lib/push.ts` only** (the one module that loads
   `expo-notifications`), as *proposed* functions: `scheduleRewardReminders(plan)`,
   `scheduleWaitReady(...)`, `cancelWaitReady(seriesId)` and `cancelLocalNotifications()`.
   - **Never asks.** Each schedules only when `getAlertsPermission()` says `granted`, and a
     notification never carries or grants a reward (Apple 5.1.2(i); architecture § 11.8,
     § 12.3).
   - **Android's channel** `reminders`, "Reminders" (*proposed*), with the alerts
     channel's importance and lock-screen privacy, made when the first local notification
     is scheduled, never at launch.
   - **The reminder** is the switch row "Remind me in the evening" in Rewards, kept as
     `rewardReminder` (*proposed*) in the per-account `notifications` store (version 2,
     with its `migrate`). On, `reminderPlan()` becomes `DATE` triggers, planned again
     whenever the app comes to the foreground and after every claim; today's is cancelled
     the moment today is claimed. Not asked yet, or blocked: as the second call at the top
     says, with `alertsBlockedLine()`'s words for blocked. Its words (*proposed*): "Your
     daily reward is ready", with no number, because an evening planned ahead can't know
     its streak. A tap opens `/rewards`.
   - **Free episode ready** (§ 4.7, § 11.9): one notice per series, identified by the
     series id, so a new count replaces the old one; a `TIME_INTERVAL` trigger of the
     server's seconds left, counted from now, never a date from the phone's clock. Words
     (*proposed*): "Episode 13 is free now", over the series title. A tap opens
     `/series/{id}?episode=13`, where the unlock sheet offers "Watch free now".
   - **Taps** carry `kind`, `reward_reminder` or `wait_ready` (*proposed*), read by one
     pure function beside D22's, `notificationTarget()` (*proposed*, `lib/alerts.ts`): a
     malformed payload opens nothing, and only a signed-in viewer is taken anywhere.
   - **Cancelled** at sign-out and at account deletion, in `clearUserScopedState()` (the
     one place that erases an account's local state; architecture § 8.8 puts it with the
     push token's release, step 3), and every free-episode notice when a plan starts
     (D27's start watcher).
   - The foreground handler already keeps banners off a screen that asks for quiet
     (`quietAlertBanners()`, which architecture § 12.3 extends to the players).

10. **Analytics** (architecture § 13.2; ids, counts and fixed words only):
    `daily_reward_claimed` (`streak_day` and `saver_used`, from the server's answer),
    `task_claimed` (`task`, the slug), `unlock_completed` (`episode_id`, `method: "wait"`,
    `coins: 0`) and `unlock_failed` (`reason`: D26's fixed words, plus `cooldown`,
    *proposed*). `requireAccount()` already sends `signin_prompt_shown` with `reward`. No
    event for the reminder switch.

11. **Accessibility and motion** (AGENTS.md § Accessibility): the track is one element
    ("Day 3 of 7. Days 1 and 2 claimed. Today: 20 coins.", *proposed*) and the claim
    button its own; the circles keep their size (fixed geometry, so 1.5×) and everything
    under them reflows to 200%; every target 44 pt; results and failures said with
    `useAnnounce()`; never colour alone (a claimed day has its check, today its ring); no
    confetti, growing number or animated count (design § 6.2).

## Checks

- **Tests** (Jest), with a control run for each rule that matters, the change reverted
  and checked afterwards:
  - `src/lib/rewards/__tests__/wait.test.ts` (*proposed*): the archive's cases, ported;
    every answer and garbage for the readers; the count at 0, 59, 60, 3 599, 3 600,
    43 200 and 86 400 seconds in the new words; and **the archive's sweep** (18 answers at
    12 moments: no label is ever left standing). A control whose words and timer read two
    clocks must fail it.
  - `src/lib/rewards/__tests__/rules.test.ts` (*proposed*): the readers; the track for
    days 1, 3 and 7, claimed and not; the chip; every line with 1 and with more; and
    `reminderPlan()` before and after 20:00, claimed and not, and across a change to or
    from summer time (assert local hours, which hold in any zone).
  - `lib/__tests__/push.test.ts`: nothing scheduled without permission; one channel; a
    series' notice replaced; everything cancelled at sign-out.
  - `lib/__tests__/alerts.test.ts`: `notificationTarget()` for each kind and for garbage;
    `lib/__tests__/query-client.test.ts`: neither root is persisted.
- **Android keeps building**, though it is tested later: `npm run typecheck`, `npm run
  lint` and `npm test` pass, and the bundles export, iOS then Android, one at a time, to
  a folder outside the repository (`npx expo export --platform android --no-minify
  --no-bytecode --output-dir <folder>`).
- **Over Metro on the iPhone**, as the test viewer: the status and claim answers and
  each redraw of the wait (time and words), through a temporary development log removed
  before the end; `getAllScheduledNotificationsAsync()` after each part of step 9.
- **The end of a real wait.** Tell the owner first. In a scratch script that reads the
  dashboard's `.env` in-process and prints no key, move the test viewer's `wait` unlock
  back with the service role, so the next free episode is due within two minutes. Watch
  "Free in 1 min" turn to "Free in less than a minute" at 60 seconds left, and to "Watch
  free now" within a second or two of the server's time, with nothing tapped; then
  claim. Deleting the viewer through `delete-account` removes its unlocks, which would
  otherwise stop the test episode being deleted (architecture § 9.4).
- **The server's rows** (a service-role read): a claim makes one `daily_checkins` row for
  the local date and one earned `coin_lots` credit; a task claim one `task_claims` row; a
  wait claim one `episode_unlocks` row with `source = 'wait'`. Two quick taps make one.
- **The originality check** (design § 13, its Rewards row): the owner puts Rewards, the
  chip and the wait row beside the research screenshots, which stay outside both
  repositories. No gift box, no coin tiles, no outside tasks.

**iOS checklist — it must pass before this prompt is done** (the owner's iPhone; all of
it runs in Expo Go too, until D18's iOS build exists):
- the chip reads "Day N" with its dot at the day's first open, and no dot after the claim;
- Rewards: the track, a claim (the balance on Profile and Wallet moves), the saver line, a
  task claimed, and every state, offline and a guest included;
- the wait: the count, its end, the claim, and the episode playing from its start;
- the reminder on with notifications allowed: one at 20:00 (or, for the test, a temporary
  plan two minutes ahead), none after that day's claim, and nothing scheduled while
  notifications are off; the notices on the lock screen as "Show Previews" allows;
- free episode ready: the notice when the wait ends with the app closed, and its tap;
- after a sign-out, no scheduled notification left (read over Metro first);
- the largest text size, and VoiceOver on the track, the chip and the wait row.

**Android checklist (run in D32a, the Android pass):** the chip, a claim and a task; the
wait's end and its claim; the reminder at its time and the "Reminders" channel in
Android's settings; free episode ready with the app closed; nothing scheduled after a
sign-out; the largest font size and TalkBack.

## Record it

A Decisions entry in AGENTS.md, "D28 as built": D06's answers as the app reads them, the
*proposed* names kept, what the live wait showed, the iOS checklist (what was seen, on
which build, and what wasn't), that the Android checklist waits for D32a, and the new
words, listed as copy for the owner to review. The report ends with § Owner reminders'
open items, one line each.

Do not:
- write `daily_checkins`, `task_claims`, `episode_unlocks`, `coin_lots` or any money table
  from the app, or show anything as claimed before the server answers;
- hard-code a ladder value, a coin amount, the wait's hours or the expiry days;
- show a countdown to midnight, a timer on an offer, a flame, "Don't lose your streak" or
  any urgency that isn't true (architecture § 1.1, § 11.13): the wait's count is the one
  timer, and it counts the server's time;
- ask for notification permission from Rewards or the unlock sheet, reward it, or add a
  task about notifications, tracking, ratings or other apps;
- add `SCHEDULE_EXACT_ALARM` or `USE_EXACT_ALARM`: a reminder a few minutes late is fine;
- persist a reward or wait status, or carry a count across a background;
- change D26's sheet beyond the wait row and the quote's arrival stamp;
- give a `Pressable` both a `className` and a `style` function.

Sources: the sections cited above in both documents; `docs/v2/README.md` and
`docs/v2/free-unlocks-app.patch`; `docs/AGENTS-READER-V1.md`, Decisions — 2026-10-03
("Prompt 23, Part A as built") and 2026-10-06 ("Version 1 is subscription-only");
`expo-notifications` 57.0.21 as installed (`scheduleNotificationAsync`,
`SchedulableTriggerInputTypes`, `cancelScheduledNotificationAsync`,
`getAllScheduledNotificationsAsync`; no exact-alarm permission in its manifest).
