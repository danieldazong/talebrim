Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D12 — Dashboard: episodes, bulk upload, captions and schedule

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 6.5, § 6.7, § 6.9, § 9.2, § 9.4, § 9.10, § 12.7,
> § 14.2–14.5, § 15.3, § 17 stage 3), the pages of D09 and D11, and the dashboard's code on
> `dev` that day. Review it against the code and AGENTS.md before building ("Review prompt
> D12 against the code and AGENTS.md, and revise it."), then stop.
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
> - **No player in the dashboard:** captions are checked by reading the stored WebVTT, and
>   a video by playing it in Cloudflare's own Stream dashboard. *(Flip: a preview player,
>   which needs an admin playback path in `video-admin` and `hls.js` for Chrome, a new
>   library.)*
> - **The download-status column waits for v1.1:** every value is `none` until then.
>   *(Flip: show it now, as § 14.2 lists it.)*
> - **Home's ember becomes "New series",** and the legacy tiles and chapter queue sit under
>   a "Legacy (read and listen)" heading. *(Flip: leave Home's header as it is.)*
> - **MP4 only** (§ 6.9). *(Flip: also `.mov`.)*
> - **A replaced video's captions don't carry over:** the Replace dialog says so, and the
>   row shows the new video without captions until they're made again. *(Flip: carry
>   them over, which needs a step in `video-admin`.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D11 is done:** Series, the series editor and Tags work, and the owner's first series
   exists as a draft with its poster.
2. **D09's functions are deployed and D10 chose Cloudflare.** If Mux won, D10a rewrites
   this page's upload part first (D10, Part E).
3. **The owner has the first series' episode files** in § 6.9's format, named so the
   numbers sort (`001.mp4`, `002.mp4`…, § 6.5), with the right to publish them, and has read
   them against Apple 1.1.4 (§ 15.3).
4. **Admins can read `episode_like_counts`** (D04) and **`episode_unlocks` restricts
   deletes** (D05, § 9.4), as their verify scripts show.
5. **The owner said yes** to the Cloudflare storage the first series uses (§ 6.3: $5 per
   1,000 minutes stored, prepaid).

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · The files** — *blocks the owner's walkthrough.* One folder per series, the files
numbered. A file over 10 minutes is refused before it uploads (§ 6.9).

**2 · The captions** — *before the series goes live; an evening for a season.* Read each
episode's generated captions (the row's View link) and upload a corrected WebVTT where
needed (§ 6.7: "The owner reviews them for the top series").

**3 · Publishing** — *the stage 3 gate.* Publish the series and set its episodes live or
on a schedule, by yourself, with the agent watching (Checks).

## Part A — the screen, its reads and its actions

1. **The route** (new, *proposed*): `src/app/(dashboard)/series/[seriesId]/episodes/page.tsx`
   with `loading.tsx`, `error.tsx` and `not-found.tsx`; breadcrumb "Series / <title> /
   Episodes", "← Back to <title>". The series editor's Publishing card: D11's
   `TODO(dashboard-episodes)` markers become links here, and the card gains "60 episodes ·
   58 ready" with "Open episodes".
2. **Reads** (in `src/lib/series-queries.ts`), in parallel and in `withRetry`: the episodes
   with both their video rows embedded (the current one through `video_asset_id`, the
   pending one through `pending_video_asset_id`; name the foreign keys as D03 created
   them), and their like counts from `episode_like_counts` (admins read it, § 9.10; no row
   means 0).
3. **Actions** in `src/app/actions/episodes.ts` (new, § 14.4; the action names on this
   page are *proposed*), each starting with `requireAdmin()`, validating with zod,
   returning `ActionResult`, and logging one activity entry per operator action, never one
   per row (bulk import's rule): the batch, the schedule, the delete. Calls to `video-admin` go through one helper,
   `src/lib/video-admin.ts` (new, *proposed*, `server-only`):
   `serverSupabase().functions.invoke("video-admin", { body })`, which carries the admin's
   Clerk token. It turns the function's codes into words (401: "Your session expired.
   Reload the page."; 403: "This account isn't an admin."; 409 `in_use`; 502
   `vendor_failed`: "Cloudflare didn't answer. Try again."). The dashboard never holds
   Cloudflare's token (§ 10.2).

## Part B — the table

