Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D08 — Database: comments, and account deletion for every new table

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md`, `docs/MICRO-DRAMA-DESIGN.md`, the dashboard's
> `supabase/functions/delete-account/index.ts` and both repositories as they stood that
> day. Review it against the code and AGENTS.md before building ("Review prompt D08
> against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work, in the database and one Edge Function.** The comments group
> (six tables, their functions, four `app_config` keys, `comment_count` in
> `episodes_catalog`), one deletion function, and `delete-account` extended and
> redeployed. No app code, no dashboard screen.
>
> **Why here.** It closes stage 1 (architecture § 17). Comments need
> `can_watch_episode()` (D05) and `episodes_catalog` with D04's `like_count`. Account
> deletion can cover every viewer table only once all of them exist, and it must before
> any app prompt writes rows for a real account (D17 on): the stores want deletion to
> remove an account's data (design § 12.2, item 40).
>
> **The calls the owner may flip:**
> - **`comments_enabled` starts on,** so D23 builds against the real functions; D34
>   sets it for submission: off unless someone is named to check reports daily (§ 17,
>   stage 6; D01's question 11). *(Flip: off until D14's moderation screen exists.)*
> - **The word list ships empty.** Its words are the owner's to approve and go in as
>   data (D14's screen, or one update with the owner's yes), never in a migration in a
>   public repository. *(Flip: a starter list in the migration.)*
> - **A first comment needs a name:** `post_comment()` answers `name_needed`
>   (*proposed*), and D23 asks once, with the first name and last initial filled in
>   (design § 10.15). The server never invents one: it doesn't know the viewer's name.
>   *(Flip: a neutral name, such as "Viewer", until the viewer picks one.)*
> - **`viewer_blocks` gets an `id`** (*proposed* column), so `unblock_viewer(p_block_id)`
>   works without the app ever holding another viewer's Clerk id: § 12.6 names
>   `p_block_id` but gives the table no id. *(Flip: unblock through the comment.)*
> - **The moderation queue shows each author's Clerk id** (admins only), so a moderator
>   can open that viewer's other comments with `admin_viewer_comments()` (§ 12.6); no
>   viewer call ever returns one. *(Flip: the queue shows the name only.)*
> - **`delete-account` calls one new database function,** `delete_viewer_rows()`
>   (*proposed*): one transaction under the viewer's lock, instead of about fifteen
>   requests at today's ~450 ms floor (§ 19.1), and no coin function can run half-way
>   through. *(Flip: one request per table, as for today's six.)*
> - **It also deletes the viewer's `coin_pending_refunds` rows,** which hold their id
>   and which § 10.7 doesn't list. *(Flip: keep them.)*
> - **Moderation decisions are logged without the author's id or the comment's text,**
>   so a deleted viewer leaves nothing in the append-only `activity_log`. *(Flip: log
>   the author's id.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D07 is built** and its verify script passes; D03–D06's objects exist:
   `episodes_catalog` with `like_count` (D04), `reader_config()`, `can_watch_episode()`
   and the viewer's lock (D05), `daily_checkins` and `task_claims` (D06).
2. **The deployed `delete-account` is the repository's file** (`npx supabase functions
   download delete-account` into a scratch folder, and compare), and its secrets exist,
   by name only (`npx supabase secrets list`): `CLERK_SECRET_KEY`, `CLERK_ISSUER`,
   `REVENUECAT_SECRET_KEY`, `REVENUECAT_PROJECT_ID`, `POSTHOG_PERSONAL_API_KEY`,
   `POSTHOG_HOST`, `POSTHOG_PROJECT_ID`.
3. **The dashboard is on `dev`** with nothing uncommitted but this work, and no other
   session is editing either tree.
4. **The owner says yes** to the migration after seeing it and its dry run, to
   `delete-account`'s redeploy, and to the proofs' throwaway readers and test series.

If any is false, say which and stop.

**Owner tasks for this prompt** (neither blocks the build; both are needed before
viewers can comment, at D34): approve the word list (the agent may draft a starter list
in a scratch file outside both repositories; the approved words go in as data), and
name who checks reports every day (D01's question 11).

## Part A — comments

1. **Re-audit against D03–D07 as built:** `app_config`'s row and policies;
   `reader_config()`'s return type; `episodes_catalog`'s live definition
   (`select pg_get_viewdef('public.episodes_catalog', true)`), options and grants;
   `can_watch_episode()`'s answers; the viewer lock's expression; D05's answer key
   (`status` unless D05 chose another). Their code wins on names.
2. **One migration file,** `<timestamp>_drama_comments.sql` (*proposed*), in the house
   style (`20261003120000_wait_unlock.sql`): a header on what it adds and alters;
   functions `security definer` with `set search_path = ''`, the caller always
   `auth.jwt() ->> 'sub'`; a comment on every object; a teardown block. Part B's
   function goes in the same file.
3. **`app_config` gains** (§ 12.6): `comments_enabled boolean not null default true`
   (the call); `comment_auto_hide_reports int not null default 3`;
   `comment_limit_per_minute int not null default 5` and
   `comment_limit_per_day int not null default 60` (*proposed* names: § 12.6 gives only
   the numbers); `comment_blocked_words text[] not null default '{}'` (*proposed*
   name). Numbers above 0. Admins change them under `app_config`'s policies (D14 draws
   the screen). **`reader_config()` gains `comments_enabled`,** so the app can hide the
   Comments control (design § 10.15), and never returns the words or the limits. Replace
   it as D03 wrote it; if its return type changes, drop and create it here and restate
   its grants (`anon`, `authenticated`).
4. **The six tables,** with § 12.6's columns, keys and indexes, plus:
   - `comments`: `id` defaults to `gen_random_uuid()`; `user_id` checked as a Clerk id
     (`^user_[A-Za-z0-9]+$`); `status` defaults to `visible`; the three counts not null,
     default 0, never below 0;
   - `comment_likes` and `comment_reports`: an index on `comment_id`, and the reports one
     on `reporter_id`; `reason` and `status` checked against § 12.6's words;
   - `viewer_blocks`: `id uuid not null default gen_random_uuid() unique` (the call),
     an index on `blocked_id`, and `blocker_id <> blocked_id`;
   - `commenters`: `display_name` 2 to 24 characters; `set_updated_at()`;
   - `episode_comment_counts`: `visible_count int not null default 0`, at least 0;
   - all six: RLS on with no policy, `revoke all … from anon, authenticated` (§ 12.6:
     they hold no rights); `service_role` keeps its rights.
5. **Counts are kept by triggers, never by a function,** so cascades, moderation and
   deletions can't make them drift. Row-level triggers that recompute, never add:
   - on `comments`, after insert, delete or `update of status`: the parent's
     `reply_count` (its `visible` replies) and the episode's `visible_count` (its
     `visible` comments whose parent is empty or `visible`: a reply nobody can reach
     doesn't count);
   - on `comment_likes` and `comment_reports`, after insert or delete: the comment's
     `like_count`, or its `report_count` (all its reports).

   `update of status` keeps the triggers' own count updates from firing them again.
   Trigger functions are executable by nobody. Nothing writes `episodes`: a comment
   never looks like a catalogue change (§ 12.6).
6. **The filter:** one internal check (*proposed* `comment_text_refused()`), executable
   by nobody, for `post_comment()` and `set_display_name()`:
   - zero-width characters (U+200B to U+200D, U+2060, U+FEFF) removed and the ends
     trimmed first, for the check and for what is stored;
   - a word or phrase from `comment_blocked_words`, case-insensitive, as a whole word,
     each entry escaped first so the list can never inject a pattern;
   - a link: `http://`, `https://`, `www.`, or a dotted name ending in a common
     top-level domain (the builder records the starting list); in a name, also `@`;
   - comments only: a repeat of one of the caller's comments in the last hour
     (*proposed* window), compared lower-case with spaces collapsed.
