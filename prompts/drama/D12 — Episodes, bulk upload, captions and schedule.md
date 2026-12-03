Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D12 — Dashboard: episodes, bulk upload, captions and schedule

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 6.5, § 6.7, § 6.9, § 9.2, § 9.4, § 9.10, § 12.7,
> § 14.2–14.5, § 15.3, § 17 stage 3), the pages of D09 and D11, and the dashboard's code on
> `dev` that day.
> **Reviewed 2026-12-03**, after D11's build, with D09 and D10 not built (they wait until
> the owner has paid for Cloudflare Stream, 2026-12-02), against both repositories
> (`micro-drama`; `dev` with D11 committed), D03 to D08 and D11 as built, the pages of D09,
> D10 and D11, the pages that read this one (D13, D14, D16 to D18, D20, D22, D24, D29, D31,
> D32, D35), Cloudflare's pages as they stood that day, and AGENTS.md ("Review prompt D12
> against the code and AGENTS.md, and revise it.").
> Checked then: none of this page's routes, actions or files exists; D11's reads are
> `getSeriesConfig`, `getSeriesList`, `getSeries`, `getSeriesEpisodes` and `getTags` in
> `lib/series-queries.ts`, and the two keys to `video_assets` are
> `episodes_video_asset_id_fkey` and `episodes_pending_video_asset_id_fkey`; every foreign
> key to `episodes` cascades on delete except `episode_unlocks`'s, which restricts;
> `episodes.access` has no default and `thumbnail_seconds` lives on `video_assets`
> (default 1); supabase-js 2.116.0 sends the Clerk token to a function as its bearer, and a
> non-2xx answer comes back as a `FunctionsHttpError` whose `context` is the response;
> Next 16.3.5 caps a server action's request at 1 MB and runs a tab's actions one at a time
> (its own docs), and `next.config.ts` changes neither; neither it nor `src/proxy.ts` sets a
> Content-Security-Policy or `X-Frame-Options`, so the player's iframe loads as it is;
> tus-js-client 4.3.1 is installed,
> and `server-only` is already imported by `actions/activity.ts`. Findings that changed the
> page:
> - **The insert couldn't leave `access` out as typed.** The generated `Insert` type
>   requires it, because the column has no default on purpose (D03's trigger fills it).
>   Step 12 now says how to omit it without hand-editing the types.
> - **Generating again would have wiped the owner's corrected captions.** D09 replaces
>   what a language had, an uploaded file included. Generate now asks first (step 19).
> - **A caption file near 1 MB couldn't have reached the function:** the server action
>   carrying it is capped at 1 MB. The dashboard takes 512 KB at most; an episode's WebVTT
>   is a few KB (step 20).
> - **The failure line would have printed the upload link.** tus-js-client puts the
>   request's URL in its error message, which the narration card logs whole; D11's
>   walkthrough printed a sign-in ticket the same way (step 15).
> - **Cloudflare's own dashboard may not play these videos.** Its pages say signed URLs
>   stop the built-in player's public links, and say nothing of the dashboard playing a
>   signed video or showing captions, so "no player" left the owner no way to check
>   caption timing before stage 4. Cloudflare's player in an iframe takes a signed token
>   in place of the video's id, so a preview needs no new library. At the owner's word
>   ("apply your recommendations", 2026-12-03), the row now has Preview (step 21), from a
>   `preview` action added to D09's page the same day.
> - **The thumbnail's second can't be chosen:** it is `video_assets.thumbnail_seconds`,
>   which admins only read, and `video-admin` has no action for it (a new call).
> - **The page named four of D09's error codes;** it names all of them now. Two of them,
>   `storage_full` and `vendor_busy`, would fail every later file too, so they stop the
>   batch with Resume (steps 3 and 15).
> - **The video pill missed a failed or unfinished replacement** of a live episode, and the
>   batch preview could have "added" a video over one still processing (steps 4 and 11).
> - **A range schedule could have hidden live episodes** by moving them into the future. It
>   skips them now, and Schedule on a live episode asks first (step 22).
> - **The browser's time zone can't be drawn on the server:** Vercel renders in UTC, so the
>   dates are formatted after mount (step 4).
> - **Leaving the screen inside the dashboard fires no `beforeunload`.** The screen asks the
>   admin to stay, and stops its uploads cleanly if they leave (step 16; a new call).
> - **A tab's server actions queue,** so the polls wait for their answers and pause in a
>   hidden tab. The batch refreshes the Clerk token before each action, because a hidden tab
>   delays Clerk's own refresh, and an expired session would send the page to the sign-in
>   in the middle of a batch (steps 13 and 17).
> - Smaller: D11 left one `TODO(dashboard-episodes)` marker; a series' language is one of
>   Cloudflare's twelve or not set (D11's list); D09's limit is 1,200 requests in five
>   minutes for the token; a refused delete can only be an unlock, and the confirmation says
>   that likes, comments and progress go with the episode; Cloudflare's pages list six error
>   codes; Home flags a published series with no poster (a draft's is the checklist's);
>   `logActivity()` gains `episodeId`; DevTools' offline mode stops tus's own retries (it
>   reads `navigator.onLine`), so Retry is what the walkthrough proves; the table is plain
>   and its `⋯` 40px wide, as D11's; the walkthrough keeps its sign-in ticket out of the
>   agent's output (D11's slip); talebrim.com gets the screen only as D11's Part D says.
> - **For D09:** its page gained `preview { asset_id }` (an hour's signed player address
>   for one ready video) on 2026-12-03. If the owner flips the thumbnail call,
>   `video-admin` gains `set_thumbnail` too, before D09 is built. **For D14's review:** its
>   "D12's test series" is the owner's first series; this page's throwaway series is
>   deleted at the walkthrough's end.
>
> Next: D09 and D10 built (Cloudflare paid for first), D11's owner walkthrough (their tags
> and first series), then "Implement prompt D12."
>
> **Kind: new build work.** Dashboard screens and server actions; the browser sends each
> video straight to Cloudflare over tus. No migration, no function change, no app code.
>
> **Why here.** The series exist (D11), and the video pipeline is built (D09) with its
> vendor decided (D10). Stage 3 is done when the owner publishes a complete series by
> themselves (§ 17), and stage 4 can start once one is live (README, "Overlap").
>
> **The calls the owner may flip:**
> - **Episodes get their own screen,** `/series/<id>/episodes` (*proposed*): a season of 60
>   rows with uploads in flight is too much for a card. *(Flip: a card on the series
>   editor, as the Story editor's Chapters card.)*
> - **In the batch preview, a file that would replace an existing video arrives
>   unticked;** a new episode's file arrives ticked.
> - **Publish now needs a ready video** (§ 6.5, step 6). **A schedule may name an episode
>   whose video is still processing,** and Home flags it if it isn't ready when its time
>   comes near. *(Flip: only ready videos can be scheduled.)*
> - **"Scheduled today" on Home means the next 24 hours,** so the server needs no time
>   zone. *(Flip: the admin's calendar day.)*
> - **Preview plays an episode in the dashboard** (the owner, 2026-12-03): Cloudflare's own
>   player in an iframe, from D09's `preview` action (a signed address valid an hour), with
>   the series' language's captions on, so the owner checks the picture and the caption
>   timing before anything is live. No new library. *(Flip: no player: captions read as
>   text, their timing checked on the iPhone at stage 4.)*
> - **The thumbnail is the frame at second 1** (D03's `thumbnail_seconds` default), for
>   every episode. *(Flip: "Set thumbnail" in the menu, which needs a `video-admin` action,
>   `set_thumbnail`, because admins only read `video_assets`.)*
> - **Leaving the screen stops the uploads.** The screen says so while a batch runs, and a
>   reload or a closed tab asks first. *(Flip: uploads carry on across the dashboard with a
>   progress line in the shell, which moves the upload state out of this screen.)*
> - **The download-status column waits for v1.1:** every value is `none` until then.
>   *(Flip: show it now, as § 14.2 lists it.)*
> - **Home's ember becomes "New series",** and the legacy tiles and chapter queue sit under
>   a "Legacy (read and listen)" heading. *(Flip: leave Home's header as it is.)*
> - **MP4 only** (§ 6.9). *(Flip: also `.mov`.)*
> - **A replaced video's captions don't carry over:** the Replace dialog says so, and the
>   row shows the new video without captions until they're made again. *(Flip: carry
>   them over, which needs a step in `video-admin`.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D11 is done** (AGENTS.md, "D11 as built"), and the owner's first series exists as a
   draft with its poster and its language (D11's owner walkthrough).
2. **D09 and D10 are done, and D10 chose Cloudflare,** with `video-admin`'s `preview`
   among D09's actions. Read "D09 as built" and "D10 as built" first: where a name on
   this page (an action, a field, an error code, a secret) differs from what was built,
   the code wins; report it. If Mux won, D10a rewrites this page's upload part first
   (D10, Part E).
3. **The owner has the first series' episode files** in § 6.9's format, named so the
   numbers sort (`001.mp4`, `002.mp4`…, § 6.5), with the right to publish them, and has read
   them against Apple 1.1.4 (§ 15.3).
4. **Admins can read `episode_like_counts`** (D04) and **`episode_unlocks` restricts
   deletes** (D05, § 9.4): `drama_viewer_rows_rls` and `drama_coins` pass live.
5. **The first season fits Cloudflare's plan,** or the owner said yes to more: the Starter
   Bundle stores 1,000 minutes (D09's owner task 1; § 6.3), each upload link holds 10
   minutes until its video is processed, and a replaced video stays 7 days.
6. **The dashboard is on `dev`** with nothing uncommitted but this work, no other session
   is editing it or running its dev server on port 3000, and `npm run typecheck`,
   `npm run lint` (0 errors, its known warnings) and `npm run build` pass before you start.
7. **The owner said yes** to the walkthrough: a throwaway admin on Clerk's development
   instance, made as D11's was; a throwaway series, published for the walkthrough, with
   test episodes, test videos at Cloudflare and test like and unlock rows; all removed at
   its end.

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · The files** — *blocks the owner's walkthrough.* One folder per series, the files
numbered. A file over 10 minutes is refused before it uploads (§ 6.9).

**2 · The captions** — *before the series goes live; an evening for a season.* Read each
episode's generated captions (the row's View) and upload a corrected WebVTT where needed
(§ 6.7: "The owner reviews them for the top series"), and check their timing with the
row's Preview.

**3 · Publishing** — *the stage 3 gate.* Publish the series and set its episodes live or
on a schedule, by yourself, with the agent watching (Checks).

**4 · talebrim.com** — *optional, after your walkthrough; a minute.* Say whether the
Episodes screen goes to talebrim.com now or waits (Part G).

## Part A — the screen, its reads and its actions

1. **The route** (new, *proposed*): `src/app/(dashboard)/series/[seriesId]/episodes/page.tsx`
   with `loading.tsx`, `error.tsx` and `not-found.tsx`, shaped like D11's editor route (an
   id that isn't a uuid is "not found"); breadcrumb "Series / <title> / Episodes", "← Back
   to <title>" (`PageHeader`'s `backLink`). The series editor's Publishing card
   (`components/series/publishing-card.tsx`): D11's one `TODO(dashboard-episodes)` marker
   becomes a link here, and the card gains "60 episodes · 58 ready" with an outline "Open
   episodes".
2. **Reads** in `src/lib/series-queries.ts`, in `withRetry`, beside D11's (whose
   `getSeriesEpisodes()` stays for the editor): `getEpisodeRows(seriesId)` (*proposed*), one
   query that embeds both videos by their keys,
   `current:video_assets!episodes_video_asset_id_fkey(…)` and
   `pending:video_assets!episodes_pending_video_asset_id_fkey(…)`, and
   `episode_like_counts(like_count)` (admins read it, § 9.10; no row means 0). The page
   reads it beside D11's `getSeries()` (the title and the languages), in parallel.
3. **Actions** in `src/app/actions/episodes.ts` (new, § 14.4; the action names on this
   page are *proposed*). Each starts with `requireAdmin()`, validates with zod and returns
   `ActionResult`.
   - **The activity log:** `logActivity()` (`actions/activity.ts`) gains `episodeId`,
     written to `activity_log.episode_id`, as D11 added `seriesId`; an entry about a
     deleted episode carries none (its key would refuse it). One entry per operator
     action, never one per row (bulk import's rule), naming the series, and the episode
     when there is one: the batch ("Moon Bride — 58 episodes added", *proposed*), Replace
     video, captions generated or uploaded (a whole series' request once), Publish now, a
     schedule (a range once), Back to draft, access, title and delete. A file's start and
     finish inside a batch log nothing more.
   - **`video-admin`** is called through one helper, `src/lib/video-admin.ts` (new,
     *proposed*, `import "server-only"`):
     `serverSupabase().functions.invoke("video-admin", { body })`, which carries the
     admin's Clerk token. A non-2xx answer is a `FunctionsHttpError` whose `context` is the
     response: read its status and its `{ "error": <code> }`, and turn D09's codes into
     words (*proposed*): 401 "Your session expired. Reload the page."; 403 "This account
     isn't an admin."; 404 `episode_not_found` or `asset_not_found` "This episode or video
     no longer exists. Reload the page."; 409 `not_ready` "The video isn't ready yet.";
     409 `in_use` "This is the episode's current video. Replace it instead."; 413
     `storage_full` "Cloudflare's storage is full. Add storage in Cloudflare, then try
     again."; 429 `vendor_busy` "Cloudflare is busy. Try again in a few minutes."; 502
     `vendor_failed` "Cloudflare didn't answer. Try again."; 400 `bad_request`, 500
     `not_configured` or `database_failed`, or no answer: "The video service failed. Try
     again." with the code in the server log. The dashboard never holds Cloudflare's token
     (§ 10.2).
   - **Revalidate only what is on screen** (the dashboard's Performance Rules):
     `/series/<id>/episodes`, and `/series/<id>` when the Publishing card's counts change.
     The upload actions (`startEpisodeUpload`, `finishEpisodeUpload`) revalidate nothing:
     the row shows the tab's own upload state, and the poll's refresh shows the rest
     (step 17).

## Part B — the table

4. **Columns** (§ 14.2), a plain table as D11's Series table: the number (mono); the title
   ("Episode 3", muted, when empty); the video, as one labelled pill from one pure function
   (`videoPill()`, *proposed*, beside step 10's), so the table and Home use the same words:
   Missing (with Upload); Uploading 42% (this tab's upload); Not finished (an `uploading`
   asset no upload in this tab is sending: Upload again); Processing; Ready with its
   duration (mono `m:ss`); Ready · replacement processing; Ready · replacement not
   finished; Ready · replacement failed (the reason, with Retry); Error (the reason in
   words, with Retry); then access (Free or Locked); the publish time (Draft, Live since …,
   Scheduled …) in the browser's time zone, which the column header names (*proposed*),
   formatted after mount, because the server renders in UTC; captions (one pill per
   language, Generating English, English failed, or None with Generate); likes (the real
   count, 0 included: § 12.2's thresholds are for viewers); and a `⋯` menu, 40px wide as
   D11's. A Landscape pill warns when the width exceeds the height (§ 9.2).
5. **Error words** (*proposed*), for Cloudflare's codes (its webhook page, 2026-09-30):
   `ERR_NON_VIDEO` "Not a video file", `ERR_DURATION_EXCEED_CONSTRAINT` "Longer than 10
   minutes", `ERR_MALFORMED_VIDEO` "The file is damaged or in a format Cloudflare can't
   read", `ERR_DURATION_TOO_SHORT` "Too short", D09's `missing_at_vendor` "Cloudflare no
   longer has this video", and anything else (`ERR_UNKNOWN` included) "Cloudflare couldn't
   process this video". Retry picks the file again.
6. **The page scrolls, not the table:** the list is this screen's content (the dashboard's
   rule on inner scrolling: never one on a screen whose content is the one list), with a
   sticky header and 48px rows. No virtualising: 150 rows is bulk import's cap, and the
   library isn't installed.
7. **The `⋯` menu:** Preview, Replace video, Generate captions, Upload captions, View
   captions (one per language), Check status, Set free or Set locked, Publish now,
   Schedule…, Back to draft, Edit title, Delete episode. Items that can't apply are
   disabled and say why. Every item calls `stopPropagation()`, and the menu stays inside
   the card (Actionable Rows).
8. **The toolbar:** ember "Add episodes" (a file picker; the drop zone above the table
   takes the same files), then "Schedule episodes" and "Generate captions for N episodes",
   both outline. While a batch runs, a line above the table says "Uploading. Stay on this
   page until it finishes." (*proposed*).

## Part C — the bulk upload (§ 6.5, § 14.3)

9. **Checks in the browser, per file** (§ 6.9): `.mp4`; duration, width and height read
   from the file's metadata with a `<video>` element, as the narration card reads a
   duration with an `Audio` one. Over 600 seconds is refused before any upload (Cloudflare
   would refuse it: D09's `maxDurationSeconds`); a file whose metadata can't be read is
   refused too ("This browser can't read it as a video. Export it as an H.264 MP4.",
   *proposed*); landscape is a warning.
10. **Numbers from names:** `src/lib/episode-batch.ts` (new, *proposed*, pure), with
    `parseEpisodeFileName()` (`001.mp4`, `ep01`, `episode-1`, `E01` → 1) and
    `planEpisodeBatch()`, modelled on `lib/bulk-import.ts`, which stays as it is. A title
    comes only from what follows the number (`003 - The bite.mp4` → "The bite"); a bare
    number gives none, never "Chapter 3" as bulk import's does. A name with no number takes
    the next free number after the highest, in name order, and no title (a camera's
    `IMG_4021` is not a title).
11. **The preview, before anything is created:** a row per file with its number
    (editable), name, size and duration, and what it will do: "New episode" (ticked),
    "Adds the video of episode 7" (an episode with no current video and no pending one
    processing or ready; ticked), "Replaces the video of episode 7" (unticked), "Duplicate
    number in this batch", "Over 10 minutes", "Not an MP4" and "Can't be read" (blocked),
    "Landscape" (a warning). The button reads "Upload 58 videos", counted. At most 150 files.
12. **Confirm:** `createEpisodes(seriesId, rows)` plans again on the server against fresh
    numbers (client and server share `planEpisodeBatch()`, as bulk import shares
    `evaluateBatch`); if the plans disagree, the screen shows the server's and creates
    nothing. Otherwise one insert for the new episodes: number, the title from the name (or
    none), `publish_at` none (a draft), and no `access`: D03's trigger sets it from the free
    count (§ 9.9). The generated `Insert` type requires `access`, because the column has no
    default on purpose, so the rows are typed `Omit<TablesInsert<"episodes">, "access">[]`
    and passed to `insert()` with one cast, under a one-line comment naming
    `episodes_set_access`. Never write the access yourself and never hand-edit the types.
13. **Then one file at a time, in number order** ("upload in turn", § 14.2):
    `startEpisodeUpload({ episodeId, sizeBytes })` → `create_upload` →
    `{ asset_id, upload_url }`, asked for just before that file starts, so no link waits
    out the files before it. Before each action of a batch, the browser fetches its Clerk
    token the narration card's way (`getToken()`, a fresh one below `MIN_TOKEN_SECONDS`),
    which keeps the session cookie the action carries fresh in a hidden tab. The browser
    sends the file with `tus-js-client` to the link (`uploadUrl`, not `endpoint`: the link
    exists already): `chunkSize` 10 MiB (Cloudflare: at least 5 MiB, a multiple of 256 KiB,
    the same for the whole upload), the narration card's `retryDelays`,
    `storeFingerprintForResuming` false (one-time links; the narration card's reasons), and
    no auth header (the link is the credential). The link lives only in the tab's memory.
    On success, `finishEpisodeUpload(assetId)` runs `sync_asset`, and the row shows
    Processing.
14. **Progress counts real work** (the dashboard's Performance Rules): per file, percent and
    bytes from `onProgress`; for the batch, "File 3 of 58 · 1.2 GB of 6.4 GB", from the
    files' own sizes; no estimated time; the bar holds at 100% with its final label.
15. **Failures:**
    - a dropped connection: tus retries by itself while the browser counts itself online
      (`retryDelays`); after that, or at once when the browser is offline, the row fails,
      and Retry resumes the same upload while its link lives (tus asks Cloudflare for the
      offset);
    - a link Cloudflare refuses (404, 410; tus says "unable to resume", because there is
      no `endpoint`): Retry asks for a new one, and the abandoned asset goes to the daily
      clean-up (D09's `create_upload` marks it);
    - `storage_full` or `vendor_busy` from `create_upload`: the batch stops, since every
      later file would get the same answer, and the rest wait with Resume;
    - a 401: the batch stops with step 3's words;
    - anything else: the row says so with its status, and the next file starts. A failed
      file never stops the batch otherwise, and its row keeps Retry.

    Each failure writes one plain-string console line, as the narration card does: the
    request's method, the status, and the response body, but never the link. tus puts the
    request's URL in its error message, so the message is logged with its URLs cut out.
16. **Leaving the page stops the uploads.** While any runs, a `beforeunload` prompt guards a
    reload or a closed tab (*proposed*). Navigating inside the dashboard fires none, so the
    line of step 8 asks the admin to stay, and leaving the screen aborts the uploads
    (`upload.abort()` on unmount). Cancel stops the current file and the rest; the current
    one's asset goes through `delete_asset`. The batch's new episodes stay as drafts, with
    Missing. After a reload or a return, a row still `uploading` reads Not finished.
17. **After the upload:** while any row is uploading or processing, the page reads
    `getEpisodeVideoStates(seriesId)` (one small read of the statuses) 10 seconds after the
    last answer (*proposed*), never on a fixed interval, since a tab's actions queue behind
    each other, and not while the tab is hidden (one read when it returns). It refreshes the
    route once when a row turns ready (`router.refresh()`; the upload state lives above the
    rows, so a refresh keeps it). The poll never calls Cloudflare: its API takes 1,200
    requests in five minutes for each token, then refuses all of them for five (D09).
    Check status, in every row with a video, runs `sync_asset`: the way out when a webhook
    was lost (D09), and the way a finished caption is copied after a reload.
18. **Replace video** (§ 6.5, step 7) uses the same pipeline for one file. The current
    video stays live until the new one is ready. The dialog says "Captions don't carry
    over to the new video: generate or upload them again once it's ready."

## Part D — captions (§ 6.7)

19. **Generate,** per row or for every ready episode without captions in the series'
    language, one call at a time. The language is the series' spoken language:
    `audio_language` when the series is dubbed and it is set, otherwise
    `original_language` (§ 9.2). D11's list offers only Cloudflare's twelve, so the one gap
    is a series with no language: Generate then asks for one from
    `src/data/languages.ts`, or the admin uploads WebVTT instead. When the language already
    has captions, Generate asks first: "Generating again replaces the English captions,
    including a file you uploaded." (D09 replaces them.) The row shows "Generating
    English". While rows are generating, the page runs `sync_asset` for one of them at a
    time, 5 seconds after the last answer (*proposed*); it copies a finished file into the
    caption storage and adds its language. A language in `captions_failed` shows "English
    failed", with Generate again.
20. **Upload:** a `.vtt` file of at most 512 KB (*proposed*; a server action's request is
    capped at 1 MB) that starts with `WEBVTT`, in one of the twelve languages (the series'
    language first), read in the browser and sent through `uploadEpisodeCaptions` →
    `upload_captions`. It replaces that language's file at Cloudflare and in the caption
    storage.
21. **View:** a signed link of a few minutes to the stored WebVTT (admins read the
    `captions` bucket, § 9.11), opened in a new tab. **Preview** (the episode's current
    video, when ready): `previewEpisode(assetId)` → D09's `preview` →
    `{ url, expires_at }`, shown in a dialog as an `<iframe>` in a 9:16 frame (*proposed*: 360 × 640), with
    `allow="autoplay; fullscreen; picture-in-picture"` and the player's
    `defaultTextTrack` set to the series' language when the video has it. The address is a
    bearer credential, like a viewer's (rule 7): it lives only in the dialog's state, is
    asked for again each time the dialog opens, and is never logged.

## Part E — scheduling, access and deleting (§ 14.3, § 14.5)

22. **Publish now** sets `publish_at` to now, and is refused unless the current video is
    ready (§ 6.5, step 6), checked on the server. **Schedule** stores a future date and
    time picked in the admin's time zone, sent as an ISO time with its offset; it is refused
    for an episode with no video or a video in error. On a live episode it first asks, as
    Back to draft does, because viewers can't see it until then. **Schedule episodes**
    (§ 14.3, step 5): from episode X to Y, from a date at a time, one release every N days
    with K episodes in each (both 1 by default), the dates worked out in the browser's zone
    (so 20:00 stays 20:00 across a clock change) and previewed before Apply. The preview
    skips live episodes and those with no video or a video in error, each with its reason.
    The server checks every row again and updates them ten at a time (*proposed*); a row it
    refuses is listed, and the activity entry counts what changed. **Back to draft** clears
    `publish_at`, after a confirmation: viewers who unlocked it can't see it until it is
    live again. Nothing shows to viewers while the series itself is a draft (D11).
23. **Access:** Set free or Set locked, per row: an episode's own access decides (§ 9.2).
    **Edit title:** a dialog.
24. **Delete** (§ 14.5), behind a confirmation: "Episode 7 is deleted, with its likes,
    comments and viewers' progress. This can't be undone." (*proposed*; every other key to
    `episodes` cascades). `deleteEpisode` reads the episode's two video ids, deletes the
    row, then runs `delete_asset` for each. A `vendor_failed` there still counts as
    deleted: D09 has marked the video, and the daily clean-up removes it ("Deleted.
    Cloudflare didn't answer, so its video goes at the next clean-up."). If viewers
    unlocked it, the database refuses (`episode_unlocks` restricts deletes, § 9.4): that
    refusal (23503) becomes "Viewers have unlocked this episode, so it can't be deleted.
    Replace its video instead.", with a Replace video button. Admins can't read
    `episode_unlocks` (§ 9.10), so the refusal is how the dashboard learns it.

## Part F — Home's attention list (§ 14.2)

25. **The Dashboard** (`src/app/(dashboard)/page.tsx`, § 14.2's Home) gains a first card,
    "Series: needs attention" (*proposed*). Each row: a pill for its kind, the series and
    episode, its age, and opens where it is fixed (a row click, as Needs attention's rows):
    - a video in error (an episode's current or pending video) → its row;
    - a published series with no poster → the editor's Poster card (a draft's missing
      poster is the publish checklist's);
    - an episode scheduled in the next 24 hours, its pill saying whether the video is
      ready → its row;
    - an upload still uploading or processing, with the minutes since it started → its row.

    D14 adds comment reports. The four reads run in parallel, each in `withRetry`; a
    failed one shows its `QueryErrorCard` while the others render, and "Nothing needs
    attention" shows only when all four succeeded ("A failed read must not become a
    confident lie"). The card scrolls inside 304px, as Needs attention does.
26. **Home's header:** ember "New series", linking to `/series?new=1`, which opens D11's
    dialog (*proposed*: the Series page reads the parameter and `NewSeriesButton` opens
    with it). The three legacy tiles and the chapter queue go under a section heading,
    "Legacy (read and listen)", unchanged inside, with their own "New Story" link in the
    empty state. Recent activity stays last. "New Story" stays on the Stories list.

## Part G — publishing (only when the owner asks)

As D11's Part D: after the owner's walkthrough and their yes, commit, push `dev`,
fast-forward `main` to `dev` and push it (a fast-forward only: if `main` has moved, stop
and ask). Then, live: the Episodes route signed out redirects to the sign-in (307), and the
owner opens it signed in. Without the yes, `main` doesn't move.

## Checks

- The dashboard's `typecheck`, `lint` (0 errors, its known warnings) and `build`; every
  verify script still passes live, each with the count "D09 as built" gives; both type
  generators still match the committed `src/types/database.ts` files.
- **Probes for `lib/episode-batch.ts`** (the dashboard has no test runner): a scratch
  script, as bulk import's 36 probes, covering each name form, a bare number, no number,
  duplicates, an existing episode with and without a video and with one processing, the
  order, and the same plan twice; and `videoPill()` for every combination of a current and
  a pending video.
- **A browser walkthrough by the agent,** as D11's: the dev server, its log sent to a file
  and read with `__clerk_ticket` filtered out (D11's slip); headless Edge at 1440 × 1024,
  driven through DevTools by a scratch script outside both repositories; a throwaway admin
  made and signed in as D11's, deleted at the end. On a throwaway published series, with
  test videos made by D09's ffmpeg command (five of 20 seconds; one of 11 minutes at
  270 × 480 and 5 frames a second, for the refusal; one landscape; and D09's `broken.mp4`):
  - the preview's statuses; an upload with its progress read mid-way; DevTools offline,
    then Retry resuming from its offset; Cancel; a reload mid-batch → Not finished; leaving
    the screen mid-batch; Processing → Ready by the webhook; Check status; Replace video,
    then its row while the replacement processes;
  - the console line of a failure, read for the link: none;
  - Generate captions (a test pattern has no speech: an empty file or a failed language
    proves the path), Generate again asking first; an uploaded WebVTT, then View (the
    browser shows it as text); Preview playing that video with the uploaded captions on
    (a screenshot of the frame read), its address never printed;
  - a schedule over a range that includes a live episode (skipped); Publish now refused
    without a ready video; Back to draft;
  - the likes column after an `episode_likes` row inserted by a scratch script, then
    removed; a delete; the refused delete after an `episode_unlocks` row inserted as the
    server would, then removed;
  - Home's card with each kind, a failed read beside the others, and the legacy section
    unchanged; then every test row and video deleted (`delete_asset`), the series, and the
    activity entries the throwaway admin wrote (by its id, with the project's secret key).
    Check that nothing remains.
- **The owner's walkthrough, the stage 3 gate** (§ 17): they upload their first season,
  generate and correct its captions, publish the series, and set episodes live or on a
  schedule, by themselves. The agent then checks as a guest (no token) that `series_catalog`
  lists the series, that `episodes_catalog` lists the live episodes and no draft or
  scheduled one, and that `playback` answers `free` for episode 1 with a manifest that
  answers 200 (its URL never printed). Watching it in the app waits for stage 4 (on the
  iPhone first, by the owner's decision of 2026-12-02).

## Record it

- **AGENTS.md** (the app's): a Decisions entry, "D12 as built": the screen and actions,
  what an upload from Lagos measured (minutes per gigabyte), what Cloudflare did, how the
  Preview played, the owner's first series live (episodes and minutes),
  the calls as the owner left them, and the new strings for review.
- **The dashboard's AGENTS.md:** Screen Inventory entries for Episodes and Home's new
  card; Upload Rules gains "Video — tus to Cloudflare" (one-time links asked for in turn,
  10 MiB chunks, no fingerprints, resuming within a session, never through the server,
  never logged); D09's section names `lib/video-admin.ts` as the dashboard's one caller.
- **The report** ends with § Owner reminders' open items, one line each. Commit only if
  the owner asks, with Conventional Commits subjects (the owner's standing request,
  2026-12-02).

Do not:
- send a video through the Next.js server, or give the browser Cloudflare's token.
- write `video_assets` from the dashboard: only `video-admin` and `video-webhook` do
  (§ 9.10).
- ask for a link before its file is next, upload two files at once, call Cloudflare per
  row in the poll, or log, store or print an upload link or a signed URL.
- publish an episode whose video isn't ready, set `access` on insert, or change existing
  episodes' access except by the admin's own action.
- move a live episode into the future without asking, or generate over existing captions
  without asking.
- change the legacy chapter queue, the tiles' logic or the Stories screens. The shared
  files this page may touch are `actions/activity.ts` (`episodeId`),
  `lib/series-queries.ts` (its reads), `components/series/publishing-card.tsx` (the link
  and the counts), the Series page and `new-series-button.tsx` (`?new=1`) and
  `app/(dashboard)/page.tsx` (Home).
- add comment reports to Home (D14) or the download column (v1.1).
- install `@tanstack/react-virtual`, `hls.js` or any other library, or raise Next's action
  body limit.

Sources: architecture § 6.3, § 6.5, § 6.7, § 6.8, § 6.9, § 9.2, § 9.4, § 9.9, § 9.10,
§ 9.11, § 12.2, § 12.7, § 14.2–14.5, § 15.3, § 17 (stage 3); AGENTS.md (Decisions —
2026-12-02, "D03 as built" to "D08 as built"; Decisions — 2026-12-03, "D11 as built");
the pages of D09, D10 and D11; the dashboard's AGENTS.md (Upload Rules "Audio —
resumable, not standard", Performance Rules, Debugging Playbooks, Known implementation
defects "Nested scroll container", Actionable Rows, Prompt Series Notes on prompts 10 and
16); its migrations `20261202080331`, `20261202092039`, `20261202092047`,
`20261202120324`, `20261202172153` and `20261202194354`; its
`src/components/chapters/chapter-editor-audio-card.tsx` (the tus settings and the failure
line), `src/lib/bulk-import.ts`,
`src/app/actions/bulk-import.ts`, `src/app/actions/activity.ts` and `types.ts`,
`src/lib/series-queries.ts`, `src/lib/server-supabase.ts`, `src/data/languages.ts`,
`src/components/series/publishing-card.tsx` and `new-series-button.tsx`,
`src/app/(dashboard)/page.tsx`, `next.config.ts`, and `src/types/database.ts`; as
installed, supabase-js 2.116.0 (`functions` and `fetchWithAuth`), functions-js
(`FunctionsHttpError`), tus-js-client 4.3.1 (`lib.es5/upload.js`, `error.js`) and Next
16.3.5's `docs/01-app/02-guides/server-actions.md` and `backend-for-frontend.md`.
Cloudflare's pages, read 2026-12-03, under https://developers.cloudflare.com/stream/ (each
page's own date): `manage-video-library/using-webhooks/` (2026-09-30, the error codes),
`viewing-videos/securing-your-stream/` (2026-10-27, the token in the player's address),
`viewing-videos/using-the-stream-player/` (2026-06-19), `edit-videos/adding-captions/`
(2026-10-12), `uploading-videos/direct-creator-uploads/` (2026-10-12),
`uploading-videos/resumable-uploads/` (2026-10-30, chunk sizes) and `faq/` (2026-09-08).
