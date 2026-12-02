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
> decision of 2026-12-02: the iPhone first, Android in D32a. Review it against the code
> and AGENTS.md before building ("Review prompt D07 against the code and AGENTS.md, and
> revise it."), then stop.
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
> - **A burst is bundled: at most one push per series in any 2 hours** (§ 12.3). It
>   brings back a cap the chapters' job dropped on 2026-09-30 ("Alerts go out right
>   away"), because a drama season can go live dozens of episodes at once. The first
>   episode still goes out within about a minute; the rest wait and go together.
>   *(Flip: no cap, as for chapters today.)*
> - **Android gets a new channel for episodes, `episode-alerts`** (*proposed*; § 10.6
>   says "Android's new-episodes channel", § 8.3 "new channel"). D22 creates it in the
>   app; until then an Android phone shows the alert on Firebase's default channel.
>   *(Flip: keep `chapter-alerts`, renamed by D22.)*
> - **A tap opens the alert's first new episode,** its lowest number. *(Flip: the
>   newest.)*
> - **The new job reuses the shared secret,** `NOTIFY_CRON_SECRET` and Vault's
>   `notify_new_chapters_secret` (§ 10.10: "today's"), so there is nothing new to set;
>   D35 must keep the Vault entry when it removes the old job. *(Flip: a second secret,
>   `notify_new_episodes_secret` (*proposed*), with the owner's yes.)*
> - **The function is an adapted copy of `notify-new-chapters`,** not a shared module,
>   so the legacy job is never redeployed and the copy goes at D35 (AGENTS.md:
>   duplicate twice, extract on the third use). *(Flip: a `_shared` module for both.)*
> - **`series_stats` counts signed-in viewers only** (a guest's progress stays on the
>   phone, § 8.6) **and keeps plain ranks;** § 12.2's thresholds are applied by the
>   v1.1 screens that show them. *(Flip: blank a rank below its threshold in the job.)*
> - **A series' stats are readable only while it is published** (the policy asks
>   `series_catalog`), so a series taken back to draft leaves them at once. *(Flip:
>   every row readable, with the job removing a draft's within the hour.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D06 is built** and its verify script passes; D03's `series_catalog`,
   `episodes_catalog`, catalogue broadcast and Realtime topic, and D04's `follows` and
   `watch_progress` exist.
2. **Today's alert job is healthy:** `cron.job` lists `notify-new-chapters` at
   `* * * * *`, and its recent answers in `net._http_response` are 200.
3. **Its secrets exist,** by name only: `NOTIFY_CRON_SECRET` and `EXPO_ACCESS_TOKEN` in
   `npx supabase secrets list` (Edge Function secrets belong to the project, so every
   function sees them), and `notify_new_chapters_secret` in Vault
   (`select name from vault.secrets`). Never print a value.
4. **The dashboard is on `dev`** with nothing uncommitted but this work, and no other
   session is editing either tree.
5. **The owner says yes** to each migration after seeing it and its dry run, to the
   deploy, and to the proofs' test series and throwaway reader. The real alert on the
   owner's iPhone (step 16) is a separate yes.

If any is false, say which and stop.

**Owner tasks for this prompt:** only for the optional real alert (step 16): the
owner's iPhone with the app running in Expo Go (Metro started with
`npx expo start --go`), signed in to the owner's own account with New chapter alerts on,
as on 2026-10-06 (`docs/AGENTS-READER-V1.md`, where D02 moves today's AGENTS.md:
Decisions — 2026-10-06, "Alerts in Expo Go on the iPhone"). Expo Go's push token needs
no development build; the alert arrives under Expo Go's name. About five minutes.

## Part A — statistics

1. **Re-audit against D03–D06 as built:** the views' rule for "live" (series published,
   `publish_at` reached, current video ready); `series_tags.position` (the first tag is
   the main one, § 9.2); D03's Realtime topic, event name and payload rule
   (`{ series_ids, episode_ids }`, § 9.12) and how its trigger calls `realtime.send()`;
   `watch_progress`'s `created_at`, `updated_at` and `completed`. Their code wins on
   names.
2. **One migration file,** `<timestamp>_drama_stats_and_alerts.sql` (*proposed*), in the
   house style of `20260928120000_new_chapter_alerts.sql`: a header on what it adds
   (nothing existing altered); functions `security definer` with `set search_path = ''`;
   a comment on every object; a teardown block.
