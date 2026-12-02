Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D04 — Database: viewer rows and likes

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 1.3, § 4.9, § 4.10, § 5.3, § 8.4–§ 8.7, § 9.3,
> § 9.7–§ 9.10, § 9.13, § 9.14, § 12.2, § 12.7, § 17 stage 1), design § 10.2 and § 10.11,
> the dashboard's reader-table migrations and verify scripts, and the code on the `ios`
> branch that day. Review it against the code and AGENTS.md before building ("Review
> prompt D04 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work, database only.** One migration group in the dashboard
> repository, its verify script and its HTTP proofs. The app's writers come later (the
> progress writer D21, likes D19, My List D22, tastes D25). Nothing here runs on a phone.
>
> **Why here.** These are the only rows the app writes itself (AGENTS.md's rule 2), and
> each points at D03's `series` and `episodes`. The like count joins D03's
> `episodes_catalog`. D06's tasks and D07's statistics read them.
>
> **The calls the owner may flip:**
> - **Each copied `series_id` is checked** by a foreign key on `(episode_id, series_id)`
>   against D03's `unique (id, series_id)`, so Continue, a series' likes and D07's
>   statistics count only what is true. *(Flip: trust the app's copy, as § 9.3 allows.)*
> - **The progress clock is the server's `clock_timestamp()`** rather than the
>   transaction's `now()`, so rows written in one call get distinct times in the order
>   written, and a guest's merged history keeps its order. Still the server's clock (§ 8.7).
>   *(Flip: `set_updated_at()`'s `now()`, as today's `reading_positions`; merged rows
>   then share one time and their order is lost.)*
> - **`continue_watching()` returns every series the viewer watched, newest first,** with
>   the episode to resume, or none once they have caught up: Continue uses the rows with an
>   episode, My List's History all of them (D21 needs both). *(Flip: leave caught-up
>   series out, so History reads `watch_progress` itself.)*
> - **`merge_guest_progress()` skips** a malformed row or one whose episode no longer
>   exists, and refuses a call that isn't an array of at most 200 rows (§ 8.4's guest store
>   keeps 200). *(Flip: refuse the whole batch over one bad row.)*
> - **A like needs a live episode; a progress row or a follow doesn't** (§ 9.10 asks it of
>   likes only), so a late progress flush for an episode just taken down still lands.
>   *(Flip: all three need a live episode or a published series.)*
> - **A viewer keeps at most 50 tastes** (`taste_tag_ids`). *(Flip: no cap.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D03 is done:** `drama_catalog_rls.sql` passes live, `episodes_catalog` has exactly its
   nine columns, and `episodes` has `unique (id, series_id)`.
2. **The history matches the database** (`npx supabase migration list --linked`), and the
   six scripts of § 9.13 and D03's pass live with their counts.
3. **The owner says yes** before the push (step 11), after seeing the files and the
   rehearsal.

If any is false, say which and stop. **Owner tasks:** none beyond that yes.

## Part A — the migration (dashboard repository)

1. **Re-audit against D03 as built.** Read `episodes_catalog`'s live definition (`select
   pg_get_viewdef('public.episodes_catalog'::regclass, true)`), its options, the unique
   pair's name and D03's verify script. Where D03's code and this page differ on a name,
   the code wins; report it. Models: the reader tables (`20260923121634`, `…638`, `…642`),
   the progress clock (`20260924190305`) and a view replaced with its options restated
   (`20261006190100`).
2. **Two files,** with `npx supabase migration new`: `drama_viewer_rows` and
   `drama_episode_likes` (*proposed*), each starting with `select
   set_config('lock_timeout', '5s', true);`, in the house style (a header, a comment on
   every object, a teardown).
3. **The tables** (§ 9.3, § 12.7), in `drama_viewer_rows` except the two like tables.
   Columns `not null` unless marked; `user_id text default (auth.jwt() ->> 'sub')`, the
   Clerk id (never a `uuid`, no viewers table); `created_at timestamptz default now()`.
   - **`watch_progress`:** `user_id`; `episode_id uuid`; `series_id uuid` → `series` on
     delete cascade; `foreign key (episode_id, series_id) references public.episodes (id,
     series_id) on delete cascade on update cascade`; `position_seconds numeric` at least
     0; `duration_seconds numeric` nullable, at least 0; `completed boolean default false`
     (the writer sets it at 90% or `playToEnd`, § 8.7); `updated_at timestamptz default
     now()`; `created_at`. Primary key `(user_id, episode_id)`; indexes `(user_id,
     updated_at desc)`, `(user_id, series_id)`, `(episode_id, series_id)` and
     `(series_id)` (the cascades look rows up by them).
   - **`follows`** (My List; viewers never read "follow", § 3.1): `user_id`; `series_id
     uuid` → `series` on delete cascade; `created_at`. Primary key `(user_id, series_id)`;
     index `(series_id)` (D07's alerts).
   - **`viewer_profiles`:** `user_id text primary key default (auth.jwt() ->> 'sub')`;
     `taste_tag_ids uuid[] default '{}'`, `cardinality` at most 50; `created_at`,
     `updated_at`. D03's `series_catalog.tags` carry each tag's `id`, so the app (D25)
     stores ids, as § 9.3 says.
   - **`episode_likes`** (in `drama_episode_likes`): `user_id`; `episode_id uuid`;
     `series_id uuid` → `series` on delete cascade, and the same pair foreign key as
     `watch_progress`; `created_at`. Primary key `(user_id, episode_id)`: one like for each
     viewer on each episode. Indexes `(user_id, series_id)` (the viewer's likes in the
     series open in the player, § 12.7), `(episode_id, series_id)`, `(series_id)`.
   - **`episode_like_counts`** (same file): `episode_id uuid primary key` → `episodes` on
     delete cascade; `like_count int default 0`, at least 0.
4. **Triggers** (§ 9.9):
   - **the progress clock:** `public.set_progress_clock()` (*proposed*), plpgsql, `set
     search_path = ''`, before insert or update on `watch_progress`
     (`watch_progress_set_updated_at`): `new.updated_at := clock_timestamp()`, overwriting
     whatever the client sent;
   - `public.set_updated_at()` before update on `viewer_profiles`
     (`viewer_profiles_set_updated_at`);
   - **the like count:** `public.count_episode_like()` (*proposed*), `security definer`,
     `set search_path = ''`, after insert or delete for each row on `episode_likes`
     (`episode_likes_count`). An insert adds 1 (`insert ... values (new.episode_id, 1) on
     conflict (episode_id) do update set like_count = episode_like_counts.like_count + 1`).
     A delete subtracts 1, never below 0, **and never inserts**: when an episode or a
     series is deleted, its likes go by cascade, and an upsert there would recreate the
     count row of an episode being deleted, failing its foreign key and the delete with
     it. Likes are never updated (no grant), so there is no update branch.
   - Revoke `execute` on both functions from `public`, `anon`, `authenticated`.
5. **Access** (§ 9.10), the reader tables' pattern: RLS on, `revoke all ... from anon,
   authenticated`, then for `authenticated`:

   | Table | Grants | Policies |
   | --- | --- | --- |
   | `watch_progress`, `follows` | `select, insert, update, delete` | one per command, own rows |
   | `viewer_profiles` | `select, insert, update` | select, insert, update, own row |
   | `episode_likes` | `select, insert, delete` | select and delete own rows; insert own rows **and** `exists (select 1 from public.episodes_catalog ec where ec.id = episode_id)` |
   | `episode_like_counts` | `select` | select on `public.is_admin()`; viewers read counts only through `episodes_catalog` |

   "Own rows" is today's shape, `user_id = (select auth.jwt() ->> 'sub')`, in `using` and
   `with check`. No `is_admin()` branch on a viewer table (§ 9.10). Supabase's advisor
   flags these policies (`auth_rls_initplan`): a false positive (AGENTS.md's Standing
   lessons). `anon` holds nothing on any of the five.
6. **`episodes_catalog` gains `like_count`** (§ 12.7), in `drama_episode_likes`: `create
   or replace view public.episodes_catalog with (security_invoker = off, security_barrier
   = on)`, D03's definition as it is live with every column in its place, plus
   `coalesce(lc.like_count, 0) as like_count` last, from `left join
   public.episode_like_counts lc on lc.episode_id = e.id`. Restate the grants (`revoke
   all`, then `select` to `anon, authenticated`) and the comment. A like never touches
   `episodes`, so it broadcasts nothing: other viewers' likes arrive with the next
   catalogue refresh (§ 12.7).
7. **`merge_guest_progress(p_rows jsonb)`** (§ 4.10, § 9.8), in `drama_viewer_rows`:
   `returns jsonb`, plpgsql, `security definer`, `set search_path = ''`; `execute` to
   `authenticated` only (revoke from `public, anon`).
   - The caller is `auth.jwt() ->> 'sub'`; without one it raises 42501.
   - `p_rows` must be a JSON array of at most 200 elements, else it raises 22023 (a call
     that can't be valid). The app (D21) sends the guest's rows **newest first**, each
     `{"episode_id": "<uuid>", "position_seconds": <number>, "duration_seconds": <number or
     null>, "completed": <boolean>}`; other keys are ignored (a `user_id` never counts).
   - It inserts the rows in reverse order (oldest first), so the progress clock gives the
     newest the latest time. A malformed element, or one whose episode doesn't exist, is
     skipped. `series_id` comes from the episode, never from the phone. `on conflict
     (user_id, episode_id) do nothing`: the server's own row wins (§ 4.10), counted as
     skipped.
   - It answers `{"inserted": n, "skipped": n}` (*proposed* keys). It compares no device
     time (§ 8.7).
8. **`continue_watching(p_limit int default 20)`** (§ 4.9, § 9.8), same file: `stable`,
   `security definer`, `set search_path = ''`; `execute` to `authenticated` only.
   - For each series of the caller's progress rows, looking only at episodes in
     `episodes_catalog` (D03's one "live" rule): the latest row (by `updated_at`, then
     `episode_id`) is the last episode watched. The episode to resume is that one at its
     `position_seconds` if it isn't `completed`; else the lowest-numbered live episode
     above it, at 0 (locked or not: the lock moment takes over, § 4.3); else none (caught
     up).
   - Returns (*proposed* columns) `series_id uuid, episode_id uuid, episode_number int,
     position_seconds numeric, last_episode_id uuid, last_episode_number int, updated_at
     timestamptz`; `episode_id`, `episode_number` and `position_seconds` null when caught
     up. Newest `updated_at` first; `p_limit` clamped to 1–100 (D21 asks for 100).
9. **Rehearse.** Both files and Part B's script in one scratch file between `begin;` and
   `rollback;`, run with `npx supabase db query --linked -f <file>`: every check passes and
   nothing stays (`to_regclass('public.watch_progress')` is null). Three broken copies must
   each fail the script: a like policy without the live check; a count trigger whose
   delete branch upserts (the episode delete then fails); `set_updated_at()` as the
   progress clock (merged rows tie).
10. **The legacy stays:** nothing here touches `reading_positions`, `library_items`,
    `unlocks` or their policies; `reader_tables_rls.sql` proves it.
11. **Push with the owner's yes:** `npx supabase db push`, then Part B live.

## Part B — the verify script

`supabase/verify/drama_viewer_rows_rls.sql` (§ 9.13), D03's house style: rolled back,
callers impersonated, its own rows seeded as the owner, `VF001` for a missing
precondition. Callers: the guest, viewers A and B, subscriber S (an active `ad_free`
`entitlements` row), an admin, `service_role`, the owner; fake ids `user_rlstestViewA`,
`…B`, `…S`. Seed: published series P (episodes 1–3 live, 4 scheduled, 5 with a
`processing` video), published series Q (episodes 1–2 live), draft series D (one ready,
past episode). It proves:

- **Own rows only, for `watch_progress`, `follows` and `viewer_profiles`:** A inserts its
  own row without a `user_id`, then sees exactly it; can't insert as B (42501), update or
  delete B's (`rows=0`), or hand its row to B (42501); can't truncate (42501). B's row
  survives. S is a viewer like A. The guest is refused everything (42501). The admin
  reads no viewer's row. `service_role` reads them all. A can't delete its profile
  (42501); 51 taste ids are refused (23514).
- **The progress clock:** an insert carrying `updated_at` 2000-01-01, and an update
  setting it, both end with the server's time; two rows written in one statement get
  distinct times in the order written.
- **Checks:** `position_seconds` −1 and `duration_seconds` −1 are refused (23514); a
  progress row or a like naming P's episode with Q's `series_id` is refused (23503).
- **Likes:** A likes P1 (`rows=1`); a second like of P1 is refused (23505); likes of P4
  (scheduled), P5 (not ready) and D's episode are refused (42501), as is a like as B and
  any update. B likes P1: the count is 2. A takes its like back: 1. A can't delete B's
  (`rows=0`). The guest can't like (42501).
- **The count:** A reads no `episode_like_counts` row directly (`rows=0`); the guest gets
  42501; the admin reads it. `episodes_catalog.like_count` equals the count for every
  caller, and 0 for an episode with none. With the count set to 0 by the owner, a deleted
  like leaves 0. Deleting P3 (the owner) removes its progress, likes and count row with no
  error; deleting series Q does the same for its episodes.
- **The view:** `like_count` is the tenth column (by position: D08 appends after it), the
  nine before it unchanged in order; options `security_invoker=off`, `security_barrier=on`;
  `anon` and `authenticated` hold `SELECT` only.
- **`merge_guest_progress()`:** A holds P1 at 50 s. Merging, newest first, P2 at 20 s
  (carrying a `user_id` of B), P1 at 10 s, an unknown episode, and a row whose position is
  `"x"` answers `{"inserted": 1, "skipped": 3}`: P1 stays at 50 s; P2 is A's, with
  `series_id` P. B's rows are untouched. A non-array and 201 rows raise 22023; the guest
  and `service_role` (no caller) get 42501. Two rows merged in one call: the first in the
  array has the later `updated_at`.
- **`continue_watching()`:** with A's rows set (as the owner) to P2 at 30 s, unfinished,
  and Q2 completed (Q's last):
  P resumes at episode 2, 30 s; Q comes back caught up (no episode, last episode 2); with
  P2 completed, P resumes at episode 3 at 0; a row on D's episode adds no D row; order is
  newest first; `p_limit` 1 gives one row. B sees none of A's; the guest gets 42501.
- **Functions:** `merge_guest_progress`, `continue_watching` and `count_episode_like` are
  security definer with an empty `search_path`, as is `set_progress_clock`'s path;
  `authenticated` executes the first two, `anon` and `PUBLIC` nothing; no client role
  executes the two trigger functions.

Then re-run § 9.13's six scripts and `drama_catalog_rls.sql`, unchanged (D03 checks its
nine columns by position, so `like_count` doesn't break it).

## Part C — types and gates

12. Regenerate `src/types/database.ts` in both repositories, as D03 did (dashboard: `npx
    supabase gen types typescript --linked` from Git Bash; app: `npm run types:gen`). Each
    diff is additions only: five tables, `like_count` on `episodes_catalog`, two functions.
13. The dashboard's `typecheck`, `lint` (0 errors, its known warnings) and `build`; the
    app's `typecheck`, `lint` and `test`.

## Part D — HTTP proofs

14. A scratch script, as D03's (the dashboard's `.env` read in-process, no value printed,
    two throwaway viewers A and B made through Clerk's Backend API, tokens minted and used
    at once), with a test series made with the service key (two live episodes, one
    scheduled; `rlstest` in its slug):
    - **Progress:** A's insert carrying `updated_at` 2000-01-01 comes back with the
      server's time; B's read of A's row answers `[]`.
    - **Likes:** A likes episode 1 (201); the guest reads `like_count` 1 in
      `episodes_catalog`; B likes it: 2; A again: refused (23505 in the body); A on the
      scheduled episode: refused (42501); A takes it back: 1; the guest's like: refused.
    - **My List and tastes:** A adds and removes a follow; upserts its profile.
    - **The two functions:** `rpc/merge_guest_progress` and `rpc/continue_watching`
      answer as Part B expects.
    - **Timing:** the median of 10 like inserts and 10 deletes from this PC, reported
      against § 5.3's 800 ms (a target for after the compute upgrade, § 19.1).
    - **Clean up** with the service key: the throwaways' rows in the five tables
      (`delete-account` learns them only in D08), the test series (its episodes go with
      it), its video rows and the Clerk users. Check nothing remains.

## Record it

A Decisions entry in the app's AGENTS.md, "D04 as built": the files, the objects, each
*proposed* name as built, the script's check count, the type diffs, the proofs and the
like timings, and anything that differs from this page; add the merge's row shape and
`continue_watching()`'s columns, which D21 reads. A paragraph in the dashboard AGENTS.md's
"The micro-drama conversion". Commit only if the owner asks. End the report with § Owner
reminders' open items, one line each.

Do not:
- let the app (or a policy) write `episode_like_counts`, or let the count trigger insert on
  a delete.
- give an admin a branch on a viewer table, or `anon` anything at all here.
- trust a `series_id`, `updated_at` or `user_id` the phone sends.
- add `comment_count` (D08), extend `delete-account` (D08), or touch the reader tables.
- seed real rows, or leave a test row or throwaway behind.
- print a secret, write one to a file, or put a personal email address anywhere.
- push without the owner's yes, hand-edit a generated types file, or commit unasked.

Sources: architecture § 1.3, § 3.1, § 4.3, § 4.9, § 4.10, § 5.3, § 8.4–§ 8.7, § 9.3,
§ 9.7–§ 9.10, § 9.13, § 9.14, § 12.2, § 12.7, § 17 stage 1; design § 10.2, § 10.11; the
README's "Who builds what"; D03 (this series); D21's needs (its STOP list); the dashboard's
migrations `20260923121634`, `20260923121638`, `20260923121642`, `20260924190305`,
`20261006190100`, its `reader_tables_rls.sql`, and its AGENTS.md § Data Model Notes. Public
references, not re-read for this page:
https://www.postgresql.org/docs/current/functions-datetime.html (`clock_timestamp()`) and
https://www.postgresql.org/docs/current/ddl-constraints.html (foreign keys on a column
pair).
