Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D04 — Database: viewer rows and likes

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 1.3, § 4.9, § 4.10, § 5.3, § 8.4–§ 8.7, § 9.3,
> § 9.7–§ 9.10, § 9.13, § 9.14, § 12.2, § 12.7, § 17 stage 1), design § 10.2 and § 10.11,
> the dashboard's reader-table migrations and verify scripts, and the code on the `ios`
> branch that day.
> **Reviewed 2026-12-02**, after D03, against both repositories, the live database, D03
> as built and AGENTS.md ("Review prompt D04 against the code and AGENTS.md, and revise
> it."). Checked then: none of this page's objects exists (no `watch_progress`, `follows`,
> `viewer_profiles`, `episode_likes` or `episode_like_counts`, none of its four
> functions); the history is 30 migrations, local and remote, the last `20261202080350`;
> `episodes_id_series_id_key` is `UNIQUE (id, series_id)`; `episodes_catalog`'s live
> definition is `20261202080338`'s, nine columns; the seven verify scripts pass live with
> their counts; both type generators match the committed files exactly, so the committed
> files are the baseline; and appending `like_count` with `create or replace view` works
> while `series_catalog` depends on the view, and keeps its grants and comment (tried in
> a transaction that rolled back). Four findings changed the page: D07 counts "started an
> episode" by `watch_progress.created_at`, which the phone could write, so the progress
> clock now pins it (step 4); the merge's validation and duplicate rule are spelled out,
> so a negative position skips a row instead of failing the call (step 7); the verify
> script now proves the four writes the app will send (D19, D21, D22, D25); and
> `continue_watching()` without a caller returns no row. Next: "Implement prompt D04."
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
>   against D03's `episodes_id_series_id_key`, so Continue, a series' likes and D07's
>   statistics count only what is true. *(Flip: trust the app's copy, as § 9.3 allows.)*
> - **The progress clock is the server's `clock_timestamp()`** rather than the
>   transaction's `now()`, so rows written in one call get distinct times in the order
>   written, and a guest's merged history keeps its order. Still the server's clock (§ 8.7).
>   *(Flip: `set_updated_at()`'s `now()`, as today's `reading_positions`; merged rows
>   then share one time and their order is lost.)*
> - **The progress clock pins `created_at` too:** the first write's time, kept on every
>   update. D07 counts a viewer as having started an episode by it (`viewers_24h`, which
>   feeds "Rising"), and every number shown must be real. `follows` and `episode_likes`
>   keep a plain `default now()`: nothing public reads their times. *(Flip: pin theirs
>   too.)*
> - **`continue_watching()` returns every series the viewer watched, newest first,** with
>   the episode to resume, or none once they have caught up: Continue uses the rows with an
>   episode, My List's History all of them (D21 needs both). *(Flip: leave caught-up
>   series out, so History reads `watch_progress` itself.)*
> - **`merge_guest_progress()` skips** a malformed row or one whose episode no longer
>   exists, and refuses a call that isn't an array of at most 200 rows (§ 8.4's guest store
>   keeps 200). *(Flip: refuse the whole batch over one bad row.)*
> - **A like needs a live episode; a progress row or a follow doesn't** (§ 9.10 asks it of
>   likes only), so a late progress flush for an episode just taken down still lands. A
>   like can be taken back whether its episode is live or not. *(Flip: all three need a
>   live episode or a published series.)*
> - **A viewer keeps at most 50 tastes** (`taste_tag_ids`). *(Flip: no cap.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D03 is done:** committed and pushed (`59254c8` on the dashboard's `dev`, `8e081ec` on
   the app's `micro-drama`); `drama_catalog_rls.sql` passes live; `episodes_catalog` has
   exactly its nine columns; `episodes_id_series_id_key` exists.
2. **The history matches the database:** `npx supabase migration list --linked`
   (dashboard, on `dev`, nothing uncommitted but this work) shows local and remote alike,
   30 migrations, the last `20261202080350_drama_catalog_broadcast.sql`. The pooler
   sometimes refuses a first connection (`ECONNRESET`): run the call again before
   concluding anything.
3. **The seven verify scripts pass live** with their counts: `reader_tables_rls` 47,
   `new_chapter_alerts_rls` 67, `audio_read_policy` 27, `entitlements_rls` 31,
   `locked_text_rls` 29, `books_published_at` 31, `drama_catalog_rls` 379 (`npx supabase
   db query --linked -f supabase/verify/<name>.sql`; each row's `result` says `PASS` or
   `FAIL`). Never run `verify/v2/`: it fails by design.
4. **The owner says yes** before the push (step 11), after seeing the files and the
   rehearsal.

If any is false, say which and stop. **Owner tasks:** none beyond that yes.

## Part A — the migration (dashboard repository)

1. **Confirm D03 as built** (the code wins on a name; report any difference):
   `episodes_catalog`'s live definition (`select pg_get_viewdef('public.episodes_catalog'
   ::regclass, true)`; on 2026-12-02 exactly `20261202080338`'s) and its options; the
   unique pair `episodes_id_series_id_key`. Models: the reader tables (`20260923121634`,
   `…638`, `…642`), the progress clock (`20260924190305`), a view replaced with its options
   restated (`20261006190100`), and D03's four files (`20261202080331` to `…080350`).
2. **Two files,** with `npx supabase migration new`: `drama_viewer_rows` and
   `drama_episode_likes` (*proposed*), each starting with `select
   set_config('lock_timeout', '5s', true);`, in the house style (a header on what, why and
   "ADDITIVE", a comment on every object, a commented teardown).
3. **The tables** (§ 9.3, § 12.7), in `drama_viewer_rows` except the two like tables.
   Columns `not null` unless marked; `user_id text default (auth.jwt() ->> 'sub')`, the
   Clerk id (never a `uuid`, no viewers table); `created_at timestamptz default now()` (on
   `watch_progress` the clock sets it, step 4).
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
     (`watch_progress_set_clock`, *proposed*): `new.updated_at := clock_timestamp()`,
     overwriting whatever the client sent; and `new.created_at` is the server's too: the
     same time on insert, `old.created_at` on every update. An upsert that meets an
     existing row fires the insert trigger and then the update trigger, so its
     `created_at` stays the first write's;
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
   - Revoke `execute` on both trigger functions from `public`, `anon`, `authenticated`
     (the project's default privileges grant both roles `EXECUTE` by name).
5. **Access** (§ 9.10), the reader tables' pattern: RLS on, `revoke all ... from anon,
   authenticated`, then for `authenticated`:

   | Table | Grants | Policies |
   | --- | --- | --- |
   | `watch_progress`, `follows` | `select, insert, update, delete` | one per command, own rows |
   | `viewer_profiles` | `select, insert, update` | select, insert, update, own row |
   | `episode_likes` | `select, insert, delete` | select and delete own rows; insert own rows **and** `exists (select 1 from public.episodes_catalog ec where ec.id = episode_likes.episode_id)` (qualified: the view has a `series_id` too) |
   | `episode_like_counts` | `select` | select on `public.is_admin()`; viewers read counts only through `episodes_catalog` |

   "Own rows" is today's shape, `user_id = (select auth.jwt() ->> 'sub')`, in `using` and
   `with check`. No `is_admin()` branch on a viewer table (§ 9.10). Supabase's advisor
   flags these policies (`auth_rls_initplan`): a false positive (AGENTS.md's Standing
   lessons). `anon` holds nothing on any of the five; `service_role` keeps the default ALL.
6. **`episodes_catalog` gains `like_count`** (§ 12.7), in `drama_episode_likes`: `create
   or replace view public.episodes_catalog with (security_invoker = off, security_barrier
   = on)`, D03's definition as it is live with every column in its place, plus
   `coalesce(lc.like_count, 0) as like_count` last, from `left join
   public.episode_like_counts lc on lc.episode_id = e.id`. Restate both options (a `create
   or replace view` resets any it leaves out). It keeps the view's grants and comment
   (tried 2026-12-02, with `series_catalog` depending on it); restate the grants anyway
   (`revoke all ... from public, anon, authenticated`, then `select` to `anon,
   authenticated`) and rewrite the comment to name `like_count`. A like never touches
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
   - **Each element is read strictly:** an object whose `episode_id` is a uuid string,
     `position_seconds` a number of at least 0, `duration_seconds` null, absent or a
     number of at least 0, and `completed` a boolean. Anything else is malformed and
     skipped, never an error: a check constraint must not fail the whole call (a negative
     position is the case to prove). An episode that appears twice counts once, as its
     first (newest) element.
   - It inserts the kept rows in reverse order (oldest first), so the progress clock gives
     the newest the latest time. An element whose episode doesn't exist is skipped.
     `series_id` comes from the episode, never from the phone. `on conflict (user_id,
     episode_id) do nothing`: the server's own row wins (§ 4.10), counted as skipped.
   - It answers `{"inserted": n, "skipped": n}` (*proposed* keys), every element counted
     once. It compares no device time (§ 8.7).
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
     up. Newest `updated_at` first; `p_limit` clamped to 1–100 (D21 asks for 100). Without
     a caller (`service_role` holds `EXECUTE` by default) it returns no row.
9. **Rehearse.** Both files and Part B's script in one scratch file between `begin;` and
   `rollback;`, run with `npx supabase db query --linked -f <file>` (the CLI prints the
   last result set, so the report's `select` is the last statement before `rollback;`):
   every check passes and nothing stays (`to_regclass('public.watch_progress')` is null,
   `episodes_catalog` has nine columns again). Four broken copies must each fail the
   script: a like policy without the live check; a count trigger whose delete branch
   upserts (the episode delete then fails); `set_updated_at()` as the progress clock
   (merged rows tie); a clock that leaves `created_at` to the client.
10. **The legacy stays:** nothing here touches `reading_positions`, `library_items`,
    `unlocks` or their policies; `reader_tables_rls.sql` proves it.
11. **Push with the owner's yes:** `npx supabase db push`, then Part B live. If the push
    stops part-way, stop: an applied file is history, so fix forward in a new one.

## Part B — the verify script

`supabase/verify/drama_viewer_rows_rls.sql` (§ 9.13), in D03's house style
(`drama_catalog_rls.sql`: a jsonb list of checks built in sections, a substitution map,
rolled back by raising `P0001`, callers impersonated with `set local role` and
`request.jwt.claims`, its own rows seeded as the owner, `VF001` for a missing
precondition). Callers: the guest, viewers A and B, subscriber S (an active `ad_free`
`entitlements` row), an admin, `service_role`, the owner; fake ids `user_rlstestViewA`,
`…B`, `…S` (letters and digits, as `entitlements.user_id` requires). Seed: published
series P (episodes 1–3 live, 4 scheduled, 5 with a `processing` video), published series
Q (episodes 1–2 live), draft series D (one ready, past episode). D03's tables need every
series' `coins_per_episode` and `free_episode_count` written (no defaults), and each live
episode a `ready` `video_assets` row as its current video. The bullets below are grouped
by subject, not run order: run the checks that take something away (P1's video out of
ready, deleting P3 and Q) last, after every check that needs it. It proves:

- **Own rows only, for `watch_progress`, `follows` and `viewer_profiles`:** A inserts its
  own row without a `user_id`, then sees exactly it; can't insert as B (42501), update or
  delete B's (`rows=0`), or hand its row to B (42501); can't truncate (42501). B's row
  survives. S is a viewer like A. The guest is refused everything (42501). The admin
  reads no viewer's row. `service_role` reads them all. A can't delete its profile
  (42501); 51 taste ids are refused (23514).
- **The writes the app will send:** D21's progress upsert (`insert ... on conflict
  (user_id, episode_id) do update set position_seconds = excluded.position_seconds,
  duration_seconds = excluded.duration_seconds, completed = excluded.completed`) updates
  A's row in place; D22's follow sent again with `on conflict (user_id, series_id) do
  nothing` gives `rows=0`; D25's profile upsert (`on conflict (user_id) do update set
  taste_tag_ids = excluded.taste_tag_ids`) works twice.
- **The progress clock:** an insert carrying `updated_at` 2000-01-01, and an update
  setting it, both end with the server's time; two rows written in one statement get
  distinct times in the order written; a `created_at` carried on an insert, or set by an
  update or an upsert, never survives: it stays the first write's time.
- **Checks:** `position_seconds` −1 and `duration_seconds` −1 are refused (23514); a
  progress row or a like naming P's episode with Q's `series_id` is refused (23503).
- **Likes:** A likes P1 (`rows=1`); a second like of P1 is refused (23505), and D19's like
  (`on conflict (user_id, episode_id) do nothing`) gives `rows=0` and leaves the count
  alone; likes of P4 (scheduled), P5 (not ready) and D's episode are refused (42501), as is
  a like as B and any update. B likes P1: the count is 2. A takes its like back: 1. A
  can't delete B's (`rows=0`). The guest can't like (42501). With P1's video taken out of
  ready (as the owner), B can still take its like back (`rows=1`).
- **The count:** A reads no `episode_like_counts` row directly (`rows=0`); the guest gets
  42501; the admin reads it. `episodes_catalog.like_count` equals the count for every
  caller, and 0 for an episode with none. With the count set to 0 by the owner, a deleted
  like leaves 0. Deleting P3 (the owner) removes its progress, likes and count row with no
  error; deleting series Q does the same for its episodes.
- **The view:** `like_count` is the tenth column (by position: D08 appends after it), the
  nine before it unchanged in order; options `security_invoker=off`, `security_barrier=on`;
  `anon` and `authenticated` hold `SELECT` only; `PUBLIC` nothing.
- **`merge_guest_progress()`:** A holds P1 at 50 s. Merging, newest first, P2 at 20 s
  (carrying a `user_id` of B), P1 at 10 s, an unknown episode, and a row whose position is
  `"x"` answers `{"inserted": 1, "skipped": 3}`: P1 stays at 50 s; P2 is A's, with
  `series_id` P. B's rows are untouched. A row with a position of −1 is skipped, not an
  error; the same episode twice counts once, as its first element. A non-array and 201
  rows raise 22023; the guest and `service_role` (no caller) get 42501. Two rows merged in
  one call: the first in the array has the later `updated_at`.
- **`continue_watching()`:** the progress clock overwrites `updated_at` even for the
  owner, so the script orders rows by the order it writes them, never by setting times.
  With A's rows written (as the owner) Q2 completed (Q's last), then P2 at 30 s,
  unfinished: P resumes at episode 2, 30 s; Q comes back caught up (no episode, last
  episode 2); with P2 completed, P resumes at episode 3 at 0; with P3 completed, P comes
  back caught up although P4 (scheduled) and P5 (not ready) exist; a row on D's episode
  adds no D row; order is newest first; `p_limit` 1 gives one row. B sees none of A's;
  the guest gets 42501; `service_role` gets no row.
- **Functions:** `merge_guest_progress`, `continue_watching` and `count_episode_like` are
  security definer with an empty `search_path`, and `set_progress_clock` has an empty
  `search_path`; `authenticated` executes the first two, `anon` and `PUBLIC` nothing; no
  client role executes the two trigger functions.

Then re-run the seven scripts of the STOP list, unchanged (`drama_catalog_rls.sql` checks
`episodes_catalog`'s nine columns by position, so `like_count` doesn't break it).

## Part C — types and gates

12. **Types, with a baseline first.** Before the push, run both generators into the
    scratchpad (never over the repositories' files) and diff each against its committed
    `src/types/database.ts`: on 2026-12-02, after D03, both matched exactly. If the
    generator has drifted again, keep its output as the baseline and report the drift.
    After the push, regenerate into both repositories (dashboard: `npx supabase gen types
    typescript --linked`, redirected from Git Bash, since PowerShell's `Out-File` adds a
    byte-order mark; app: `npm run types:gen`). Against the baseline each diff removes
    nothing and adds only this group's objects: five tables with their relationships,
    `like_count` on `episodes_catalog`, and two functions (`merge_guest_progress`
    returning `Json`, `continue_watching` returning rows); trigger functions don't
    generate. Never hand-edit either file.
13. The dashboard's `typecheck`, `lint` (0 errors, its 4 known warnings) and `build`; the
    app's `typecheck`, `lint` and `test` (648 tests in 40 suites at D03).

## Part D — HTTP proofs

14. A scratch script in the scratchpad, as D03's: the dashboard's `.env` read in-process,
    no value printed; supabase-js from the dashboard's `node_modules`; two throwaway viewers
    A and B (`talebrim.drama.<n>+clerk_test@example.com`) made through Clerk's Backend API
    (`POST /v1/users`, then `POST /v1/sessions` and `POST /v1/sessions/{id}/tokens`, whose
    token lives 60 seconds, so mint one just before it is used). A test series made with the
    service key (two live episodes with ready video rows, one scheduled; `rlstest` in its
    slug):
    - **Progress:** A's insert carrying `updated_at` and `created_at` of 2000-01-01 comes
      back with the server's times; A's upsert through PostgREST (`on_conflict=user_id,
      episode_id` with `Prefer: resolution=merge-duplicates`, D21's write) moves
      `updated_at` and keeps `created_at`; B's read of A's row answers `[]`.
    - **Likes:** A likes episode 1 (201); the guest reads `like_count` 1 in
      `episodes_catalog`; B likes it: 2; A again: refused (23505 in the body), and with
      `Prefer: resolution=ignore-duplicates` (D19's write) accepted with nothing changed;
      A on the scheduled episode: refused (42501); A takes it back: 1; the guest's like:
      refused.
    - **My List and tastes:** A adds a follow, adds it again with ignore-duplicates, and
      removes it; upserts its profile twice.
    - **The two functions:** `rpc/merge_guest_progress` and `rpc/continue_watching`
      answer as Part B expects.
    - **Timing:** the median of 10 like inserts and 10 deletes from this PC, reported
      against § 5.3's 800 ms (a target for after the compute upgrade, § 19.1).
    - **Clean up** with the service key: the throwaways' rows in the four viewer tables
      (`delete-account` learns them only in D08), the test series (its episodes and counts
      go with it), its video rows and the Clerk users. Check nothing remains.

## Record it

A Decisions entry in the app's AGENTS.md, "D04 as built" (under a dated heading after the
last, or the last one if it is the same day): the files, the objects, each *proposed* name
as built, the script's check count, the type diffs against the baseline, the proofs and
the like timings, and anything that differs from this page; add the merge's row shape,
the progress clock's `created_at` rule (D07 reads it) and `continue_watching()`'s columns
(D21 reads them). A bullet in the dashboard AGENTS.md's "The micro-drama conversion": the
objects, who writes each, the verify command. Commit only if the owner asks. End the
report with § Owner reminders' open items, one line each.

Do not:
- let the app (or a policy) write `episode_like_counts`, or let the count trigger insert on
  a delete.
- give an admin a branch on a viewer table, or `anon` anything at all here.
- trust a `series_id`, a `user_id`, or a progress row's `updated_at` or `created_at` the
  phone sends.
- add `comment_count` (D08), extend `delete-account` (D08), or touch the reader tables.
- seed real rows, or leave a test row or throwaway behind.
- print a secret, write one to a file, or put a personal email address anywhere.
- push without the owner's yes, edit a migration once it is applied (fix forward),
  hand-edit a generated types file, or commit unasked.

Sources: architecture § 1.3, § 3.1, § 4.3, § 4.9, § 4.10, § 5.3, § 8.4–§ 8.7, § 9.3,
§ 9.7–§ 9.10, § 9.13, § 9.14, § 12.2, § 12.7, § 17 stage 1; design § 10.2, § 10.11; the
README's "Who builds what"; D03 and its record (AGENTS.md, Decisions — 2026-12-02, "D03 as
built"); the pages that read these objects: D06 (tasks), D07 (`viewers_24h` by
`created_at`), D19 (likes), D21 (the merge and Continue, its STOP list), D22 (follows),
D25 (tastes); the dashboard's migrations `20260923121634`, `20260923121638`,
`20260923121642`, `20260924190305`, `20261006190100` and `20261202080331` to `…080350`,
its `reader_tables_rls.sql` and `drama_catalog_rls.sql`, and its AGENTS.md § Data Model
Notes; the live database as read on 2026-12-02 (the unique pair, the view's definition,
the history, the generators' output, and the view replaced in a rolled-back
transaction). Public references, not re-read for this page:
https://www.postgresql.org/docs/current/functions-datetime.html (`clock_timestamp()`) and
https://www.postgresql.org/docs/current/ddl-constraints.html (foreign keys on a column
pair).
