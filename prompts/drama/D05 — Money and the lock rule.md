Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D05 — Database: money and the lock rule

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 1.1, § 1.3, § 4.3–§ 4.5, § 5.3, § 9.2, § 9.4,
> § 9.8–§ 9.10, § 9.13, § 10.1, § 10.4, § 10.5, § 10.9, § 11.1–§ 11.7, § 11.11–§ 11.13,
> § 14.2, § 14.5, § 17 stage 1, as corrected after the video audit), design § 10.6, § 10.8
> and § 10.9, the dashboard's migrations and verify scripts, and the code on the `ios`
> branch that day.
> **Reviewed 2026-12-02**, after D04, against both repositories (`micro-drama`, `dev`), the
> live database, D03 and D04 as built, the pages that read this one (D06, D08, D09, D13,
> D26, D27) and AGENTS.md ("Review prompt D05 against the code and AGENTS.md, and revise
> it."). Checked then: none of this page's objects exists; `app_config` holds D03's
> columns only; `entitlements` checks `^user_[A-Za-z0-9]+$` and holds no row;
> `has_active_plan()`'s definition hashes to md5 `cf1d2c41fa360b1b6e0a86f4517d9dfd`;
> `pg_cron` 1.6.4 runs one job, `notify-new-chapters`, as `postgres`; `activity_log` takes
> `actor_id` and `message`; the names D06, D08, D13, D26 and D27 read match this page.
> Five findings changed it: `playback_grants()` returns `provider` too (D09's STOP list
> needs it to choose how to sign); `reader_config()` stays as it is (step 13); the expiry
> job takes at most 500 viewers a run, hourly, so its locks never outgrow the shared lock
> table (step 11); both verify scripts must hold with real rows present; and the
> rehearsal runs once per script, since the CLI prints only the last result set. Next:
> "Implement prompt D05."
>
> **Kind: new build work, database only.** One migration group, two verify scripts, HTTP
> proofs. No app code (D26 draws the unlock sheet and Wallet), no Edge Function (D09's
> `playback` calls `playback_grants()`; D26's `sync-purchases` and webhook call the credit
> and refund functions), no store product (D33). Nothing here runs on a phone.
>
> **Why here.** The lock rule needs `episode_unlocks` and `has_active_plan()` (README), and
> this ledger is the only coin balance there is: D06 credits rewards through it, D08's
> account deletion clears it, D09 signs only what it allows.
>
> **The calls the owner may flip:**
> - **Guests get no money object:** `can_watch_episode()` and `coin_packs` are for signed-in
>   viewers (AGENTS.md's guest rule, D02 from § 8.6); a guest's locks come from
>   `episodes_catalog.access`. *(Flip: grant both to `anon`, as § 9.8 and § 9.10 list.)*
> - **"The rest of the series" needs two or more episodes left:** with one, § 11.6's discount
>   undercuts a single unlock (17 coins for a 20-coin episode), and a series released daily
>   would always sell at the discount. *(Flip: offer it from one.)*
> - **Only bought coins repay a debt** (§ 11.4); earned coins still count against it.
>   *(Flip: earned credits repay it too.)*
> - **An admin's reason is the viewer's history note** (§ 9.4's `note`), so the viewer reads
>   it; D13 tells the admin so. *(Flip: a fixed note; the reason in `activity_log` only.)*
> - **Admins watch like viewers:** no admin branch in the lock rule, as `has_active_plan()`
>   has none. *(Flip: admins open every episode, to review in the app.)*
> - **`unlock_quote()` carries the active packs' coins,** so the sheet needs one call
>   (§ 5.3, § 11.5); prices still come from the store. *(Flip: the app reads `coin_packs`.)*
> - **Only functions that change money take the viewer's lock,** and the expiry skips a
>   viewer whose lock is busy (the balance never counts an expired lot anyway). The four
>   readers (quote, summary, history, admin summary) take none: every writer checks again
>   under the lock. *(Flip: lock the readers too, as § 9.8's note reads literally; wait.)*
> - **The expiry runs every hour, at most 500 viewers a run, oldest expiry first** (§ 10.9
>   says daily): a backlog only delays the history's `expire` rows. *(Flip: daily at 03:15
>   UTC, with the same cap.)*
> - **`reader_config()` stays as D03 made it** (step 13). *(Flip: add
>   `earned_coin_expiry_days`, and relax D03's two key checks to "D03's four keys, with the
>   row's values".)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D04 is done** (pushed: `ef3e0c5` on the dashboard's `dev`, `e994b76` on the app's
   `micro-drama`): `drama_viewer_rows_rls.sql` passes live; `episodes_catalog` ends with
   `like_count`, its tenth column.
2. **The entitlement mirror is as `20261002120000` made it** (`has_active_plan()` checks
   `ad_free`). Save `pg_get_functiondef('public.has_active_plan()'::regprocedure)` in the
   scratchpad now (md5 `cf1d2c41fa360b1b6e0a86f4517d9dfd` on 2026-12-02): it must be
   byte-identical after the push (the rename is D27's, § 11.2).
3. **The history matches the database:** `npx supabase migration list --linked`
   (dashboard, on `dev`, nothing uncommitted but this work) shows local and remote alike,
   32 migrations, the last `20261202092047_drama_episode_likes.sql`. The eight verify
   scripts pass live with their counts: `reader_tables_rls` 47, `new_chapter_alerts_rls`
   67, `audio_read_policy` 27, `entitlements_rls` 31, `locked_text_rls` 29,
   `books_published_at` 31, `drama_catalog_rls` 379, `drama_viewer_rows_rls` 240. Never run
   `verify/v2/`: it fails by design. A first `ECONNRESET` from the pooler is transient:
   run the call again.
4. **The owner has given the two money values** (Owner tasks, 1).

If any is false, say which and stop.

## Owner tasks for this prompt

**1 · Two money values** (tell the agent) — *blocks the migration; a minute.*
`earned_coin_expiry_days` (§ 11.3: "30 days is suggested; the number is the owner's";
recommended 30) and `rest_of_series_discount_pct`, 0 to 50 (§ 11.12 targets 10–20%;
recommended 15). D13's Money section changes both later. Bought coins never expire,
whatever these say (Apple 3.1.1).

**2 · Your yes before the push** (step 15), as for every migration.

## Part A — the tables (dashboard repository)

1. **Re-audit against D03 and D04 as built:** `episodes_catalog` (ten columns since D04),
   `episodes_id_series_id_key`, `app_config`'s columns, `entitlements`. Models:
   `20261003120000_wait_unlock.sql` (answers as data, the advisory lock), `20261002120000`
   (a server-only table; a definer function's grants), `20260928130000` (a
   `cron.schedule`), D04's `20261202092039` (a pair key on `(episode_id, series_id)`; a
   function returning rows). Where D03's or D04's code differs from this page on a name,
   the code wins; report it.
2. **Three files** (`npx supabase migration new`): `drama_money_tables`,
   `drama_money_functions`, `drama_expire_earned_coins_schedule` (*proposed*), house style,
   each starting with `select set_config('lock_timeout', '5s', true);`.
3. **The tables** (§ 9.2, § 9.4), in `drama_money_tables`; columns `not null` unless
   nullable; ids `uuid primary key default gen_random_uuid()`.
   - **`coin_packs`:** `product_id text primary key` (`^[a-z0-9][a-z0-9_.]{0,99}$`, one
     id for both stores, § 11.3; D13 narrows it); `coins int` above 0; `bonus_coins int
     default 0`, at least 0; `is_first_top_up boolean default false`; `badge text`
     nullable, only `best_value`; `sort int default 0`; `is_active boolean default true`;
     `created_at`, `updated_at`. A partial unique index allows one active first top-up
     (`on ((true)) where is_first_top_up and is_active`). **No price column** (rule 6). It
     starts empty: D13 and D33 fill it.
   - **`coin_accounts`:** `user_id text primary key` (`^user_[A-Za-z0-9]+$`, as
     `entitlements`); `auto_unlock boolean default false`; `debt int default 0`, at least
     0; `first_top_up_at timestamptz` nullable (none: eligible); `reward_timezone text`,
     `last_timezone_change_at timestamptz`, nullable (D06's); `created_at`, `updated_at`.
   - **`coin_lots`:** `user_id text` → `coin_accounts` on delete cascade; `bucket text`
     (`purchased`, `earned`); `original_amount int` above 0; `remaining int` from 0 to
     `original_amount`; `expires_at timestamptz` nullable; `source text` (`purchase`,
     `daily_reward`, `task`, `ad`, `referral`, `admin`); `source_ref text`; `created_at
     timestamptz default clock_timestamp()` (lots of one transaction keep their order).
     Checks: **bought coins never expire** (`bucket = 'earned' or expires_at is null`);
     earned coins always carry a date; a purchased lot comes from `purchase` or `admin`, an
     earned one from the others or `admin`. Unique `(source, source_ref)` (§ 11.4's
     idempotency, across viewers: D06's keys include the viewer's id). Indexes `(user_id,
     bucket, expires_at) where remaining > 0` and `(expires_at) where bucket = 'earned' and
     remaining > 0`.
   - **`coin_transactions`:** `user_id text` → `coin_accounts` on delete cascade; `kind
     text` (`credit`, `spend`, `expire`, `refund`, `adjust`); `amount int`, signed by kind
     (`credit` above 0; `spend`, `expire`, `refund` below 0; `adjust` not 0); `balance_after
     int` at least 0; `episode_id`, `series_id`, `lot_id uuid`, nullable and **without
     foreign keys** (history outlives what it names); `note text` nullable; `created_at
     timestamptz default clock_timestamp()` (rows of one transaction keep distinct times,
     so `coin_history()`'s cursor skips none). Index `(user_id, created_at desc)`.
   - **`episode_unlocks`:** `user_id text` (a Clerk id); `episode_id uuid`; `series_id
     uuid`; `foreign key (episode_id, series_id) references public.episodes (id, series_id)
     on delete restrict on update cascade` (§ 9.4's delete rule, through D03's pair);
     `source text` (`coins`, `rest_of_series`, `wait`, `ad`, `gift`, `admin`); `coins_spent
     int default 0`, at least 0; `created_at timestamptz default now()`. Primary key
     `(user_id, episode_id)`; indexes `(user_id, series_id, source, created_at)` (D06's wait
     rule) and `(episode_id, series_id)`. Unlocks are permanent.
   - **`coin_pending_refunds`:** `source_ref text primary key`; `user_id text`;
     `received_at timestamptz default now()`.
4. **`app_config` gains** `rest_of_series_discount_pct int` (0–50) and
   `earned_coin_expiry_days int` (above 0), their defaults the owner's values. A change
   reaches new credits and quotes only: a lot keeps the date it was given. Neither goes
   into `reader_config()` (step 13).
5. **Triggers:** `public.set_updated_at()` before update on `coin_packs` and
   `coin_accounts` (§ 9.9).
6. **Access** (§ 9.10): RLS on all six, `revoke all ... from anon, authenticated`, then:

   | Table | `authenticated` | Policies |
   | --- | --- | --- |
   | `coin_packs` | `select, insert, update, delete` | select `is_active or public.is_admin()`; the rest `public.is_admin()` |
   | `coin_accounts`, `coin_lots`, `coin_transactions`, `episode_unlocks` | `select` | select own rows (`user_id = (select auth.jwt() ->> 'sub')`), no admin branch |
   | `coin_pending_refunds` | nothing | none: server only |

   `anon` holds nothing. Admins see viewers' money only through the admin functions.

## Part B — the functions, in `drama_money_functions`

7. **Every function:** `security definer`, `set search_path = ''`, schema-qualified names,
   a comment. `revoke all ... from public, anon, authenticated` (this project's default
   privileges grant by name, not only through `PUBLIC`: `20260928120000`), then `execute`
   only to the role named here; the internal helpers are revoked from `service_role` too
   and granted to nobody. The caller is `auth.jwt() ->> 'sub'`; only the service and
   admin functions take a viewer's id. **Answers are data:** the money functions return
   `jsonb` with a `status` word (the archive's key, which D06 and D08 read) and the numbers
   named here (*proposed* keys); the lock rule answers its five words as `text`. An
   exception is only for a call that can't be valid (22023) or a caller who may not
   (42501). `balance`, wherever an answer carries it, is `coin_balance()`'s object. Called
   without a caller (`service_role` keeps its default `EXECUTE`), a viewer function answers
   `{"status": "unavailable"}`, and `coin_history()` no rows. **The viewer's lock:** a
   function that writes money or an unlock first runs
   `perform pg_advisory_xact_lock(hashtextextended('viewer:' || <user id>, 0))` (the key is
   *proposed*; D06 and D08 take the same), then reads again all it decides on. A function
   that returns rows is `language sql`, as D04's `continue_watching()`: in plpgsql its
   output columns would be variables that clash with the tables' columns.
8. **The lock rule** (§ 9.8, § 1.3):
   - **`episode_watch_state(p_episode_id uuid, p_user_id text) returns text`**
     (*proposed*), stable, internal: `unavailable` without a row in `episodes_catalog`
     (D03's one "live" rule); else `free` when its `access` is free; `unlocked` when
     `episode_unlocks` holds the pair; `member` when `entitlements` holds an `ad_free` row
     for `p_user_id` ending after `now()` or never (`has_active_plan()`'s rule, for a named
     viewer); else `locked`. A null or empty id (a guest) gets only `free`, `locked` or
     `unavailable`. It exists because `playback_grants()` answers for a viewer named by
     `playback`, while `has_active_plan()` reads the token. `'ad_free'` is written here and
     in `has_active_plan()`: D27 renames both.
   - **`can_watch_episode(p_episode_id uuid) returns text`,** stable, `authenticated` only:
     `episode_watch_state(p_episode_id, auth.jwt() ->> 'sub')`. Created once, whole, with
     § 9.8's five answers (README).
   - **`playback_grants(p_user_id text, p_episode_ids uuid[])`,** stable, `service_role`
     only (§ 9.8, § 10.1): one row per distinct id, exactly `episode_id`, `access`
     (`episode_watch_state()` for that viewer; a guest when the id is null or empty),
     `video_asset_id`, `provider`, `provider_asset_id`, `thumbnail_seconds`,
     `caption_languages`, the last five from the **current** video and only when `access`
     is `free`, `unlocked` or `member` (null otherwise: nothing to sign). `provider` isn't
     in § 9.8's list: D09's STOP list asks for it, to choose how to sign. A null or empty
     array: no rows; more than 10 distinct ids: 22023. Vendor ids leave the database only
     through `playback`.
9. **The ledger** (§ 11.3, § 11.4), three internal helpers (*proposed*):
   - **`coin_balance(p_user_id text) returns jsonb`,** `{"available", "purchased",
     "earned", "debt"}`: coins left in purchased lots; in earned lots ending after `now()`
     (the server's clock ends earned coins on their date, job or not); the account's debt;
     **available = greatest(0, purchased + earned − debt)**. No account: all 0.
   - **`credit_coins(p_user_id, p_bucket, p_amount, p_source, p_source_ref, p_expires_at)
     returns uuid`:** makes the account if missing; inserts the lot `on conflict (source,
     source_ref) do nothing`, returning null when it existed; a `purchased` lot repays debt
     first (§ 11.4 step 3). It writes no transaction: each caller writes its own, with
     `balance_after` from `coin_balance()`. D06's earned credits use it.
   - **`spend_coins(p_user_id, p_amount, p_bucket default null)`:** takes coins in § 11.3's
     order, **earned first by soonest `expires_at`, then bought oldest first** (ties by
     `created_at`, then `id`), from unexpired lots with coins left, locked `for update`;
     with `p_bucket`, that bucket only. A request it can't cover raises (a caller's bug).
10. **For viewers** (`authenticated`):
    - **`unlock_quote(p_episode_id)`,** stable, writes nothing (§ 11.5): `status`
      (`episode_watch_state()`; `unavailable` without a caller), and when `locked`:
      `episode_id`, `series_id`, `episode_number`, `price` (the series'
      `coins_per_episode`), `balance`, `rest` (`{"episodes", "full_price", "price"}` by
      `unlock_rest_of_series()`'s rule, or null when that would answer anything but a
      price), `wait` (null under `-- TODO(wait)`: D06 fills § 11.9's status and seconds),
      `first_top_up_eligible` (no `first_top_up_at`, and an active first top-up pack
      exists), `auto_unlock`, `packs` (active packs' `product_id`, `coins`, `bonus_coins`,
      `is_first_top_up`, `badge`, `sort`; the first top-up first, and only when eligible).
    - **`unlock_episode(p_episode_id, p_expected_price int)`** (§ 11.4): the lock; no caller
      or not live → `unavailable`; `free`, `unlocked`, `member` → `already_open` with
      `access` (a subscriber is never charged); another price → `price_changed` with `price`
      (§ 14.5); too few coins → `insufficient` with `balance` and `price`; else
      `spend_coins()`, the unlock (`coins`, `coins_spent` the price) and a `spend`
      (−price, `episode_id`, `series_id`) → `unlocked` with `balance`. Auto-unlock (§ 11.7)
      is this call at the countdown's end, made by the app only when the switch is on.
    - **`unlock_rest_of_series(p_series_id, p_expected_price int)`** (§ 11.6): the lock; the
      series' live episodes whose `access` is `locked` and the caller hasn't unlocked; a
      member, or none left → `already_open`; an unpublished series, or one left →
      `unavailable`; price `ceil(n × coins_per_episode × (100 − rest_of_series_discount_pct)
      / 100)`; then `price_changed` (with `price`, `episodes`), `insufficient`, or
      `spend_coins()`, one `rest_of_series` unlock each (the total split to sum exactly:
      `floor(total ÷ n)`, one more on the lowest-numbered `total mod n`), one `spend`
      (−total, `series_id`, `note` the count) → `unlocked` with `episodes` and `balance`.
      Later releases aren't included.
    - **`set_auto_unlock(p_on boolean)`:** null → 22023; the lock; the account made if
      missing → `{"status": "saved", "auto_unlock": ...}`.
    - **`coin_summary()`,** stable: `coin_balance()`'s numbers; `expiring` (the next 5
      earned lots, `coins` and `expires_at`); `auto_unlock`; `first_top_up_eligible`.
    - **`coin_history(p_before timestamptz default null, p_limit int default 30)`,**
      stable, `returns table (id, kind, amount, balance_after, episode_id, series_id, note,
      created_at)`: the caller's, newest first, older than `p_before`, 1–100 rows.
11. **For the server** (`service_role`):
    - **`credit_coin_purchase(p_user_id text, p_product_id text, p_transaction_id text)`**
      (*proposed* arguments): `invalid` for a non-Clerk id or a blank argument;
      `unknown_product` for an id `coin_packs` lacks (a pack turned off after a sale still
      credits); the lock; `credit_coins()` (`purchased`, `coins + bonus_coins`, `purchase`,
      the store transaction id); none written → `already_credited` (the webhook and
      `sync-purchases` credit once between them); `first_top_up_at` set if empty; a
      `credit` (`lot_id`, `note` the product id); a waiting `coin_pending_refunds` row for
      the transaction is then applied as below and deleted → `refunded`; else `credited`.
      Each answer carries `balance`. D26 calls it.
    - **`refund_coin_purchase(p_user_id text, p_transaction_id text)`:** `invalid` for a
      blank argument; finds the lot by `(purchase, p_transaction_id)` and takes its
      viewer's lock (the lot's owner counts); no lot → under `p_user_id`'s lock, one
      `coin_pending_refunds` row → `pending`; a `refund` already naming the lot →
      `already_refunded`; else `remaining` → 0, `original_amount − remaining` joins the
      debt, a `refund` (−`original_amount`, `lot_id`) → `refunded` with `balance`. Unlocks
      stay; the balance never drops below 0.
    - **`expire_earned_coins()`** (§ 10.9): the viewers with earned lots past their date
      and coins left, oldest such lot first, **at most 500 a run** (*proposed*). Each
      viewer's lock is held until the run ends, and the shared lock table holds about 64
      locks per server connection (a few thousand in all on today's instance), so an
      uncapped run would fail whole, every time, once that many viewers' coins expire
      together. For each, `pg_try_advisory_xact_lock` on their key (busy: skipped, taken
      next run), then each lot → 0 with an `expire` (−remaining, `lot_id`) →
      `{"viewers", "lots", "coins", "skipped"}`.
    - **Its schedule,** in its own file as `20260928130000`: `select
      cron.schedule('expire-earned-coins', '15 * * * *', $$select
      public.expire_earned_coins()$$);` (*proposed* name; every hour at :15). It runs SQL
      as the owner: no Edge Function, no secret.
12. **For admins** (`authenticated`; 42501 unless `public.is_admin()`; § 14.2):
    - **`admin_viewer_summary(p_user_id text)`,** stable: `account` (auto-unlock, debt,
      first top-up), `balance`, `lots` (newest 200), `transactions` (newest 100), `unlocks`
      (newest 200: series, episode, source, coins spent, date), `plan` (the `entitlements`
      row, or null). Never a name or an email.
    - **`admin_adjust_coins(p_user_id text, p_amount int, p_bucket text, p_reason text)`:**
      `invalid` for a bad id, 0, a bucket other than `purchased` or `earned`, or a reason
      blank or over 500 characters; the lock; above 0 → `credit_coins()` (`admin`, a new
      uuid as `source_ref`; earned coins dated by `earned_coin_expiry_days`); below 0 →
      `insufficient` (with the bucket's coins) unless the bucket covers it, else
      `spend_coins()` in it; an `adjust` (`note` the reason) and one `activity_log` row
      (`actor_id` the admin's `sub`; a past-tense message with the viewer's Clerk id, the
      signed amount, the bucket and the reason, *proposed* copy; no name or email) →
      `adjusted` with `balance`.
13. **`reader_config()` stays as D03 made it,** though D03's migration comment names this
    group as adding `earned_coin_expiry_days`. No screen reads the days from it: Get coins
    shows dates from `coin_summary()` (design § 10.8), Rewards gets the days from D06's
    `daily_reward_status()`, and D13 edits the column. A fifth key would also fail four
    checks of D03's `drama_catalog_rls.sql`, which asserts exactly four keys for the guest
    and a viewer.
14. **Rehearse** as D04 did, once per script, since the CLI prints only the last result
    set: `begin;`, the three files, one script, `rollback;`, run with
    `npx supabase db query --linked -f <file>`. Every check passes, the eight existing
    scripts pass over the three files the same way, and nothing stays (no D05 table, no
    `expire-earned-coins` in `cron.job`). Five broken copies must each fail the script
    named: `unlock_episode` without the lock, `spend_coins` taking bought coins first, a
    refund adding no debt, `credit_coins` without `on conflict` (`drama_coins.sql`);
    `playback_grants` giving a locked episode its video (`drama_playback_grants.sql`).
15. **Push with the owner's yes:** `npx supabase db push --dry-run`, then
    `npx supabase db push --yes`; Part C live; then compare `has_active_plan()`'s
    definition with STOP item 2's copy. If the push stops part-way, stop: an applied file
    is history, so fix forward in a new one.

## Part C — the verify scripts

D03's house style, rolled back, each seeding its own series as the owner. Callers: the
guest, viewers A and B, subscriber S (an active `ad_free` row), E (an ended plan), an
admin, `service_role`, the owner; ids `user_rlstestCoinsA`, `…B`, `…S`, `…E`. **Both
scripts must hold with real rows present** (they run for years): they count only their
own ids, `rlstest` packs and `rlstest-` source refs, never a table's total. The bullets
are grouped by subject, not run order: B's owner-given unlocks (rest of the series) come
after the checks that need B without them, and the delete rule last.

**`supabase/verify/drama_coins.sql`** sets `app_config` for the run (discount 15, expiry
30) and seeds series P (20 coins, free count 1: episode 1 free, 2–7 locked, all live; 8
scheduled; 9 `processing`), a draft series D with a ready, past, locked episode, and packs
`rlstest_coins_100` (100 + 10), `rlstest_first` (first top-up), `rlstest_off` (inactive),
after turning off any real active first top-up pack (rolled back with the rest).
It proves:
- **Who touches what:** A reads only its rows of the four viewer tables and can't insert,
  update, delete or truncate any (42501); B's rows survive; the guest gets 42501 on all six
  tables; the admin reads no viewer's row and gets 42501 on `coin_pending_refunds`;
  `service_role` reads all. `coin_packs` (its `rlstest` rows): A sees only the active
  ones, the admin all; A's insert is refused (42501), and its update and delete change
  nothing; a second active first top-up is refused (23505).
- **Checks refuse** a purchased lot with a date, an earned lot without one, `remaining`
  above `original_amount`, a purchased lot from `daily_reward`, a `spend` above 0, a
  non-Clerk account id (23514) and a repeated `(source, source_ref)` (23505).
- **Credit:** `credit_coin_purchase(A, rlstest_coins_100, rlstest-txn-1)` → `credited`, 110,
  one lot, one `credit`, `first_top_up_at` set; again → `already_credited`, nothing new;
  `rlstest_off` still credits (to a probe id, `user_rlstestCoinsZ`, so A's numbers below
  hold); an unknown product → `unknown_product`; a bad id → `invalid`; A and the guest
  can't call it (42501).
- **Balance:** with A's earned lots of 30 (ending in 2 days), 20 (in 10) and 15 (ended
  2000-01-01, not zeroed, so the expiry's oldest-first run takes it first),
  `coin_summary()` → available 160, purchased 110, earned 50, debt 0; `expiring` lists 30,
  then 20.
- **Quote:** `unlock_quote(P2)` for A → `locked`, `price` 20, available 160, `rest` `{6,
  120, 102}`, `wait` null, not eligible, no first top-up in `packs`; for B → eligible, the
  first top-up first; for S → `member`; P1 → `free`; P8 → `unavailable`.
- **Unlock and spend order:** (P2, 19) → `price_changed` 20, nothing spent; (P2, 20) →
  `unlocked`, 140, the 2-day lot at 10, one `spend` of −20 with `balance_after` 140; again →
  `already_open`, nothing new; (P3, 20) empties the 2-day lot, then takes 10 from the 10-day
  one; `pg_locks` shows A's key held; P4 and P5 use up the earned coins before the bought
  lot falls.
- **Who pays:** B (no coins) on P4 → `insufficient` (0, 20); S → `already_open`
  (`member`), no row; E and the admin → `insufficient`; P1 → `already_open` (`free`); P8,
  P9, D's episode and a random id → `unavailable`, as for `service_role` (no caller).
  `can_watch_episode()` agrees (P2: A `unlocked`, B `locked`, S `member`).
- **Rest of the series:** A's `rest` → `{2, 40, 34}`; (P, 33) → `price_changed` (34, 2);
  (P, 34) → `unlocked` (2): two `rest_of_series` rows of 17, one `spend` of −34 noted 2;
  again → `already_open`. B, given unlocks of P2–P6 by the owner: `rest` null,
  `unavailable`. S → `already_open`; D → `unavailable`.
- **Auto-unlock:** `set_auto_unlock(true)` → `saved`; A's quote shows it; B's untouched.
- **Expiry:** `expire_earned_coins()` answers at least 1 lot and 15 coins (real lots may
  join them); A's 2000-01-01 lot is at 0, with one `expire` of −15, and A's available is
  unchanged; a second run writes A nothing; A can't call it (42501); `cron.job` holds
  `expire-earned-coins` at `15 * * * *`.
- **Refund with debt:** `refund_coin_purchase(A, rlstest-txn-1)` → `refunded`: the lot at 0,
  the debt 110 minus what it held, available never below 0, A's unlocks kept; again →
  `already_refunded`; `credit_coin_purchase(A, …, rlstest-txn-2)` repays the debt first
  (its lot's `remaining` 110 minus the debt; debt 0).
- **Refund before purchase:** `refund_coin_purchase(B, rlstest-txn-9)` → `pending`, one
  row; `credit_coin_purchase(B, …, rlstest-txn-9)` → `refunded`, the row gone, B's
  available and debt 0.
- **Admin tools:** `admin_viewer_summary(A)` holds A's lots, transactions, unlocks and
  `plan` null (S's: its row); A calling it → 42501. `admin_adjust_coins(A, 50, 'earned',
  'Sorry for the playback problem.')` → `adjusted`: an `admin` lot ending in 30 days, an
  `adjust` noted with the reason, one `activity_log` row by the admin naming A; (A, −1000,
  'purchased', …) → `insufficient`; 0, `gold` or a blank reason → `invalid`; A → 42501.
- **Delete rule:** deleting P2 or series P (the owner) → 23503; deleting P9 works.
- **Functions:** all security definer, empty `search_path`; `anon` and `PUBLIC` execute
  none; `authenticated` executes the six viewer functions, `can_watch_episode` and the two
  admin ones, not the four server ones; `service_role` executes those four; nobody executes
  the helpers or `episode_watch_state`.

**`supabase/verify/drama_playback_grants.sql`** seeds P (free count 1): 1 live, free,
captioned `{en,es}`; 2 live, locked; 3 live, locked, unlocked by A; 4 scheduled; 5
`processing`; and D's episode. It proves:
- **`can_watch_episode()`:** the guest 42501; A: 1 `free`, 2 `locked`, 3 `unlocked`, 4, 5,
  D and a random id `unavailable`; B: 3 `locked`; S: 2 and 3 `member`, 1 `free` (free comes
  first); E, the admin and `service_role`: 2 `locked`.
- **`playback_grants()`** as `service_role`: for null and `''`, 1 `free` with its five video
  columns (`cloudflare_stream`, `{en,es}`), 2 and 3 `locked` without, the rest
  `unavailable` without; for A, 3 `unlocked` with them; for S, 2 and 3 `member` with them;
  for E and the admin's id, 2 `locked`; a repeated id once; an empty array no rows; 11
  distinct ids 22023; exactly seven columns, `provider` after `video_asset_id`; with a
  ready replacement pending on 1, still the current video.
- **Who may call:** the guest, A and the admin get 42501 on `playback_grants`; both
  functions are security definer with an empty `search_path`.

Then re-run the eight scripts of the STOP list, unchanged, each with its count.

## Part D — types and gates

16. **Types, with a baseline first.** Before the push, run both generators into the
    scratchpad and diff each against its committed `src/types/database.ts` (after D04 both
    matched exactly); if the generator has drifted, keep its output as the baseline and
    report the drift. After the push, regenerate into both repositories (dashboard:
    `npx supabase gen types typescript --linked`, redirected from Git Bash; app:
    `npm run types:gen`): against the baseline, additions only (six tables, `app_config`'s
    two columns, the functions; the helpers show too, though no client may call them).
    Then the dashboard's `typecheck`, `lint` (0 errors, its 4 known warnings) and `build`;
    the app's `typecheck`, `lint` and `test` (648 tests in 40 suites at D04).

## Part E — HTTP proofs

17. A scratch script as D04's (the `.env` read in-process, nothing printed; throwaway
    viewers A, B and S from Clerk's Backend API: `POST /v1/users` with
    `skip_password_requirement`, then `POST /v1/sessions` and
    `POST /v1/sessions/{id}/tokens`, a token that lives 60 seconds, minted just before use
    and its `sub` and `role` checked locally), with a test series (free 1, locked 2–18,
    live; `rlstest` slug, `rlstest-` video ids) and packs `rlstest_coins_100` and
    `rlstest_coins_20`, made with the service key, the packs **turned off** (a pack that's
    off still credits), so no viewer's list shows them:
    - **A's path:** with no coins, `rpc/unlock_quote` on 2 → `locked`, available 0, and
      `rpc/unlock_episode` → `insufficient`; a credit (service key, a unique
      `rlstest-txn-…`) → `credited`, then `already_credited`; a wrong price →
      `price_changed`, the right one → `unlocked`; `rpc/coin_history` shows both rows.
    - **Five at once on one episode** (3, `Promise.all`) → one `unlocked`, four
      `already_open`; one unlock row; one `spend`.
    - **Five at once on five episodes** (4–8) for B, credited 20 coins → one `unlocked`,
      four `insufficient`.
    - **Grants** (service key): for A, 2 `unlocked` with its video columns; for no user, 2
      `locked` without; S with an `entitlements` row written as the functions write it
      (`ad_free`, an hour) → `member`, and `locked` once it is deleted.
    - **Refused** (read the body): the guest's `unlock_quote` and `can_watch_episode`; A's
      `credit_coin_purchase` and `playback_grants`; A's insert into `coin_lots`.
    - **Timing:** the median of 10 `unlock_quote` calls and of 10 real unlocks (episodes
      9–18, after two more `rlstest_coins_100` credits for A) from this PC, against § 5.3's
      400 ms and 1.5 s (targets for after the compute upgrade; D04's like insert took a
      median 348 ms on today's instance).
    - **Clean up** with the service key: the throwaways' `episode_unlocks` first (they
      block the episodes' delete), then transactions, lots, accounts, pending refunds and
      `entitlements` rows (`delete-account` learns these tables in D08); the test packs,
      series and video rows; the Clerk users. Check nothing remains.

## Record it

A Decisions entry in the app's AGENTS.md, "D05 as built": the files, the objects, each
*proposed* name as built, the lock key, every function's answers and keys (D06, D08, D09,
D13 and D26 read them), the owner's two values, both scripts' counts, the type diffs, the
proofs and timings, and anything that differs from this page. A bullet in the dashboard
AGENTS.md's "The micro-drama conversion", as D04's: the objects, who writes each, the
expiry job, the verify commands. Commit only if the owner asks. End the report with
§ Owner reminders' open items, one line each.

Do not:
- rename `ad_free` or change `has_active_plan()` (D27); change `reader_config()` (step 13);
  build the wait or rewards (D06), account deletion (D08), `playback` (D09), or
  `sync-purchases` and the webhook (D26).
- put a price, a currency or a store product in a table or function (rule 6); seed real
  packs; expire bought coins; let the balance go below 0.
- let a client write a money table, give `anon` a money object, or let an argument say who
  is asking outside the service and admin functions.
- raise for a business outcome, move coins outside the viewer's lock, or call a helper from
  outside these functions.
- write a viewer's name or email anywhere, `activity_log` included; print a secret, write
  one to a file, or put a personal email address in a file.
- leave a throwaway, test pack or test row behind; push without the owner's yes; hand-edit
  a generated types file; commit unasked.

Sources: architecture § 1.1, § 1.3, § 4.3–§ 4.5, § 5.3, § 8.5, § 8.6, § 9.2, § 9.4,
§ 9.8–§ 9.10, § 9.13, § 9.14, § 10.1, § 10.4, § 10.5, § 10.7, § 10.9, § 11.1–§ 11.7,
§ 11.11–§ 11.13, § 14.2, § 14.5, § 17 stage 1; design § 10.6, § 10.8, § 10.9; the README;
D03 and D04 and their records (AGENTS.md, Decisions — 2026-12-02), and what D06, D08, D09,
D13, D26, D27 and D28 expect of this page; the dashboard's `20261002120000`,
`20261003120000`, `20260928130000`, D04's `20261202092039`, `entitlements_rls.sql`,
`drama_catalog_rls.sql` (its `reader_config()` checks), `v2/wait_unlock_rls.sql` (its
advisory-lock check) and its AGENTS.md § Data Model Notes ("The server knows who
subscribes", "Wait-for-free was built here, and taken out again"); the app's
`src/types/states.ts` (`resolveChapterState()`, the rule moved to the server); the live
database as read on 2026-12-02 (no D05 object, `app_config`'s columns, `cron.job`, the
lock settings, `has_active_plan()`'s hash). Public references, not re-read for this page:
https://www.postgresql.org/docs/current/explicit-locking.html#ADVISORY-LOCKS,
https://www.postgresql.org/docs/current/runtime-config-locks.html and
https://supabase.com/docs/guides/database/extensions/pg_cron .
