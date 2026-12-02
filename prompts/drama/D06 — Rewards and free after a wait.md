Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D06 — Database: rewards and free after a wait

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md`, `docs/MICRO-DRAMA-DESIGN.md`, the archived
> wait-for-free design (the dashboard's `supabase/migrations/20261003120000_wait_unlock.sql`
> and `supabase/verify/v2/wait_unlock_rls.sql`; the app's `docs/v2/README.md`) and both
> repositories as they stood that day.
> **Reviewed 2026-12-02**, after D05, against both repositories (`micro-drama`, `dev`), the
> live database, D03 to D05 as built, the pages that read this one (D08, D13, D26, D28)
> and AGENTS.md ("Review prompt D06 against the code and AGENTS.md, and revise it.").
> Checked then: none of this page's objects exists, and the archived
> `claim_wait_unlock()` and `wait_unlock_status()` were dropped by `20261006120000`, so
> their names are free; `app_config` holds D03's and D05's columns
> (`earned_coin_expiry_days` is D05's, at 30); `coin_accounts` has `reward_timezone` and
> `last_timezone_change_at`; `coin_lots` takes the sources `daily_reward` and `task`, and
> `episode_unlocks` the source `wait`, with D05's `(user_id, series_id, source,
> created_at)` index for the wait; `unlock_quote()` answers `"wait": null` at its
> `-- TODO(wait)`; `pg_timezone_names` holds 1,196 names, the two test zones among them;
> the expiry job runs hourly. Findings that changed the page:
> - **D05 already has the credit helper,** `credit_coins()`, which writes no transaction.
>   This page calls it, writes its own `credit`, and adds no helper (step 6).
> - **Guests read no reward task:** architecture § 9.10 and AGENTS.md's guest rule give
>   `anon` nothing here, and the page had granted it `select` (step 3).
> - **The owner's decision on the watching task had no mechanism:** its coins are now
>   capped in `claim_task()`, and it counts only episodes the viewer could open (step 8).
> - **The four new `app_config` columns need values on day one:** the owner gives them at
>   the build, as for D05's two (Owner tasks, 1).
> - **D05's verify script asserts `"wait": null`,** so this page turns the wait off for
>   that script's run, and it keeps passing once the wait is on (step 12).
> - The HTTP proofs clean up through Clerk's Backend API, as D04's and D05's did, not
>   `delete-account`, which also calls RevenueCat and PostHog. The rehearsal runs once per
>   script. The dashboard's record goes in "The micro-drama conversion".
>
> Next: "Implement prompt D06."
>
> **Kind: new build work, in the database.** One migration in the dashboard repository:
> three tables, four `app_config` columns, six functions and the wait in D05's
> `unlock_quote()`, with a verify script and HTTP proofs. No Edge Function, no screen, no
> app code.
>
> **Why here.** Earned coins go through D05's ledger and the wait rule asks D05's lock
> rule, so rewards follow money (architecture § 17, stage 1). The app's Rewards screen,
> streak chip and wait on the unlock sheet (D28) call every function here; the
> dashboard's Money section (D13) edits the numbers they read.
>
> **The calls the owner may flip:**
> - **The wait takes the viewer's money lock,** D05's
>   `pg_advisory_xact_lock(hashtextextended('viewer:' || <Clerk id>, 0))`, the one key
>   every money and reward function uses (§ 9.8). So a free claim and a coin unlock of one
>   episode can never both pass. The archive locked per reader and story. *(Flip: per
>   viewer and series.)*
> - **Tasks count only things done inside the app.** A check constraint allows two rule
>   types, `follows` and `episodes_finished` (*proposed*), so no task can pay for
>   allowing notifications or tracking (§ 1.1, Apple 5.1.2(i)), sharing (§ 12.5) or a
>   rating (design § 12.2, items 34 and 42). *(Flip: any rule, checked by the function.)*
> - **Task rules read rows the viewer writes** (`follows`, `watch_progress`: D04), so a
>   determined viewer can meet them through the API. **Decided by the owner on
>   2026-12-02: the watching task stays, with limits.** It pays once a day, at most half of
>   the daily check-in; it counts only episodes the viewer could open; its coins are earned
>   coins, expiring like the rest. A cheater gains half an episode a day at most, and
>   D30's events can show accounts that claim it without playing anything.
> - **"Half the daily check-in" is half an average day:** a task whose rule is
>   `episodes_finished` pays at most `floor(sum of the ladder ÷ 14)` (10 coins on the
>   recommended ladder, half a 20-coin episode), whatever coins an admin typed;
>   `task_status()` shows what it pays. *(Flip: half of that day's own check-in, or half
>   the smallest day.)*
> - **The streak saver is a rolling week:** one missed day is bridged while fewer than
>   `streak_saver_per_week` savers were used in the 7 local days ending today; two or
>   more missed days start again at day 1. *(Flip: a calendar week, Monday to Sunday.)*
> - **A refused timezone change doesn't refuse the claim:** within 20 hours of the last
>   claim the stored zone stays, and the claim is judged in it. *(Flip: refuse the
>   claim.)*
> - **"3 days in a row" is counted from the check-ins,** not taken from the ladder day,
>   which starts again after day 7 (real numbers only). *(Flip: show the ladder day.)*
> - **The quote says the wait is off with `"wait": null`,** and on with
>   `{"seconds_left": n}`, 0 meaning "Watch free now" (D28 hides the row when it is off).
>   *(Flip: always an object, with an `enabled` key.)*
> - **The owner's four values are asked at the build,** as D05's two were, so the row
>   holds real numbers from the start. *(Flip: neutral values until D13: a ladder of
>   zeros, no saver, the wait off.)*
> - **No tasks are seeded:** their coins are the owner's numbers. *(Flip: seed
>   `follow_three` and `watch_five_today`, inactive, once the owner gives the coins.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D05 is done** (pushed: `ac1a79f` and `de70bc1` on the dashboard's `dev`, `0476820` on
   the app's `micro-drama`): `can_watch_episode()` and the internal
   `episode_watch_state()`; `coin_accounts` with `reward_timezone` and
   `last_timezone_change_at`; `coin_lots`, `coin_transactions`, `credit_coins()` and
   `coin_balance()`; `episode_unlocks`, whose `source` accepts `wait` (§ 9.4);
   `coin_summary()`; `unlock_quote()` with its `TODO(wait)`; `expire_earned_coins()` and
   its hourly job.
2. **The history matches the database:** `npx supabase migration list --linked`
   (dashboard, on `dev`) shows local and remote alike, 35 migrations, the last
   `20261202120338_drama_expire_earned_coins_schedule.sql`. The ten verify scripts pass
   live with their counts: `reader_tables_rls` 47, `new_chapter_alerts_rls` 67,
   `audio_read_policy` 27, `entitlements_rls` 31, `locked_text_rls` 29,
   `books_published_at` 31, `drama_catalog_rls` 379, `drama_viewer_rows_rls` 240,
   `drama_coins` 339, `drama_playback_grants` 60. Never run `verify/v2/`: it fails by
   design. A first `ECONNRESET` from the pooler is transient: run the call again.
3. **The dashboard is on `dev`** with nothing uncommitted but this work, and no other
   session is editing either tree.
4. **The owner has given the reward values** (Owner tasks, 1).

If any is false, say which and stop.

## Owner tasks for this prompt

**1 · The reward values** (tell the agent) — *blocks the migration; a minute.* They become
the new columns' defaults and the row's values; D13's Money section changes them later,
and the verify script sets its own inside its rollback.
- **The 7-day ladder:** the coins for days 1 to 7, the largest on day 7 (§ 11.8: about
  one episode's coins a day). Recommended: 10, 15, 15, 20, 20, 25, 35, § 11.8's example
  (140 a week: about one 20-coin episode a day).
- **Streak savers per week:** recommended 1 (§ 9.2, § 11.8).
- **Free after a wait:** on or off, and the hours. Recommended: on, 24 (§ 11.9).

**2 · Your yes before the push** (step 14), as for every migration.

## Part A — the migration

1. **Re-audit against D03 to D05 as built** (AGENTS.md, Decisions — 2026-12-02, "D05 as
   built"), and confirm before any SQL:
   - **the viewer's lock:** `pg_advisory_xact_lock(hashtextextended('viewer:' || <Clerk
     id>, 0))`, taken first, then everything read again;
   - **the credit:** `credit_coins(p_user_id, p_bucket, p_amount, p_source, p_source_ref,
     p_expires_at)` makes the account if missing and returns the lot's id, or null when
     that `(source, source_ref)` exists. It writes no transaction: each caller writes its
     `credit`, with `balance_after` from `coin_balance()`'s `available`. An earned lot
     never repays debt;
   - **the rest:** the answer key `status`; `can_watch_episode()`'s five answers
     (`unavailable`, `free`, `unlocked`, `member`, `locked`); `app_config`'s columns;
     `unlock_quote()`'s `'wait', null` and its marker.

   Models: `20261003120000_wait_unlock.sql` (the wait) and D05's `20261202120332` (the
   lock, the credit, the grants, `language sql` for a function that returns rows). Where
   the code and this page differ on a name, the code wins; report it.
2. **One migration file,** `<timestamp>_drama_rewards.sql` (*proposed*), from `npx supabase
   migration new`, in the house style of D05's files: a header on what it adds (nothing
   legacy altered), `select set_config('lock_timeout', '5s', true);` first, functions
   `security definer` with `set search_path = ''` and schema-qualified names, the caller
   always `auth.jwt() ->> 'sub'`, answers as data (`{"status": …}`), never errors except
   for a call that can't be valid, a comment on every object, and a teardown block.
3. **`reward_tasks`** (§ 9.2), written by admins only:
   - columns as § 9.2 (`slug` primary key, `label`, `description`, `coins`, `cadence`,
     `rule`, `sort`, `is_active`); no timestamps, as § 9.2 and § 9.9 give none;
   - checks: `slug` matches `^[a-z0-9_]{2,40}$` (*proposed*); `coins > 0`; `cadence`
     `once` or `daily`; `rule` is `{"type": …, "count": N}` (§ 9.2's example) with
     `type` `follows` or `episodes_finished` and `count` a whole number above 0;
     `is_active` defaults to `false`, so a task goes live when an admin turns it on;
   - RLS: signed-in viewers read active rows; admins (`public.is_admin()`) read all and
     insert, update and delete; guests nothing (§ 9.10, AGENTS.md's guest rule; a guest's
     Rewards screen asks them to sign in, D28). Grants: `select, insert, update, delete`
     to `authenticated`, nothing to `anon`, `truncate` to nobody (the project hands new
     tables `ALL`);
   - seed nothing: D13's Money section edits the tasks (§ 14.2: label, coins, cadence,
     rule, order, active).
4. **`daily_checkins` and `task_claims`** (§ 9.4): columns and primary keys as § 9.4
   (`used_streak_saver` defaults to false; `created_at` to `now()`); `user_id` checked as a
   Clerk id (`^user_[A-Za-z0-9]+$`, as `coin_accounts` does); `streak_day` 1 to 7;
   `coins >= 0`; `task_slug` references `reward_tasks (slug)` on delete and update
   **restrict** (*proposed*: a claimed task is turned off, never deleted or renamed). RLS:
   a viewer reads their own rows (`user_id = (select auth.jwt() ->> 'sub')`, no
   `is_admin()` branch); nobody writes but `service_role` and this page's functions;
   nothing for `anon` (§ 9.10).
5. **`app_config` gains** `daily_reward_ladder int[]` (exactly 7 values, none null or
   below 0), `streak_saver_per_week int` (0 or more), `wait_unlock_enabled boolean` and
   `wait_unlock_hours int` (above 0), their defaults the owner's values (Owner tasks, 1).
   None goes into `reader_config()` (D05's step 13 has the reasons): the app reads them
   through this page's functions. A change reaches later claims and lots only, but the
   wait is worked out when it is read, so a change of `wait_unlock_hours` reaches waits
   already running (D13 asks).
6. **Earned coins go through D05's ledger, once,** with no new helper. Under the viewer's
   lock: `public.credit_coins(caller, 'earned', coins, <source>, <source_ref>, now() +
   make_interval(days => earned_coin_expiry_days))`. When it returns a lot, write one
   `credit` (`amount` the coins, `balance_after` from `coin_balance()`'s `available`,
   `lot_id`, `note`), as `credit_coin_purchase()` writes its own. `credit_coins()` stays
   executable by nobody (D05). A day worth 0 coins writes the check-in and no lot
   (`coin_lots.original_amount > 0`).
7. **`claim_daily_reward(p_timezone)` and `daily_reward_status(p_timezone)`** (§ 11.8,
   § 4.6, design § 10.9):
   - **Timezone.** Check `p_timezone` against `pg_timezone_names` only when it differs
     from the stored one (that view reads the zone files). Not an IANA name, or null:
     `invalid_timezone` (*proposed*). None stored: the first claim stores it. A
     different one is accepted when the viewer has no check-in or the newest one is at
     least 20 hours old (`created_at`), setting `reward_timezone` and
     `last_timezone_change_at`; otherwise the stored zone stays for this claim.
   - **The day** is `(now() at time zone <zone>)::date`. A claim needs a later
     `local_date` than the newest check-in's, or it is `already_claimed`: that also
     covers a zone change that moves the date backwards.
   - **The streak,** with `gap` = days since the newest check-in: none before, a gap of
     3 or more, or a gap of 2 with no saver left → day 1; a gap of 1 → the next ladder
     day (`last.streak_day % 7 + 1`); a gap of 2 with a saver left → the next ladder
     day, `used_streak_saver` true. A saver is left while fewer than
     `streak_saver_per_week` check-ins in the 7 local days ending today used one.
   - **The claim:** the viewer's lock first; the `coin_accounts` row made if missing (a
     0-coin day too, so the zone is stored); the check-in; `ladder[streak_day]` earned
     coins (source `daily_reward`, `source_ref` `<user_id>:<local_date>`, note
     `daily_reward`: formats *proposed*). Answers: `claimed`, `already_claimed`,
     `invalid_timezone` (*proposed*), each with the status fields as they stand after the
     call; `unavailable` without a caller.
   - **`daily_reward_status()`** is `stable`: the same timezone rule, nothing stored. It
     answers `status` `ok` (or `invalid_timezone`, or `unavailable` without a caller)
     with (*proposed* keys) `claimed_today`, `streak_day` (today's, or what a claim now
     would give), `coins`, `days_in_a_row` (walk back from the newest check-in while each
     step is one day, or two on a row that used the saver; 0 if the run can't go on
     today), `savers_left`, `ladder`, `timezone`, `next_reset_at` (the next local
     midnight), `seconds_until_reset` and `earned_coin_expiry_days`.
8. **`claim_task(p_slug)` and `task_status()`:**
   - **The day** for a `daily` task is the stored `reward_timezone`'s, or UTC before
     the first daily claim (*proposed*: § 9.8 gives these functions no timezone).
     `period_key` is `once`, or that date as `YYYY-MM-DD`.
   - **Progress:** `follows` counts the viewer's `follows` rows of series in
     `series_catalog`; `episodes_finished` counts their `completed` `watch_progress` rows
     for episodes they could open now (`episode_watch_state(episode_id, caller)` is
     `free`, `unlocked` or `member`: the owner's rule), all of them for `once`, and for
     `daily` those written on today's local date (`updated_at`, the server's clock). A
     rewatch finished again today counts again, which is watching. So does a finished
     episode merely reopened near its end, since its row is written again with
     `completed` still true: the same limit as the API path the owner accepted, and
     capped the same way.
   - **The cap** (the owner's rule): a task whose rule type is `episodes_finished` pays
     `least(coins, floor(sum(daily_reward_ladder) / 14))`, whatever coins an admin
     typed. The claim row's `coins` and `task_status()` show what it pays.
   - **The claim:** the viewer's lock; no caller, or an inactive or unknown task,
     `unavailable`; a claim for this period already, `already_claimed`; progress below
     `count`, `not_done` (with `progress` and `target`); else the `task_claims` row and
     earned coins (source `task`, `source_ref` `<user_id>:<slug>:<period_key>`, note the
     slug), answered `claimed` (with `coins`). The words are *proposed*.
   - **`task_status()`** (`stable`, `language sql`) returns one row per active task by
     `sort` (*proposed* columns): `slug`, `label`, `description`, `coins` (as paid),
     `cadence`, `target`, `progress`, `claimed` (this period). No caller, no rows. Design
     § 10.9's "2 of 3" comes from it.
9. **`claim_wait_unlock(p_episode_id)` and `wait_unlock_status(p_series_id)`** (§ 11.9,
   § 4.7), the archive's steps adapted:
   1. No caller: `unavailable`. `wait_unlock_enabled` off: `disabled` (*proposed*).
   2. The viewer's lock.
   3. `can_watch_episode()`: `unavailable` → `unavailable`; `free` or `unlocked` →
      `not_locked`; `member` → `subscribed` (a plan never spends it); `locked` → on.
   4. The series' `wait_unlock_status()` above 0: `cooldown`, with `seconds_left`.
   5. The `episode_unlocks` row (`source` `wait`, `coins_spent` 0, `series_id` copied),
      `on conflict do nothing`; nothing written → `not_locked`.
   6. `claimed`, with `seconds_left` set to the new wait (`wait_unlock_hours × 3600`),
      so the app can schedule its local notification without another call (§ 11.9).

   `wait_unlock_status()` (`stable`, `language sql`) returns the whole seconds, **rounded
   up**, until the caller may claim again in that series (the newest `wait` unlock's
   `created_at` plus `wait_unlock_hours`, against `now()`); 0 when available or never
   claimed; null when the switch is off or there is no caller (*proposed*). Only `wait`
   rows count: a coin, rest-of-series, ad, gift or admin unlock neither starts nor stops
   the wait. The words on screen and the timer come from these same seconds
   (`countdownAt()`, `docs/v2/free-unlocks-app.patch`): that is D28's.
10. **Grants,** as D05's: each of the six revoked from `public`, `anon` and
    `authenticated` by name (the project's default privileges grant by name: the
    2026-09-28 dry run caught it), then granted to `authenticated`. `service_role` keeps
    its default `EXECUTE` and gets `unavailable`, null or no rows.
11. **Nothing here reads or writes `push_tokens`,** the notification permission or an
    analytics consent, and no answer offers anything for them (§ 1.1).
12. **The wait in `unlock_quote()`** (§ 9.8: "the wait status and seconds left"). Replace
    D05's `'wait', null` and its `-- TODO(wait)` with null while `wait_unlock_enabled` is
    off, else `{"seconds_left": <wait_unlock_status() for the episode's series>}`, 0
    meaning "Watch free now". Use `create or replace`, with D05's body otherwise
    unchanged: the same signature, `stable`, grants and keys, and the comment saying what
    `wait` holds. **D05's `drama_coins.sql` asserts "wait is null until D06":** add
    `wait_unlock_enabled = false` to the `app_config` update it makes for its run, and
    rename the check "wait is null while the wait is off". Its count stays 339, and this
    page's script proves the wait's on state.

## Part B — prove it

13. **`supabase/verify/drama_rewards.sql`** (new; named in § 9.13), in D05's scripts'
    style: one subtransaction that raises on purpose at the end, results in a temp table,
    callers impersonated with `set local role` and `request.jwt.claims`.
    - **Callers:** a guest, viewers A and B, a subscriber S (an `entitlements` row as
      `has_active_plan()` reads it: `ad_free` until D27 renames it), a lapsed viewer, an
      admin, `service_role`, and the owner for setup; fake ids such as
      `user_rlstestRewardsA`.
    - **It holds with real rows present,** since it runs for years: it counts only its own
      ids, `rlstest` tasks and `rlstest-` refs, never a table's total. **The viewer's lock
      lasts the whole run,** so each lock check uses a viewer whose key no earlier call
      took (D05's lesson).
    - **Seeds,** as the owner: its own series (five live locked episodes, one free, one
      scheduled, one without a ready video; a draft series' episode); `app_config` for the
      run (seven different ladder values, saver 1, expiry 30, the wait on at 24 hours).

    It proves:
    - **local days:** a claim's `local_date`, `next_reset_at` and `seconds_until_reset`
      in `Pacific/Kiritimati` (UTC+14) and `Pacific/Pago_Pago` (UTC−11) follow each
      zone's own midnight;
    - **timezone changes:** a new zone within 20 hours keeps the old one
      (`already_claimed`, no second row), still at 19 h 59 min 59 s, and is stored at
      exactly 20 hours (rows aged as the owner, as the archive did); `invalid_timezone`
      for `Mars/Olympus` and `UTC+5`;
    - **the streak:** days 1 to 7, then 1; one missed day bridged once, `savers_left`
      0 after it, a second in the same week resets, three missed days reset;
      `days_in_a_row` right across day 7 and across a bridged day;
    - **coins:** one earned lot per claim with its expiry, one `credit` transaction whose
      `balance_after` matches `coin_summary() -> 'balance' ->> 'available'`, nothing on a
      repeat, never a `purchased` lot; a 0-coin day writes the check-in and no lot;
    - **tasks:** `not_done`, then `claimed`, then `already_claimed`; a `daily` task
      again the next local day; `unavailable` for inactive and unknown slugs; viewers
      read active tasks only, guests none (42501); an admin writes tasks, a viewer
      can't; rule types `notifications`, `push`, `tracking`, `share` and `rate` refused
      (23514); no function created here mentions `push_tokens` (`pg_proc.prosrc`);
    - **the owner's rule on the watching task:** a finished episode the viewer can't open
      (locked, not unlocked) doesn't count; a follow of a draft series doesn't count; an
      `episodes_finished` task an admin set at 50 coins pays the run's cap;
    - **the wait:** the archive's 58 checks adapted to episodes and series, plus
      `disabled`, `unavailable` for scheduled, not-ready and draft episodes, and the lock
      taken being the viewer's; the quote's `wait` null while off, `{"seconds_left": 0}`
      when available, and the cooldown's seconds after a claim;
    - **access:** viewers read only their own check-ins and claims and write neither
      (42501); `anon` reads neither and calls none of the six (42501); `credit_coins()`
      is still executable by nobody; all six `security definer` with an empty
      `search_path`; `PUBLIC` holds no `EXECUTE`; the admin sees no viewer's rows.
14. **Rehearse, break, push.** Rehearse as D05 did, once per script, since the CLI prints
    only the last result set: `begin;`, the migration, one script, `rollback;`, with
    `npx supabase db query --linked -f <file>`. Every check passes, the ten existing
    scripts pass over the migration (`drama_coins.sql` with step 12's change), and nothing
    stays. Then broken copies, each of which must fail `drama_rewards.sql`: no cooldown;
    `floor` for `ceil`; a subscriber not recognised; a coin unlock starting the wait; no
    lock; the 20-hour rule off; the saver window ignored; a `notifications` task allowed;
    the watching task uncapped; a locked episode counted as finished. Show the owner,
    then `npx supabase db push --dry-run` and, with their yes, `npx supabase db push
    --yes`. If the push stops part-way, stop: an applied file is history, so fix forward.
15. **HTTP proofs,** in a scratch script as D05's (the `.env` read in-process, nothing
    printed): three throwaway viewers made through Clerk's Backend API
    (`talebrim.d06.t1+clerk_test@example.com` and so on; the development instance mails
    nothing to `+clerk_test` addresses), freshly minted tokens checked locally, and a
    test series the proof creates with the secret key and removes:
    - five simultaneous `claim_daily_reward` calls: one `claimed`, four
      `already_claimed`, one check-in, one lot;
    - five simultaneous `claim_wait_unlock` calls on five episodes of a series: one
      `claimed`, four `cooldown`; five on one episode: one `claimed`, four `not_locked`;
    - a coin unlock (`unlock_episode()`, coins credited as the server would) and a wait
      claim on one episode at once: one `episode_unlocks` row, coins charged only if the
      coin unlock won;
    - `can_watch_episode()` under the claimer's token: `unlocked` for the claimed
      episode, `locked` for the next; the publishable key alone: every function refused,
      the body read.

    Clean up with the secret key: the viewers' unlocks first (they restrict the episodes'
    delete), then their check-ins, claims, transactions, lots, accounts and
    `entitlements` rows (D08 adds these tables to `delete-account`); the test series, its
    episodes and its `video_assets` rows; then the Clerk users through Clerk's Backend
    API. Check that nothing remains.
16. **Types, gates, every script.** Before the push, run both type generators into the
    scratchpad and diff each against its committed `src/types/database.ts` (the baseline).
    After it, regenerate both: additions only (§ 9.14). `unlock_quote()` still returns
    `Json`. Then the dashboard's `npm run typecheck`, `npm run lint` (0 errors, its 4
    known warnings) and `npm run build`; the app's `typecheck`, `lint` and `test` (648
    tests in 40 suites after D05). Then every verify script live, with its count:
    `drama_rewards`, and the ten of STOP item 2.