7. **The viewer functions** (§ 12.6) answer data (`{"status": …}`), except the two
   lists, which return rows; a call that can't be valid (an unknown sort or reason)
   raises 22023, as `set_push_token()` does.

   | Function | Rule | Answers |
   | --- | --- | --- |
   | `comments_feed(p_episode_id, p_sort, p_cursor, p_limit)` | Switch on; `can_watch_episode()` says `free`, `unlocked` or `member`; visible top-level comments, minus authors the caller blocked and comments the caller reported; `top` (likes, then newest) or `newest`; 20 by default, at most 50; `p_cursor` is the last row's `cursor` | Rows: `id`, `display_name`, `initials`, `body`, `like_count`, `reply_count`, `created_at`, `liked_by_me`, `is_mine`, `cursor`; none when a rule fails |
   | `comment_replies(p_comment_id, p_cursor, p_limit)` | The same rules, for the visible replies of a visible top-level comment, oldest first | The same rows |
   | `post_comment(p_episode_id, p_parent_id, p_body)` | In order: the switch; access; the parent (a visible top-level comment of that episode, or none); a suspension; a name; the limits, under an advisory lock on the caller with its own key (a comment never waits on a coin); the filter. Copies `series_id` | `posted` (with the row), `filtered`, `rate_limited` (with `retry_after`), `suspended` (with `suspended_until`), `locked`, `unavailable`, `name_needed`, `comments_off` |
   | `set_comment_like(p_comment_id, p_on)` | A comment the caller can see | `ok` (with `liked`, `like_count`), `unavailable`, `comments_off` |
   | `delete_comment(p_comment_id)` | The caller's own, in any status; its replies go too | `deleted`, `unavailable` |
   | `report_comment(p_comment_id, p_reason)` | Someone else's comment the caller can see; one report each; hides it when its open reports from different viewers reach `comment_auto_hide_reports` | `reported`, `already_reported`, `unavailable`, `comments_off` |
   | `block_viewer(p_comment_id)` | The comment's author, never the caller; a repeat changes nothing | `blocked` (with `block_id`), `unavailable`, `comments_off` |
   | `unblock_viewer(p_block_id)` | The caller's own block | `unblocked`, `unavailable` |
   | `blocked_viewers()` | The caller's blocks, newest first | Rows: `block_id`, `display_name`, `initials`, `created_at` |
   | `set_display_name(p_name)` | 2 to 24 characters after trimming, through the filter (no repeat rule); creates the `commenters` row | `saved` (with `display_name`, `initials`), `filtered` |
   | `commenter_status()` | The caller's own row | `display_name` (null before one is set), `initials`, `suspended_until` |

   § 12.6 gives the function names and `post_comment()`'s first six answers; every
   other word, key and column, the sorts' spelling, the page sizes and the replies'
   order are *proposed*. Also:
   - `initials` are the first letters of the name's first two words, upper-case;
   - with the switch off, the lists return nothing and the functions that act on a
     comment answer `comments_off`, while `delete_comment()`, `unblock_viewer()`,
     `blocked_viewers()`, `set_display_name()` and `commenter_status()` keep working
     (Profile's rows, design § 10.12);
   - a hidden or removed comment reaches nobody, its author included (§ 12.6);
   - in `top`, a comment whose likes change between pages can come twice: D23 drops
     repeats by `id`.
8. **The admin functions** (§ 12.6), for callers `public.is_admin()` accepts; anyone
   else gets 42501:
   - `admin_moderation_queue(p_status)`: with `open`, one row per comment with open
     reports, oldest report first: the comment's id, text, status and time; its episode
     (id, number) and series (id, title); the reasons and how many viewers reported it;
     the oldest open report's id and time; the author's display name, Clerk id and
     `suspended_until`. With `hidden` or `removed`, the comments in that status
     (§ 14.2's second list).
   - `admin_viewer_comments(p_user_id, p_cursor, p_limit)` (§ 12.6; § 14.2's search by
     Clerk id): one viewer's comments, newest first, in every status, each with its id,
     text, status, time, episode, series and report count, and the viewer's display
     name and `suspended_until`; 20 by default, at most 50; `p_cursor` as in the feed;
     an id that isn't a Clerk user id raises 22023. Its columns, page size and refusal
     are *proposed*.
   - `admin_resolve_report(p_report_id, p_action, p_suspend_days)`: `keep` makes the
     comment visible and its open reports `kept`; `remove` sets the comment and its
     open reports `removed`; `remove_and_suspend` also moves the author's
     `suspended_until` to `now()` plus `p_suspend_days` (1 to 365), never earlier than
     it was. Every open report of the comment is settled together, with `handled_by` and
     `handled_at`. A settled report: `already_resolved`; a missing one: `unavailable`.
     One `activity_log` row: the admin's id as `actor_id`, and a message naming the
     decision, the series and the episode number. Actions, range and answers are
     *proposed*.
   - A kept comment needs `comment_auto_hide_reports` new open reports to hide again.
9. **Grants:** `comments_feed()` and `comment_replies()` to `anon` and `authenticated`;
   the other functions of steps 7 and 8 to `authenticated`; Part B's function to
   `service_role` only; the filter and the trigger functions to nobody. Revoke from
   `public` and `anon` by name everywhere else (the project's default privileges grant
   `anon` by name).
10. **`comment_count` in `episodes_catalog`** (§ 9.7): copy the live definition, append
    `coalesce(<counts>.visible_count, 0) as comment_count` through a left join on
    `episode_comment_counts` as the last column, after `like_count`, and change nothing
    else: `create or replace view` can only append. It also replaces the options, so
    restate them as D03 set them (`security_invoker = off`, `security_barrier = on`,
    § 9.7), and the grants (`select` for `anon` and `authenticated` only). The
    precedent is `20261006190100_books_published_at.sql`.

## Part B — account deletion

11. **List the viewer tables from the live schema:** every `public` table D03–D08 made
    with a column holding a Clerk id (`user_id`, `reporter_id`, `blocker_id`,
    `blocked_id`), against § 10.7: `watch_progress`, `follows`, `episode_likes`,
    `viewer_profiles`; `comments`, `comment_likes`, `comment_reports`, `commenters`,
    `viewer_blocks` (both directions); `episode_unlocks`; `coin_accounts`, `coin_lots`,
    `coin_transactions`; `daily_checkins`, `task_claims`; and `coin_pending_refunds`
    (the call). Any other: stop and report. Not viewer tables: `entitlements` and the
    push tables (today's code deletes them), `series_stats`, the alert job's tables, the
    two count tables; `comment_reports.handled_by` holds an admin's id.
12. **`delete_viewer_rows(p_user_id text)`** (*proposed*), returning `jsonb`. It refuses
    an id that isn't a Clerk user id (22023), takes D05's viewer lock, deletes in an
    order D05's foreign keys allow (read them: a transaction before its lot, a lot
    before its account, if D05 built them so), and answers one count per table. The
    viewer's comments take the replies under them and the likes and reports on them
    (§ 10.7). A second call answers zeros.
13. **`supabase/functions/delete-account/index.ts`:** after `deleteRows()` and before
    RevenueCat, one `db.rpc("delete_viewer_rows", { p_user_id: userId })`. A failure
    answers 500 `rows_failed`, as a row failure does today, and leaves the RevenueCat
    customer, the PostHog person and the Clerk user for a retry. Its counts join the
    answer, one key per table, and the header comment lists the new tables. The auth,
    CORS, the six existing tables and the RevenueCat, PostHog and Clerk steps don't
    change; the read-and-listen app reads only the status, so it keeps working.
    `deno check`, then with the owner's yes: `npx supabase functions deploy
    delete-account --no-verify-jwt --use-api --project-ref fwjrdzzdtshbqrfkgivd`.
14. **What a deletion leaves:** `activity_log` is append-only (the dashboard's RLS
    migration), so rows the admin functions wrote stay. This page writes no viewer id
    there; D05's `admin_adjust_coins()` logs adjustments there (§ 9.8): report whether
    its rows name the viewer, for D15's deletion page and the owner. Also for D15:
    deleting an account deletes other viewers' replies under its comments (§ 10.7).

## Part C — prove it

15. **`supabase/verify/drama_comments.sql`** (new; the name is *proposed*: § 12.6 asks
    for a script and § 9.13 names none), in the house style: rolled back, callers
    impersonated: a guest, viewers A and B, a subscriber S, an admin, `service_role` and
    the owner; fake ids such as `user_rlstestCommentsA`. It seeds its own series as the
    owner (free, locked, scheduled and not-ready episodes; a draft series' episode) and
    sets `comment_blocked_words` to a neutral token such as `rlsblockedword`, so no real
    word enters the public repository. It proves:
    - **tables:** no read or write, `truncate` included, for the guest, the viewers or
      the admin (42501);
    - **reading:** the guest reads the free episode's comments, not the locked one's; A
      reads those only after an unlock (seeded as the server would), S as a member;
      scheduled, not-ready and draft episodes, and the switch off, give nothing;
      replies are one level deep;
    - **never an id:** no viewer function's answer, for any caller, has a column or key
      naming an id, or a value equal to a seeded Clerk id;
    - **posting:** each answer of step 7; `filtered` for the test word, in capitals,
      split by a zero-width character, a link, an empty and a 501-character body, and a
      repeat; `rate_limited` at the sixth comment in a minute and the sixty-first in a
      day (seeded rows); the guest refused (42501);
    - **likes, reports, blocks:** `like_count` and `liked_by_me` follow; a report hides
      the comment from its reporter only, until the third viewer's hides it from all,
      its author and S included; no second report, none on one's own comment; once B
      blocks A, A's comments and replies never reach B on any episode, while A still sees
      B's; `blocked_viewers()` names A with a `block_id`; unblocking restores;
    - **moderation:** the three admin functions refuse A, the guest, and a token with a
      top-level `role` but no `metadata.role` (42501; rule 4's trap); the queue's order,
      reasons and counts; step 8's three decisions, a suspended author answered
      `suspended`, a kept comment hidden again by three new reports; one `activity_log`
      row per decision, with neither a Clerk id nor the text; `admin_viewer_comments()`
      gives the admin one viewer's comments newest first, hidden and removed ones
      included, and no one else's;
    - **names:** 2 to 24 characters; the test word, a link and `@` refused;
      `commenter_status()` shows the name and any suspension;
    - **counts:** `visible_count`, `comment_count`, `reply_count` and `like_count`
      follow a post, a reply, a hide, a keep, a remove and a delete that takes replies;
      a hidden parent's replies stop counting; nothing goes below 0;
    - **the view and `reader_config()`:** `comment_count` last, every earlier column
      unchanged, step 10's options and grants, the rows equal to the live rule computed
      from the base tables; `comments_enabled` present, the words and limits absent;
    - **`delete_viewer_rows()`:** a viewer X with a row in every table of step 11 has
      none left, blocks both ways included; Y's reply, like and report on X's comment
      gone, by design; Y's own comment kept, its counts down; `episode_like_counts` down
      by one; a second call answers zeros; a malformed id raises 22023; the guest, A and
      the admin are refused (42501);
    - **functions:** all `security definer` with an empty `search_path`, `EXECUTE`
      exactly as step 9, none for `PUBLIC`.
16. **Dry run, broken copies, push.** Run the migration and every verify script inside a
    transaction made to fail on purpose. Then broken copies, each of which must fail the
    script: a hidden comment still in the feed; a blocked author's reply shown; a post
    under a locked episode; a suspended author posting; the guest posting; a user id in
    a feed row; the count not following a removal; `admin_viewer_comments()` open to a
    viewer; `delete_viewer_rows()` skipping a table; the view losing an option. Show the
    owner, and push only with their yes.
17. **HTTP proofs,** with the owner's yes: two throwaway readers made through Clerk's
    Backend API (`talebrim.d08.t1+clerk_test@example.com` and `…t2…`), freshly minted
    tokens, and a test series the proof creates with the secret key and removes:
    - **comments over PostgREST:** the publishable key reads a free episode's comments
      and is refused posting; T1 posts, likes, reports and blocks; `filtered` and
      `rate_limited` come back as data; `comment_count` follows over HTTP. Record the
      times of `comments_feed()` and `post_comment()` against § 5.3 (600 and 800 ms),
      as information at today's compute.
    - **deletion,** as the 2026-10-01 and 2026-10-02 proofs did: T1 gets a row in every
      table of step 11, through the real functions where they exist, and with the
      secret key, as the server would, where they don't (a coin lot and its transaction,
      a pending refund, a claim of a test task). T2 replies under T1's comment, likes
      and reports it, and blocks T1. Fingerprint everyone else's rows per table (count
      and md5 of keys) and the counts. `delete-account` with T1's token answers 200
      with a count per table, `revenuecat_customer` `already_gone`, `posthog_person`
      and `clerk_user` `deleted`. After: nothing of T1 anywhere; T2's rows that involved
      T1 gone, by design, the rest kept; everyone else unchanged; Clerk answers 404 for
      T1. Then T2 the same way, and the test series and test task removed.
    - **unchanged:** no token or a garbage one, 401; `GET`, 405; `OPTIONS`, 200.

    Read keys in-process in a scratch script and never print one.
18. **Types, gates, every script.** Regenerate `src/types/database.ts` in both
    repositories: additions only (§ 9.14), apart from `reader_config()`'s return if it
    changed, listed in the report. `deno check`; the dashboard's `npm run typecheck`,
    `npm run lint` (0 errors; its known warnings) and `npm run build`. Every existing
    verify script, unchanged: the six of § 9.13 and D03–D07's (D03's and D04's read
    `episodes_catalog`).

## Record it

- **The app's AGENTS.md:** a Decisions entry, "D08 as built": the objects and answer
  words, the proposed names and what the review settled, the checks and their counts,
  the broken copies, the HTTP proofs and the timings. Add one standing rule: every later
  table that holds a viewer's id joins `delete_viewer_rows()` in the migration that
  creates it.
- **The dashboard's AGENTS.md,** Data Model Notes: an entry for comments, and the
  "Readers delete their own accounts" entry updated with the new step and tables.
- **For D15:** what a deletion removes and keeps (step 14).
- **The report** ends with § Owner reminders' open items, one line each. Commit only if
  the owner asks.

Do not:
- let a viewer function return a Clerk id, an email or an id column: only the admin
  functions show the author's id.
- grant `anon` or `authenticated` any right on the six tables.
- store, log or report a refused comment or name.
- put a real word of the list in a migration, a verify script, a log or the report.
- keep a count inside a function, or write to `episodes` for one.
- change `delete-account`'s auth, CORS or existing tables, or its RevenueCat, PostHog
  and Clerk steps.
- delete or change `activity_log` rows, or touch a legacy object.
- expose the word list or the limits through `reader_config()`.
- build the comments sheet (D23), the moderation screen (D14), the deletion
  confirmation (D25) or the public pages (D15).
- print a key or a token, or use a real person's email address for a test reader.

Sources: architecture § 3.2, § 4.11, § 5.3, § 8.6, § 9.3, § 9.4, § 9.7, § 9.8, § 9.10,
§ 9.13, § 9.14, § 10.7, § 12.2, § 12.6, § 14.2, § 14.6, § 17, § 19.1, § 19.5; design
§ 10.12, § 10.15, § 11.3, § 12.2 (items 27 and 40); the dashboard's
`supabase/functions/delete-account/index.ts`, `20261006190100_books_published_at.sql`
and `20260916000001_catalog_schema.sql` (`activity_log`); its AGENTS.md, Data Model
Notes ("Readers delete their own accounts through delete-account", "The server knows
who subscribes"); `docs/AGENTS-READER-V1.md` (today's AGENTS.md, moved there by D02),
Decisions — 2026-10-01 ("M11 as built") and 2026-10-02 ("Subscriber access on the server
as built"); Apple's App Review Guidelines 1.2 and 5.1.1(v),
https://developer.apple.com/app-store/review/guidelines/ ; Google Play's User Generated
Content policy, https://support.google.com/googleplay/android-developer/answer/9876937 ;
PostgreSQL CREATE VIEW, https://www.postgresql.org/docs/current/sql-createview.html ,
and CREATE TRIGGER, https://www.postgresql.org/docs/current/sql-createtrigger.html ;
Clerk's Backend API, https://clerk.com/docs/reference/backend-api .
