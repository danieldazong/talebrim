Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D09 — Video: Cloudflare Stream and the three functions

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 6, § 10.1–10.3, § 10.9, § 10.10, § 17 stage 2,
> § 18.2), the dashboard's functions on `dev` that day, and Cloudflare Stream's pages
> (Sources). Review it against the code and AGENTS.md before building ("Review prompt D09
> against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work, with owner setup.** Three Edge Functions, their secrets, one
> scheduled job and proofs over HTTP, all in the dashboard repository. No app code, no
> dashboard screen.
>
> **Why here.** Stage 1 built the tables and `playback_grants()`, but nothing can play:
> there is no video service, no upload path and no signed URL. D10's vendor test and D12's
> bulk upload stand on these functions, and every rule of § 6.6 is enforced here.
>
> **The calls the owner may flip:**
> - **`video-admin` gets two actions § 10.2 doesn't list:** `sync_asset` (read a video's
>   state and captions from Cloudflare and apply them as the webhook would) and `cleanup`
>   (§ 10.9's daily job). Cloudflare documents no webhook retries, so a lost delivery
>   would leave a row "processing" for ever; `sync_asset` is the way out (the dashboard's
>   playbook, "Leave a way out of every terminal state"). *(Flip: webhook only.)*
> - **Captions are copied into the caption storage D03 built,** and `playback` signs the
>   copies: Cloudflare serves a WebVTT file only through its API, with a token that never
>   leaves `video-admin`. *(Flip: the subtitle playlists of the signed manifest, if D10
>   finds them there.)*
> - **Downloads wait for v1.1:** no `enable_download`, and `playback` refuses
>   `kind: "download"`. D10 checks the MP4 with one-off calls. *(Flip: build both now.)*
> - **Every upload goes through `pending_video_asset_id`,** a first video too; the webhook
>   promotes it when ready. One rule for both cases. *(Flip: an episode with no video
>   points `video_asset_id` at the new upload at once.)*
> - **The proofs use a throwaway admin** with an unguessable address, signed in by a
>   short-lived Clerk sign-in token and deleted at the end. *(Flip: the owner's own admin
>   account, its sessions revoked afterwards.)*
> - **The test videos are 12-second ffmpeg test patterns,** shown to no one. *(Flip: a
>   short clip of the owner's.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D08 is done:** stage 1's verify scripts pass live, and the regenerated
   `src/types/database.ts` (both repositories) holds `series`, `episodes`, `video_assets`
   and `playback_grants`.
2. **`playback_grants(p_user_id, p_episode_ids)` returns what `playback` needs:** per
   episode, its state (`free`, `unlocked`, `member`, `locked`, `unavailable`), and for a
   playable one its current video's `video_assets.id`, `provider`, `provider_asset_id`,
   `thumbnail_seconds` and `caption_languages`. Read D05's page and the types; a missing
   column is D05's to add.
3. **The caption storage exists** (README, D03's row): private, readable by admins. This
   page calls the bucket `captions` (*proposed*); use D03's name.
4. **The owner answered D01's question 1** (2026-12-02): Talebrim creates every series and
   only its admins upload them, so there is no licensed content and no DRM. If that ever
   changes to licensed studio content that needs DRM, stop: § 6.4 says revisit the vendor
   first.
5. **Stream is on** (D01, owner task 1), and the owner has done owner task 1 below.
6. **The owner said yes** to: making the signing key and the webhook through the API,
   setting the secrets, deploying the three functions, Part D's migration, and Part E's
   test series, test videos and throwaway accounts.

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · Cloudflare: an API token for Stream** (dash.cloudflare.com, the account where Stream
is on) — *blocks this page; ten minutes.*
1. Manage Account → Account API Tokens → Create Token → Custom token (or, if only personal
   tokens are offered, My Profile → API Tokens). *Verify the menu at review.*
2. Name `talebrim-stream` (*proposed*). Permission: Account · Stream · Edit ("Stream Write"
   in the API reference), nothing else. Resources: this account only.
3. Create it and **copy it with the copy button, never the reveal eye** (the dashboard's
   AGENTS.md, Deferred Security Tasks 1). Paste it into the dashboard's `.env` as
   `CLOUDFLARE_STREAM_API_TOKEN`. Cloudflare shows it once.
4. Copy the Account ID (the account's home page, right-hand column) into the same `.env`
   as `CLOUDFLARE_ACCOUNT_ID`. Tell the agent "done"; never paste a value into the chat.

The signing key and the webhook need nothing from you: the agent makes them through the
API (Part A) and never shows their values.

## Part A — the Cloudflare settings, read and written without printing

Every script is a scratch script outside both repositories. It reads the dashboard's
`.env` in-process and prints status codes and "written", never a value
(`docs/AGENTS-READER-V1.md`, where D02 moves today's AGENTS.md: Decisions — 2026-10-01,
"Account deletion removes the reader's analytics").
1. **Check both values exist by name** and the token works:
   `GET https://api.cloudflare.com/client/v4/accounts/{CLOUDFLARE_ACCOUNT_ID}/stream?limit=1`
   answers 200. Anything else: stop and report the code.
2. **The signing key:** `POST .../accounts/{id}/stream/keys`. Write `result.id` to `.env`
   as `CLOUDFLARE_STREAM_SIGNING_KEY_ID` and `result.jwk` (base64, as returned) as
   `CLOUDFLARE_STREAM_SIGNING_KEY`. Keep the `pem` nowhere. Both are shown once.
3. **The webhook** (one per account): `GET .../accounts/{id}/stream/webhook` first; if
   one exists for another URL, stop and ask. Otherwise `PUT` it with
   `{"notificationUrl":"https://fwjrdzzdtshbqrfkgivd.supabase.co/functions/v1/video-webhook"}`
   and write `result.secret` to `.env` as `CLOUDFLARE_STREAM_WEBHOOK_SECRET`.
4. **The clean-up secret:** a long random value, made as `NOTIFY_CRON_SECRET` was, in
   `.env` as `VIDEO_CLEANUP_SECRET` (*proposed*) and in Vault as `video_cleanup_secret`
   (*proposed*, `vault.create_secret()`).
5. **The function secrets,** set through a temporary env file deleted afterwards
   (`npx supabase secrets set --env-file <file> --project-ref fwjrdzzdtshbqrfkgivd`), each
   confirmed by its stored digest against one computed locally. § 10.10's names, plus
   `VIDEO_CLEANUP_SECRET`. `CLERK_ISSUER` is already set (`delete-account`).
   `CLOUDFLARE_STREAM_CUSTOMER_CODE` follows the first upload (Part E, proof 2).

## Part B — one module that knows Cloudflare

`supabase/functions/_shared/stream.ts` (new, *proposed*): the only code that calls
Cloudflare (§ 6.12), used by the three functions alone.
- **The API**, with `CLOUDFLARE_STREAM_API_TOKEN`: create a direct upload; read a video
  (`GET .../stream/{uid}`); delete one (`DELETE`, a 404 counts as done); list its
  captions; generate one (`POST .../captions/{lang}/generate`); upload a WebVTT
  (`PUT .../captions/{lang}`, multipart field `file`); read one (`.../captions/{lang}/vtt`).
  A non-2xx answer throws with Cloudflare's error code, never its body.
- **Signing:** decode the base64 JWK, import it once per instance (`jose`'s `importJWK`;
  the other functions already use `jose`), and sign RS256 with header `kid` =
  `CLOUDFLARE_STREAM_SIGNING_KEY_ID` and claims `sub` (the video's uid) and `exp` (now + 6
  hours, § 6.6). No `nbf`, `accessRules` or `downloadable`.
- **The webhook check:** parse `Webhook-Signature` (`time=<unix>,sig1=<hex>`), compute
  HMAC-SHA256 of `time + "." + <raw body>` with `CLOUDFLARE_STREAM_WEBHOOK_SECRET`, compare
  in constant time (`revenuecat-webhook`'s `sameSecret()`), and refuse a `time` more than
  300 seconds from now (§ 10.3).
- **`applyVideoState()`** (*proposed*), the one writer of a video's state (the webhook and
  `sync_asset`). Cloudflare's `status.state` maps to `video_assets.status`: `pendingupload`
  → `uploading`; `downloading`, `queued`, `inprogress` → `processing`; `ready` (or
  `readyToStream` true) → `ready`; `error` → `error`, `error_reason` from
  `errorReasonCode` (the webhook page also prints `errReasonCode`: read both). It records
  `duration_seconds`, `width` and `height` (`-1` means unknown: store null). On `ready` it
  promotes: the episode whose `pending_video_asset_id` is this asset gets `video_asset_id`
  = it and `pending_video_asset_id` = null, and the asset it replaced gets `delete_after`
  = now + 7 days (§ 6.5, step 7). A repeat changes nothing.
- The service client is built as `_shared/entitlements.ts`'s `mirrorDatabase()` builds it.

`supabase/functions/_shared/clerk.ts` (new, *proposed*): `sync-entitlement`'s
`verifiedClaims()`, moved here for the two new functions that take a Clerk token. The
three existing functions keep their copies: rewriting them isn't this page's work.

## Part C — the three functions

Each is deployed with `verify_jwt` off and gets a commented `supabase/config.toml` entry,
as the five before it. Each answers CORS with supabase-js's `corsHeaders`, 405 to methods
other than `POST` and `OPTIONS`, and 500 `not_configured` when a secret is missing. Logs
hold counts and codes only: never a URL, token, upload link or id.

**`playback`** (§ 10.1, § 6.6):
1. **Who calls.** Decode the bearer's payload unverified. A JWT whose `iss` is
   `CLERK_ISSUER` is verified (`_shared/clerk.ts`) and, if that fails, answered 401, never
   as a guest. Anything else (no header, or the publishable key supabase-js sends when
   signed out) is a guest. *Verify at review what the app's client sends (D17, D18).*
2. **Input** `{ episode_ids: uuid[], kind: "stream" }`: 1 to 10 distinct uuids, or 400.
   `kind` may be left out; `"download"` answers 400 `not_in_v1` (*proposed*).
3. **One query:** `playback_grants(user_id, episode_ids)` with the service client. The
   lock rule lives there (`can_watch_episode()`), never here.
4. **Each playable episode** (`free`, `unlocked`, `member`; provider `cloudflare_stream`)
   gets one token, which stands in for the video's id:
   `hls_url` = `https://customer-{CODE}.cloudflarestream.com/{token}/manifest/video.m3u8`,
   `thumbnail_url` = the same host and token with
   `/thumbnails/thumbnail.jpg?time={thumbnail_seconds}s` (query parameters aren't signed,
   so the app may add `height`: *verify in Part E*), `caption_urls` = one signed URL per
   language in `caption_languages`, at `<video_asset_id>/<lang>.vtt` in the caption
   storage (*proposed*), all from one `createSignedUrls()` call, valid 6 hours (a missing
   file drops its language), and `expires_at` = the token's `exp`.
5. **Answer** `200 { episodes: [{ episode_id, status, hls_url?, thumbnail_url?,
   caption_urls?, expires_at? }] }` (the envelope and `episode_id` *proposed*), in the
   request's order, `Cache-Control: no-store`. Locked and unavailable ones carry no URL.
   No vendor id is a field. Nothing is cached on the server. The manifest is the full
   ladder: capping it for the data saver is D10's check and D29's work (§ 6.10).

**`video-admin`** (§ 10.2, § 6.5, § 6.7):
- **Who may call:** a verified Clerk token whose nested `metadata.role` is `admin`
  (rule 4); any other token 403, none 401. One exception: `cleanup` with
  `x-video-cleanup-secret` (*proposed*) equal to `VIDEO_CLEANUP_SECRET` (constant time).
  That header with any other action: 403.
- **`create_upload { episode_id, size_bytes }`:** the episode exists (else 404
  `episode_not_found`); `size_bytes` between 1 and Cloudflare's 30 GB. Then
  `POST .../accounts/{id}/stream?direct_user=true` with `Tus-Resumable: 1.0.0`,
  `Upload-Length` and `Upload-Metadata`: `maxDurationSeconds` 600 (§ 6.9),
  `requiresignedurls` (no value), `name` = the episode id, `expiry` 6 hours ahead
  (*proposed*; the default and maximum aren't documented: *verify at review*). The upload
  URL is the `Location` header; the uid is `stream-media-id` (never parse the URL; *verify
  `direct_user=true` sends it*). Insert the `video_assets` row (`cloudflare_stream`, the
  uid, `uploading`, `created_by` the admin's Clerk id); give any earlier pending asset of
  the episode `delete_after` = now; point `pending_video_asset_id` at the new row. Answer
  `{ asset_id, upload_url }`.
- **`sync_asset { asset_id }`** (*proposed*): read the video and `applyVideoState()` it;
  copy each `ready` caption not yet stored (read its VTT, store it, add its language to
  `caption_languages`). Answer `{ status, error_reason, duration_seconds,
  caption_languages, captions_in_progress }`. A video Cloudflare no longer has becomes
  `error`, reason `missing_at_vendor` (*proposed*).
- **`generate_captions { asset_id, language }`:** the asset is `ready` and the language one
  of Cloudflare's twelve (§ 6.2), else 400. Answer Cloudflare's `status`. The copy waits
  for `sync_asset`: Cloudflare sends no webhook for captions.
- **`upload_captions { asset_id, language, vtt }`:** a BCP 47 tag and text starting with
  `WEBVTT`, at most 1 MB (*proposed*; Cloudflare allows 10). Send it to Cloudflare (the
  manifest's copy, the player's fallback, § 6.7), store it at `<asset_id>/<lang>.vtt` with
  `upsert` and a 60-second `cacheControl` (*proposed*, so a corrected file shows within a
  minute), and add the language.
- **`delete_asset { asset_id }`:** 409 `in_use` while an episode's `video_asset_id` names
  it (replace the video instead). Otherwise clear any `pending_video_asset_id` naming it,
  then delete the video at Cloudflare, its caption copies and the row. If Cloudflare
  fails, set `delete_after` = now (the daily job retries) and answer 502 `vendor_failed`.
- **`cleanup`** (*proposed*, the schedule only, § 10.9): assets past `delete_after`, and
  assets still `uploading` 24 hours after `created_at` (unhooked from their episode first),
  are deleted as `delete_asset` deletes them. An episode's current video is never deleted:
  its `delete_after` is cleared and counted. One failure never stops the rest. Answer the
  counts.
- `enable_download` (v1.1) is not built.

**`video-webhook`** (§ 10.3): read the raw body, check the signature and time (401
`bad_signature` or `stale`), find the asset by `provider_asset_id` = `uid` (an unknown uid
answers 200 and changes nothing), `applyVideoState()` from `status`, `readyToStream`,
`duration` and `input`, answer 200. A database failure answers 500. § 6.5 and § 10.3 also
say "size", but § 9.2's `video_assets` has no size column: record nothing more, unless D03
added one (check at review).

## Part D — the daily clean-up

A migration in `supabase/migrations/` (`<timestamp>_video_cleanup_schedule.sql`,
*proposed*), written like `20260928130000_notify_new_chapters_schedule.sql`:
`cron.schedule('video-cleanup', '17 3 * * *', …)` (*proposed*, daily at 03:17 UTC) posts
`{"action":"cleanup"}` to `video-admin` through `net.http_post`, reading
`x-video-cleanup-secret` from Vault at each run. Additive; pushed with the owner's yes once
the function is deployed and both copies of the secret exist. The types don't change.

## Part E — proofs over HTTP

**Test data,** made by scratch scripts with the project's secret key, read in-process:
- a published series, "Video test" (*proposed*, slug `video-test`): episode 1 free and
  live, 2 locked and live, 3 locked and scheduled for tomorrow, 4 free and live with no
  video; and a draft series with one live episode;
- test videos from ffmpeg (it converted the narration on 2026-09-28; *check the PATH*):
  `ffmpeg -f lavfi -i testsrc2=size=1080x1920:rate=30 -f lavfi -i sine=frequency=440
  -t 12 -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart test.mp4`, and a small
  text file named `broken.mp4`;
- throwaway accounts through Clerk's Backend API on the development instance: viewers A
  and B, and an admin (`public_metadata.role` `admin`). The live dashboard runs on that
  instance, so the admin gets an unguessable `example.com` address, written down nowhere,
  and a sign-in token instead of the fixed test code. Session tokens are minted through
  the Backend API and used at once (they live 60 seconds).

**The proofs** (§ 17, stage 2), each with its expected answer:
1. **An upload becomes ready.** As the admin, `create_upload` for episode 1; a scratch
   Node script sends `test.mp4` with the dashboard's installed `tus-js-client`
   (`uploadUrl` set; 10 MiB chunks: Cloudflare wants at least 5 MiB, in multiples of
   256 KiB). The webhook marks the row `ready` with duration, width and height, and
   episode 1's `video_asset_id` points at it.
2. **The customer code:** the `customer-…` host of `playback.hls` in `GET .../stream/{uid}`
   → `.env` as `CLOUDFLARE_STREAM_CUSTOMER_CODE` → set as in Part A, step 5. Then upload
   videos for episodes 2 and 3 and the draft series' episode.
3. **The error path:** `broken.mp4` → the row is `error`, with Cloudflare's reason code.
4. **A guest plays a free episode:** `playback`, no token, episode 1 → `free`; the
   manifest answers 200 with `#EXTM3U`, and so do its first variant playlist and first
   segment; the thumbnail answers 200 `image/jpeg`, with and without an added `height`.
5. **A locked episode is refused:** episode 2 → `locked`, no URL, for the guest and for
   viewer A.
6. **An unlocked episode, and a subscriber, play:** viewer A with an `episode_unlocks` row
   inserted as the server would, then removed → `unlocked`, URLs that play; viewer B with
   an `entitlements` row written as the functions write it (`ad_free` until D27), then
   removed → `member`.
7. **An expired token is refused,** both kinds: a token the scratch script signs with the
   key from `.env` for 30 seconds, fetched a minute later → refused by Cloudflare; the
   bare uid in place of a token → refused; an expired Clerk token to `playback` → 401.
8. **Unavailable and bad input:** episodes 3 and 4, the draft series' episode and an
   unknown uuid → `unavailable`, no URL; eleven ids, a malformed id, `kind: "download"` →
   400; `GET` → 405; `OPTIONS` → 200 with CORS.
9. **Captions:** `generate_captions` `en` on episode 1, then `sync_asset` until Cloudflare
   answers (a test pattern has no speech, so `ready` with an empty file or `error` both
   prove the path; D10 proves real speech). `upload_captions` `fr` with a three-cue WebVTT
   written for the test → `caption_languages` holds `fr`, and `caption_urls.fr` answers
   200 with `WEBVTT`.
10. **A replacement and the clean-up:** another `create_upload` and upload for episode 1 →
    the new asset waits as pending, is promoted when ready, and the old one gets
    `delete_after` 7 days ahead. Back-date it and post `cleanup` with the secret → the old
    video answers 404 at Cloudflare and its row is gone; a back-dated `uploading` row
    goes too. `cleanup` with no secret, a wrong one or an admin's token → 401 or 403.
11. **`video-admin`'s door:** no token 401, a garbage token 401, viewer A 403, an unknown
    action 400, `delete_asset` on episode 1's current video 409.
12. **`video-webhook`'s door:** no signature, a wrong one, a correct one ten minutes old →
    401; a correctly signed repeat of proof 1's body → 200, nothing changes.
13. **Logs** (Supabase dashboard → Edge Functions): no URL, token, upload link or id.

**Afterwards:** remove the unlock and entitlement rows; delete the throwaway accounts
(viewers through `delete-account`, the admin through Clerk's Backend API); delete the
draft series and the broken asset. Set "Video test" back to draft and keep its videos for
D10, which deletes them at its end.

## Checks

- `deno check` passes for the three functions and both shared modules.
- The dashboard's `typecheck`, `lint` (0 errors, its known warnings) and `build` pass.
- Every verify script passes live: the six in § 9.13's table and stage 1's new ones,
  `drama_playback_grants.sql` among them.
- `cron.job` lists `video-cleanup`, and its first run's answer in `net._http_response` is
  200 with its counts.
- **Phones:** nothing plays on a phone here. D10 plays a signed episode on the owner's
  iPhone in Expo Go (stage 2's "both phones", iPhone first by the owner's decision of
  2026-12-02); the Android phone is repeated in D32a.

## Record it

- **AGENTS.md** (the app's): a Decisions entry, "D09 as built": the secrets by name, the
  functions and their deploys, the schedule, each proof with its answer, what Cloudflare's
  API showed that its pages don't say (the `stream-media-id` header on a direct upload,
  `expiry`'s default and maximum, a thumbnail's added `height`), and the test series left
  as a draft.
- **The dashboard's AGENTS.md,** Data Model Notes: a section on the three functions, in the
  shape of the `delete-account` one: callers, credentials, secrets by name, the deploy
  command (`npx supabase functions deploy <name> --no-verify-jwt --use-api --project-ref
  fwjrdzzdtshbqrfkgivd`), the schedule, how to read a run, and how to rotate the webhook
  secret and the signing key.
- **The report** ends with § Owner reminders' open items, one line each.

Do not:
- print, log or paste a token, key, secret, upload link or signed URL, or put one in a
  repository file or the app's `.env.local`; both repositories are public.
- decide access anywhere but `playback_grants()`, or trust an unsigned webhook body.
- let anything but `video-admin` and `video-webhook` write `video_assets`, or let the
  dashboard hold the Cloudflare token (§ 10.2).
- change a stage 1 table, view, policy or function: a missing column is its prompt's.
- replace the account's webhook if Cloudflare already holds one for another URL.
- build `enable_download`, sign a `downloadable` token for viewers, or add country rules.
- leave a throwaway account, unlock or entitlement row behind, or write down the
  throwaway admin's address.

Sources: architecture § 6, § 10.1–10.3, § 10.9, § 10.10, § 17 (stage 2), § 18.2; the
dashboard's `supabase/functions/` (`sync-entitlement`, `delete-account`,
`revenuecat-webhook`, `notify-new-chapters`, `_shared/entitlements.ts`),
`supabase/migrations/20260928130000_notify_new_chapters_schedule.sql`,
`supabase/config.toml`; `docs/AGENTS-READER-V1.md`, Decisions — 2026-09-28 (the alert job's
secret), 2026-10-01 ("M11 as built", "Account deletion removes the reader's analytics") and
2026-10-02 (prompt 22a's proofs). Cloudflare Stream's pages under
https://developers.cloudflare.com/stream/ , read 2026-12-02 (each page's own date):
`uploading-videos/direct-creator-uploads/` (2026-10-12), `uploading-videos/resumable-uploads/`
(2026-10-30), `viewing-videos/securing-your-stream/` (2026-10-27),
`manage-video-library/using-webhooks/` (2026-09-30), `edit-videos/adding-captions/`
(2026-10-12), `viewing-videos/displaying-thumbnails/` (2026-04-21); and the API reference
(signing keys, a video's details, deleting a video),
https://developers.cloudflare.com/api/resources/stream/ .
