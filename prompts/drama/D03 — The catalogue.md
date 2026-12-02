Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D03 — Database: the catalogue

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 1.3, § 6.5–§ 6.8, § 8.6, § 8.9, § 9.1–§ 9.14,
> § 12.2, § 14.5, § 17 stage 1, as corrected that day after the video audit), the
> dashboard's migrations and verify scripts, and the code on the `ios` branch that day.
> **Reviewed 2026-12-02**, after D02, against both repositories, the live database and
> AGENTS.md ("Review prompt D03 against the code and AGENTS.md, and revise it."). Checked
> then: none of the objects this page creates exists yet (no `series`, `episodes`,
> `video_assets`, `tags`, `series_tags` or `app_config`, no `series_catalog`,
> `episodes_catalog`, `reader_config()`, `broadcast_series_change()` or
> `set_episode_access()`, no `posters` or `captions` bucket); the history matches (26
> migrations, local and remote, the last `20261006190100`); the six verify scripts pass
> live with § 9.13's counts; the database is PostgreSQL 17.6. Two findings changed the
> page: the generated types already drift from their committed files before any new
> migration (Part C, step 12), and `realtime.messages` had no partition for today, so a
> broadcast sent with nobody connected is lost (step 9, Part B and Part D). Next:
> "Implement prompt D03."
>
> **Kind: new build work, database only.** One migration group in the dashboard
> repository, its verify script and its HTTP proofs. No app code (D17 reads these objects),
> no dashboard screen (D11, D12), nothing on a phone. One legacy table changes, additively:
> `activity_log` gains two nullable columns (§ 9.5).
>
> **Why first in stage 1.** Every later group points at `series` and `episodes`: progress,
> follows and likes (D04), unlocks (D05), alerts and statistics (D07), comments (D08). It
> also builds the two views that are the only way viewers and guests read the catalogue
> (§ 9.7; AGENTS.md's rule 3).
>
> **The calls the owner may flip:**
> - **`reader_config()` returns one JSON object;** later groups replace its body to add
>   keys, keeping the signature. *(Flip: `returns table`, which then needs a drop and a
>   create at every group, briefly breaking a live caller.)*
> - **`activity_log` gains `series_id` and `episode_id`** (§ 9.5), a change to a table the
>   dashboard owns, like `books.published_at` before it, so D11 and D12 can name what an
>   entry changed. *(Flip: keep naming the series in the message only.)*
> - **A tag turned off (`is_active` false) leaves every series' `tags` in the view at
>   once,** not only the dashboard's picker (D11 asks which). *(Flip: viewers keep seeing it
>   on the series that already carry it.)*
> - **`production_type` stays out of the views** until the content question is answered
>   (§ 20 item 1). *(Flip: show it now.)*
> - **The broadcast fires whenever a video changes what `episodes_catalog` shows:** it
>   becomes ready, stops being ready (D09's repair of a video Cloudflare no longer has),
>   or its captions, duration or thumbnail change, since captions arrive after "ready"
>   (§ 6.5 step 5); § 9.9 names only "becomes ready". *(Flip: § 9.9's wording.)*
> - **`episodes` gains `unique (id, series_id)`,** so D04 and D05 check each copied
>   `series_id` with a foreign key. *(Flip: trust the copies.)*
> - **Admins read and update `app_config`'s one row but never insert or delete one,** and
>   **a tag in use can't be deleted** (turn it off instead). *(Flip: § 9.10's "all", and a
>   cascade from `tags` that silently takes a tag off every series.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D02 is done:** the app's AGENTS.md is the micro-drama one (its "Data — who writes
   what, and migrations" section holds the discipline used here; D02's commits are `7c6c3b8`
   in the app and `5b02af5` in the dashboard), and the dashboard's has "The micro-drama
   conversion".
2. **The history matches the database:** `npx supabase migration list --linked`
   (dashboard, on `dev`, nothing uncommitted but this work) shows local and remote alike,
   26 migrations, the last being `20261006190100_books_published_at.sql` (D01, Part B).
   The pooler sometimes refuses a first connection (`ECONNRESET`): run the call again
   before concluding anything.
3. **The six existing verify scripts pass live now,** with § 9.13's counts:
   `reader_tables_rls` 47, `new_chapter_alerts_rls` 67, `audio_read_policy` 27,
   `entitlements_rls` 31, `locked_text_rls` 29, `books_published_at` 31 (`npx supabase db
   query --linked -f supabase/verify/<name>.sql`; the report's `result` column says `PASS`
   or `FAIL` for each check). Never run `verify/v2/`: it fails by design.
4. **The owner has given the two catalogue defaults** (Owner tasks, 1). They are the
   owner's numbers: the agent never picks them.

If any is false, say which and stop.

## Owner tasks for this prompt

**1 · Two catalogue defaults** (tell the agent) — *blocks the `app_config` row; a minute.*
`default_free_episodes`, how many episodes a new series starts with free (§ 11.12: "the
first 10–12"; recommended 10); `default_coins_per_episode`, a new series' coins per episode
(§ 11.8 names DramaBox's roughly 20-coin episode, and § 4.3, § 11.5 and § 11.7 use 20 in
their examples; recommended 20). They are counts, never prices (rule 6); D13's App
settings changes them later, and each series sets its own in D11. "Recommended for both"
is a complete answer.

**2 · Your yes before the push** (step 11), as for every migration, naming the two new
`activity_log` columns: a change to a table the live dashboard owns.

## Part A — the migration (dashboard repository)

1. **Read the models first** and copy their style (a header on what, why and "ADDITIVE";
   a comment on every object; a commented teardown): `20260916000001`
   (`set_updated_at()`, the `maturity` and `book_status` enums), `20260916000004`
   (`covers`), `20260923000001` (`reader_settings()`), `20260923000002` (the broadcast),
   `20260923121634` (grants, policies), `20261002130000` (views run as their owner) and
   `20261006190100` (`set_published_at()`; a view replaced, its options restated).
2. **Four files,** made in order with `npx supabase migration new <name>`:
   `drama_catalog_tables`, `drama_catalog_views`, `drama_catalog_storage`,
   `drama_catalog_broadcast` (*proposed*). Each starts with `select
   set_config('lock_timeout', '5s', true);`. None touches a legacy view, function, bucket,
   trigger or the `catalog` topic, and no legacy table but `activity_log` (step 3).
3. **The tables** (§ 9.2), in `drama_catalog_tables`. Columns are `not null` unless
   marked nullable; ids `uuid primary key default gen_random_uuid()`; `created_at` and
   `updated_at` `timestamptz not null default now()`.
   - **`series`:** `slug text unique` (`^[a-z0-9]+(-[a-z0-9]+)*$`); `title text`;
     `logline text` nullable, at most 120 characters; `synopsis text` nullable; `maturity
     public.maturity default 'mature_17'`, `status public.book_status default 'draft'` (the
     existing enums, so "Mature 18+" stays one rule); `poster_path text`, `poster_width
     int`, `poster_height int`, nullable; `coins_per_episode int` above 0 and
     `free_episode_count int` at least 0, **with no column default** (D11's create action
     copies `app_config`'s defaults in, § 9.2); `release_status text default 'ongoing'`
     (`ongoing`, `complete`); `original_language text` nullable, BCP 47
     (`^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$`); `is_dubbed boolean default false`;
     `audio_language text` nullable, the same check (the language spoken when dubbed; none
     means `original_language`; generated captions need it, § 9.2);
     `production_type text` nullable (`live_action`, `animation`, `ai`); `feature_rank int`
     nullable; `published_at timestamptz` nullable; timestamps. Index `(status)`.
   - **`video_assets`** (before `episodes`): `provider text` (`cloudflare_stream`, `mux`);
     `provider_asset_id text`, unique with `provider`; `provider_playback_id text`
     nullable; `status text default 'uploading'` (`uploading`, `processing`, `ready`,
     `error`); `error_reason text` nullable; `duration_seconds numeric` nullable, at least
     0; `size_bytes bigint` nullable, at least 0 (the uploaded file's size, from the
     webhook); `width int`, `height int` nullable; `caption_languages text[] default
     '{}'`; `download_status text default 'none'` (`none`, `processing`, `ready`,
     `error`); `thumbnail_seconds numeric default 1`, at least 0; `delete_after
     timestamptz` nullable; `created_by text` nullable (an admin's Clerk id); timestamps.
   - **`episodes`:** `series_id uuid` → `series` on delete cascade; `number int` above 0,
     unique with `series_id`; `title text` nullable; `access text` (`free`, `locked`)
     **with no column default**, so a missing value reaches step 4's trigger as null;
     `publish_at timestamptz` nullable (none: draft; past: live; future: scheduled);
     `video_asset_id uuid` nullable → `video_assets` on delete restrict;
     `pending_video_asset_id uuid` nullable → `video_assets` on delete set null (*this
     page's choice*: an abandoned upload can be cleaned up); timestamps. Plus `unique (id,
     series_id)` (`episodes_id_series_id_key`) and an index on each video column.
   - **`tags`:** `slug text unique` (`^[a-z0-9]+([_-][a-z0-9]+)*$`, so today's
     `dark_romance` fits); `label text`; `kind text` (`genre`, `trope`); `sort int default
     0`; `is_active boolean default true`; timestamps.
   - **`series_tags`:** `series_id uuid` → `series` on delete cascade; `tag_id uuid` →
     `tags` with no cascade; `position int` at least 0 (the lowest is the main tag); primary
     key `(series_id, tag_id)`; index `(tag_id)`. No unique position (D11 upserts the
     chosen rows, then deletes the rest).
   - **`app_config`:** `id int primary key default 1 check (id = 1)` and only the
     catalogue's keys of § 9.2. The migration inserts the one row:

     | Column | Type | Value |
     | --- | --- | --- |
     | `default_free_episodes`, `default_coins_per_episode` | `int`, at least 0 / above 0 | the owner's (task 1) |
     | `poster_cdn_domain` | `text` | `https://fwjrdzzdtshbqrfkgivd.supabase.co`, as `app_settings.public_cdn_domain` |
     | `min_supported_app_version` | `text` nullable, `^\d+\.\d+\.\d+$` | null |
     | `social_proof` | `jsonb`, an object | § 12.2's starting values, keys *proposed*: `{"like_count_min": 1, "comment_count_min": 1, "new_label_days": 14, "rising_top_percent": 10, "rising_min_viewers_24h": 200, "top_in_tag_min_series": 20}` |
     | `updated_at` | `timestamptz` | `now()` |

     Later groups add theirs, each with a default: D05 `rest_of_series_discount_pct`,
     `earned_coin_expiry_days`; D06 `daily_reward_ladder`, `streak_saver_per_week`,
     `wait_unlock_enabled`, `wait_unlock_hours` and, at 0, the three v2 ad keys; D08 the
     comment keys. § 9.2 also lists "when a follower count shows" among `social_proof`'s
     thresholds, but § 12.2 shows no such number in v1 (the rail's My List carries none), so
     there is no key for it: the release that shows one adds it. D13 draws one number field
     for each key as built, and D24 reads `new_label_days`.
   - **`activity_log` gains two columns** (§ 9.5): `series_id uuid` nullable → `series`
     on delete set null, and `episode_id uuid` nullable → `episodes` on delete set null,
     each indexed, beside `book_id` and `chapter_id`, which stay exactly as they are. It is
     an additive change to a table the dashboard owns (as `books.published_at` was): the
     migration's header says so, and the owner's yes names it. Its policies (admins read
     and insert; no update or delete for anyone) don't change; a set-null on delete is the
     foreign key's own action, as `book_id`'s is today.
4. **Triggers** (§ 9.9), same file:
   - the existing `public.set_updated_at()` before update on `series`, `episodes`,
     `video_assets`, `tags`, `app_config` (`<table>_set_updated_at`);
   - **first publish:** the existing `public.set_published_at()` before insert or update on
     `series` (`series_set_published_at`): it serves any row with `status` and
     `published_at`, and `series.status` is the same enum. The comment says the catalogue
     uses it now, so D35's step 1 finds a trigger outside `books` calling it and keeps it;
   - **default access:** new `public.set_episode_access()` (*proposed*), plpgsql, `set
     search_path = ''`, before insert on `episodes` (`episodes_set_access`): a null
     `access` becomes `free` for a `number` up to the series' `free_episode_count`, else
     `locked`; a given value is kept. Insert only, so lowering a free count changes no
     episode (§ 14.5). Revoke `execute` from `public`, `anon`, `authenticated`.
5. **Access** (§ 9.10), same file. RLS on every table, then `revoke all ... from anon,
   authenticated` (the project's default privileges hand both `ALL`, `truncate` included):
   - `series`, `episodes`, `tags`, `series_tags`: grant `select, insert, update, delete` to
     `authenticated`, one policy per command using and checking `(select
     public.is_admin())`. Viewers read and write nothing; `anon` holds nothing.
   - `video_assets`: grant `select`, one select policy on `public.is_admin()`; only
     `service_role` writes it (D09).
   - `app_config`: grant `select, update`, select and update policies on
     `public.is_admin()`; no insert, no delete.
6. **`reader_config()`** (§ 9.8), same file: `returns jsonb`, `language sql stable security
   definer set search_path = ''`, the app-facing keys of the row `id = 1`, exactly
   `{"poster_cdn_domain", "default_coins_per_episode", "min_supported_app_version",
   "social_proof"}` (D17 reads them), or null without the row (the app treats that as an
   error, as `reader_settings()`'s comment says). Not `default_free_episodes`: the app
   shows each series' live count. Later groups replace the body to add their app-facing
   keys, same signature (D05 `earned_coin_expiry_days`, D08 `comments_enabled`); it never
   returns a comment word list or limit. `revoke all ... from public`; `execute` to `anon,
   authenticated` (the project's default privileges also grant `anon` and `service_role`
   `EXECUTE` by name, which is why the trigger functions below each revoke `anon`
   explicitly). `reader_settings()` stays for the legacy app. A `returns jsonb` function
   generates as `Returns: Json`, not an object type, so D17 reads the answer as untrusted
   data: "as built" says so.
7. **The views** (§ 9.7), in `drama_catalog_views`, both `with (security_invoker = off,
   security_barrier = on)` for `20261002130000`'s reasons; `revoke all ... from anon,
   authenticated`, then `select` to both (guest viewing). Supabase's advisor flags both as
   security-definer views: expected (the dashboard AGENTS.md, Data Model Notes, "Locked
   chapter text").
   - **`episodes_catalog`,** exactly these columns in this order (D04 appends `like_count`,
     D08 `comment_count`): `e.id, e.series_id, e.number, e.title, e.access,
     v.duration_seconds, e.publish_at as published_at, cardinality(v.caption_languages) > 0
     as has_captions, v.thumbnail_seconds`, from `episodes e` joined to `series s` and to
     `video_assets v` on `e.video_asset_id`, where `s.status = 'published'`, `e.publish_at
     <= now()` and `v.status = 'ready'`. **This view is the one definition of a live
     episode:** D04's like policy, D05's lock rule, D07's job and D08's comments test
     "live" by a row here, never by repeating the rule.
   - **`series_catalog`,** from `series s where s.status = 'published'`: `id, slug, title,
     logline, synopsis, maturity, poster_path, poster_width, poster_height,
     coins_per_episode, release_status, original_language, is_dubbed, audio_language,
     feature_rank, published_at, created_at, updated_at`, then `tags` (a jsonb array of
     `{"id", "slug", "label", "kind", "sort"}` for its **active** tags, in the series' own
     order, `position`, then the tag's `sort` and `slug` so equal positions never swap
     between calls; `[]` when none: § 9.7, the ids being what
     `viewer_profiles.taste_tag_ids` stores and `sort` the dashboard's order for Discover's
     tag strip), then `episode_count`, `free_episode_count` and `latest_episode_at` over its
     rows in `episodes_catalog`. The series' own `free_episode_count` column is left out:
     the view's column of that name is the live count. A published series with no live
     episode shows with `episode_count` 0 (D17 decides what to draw).
8. **Storage** (§ 9.11, § 6.8), in `drama_catalog_storage`, as `20260916000004`:
   - **`posters`:** public, 2 MB, `image/webp` only; `posters_read` (select, to `public`)
     and `posters_insert`, `_update`, `_delete` (to `authenticated`, with
     `public.is_admin()`). D11 compresses to WebP, sets a one-year `Cache-Control` and
     writes a new path every time, `<seriesId>/<uuid>.webp`.
   - **`captions`** (§ 9.11): private, 10 MB (Cloudflare's WebVTT limit, § 6.2),
     `text/vtt` only; one policy, `captions_read` (select, to `authenticated`,
     `public.is_admin()`), so admins read. Only `service_role` writes (the video functions,
     at `<video_asset_id>/<language>.vtt`) and signs (`playback`): D09. Viewers read a copy
     only through a signed URL `playback` returns, never through a policy.
9. **The broadcast** (§ 9.9, § 9.12), in `drama_catalog_broadcast`, after
   `20260923000002`:
   - **The contract D17 subscribes to:** the private topic `drama_catalog` (*proposed*:
     § 9.12 leaves the name to this page), the event `catalog_changed` (today's name), and
     the payload `{"series_ids": ["<uuid>", ...], "episode_ids": ["<uuid>", ...]}`:
     `series_ids` is never empty in a message; `episode_ids` is `[]` when only a series or
     its tags changed, and `null` past 100 ids (today's rule: the app then refetches those
     series whole). Ids only, never row contents.
   - **`public.broadcast_series_change()`** (*proposed*): `security definer`, `set
     search_path = ''`, its whole body inside `exception when others then raise warning
     ...; return null`, so it never fails a save. One message when it found an id, from:
     `series` new and old rows that are published (old rows catch take-downs); `episodes`
     new and old rows with a `publish_at`, in a published series; `series_tags` rows'
     series, when published; `video_assets` updates that change what `episodes_catalog`
     shows of a video (a row that is `ready` before or after, and whose `status`,
     `caption_languages`, `duration_seconds` or `thumbnail_seconds` changed), mapped to the
     episodes whose current video it is and that have a `publish_at` (drafts stay silent),
     in a published series. A video made current by an `episodes` update is announced by
     that update, so the order of D09's two writes doesn't matter.
   - **Ten statement-level triggers,** one per table and event (transition tables allow
     one event): `series_broadcast_insert`, `_update`, `_delete`, the same three for
     `episodes` and `series_tags`, and `video_assets_broadcast_update` (*proposed*).
     Revoke `execute` on the function from `public`, `anon`, `authenticated`.
   - **A select-only policy on `realtime.messages`** for `authenticated`: `(select
     realtime.topic()) = 'drama_catalog' and realtime.messages.extension = 'broadcast'`
     (*proposed* name `viewers receive drama catalogue broadcasts`). No insert policy.
   - A scheduled episode going live writes nothing: D07's job sends that message on the
     same topic, event and payload (§ 10.6). The `catalog` topic keeps serving the legacy
     app.
   - **Today's `realtime.messages` partition may not exist.** Realtime makes a day's
     partition only while a client is connected (`docs/AGENTS-READER-V1.md`, "Live catalog
     updates"). On 2026-12-02 the table's partitions stopped at 2026-10-11, and a plain
     supabase-js connection made today's within 22 seconds (they then ran to 2026-12-05, so
     they go stale again about three days after the last connection). A `send` with no
     partition fails inside the function's exception block and is lost, harmlessly when
     nobody listens. That is why Part B's message check can say `none live`, and why Part
     D joins the channel, and waits for the partition, before it writes anything.
10. **Rehearse.** The four files and Part B's script in one scratch file between `begin;`
    and `rollback;`, run with `npx supabase db query --linked -f <file>` (the dashboard
    AGENTS.md's method of 2026-10-02 and 2026-10-06; the CLI prints the last result set, so
    the script's report `select` is the last statement before `rollback;`): every check
    passes, and afterwards `to_regclass('public.series')` is null, no `posters` bucket
    exists and `activity_log` has no `series_id`. Four broken copies must each fail the
    script: one whose `episodes_catalog` drops `v.status = 'ready'`, one that grants `anon`
    `select` on `series`, one whose views keep `security_invoker` on (a viewer then sees no
    episode), and one whose `episodes_set_access` makes every episode `free`.
11. **Push with the owner's yes,** once they have seen the files and the rehearsal: `npx
    supabase db push`. Then run Part B live. If the push stops part-way, stop: the files
    already applied are history, so fix forward in a new file and never edit an applied
    one.

## Part B — the verify script

`supabase/verify/drama_catalog_rls.sql` (§ 9.13), in the house style of
`reader_tables_rls.sql` and `v2/wait_unlock_rls.sql`: one `do` block; everything seeded in
a subtransaction that ends by raising `P0001`; the report in a temp table; callers set with
`set local role` and `request.jwt.claims`; a missing precondition raises `VF001`. It seeds
its own rows as the owner and reads no real series. Callers: the guest (`anon`), viewers A
and B, subscriber S (an active `ad_free` row in `entitlements`), an admin, `service_role`,
the owner; fake ids `user_rlstestCatalogA`, `…B`, `…S` (letters and digits only, as
`entitlements.user_id`'s check requires). Seed: published series P (free count 2) with tags
T1 (genre, 0), T2 (trope, 1), T3 (inactive, 2); episodes 1 and 2 live with ready videos (1
captioned `{en}` and holding a `processing` pending replacement, 2 given `locked`), 3 with a
ready video, scheduled tomorrow, 4 a draft, 5 past but `processing`, 6 past with no video at
all; a draft series D with a ready, past episode. It proves:

- **Tables:** A, B and S read no row of the six tables, insert nothing (42501), update or
  delete nothing (`rows=0`, or 42501 without a grant), never truncate; the guest gets
  42501 on all six.
- **The admin** reads every seeded row, drafts included; inserts, updates and deletes a
  series, an episode, a tag and a `series_tags` row; reads `video_assets` but can't write
  it; reads and updates `app_config` but can't insert or delete a row (42501).
  `service_role` writes all six.
- **Checks refuse,** each constraint at least once (this list is the minimum): a bad slug,
  a 121-character logline, `coins_per_episode` 0, `release_status` `paused`, an
  `audio_language` of `English`, `production_type` `cgi`, number 0, a second episode 1
  (23505), `access` `maybe`, `status` `done`, a negative `size_bytes`, a repeated
  `(provider, provider_asset_id)` (23505), a tag `kind` of `mood`, a negative
  `series_tags.position`, a `min_supported_app_version` of `1.2` and an `app_config` row
  with `id` 2.
- **`activity_log`:** `series_id` and `episode_id` are nullable `uuid`s whose foreign keys
  set null on delete; the admin inserts an entry naming P and its episode 1; deleting P
  (as the owner) leaves that entry with both empty; A still reads no entry and can't insert
  one; `book_id` and `chapter_id` are as they were.
- **Triggers:** an episode inserted without `access`, or with an explicit null, is `free`
  at number 1 and `locked` at number 3 (free count 2); episode 2, given `locked`, stays so
  though it is inside the free count (a given value is kept); `published_at` is null as a
  draft, stamped on publishing, kept through a take-down and a second publish;
  `updated_at` moves on each of the five tables.
- **Foreign keys:** deleting a current video is refused (23503); deleting a pending one
  empties the column; deleting a tag in use is refused (23503); deleting a series takes
  its episodes and its `series_tags` rows, and no tag.
- **`episodes_catalog`,** the same for the guest, A, S and the admin: P's 1 and 2 only (3
  to 6 and D's episode never), with 1 still listed while its pending replacement
  processes; `has_captions` true for 1, false for 2; `published_at` equals `publish_at`;
  moving 3's `publish_at` to a second ago (as the owner) adds it; its first nine columns
  are step 7's, in order (checked by position, so D04's and D08's appended columns don't
  break it).
- **`series_catalog`:** P for every caller, never D; `episode_count` 2, `free_episode_count`
  1, `latest_episode_at` the later of 1 and 2; `tags` holds T1 then T2 with id, slug,
  label, kind and sort, never T3; no `status` or `production_type`; `published_at` set; its
  22 columns are step 7's, in order (no later group appends to this view).
- **No vendor id:** no column of either view is named like `provider%`, `%video_asset%`
  or `download%`.
- **Options and grants:** both views `security_invoker=off`, `security_barrier=on`;
  `anon` and `authenticated` hold `SELECT` and nothing else; `PUBLIC` nothing.
- **`reader_config()`:** the guest and A get exactly the four keys, with the row's values;
  `anon` and `authenticated` hold `EXECUTE`, `PUBLIC` doesn't.
- **Functions:** `reader_config` and `broadcast_series_change` are security definer with
  an empty `search_path`; `set_episode_access` has an empty `search_path` too; no client
  role executes the two trigger functions.
- **Storage:** both buckets as step 8; the five policies in `pg_policies` with commands,
  roles and `is_admin()`; an object row seeded in each bucket: the guest and A see the
  poster, never the caption; the admin sees both; A can't insert into either (42501); the
  admin can insert a poster. If Storage's own triggers refuse a direct row for another
  reason, record it and let Part D prove it.
- **Realtime:** one select policy names `drama_catalog`, no insert policy does; the ten
  triggers exist, after and statement-level; a published series' update succeeds, and,
  when today's `realtime.messages` partition exists, leaves one `catalog_changed` row on
  the topic whose `payload -> 'series_ids'` holds P (read as the owner, which bypasses the
  table's RLS; its columns are `topic`, `extension`, `payload`, `event`, `private`, and
  more), else the check says `none live`. Expect `none live` on the first run unless a
  client connected in the last three days or so (step 9); after Part D's Realtime step has
  made the partition, run this script once more, and this check must then say it is live.
- **A plan changes nothing:** S's counts in both views equal A's.

Then re-run the six scripts of the STOP list, each with its count.

## Part C — types and gates

12. **Types, with a baseline first.** Before step 11's push, run both generators into the
    scratchpad (never over the repositories' files) and diff each result against its
    committed `src/types/database.ts`. On 2026-12-02, with the database unchanged, each
    differs by 33 lines (7 removed, 26 added), none of them this migration's: Supabase has
    upgraded the project's PostgREST since October, so `PostgrestVersion` reads "14.17"
    (was "14.5"), `ComputedFields: never` is added to every table and view (16), and each
    function without arguments reads `Args: Record<PropertyKey, never>` instead of `Args:
    never` (one is also reformatted). Keep those two files as the baseline. After the
    push, regenerate into `src/types/database.ts` in both repositories: the dashboard with
    `npx supabase gen types typescript --linked`, redirected from Git Bash (PowerShell's
    `Out-File` adds a byte-order mark), the app with `npm run types:gen` (its
    `supabase@latest` warns that `--project-id` is deprecated; it still works). Against the
    baseline each diff removes nothing and adds only this migration's: six tables, two
    views, `reader_config`, and `activity_log`'s two columns and their relationships
    (§ 9.14). The dashboard's file also holds `graphql_public`, which the app's `--schema
    public` leaves out. Never hand-edit either. The refresh travels with these types into
    the commit, so D04 onward diff from it.
13. The dashboard's `typecheck`, `lint` (0 errors, its 4 known warnings) and `build`; the
    app's `typecheck`, `lint` and `test` (648 tests in 40 suites at D02). If a gate fails
    on the refresh rather than on this migration, the fix is in the caller.

## Part D — HTTP proofs

14. A scratch script in the scratchpad reads the dashboard's `.env` in-process
    (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
    `SUPABASE_SERVICE_ROLE_KEY`, `CLERK_SECRET_KEY`) and prints no value. A throwaway
    viewer is made through Clerk's Backend API (`talebrim.drama.<n>+clerk_test@example.com`),
    its token minted and used at once (it lives 60 seconds). Read each answer's body, not
    just its status (dashboard AGENTS.md, Storage's traps). The script takes supabase-js
    from the dashboard's `node_modules` by absolute path (2.116.0, as in the app); Node
    24's own `WebSocket` serves Realtime. The admin path isn't repeated over HTTP: Part B
    plays the admin in SQL, and D11's first save from the dashboard proves it with a real
    admin token.
    - **Guest** (anon key, no token): both views and `rpc/reader_config` answer 200;
      `series`, `episodes`, `video_assets`, `tags`, `series_tags` and `app_config` are
      refused (42501).
    - **Viewer:** `series` answers `[]`; an insert is refused.
    - **A test series** made with the service key (`rlstest` in its slug, a video row whose
      `provider_asset_id` starts `rlstest-`, one past episode): invisible to the guest and
      the viewer as a draft; published, it shows with `episode_count` 1 and no vendor
      field anywhere.
    - **Realtime:** the viewer joins the private `drama_catalog` topic first with
      supabase-js (`realtime.setAuth(token)`, `private: true`). The join is what makes
      today's partition, so poll `realtime.messages`' partitions (`pg_inherits`, through
      `npx supabase db query --linked`) until today's exists (about 20 seconds on
      2026-12-02; report it if two minutes pass) before any write. Then the test series is
      published and later deleted, and the viewer receives
      `catalog_changed` naming it each time. Realtime closes a private channel when its
      token expires: mint a fresh token and `setAuth` it before each write. The guest's
      join fails. Afterwards run Part B's script again: its Realtime check must now say
      it is live.
    - **Posters:** a WebP probe uploaded with the service key is served by the public URL
      without a token; the viewer's upload is refused; a PNG is refused by the bucket.
    - **Captions:** a `.vtt` probe can't be read by the guest or the viewer; a signed URL
      made with the service key serves it.
    - **Clean up:** the probes, the test series (its episodes and `series_tags` rows go
      with it), the video row and the Clerk user; check nothing remains.

## Record it

A Decisions entry in the app's AGENTS.md, under a new dated heading after the last, "D03
as built": the files, every object, each *proposed* name as built, `reader_config()`'s
keys (and that it generates as `Json`) and the broadcast's topic, event and payload
exactly as built (D17 reads them), the owner's two defaults, the script's check count and
what its Realtime check said on each run, the types' baseline refresh and the diffs
against it (lines added, none removed), the proofs, and anything that differs from this
page. A paragraph in the dashboard AGENTS.md's "The micro-drama conversion": the objects,
who writes each, the verify command; and under its Data Model Notes, the change to
`activity_log`, as `books.published_at`'s was recorded. Commit only if the owner asks. End
the report with § Owner reminders' open items, one line each.

Do not:
- touch a legacy table, view, function, bucket, trigger or the `catalog` topic beyond
  `activity_log`'s two new columns, or change `set_updated_at()`, `set_published_at()` or
  `activity_log`'s policies.
- give `anon` anything but the two views and `reader_config()` (AGENTS.md's guest rule).
- put a vendor id, `status` or the default free count in a view, or write the "live" rule
  anywhere but `episodes_catalog`.
- seed tags, series or real content, or leave a test row, probe or throwaway behind.
- add `like_count`, `comment_count` (D04, D08) or the scheduled-episode broadcast (D07).
- print a secret, write one to a file, or put a personal email address anywhere.
- push without the owner's yes, edit a migration once it is applied (fix forward),
  hand-edit a generated types file, overwrite one before the baseline is taken, or commit
  unasked.

Sources: architecture § 1.3, § 6.2, § 6.5–§ 6.8, § 8.6, § 8.9, § 9.1–§ 9.14 (§ 9.2, § 9.5,
§ 9.7 and § 9.11 as corrected on 2026-12-01), § 10.1–§ 10.3, § 12.2, § 14.5, § 17
stage 1; the README's "Who builds what"; D09's caption plan; the
dashboard's migrations of step 1, its verify scripts, and its AGENTS.md § Data Model
Notes, § Supabase Rules and the storage proofs under prompt 12 (Prompt Series Notes); the
app's `src/lib/catalog-sync.ts` (today's topic, event and payload); `docs/AGENTS-READER-V1.md`,
"Live catalog updates" (the daily partitions); the live database as read on 2026-12-02
(default privileges, `is_admin()`, `activity_log`, `realtime.messages`, the buckets).
Public references, not re-read for this page: https://supabase.com/docs/guides/realtime/authorization ,
https://supabase.com/docs/guides/storage/security/access-control and
https://www.postgresql.org/docs/current/sql-createview.html .