3. **`series_stats`** (§ 9.6): `series_id` primary key referencing `series` on delete
   cascade; `viewers_24h`, `viewers_7d`, `completions_7d`, `follows_total` (int, not
   null, default 0); `rank_24h`, `rank_in_main_tag_24h` (int, nullable); `updated_at`.
   RLS: `anon` and `authenticated` read a row while its series is in `series_catalog`;
   nobody but `service_role` and the job writes. Grants: `select` to `anon` and
   `authenticated`, nothing else (the project hands new tables `ALL`).
4. **`compute_series_stats()`** (§ 9.8) returns the rows it wrote:
   - one row per series in `series_catalog`; every other series' row deleted in the
     same run;
   - `viewers_24h`, `viewers_7d`: distinct viewers with a `watch_progress` row for the
     series created in the last 24 hours or 7 days ("started an episode");
   - `completions_7d`: the series' `completed` rows updated in the last 7 days;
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
   `book_alerts`: `episode_alerts` (`episode_id` primary key referencing `episodes`,
   `series_id` referencing `series`, both on delete cascade; `found_at`; `sent_at`,
   empty until announced) with an index on `series_id`; `series_alerts` (`series_id`
   primary key, on delete cascade; `last_sent_at` not null). Server only: RLS on, no
   policy, `revoke all … from anon, authenticated`.
7. **Backfill:** every episode in `episodes_catalog` goes in as found and sent, so the
   first run announces nothing old.
