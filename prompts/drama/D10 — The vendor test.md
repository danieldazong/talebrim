Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D10 — Video: the vendor test

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 6.2–6.4, § 6.10–6.12, § 7.9, § 13.5, § 17 stage 2,
> § 19.1), D09's page, and Mux's and Cloudflare's pages (Sources). Review it against the
> code and AGENTS.md before building ("Review prompt D10 against the code and AGENTS.md,
> and revise it."), then stop.
>
> **Kind: a test and a decision, with owner setup.** One week of measured playback,
> Cloudflare against Mux (§ 6.4), Cloudflare's open details checked (§ 17, stage 2, item
> 4), and the vendor recorded. No app code and no dashboard code change; the test harness
> and scripts live outside both repositories.
>
> **Why here.** D12's upload screen and the three functions are vendor-specific (§ 6.12);
> deciding after D12 would mean building the upload twice. Stage 2 is done when a test
> episode plays from a signed URL on both phones and the vendor is decided (§ 17): here on
> the iPhone, and on the Android phone in D32a (the owner's decision of 2026-12-02).
>
> **What the test needs that doesn't exist yet,** and what stands in for it:
> - **A player.** The app's player engine is D18, after stage 3. Stand-in: a throwaway Expo
>   project with `expo-video` (§ 7.1, the player D18 installs), run in Expo Go on the
>   owner's iPhone. Expo Go carries `expo-video`, so no build is needed.
> - **The measurement code** (§ 7.9, § 13.5; D18 and D30 write the app's). Stand-in: the
>   harness measures with § 7.9's definitions, so its numbers compare with D30's
>   `playback_quality` events later.
> - **A series to play.** D11 and D12 build the dashboard's series screens. Stand-in: D09's
>   "Video test" series, published for the test week only.
> - **Signed Mux URLs.** `playback` knows Cloudflare only. Stand-in: a scratch script signs
>   them with a Mux signing key.
>
> **The calls the owner may flip:**
> - **The harness is a throwaway Expo project in Expo Go, outside both repositories,** so
>   the app's `package.json` and builds don't change before D18. *(Flip: an admin-only test
>   page in the dashboard using the browser's player: no Expo project, but it measures a
>   browser rather than the app's player, and Android's Chrome would need `hls.js`, a new
>   library.)*
> - **iPhone first** (the owner, 2026-12-02): the vendor is decided on the iPhone's numbers,
>   and the Android phone is measured in D32a against the chosen vendor. The test compares
>   the two delivery networks' reach into Lagos, which both phones share; the player
>   changes both vendors' numbers alike. *(Flip: run the Android half in Expo Go now, before
>   deciding: the harness already runs there.)*
> - **`playback` stays Cloudflare-only during the test;** Mux URLs come from a scratch
>   script. *(Flip: add a Mux branch to the three functions for the week, as § 6.12
>   allows.)*
> - **Reading § 6.4's rule:** decided on mobile data, with Wi-Fi as a check; stall rates
>   below 0.5% of watch time on both vendors count as equal (*proposed*), because "within
>   10%" of a near-zero rate is noise. *(Flip: pool both networks; no floor.)*
> - **Plays:** each episode 20 times per vendor and network (§ 6.4). Wi-Fi plays whole
>   episodes; mobile data the first 60 seconds of each (*proposed*), to keep the owner's
>   data bill down. *(Flip: whole episodes everywhere.)*
> - **After the decision the losing vendor is emptied:** its videos, keys and tokens
>   deleted, and "Video test" deleted with its videos.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D09 is done:** the three functions are deployed and proven, and "Video test" exists
   as a draft with D09's test videos.
2. **The owner has three real episodes** they may use: vertical 9:16, 1080 × 1920, H.264
   and AAC in MP4 with fast start, at most 10 minutes, with speech (§ 6.9; the captions
   check needs speech). Not licensed content that needs DRM (D09's precondition 4).
3. **Expo Go is on the owner's iPhone,** signed in to the same Expo account as the PC's
   terminal (`npx expo login`), which Expo Go needs for a development server
   (`docs/AGENTS-READER-V1.md`, where D02 moves today's AGENTS.md: Decisions — 2026-10-06,
   "iOS starts"; AGENTS.md § Running the
   development build on the phones: the iPhone over Metro).
4. **The owner said yes** to: the Mux account; installing `expo-video` in a throwaway
   project outside both repositories; publishing "Video test" for the test week; the
   mobile data the test uses (estimated in Part C, step 4, before the first mobile
   session); and the one-off MP4 calls of Part D.
5. **Owner tasks 1 and 2 below are done.**

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · Mux** (dashboard.mux.com) — *blocks Part A; fifteen minutes.*
1. Create an account on pay as you go. Mux's pricing page (read 2026-12-02) gives each
   month 100,000 free delivery minutes and a $20 usage credit: the test fits inside both.
2. Settings → Access Tokens → Generate new token: the default environment, with Mux Video
   Read and Write and System Read and Write (the signing-key endpoint is under
   `/system/`; *verify the permission names at review*).
3. Copy the Token ID and the Token Secret **with the copy buttons**, into the dashboard's
   `.env` as `MUX_TOKEN_ID` and `MUX_TOKEN_SECRET` (*proposed*). Tell the agent "done".

**2 · The three episodes** — *blocks Part A.* Put the files in
`C:\Users\PC\Desktop\talebrim-video-test\episodes\` (*proposed*, outside both
repositories, as `talebrim-narration` was), named `001.mp4`, `002.mp4`, `003.mp4`.

**3 · The sessions** (the iPhone, over a week) — *Part C.* Eight sessions of about an hour
or less (four on Wi-Fi, four on mobile data), at the hours you usually watch. The agent
gives one instruction at a time; the phone stays on charge with the screen on.

**4 · Cloudflare's minutes delivered** (dash.cloudflare.com → Stream → its analytics or
the billing usage page; *verify the menu at review*) — *Part D, step 3, the day after the
download check.* Read the minutes delivered for that day and tell the agent. If they don't
settle the question, ask Cloudflare support in writing and forward the answer.

## Part A — the same three episodes on both vendors

1. **Cloudflare:** in "Video test", create episodes 101, 102 and 103 (*proposed* numbers,
   clear of D09's), free, live and published for the week, and upload the three files to
   them through `video-admin` (`create_upload`, then `tus-js-client` from a scratch Node
   script, as D09's proof 1). Wait for the webhook's `ready`.
2. **Mux:** the agent creates a signing key (`POST https://api.mux.com/system/v1/signing-keys`,
   Basic auth with the token) and writes `data.id` and `data.private_key` to `.env` as
   `MUX_SIGNING_KEY_ID` and `MUX_SIGNING_KEY` (*proposed*), never printed. Each file goes up
   by a direct upload (`POST https://api.mux.com/video/v1/uploads`, `new_asset_settings`:
   `playback_policies` `["signed"]`, `video_quality` `"basic"` (the tier § 6.3 priced),
   `passthrough` the episode number, and English `generated_subtitles`), then a `PUT` of the
   file to the returned `url` (in chunks that are multiples of 256 KiB if one `PUT` is
   refused). Poll until the upload names its asset and the asset is `ready`; keep its
   signed playback id.
3. **Captions on both, so neither manifest is lighter:** on Cloudflare, `generate_captions`
   `en` for 101, 102 and 103, and `sync_asset` until ready; then upload 102's generated file
   back with `upload_captions` `en`, so 102 carries an uploaded track (Part D, step 1).
   Mux's English track comes from the upload settings above.

## Part B — the harness

1. In `C:\Users\PC\Desktop\talebrim-video-test\` (*proposed*), create a blank TypeScript
   Expo project for the SDK of the Expo Go on the iPhone (record it; say so if it isn't the
   app's SDK 57), and `npx expo install expo-video @react-native-community/netinfo
   @react-native-async-storage/async-storage`. It never enters either repository.
2. **One screen:** a Start button, the network (NetInfo's `type`, and
   `details.cellularGeneration` on mobile data), "Play 12 of 30", and the last result.
3. **The playlist:** each (vendor, episode) pair five times per session (*proposed*: about
   an hour on Wi-Fi), shuffled, so a network's ups and downs fall on both vendors.
   Sessions go on until every pair has § 6.4's 20 plays on each network.
4. **Each play** (§ 7.9's definitions): a new player, `createVideoPlayer(null)`, in a
   full-screen `VideoView` (`nativeControls={false}`, `contentFit="cover"`), then
   `replaceAsync()` with the source and `play()`. **Time to first frame** runs from the
   `replaceAsync()` call to `onFirstFrameRender`: a cold start, with nothing prefetched,
   which is where the vendors differ. **A stall** is a `statusChange` to `loading` after the
   first frame, timed until it leaves `loading`. The window is the whole episode on Wi-Fi
   (`playToEnd`) and 60 seconds on mobile data. Caching stays off (`useCaching`, off by
   default: *verify*). A `statusChange` to `error`, or no first frame within 20 seconds
   (*proposed*), records a failure. Then `release()`, two seconds' pause, the next play.
5. **Each result is saved on the phone** at once (AsyncStorage): vendor, episode, play,
   network and generation, `ttff_ms`, `stalls`, `stall_ms`, `watched_ms`, `error`, time,
   and `data_saver` false (§ 7.9's field; the app has no data saver yet).
6. **No secret is in the project.** Before each session the agent writes `session.json`:
   six HLS URLs valid 6 hours, Cloudflare's from `playback` called as a guest (which also
   re-proves it daily), Mux's signed by a scratch script (`sub` the playback id, `aud` `v`,
   `kid`, `exp` in 6 hours). The file is deleted after the session.

## Part C — the sessions, on the iPhone

1. Start the harness's Metro on its own port (`npx expo start --go --port 8082`): two Metro
   servers on one port clash, and the app's uses 8081. The owner opens it in Expo Go.
2. **Wi-Fi sessions:** the phone on the home Wi-Fi.
3. **Mobile-data sessions:** load the harness on Wi-Fi, then turn Wi-Fi off; the bundle and
   URLs stay loaded, and results wait on the phone until Wi-Fi is back.
4. **Before the first mobile session,** the agent estimates its data from the renditions
   the Wi-Fi sessions played (`availableVideoTracks` and the track in use; *verify the
   property names on SDK 57's page*) and tells the owner the megabytes; the session waits
   for their yes.
5. **After each session,** the agent reads the results over Metro's inspector (AGENTS.md,
   "Learned on 2026-10-06": the origin is the harness's own `http://127.0.0.1:8082`),
   appends them to `results.csv` in the test folder, and clears them from the phone.
6. **A second tester** in the US or Brazil (§ 6.4) is optional: it needs the harness
   reachable from outside the PC and an Expo account. Recommended: skip.

## Part D — Cloudflare's open details

1. **Captions in the HLS manifest** (§ 6.7, § 7.10, item 2): fetch the signed master
   manifests of 101 (generated) and 102 (uploaded) and look for `#EXT-X-MEDIA:TYPE=SUBTITLES`.
   In the harness, list `availableSubtitleTracks` for both on the iPhone. If a subtitle
   playlist leads to a WebVTT file the signed path serves, say so: D09's flip on
   `caption_urls` depends on it.
2. **The ladder and the data saver** (§ 6.10): each vendor's renditions (`RESOLUTION`,
   `BANDWIDTH`) from its master manifest; and Cloudflare's `clientBandwidthHint` (its pages
   disagree: the rendition nearest the hint, or a minimum bitrate): fetch the manifest with
   `?clientBandwidthHint=1` and record what remains. D29 builds the data saver on this.
