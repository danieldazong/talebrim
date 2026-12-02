Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D35 — Remove the legacy

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 9.2, § 9.5, § 9.13, § 10.7, § 10.8, § 14.1,
> § 16, § 17 stage 7), both repositories' code and migrations as they stood that day,
> and the dashboard's AGENTS.md (Data Model Notes). Review it against the code and
> AGENTS.md before building ("Review prompt D35 against the code and AGENTS.md, and
> revise it."), then stop. The review matters more here than anywhere: by the time this
> runs, D03 to D34 have changed both repositories, and the inventory below is the one of
> 2026-12-01.
>
> **Kind: removal, destructive and irreversible.** An export, the dashboard's legacy
> code, one drop migration, two functions, three buckets, and the old architecture
> document renamed. **Every step that removes something needs the owner's explicit yes,
> given for that step:** "yes 1" to "yes 7" below. Only the export can undo it.
>
> **Why here.** Two to four weeks after a stable launch (§ 17, stage 7). The
> read-and-listen app never had a store release or real readers, and by now nothing new
> reads its objects. Until they go, they cost storage, keep a second alert job and a
> second catalogue topic running, and keep rules in both AGENTS.md files that no longer
> apply. Waiting first keeps the old catalogue at hand while the launch settles.
>
> **The calls the owner may flip:**
> - **The export holds the catalogue** (`books`, `chapters`, `app_settings` and the
>   three buckets' files), **not the test readers' rows** (`reading_positions`,
>   `library_items`, `unlocks`): personal data of test accounts only. Their counts go in
>   the manifest. *(Flip: export them too.)*
> - **`activity_log` keeps every row but loses `book_id` and `chapter_id`,** whose
>   foreign keys point into the tables that go. Their values are saved in the export
>   first. *(Flip: keep the two columns as plain ids, without their foreign keys.)*
> - **Settings keeps its Account and Team cards** and leaves the Legacy group: § 14.1
>   puts Settings under Legacy, but Team management stays. *(Flip: move both cards
>   elsewhere.)*
> - **The legacy verify scripts move to `supabase/verify/legacy/`** (new, *proposed*),
>   with a line saying they can't run any more. *(Flip: delete them; git history keeps
>   them.)*
> - **The dashboard's books-and-chapters rules leave its AGENTS.md** for
>   `docs/AGENTS-READER-V1.md` in that repository (new, *proposed*), as D02 did for the
>   app. *(Flip: delete them, and rely on the tag.)*
> - **`mammoth` is uninstalled** once nothing imports it (it read `.docx` scripts).
>   *(Flip: keep it.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D34 is done:** the micro-drama app is live, on Clerk's production instance, and
   `micro-drama` has been merged back into the app's `dev` and `main`.
2. **The launch has been stable for at least 2 weeks,** and the owner says so: crash-free
   sessions at 99.5% or more (§ 19.1) in the crash reporting D30 set up (§ 13.5), and no
   open bug that blocks viewers.
3. **Both trees are clean:** the dashboard on `dev`, with `main` equal to it; the app on
   its working branch.
4. **The owner is here for each yes,** and has a second place for the archive: an
   external drive or a cloud folder of their own.
5. **The newest database backup is noted,** if the plan keeps them (Supabase → Database
   → Backups). Restoring it would also undo everything new since: a last resort, never
   the plan.

If any is false, say which and stop.

## Part A — Inventory (read only)

1. **Confirm that each object exists,** with read-only `npx supabase db query --linked`:

   | Kind | Objects | Source |
   | --- | --- | --- |
   | Tables | `books`, `chapters`, `reading_positions`, `library_items`, `unlocks`, `chapter_alerts`, `book_alerts`, `app_settings` | § 17 |
   | Views | `books_catalog`, `chapters_catalog`, `chapters_list`, `chapters_needing_attention` | § 17 |
   | Functions | `can_play_audio(text)`, `reader_settings()`, `broadcast_catalog_change()`, `notify_find_new_chapters()`, `notify_due_books()`, `notify_mark_sent(uuid, uuid[], boolean)` | § 17 |
   | Triggers | the six `books_broadcast_*` and `chapters_broadcast_*`, and `books_set_published_at`: they go with their tables | § 17 |
   | Policies | `"readers receive catalog broadcasts"` on `realtime.messages`; on `storage.objects`, the twelve `covers_*`, `audio_*` and `scripts_*` (`_read`, `_insert`, `_update`, `_delete`) | § 17; migration `20260916000004` |
   | Columns | `activity_log.book_id`, `activity_log.chapter_id` | migration `20260916000001` |
   | Types | `chapter_access`, `duration_source` | migration `20260916000001` |
   | Jobs | the `notify-new-chapters` cron job (Vault's `notify_new_chapters_secret` stays: D07's new job reads it) | § 17; migration `20260928130000` |
   | Buckets | `covers`, `audio`, `scripts`, with their files | § 17 |
   | Edge Functions | `notify-new-chapters`, `sync-entitlement` | § 17 |

   **They stay,** though the legacy used them: `set_updated_at()`, `is_admin()`,
   `clerk_user_id()`, the `maturity` and `book_status` types (`series` uses both, § 9.2),
   `activity_log`, `entitlements`, `has_active_plan()`, `push_tokens`,
   `set_push_token()`, `push_tickets`, `pg_cron` and `pg_net`.

   **Read these, don't assume them:** D07 named the new alert job's step
   `notify_mark_episodes_sent()` so that today's `notify_mark_sent()` (which updates
   `chapter_alerts`) survived beside it; confirm the old one is what the list drops and
   that nothing outside the legacy calls it; `set_published_at()` and
   `broadcast_catalog_change()` are legacy only if no trigger outside `books` and
   `chapters` calls them (`pg_trigger`); the two types only if no column, function or
   view outside the list uses them; the Vault secret only if D07's schedule reads
   another name (`cron.job`).
2. **Find every reader of each object:**
   - in the database: views, functions and policies that depend on it (`pg_depend`, and
     the names inside function bodies, `pg_proc.prosrc`), foreign keys into it
     (`pg_constraint`), cron jobs (`cron.job`);
   - in code: `git grep` in both repositories, `supabase/functions/` included, for every
     name above, the three bucket names, the `catalog` topic and `sync-entitlement`.
     Expected on 2026-12-01: `delete-account` deletes `reading_positions`,
     `library_items` and `unlocks` (its `READER_TABLES`), so every account deletion would
     fail once they're gone (Part C); the dashboard's legacy screens and actions
     (Part D); both generated type files (Part G);
   - in use: the invocations of `notify-new-chapters` and `sync-entitlement` since
     launch (Supabase → Edge Functions), and the last book or chapter write in
     `activity_log`.

   Anything new that still reads a legacy object (a new screen reading `app_settings`,
   say) stops this prompt: it moves to the new objects first, in its own prompt.
3. **Count and fingerprint.** Rows per table; objects and bytes per bucket
   (`storage.objects`, `metadata->>'size'`). Then one read-only query that lists every
   column, view definition, function definition, policy, trigger and grant in `public`,
   `storage` and `realtime` that is **not** on step 1's list, each with an md5: the
   fingerprint of what must stay untouched, saved with the archive (Part B) and compared
   after the drop (step 17).
4. **Show the owner** the list, the counts and the readers found. **Yes 1:** make the
   export.

## Part B — The export (nothing is removed yet)

5. **The archive,** outside both repositories, which are public:
   `C:\Users\PC\Desktop\talebrim-reader-v1-archive\` (new, *proposed*), holding:
   - `data/books.json`, `data/chapters.json`, `data/app_settings.json`: every column,
     sorted by primary key, UTF-8; and `data/activity_log_links.json`: `id`, `book_id`
     and `chapter_id` of each `activity_log` row with either set;
   - `storage/covers/…`, `storage/audio/…`, `storage/scripts/…`: every object at its own
     path, whether a row points at it or not;
   - `manifest.json`: per table, the row count and the ids; per file, the bucket, path,
     size and SHA-256; step 3's counts and fingerprint; when it was made;
   - `README.txt`: what this is; that the tag `reader-v1-final` in the dashboard
     repository holds the migrations that rebuild the schema (up to `20261006190100`);
     how a restore would go (a new project, those migrations, then the data and the
     files). No secret.

   A scratch Node script in the session's scratchpad (never in a repository) makes it:
   it reads `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from the
   dashboard's `.env` in-process and never prints them; tables come through PostgREST a
   page at a time, files through the Storage API's download. If
   `npx supabase db dump --linked -f <archive>\schema.sql` runs on this PC (it may need
   Docker), add the schema as it stands too; the migrations are the fallback.
6. **Verify the export before anything else:** each table's row count and ids equal the
   database's; each exported `script_text` has the same UTF-8 byte length as
   `octet_length(script_text)` in the database; each file's size equals its
   `metadata->>'size'`, and its SHA-256, read again from disk by a second run, equals the
   manifest's; every non-null `books.cover_path`, `chapters.audio_path` and
   `chapters.script_path` has its file. One mismatch stops this prompt.
7. **The owner copies the folder** to their second place and says so. **Yes 2:** the
   export is kept; go on.

## Part C — The last user first

8. **`delete-account`** (`supabase/functions/delete-account/index.ts`): take
   `reading_positions`, `library_items` and `unlocks` out of `READER_TABLES` and out of
   its answer, and nothing else: § 10.7's tables, `entitlements`, RevenueCat, PostHog and
   Clerk stay. `deno check`. **Yes 3**, then deploy (`npx supabase functions deploy
   delete-account --no-verify-jwt --use-api --project-ref fwjrdzzdtshbqrfkgivd`) and
   prove it over HTTP with a throwaway viewer made as D34 made them on the production
   instance, with progress, a My List series, a like and coins: 200, its rows gone, Clerk
   404. Check that the app reads only whether the answer succeeded
   (`src/hooks/use-delete-account.ts`).

## Part D — The dashboard's code, before the drop

The deployed dashboard must stop touching the legacy objects before they go. Otherwise
`logActivity()`, which swallows its own errors, would lose rows silently once
`activity_log.book_id` is dropped.

9. **Delete the legacy code,** then follow the compiler: the books routes
   (`src/app/(dashboard)/books/`), their components (`src/components/books/`,
   `src/components/chapters/`), the legacy actions (`audio.ts`, `books.ts`,
   `bulk-import.ts`, `chapters.ts`, `covers.ts`, `scripts.ts`, and `updateAppSettings`
   and `deleteSeedData` in `settings.ts`), the legacy reads in `src/lib/queries.ts`
   (books, chapters, `getAppSettings`) and `serverSupabaseWithSettings()`. After that, a
   file in `src/lib/`, `src/components/`, `src/data/` or `src/types/` goes only when
   `git grep` finds no importer and it served only books and chapters. Shared helpers
   stay: `groupActivity()` and `activityGroupLabel()` in `src/lib/catalog.ts` draw Home's
   Recent activity, and D11 or D12 may have reused `cover-image.ts`, `formatBytes()` or
   the upload types. `logActivity()` loses its `bookId` and `chapterId`.
10. **What stays changes shape:**
    - **Settings** keeps Account and Team only. The Storage, Upload defaults, Publishing
      defaults and Danger zone cards go, with the form and "Save changes" (nothing on
      the screen saves through it any more), and Settings leaves the Legacy group.
    - **Home** loses whatever legacy part D12 left (the Stories, Chapters and Audio
      coverage tiles; Needs attention over `chapters_needing_attention`).
    - **The menu** loses the Legacy group.
    - **`mammoth`** goes with `npm uninstall mammoth` once nothing imports it, with
      `src/types/mammoth.d.ts`.
11. **Prove it:** `npm run typecheck`, `npm run lint` and `npm run build`; then every
    remaining admin screen in a browser, as an admin, read by the agent: Home, Series,
    Tags, Money, App settings, Viewer support, Moderation, Settings. **Yes 4:** commit,
    push `dev`, fast-forward `main`. Once Vercel has deployed: those screens work on
    talebrim.com, `/books` answers 404, and the four public pages answer 200.

## Part E — The drop migration

12. **Write** `supabase/migrations/<timestamp>_drop_reader_legacy.sql` (new, *proposed*):
    explicit drops in dependency order, and **never `cascade`**, so Postgres refuses if
    anything new still depends on a legacy object:
    1. `select cron.unschedule('notify-new-chapters')`;
    2. the Realtime policy and the twelve storage policies;
    3. the four views;
    4. `can_play_audio(text)` and `reader_settings()`;
    5. `chapter_alerts`, `book_alerts`, then the old `notify_*` steps;
    6. `reading_positions`, `library_items`, `unlocks`;
    7. `activity_log`'s two columns;
    8. `chapters`, then `books` (their triggers and indexes go with them), then
       `broadcast_catalog_change()` and `set_published_at()` if step 1 found them unused;
    9. `app_settings`;
    10. `chapter_access` and `duration_source` if unused.

    A header comment says what goes, where the export is, and that the files leave
    through the Storage API afterwards (Supabase: "Deleting objects should always be
    done via the Storage API and NOT via a SQL query").
13. **The verify scripts:**
    - `supabase/verify/legacy_removed.sql` (new, *proposed*), written like the others and
      rolled back: every object of step 1 is gone (`to_regclass`, `to_regprocedure`,
      `pg_policies`, `cron.job`, `pg_type`); a guest, two viewers, a subscriber, an admin
      and `service_role` each get "does not exist" for `books`, `chapters_catalog` and
      `reader_settings()`, while `series_catalog`, `episodes_catalog` and
      `reader_config()` answer them as before; step 3's fingerprint is unchanged; after
      Part F, `storage.buckets` and `storage.objects` hold nothing of the three buckets.
    - **Archive** `reader_tables_rls.sql`, `audio_read_policy.sql`, `locked_text_rls.sql`,
      `books_published_at.sql` and `v2/wait_unlock_rls.sql` in `supabase/verify/legacy/`.
    - **Split** the two scripts that also prove kept objects: `entitlements_rls.sql`
      (the table and `has_active_plan()` stay; its audio policy checks go) and
      `new_chapter_alerts_rls.sql` (`push_tokens` and `set_push_token()` stay; its
      chapter job checks go). A kept object loses its checks only if a D03 to D08 script
      already proves it, by name.
14. **Dry run** on the live database: the migration, then `legacy_removed.sql`, inside one
    transaction made to fail on purpose at the end, so nothing changes (the dashboard's
    method, Data Model Notes, 2026-10-06). The policy drops lock `storage.objects` and
    `realtime.messages` while the transaction lasts: run it at a quiet hour, as one quick
    batch.
15. **Show the owner** the migration and the dry run. **Yes 5:** `npx supabase db push`,
    at a quiet hour.
16. **Then:** `legacy_removed.sql` passes live, apart from its storage checks (Part F),
    and so does every other script in `supabase/verify/` outside `legacy/`.
17. **And:** the fingerprint matches step 3, and `npx supabase migration list --linked`
    shows no difference.

## Part F — Functions, files and secrets

18. **Yes 6,** then: `npx supabase functions delete notify-new-chapters --project-ref
    fwjrdzzdtshbqrfkgivd`, the same for `sync-entitlement`; delete their folders and
    their `[functions.…]` sections in `supabase/config.toml` (the CLI removes nothing
    locally). Keep the Vault secret `notify_new_chapters_secret`: D07's job reads it
    (confirm in `cron.job`; delete it only if the owner has since given the new job a
    secret of its own). List the function
    secrets by name (`npx supabase secrets list`) and unset only one that no remaining
    function reads. None is expected: `NOTIFY_CRON_SECRET` and the `REVENUECAT_*` names
    serve the new functions (§ 10.10).
19. **Yes 7,** then empty and delete `covers`, `audio` and `scripts` through the Storage
    API, from a scratch script as in step 5: `emptyBucket`, then `deleteBucket` (a bucket
    with files can't be deleted). Then `legacy_removed.sql` passes whole.

## Part G — Types, documents and the app

20. **Types:** `npx supabase gen types typescript --linked` (written without a BOM: the
    dashboard's note), the same file in both repositories. **The diff shows removals
    only:** list each removed table, view, function, column and type. An added or changed
    line stops this prompt: something new moved.
21. **The app repository:**
    - `git mv docs/ARCHITECTURE.md docs/ARCHITECTURE-READER-V1.md`, with one line at its
      top: "History: the read-and-listen app's architecture, renamed on {date} when the
      legacy was removed (D35)." Update the path in AGENTS.md if it is named there; the
      architecture, the design, the prompts and other history files keep the old name as
      written (§ 16 records the rename);
    - `git grep` in `src/` finds none of step 1's names; a comment that names one is
      rewritten;
    - AGENTS.md: rule 2 and the "legacy until D35" lines drop the legacy tables;
    - `npm run typecheck`, `npm run lint` and `npm test`.
22. **The dashboard's AGENTS.md:** move its books-and-chapters sections (A2 to A7, Upload
    Rules for covers, scripts and audio, and the legacy Data Model Notes) into
    `docs/AGENTS-READER-V1.md` (new, *proposed*), with the same history line, and leave a
    pointer. Update D02's section "The micro-drama conversion": the Legacy group is gone.
23. **On the owner's iPhone,** with the store build already installed (nothing in the app
    changed at run time, so no new build or release): the feed plays, an episode the
    account unlocked before plays (no coins spent for the check), My List and Comments
    load, and Wallet shows its history. No Android phone check here: the owner tests the
    iPhone first and Android in D32a, and what changed is the server both phones share,
    which the HTTP proofs cover.

## Checks

- The archive exists in two places, and its manifest matched the database (step 6).
- `legacy_removed.sql` passes live, every remaining verify script passes, and the
  fingerprint is unchanged.
- The type diff in both repositories holds removals only, each one listed.
- `delete-account` answers 200 for a throwaway, with its rows gone.
- The dashboard's three gates pass; talebrim.com's admin screens work and its public
  pages answer 200.
- The app's typecheck, lint and tests pass; `git grep` finds no legacy name in `src/`.

## Record it

- **AGENTS.md:** a Decisions entry, "D35 as built": the archive's place and size, the
  counts, the migration and the yes for each step with its date, the removals listed, and
  the iPhone check.
- **The dashboard's AGENTS.md:** a Data Model Notes entry for the drop, and the history
  file of step 22.
- Commit only if the owner asks. End the report with § Owner reminders' open items, one
  line each.

Do not:
- drop, delete or empty anything before its yes, or before the export is verified and
  copied.
- use `cascade`, or delete storage files with SQL.
- delete an applied migration file: they are history, and `supabase db push` needs them.
- touch an object that isn't on step 1's list, or drop a shared one (`set_updated_at()`,
  `is_admin()`, `maturity`, `book_status`, `push_tickets`, `entitlements`).
- put the archive, a key or a reader's data in either repository.
- force-push, rewrite history, or move the `reader-v1-final` tag.
- run the dry run or the push at a busy hour.

Sources: architecture § 9.2, § 9.5, § 9.8, § 9.13, § 10.7, § 10.8, § 10.10, § 14.1, § 16,
§ 17 (stage 7), § 19.1; the dashboard's AGENTS.md (Data Model Notes; Public pages); its
migrations `20260916000001` to `20261006190100`, `supabase/functions/delete-account/`,
`supabase/config.toml` and `supabase/verify/`; Supabase, "Delete objects",
https://supabase.com/docs/guides/storage/management/delete-objects ; Supabase, "Delete a
bucket", https://supabase.com/docs/reference/javascript/storage-deletebucket ; the
Supabase CLI's own help for `functions delete` and `db dump` (version 2.117.0).
