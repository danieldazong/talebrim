Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D08 — Database: comments, and account deletion for every new table

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md`, `docs/MICRO-DRAMA-DESIGN.md`, the dashboard's
> `supabase/functions/delete-account/index.ts` and both repositories as they stood that
> day.
> **Reviewed 2026-12-02**, after D06's build and D07's review, against both repositories
> (`micro-drama`, `dev`), the live database, D03 to D06 as built, D07's page, the pages
> that read this one (D13 to D15, D19, D23, D31, D34), both stores' rules on user-generated
> content, and AGENTS.md ("Review prompt D08 against the code and AGENTS.md, and revise
> it.").
> Checked then: none of this page's objects exists; `reader_config()` returns `jsonb`;
> `episodes_catalog` ends at `like_count`, its tenth column, with both options set; the
> deployed `delete-account` and its shared module are the repository's files, and its seven
> secrets exist; the Clerk id columns of every table are those of step 11. Probes, rolled
> back: `cursor` works as an output column; step 3's check refuses a null and an empty
> word; a word bounded by `\m` and `\M` misses one that ends in a symbol, and step 6's
> bounds find it; removing U+200D breaks an emoji. Findings that changed the page:
> - **Comments start off.** AGENTS.md (Owner reminders, 5), D14, D23 and D34 all expect it;
>   this page had them on, before any filter words or any moderation screen exist (step 3).
> - **A recount loses writes.** In Read Committed, a recount that waits for another
>   transaction's row still counts with its own earlier snapshot, so two comments posted at
>   once would count as one. Step 5 locks first and counts in a later statement, with a
>   lock that can't deadlock on a foreign key's own.
> - **A count trigger must never insert on a delete,** D04's lesson: it would fail the
>   delete of an episode (step 5).
> - **Five checks fail once `reader_config()` gains a key** (four in D03's script, one in
>   D05's), so "every existing script, unchanged" couldn't hold. Step 16 says what changes.
> - **Two answers could never be given.** A reported or blocked comment is gone from the
>   caller's list, so "a comment the caller can see" made `already_reported` and a repeated
>   block `unavailable`. One internal check now decides (step 7).
> - **"Never an id column" contradicted the feed's own `id`** and `block_id`: the rule is
>   never a viewer's id (step 15).
> - **Emoji survive.** Zero-width joiners hold many emoji together: they are removed for
>   the check, and kept in what is stored (step 6).
> - **Deletion takes both locks,** the money one and the comments one; a comment waiting
>   behind it then answers `name_needed` instead of writing a row for a deleted account.
> - **Every proof row now comes from a real function** (D05's and D06's), except the test
>   task itself (step 17).
> - Settled by § 12.6, § 10.7 and the README, so no longer calls: `name_needed`, the
>   `viewer_blocks` id, `admin_viewer_comments()`, `coin_pending_refunds`, and who checks
>   reports (the owner, every day). Settled by D05: its `admin_adjust_coins()` rows in
>   `activity_log` name the viewer by Clerk id (step 14). Smaller: the pair key on
>   `comments`; D14's likes, reason counts and decision dates in the admin functions; D05's
>   and D06's files as models; the record in "The micro-drama conversion".
> - **For D23's review:** its parser misses `name_needed` and
>   `comments_off` (its `unavailable` line, "Comments are off right now.", belongs to the
>   second). Google also asks for a way to report users, not only content: a report here
>   names a comment, and the queue leads to its author.
> - **The owner's calls, the same day,** are in: a removed or hidden comment can be restored
>   and a suspension lifted, by two functions of their own (step 8), so restoring one
>   comment never ends a suspension given for another; names can't pose as Talebrim or its
>   staff (step 6); and an author deletes only a visible comment, so a hidden or removed one
>   stays as evidence until the account goes (step 7). Architecture § 12.6, § 14.2 and § 17,
>   design § 10.15, D14 and D34 carry them too.
>
> Next: "Implement prompt D08."
>
> **Kind: new build work, in the database and one Edge Function.** The comments group
> (six tables, their functions, five `app_config` keys, `comment_count` in
> `episodes_catalog`), one deletion function, and `delete-account` extended and
> redeployed. No app code, no dashboard screen.
>
> **Why here.** It closes stage 1 (architecture § 17). Comments need D05's lock rule and
> `episodes_catalog` with D04's `like_count`. Account deletion can cover every viewer
> table only once all of them exist, and it must before any app prompt writes rows for a
> real account (D17 on): the stores want deletion to remove an account's data (design
> § 12.2, item 40).
>
> **Decided by the owner on 2026-12-02:**
> - **`comments_enabled` starts off.** The verify script and the proofs turn it on for
>   their run; D14's walkthrough and D23 turn it on to test; D34 turns it on for release.
> - **The word list ships empty.** Its words are the owner's and go in as data through
>   D14's editor, never in a migration in a public repository. The agent drafts a starter
>   list for D14 outside both repositories, and D34 doesn't turn comments on while the list
>   is empty.
> - **The moderation queue shows each author's Clerk id** (admins only), so a moderator
>   can open that viewer's other comments with `admin_viewer_comments()`; no viewer call
>   ever returns one.
> - **A decision can be undone,** by `admin_restore_comment()` and
>   `admin_lift_suspension()` (*proposed* names), each on its own.
> - **Names that pose as Talebrim or its staff are refused.**
> - **`delete-account` calls one new database function,** `delete_viewer_rows()`
>   (*proposed*): one transaction under the viewer's locks, instead of sixteen requests at
>   today's ~450 ms floor (§ 19.1), so no coin function or comment can run half-way
>   through it.
> - **Moderation decisions are logged without the author's id or the comment's text,**
>   so a deleted viewer leaves nothing here in the append-only `activity_log`. An author's
>   record is their removed comments, which they can't delete themselves; one limit stays: a
>   removed reply goes with its parent when the parent's author deletes it (§ 12.6).

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D07 is done and committed** (AGENTS.md, "D07 as built").
2. **The history matches the database:** `npx supabase migration list --linked`
   (dashboard, on `dev`) shows local and remote alike, D06's 36 migrations and D07's two.
   Every verify script passes live with its count: `reader_tables_rls` 47,
   `new_chapter_alerts_rls` 67, `audio_read_policy` 27, `entitlements_rls` 31,
   `locked_text_rls` 29, `books_published_at` 31, `drama_catalog_rls` 379,
   `drama_viewer_rows_rls` 240, `drama_coins` 339, `drama_playback_grants` 60,
   `drama_rewards` 385, and D07's with the count its entry records. Never run
   `verify/v2/`: it fails by design. A first `ECONNRESET` from the pooler is transient.
3. **The deployed `delete-account` is still the repository's file.** From an empty folder
   outside both repositories, with `--workdir` that folder (AGENTS.md § Standing lessons):
   `npx supabase functions download delete-account --use-api --project-ref
   fwjrdzzdtshbqrfkgivd`, then compare it and `_shared/entitlements.ts`. Its secrets exist,
   by name only (`npx supabase secrets list`): `CLERK_SECRET_KEY`, `CLERK_ISSUER`,
   `REVENUECAT_SECRET_KEY`, `REVENUECAT_PROJECT_ID`, `POSTHOG_PERSONAL_API_KEY`,
   `POSTHOG_HOST`, `POSTHOG_PROJECT_ID`.
4. **The dashboard is on `dev`** with nothing uncommitted but this work, and no other
   session is editing either tree.

If any is false, say which and stop.

## Owner tasks for this prompt

**Your yes** (step 16), once, after the rehearsal: to the push, to `delete-account`'s
redeploy, and to the proofs' throwaway viewers, test series and test task, with comments
switched on for those minutes and off again after them. The word list is D14's (Owner
reminders, 5) and blocks nothing here.

## Part A — comments

1. **Re-audit against D03 to D07 as built** (AGENTS.md, Decisions — 2026-12-02), and
   confirm before any SQL:
   - `app_config`'s columns and policies, and `reader_config()`'s body;
   - `episodes_catalog`'s live definition (`select
     pg_get_viewdef('public.episodes_catalog', true)`), options, comment and grants;
   - **access to an episode** is the internal `episode_watch_state(p_episode_id,
     p_user_id)`, which answers for a guest when the id is null. `can_watch_episode()` is
     granted to `authenticated` only, and gives the same answer;
   - the viewer's lock, `pg_advisory_xact_lock(hashtextextended('viewer:' || <Clerk id>,
     0))`; the answer key `status`; `unavailable`, or no rows, without a caller; and the
     admin functions' refusal (42501 unless `public.is_admin()`);
   - `activity_log`'s columns: `actor_id`, `message`, and D03's `series_id` and
     `episode_id`.

   Where the code and this page differ on a name, the code wins; report it.
2. **One migration file,** `<timestamp>_drama_comments.sql` (*proposed*), from `npx supabase
   migration new`, in the house style of D05's and D06's files: a header on what it adds
   and alters, `select set_config('lock_timeout', '5s', true);` first, functions `security
   definer` with `set search_path = ''` and schema-qualified names, `language sql` where a
   function returns rows, the caller always `auth.jwt() ->> 'sub'`, a comment on every
   object, and a teardown block. Part B's function goes in the same file.
3. **`app_config` gains** (§ 12.6): `comments_enabled boolean not null default false` (the
   call); `comment_auto_hide_reports int not null default 3`; `comment_limit_per_minute int
   not null default 5` and `comment_limit_per_day int not null default 60` (*proposed*
   names: § 12.6 gives the numbers); `comment_blocked_words text[] not null default '{}'`
   (*proposed* name). The three numbers are above 0; the list holds no null and no empty
   entry (`array_position(comment_blocked_words, null) is null and '' <> all
   (comment_blocked_words)`). Admins change them under `app_config`'s policies (D14 draws
   the screen). **`reader_config()` gains `comments_enabled`** (§ 9.8), so the app can hide
   the Comments control (design § 10.15), and never returns the words or the limits:
   `create or replace` with D03's body, the same `jsonb` signature, its comment and grants
   restated. Nothing is dropped, and the type stays `Json`.
4. **The six tables,** with § 12.6's columns and keys, plus:
   - `episode_comment_counts` first, then `comments`: the order of D04's count table and
     likes. `visible_count int not null default 0`, at least 0;
   - `comments`: `id` defaults to `gen_random_uuid()`; the pair key `(episode_id,
     series_id)` → `episodes (id, series_id)`, cascading on delete and update (the house
     rule since D04), beside § 12.6's `series_id` key; `status` defaults to `visible`; the
     three counts not null, default 0, at least 0; `created_at` defaults to
     `clock_timestamp()`, as D05's ledger, so rows of one transaction keep their order;
   - `comments`' indexes, those behind a cursor ending with `id` so it never skips or
     repeats a tie: `(episode_id, created_at desc, id desc)` and `(episode_id, like_count
     desc, created_at desc, id desc)`, both for visible top-level comments; `(parent_id,
     created_at, id)`; `(user_id, created_at desc, id desc)` (the limits, the repeats, the
     admin's list); `(episode_id, series_id)`; `(series_id)`;
   - `comment_likes`: an index on `comment_id`. `comment_reports`: one on `reporter_id`
     (its unique key already leads with `comment_id`); `reason` and `status` checked
     against § 12.6's words;
   - `viewer_blocks`: `id` defaults to `gen_random_uuid()` and is the primary key; an index
     on `blocked_id`; `blocker_id <> blocked_id`;
   - `commenters`: `display_name` not null, 2 to 24 characters; `set_updated_at()`;
   - every Clerk id column checked (`^user_[A-Za-z0-9]+$`);
   - all six: RLS on with no policy, `revoke all … from anon, authenticated` (§ 12.6:
     they hold no rights); `service_role` keeps its rights. Supabase's advisor notes "RLS
     enabled, no policy": expected.
5. **Counts are kept by triggers, never by a function,** so cascades, moderation and
   deletions can't make them drift. Row-level `after` triggers that recount, never add:
   - on `comments`, after insert, delete or `update of status`: the parent's
     `reply_count` (its `visible` replies), then the episode's `visible_count` (its
     `visible` comments whose parent is empty or `visible`: a reply nobody can reach
     doesn't count);
   - on `comment_likes` and `comment_reports`, after insert or delete: the comment's
     `like_count`, or its `report_count` (all its reports).

   Four rules:
   - **lock, then count in a later statement.** The row that holds the count is locked
     first (`perform 1 … for no key update`), and the count is read by the next statement,
     whose snapshot sees what the lock waited for. One statement that does both loses a
     concurrent write (PostgreSQL, Read Committed, "an inconsistent snapshot");
   - **`for no key update`, never `for update`,** here and in every function below: a like,
     a report or a reply holds its foreign key's `key share` on that row already, which
     `for update` waits for, so two at once would deadlock;
   - **always a comment before its episode's count row,** so two calls can't wait for each
     other;
   - **only an insert may make the count row** (`on conflict do nothing`, then the lock). A
     delete or a status change only updates it, so deleting an episode or a series never
     brings back a count row whose episode is going (D04).

   `update of status` keeps the triggers' own count updates from firing them again.
   Trigger functions are executable by nobody. Nothing writes `episodes`: a comment
   never looks like a catalogue change (§ 12.6).
6. **The filter:** one internal check (*proposed* `comment_text_refused()`), executable
   by nobody, for `post_comment()` and `set_display_name()`:
   - **what is stored:** the ends trimmed, and U+200B, U+2060 and U+FEFF removed. A name
     also loses U+200C and U+200D; a comment keeps them, because they hold emoji and some
     scripts together. **What is checked:** the same text without any of the five, its
     runs of spaces as one. A text with nothing left is refused, and so is a body above
     500 characters;
   - a word or phrase from `comment_blocked_words`, case-insensitive, as a whole word:
     each entry escaped first, so the list can never inject a pattern, and bounded by the
     text's ends or a character that isn't a letter or digit (`(^|[^[:alnum:]])` …
     `([^[:alnum:]]|$)`), never `\m` and `\M`. A blank entry is skipped;
   - a link: `http://`, `https://`, `www.`, or a dotted name ending in a common
     top-level domain. The builder records the starting list, and leaves out the domains
     that are English words (`no`, `so`, `it`, `me`, `in`, `is`, `to`): "wait.no" is a
     missing space. In a name, also `@`;
   - names only (the owner's call): `talebrim` anywhere, once lower-cased with everything
     but letters and digits removed, so spaces and dots don't hide it; or one of `admin`,
     `moderator`, `official`, `staff` and `support` as a whole word, bounded as above. A
     comment may use them all;
   - comments only: a repeat of one of the caller's comments in the last hour
     (*proposed* window), compared lower-case, as checked.
7. **The viewer functions** (§ 12.6) answer data (`{"status": …}`), except the three
   lists, which return rows; a call that can't be valid (an unknown sort or reason, a
   malformed cursor) raises 22023. Without a caller: `unavailable`, or no rows, except the
   two lists a guest reads.

   **One internal check decides which comment a call may act on** (*proposed*
   `comment_open_to(p_comment_id, p_user_id)`, executable by nobody): the comment is
   `visible`, so is its parent if it is a reply, and `episode_watch_state()` says `free`,
   `unlocked` or `member`. It leaves the caller's own reports and blocks out, so a repeat
   can still answer; the lists apply those themselves.

   | Function | Rule | Answers |
   | --- | --- | --- |
   | `comments_feed(p_episode_id, p_sort, p_cursor, p_limit)` | Switch on; the episode open to the caller; visible top-level comments, minus authors the caller blocked and comments the caller reported; `top` (likes, then newest) or `newest`; 20 by default, 1 to 50; `p_cursor` is the last row's `cursor` | Rows: `id`, `display_name`, `initials`, `body`, `like_count`, `reply_count`, `created_at`, `liked_by_me`, `is_mine`, `cursor`; none when a rule fails |
   | `comment_replies(p_comment_id, p_cursor, p_limit)` | The same rules, for the visible replies of a top-level comment that itself passes them, oldest first | The same rows |
   | `post_comment(p_episode_id, p_parent_id, p_body)` | In order: the switch; access; the parent (a visible top-level comment of that episode, or none); **the caller's comment lock** (`pg_advisory_xact_lock(hashtextextended('commenter:' \|\| <Clerk id>, 0))`, *proposed* key: a comment never waits on a coin), then, read under it, a suspension, a name, the limits, the filter. Copies `series_id` | `posted` (with `comment`, the feed's row), `filtered`, `rate_limited` (with `retry_after`, whole seconds, rounded up), `suspended` (with `suspended_until`), `locked`, `unavailable`, `name_needed`, `comments_off` |
   | `set_comment_like(p_comment_id, p_on)` | `comment_open_to()`; a repeat changes nothing | `ok` (with `liked`, `like_count`), `unavailable`, `comments_off` |
   | `delete_comment(p_comment_id)` | The caller's own, while its status is `visible`; its replies go too, whatever theirs (§ 12.6) | `deleted`, `unavailable` |
   | `report_comment(p_comment_id, p_reason)` | `comment_open_to()`, someone else's; one report each; the comment's row locked first, and hidden when its open reports reach `comment_auto_hide_reports` | `reported`, `already_reported`, `unavailable`, `comments_off` |
   | `block_viewer(p_comment_id)` | `comment_open_to()`; the comment's author, never the caller; a repeat answers the same `block_id` | `blocked` (with `block_id`), `unavailable`, `comments_off` |
   | `unblock_viewer(p_block_id)` | The caller's own block | `unblocked`, `unavailable` |
   | `blocked_viewers()` | The caller's blocks, newest first | Rows: `block_id`, `display_name`, `initials`, `created_at` |
   | `set_display_name(p_name)` | 2 to 24 characters as stored, through the filter (no repeat rule); creates the `commenters` row, and never touches `suspended_until` | `saved` (with `display_name`, `initials`), `filtered`, `unavailable` |
   | `commenter_status()` | The caller's own row | `ok` with `display_name` (null before one is set), `initials`, `suspended_until`; `unavailable` |

   § 12.6 gives the function names and `post_comment()`'s eight answers; every other word,
   key and column, the sorts' spelling, the page sizes and the replies' order are
   *proposed*. Also:
   - the limits count the caller's stored comments of the last minute and the last 24
     hours; a refused one is never stored, so it doesn't count;
   - `initials` are the first letters of the name's first two words, upper-case;
   - with the switch off, the lists return nothing and the functions that act on a
     comment answer `comments_off`, while `delete_comment()`, `unblock_viewer()`,
     `blocked_viewers()`, `set_display_name()` and `commenter_status()` keep working
     (Profile's rows, design § 10.12);
   - a hidden or removed comment reaches nobody, its author included (§ 12.6);
   - `reply_count` and `visible_count` are everyone's numbers, so a viewer who blocked
     someone may see one more than the list shows; and in `top`, a comment whose likes
     change between pages can come twice, so D23 drops repeats by `id`.
8. **The admin functions** (§ 12.6), for callers `public.is_admin()` accepts; anyone
   else gets 42501. Names, columns, page sizes and words are *proposed* where § 12.6 gives
   none:
   - `admin_moderation_queue(p_status)`, one row per comment, with `comment_id`, `body`,
     `status`, `created_at`, `episode_id`, `episode_number`, `series_id`, `series_title`,
     `reports` (how many viewers' open reports), `reasons` (a JSON object of counts),
     `report_id` and `reported_at` (the oldest open report), `decided_at`, `author_name`,
     `author_id` and `suspended_until`. `open`: comments with open reports, the oldest
     report first. `hidden` and `removed`: that status, newest `decided_at` first, at most
     200 (§ 14.2's second list). `decided_at` is the last `handled_at` of a removed
     comment, and the newest report's time for a hidden one. Anything else is 22023. It
     reads the base tables, so a series taken down still shows its reports.
   - `admin_viewer_comments(p_user_id, p_cursor, p_limit)` (§ 14.2's search): one viewer's
     comments, newest first, in every status: `comment_id`, `body`, `status`, `created_at`,
     `episode_id`, `episode_number`, `series_id`, `series_title`, `like_count`,
     `report_count`, `display_name`, `suspended_until`, `cursor`; 20 by default, 1 to 50;
     an id that isn't a Clerk user id raises 22023.
   - `admin_resolve_report(p_report_id, p_action, p_suspend_days)`: the comment's row
     locked first, then `keep` makes it visible and its open reports `kept`; `remove` sets
     the comment and its open reports `removed`; `remove_and_suspend` also moves the
     author's `suspended_until` to `now()` plus `p_suspend_days` (1 to 365, else 22023),
     never earlier than it was; the other two ignore `p_suspend_days`. Every open report
     of the comment is settled together, with `handled_by` and `handled_at`. It answers
     `resolved`; a settled report `already_resolved`; a missing one `unavailable`. One
     `activity_log` row: the admin as `actor_id`, `series_id` and `episode_id` set, and a
     message naming the decision, the series and the episode number (*proposed* copy).
   - `admin_restore_comment(p_comment_id)` (*proposed*): the comment's row locked first,
     then a `hidden` or `removed` comment becomes `visible`, and any open report on it
     `kept`, with `handled_by` and `handled_at`. Settled reports keep their record, and the
     author's suspension doesn't change. It names a comment, not a report, so it also
     reaches a hidden comment whose reporters have all deleted their accounts. Answers
     `restored`, `already_visible`, `unavailable`.
   - `admin_lift_suspension(p_user_id)` (*proposed*): empties the viewer's
     `suspended_until` if it is still ahead, and touches no comment. Answers `lifted` or
     `not_suspended`; an id that isn't a Clerk user id raises 22023.
   - Each restore and each lift writes one `activity_log` row too, as above: the first with
     `series_id` and `episode_id`, the second with neither, and no viewer's id in either.
   - A kept or restored comment needs `comment_auto_hide_reports` new open reports to hide
     again.
9. **Grants:** `comments_feed()` and `comment_replies()` to `anon` and `authenticated`;
   the other functions of steps 7 and 8 to `authenticated`; Part B's function to
   `service_role` only; the two internal checks and the trigger functions to nobody. Revoke
   from `public`, `anon` and `authenticated` by name first (the project's default
   privileges grant by name).
10. **`comment_count` in `episodes_catalog`** (§ 9.7): the live definition with
    `coalesce(<counts>.visible_count, 0) as comment_count` appended through a left join on
    `episode_comment_counts`, the eleventh column, and nothing else changed. `create or
    replace view` can only append and resets what it leaves out, so restate both options
    (`security_invoker = off`, `security_barrier = on`), the grants (`select` for `anon`
    and `authenticated` only) and the comment, still naming `like_count` (D04's script
    reads it). The precedent is D04's `20261202092047`.

## Part B — account deletion

11. **List the viewer tables from the live schema** (`information_schema.columns`:
    `user_id`, `reporter_id`, `blocker_id`, `blocked_id`), against § 10.7's sixteen:
    `watch_progress`, `follows`, `episode_likes`, `viewer_profiles`; `comments`,
    `comment_likes`, `comment_reports`, `commenters`, `viewer_blocks` (both directions);
    `episode_unlocks`; `coin_accounts`, `coin_lots`, `coin_transactions`,
    `coin_pending_refunds`; `daily_checkins`, `task_claims`. Any other: stop and report.
    Not here: `push_tokens`, `push_tickets`, `reading_positions`, `library_items`,
    `unlocks` and `entitlements` (today's code deletes them); `series_stats`, the alert
    job's tables and the two count tables, which hold no viewer's id; and
    `activity_log.actor_id`, `video_assets.created_by` and `comment_reports.handled_by`,
    which hold an admin's.
12. **`delete_viewer_rows(p_user_id text)`** (*proposed*), returning `jsonb`. It refuses
    an id that isn't a Clerk user id (22023); takes the viewer's lock, then the comment
    lock of step 7; deletes; and answers one count per table, the key the table's name.
    The order: `comment_likes`, `comment_reports`, `viewer_blocks`, `comments`,
    `commenters`; `episode_likes`, `follows`, `watch_progress`, `viewer_profiles`;
    `episode_unlocks`; `coin_transactions`, `coin_lots`, then `coin_accounts` (whose
    delete cascades to both, which would leave them uncounted), `coin_pending_refunds`;
    `daily_checkins`, `task_claims`. The viewer's comments take the replies under them and
    the likes and reports on them (§ 10.7). A second call answers zeros. It runs under the
    API's 8-second statement limit: in the rehearsal, time it for a viewer with 300
    comments under one episode, and report the time.
13. **`supabase/functions/delete-account/index.ts`:** after `deleteRows()` and before
    RevenueCat, one `db.rpc("delete_viewer_rows", { p_user_id: userId })`. A failure
    answers 500 `rows_failed`, as a row failure does today, and leaves the RevenueCat
    customer, the PostHog person and the Clerk user for a retry. Its counts join the
    answer, one key per table, and the header comment lists the new tables (its "Those six
    tables hold everything keyed to a reader" is no longer true). The auth, CORS, the six
    existing tables and the RevenueCat, PostHog and Clerk steps don't change; the app reads
    only the status (`src/hooks/use-delete-account.ts`), so it keeps working. `npx deno
    check` passes, as D07's does.
14. **What a deletion leaves,** for D15's page: `activity_log` is append-only, so rows the
    admin functions wrote stay. This page writes no viewer id there. D05's
    `admin_adjust_coins()` does: a coin adjustment names the viewer by Clerk id, with the
    admin's reason ("D05 as built"; D15's step 9 already says so). Also: deleting an
    account deletes other viewers' replies under its comments (§ 10.7).

## Part C — prove it

15. **`supabase/verify/drama_comments.sql`** (new; the name is *proposed*: § 12.6 asks
    for a script and § 9.13 names none), in D06's script's style: one subtransaction that
    raises on purpose at the end, results in a temp table, callers impersonated: a guest,
    viewers, a subscriber S (an `entitlements` row as `has_active_plan()` reads it), an
    admin, `service_role` and the owner; fake ids `user_rlstestComments<letter>`. **It holds
    with real rows present:** it counts only its own ids. **An advisory lock lasts the whole
    run,** so each lock check uses a viewer whose keys no earlier call took. It seeds its
    own series as the owner (free, locked, scheduled and not-ready episodes; a draft
    series' episode), and sets `app_config` for the run: comments on, 3 reports, 5 a
    minute, 60 a day, and `comment_blocked_words` to neutral tokens such as
    `rlsblockedword`, a two-word phrase and one ending in a symbol, so no real word enters
    the public repository. Days and minutes pass by moving `created_at` back. It proves:
    - **tables:** no read or write, `truncate` included, for the guest, the viewers or
      the admin (42501); the constraints, and the two keys' cascades;
    - **reading:** the guest reads the free episode's comments, not the locked one's; A
      reads those only after an unlock (seeded as the server would), S as a member;
      scheduled, not-ready and draft episodes, and the switch off, give nothing; replies
      are one level deep; both sorts' pages meet with no row missed or repeated across
      equal like counts and times;
    - **never a viewer's id:** no viewer function's answer, for any caller, has a column
      or key named for one (`user_id`, `author_id`, `reporter_id`, `blocker_id`,
      `blocked_id`), or a value equal to a seeded Clerk id. `id` and `block_id` are rows';
    - **posting:** each answer of step 7; `filtered` for each token, in capitals, split by
      a zero-width character, a link, an empty and a 501-character body, and a repeat;
      "wait.no" and a joined emoji accepted, the emoji stored whole; `rate_limited` at the
      sixth comment in a minute and the sixty-first in a day, with its `retry_after`; the
      guest refused (42501); the comment lock taken, and not the money one; an author
      deletes a visible comment, and is answered `unavailable` for a hidden or removed one;
    - **likes, reports, blocks:** `like_count` and `liked_by_me` follow; a report hides
      the comment from its reporter only, until the third viewer's hides it from all,
      its author and S included; a repeat is `already_reported`, and none is taken on
      one's own comment; once B blocks A, A's comments and replies never reach B on any
      episode, while A still sees B's; a repeat gives the same `block_id`;
      `blocked_viewers()` names A; unblocking restores, and only one's own;
    - **moderation:** the five admin functions refuse A, the guest, and a token with a
      top-level `role` but no `metadata.role` (42501; rule 4's trap); the queue's order,
      reasons, counts and dates; step 8's three decisions, a suspended author answered
      `suspended`, an earlier end never shortening a suspension, a kept comment hidden
      again by three new reports; a removed comment and a hidden one restored, the second
      also with no report left, the counts following and the author still suspended; a
      suspension lifted, its author posting again and no comment changed; one
      `activity_log` row per decision, restore and lift, with neither a viewer's id nor the
      text; `admin_viewer_comments()` gives one viewer's comments,
      hidden and removed ones included, and no one else's;
    - **names:** 2 to 24 characters; a token, a link, `@`, a name of zero-width
      characters, "Talebrim Support", "T.a.l e b r i m" and "Official" refused, "Officially
      Ada" accepted, and a comment naming Talebrim posted; a new name never lifts a
      suspension;
    - **counts:** `visible_count`, `comment_count`, `reply_count`, `like_count` and
      `report_count` follow a post, a reply, a hide, a keep, a remove and a delete that
      takes replies; a hidden parent's replies stop counting; nothing goes below 0;
      **deleting an episode and a series with comments still works**; the trigger functions
      lock with `for no key update` (`pg_proc.prosrc`);
    - **the view and `reader_config()`:** `comment_count` the eleventh column, the ten
      before it unchanged, step 10's options and grants, the rows equal to the live rule
      computed from the base tables; `reader_config()`'s five keys exactly;
    - **`delete_viewer_rows()`:** a viewer X with a row in every table of step 11 has
      none left, blocks both ways included; Y's reply, like and report on X's comment
      gone, by design; Y's own comment kept, its counts down; `episode_like_counts` down
      by one; both locks taken; a second call answers zeros; a malformed id raises 22023;
      the guest, A and the admin are refused (42501). **The tables it names are exactly the
      live schema's** (step 11's query), so a later viewer table left out of it fails this
      script;
    - **functions:** all `security definer` with an empty `search_path`, `EXECUTE`
      exactly as step 9, none for `PUBLIC`.
16. **Rehearse, break, push.** First change the two scripts that pin `reader_config()`,
    and nothing else in them: `drama_catalog_rls.sql`'s remembered object gains
    `comments_enabled` and its two key lists read five keys (it keeps 379 checks);
    `drama_coins.sql`'s "keeps D03's four keys" becomes D03's four and `comments_enabled`
    (it keeps 339). Then rehearse as D05 to D07 did, once per script, since the CLI prints
    only the last result set: `begin;`, the migration, one script, `rollback;`, with `npx
    supabase db query --linked -f <file>` (in Git Bash, `cygpath -m` paths). Every check
    passes, every existing script passes over it, and nothing stays. Then broken copies,
    each of which must fail the script: a hidden comment still in the feed; a blocked
    author's reply shown; a post under a locked episode; a suspended author posting; the
    guest posting; a user id in a feed row; a joiner stripped from a stored emoji; a count
    not following a removal; a count trigger that inserts on a delete; a count locked with
    `for update`; a restore that ends a suspension; an author deleting a removed comment; a
    name posing as Talebrim accepted; `admin_viewer_comments()` open to a viewer; `delete_viewer_rows()`
    skipping a table; the view losing an option. Show the owner, and with their one yes, in
    this order: `npx supabase db push --dry-run`, then `npx supabase db push --yes`; `npx
    supabase functions deploy delete-account --no-verify-jwt --use-api --project-ref
    fwjrdzzdtshbqrfkgivd` (it calls the function the push made); the verify script live. If
    the push stops part-way, stop: an applied file is history, so fix forward.
17. **HTTP proofs,** from a scratch script as D06's (the `.env` read in-process, nothing
    printed), with two throwaway viewers made through Clerk's Backend API
    (`talebrim.d08.t1+clerk_test@example.com` and `…t2…`; check first that the instance is
    the development one), freshly minted tokens checked locally, and a test series the proof
    makes with the secret key. `comments_enabled` is set on with the secret key for the run
    and put back to what it was in a `finally`; no app reads it yet.
    - **comments over PostgREST:** the publishable key reads a free episode's comments
      and is refused posting; T1 posts, likes, reports and blocks; a link is `filtered`,
      T1's sixth in a minute `rate_limited`, both as data; `comment_count` follows over
      HTTP. **At once,** in a fresh minute: T1 and T2 post at the same moment, four times,
      and both like one comment together: no error, and `comment_count` and `like_count`
      equal the rows. Record the times of `comments_feed()` and `post_comment()` against
      § 5.3 (600 and 800 ms), as information at today's compute.
    - **deletion,** as the 2026-10-01 and 2026-10-02 proofs did: T1 gets a row in every
      table of step 11 through the real calls: PostgREST (progress, a follow, an episode
      like, a profile), the comment functions, `claim_daily_reward()` (account, lot,
      transaction, check-in), `claim_wait_unlock()` or a coin unlock, `claim_task()` on a
      test task the proof adds, and `refund_coin_purchase()` with the secret key and a
      transaction that doesn't exist (`pending`). T2 replies under T1's comment, likes and
      reports it, and blocks T1. Fingerprint everyone else's rows per table (count and md5
      of keys) and the counts. `delete-account` with T1's token answers 200 with a count
      per table, `revenuecat_customer` `already_gone`, `posthog_person` and `clerk_user`
      `deleted`. After: nothing of T1 anywhere; T2's rows that involved T1 gone, by
      design, the rest kept; everyone else unchanged; Clerk answers 404 for T1. Then T2 the
      same way, then the test task, and the test series with its `video_assets`. Check that
      nothing remains and that `comments_enabled` is off.
    - **unchanged:** no token or a garbage one, 401; `GET`, 405; `OPTIONS`, 200.
18. **Types, gates, every script.** Before the push, run both type generators into the
    scratchpad and diff each against its committed `src/types/database.ts` (the baseline).
    After it, regenerate both: additions only (§ 9.14). `npx deno check`; the dashboard's
    `npm run typecheck`, `npm run lint` (0 errors, its 4 known warnings) and
    `npm run build`; the app's `typecheck`, `lint` and `test` (648 tests in 40 suites).
    Then every verify script live, with its count: this one and STOP item 2's.

## Record it

- **The app's AGENTS.md:** a Decisions entry, "D08 as built": the objects and answer
  words, the proposed names and what the review settled, the filter's domain list, which
  generated columns are nullable though typed non-null (for D14 and D23), the checks and
  their counts, the broken copies, the HTTP proofs and the timings. Add one standing rule
  to § Data: every later table that holds a viewer's id joins `delete_viewer_rows()` in the
  migration that creates it. The Edge Functions table's `delete-account` row stands.
- **The dashboard's AGENTS.md:** a bullet in "The micro-drama conversion", as D04's to
  D07's (the tables, who writes each, the functions, the settings, the verify command), and
  Data Model Notes' "Readers delete their own accounts" updated with the new step, tables
  and deploy.
- **The report** gives D15 what a deletion removes and keeps (step 14), and ends with
  § Owner reminders' open items, one line each. Commit only if the owner asks, with
  Conventional Commits subjects (the owner's standing request, 2026-12-02).

Do not:
- let a viewer function return a Clerk id, an email or a column named for a viewer's id:
  only the admin functions show the author's.
- grant `anon` or `authenticated` any right on the six tables.
- store, log or report a refused comment or name.
- put a real word of the list in a migration, a verify script, a log or the report.
- keep a count inside a function, write to `episodes` for one, or leave comments switched
  on after the proofs.
- change `delete-account`'s auth, CORS or existing tables, or its RevenueCat, PostHog
  and Clerk steps.
- delete or change `activity_log` rows, or touch a legacy object.
- change D03's to D07's objects beyond `app_config`'s new columns, `reader_config()`,
  `episodes_catalog`'s new column and step 16's two scripts.
- expose the word list or the limits through `reader_config()`.
- build the comments sheet (D23), the moderation screen (D14), the deletion
  confirmation (D25) or the public pages (D15).
- print a key or a token, or use a real person's email address for a test viewer.

Sources: architecture § 3.2, § 4.11, § 5.3, § 8.6, § 9.3, § 9.4, § 9.7, § 9.8, § 9.10,
§ 9.13, § 9.14, § 10.7, § 12.2, § 12.6, § 14.2, § 14.6, § 17, § 19.1, § 19.5, § 20; design
§ 10.12, § 10.15, § 11.3, § 12.2 (items 27 and 40); the README ("The owner's decisions":
comments); AGENTS.md (Owner reminders, 5; the guest rule; Edge Functions; Standing lessons;
Decisions — 2026-12-02, "D03 as built" to "D06 as built") and what D13, D14, D15, D19, D23,
D31 and D34 expect of this page; the dashboard's
`supabase/functions/delete-account/index.ts` and `supabase/config.toml`, its migrations
`20260916000001` and `20260916000003` (`activity_log`, `is_admin()`), `20261202080331`,
`20261202080338`, `20261202092047`, `20261202120324`, `20261202120332` and
`20261202155214`, and its verify scripts; its AGENTS.md, "The micro-drama conversion" and
Data Model Notes ("Readers delete their own accounts through delete-account"); the app's
`src/hooks/use-delete-account.ts`; `docs/AGENTS-READER-V1.md`, Decisions — 2026-10-01 ("M11
as built") and 2026-10-02 ("Subscriber access on the server as built"); the live database
as read on 2026-12-02. Public pages read on 2026-12-02: Apple's App Review Guidelines 1.2
and 5.1.1(v), https://developer.apple.com/app-store/review/guidelines/ ; Google Play's User
Generated Content policy,
https://support.google.com/googleplay/android-developer/answer/9876937 ; PostgreSQL 17's
Transaction Isolation, https://www.postgresql.org/docs/17/transaction-iso.html , and
Explicit Locking, https://www.postgresql.org/docs/17/explicit-locking.html . Not re-read:
CREATE VIEW, https://www.postgresql.org/docs/current/sql-createview.html , CREATE TRIGGER,
https://www.postgresql.org/docs/current/sql-createtrigger.html , and Clerk's Backend API,
https://clerk.com/docs/reference/backend-api .