4. **Columns** (§ 14.2): the number (mono); the title ("Episode 3", muted, when empty); the
   video, as one labelled pill: Missing (with Upload), Uploading 42% (in this tab), Not
   finished (an `uploading` asset no upload here is sending: Upload again), Processing,
   Ready with its duration (mono `m:ss`), Ready · replacement processing, Error (the reason
   in words, with Retry); access (Free or Locked); the publish time (Draft, Live since …,
   Scheduled …), shown in the browser's time zone, which the column header names
   (*proposed*); captions (one pill per language, Generating, or None with Generate); likes
   (the real count, 0 included: § 12.2's thresholds are for viewers); and a `⋯` menu. A
   Landscape pill warns when width exceeds height (§ 9.2).
5. **Error words** (*proposed*): `ERR_NON_VIDEO` "Not a video file",
   `ERR_DURATION_EXCEED_CONSTRAINT` "Longer than 10 minutes", `ERR_MALFORMED_VIDEO` "The
   file is damaged or in a format Cloudflare can't read", `ERR_DURATION_TOO_SHORT` "Too
   short", `missing_at_vendor` "Cloudflare no longer has this video", anything else
   "Cloudflare couldn't process this video". Retry picks the file again.
6. **The page scrolls, not the table:** the list is this screen's content (the dashboard's
   rule on inner scrolling), with a sticky header and 48px rows. No virtualising: 150 rows
   is bulk import's cap, and the library isn't installed.
7. **The `⋯` menu:** Replace video, Generate captions, Upload captions, View captions (one
   per language), Set free or Set locked, Publish now, Schedule…, Back to draft, Edit
   title, Delete episode. Every item calls `stopPropagation()`, and the menu stays inside
   the card (Actionable Rows).
8. **The toolbar:** ember "Add episodes" (a file picker; the drop zone above the table
   takes the same files), then "Schedule episodes" and "Generate captions for N episodes",
   both outline.

## Part C — the bulk upload (§ 6.5, § 14.3)