3. **The MP4 for v1.1** (§ 6.11): a one-off `POST .../stream/{uid}/downloads` for 101 with
   the API token from `.env`; poll until `ready`; sign a scratch token with `downloadable`
   true for 30 minutes; download `/downloads/default.mp4`; read its width, height and size
   with `ffprobe`. Then billing: on one day, download it fully three times and fetch its
   first 10% once (a `Range` request). Per-download billing (Cloudflare's downloads page:
   "billed in the same way as streaming") adds about 4 × the duration; billing by bytes
   delivered (another of its pages), about 3.1 ×. Owner task 4 reads which. Then delete
   the download (`DELETE .../downloads`).
4. **DRM** only if D01's answer named licensed content (D09 would have stopped first):
   otherwise not checked, and said so.

## Part E — decide

1. **Per vendor and network:** median and 90th-percentile time to first frame, the stall
   rate (stall time ÷ watch time, as § 19.1 counts it), stalls per play, and failures.
2. **The rule** (§ 6.4): Mux if both its median time to first frame and its stall rate are
   within 10% of Cloudflare's on mobile data, because it is cheaper at 720p; otherwise
   Cloudflare. Wi-Fi is reported beside it; if it points the other way, keep Cloudflare.
   Show the numbers and the reading; a near miss is said to be one, and the owner decides.