8. **`notify_find_new_episodes()`** returns how many it recorded: every episode in
   `episodes_catalog` without an `episode_alerts` row. It reads the view, so "live" has
   one rule. Then it broadcasts the ids it recorded, and their series' ids, on D03's
   topic with D03's event and payload. The send sits alone in its own exception block
   that turns any error into a warning (today's `broadcast_catalog_change()` design),
   so a failed broadcast never undoes the rows recorded or stops an alert. This is
   § 10.6's "Also": a scheduled episode going live is no database write, so no trigger
   sees it. The backfill's rows are never broadcast.
9. **`notify_due_series()`** returns `(series_id, title, episodes, tokens)` (*proposed*;
   today's `notify_due_books()` shape):
   - unsent: `episode_alerts` rows without `sent_at` whose episode is still in
     `episodes_catalog`;
   - due: a series with unsent episodes whose `series_alerts.last_sent_at` is empty or
     at least 2 hours old (§ 12.3); held episodes go in the next alert, never dropped;
   - `episodes`: `[{id, number, title}]` by number; `title` from `series_catalog`;
   - `tokens`: the distinct `push_tokens.token` of the series' followers (`follows`
     joined by `user_id`). `push_tokens` and `set_push_token()` are unchanged (§ 9.5).
10. **`notify_mark_episodes_sent(p_series_id, p_episode_ids, p_sent)`** (§ 9.8; the
    parameters copy today's step). It is named apart from today's `notify_mark_sent()`,
    which has the same argument types (uuid, uuid[], boolean) and keeps serving the
    reader's job until D35: created under the old name, it would replace the live
    function. It marks the named unsent episodes sent; `p_sent` true sets
    `series_alerts.last_sent_at = now()`; `p_sent` false (a series nobody follows)
    starts no 2-hour window.
11. **Grants:** `compute_series_stats()` and the three steps to `service_role` only;
    revoke from `public`, `anon` and `authenticated`.

## Part C — the function and its schedule

12. **`supabase/functions/notify-new-episodes/index.ts`** (new), a copy of
    `notify-new-chapters` with only these changes:
    - kept as they are: the `x-notify-secret` check against `NOTIFY_CRON_SECRET` in
      constant time (403 otherwise; `POST` only), the project key, batches of 100,
      receipts after 15 minutes and dropped after a day, `DeviceNotRegistered` removing
      the token, other errors counted by code and logged with the ticket id only,
      `priority: "high"`, `sound: "default"`;
    - `CHANNEL_ID = "episode-alerts"` (the call above), and the three new steps;
    - `data: { series_id, episode_id }` (*proposed* keys, read by D22), `episode_id`
      being the alert's lowest-numbered episode;
    - its report (*proposed* keys): `receipts_checked`, `found`, `series_due`,
      `series_sent`, `series_without_followers`, `series_failed`, `messages`,
      `tokens_removed`, `ticket_errors`, `receipt_errors`;
    - the words, plain, never telling the viewer to do something (design § 11.2), copy
      for the owner to review: one episode, "New episode of {series}", then "Episode
      {n}: {title}" or "Episode {n}"; consecutive numbers, "{count} new episodes of
      {series}", then "Episodes {first}–{last}"; otherwise "Episode {first} and {count
      − 1} more". The series title is as stored (the app formats titles, § 9.2): flag
      it for the owner.

    Both jobs read `push_tickets` until D35. A receipt handled twice changes nothing (a
    second delete of a token or a ticket deletes nothing), though both reports may
    count it. `deno check` must pass.
13. **Deploy and schedule,** each with the owner's yes: a `[functions.notify-new-episodes]`
    entry with `verify_jwt = false` in `supabase/config.toml`, commented like its
    neighbours; `npx supabase functions deploy notify-new-episodes --no-verify-jwt
    --use-api --project-ref fwjrdzzdtshbqrfkgivd`; then the second file,
    `<timestamp>_notify_new_episodes_schedule.sql` (*proposed*), as `20260928130000`
    but every minute: `cron.schedule('notify-new-episodes', '* * * * *', …)`, an
    `net.http_post` to `/functions/v1/notify-new-episodes` whose `x-notify-secret` is
    read from Vault's `notify_new_chapters_secret` at each run, body `{}`, a 60-second
    timeout. The secret never appears in the file.

## Part D — prove it

14. **`supabase/verify/drama_stats_and_alerts.sql`** (new; the name is *proposed*, as
    § 9.13 names none for this group), in the style of `new_chapter_alerts_rls.sql`:
    rolled back, callers impersonated: a guest, viewers A and B, a subscriber, an
    admin, `service_role` and the owner. It seeds its own data as the owner (two
    published series sharing a main tag, a third in another tag, a draft series; live,
    scheduled and not-ready episodes; follows; phones; progress rows with chosen
    `created_at` and `updated_at`) and proves:
    - **stats:** every column from the seeded rows, a viewer counted once, ranks unique
      and in order, the tag rank within its tag, null ranks without viewers; no row for
      a draft, and a series taken back to draft hidden at once and gone after the next
      run; the guest and viewers read, nobody but `service_role` writes (42501); no
      column holds a viewer's id;
    - **the job's tables:** the guest, the viewers and the admin can neither read nor
      write them (42501);
    - **find:** nothing unsent after the backfill; a newly live episode found once,
      with a `realtime.messages` row on D03's topic naming it, visible inside the
      transaction when today's partition exists (Realtime makes a day's partition only
      when a client connects; without one the check reports "no partition today", as
      the archive reports "none live"), and in any case the step's body sends on D03's
      topic (`pg_proc.prosrc`); never a draft series', scheduled or not-ready episode;
    - **due:** a never-alerted series due at once, naming its followers' phones and
      never anyone else's, episodes by number; held within 2 hours of an alert; due
      again at exactly 2 hours with the held and new episodes in one list;
    - **mark sent:** `p_sent` true sets `last_sent_at`, false doesn't;
    - **access:** the four functions executable by `service_role` only, `PUBLIC` holding
      none, all `security definer` with an empty `search_path`;
    - **the jobs:** `notify-new-episodes` every minute and `compute-series-stats`
      hourly; `notify-new-chapters` still every minute, and the legacy
      `notify_mark_sent(uuid, uuid[], boolean)` still writing `chapter_alerts`.
15. **Dry run, broken copies, push.** Run the first migration and every verify script
    inside a transaction made to fail on purpose. Then broken copies, each of which must
    fail the script: no 2-hour hold; a non-follower's phone named; a draft series' or a
    scheduled episode found; no broadcast; a draft's stats readable; a step executable
    by `authenticated`; shared ranks. Show the owner, and push only with their yes; the
    schedule waits for the deploy (step 13).
16. **HTTP proofs,** with the owner's yes, on test series the proof creates with the
    secret key and removes, with a throwaway reader made through Clerk's Backend API
    (`talebrim.d07.t1+clerk_test@example.com`):
    - **the function:** no secret, 403; a wrong one, 403; `GET` with it, 405; `POST`
      with it, 200 and the report.
    - **end to end:** series 1 published, its episode 1 scheduled three minutes ahead
      with a ready test video row. The reader saves the series (their own `follows` row,
      through PostgREST) and registers a test token, `set_push_token(…, true, 'ios')`:
      a well-formed Expo token for no real phone. At episode 1's time the next run
      reports `found` 1, `series_due` 1, `series_sent` 1; Expo answers the test token
      with a ticket error (`DeviceNotRegistered` expected; record what it says) and the
      token is removed; the episode is marked sent and `last_sent_at` set; a Realtime
      client in the proof script, joined to D03's private topic with the reader's
      token, receives the broadcast naming it (a connected client is also what makes
      Realtime create the day's partition: `docs/AGENTS-READER-V1.md`, Data Contract,
      "Live catalog updates"). Episodes 2 and 3 then go live: the next run finds 2 and
      holds them (`series_due` 0). With
      `last_sent_at` moved back two hours (proof only) and the token registered again,
      the next run sends one message naming both.
    - **the real alert, on the owner's iPhone** (optional, the separate yes; phone checks
      are iPhone first, Android's in D32a): series 2, never alerted, is published, the
      proof adds a `follows` row for the owner's account (secret key, removed
      afterwards), and an episode goes live. Within about a minute the iPhone shows "New
      episode of {series}" with a sound, under Expo Go's name; Expo's ticket is `ok`. A
      tap opens the app and nothing more: the read-and-listen app reads only `book_id`
      (`src/lib/alerts.ts`). D22 builds the tap; D32a checks Android's channel.
    - **statistics:** the next hourly run succeeded (`cron.job_run_details` for
      `compute-series-stats`); each test series has a row; the publishable key reads it
      (`GET /rest/v1/series_stats`); a viewer's write is refused.
    - **the legacy job** answered 200 every minute throughout.
    - **clean up:** the `follows` rows (D08 adds them to `delete-account`), the tokens
      released, the reader through `delete-account`, the test series (episodes before
      their `video_assets` rows: `episodes.video_asset_id` restricts), the test token's
      `push_tickets`; the catalogue fingerprinted before and after. Read keys in-process
      and never print one.