## Record it

- **The app's AGENTS.md:** a Decisions entry, "D06 as built": the objects, the answer
  words, each *proposed* name as built and what the review settled, the owner's values,
  the checks and their counts, the broken copies, the HTTP proofs and anything that
  differs from this page.
- **The dashboard's AGENTS.md:** a bullet in "The micro-drama conversion", as D04's and
  D05's: the tables, who writes each, the functions, and the verify command.
- **The report** says how step 12 left `unlock_quote()`, and ends with § Owner
  reminders' open items, one line each. Commit only if the owner asks, with Conventional
  Commits subjects (the owner's standing request, 2026-12-02).

Do not:
- take the caller from an argument, or trust the phone's clock or date.
- add a task type, a reward or an answer that touches notifications, push tokens,
  tracking, sharing or ratings.
- grant `credit_coins()` or any D05 helper to anyone, or give `anon` a function or a
  table here.
- write coins outside D05's ledger, or ever a `purchased` lot.
- seed tasks, invent a ladder value, or put an owner's number in a function.
- change D05's objects beyond `unlock_quote()`'s wait (step 12) and `drama_coins.sql`'s
  wait check, a legacy object (`books`, `chapters`, `unlocks`, `app_settings`,
  `activity_log`), or the archived migration and its v2 script.
- build the Rewards screen (D28) or a dashboard screen (D13).
- print a key or a token, or use a real person's email address for a test viewer.

Sources: architecture § 1.1, § 4.6, § 4.7, § 5.3, § 9.2, § 9.4, § 9.8, § 9.9, § 9.10,
§ 9.13, § 9.14, § 11.4, § 11.8, § 11.9, § 12.5, § 17; design § 10.9, § 11.3, § 12.2
(items 34, 41, 42); the README ("The owner's decisions": daily tasks); AGENTS.md (the
guest rule; Decisions — 2026-12-02, "D05 as built") and what D08, D13, D26 and D28 expect
of this page; the dashboard's `20261003120000_wait_unlock.sql`,
`20261006120000_remove_wait_unlock.sql`, D05's `20261202120324` and `20261202120332`,
`supabase/verify/v2/wait_unlock_rls.sql` and `supabase/verify/drama_coins.sql`; its
AGENTS.md, Data Model Notes ("Wait-for-free was built here, and taken out again");
`docs/AGENTS-READER-V1.md`, Decisions — 2026-10-03 ("Prompt 23, Part A as built");
`docs/v2/README.md`; the live database as read on 2026-12-02. Public references, not
re-read for this page: Apple's App Review Guidelines 3.1.1, 3.2.2(x) and 5.1.2(i),
https://developer.apple.com/app-store/review/guidelines/ ; PostgreSQL's `AT TIME ZONE`,
https://www.postgresql.org/docs/current/functions-datetime.html , `pg_timezone_names`,
https://www.postgresql.org/docs/current/view-pg-timezone-names.html , and advisory
locks, https://www.postgresql.org/docs/current/functions-admin.html .