3. **If Mux wins,** the agent writes "D10a — Video: move to Mux" (*proposed*; a lettered
   prompt, README "Numbering") before D12 is reviewed. What changes (§ 6.12):
   - `_shared/stream.ts` gives way to a Mux module (*proposed* `_shared/mux.ts`).
     `video-admin`: direct uploads (`POST /video/v1/uploads`, signed policy, basic quality,
     `passthrough` the episode id, generated captions at creation); `sync_asset` from
     `GET /video/v1/assets/{id}`; deletes through `DELETE /video/v1/assets/{id}`; uploaded
     captions as text tracks, which Mux pulls from a URL.
   - `video-webhook`: the `Mux-Signature` header (`t=…,v1=…`), HMAC-SHA256 of
     `t + "." + body`; `video.asset.ready`, `video.asset.errored`,
     `video.upload.asset_created`, `video.asset.track.ready`.
   - `playback`: `sub` the signed playback id, `aud` `v` for the manifest and captions and
     `t` for thumbnails, whose `time` goes inside the claims (Mux: query parameters break
     the signature). URLs `https://stream.mux.com/{id}.m3u8?token=…`,
     `https://image.mux.com/{id}/thumbnail.jpg?token=…`, and captions at
     `https://stream.mux.com/{id}/text/{track}.vtt`, which may make the caption storage's
     copies unnecessary.
   - `video_assets`: `provider` `mux`, with `provider_playback_id` (already in § 9.2).
   - Secrets `MUX_TOKEN_ID`, `MUX_TOKEN_SECRET`, `MUX_SIGNING_KEY_ID`, `MUX_SIGNING_KEY`,
     `MUX_WEBHOOK_SECRET` (*proposed*) replace the Cloudflare ones.
   - D12: no tus. Mux's UpChunk (a new library: the owner's yes) or a chunked `PUT` of our
     own, in multiples of 256 KiB. D12 is revised before it is built.
   - The app: nothing (§ 6.12); D29 rechecks the data saver's cap on Mux's ladder. D11:
     nothing. The costs: § 6.3.