17. **Types, gates, every script.** Regenerate `src/types/database.ts` in both
    repositories: additions only (§ 9.14). `deno check`; the dashboard's
    `npm run typecheck`, `npm run lint` (0 errors; its known warnings) and
    `npm run build`. Every existing verify script, unchanged: the six of § 9.13 and
    D03–D06's.

## Record it

- **The app's AGENTS.md:** a Decisions entry, "D07 as built": the objects, jobs and
  function; the proposed names and what the review settled; the checks and their counts;
  the HTTP proofs, and what the iPhone showed, or that it wasn't run.
- **The dashboard's AGENTS.md,** Data Model Notes, written like the "New-chapter alerts"
  entry: the tables, the job and its schedule, the shared secret, the deploy command,
  how to check it (`cron.job_run_details`, `net._http_response`) and stop it
  (`select cron.unschedule('notify-new-episodes');`), the channel id D22 must create,
  and the Vault entry D35 must keep.
- **The report** ends with § Owner reminders' open items, one line each. Commit only if
  the owner asks.

Do not:
- change or redeploy `notify-new-chapters`, its schedule, its three steps,
  `chapter_alerts` or `book_alerts`: they serve the read-and-listen app until D35.
- create a second `notify_mark_sent`, or change `push_tokens`, `set_push_token()` or
  `push_tickets`.
- add a trigger on `series` or `episodes` for alerts: publishing must never wait on, or
  fail because of, an alert.
- send to anyone who doesn't follow the series, or anything promotional.
- log a token, an account id or an alert's words: counts and codes only.
- apply § 12.2's thresholds or show statistics anywhere: that is v1.1's.
- put a secret in a file or a migration, or print one.
- build anything in the app (D22), or check Android on a phone (D32a).

Sources: architecture § 1.3, § 5.2, § 8.3, § 8.6, § 8.9, § 9.2, § 9.5, § 9.6, § 9.8,
§ 9.9, § 9.10, § 9.12, § 9.13, § 9.14, § 10.6, § 10.9, § 10.10, § 12.1, § 12.2, § 12.3,
§ 17; design § 10.14, § 11.2, § 12.1 (item 24); the dashboard's migrations
`20260923000002`, `20260928120000`, `20260928130000` and `20260930130000`,
`supabase/functions/notify-new-chapters/index.ts` and
`supabase/verify/new_chapter_alerts_rls.sql`; its AGENTS.md, Data Model Notes
("New-chapter alerts belong to the mobile app too"); `docs/AGENTS-READER-V1.md`,
Decisions — 2026-09-28 ("New-chapter alerts as built"), 2026-09-30 ("Alerts go out right
away", "Alerts arrived but didn't pop up") and 2026-10-06 ("Alerts in Expo Go on the
iPhone", "The alert's platform label and sound"); Expo's Sending notifications,
https://docs.expo.dev/push-notifications/sending-notifications/ ; Supabase Cron,
https://supabase.com/docs/guides/cron ; pg_net,
https://supabase.com/docs/guides/database/extensions/pg_net ; Realtime Broadcast,
https://supabase.com/docs/guides/realtime/broadcast .
