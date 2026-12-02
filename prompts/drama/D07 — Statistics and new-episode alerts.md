Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D07 — Database: statistics and new-episode alerts

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md`, `docs/MICRO-DRAMA-DESIGN.md`, today's alert job
> (the dashboard's migrations `20260928120000_new_chapter_alerts.sql`,
> `20260928130000_notify_new_chapters_schedule.sql` and
> `20260930130000_alerts_right_away.sql`, and `supabase/functions/notify-new-chapters/index.ts`)
> and both repositories as they stood that day. Its one phone check follows the owner's
> decision of 2026-12-02: the iPhone first, Android in D32a.
> **Reviewed 2026-12-02**, after D06, against both repositories (`micro-drama`, `dev`), the
> live database, D03 to D06 as built, the pages that read this one (D08, D22, D35), the
> public pages under Sources and AGENTS.md ("Review prompt D07 against the code and
> AGENTS.md, and revise it.").
> Checked then: none of this page's objects exists; the legacy job answered 200 in all 60
> runs of the last hour, and both its secrets and its Vault name are set; `push_tokens` is
> empty and the catalogue holds no series; `realtime.send(payload, event, topic, private)`
> and pg_net's `http_post()` and `http_get()` are as used below; `deno check` runs through
> `npx` (Deno 2.9.6). Probes, rolled back: a guest reads the stats of published series only
> (step 3's policy), the pair key follows an episode that moves series, the first of
> `series_catalog.tags` skips a tag turned off, and step 4's rule ranks as it says.
> Findings that changed the page:
> - **The 2-hour hold is gone.** § 10.6, § 12.3 and the owner's rule of 2026-09-30 say
>   alerts go out right away; the page had made a cap its default. D22's owner task 1 still
>   speaks of it: for D22's review.
> - **Progress rows can't be seeded with chosen times.** D04's clock overwrites both for
>   every role (seen), and `session_replication_role` is refused here (D06). Step 14 uses
>   D06's way.
> - **The broadcast check proved nothing.** The seeds' own catalogue writes broadcast too
>   (four messages naming one series, before the send under test), so a copy that sends
>   none would have passed. Step 14 marks the messages first, as D03's script does.
> - **The shared secret never leaves the database.** The proofs that carry it go through
>   pg_net, which reads it from Vault (step 16); the page never said where a script would
>   get it.
> - **`episode_alerts` takes the pair key,** the house rule for a copied `series_id` since
>   D04 (step 6).
> - **The iPhone runs Talebrim's own development build;** Expo Go can't open this project.
>   The optional alert is the first through Apple's push service with Talebrim's own token.
> - Smaller: `episode-alerts` is § 10.6's name, not proposed; a phone without that channel
>   uses expo-notifications' fallback channel; the proof's Realtime client needs a fresh
>   token every 30 seconds; the statistics are proven by calling the function, not by
>   waiting for the hour; the script counts only its own rows; the clean-up goes through
>   Clerk's Backend API, and the records where D03's to D06's went.
>
> Next: "Implement prompt D07."
>
> **Kind: new build work, adapted from today's alert job.** One migration group (two
> files) in the dashboard repository, one new Edge Function and its schedule, a verify
> script and HTTP proofs. No app code.
>
> **Why here.** `series_stats` aggregates `watch_progress` and `follows` (D04), and the
> alert job tells a series' followers (D04) about episodes the catalogue views show
> (D03): § 17's stage 1 order. The job should run before the first real series goes
> live (D12), so its first alert is proven before anyone depends on it. Nothing reads
> `series_stats` until v1.1 (§ 5.2, § 12.1); the app's side of alerts (permission,
> channel, tap, words on screen) is D22's.
>
> **The calls the owner may flip:**
> - **Alerts go out right away, with no cap** (§ 10.6, § 12.3; the owner, 2026-09-30).
>   Episodes found in the same run share one alert; an admin who publishes one by one sends
>   one alert each. *(Flip: at most one push per series in any 2 hours, the held episodes
>   going together: `notify_due_series()` then reads `series_alerts.last_sent_at`.)*
> - **Android's channel for episodes is `episode-alerts`** (§ 10.6). D22 creates it in the
>   app; until then an Android phone uses expo-notifications' own fallback channel (its
>   57.0.26 source), though Expo's docs say a missing channel isn't shown: D32a looks.
>   *(Flip: keep `chapter-alerts`, renamed by D22.)*
> - **A tap opens the alert's first new episode,** its lowest number. *(Flip: the
>   newest.)*
> - **The new job reuses the shared secret,** `NOTIFY_CRON_SECRET` and Vault's
>   `notify_new_chapters_secret` (§ 10.10: "today's"), so there is nothing new to set;
>   D35 keeps the Vault entry when it removes the old job (§ 17). *(Flip: a second secret,
>   `notify_new_episodes_secret` (*proposed*), with the owner's yes.)*
> - **The function is an adapted copy of `notify-new-chapters`,** not a shared module,
>   so the legacy job is never redeployed and the copy goes at D35 (AGENTS.md:
>   duplicate twice, extract on the third use). It keeps that job's known limit: 100
>   phones a request, one request after another, so a run for many thousands of phones
>   could outlast the minute, and the next would announce the same episodes again.
>   *(Flip: a `_shared` module for both; or claim the episodes before sending.)*
> - **`series_stats` counts signed-in viewers only** (a guest's progress stays on the
>   phone, § 8.6) **and keeps plain ranks;** § 12.2's thresholds are applied by the
>   v1.1 screens that show them. *(Flip: blank a rank below its threshold in the job.)*
> - **A guest's merged history counts on the day of the merge** (D04's finding):
>   `merge_guest_progress()`'s rows get that day's `created_at`, so the viewer counts once
>   for each series merged. They did watch it, usually that day, and were counted nowhere
>   before. *(Flip: leave merged rows out, which needs a new column on `watch_progress`
>   that the merge sets: D04's objects.)*
> - **A series' stats are readable only while it is published** (the policy asks
>   `series_catalog`), so a series taken back to draft leaves them at once. *(Flip:
>   every row readable, with the job removing a draft's within the hour.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D06 is done:** `20261202155214_drama_rewards.sql` is live, with D03's
   `series_catalog`, `episodes_catalog`, broadcast and topic, and D04's `follows` and
   `watch_progress`.
2. **The history matches the database:** `npx supabase migration list --linked`
   (dashboard, on `dev`) shows local and remote alike, 36 migrations. The eleven verify
   scripts pass live with their counts: `reader_tables_rls` 47, `new_chapter_alerts_rls`
   67, `audio_read_policy` 27, `entitlements_rls` 31, `locked_text_rls` 29,
   `books_published_at` 31, `drama_catalog_rls` 379, `drama_viewer_rows_rls` 240,
   `drama_coins` 339, `drama_playback_grants` 60, `drama_rewards` 385. Never run
   `verify/v2/`: it fails by design. A first `ECONNRESET` from the pooler is transient:
   run the call again.
3. **Today's alert job is healthy:** `cron.job` lists `notify-new-chapters` at
   `* * * * *`, and its answers in `net._http_response` (kept six hours) are 200.
4. **Its secrets exist,** by name only: `NOTIFY_CRON_SECRET` and `EXPO_ACCESS_TOKEN` in
   `npx supabase secrets list` (Edge Function secrets belong to the project, so every
   function sees them), and `notify_new_chapters_secret` in Vault
   (`select name from vault.secrets`). Never print a value.
5. **The dashboard is on `dev`** with D06 committed and nothing uncommitted but this work,
   and no other session is editing either tree. (On 2026-12-02 D06 was live but not yet
   committed in either repository: ask the owner.)

If any is false, say which and stop.

## Owner tasks for this prompt

**1 · Your yes** (step 15), once, after the rehearsal: to both pushes, the deploy, and the
proofs' test series and throwaway viewer.

**2 · The real alert on your iPhone** (step 16) — *optional, a separate yes; about five
minutes.* Open Talebrim's development build, signed in to your own account (Metro:
`npx expo start --dev-client`). Profile → New chapter alerts → Notify me → Allow. Tell the
agent, then lock the phone. The alert arrives as Talebrim's.

## Part A — statistics

1. **Re-audit against D03 to D06 as built** (AGENTS.md, Decisions — 2026-12-02), and
   confirm before any SQL:
   - **live** is a row in `episodes_catalog`: series published, `publish_at` reached,
     current video ready;
   - **the main tag** is the first of `series_catalog.tags` (`tags -> 0 ->> 'id'`: active
     tags by `position`, then `sort` and `slug`), so a first tag turned off is skipped;
   - **the broadcast** (`20261202080350`): `realtime.send(<payload>, 'catalog_changed',
     'drama_catalog', true)`, the payload `{"series_ids", "episode_ids"}`, `series_ids`
     never empty, `episode_ids` null past 100 ids;
   - **`watch_progress`'s clock:** `created_at` the first write's time, `updated_at` every
     write's, both the server's;
   - **the pair key** `episodes_id_series_id_key`, `unique (id, series_id)`.

   Where the code and this page differ on a name, the code wins; report it.
2. **One migration file,** `<timestamp>_drama_stats_and_alerts.sql` (*proposed*), from
   `npx supabase migration new`, in D05's and D06's house style: a header on what it adds
   (nothing existing altered), `select set_config('lock_timeout', '5s', true);` first,
   functions `security definer` with `set search_path = ''` and schema-qualified names, a
   comment on every object, and a teardown block.
3. **`series_stats`** (§ 9.6): `series_id` primary key referencing `series` on delete
   cascade; `viewers_24h`, `viewers_7d`, `completions_7d`, `follows_total` (int, not
   null, default 0, never below 0); `rank_24h`, `rank_in_main_tag_24h` (int, nullable,
   above 0); `updated_at`. RLS: `anon` and `authenticated` select a row whose series is in
   `series_catalog` (`series_id in (select c.id from public.series_catalog c)`, which runs
   as the caller, who may read the view); nobody but `service_role` and the job writes.
   Grants: `select` to both, nothing else (the project hands new tables `ALL`, `TRUNCATE`
   included).
4. **`compute_series_stats()`** (§ 9.8) returns how many rows it wrote:
   - one row per series in `series_catalog` (upserted); every other series' row deleted in
     the same run;
   - `viewers_24h`, `viewers_7d`: distinct viewers with a `watch_progress` row for the
     series created in the last 24 hours or 7 days ("started an episode");
   - `completions_7d`: the series' `completed` rows updated in the last 7 days. A finished
     episode opened again that week counts in it, since `updated_at` moves on every write;
   - `follows_total`: its `follows` rows;
   - `rank_24h`: by `viewers_24h`, highest first, ties broken by `follows_total`, then
     `published_at` (newest first), then `id`, so no two series share a rank; null when
     `viewers_24h` is 0 (*proposed*: no viewers, no rank);
   - `rank_in_main_tag_24h`: the same order within the series' main tag; null without
     a tag or viewers;
   - aggregates only: no column ever holds a viewer's id.

   A week of `watch_progress` scanned once an hour is cheap at launch scale; add an
   index only if `EXPLAIN` of the hourly run shows the need (§ 1.3: measure first).
5. **Its job,** in the same file: `cron.schedule('compute-series-stats', '0 * * * *', …)`
   (name *proposed*; § 10.9) running `select public.compute_series_stats()`. pg_cron
   runs it as the role that scheduled it, which owns the function.

## Part B — the alert's state and steps

6. **`episode_alerts` and `series_alerts`** (§ 9.5), shaped like `chapter_alerts` and
   `book_alerts`:
   - `episode_alerts`: `episode_id` primary key; `series_id` not null, with the pair key
     `(episode_id, series_id)` to `episodes (id, series_id)`, cascading on delete and on
     update, so a row goes with its episode or series and follows an episode that moves;
     `found_at`; `sent_at`, empty until announced; an index on `series_id`;
   - `series_alerts`: `series_id` primary key referencing `series` on delete cascade;
     `last_sent_at` not null: when each series last alerted, which nothing reads as a cap
     (as `book_alerts` since 2026-09-30);
   - server only: RLS on, no policy, `revoke all … from anon, authenticated`.
7. **Backfill:** every episode in `episodes_catalog` goes in as found and sent, so the
   first run announces nothing old (none on 2026-12-02).
8. **`notify_find_new_episodes()`** returns how many it recorded: every episode in
   `episodes_catalog` without an `episode_alerts` row, on conflict do nothing, so two runs
   at once record each once. It reads the view, so "live" has one rule. Then, if it
   recorded any, it sends one broadcast of their ids and their series' (step 1's call and
   payload, `episode_ids` null past 100). The send sits alone in its own exception block
   that turns any error into a warning (D03's `broadcast_series_change()` design), so a
   failed broadcast never undoes the rows recorded or stops an alert. This is § 10.6's
   "Also": a scheduled episode going live is no database write, so no trigger sees it. The
   backfill's rows are never broadcast. An episode taken back and scheduled again isn't
   found twice, so its second going-live sends no message; the app's catch-up refresh
   covers it.
9. **`notify_due_series()`** returns `(series_id, title, episodes, tokens)` (*proposed*;
   today's `notify_due_books()` shape and `20260930130000`'s rule):
   - unsent: `episode_alerts` rows without `sent_at` whose episode is still in
     `episodes_catalog`; one taken down stays unsent until it is live again;
   - due: every series with unsent episodes, at once (§ 10.6: nothing waits);
   - `episodes`: `[{id, number, title}]` by number; `title` from `series_catalog`;
   - `tokens`: the distinct `push_tokens.token` of the series' followers (`follows`
     joined by `user_id`). `push_tokens` and `set_push_token()` are unchanged (§ 9.5).
10. **`notify_mark_episodes_sent(p_series_id, p_episode_ids, p_sent)`** (§ 9.8; the
    parameters copy today's step). It is named apart from today's `notify_mark_sent()`,
    which has the same argument types (uuid, uuid[], boolean) and keeps serving the
    reader's job until D35. It marks the named unsent episodes sent, and no other (one
    found meanwhile waits for the next run); `p_sent` true sets
    `series_alerts.last_sent_at = now()`; `p_sent` false (a series nobody follows) records
    no alert.
11. **Grants:** `compute_series_stats()` and the three steps to `service_role` only;
    revoke from `public`, `anon` and `authenticated` by name.

## Part C — the function and its schedule

12. **`supabase/functions/notify-new-episodes/index.ts`** (new), a copy of
    `notify-new-chapters` with only these changes:
    - kept as they are: the `x-notify-secret` check against `NOTIFY_CRON_SECRET` in
      constant time (403 otherwise; `POST` only, 405 otherwise), the project key, batches
      of 100, receipts after 15 minutes and tickets dropped after a day,
      `DeviceNotRegistered` removing the token, other errors counted by code and logged
      with the ticket or series id only, `priority: "high"`, `sound: "default"`;
    - `CHANNEL_ID = "episode-alerts"`, and the three new steps;
    - `data: { series_id, episode_id }` (*proposed* keys, read by D22), `episode_id`
      being the alert's lowest-numbered episode;
    - its report (*proposed* keys): `receipts_checked`, `found`, `series_due`,
      `series_sent`, `series_without_followers`, `series_failed`, `messages`,
      `tokens_removed`, `ticket_errors`, `receipt_errors`;
    - the words, plain, never telling the viewer to do something (design § 11.2), copy
      for the owner to review: one episode, "New episode of {series}", then "Episode
      {n}: {title}" or "Episode {n}"; consecutive numbers, "{count} new episodes of
      {series}", then "Episodes {first}–{last}"; otherwise "Episode {first} and {count
      − 1} more". The series title is as stored (the app formats titles, § 9.2), and on an
      iPhone only the viewer's own Show Previews setting hides it: flag both.
      `alertCopy()` stays exported and pure: run a scratch copy of it for each case.

    Both jobs read `push_tickets` until D35. A receipt handled twice changes nothing (a
    second delete of a token or a ticket deletes nothing), though both reports may
    count it. `npx deno check` must pass.
13. **Its config and its schedule:** a `[functions.notify-new-episodes]` entry with
    `verify_jwt = false` in `supabase/config.toml`, commented like its neighbours; and the
    second file's SQL, as `20260928130000` but every minute:
    `cron.schedule('notify-new-episodes', '* * * * *', …)`, an `net.http_post` to
    `/functions/v1/notify-new-episodes` whose `x-notify-secret` is read from Vault's
    `notify_new_chapters_secret` at each run, body `{}`, a 60-second timeout. The secret
    never appears in the file. Keep that SQL in the scratchpad until the deploy: `db push`
    pushes every file it finds.

## Part D — prove it

14. **`supabase/verify/drama_stats_and_alerts.sql`** (new; the name is *proposed*, as
    § 9.13 names none for this group), in D06's script's style: rolled back, callers
    impersonated: a guest, viewers A and B, a subscriber, an admin, `service_role` and the
    owner. **It holds with real rows present,** since it runs for years: it counts only
    its own ids, so it never asserts a returned total, "nothing unsent" or a `rank_24h`
    by number (its own series are compared with each other; the tag rank is exact within
    its own tag).
    - **Seeds,** as the owner: two published series sharing a main tag, a third in another
      tag, one whose first tag is off, a draft series; live, scheduled and not-ready
      episodes; follows; phones; and **progress rows with chosen times, the clock standing
      still** as `drama_rewards.sql` does it (`set_progress_clock()` replaced inside the
      rollback and put back), because the trigger overwrites both times for every role.

    It proves:
    - **stats:** every column from the seeded rows, a viewer counted once, the edges of 24
      hours and 7 days, ranks unique and in order with each tie-break, the tag rank within
      its tag (an inactive first tag skipped), null ranks without viewers; no row for a
      draft, and a series taken back to draft hidden at once and gone after the next run;
      the guest and viewers read, nobody but `service_role` writes (42501); exactly § 9.6's
      columns;
    - **the job's tables:** the guest, the viewers and the admin can neither read nor
      write them (42501);
    - **find:** a newly live episode found once and recorded unsent; never a draft series',
      scheduled or not-ready episode; and its broadcast: **mark the messages so far** (as
      `drama_catalog_rls.sql` does, since the seeds' own writes send too), call it, and
      count only the new ones on `drama_catalog`: one, naming the episode and its series (a
      real episode going live just then may join it); called again, none naming them;
      `episode_ids` null past 100. "none live" without today's `realtime.messages`
      partition, and in any case the body sends on that topic (`pg_proc.prosrc`);
    - **due:** a never-alerted series due at once, naming its followers' phones and
      never anyone else's, episodes by number; still due a minute after an alert; not due
      once sent; an unsent episode taken down not named, and named again when it returns;
    - **mark sent:** only the episodes named; `p_sent` true sets `last_sent_at`, false
      doesn't;
    - **the keys:** deleting an episode or a series takes its rows along, and an episode
      moved to another series takes its alert row with it;
    - **access:** the four functions executable by `service_role` only, `PUBLIC` holding
      none, all `security definer` with an empty `search_path`;
    - **the jobs:** `notify-new-episodes` every minute and `compute-series-stats` hourly,
      both as `postgres`; `notify-new-chapters` still every minute, and the legacy
      `notify_mark_sent(uuid, uuid[], boolean)` still writing `chapter_alerts`
      (`pg_proc.prosrc`; its own script proves the rest).
15. **Rehearse, break, push.** Rehearse as D06 did, once per script, since the CLI prints
    only the last result set: `begin;`, both files' SQL, one script, `rollback;`, with
    `npx supabase db query --linked -f <file>` (in Git Bash, `cygpath -m` paths). Every
    check passes, the eleven existing scripts pass over it, and nothing stays. Then broken
    copies, each of which must fail the script: a sent episode due again; a non-follower's
    phone named; a draft series' or a scheduled episode found; no broadcast; every unsent
    episode marked, not only those named; a draft's stats readable; a step executable by
    `authenticated`; shared ranks; a viewer counted twice. Show the owner, and with their
    one yes, in this order:
    1. `npx supabase db push --dry-run`, then `npx supabase db push --yes` (the first file);
    2. `npx supabase functions deploy notify-new-episodes --no-verify-jwt --use-api
       --project-ref fwjrdzzdtshbqrfkgivd`;
    3. step 16's calls to the function;
    4. the second file, `<timestamp>_drama_notify_new_episodes_schedule.sql` (*proposed*),
       from `npx supabase migration new`, pushed the same way.

    If a push stops part-way, stop: an applied file is history, so fix forward. Then the
    verify script live.
16. **Proofs,** from a scratch script as D06's (the `.env` read in-process, nothing
    printed), on test series it creates with the secret key and removes, with a throwaway
    viewer made through Clerk's Backend API (`talebrim.d07.t1+clerk_test@example.com`;
    check first that the instance is the development one) and fresh tokens checked locally:
    - **the function:** no secret, 403; a wrong one, 403. The calls that carry the real
      secret go through pg_net inside the database, which reads it from Vault, so it is
      never in a script or on screen: `net.http_get(…)`, 405; `net.http_post(…)`, 200 and
      the report (read by request id from `net._http_response`).
    - **end to end:** series 1 published, its episode 1 scheduled three minutes ahead
      with a ready test video row. The viewer saves the series (their own `follows` row,
      through PostgREST) and registers a test token, `set_push_token(…, true, 'ios')`:
      a well-formed Expo token for no real phone. At episode 1's time the next run
      reports `found` 1, `series_due` 1, `series_sent` 1 (both jobs' answers share
      `net._http_response`: ours has `series_due`, the legacy's `books_due`); Expo answers
      the test token with a ticket error (`DeviceNotRegistered` expected; record what it
      says) and the token is removed; the episode is marked sent and `last_sent_at` set.
      A Realtime client in the script, joined to the private `drama_catalog` topic with
      the viewer's token, receives the job's message naming it. The client gets a fresh
      token every 30 seconds (`realtime.setAuth()`), since the channel closes when its
      60-second token ends; being connected also makes Realtime create the day's
      partition; and the test's own writes send messages too, so only the one that comes
      after the scheduled minute, with nothing written, is the job's. With the token
      registered again, episodes 2 and 3 go live in one minute: the next run sends one
      message for both, with no wait.
    - **the real alert, on the owner's iPhone** (optional, the separate yes; phone checks
      are iPhone first, Android's in D32a): series 2 is published, the proof adds a
      `follows` row for the account whose `push_tokens` row the iPhone just made (secret
      key, never printed, removed afterwards), and an episode goes live. Within about a
      minute the iPhone shows "New episode of {series}" with a sound, as Talebrim; Expo's
      ticket and, 15 minutes on, its receipt are `ok`. A tap opens the app and nothing
      more: the read-and-listen app reads only `book_id` (`src/lib/alerts.ts`). D22 builds
      the tap.
    - **statistics:** the viewer writes a progress row; `compute_series_stats()` called
      with the secret key; each test series has its row, the publishable key reads it
      (`GET /rest/v1/series_stats`), a viewer's write is refused, and a series taken back
      to draft leaves the guest's list. The next hourly run succeeds
      (`cron.job_run_details`), the test series gone by then.
    - **the legacy job** answered 200 every minute throughout.
    - **clean up:** the viewer's `push_tokens` row if any, the owner's `follows` row, the
      test series (their episodes, alerts, stats, follows and progress go with them), then
      their `video_assets`, then the Clerk user through Clerk's Backend API (not
      `delete-account`, which also calls RevenueCat and PostHog). Check that nothing
      remains.
17. **Types, gates, every script.** Before the first push, run both type generators into
    the scratchpad and diff each against its committed `src/types/database.ts` (the
    baseline). After it, regenerate both: additions only (§ 9.14). The dashboard's
    `npm run typecheck`, `npm run lint` (0 errors, its 4 known warnings) and
    `npm run build`; the app's `typecheck`, `lint` and `test` (648 tests in 40 suites).
    Then every verify script live, with its count: this one and the eleven of STOP item 2.

## Record it

- **The app's AGENTS.md:** a Decisions entry, "D07 as built": the objects, jobs and
  function; the proposed names and what the review settled; the checks and their counts;
  the proofs, and what the iPhone showed, or that it wasn't run. And a row for
  `notify-new-episodes` in the Edge Functions table.
- **The dashboard's AGENTS.md:** a bullet in "The micro-drama conversion", as D04's to
  D06's: the tables, the job and its schedule, the shared secret, the deploy command,
  how to check it (`cron.job_run_details`, `net._http_response`) and stop it
  (`select cron.unschedule('notify-new-episodes');`), the channel id D22 must create,
  the Vault entry D35 must keep, and the verify command.
- **The report** ends with § Owner reminders' open items, one line each. Commit only if
  the owner asks, with Conventional Commits subjects (the owner's standing request,
  2026-12-02).

Do not:
- change or redeploy `notify-new-chapters`, its schedule, its three steps,
  `chapter_alerts` or `book_alerts`: they serve the read-and-listen app until D35.
- create a second `notify_mark_sent`, or change `push_tokens`, `set_push_token()` or
  `push_tickets`.
- add a trigger on `series` or `episodes` for alerts: publishing must never wait on, or
  fail because of, an alert.
- hold an alert back, send to anyone who doesn't follow the series, or send anything
  promotional.
- log a token, an account id or an alert's words: counts, codes and ids of tickets and
  series only.
- apply § 12.2's thresholds or show statistics anywhere: that is v1.1's.
- put a secret in a file, a script or a migration, or print one.
- build anything in the app (D22), or check Android on a phone (D32a).

Sources: architecture § 1.3, § 5.2, § 8.3, § 8.6, § 8.9, § 9.2, § 9.5, § 9.6, § 9.8,
§ 9.9, § 9.10, § 9.12, § 9.13, § 9.14, § 10.6, § 10.9, § 10.10, § 12.1, § 12.2, § 12.3,
§ 17; design § 11.2, § 12.1 (item 24); AGENTS.md (the guest rule; Edge Functions; The
iPhone; Decisions — 2026-12-02, "D03 as built" to "D06 as built" and "The iPhone's
development build"); the dashboard's migrations `20260928120000`, `20260928130000`,
`20260930130000`, `20261006190000`, `20261202080338` and `20261202080350`,
`supabase/functions/notify-new-chapters/index.ts` and
`supabase/verify/new_chapter_alerts_rls.sql`, `drama_catalog_rls.sql` and
`drama_rewards.sql`; its AGENTS.md, Data Model Notes ("New-chapter alerts belong to the
mobile app too"); the app's `src/lib/push.ts` and `src/lib/alerts.ts`, and
expo-notifications 57.0.26's Android source; `docs/AGENTS-READER-V1.md`, Decisions —
2026-09-28 ("New-chapter alerts as built"), 2026-09-30 ("Alerts go out right away",
"Alerts arrived but didn't pop up"), 2026-10-06 ("Alerts in Expo Go on the iPhone", "The
alert's platform label and sound") and Data Contract, "Live catalog updates". Public
pages read on 2026-12-02: Expo's Sending notifications,
https://docs.expo.dev/push-notifications/sending-notifications/ , and its FAQ,
https://docs.expo.dev/push-notifications/faq/ ; Supabase's Edge Function limits,
https://supabase.com/docs/guides/functions/limits , pg_net,
https://supabase.com/docs/guides/database/extensions/pg_net , and Cron,
https://supabase.com/docs/guides/cron . Not re-read: Realtime Broadcast,
https://supabase.com/docs/guides/realtime/broadcast .
