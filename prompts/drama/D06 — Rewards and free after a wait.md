Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D06 — Database: rewards and free after a wait

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md`, `docs/MICRO-DRAMA-DESIGN.md`, the archived
> wait-for-free design (the dashboard's `supabase/migrations/20261003120000_wait_unlock.sql`
> and `supabase/verify/v2/wait_unlock_rls.sql`; the app's `docs/v2/README.md`) and both
> repositories as they stood that day. D03 to D05 were not written yet, so the names
> this page takes from them come from the architecture. Review it against the code and
> AGENTS.md before building ("Review prompt D06 against the code and AGENTS.md, and
> revise it."), then stop.
>
> **Kind: new build work, in the database.** One migration group in the dashboard
> repository: three tables, six functions (and a credit helper if D05 has none), a
> verify script and HTTP proofs. No Edge Function, no screen, no app code.
>
> **Why here.** Earned coins go through D05's ledger and the wait rule asks D05's
> `can_watch_episode()`, so rewards follow money (architecture § 17, stage 1). The app's
> Rewards screen, streak chip and wait on the unlock sheet (D28) call every function
> here; the dashboard's Money section (D13) edits the numbers they read.
>
> **The calls the owner may flip:**
> - **The wait takes the viewer's money lock,** the one key every money and reward
>   function uses (§ 9.8), so a free claim and a coin unlock of one episode can never
>   both pass. The archive locked per reader and story. *(Flip: per viewer and series.)*
> - **Tasks count only things done inside the app.** A check constraint allows two rule
>   types, `follows` and `episodes_finished` (*proposed*), so no task can pay for
>   allowing notifications or tracking (§ 1.1, Apple 5.1.2(i)), sharing (§ 12.5) or a
>   rating (design § 12.2, items 34 and 42). *(Flip: any rule, checked by the function.)*
> - **Task rules read rows the viewer writes** (`follows`, `watch_progress`: D04), so a
>   determined viewer can meet them through the API. **Decided by the owner on
>   2026-12-02: the watching task stays, with limits.** It pays once a day, at most half of
>   the daily check-in; it counts only episodes the viewer could open
>   (`can_watch_episode()` not `locked` or `unavailable`); its coins are earned coins,
>   expiring like the rest. A cheater gains half an episode a day at most, and D30's events
>   can show accounts that claim it without playing anything.
> - **The streak saver is a rolling week:** one missed day is bridged while fewer than
>   `streak_saver_per_week` savers were used in the 7 local days ending today; two or
>   more missed days start again at day 1. *(Flip: a calendar week, Monday to Sunday.)*
> - **A refused timezone change doesn't refuse the claim:** within 20 hours of the last
>   claim the stored zone stays, and the claim is judged in it. *(Flip: refuse the
>   claim.)*
> - **"3 days in a row" is counted from the check-ins,** not taken from the ladder day,
>   which starts again after day 7 (real numbers only). *(Flip: show the ladder day.)*
> - **No tasks are seeded:** their coins are the owner's numbers. *(Flip: seed
>   `follow_three` and `watch_five_today`, inactive, once the owner gives the coins.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D05 is built and live:** `can_watch_episode()`; `coin_accounts` with
   `reward_timezone` and `last_timezone_change_at`; `coin_lots`; `coin_transactions`;
   `episode_unlocks`, whose `source` accepts `wait` (§ 9.4); `coin_summary()`;
   `unlock_quote()`; `expire_earned_coins()` and its daily job; the viewer's advisory
   lock. Its verify scripts pass.
2. **D03 and D04 are built:** `app_config` exists with the catalogue's keys (D03 adds
   only those, by design), and `follows` and `watch_progress` exist with their policies.
   **This page's migration adds the reward and wait keys to `app_config`** (§ 9.2):
   `daily_reward_ladder` (seven values), `streak_saver_per_week`, `wait_unlock_enabled`
   and `wait_unlock_hours`, and `earned_coin_expiry_days` if D05 didn't add it with the
   ledger. The three v2 ad keys of § 9.2 wait for v2's own migration.
3. **The dashboard is on `dev`** with nothing uncommitted but this work, and no other
   session is editing either tree.
4. **The owner says yes** to the migration after seeing it and its dry run, and to the
   HTTP proofs' test series and throwaway readers (step 14).

If any is false, say which and stop.

**Owner tasks for this prompt:** none. The ladder, the saver, the expiry days and the
wait hours are the owner's numbers, set in D13's Money section; this page reads
`app_config` and never puts a number in a function. The verify script sets its own,
inside its rolled-back transaction.

## Part A — the migration

1. **Re-audit against D03–D05 as built,** and write down before any SQL: the viewer
   lock's expression; how D05 credits a lot and computes `balance_after` (a helper or
   inline SQL), and whether an earned credit repays debt (D05's rule; § 11.4 repays
   debt from purchases); the answer key D05 uses (`status`, as the archive did, unless
   D05 chose another); `can_watch_episode()`'s five answers; the `app_config` columns
   above; whether `unlock_quote()` reports the wait or left `TODO(wait)` (step 11).
   Where D05's code and this page differ on a name, the code wins.
2. **One migration file,** `<timestamp>_drama_rewards.sql` (*proposed*), in the house
   style of `20261003120000_wait_unlock.sql`: a header on what it adds (nothing legacy
   altered); functions `security definer` with `set search_path = ''` and
   schema-qualified names; the caller always `auth.jwt() ->> 'sub'`, never an argument;
   answers as data (`{"status": …}`), never errors, except for a call that can't be
   valid; a comment on every object; a teardown block.
3. **`reward_tasks`** (§ 9.2), written by admins only:
   - columns as § 9.2 (`slug` primary key, `label`, `description`, `coins`, `cadence`,
     `rule`, `sort`, `is_active`); no timestamps, as § 9.2 and § 9.9 give none;
   - checks: `slug` matches `^[a-z0-9_]{2,40}$` (*proposed*); `coins > 0`; `cadence`
     `once` or `daily`; `rule` is `{"type": …, "count": N}` (§ 9.2's example) with
     `type` `follows` or `episodes_finished` and `count` a whole number above 0;
     `is_active` defaults to `false`, so a task goes live when an admin turns it on;
   - RLS: anyone, guests included, reads active rows (§ 9.10); admins
     (`public.is_admin()`) read all and insert, update, delete. Grants: `select` to
     `anon` and `authenticated`; `insert`, `update`, `delete` to `authenticated`;
     nothing else, `truncate` included (the project hands new tables `ALL`);
   - seed nothing: D13's Money section edits the tasks (§ 14.2: label, coins, cadence,
     rule, order, active).
4. **`daily_checkins` and `task_claims`** (§ 9.4): columns and primary keys as § 9.4;
   `user_id` checked as a Clerk id (`^user_[A-Za-z0-9]+$`, as `entitlements` does);
   `streak_day` 1 to 7; `coins >= 0`; `task_slug` references `reward_tasks (slug)` on
   delete and update **restrict** (*proposed*: a claimed task is deactivated, never
   deleted or renamed). RLS: a viewer reads their own rows (today's policy shape,
   `user_id = (select auth.jwt() ->> 'sub')`); nobody writes but `service_role` and
   this page's functions; nothing for `anon`; no `is_admin()` branch (§ 9.10).
5. **Earned coins go through the ledger, once.** Use D05's credit helper if it has one.
   If D05 wrote those steps inline, add one, *proposed* `credit_earned_coins(p_user_id,
   p_amount, p_source, p_source_ref, p_note)`, used by every function here: an `earned`
   lot with `expires_at = now() + earned_coin_expiry_days`, a `credit` transaction
   with `balance_after` by D05's rule, unique by (`source`, `source_ref`). **Nobody may
   execute it** (revoke from `public`, `anon`, `authenticated`, `service_role`): a
   callable credit helper would let anyone print coins. A day worth 0 coins writes the
   check-in and no lot (`coin_lots.original_amount > 0`).
6. **`claim_daily_reward(p_timezone)` and `daily_reward_status(p_timezone)`** (§ 11.8,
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
   - **The claim:** the viewer's lock first; the `coin_accounts` row created if
     missing, as D05 does; the check-in; `ladder[streak_day]` earned coins (source
     `daily_reward`, `source_ref` `<user_id>:<local_date>`, note `daily_reward`:
     formats *proposed*). Answers: `claimed`, `already_claimed`, `invalid_timezone`
     (*proposed*), each with the status fields as they stand after the call.
   - **`daily_reward_status()`** is `stable`: the same timezone rule, nothing stored.
     It returns (*proposed* keys) `claimed_today`, `streak_day` (today's, or what a
     claim now would give), `coins`, `days_in_a_row` (walk back from the newest
     check-in while each step is one day, or two on a row that used the saver; 0 if the
     run can't go on today), `savers_left`, `ladder`, `timezone`, `next_reset_at` (the
     next local midnight), `seconds_until_reset` and `earned_coin_expiry_days`.
7. **`claim_task(p_slug)` and `task_status()`:**
   - **The day** for a `daily` task is the stored `reward_timezone`'s, or UTC before
     the first daily claim (*proposed*: § 9.8 gives these functions no timezone).
     `period_key` is `once`, or that date as `YYYY-MM-DD`.
   - **Progress:** `follows` counts the viewer's current `follows` rows;
     `episodes_finished` counts their `completed` `watch_progress` rows for episodes in
     `episodes_catalog`: all of them for `once`, those updated on today's local date
     for `daily`.
   - **The claim:** the viewer's lock; an inactive or unknown task, `unavailable`; a
     claim for this period already, `already_claimed`; progress below `count`,
     `not_done` (with `progress` and `target`); else the `task_claims` row and earned
     coins (source `task`, `source_ref` `<user_id>:<slug>:<period_key>`, note the
     slug), answered `claimed` (with `coins`). The words are *proposed*.
   - **`task_status()`** returns one row per active task by `sort` (*proposed*
     columns): `slug`, `label`, `description`, `coins`, `cadence`, `target`,
     `progress`, `claimed` (this period). Design § 10.9's "2 of 3" comes from it.
8. **`claim_wait_unlock(p_episode_id)` and `wait_unlock_status(p_series_id)`** (§ 11.9,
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

   `wait_unlock_status()` returns the whole seconds, **rounded up**, until the caller
   may claim again in that series (the newest `wait` unlock's `created_at` plus
   `wait_unlock_hours`, against `now()`); 0 when available or never claimed; null when
   the switch is off (*proposed*). Only `wait` rows count: a coin, rest-of-series, ad,
   gift or admin unlock neither starts nor stops the wait. The words on screen and the
   timer come from these same seconds (`countdownAt()`, `docs/v2/free-unlocks-app.patch`):
   that is D28's.
9. **Grants:** the six functions to `authenticated` only, revoked from `public` and
   `anon` by name (the project's default privileges grant `anon` by name: the
   2026-09-28 dry run caught it). The helper to nobody.
10. **Nothing here reads or writes `push_tokens`,** the notification permission or an
    analytics consent, and no answer offers anything for them (§ 1.1).
11. **`unlock_quote()`'s wait (D05).** § 9.8 has it return the wait status, but the rule
    is this page's. If D05 computes the wait in its own SQL, call
    `wait_unlock_status()` there instead, so the rule lives in one place; if it left
    `TODO(wait)`, fill it. Same signature, grants and keys; D05's scripts still pass.

## Part B — prove it

12. **`supabase/verify/drama_rewards.sql`** (new; named in § 9.13), in the style of
    `supabase/verify/v2/wait_unlock_rls.sql`: one subtransaction that raises on purpose
    at the end, results in a temp table, callers impersonated with `set local role` and
    `request.jwt.claims`. Callers: a guest, viewers A and B, a subscriber S (an
    `entitlements` row as `has_active_plan()` reads it: `ad_free` until D27 renames
    it), a lapsed viewer, an admin, `service_role`, and the owner for setup; fake ids
    such as `user_rlstestRewardsA`. It seeds its own series as the owner (five live
    locked episodes, one free, one scheduled, one without a ready video; a draft
    series' episode) and sets `app_config` for the run (seven different ladder values,
    saver 1, expiry 30, the wait on at 24 hours). It proves:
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
      `balance_after` matches `coin_summary()`, nothing on a repeat, never a
      `purchased` lot;
    - **tasks:** `not_done`, then `claimed`, then `already_claimed`; a `daily` task
      again the next local day; `unavailable` for inactive and unknown slugs; guests and
      viewers read active tasks only; an admin writes tasks, a viewer can't; rule types
      `notifications`, `push`, `tracking`, `share` and `rate` refused (23514); no
      function created here mentions `push_tokens` (`pg_proc.prosrc`);
    - **the wait:** the archive's 58 checks adapted to episodes and series, plus
      `disabled`, `unavailable` for scheduled, not-ready and draft episodes, and the
      lock taken being the viewer's;
    - **access:** viewers read only their own check-ins and claims and write neither
      (42501); `anon` reads neither and calls none of the six (42501); the helper is
      executable by nobody; all `security definer` with an empty `search_path`;
      `PUBLIC` holds no `EXECUTE`; the admin sees no viewer's rows.
13. **Dry run, broken copies, push.** Run the migration and every verify script inside a
    transaction made to fail on purpose. Then broken copies, each of which must fail the
    script: no cooldown; `floor` for `ceil`; a subscriber not recognised; a coin unlock
    starting the wait; no lock; the 20-hour rule off; the saver window ignored; the
    helper executable by `authenticated`; a `notifications` task allowed. Show the
    owner, and `npx supabase db push` only with their yes.
14. **HTTP proofs,** with the owner's yes: three throwaway readers made through Clerk's
    Backend API (`talebrim.d06.t1+clerk_test@example.com` and so on; the development
    instance mails nothing to `+clerk_test` addresses), freshly minted tokens, and a
    test series the proof creates with the secret key and removes:
    - five simultaneous `claim_daily_reward` calls: one `claimed`, four
      `already_claimed`, one check-in, one lot;
    - five simultaneous `claim_wait_unlock` calls on five episodes of a series: one
      `claimed`, four `cooldown`; five on one episode: one `claimed`, four `not_locked`;
    - a coin unlock (`unlock_episode()`, coins credited as the server would) and a wait
      claim on one episode at once: one `episode_unlocks` row, coins charged only if
      the coin unlock won;
    - `can_watch_episode()` under the claimer's token: `unlocked` for the claimed
      episode, `locked` for the next; the publishable key alone: every function refused.

    Clean up: the readers' rows in this page's and D04–D05's tables, deleted with the
    secret key by their ids (D08 adds them to `delete-account`), then each reader
    through `delete-account`; the test series, its episodes (unlocks first: they
    restrict) and its `video_assets` rows; the catalogue fingerprinted before and
    after. Read keys in-process and never print one.
15. **Types, gates, every script.** Regenerate `src/types/database.ts` in both
    repositories: additions only (§ 9.14), plus `unlock_quote()`'s if step 11 changed
    its return. The dashboard's `npm run typecheck`, `npm run lint` (0 errors; its known
    warnings) and `npm run build`. Every existing verify script, unchanged: the six of
    § 9.13 and D03–D05's.

## Record it

- **The app's AGENTS.md:** a Decisions entry, "D06 as built": the objects, the answer
  words, the proposed names and what the review settled, the checks and their counts,
  the broken copies and the HTTP proofs.
- **The dashboard's AGENTS.md,** Data Model Notes: an entry for the reward tables and
  functions, written like the existing ones.
- **The report** says how step 11 left `unlock_quote()`, and ends with § Owner
  reminders' open items, one line each. Commit only if the owner asks.

Do not:
- take the caller from an argument, or trust the phone's clock or date.
- add a task type, a reward or an answer that touches notifications, push tokens,
  tracking, sharing or ratings.
- let anyone execute the credit helper, or `anon` any function here.
- write coins outside D05's ledger, or ever a `purchased` lot.
- seed tasks, set the ladder, or put an owner's number in a function.
- change a legacy object (`books`, `chapters`, `unlocks`, `app_settings`,
  `activity_log`) or the archived migration and its v2 script.
- build the Rewards screen (D28) or a dashboard screen (D13).
- print a key or a token, or use a real person's email address for a test reader.

Sources: architecture § 1.1, § 4.6, § 4.7, § 9.2, § 9.4, § 9.8, § 9.9, § 9.10, § 9.13,
§ 9.14, § 11.4, § 11.8, § 11.9, § 12.5, § 17; design § 10.9, § 11.3, § 12.2 (items 34,
41, 42); the dashboard's `20261003120000_wait_unlock.sql`,
`20261006120000_remove_wait_unlock.sql` and `supabase/verify/v2/wait_unlock_rls.sql`;
its AGENTS.md, Data Model Notes ("Wait-for-free was built here, and taken out again");
`docs/AGENTS-READER-V1.md` (today's AGENTS.md, moved there by D02), Decisions —
2026-10-03 ("Prompt 23, Part A as built"); `docs/v2/README.md`; Apple's App Review
Guidelines 3.1.1, 3.2.2(x) and 5.1.2(i),
https://developer.apple.com/app-store/review/guidelines/ ; PostgreSQL's `AT TIME ZONE`,
https://www.postgresql.org/docs/current/functions-datetime.html , `pg_timezone_names`,
https://www.postgresql.org/docs/current/view-pg-timezone-names.html , and advisory
locks, https://www.postgresql.org/docs/current/functions-admin.html .