9. **Checks in the browser, per file** (§ 6.9): `.mp4`; duration, width and height read
   from the file's metadata, as the narration card reads a duration. Over 600 seconds is
   refused before any upload (Cloudflare would refuse it: D09's `maxDurationSeconds`);
   landscape is a warning.
10. **Numbers from names:** `src/lib/episode-batch.ts` (new, *proposed*, pure), with
    `parseEpisodeFileName()` (`001.mp4`, `ep01`, `episode-1`, `E01` → 1) and
    `planEpisodeBatch()`, modelled on `lib/bulk-import.ts`, which stays as it is. A name with
    no number takes the next free number after the highest, in name order.
11. **The preview, before anything is created:** a row per file with its number
    (editable), name, size and duration, and what it will do: "New episode" (ticked), "Adds
    the video of episode 7" (an episode without one; ticked), "Replaces the video of
    episode 7" (unticked), "Duplicate number in this batch" and "Over 10 minutes" (blocked),
    "Landscape" (a warning). The button reads "Upload 58 videos", counted. At most 150 files.
12. **Confirm:** `createEpisodes(seriesId, rows)` plans again on the server against fresh
    numbers (client and server share `planEpisodeBatch()`, as bulk import shares
    `evaluateBatch`); if the plans disagree, the screen shows the server's and creates
    nothing. Otherwise one insert for the new episodes: number, the title from the name (or
    none), `publish_at` none (a draft), and no `access`: D03's trigger sets it from the free
    count (§ 9.9).
13. **Then one file at a time, in number order** ("upload in turn", § 14.2):
    `startEpisodeUpload({ episodeId, sizeBytes })` → `create_upload` →
    `{ asset_id, upload_url }`, asked for just before that file starts, so no link waits
    out the files before it. The browser sends the file with `tus-js-client` to the link
    (`uploadUrl`, not `endpoint`: the link exists already): `chunkSize` 10 MiB
    (Cloudflare: at least 5 MiB, a multiple of 256 KiB, the same for the whole upload),
    the narration card's `retryDelays`, `storeFingerprintForResuming` false (one-time
    links; the narration card's reasons), and no auth header (the link is the credential).
    On success, `finishEpisodeUpload(assetId)` runs `sync_asset`, and the row shows
    Processing.
14. **Progress counts real work** (the dashboard's Performance Rules): per file, percent and
    bytes from `onProgress`; for the batch, "File 3 of 58 · 1.2 GB of 6.4 GB", from the
    files' own sizes; no estimated time; the bar holds at 100% with its final label.
15. **Failures:** a dropped connection → Retry resumes the same upload while its link
    lives (tus asks Cloudflare for the offset); a link Cloudflare refuses (404, 410) →
    Retry asks for a new one, and the abandoned asset goes to the daily clean-up; any other
    status → its number in the message, and one plain-string console line with the request,
    status and response body (the narration card's lesson). A failed file never stops the
    batch: the next one starts, and the failed row keeps its Retry.
16. **Leaving the page stops the uploads,** so a `beforeunload` prompt guards it while any
    runs (*proposed*). Cancel stops the current file and the rest; the current one's asset
    goes through `delete_asset`. After a reload, a row still `uploading` reads Not finished.
17. **After the upload:** while any row is uploading or processing, the page reads
    `getEpisodeVideoStates(seriesId)` (one small read of the statuses) every 10 seconds
    (*proposed*), and refreshes the route once when a row turns ready. The poll never calls
    Cloudflare: its API limits requests per five minutes (*verify the number at review*).
    "Check status", on a row processing for more than 10 minutes (*proposed*), runs
    `sync_asset`: the way out when a webhook was lost (D09).
18. **Replace video** (§ 6.5, step 7) uses the same pipeline for one file. The current
    video stays live until the new one is ready. The dialog says "Captions don't carry
    over to the new video: generate or upload them again once it's ready."

## Part D — captions (§ 6.7)

19. **Generate,** per row or for every ready episode without captions in the series'
    language, one call at a time. The language is the series' spoken language:
    `audio_language` when the series is dubbed, otherwise `original_language` (§ 9.2; D03
    adds the column and D11 edits it). When it isn't one of Cloudflare's twelve, the admin
    picks one, or uploads WebVTT instead.
    The row shows "Generating English". While rows are generating, the page runs
    `sync_asset` for one of them every 2 seconds at most (*proposed*); it copies a finished
    file into the caption storage and adds its language.
20. **Upload:** a `.vtt` file of at most 1 MB that starts with `WEBVTT`, read in the browser
    and sent through `uploadEpisodeCaptions` → `upload_captions`; it replaces that
    language's file at Cloudflare and in the caption storage.
21. **View:** a signed link of a few minutes to the stored WebVTT, opened in a new tab.
    Cloudflare's Stream dashboard plays a video with its captions (*verify at review*).

## Part E — scheduling, access and deleting (§ 14.3, § 14.5)

22. **Publish now** sets `publish_at` to now, and is refused unless the current video is
    ready (§ 6.5, step 6). **Schedule** stores a date and time picked in the admin's time
    zone as a `timestamptz`; it is refused for an episode with no video or a video in
    error. **Schedule episodes** (§ 14.3, step 5): from episode X to Y, from a date at a
    time, one release every N days with K episodes in each (both 1 by default), with the
    dates previewed before Apply. **Back to draft** clears `publish_at`, after a
    confirmation: viewers who unlocked it can't see it until it is live again. Nothing
    shows to viewers while the series itself is a draft (D11).
23. **Access:** Set free or Set locked, per row: an episode's own access decides (§ 9.2).
    **Edit title:** a dialog.
24. **Delete** (§ 14.5): `deleteEpisode` reads the episode's two video ids, deletes the row,
    then runs `delete_asset` for each. If viewers unlocked it, the database refuses
    (`episode_unlocks` restricts deletes, § 9.4): that refusal (23503) becomes "Viewers have
    unlocked this episode, so it can't be deleted. Replace its video instead.", with a
    Replace video button. Admins can't read `episode_unlocks` (§ 9.10), so the refusal is
    how the dashboard learns it.

## Part F — Home's attention list (§ 14.2)

25. **The Dashboard** (`src/app/(dashboard)/page.tsx`, § 14.2's Home) gains a first card,
    "Series: needs attention" (*proposed*). Each row: a pill for its kind, the series and
    episode, its age, and an Open button that lands where it is fixed:
    - a video in error (an episode's current or pending video) → its row;
    - a series with no poster → the editor's Poster card;
    - an episode scheduled in the next 24 hours, its pill saying whether the video is
      ready → its row;
    - an upload still uploading or processing, with the minutes since it started → its row.

    D14 adds comment reports. The four reads run in parallel, each in `withRetry`; a
    failed one shows its `QueryErrorCard` while the others render, and "Nothing needs
    attention" shows only when all four succeeded ("A failed read must not become a
    confident lie"). The card scrolls inside 304px, as Needs attention does.
26. **Home's header:** ember "New series" (`/series?new=1` opens D11's dialog,
    *proposed*). The three legacy tiles and the chapter queue go under a section heading,
    "Legacy (read and listen)", unchanged inside. Recent activity stays last. "New Story"
    stays on the Stories list.

## Checks

- The dashboard's `typecheck`, `lint` (0 errors, its known warnings) and `build`; every
  verify script still passes.
- **Probes for `lib/episode-batch.ts`** (the dashboard has no test runner): a scratch
  script, as bulk import's 36 probes, covering each name form, no number, duplicates, an
  existing episode with and without a video, the order, and the same plan twice.
- **A browser walkthrough by the agent,** as D11's (headless Edge at 1440 × 1024, a
  throwaway admin), on a throwaway published series with D09's ffmpeg test patterns (five
  short ones, one of 11 minutes, one landscape):
  - the preview's statuses; an upload with its progress read mid-way; DevTools offline for
    a few seconds, then Retry resuming from its offset; Cancel; a reload mid-batch → Not
    finished; Processing → Ready by the webhook; Check status; Replace video;
  - Generate captions (a test pattern has no speech: an empty file or an error proves the
    path); an uploaded WebVTT, then View;
  - a schedule over a range; Publish now refused without a ready video; Back to draft;
  - the likes column after an `episode_likes` row inserted by a scratch script, then
    removed; a delete; the refused delete after an `episode_unlocks` row inserted as the
    server would, then removed;
  - Home's card with each kind, a failed read beside the others, and the legacy section
    unchanged; then every test row and video deleted (`delete_asset`).
- **The owner's walkthrough, the stage 3 gate** (§ 17): they upload their first season,
  generate and correct its captions, publish the series, and set episodes live or on a
  schedule, by themselves. The agent then checks as a guest (no token) that `series_catalog`
  lists the series, that `episodes_catalog` lists the live episodes and no draft or
  scheduled one, and that `playback` answers `free` for episode 1 with a manifest that
  answers 200. Watching it in the app waits for stage 4 (on the iPhone first, by the
  owner's decision of 2026-12-02).

## Record it

- **AGENTS.md** (the app's): a Decisions entry, "D12 as built": the screen and actions,
  what an upload from Lagos measured (minutes per gigabyte), what Cloudflare did, the
  owner's first series live (episodes and minutes), and the new strings for review.
- **The dashboard's AGENTS.md:** Screen Inventory entries for Episodes and Home's new
  card; Upload Rules gains "Video — tus to Cloudflare" (one-time links asked for in turn,
  10 MiB chunks, no fingerprints, resuming within a session, never through the server);
  D09's section names `lib/video-admin.ts` as the dashboard's one caller.
- **The report** ends with § Owner reminders' open items, one line each.

Do not:
- send a video through the Next.js server, or give the browser Cloudflare's token.
- write `video_assets` from the dashboard: only `video-admin` and `video-webhook` do
  (§ 9.10).
- ask for a link before its file is next, upload two files at once, or call Cloudflare
  per row in the poll.
- publish an episode whose video isn't ready, set `access` on insert, or change existing
  episodes' access except by the admin's own action.
- change the legacy chapter queue, the tiles' logic or the Stories screens.
- add comment reports to Home (D14) or the download column (v1.1).
- install `@tanstack/react-virtual`, `hls.js` or any other library.

Sources: architecture § 6.5, § 6.7, § 6.9, § 9.2, § 9.4, § 9.9, § 9.10, § 12.2, § 12.7,
§ 14.2–14.5, § 15.3, § 17 (stage 3); D09's and D11's pages; the dashboard's AGENTS.md
(Upload Rules "Audio — resumable, not standard", Performance Rules, Debugging Playbooks,
Actionable Rows, Prompt Series Notes on prompts 10 and 16); its
`src/components/chapters/chapter-editor-audio-card.tsx` (the tus settings),
`src/lib/bulk-import.ts`, `src/app/actions/bulk-import.ts` and `src/app/(dashboard)/page.tsx`;
Cloudflare's resumable uploads page (chunk sizes; 2026-10-30),
https://developers.cloudflare.com/stream/uploading-videos/resumable-uploads/ .