4. **Tidy the losing side.** Cloudflare wins: delete the Mux assets and the signing key
   through the API, the owner revokes the access token, and the four `MUX_` values leave
   `.env`. Mux wins: D10a moves the videos and retires Cloudflare's key, webhook and token.
   Either way, delete "Video test": its episodes, then their videos (`delete_asset`), then
   the series.

## Checks

- `results.csv` holds every planned play, or names it as failed; the counts per vendor,
  episode and network match the plan.
- The rule was applied and both medians and stall rates are shown.
- Part D's four answers are recorded, each with what it was read from.
- Stage 2's "plays from a signed URL" is met on the iPhone; the Android phone is repeated
  in D32a against the chosen vendor, and nothing claims it was measured here.
- `git status` in both repositories shows nothing but the records below (and, if Mux won,
  D10a's page).

## Record it

- **AGENTS.md** (the app's): a Decisions entry, "D10 as built": the dates, places,
  networks and Expo Go's SDK; the results table; the decision with the rule's reading;
  Part D's answers (captions per kind, the ladders, `clientBandwidthHint`, the MP4's
  resolution and billing); and what was deleted.
- **The dashboard's AGENTS.md:** one line in D09's section on the video functions: the
  vendor, and a pointer to the app's entry.
- **The report** ends with § Owner reminders' open items, one line each (the Mux account
  leaves them when it is emptied).

Do not:
- install anything in the app's or the dashboard's `package.json`, or copy the harness,
  `session.json`, the results or the episode files into either repository.
- keep a signed URL past its session, or print a token, key or URL.
- change the three functions for Mux during the test (unless the owner flipped that call),
  or leave "Video test" published after the test week.
- measure with caching on, with a prefetched source, or on a phone other than the one
  named in the results; never report the Android phone as measured.
- decide outside the rule without saying so; a close result goes to the owner.

Sources: architecture § 6.2–6.4, § 6.7, § 6.10–6.12, § 7.1, § 7.9, § 7.10, § 13.2, § 13.5,
§ 17 (stage 2), § 19.1; D09's page; AGENTS.md § Running the development build on the phones.
Read 2026-12-02: Mux, https://www.mux.com/docs/guides/secure-video-playback ,
https://www.mux.com/docs/guides/upload-files-directly ,
https://www.mux.com/docs/pricing/overview ,
https://www.mux.com/docs/guides/add-autogenerated-captions-and-use-transcripts ;
Cloudflare Stream, https://developers.cloudflare.com/stream/viewing-videos/download-videos/
(2026-11-10), https://developers.cloudflare.com/stream/viewing-videos/using-own-player/
(`clientBandwidthHint`), https://developers.cloudflare.com/stream/edit-videos/adding-captions/
(2026-10-12); Expo, https://docs.expo.dev/versions/v57.0.0/sdk/video/ (as the architecture
read it on 2026-12-01).
