Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D11 — Dashboard: series and tags

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 2.1, § 6.8, § 9.2, § 12.1, § 14.1–14.5, § 15.3)
> and the dashboard's code on `dev` that day.
> **Reviewed 2026-12-02**, after D08's build, with D09 and D10 not built, against both
> repositories (`micro-drama`, `dev`), the live project, D03 to D08 as built, the pages
> that read this one (D10, D12, D13, D15, D17, D20, D35) and AGENTS.md ("Review prompt
> D11 against the code and AGENTS.md, and revise it. D11 may go before D09 and D10.").
> Checked then: none of this page's routes, actions or files exists; D03's objects are live
> and hold no series, episode, video or tag; `app_config`'s row reads; the `posters` bucket
> is public, 2 MB, `image/webp` only; `clapperboard` and `tags` are in the installed
> lucide-react 1.46.0, and react-hook-form 7.88.0 has `resetDefaultValues()`; Edge is
> installed and Node 24 has its own WebSocket, so a script can drive Edge's DevTools with no
> library; `origin/main` is 12 commits behind `dev`, which adds no screen of its own
> (`src/types/database.ts` only). Reads that changed nothing, over the live API: every
> read of step 3 answers 200 with the foreign key named, and the episodes' video answers
> 300 (`PGRST201`) without it, because `episodes` points at `video_assets` twice. Findings
> that changed the page:
> - **D11 goes before D09 and D10** (the owner, 2026-12-02). Nothing here needs video, so
>   the walkthrough's throwaway admin is defined on this page, not in D09's.
> - **Two choices went against the owner's decisions.** The editor offered General, though
>   every series is `mature_17` (AGENTS.md, Content Rules; § 15.3), and AI-made, which waits
>   until after launch (D01's question 1). Neither is offered now (step 9).
> - **A poster could have been refused.** `prepareCover()` hands back the original JPG or
>   PNG when its WebP is no smaller, and the bucket takes WebP only. Posters always convert
>   now (step 9).
> - **Activity entries can name their series.** D03 gave `activity_log` a `series_id` for
>   this; the page said the entries carry no id (step 4).
> - **The activity card would have misread them:** it counts any repeat as chapters, so two
>   saves would read "2 chapters Moon Bride — series updated" (step 4).
> - **The slug stays editable until the first publish** (§ 14.2); the page fixed it at
>   creation. A title with no Latin letter gave an empty slug, which the database refuses
>   (steps 5 and 9).
> - **A refused delete would show raw Postgres text:** `describeDbError()` passes an unknown
>   code's message through, so the actions answer 23503 themselves (steps 5 and 6).
> - **Two reading helpers are private,** not one: `withRetry()` and `fail()` (step 3).
> - **The series table keeps only a poster's path and size in pixels,** so the Poster card
>   can't show a file name or bytes after a reload (step 9).
> - **A tag turned off leaves viewers at once** (D03's view), which answers the question the
>   Tags screen left open (step 10).
> - **Publishing was never said.** talebrim.com runs `main`, so none of this reaches the
>   live dashboard until `main` moves (the last call; Part D).
> - Smaller: an address that isn't a uuid is "not found", not a failed read; a second tag
>   with the same name is refused; the Legacy label is 12px, because the 13px one needs two
>   lines in a 200px sidebar, and `text-white/60`, because `/40` is 3.8:1 there; poster
>   addresses come from the dashboard's own `storageUrl()`; deletes are confirmed; what
>   happens when tags fail after the details are saved; a missing language is a warning
>   before publishing, because D12's captions need one; the walkthrough proves Publish and
>   Take down with a scripted test video, and its activity entries are removed;
>   `drama_catalog_rls` is the one verify script that matters (all of them count only their
>   own rows, so real series don't break them).
> - **For D12's review:** `logActivity()` takes `seriesId`, and D12 adds `episodeId`; the
>   foreign keys' names are in step 3; `/series?new=1` is D12's to add. **For D13's
>   review:** D11 edits no `app_config` key, so its "pricing defaults" line is moot; and
>   `next.config.ts` allows images from the project's own host only, so a
>   `poster_cdn_domain` elsewhere would break the dashboard's posters.
>
> Next: "Implement prompt D11."
>
> **Kind: new build work.** Dashboard screens and server actions only: no migration, no
> function, no app code.
>
> **Why here.** Episodes (D12) belong to a series, and the vendor decided in D10 doesn't
> touch this page: posters live in Supabase Storage (§ 6.8). The live dashboard keeps
> working throughout: books and chapters move under a Legacy group, unchanged (§ 14.1).
>
> **The calls the owner may flip:**
> - **New series is a dialog asking for the title.** It creates a draft with
>   `app_config`'s defaults and opens the editor, where every card is live, so no upload
>   waits for a row that doesn't exist yet (the dashboard's Project Rules). *(Flip: a full
>   create page with deferred uploads, as New Story does.)*
> - **Only Stories moves under "Legacy (read and listen)".** Settings stays where it is,
>   because it holds the Team and Account cards, which aren't legacy (§ 14.1 keeps them
>   outside the group). *(Flip: Settings under Legacy too; D13 then gives Team a new home.)*
> - **A series' status changes only through Publish and Take down,** never a field, and
>   Publish re-checks its checklist on the server. *(Flip: a status select, as Stories.)*
> - **"Apply to existing episodes" changes every episode it lists, at once.** *(Flip: a
>   tick box per episode.)*
> - **The slug is made from the title and editable until the first publish** (§ 14.2);
>   v1.1's share links will use it. *(Flip: fixed at creation.)*
> - **Maturity is shown, not chosen:** every series is Mature 18+. *(Flip: a choice of
>   General or Mature 18+, as Stories.)*
> - **Production type offers Live action and Animation.** AI-made joins when the owner
>   allows AI-made series, after launch at the earliest. *(Flip: offer it now.)*
> - **An "Editorial order" field sets `feature_rank`** (§ 9.2, § 12.1, § 14.2). *(Flip:
>   leave it out.)*
> - **The Series table filters by search and status.** *(Flip: also by tag.)*
> - **Deleting:** a series only while it has no episodes, a tag only while no series uses
>   it (otherwise it is turned off). *(Flip: no deleting at all.)*
> - **A second tag with the same name is refused.** *(Flip: allowed, with `-2` in its
>   slug.)*
> - **The owner checks it on this PC, then it is published.** It is built on `dev` and shown
>   at `http://localhost:3000`, against the live database. It reaches talebrim.com only when
>   `main` is fast-forwarded to `dev`, with the owner's yes (Part D). *(Flip: `main` stays
>   back until D12, or D34.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D08 is done** (AGENTS.md, "D08 as built"; 40 migrations on 2026-12-02, local and remote
   alike). D09 and D10 needn't be (the owner, 2026-12-02).
2. **D03's objects are live** (AGENTS.md, "D03 as built") and in this repository's
   `src/types/database.ts`: `series` with § 9.2's columns (`coins_per_episode` and
   `free_episode_count` have no default), `tags`, `series_tags`, `app_config` (one row, with
   `default_free_episodes`, `default_coins_per_episode`, `poster_cdn_domain`), the `posters`
   bucket, `series_set_published_at`, `episodes_set_access` and `activity_log.series_id`.
3. **Admins may write `series`, `tags` and `series_tags`, and read `app_config`, `episodes`
   and `video_assets`** (§ 9.10): `drama_catalog_rls` passes live, 379.
4. **The dashboard is on `dev`** with nothing uncommitted but this work, no other session is
   editing it, and `npm run typecheck`, `npm run lint` (0 errors, its 4 known warnings) and
   `npm run build` pass before you start.
5. **The owner said yes** to the sidebar change, and to the walkthrough: a throwaway admin
   on Clerk's development instance, and test rows in the live database (a draft story; test
   series, one of them published for a few minutes; tags, posters, test episodes and a video
   row), all removed at its end.

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · Your tags** (on paper first) — *needed by the walkthrough's end; half an hour.* The
genres and tropes viewers browse by (§ 2.1: Werewolf, Romance, Vampire, Fantasy; Second
Chance, Hidden Identity, Fated Mates…), in the order you want them shown. You type them
on the Tags screen once it is built.

**2 · Your first series** — *needed by the walkthrough's end, and by D12.* Its title, a
one-line hook (120 characters at most), a synopsis, its tags, its language, and a 2:3
poster (JPG, PNG or WebP). The poster is yours or a designer's: the agent never generates
art.

**3 · Publishing** (Part D) — *optional, after your walkthrough; a minute.* Say whether the
new screens go to talebrim.com now or wait.

## Part A — the menu and the routes

1. **The sidebar** (`src/components/shell/sidebar-nav.tsx`): `NAV_ITEMS` becomes groups.
   The main group: Dashboard (`/`), Series (`/series`, lucide `Clapperboard`), Tags
   (`/tags`, lucide `Tags`), Settings (`/settings`). Then a group headed "Legacy (read and
   listen)" (`text-helper text-white/60`, *proposed*) holding Stories (`/books`).
   Only built screens appear (the dashboard's AGENTS.md: never a nav item pointing at an
   empty page); D13 and D14 add theirs. `isActive()` is unchanged.
2. **Routes** (new), shaped like the `books` routes: `src/app/(dashboard)/series/page.tsx`,
   `loading.tsx`, `error.tsx`; `series/[seriesId]/page.tsx`, `loading.tsx`, `error.tsx`,
   `not-found.tsx`; `tags/page.tsx`, `loading.tsx`, `error.tsx` (`RouteErrorCard`, with
   `retry`). Server Components read; a failed read shows `QueryErrorCard`; `notFound()` is
   for an absent row only, never a failed read (the dashboard's Prompt Series Notes, prompt
   19), and for an id that isn't a uuid, which Postgres would otherwise refuse as a failed
   read.

## Part B — reads and server actions

3. **Reads** in `src/lib/series-queries.ts` (new, *proposed*), apart from `lib/queries.ts`,
   so D35 can delete the legacy reads alone. Export `withRetry()` and `fail()` from
   `lib/queries.ts` (that file's only change; `QueryResult` is exported already) and wrap
   every read in the first.
   - `getSeriesList()`, by title: the columns the table shows, and per series its episodes'
     access and whether the current video is ready. The embed must name the foreign key,
     since `episodes` points at `video_assets` twice:
     `episodes(number, access, video_assets!episodes_video_asset_id_fkey(status))` (the
     pending one is `episodes_pending_video_asset_id_fkey`). Page it by 1,000 with
     `count: "exact"`: the API returns at most 1,000 rows, and a short read must not pass
     as complete ("A failed read must not become a confident lie").
   - `getSeries(id)` with its tags in order
     (`series_tags(position, tags(id, slug, label, kind, sort, is_active))`, turned-off ones
     included), `getTags()` with each tag's series count (`series_tags(count)`), the episode
     summary the checklist and the free-count review need (number, access, current video
     status), and `app_config`'s three values above. A poster's URL is
     `storageUrl(poster_cdn_domain, "posters", poster_path)` (`lib/catalog-mappers.ts`,
     exported already); `next.config.ts` already allows that path on the project's host.
   - Row types come from `src/types/database.ts`; screen types go in `src/types/series.ts`
     (new, *proposed*).
4. **The activity log.** `logActivity()` (`src/app/actions/activity.ts`) gains `seriesId`
   beside `bookId` and `chapterId`, written to `activity_log.series_id`; the legacy columns
   stay null. D12 adds `episodeId`. A deleted series' entry carries no id: its key would
   refuse one. Then `activityGroupLabel()` (`src/lib/catalog.ts`), which calls every repeat
   chapters, keeps that wording for messages that begin "Chapter n" and says
   "Moon Bride — series updated · 3 times" (*proposed*) for the rest.
5. **`src/app/actions/series.ts`** (new, § 14.4; the action names on this page are
   *proposed*). Every action starts with `requireAdmin()`, validates with zod, returns
   `ActionResult`, and logs with `logActivity()` after the write succeeds, naming the series
   ("<title> — series created"). A foreign key's refusal (23503) is answered in words here.
   - `createSeries({ title })`: `app_config`'s defaults, or an error if the row can't be
     read (never an invented default); a slug from the title (accents removed, lowercase
     ASCII and hyphens, at most 60 characters, *proposed*; `series` when nothing is left),
     with `-2`, `-3`… on a unique clash (23505); status `draft`, maturity `mature_17`
     (§ 15.3), `release_status` `ongoing`, `is_dubbed` false. Returns the id.
   - `updateSeries(id, values)`: title; slug (only while `published_at` is null, in D03's
     form `^[a-z0-9]+(-[a-z0-9]+)*$`; a clash is that field's error); logline (≤ 120,
     § 9.2); synopsis (≤ 600, *proposed*, the Stories' limit); `original_language`;
     `is_dubbed`; `audio_language` (the spoken language when dubbed, from the same list;
     empty otherwise, meaning the original language: § 9.2); `production_type` or none;
     `release_status`; `feature_rank` (a whole number ≥ 1, or none); `coins_per_episode`
     (> 0) and `free_episode_count` (≥ 0), the three numbers at most 9,999 (*proposed*: a
     typing slip would otherwise reach the column's limit as raw Postgres text); the tags in
     order. Never the maturity. Tags are written by upserting the chosen rows with their
     `position` (from 0), then deleting the series' others: never delete first. The details
     and the tags are separate requests: if the tags fail, the answer says the details were
     saved and the tags weren't. Answers whether the free count changed.
   - `createPosterUploadUrl`, `setSeriesPoster`, `removeSeriesPoster`: `covers.ts`'s three,
     for the `posters` bucket: `image/webp` only, 2 MB, a new path `<seriesId>/<uuid>.webp`
     every time (§ 9.11), never reused or upserted; the row (`poster_path`, `poster_width`,
     `poster_height`) is pointed at the new object first, then the old object, whose path is
     read on the server, is deleted (a failure logged and tolerated).
   - `previewFreeCount(id)`: the episodes whose `access` differs from the saved count's
     rule (numbered up to it free, above it locked), each with the access it would take.
     `applyFreeCount(id, episodeIds)` computes the list again on the server, changes only
     the ids still in it, and logs one entry ("<title> — 4 episodes set locked", or "3
     episodes set free, 1 set locked" when both change).
   - `publishSeries(id)` checks, on the server: a poster; at least one episode whose current
     video is `ready`; an episode 1 that is `free`. A failure answers what's missing;
     success sets `published` (D03's trigger stamps `published_at` the first time).
     `takeDownSeries(id)` sets `draft` (§ 14.5).
   - `deleteSeries(id)`: refused while the series has any episode ("Delete its episodes
     first"), 23503 as the fallback; after the row, the poster object goes.
6. **`src/app/actions/tags.ts`** (new): `createTag({ label, kind, sort })` (slug from the
   label as above, but a clash is refused: "A tag with this name already exists."; `kind`
   `genre` or `trope`); `updateTag` (label, kind, sort; the slug stays: analytics read it,
   § 13.2's `tastes_saved`); `setTagActive`; `deleteTag`, refused while a series uses it
   ("Used by 3 series. Turn it off instead."), 23503 as the fallback.
7. **Revalidate only what is on screen:** `/series`, `/series/<id>` and `/tags` as each
   changes; never `/` (the dashboard's Performance Rules). Never `router.refresh()` after an
   action that revalidated the route.

## Part C — the screens

The dashboard's design system throughout: flat cards, 1px borders, labelled status pills,
one ember button on a screen at a time, skeletons shaped like the content (never a
spinner on a blank page), and no metric nobody asked for. No frame exists for these
screens: compose them from the Story editor's and Stories list's cards (the dashboard's
Design Assets rule), and list every new string for the owner's review. Forms and dialogs
catch a thrown action as the Story editor does, so nothing stays "Saving…" for ever.

8. **Series** (`/series`): title "Series", ember "New series" (the dialog: one field,
   Title, and Create). Toolbar: a title search and a status filter (All, Draft,
   Published): § 14.2 asks for filters, unlike the Stories list's search-only rule. Columns:
   the 40 × 60 poster, the title in full, a status pill (Draft warn, Published ok),
   episodes as a mono `ready / total` (warn while short), free episodes (those whose access
   is free), the price ("20 coins"), the published date (or —; in UTC, so the server and
   the browser draw the same one). A row opens the editor; its `⋯` menu holds Open and
   Delete series (disabled while it has episodes, saying why; behind a confirmation that
   names the series), unclipped and with `stopPropagation()` on every item (Actionable
   Rows). Footer count. States: loading, no series yet (with New series), no match, a failed
   read. Test the longest plausible title.
9. **The series editor** (`/series/<id>`): breadcrumb "Series / <title>", "← Back to
   Series" (`PageHeader`'s `backLink`), a 2:1 layout.
   - **Series details** (left): Title; Slug (mono; before the first publish "Share links
     will use it from v1.1.", after it read-only with "Fixed since it was first
     published."); Logline (counter to 120); Synopsis (counter to 600); Tags (chips of
     active tags in the picked order, the first marked "Main" because the first tag is the
     main one (§ 9.2), "Make main" on the others; a turned-off tag the series already has
     shows muted, removable); Maturity (read-only: the `MATURITY_LEVELS` label "Mature 18+",
     with "Every series is for adults.", *proposed*); Original language (a select from
     `src/data/languages.ts`, new, *proposed*: Not set, English and the eleven other
     languages Cloudflare's AI captions support (§ 6.2), more as content arrives); Dubbed
     (switch), and when it is on, Audio language (the same select: the language spoken in
     the video, which D12's generated captions use); Production type (Not set, Live action,
     Animation); Release status (Ongoing or Complete); Editorial order ("Lower numbers come
     first for viewers with no history. Leave empty to sort by newest.").
   - **Poster** (right): the cover card's states and code path: the 2:3 dashed frame,
     "Compressing…", an upload with real progress and `Cache-Control: max-age=31536000`
     (`COVER_CACHE_CONTROL`), failed with Retry, Replace and Remove, and the constraint line
     "JPG, PNG or WebP · 2:3 · max 20MB · saved as WebP". `prepareCover()`
     (`lib/cover-image.ts`) gains a `webpOnly` option (*proposed*; Stories call it as
     today): the WebP is kept even when it is larger than the original, and an image that
     can't be read, or a browser that can't encode WebP (Safari), is refused in words before
     any upload. The line under the frame shows the stored size in pixels ("848 × 1264"),
     the only facts the row keeps. An image more than 2% off 2:3 gets a note (*proposed*).
     The card's XHR upload helper is copied, not shared: a second use (the dashboard's Code
     Simplicity Rules: extract on the third).
   - **Pricing** (right): Coins per episode and Free episodes, with helpers that say
     § 14.5's rules: "Applies to unlocks from now on. Episodes already unlocked stay
     unlocked." and "New episodes get this. Existing episodes keep their own access." After
     a save that changed the free count while some episode is out of step: "4 episodes don't
     match the new free count" with Review, which lists each ("Episode 9 · becomes locked")
     and offers "Apply to 4 episodes" or "Keep them as they are". With no episodes: "New
     episodes get the free count as they're added."
   - **Publishing** (full width, below): the status pill; the checklist, one row per item,
     ✓ or what's missing (the poster row scrolls to the Poster card; the two episode rows
     carry a `TODO(dashboard-episodes)` marker that D12 replaces with a link to its Episodes
     screen); warnings that don't block when the logline, synopsis, tags or language are
     empty (the Story editor's "Published · missing synopsis, genres" precedent); then
     Publish for a draft, or Take down for a published series, behind a confirmation:
     "Viewers lose access at once. Coins already spent stay as unlocks."
   - **One ember at a time:** Save is ember while the form is dirty and "Saved" in outline
     when clean, as the Story editor's; Publish is ember only when the form is clean, and
     disabled while there are unsaved changes ("Save your changes first").
   - One `react-hook-form` and zod form spans Details and Pricing. After a save, call
     `resetDefaultValues()`, never `reset()`, and `setValue()` for any value the server
     stored differently (a trimmed title), or Save stays dirty (the dashboard's Debugging
     Playbooks, both traps).
10. **Tags** (`/tags`): ember "New tag" (a dialog: Label, Kind, Order). Two cards, Genres
    and Tropes, each a table: label, slug (mono), order, used by (n series), an Active
    switch, and a `⋯` menu with Edit and Delete (disabled while used, saying why; behind a
    confirmation). A turned-off tag stays listed, muted. Under the title: "Turning a tag off
    removes it from the app and from the series editor's picker at once. Series keep it
    until you remove it from them." (D03's `series_catalog` shows active tags only.) States:
    loading, no tags yet, a failed read.

## Part D — publishing (only when the owner asks)

talebrim.com runs `main`, and Vercel publishes a push to it in about a minute. After the
owner's walkthrough and their yes: commit, push `dev`, fast-forward `main` to `dev` and
push it (a fast-forward only: if `main` has moved, stop and ask). Beyond this page's work,
`main` gains D03 to D08's migrations, functions and types, all of them live already, and no
other screen (check with `git diff --stat origin/main...dev -- src`). Then, live: `/series`
and `/tags` signed out redirect to the sign-in (307), the four public pages answer 200, and
the owner opens both screens signed in. Without the yes, `main` doesn't move.

## Checks

- The dashboard's `typecheck`, `lint` (0 errors, its 4 known warnings) and `build`.
- Nothing here changes the schema: `drama_catalog_rls` still passes live, 379, and both type
  generators still match the committed `src/types/database.ts` files.
- **A browser walkthrough by the agent:** the dev server; headless Edge at 1440 × 1024,
  driven through DevTools by a scratch script outside both repositories; signed in as a
  throwaway admin made through Clerk's Backend API on the development instance (check it is
  that one): an unguessable `example.com` address, written down nowhere, because a
  `+clerk_test` one opens with a fixed code and the live dashboard runs on that instance;
  `public_metadata.role` `admin`; signed in with a short-lived sign-in token through Clerk's
  `ticket` strategy on the sign-in page (its link never printed); deleted at the end. The
  agent reads every screenshot and the page text, and checks:
  - the sidebar's groups; that Stories, the Story editor, a chapter, bulk import and
    Settings still open as before; and that a draft story made for the check, never a live
    one, still saves, takes a cover and is deleted;
  - Series: empty, one series, the longest title, a search with no match, each filter, an
    address that isn't a series (a uuid with no row, and a word);
  - the editor: every field saved and read back after a reload; Save's dirty and clean
    looks; the slug edited, clashing, and a title with no Latin letter; tags picked, made
    main and removed; a poster uploaded (one of the live story covers as a stand-in,
    Talebrim's own art, as the design boards use them), then the same cover as a heavily
    compressed JPG whose WebP is larger, replaced and removed, with its old object gone from
    the bucket each time and `cache-control` `max-age=31536000` on the new one;
  - pricing with no episodes, and the review dialog against a throwaway series whose
    episodes a scratch script inserts (no videos) and removes afterwards;
  - Publish refused with each checklist row named; then, with a scripted test video row
    `ready` on a draft episode (no `publish_at`, so no episode goes live; the series itself
    is in `series_catalog` until Take down), Publish, the slug now fixed, Take down and its
    confirmation, and Publish again keeping the first date;
  - Tags: create, a duplicate refused, edit, turn off, the delete refused while used, the
    delete allowed when unused;
  - the activity card on the Dashboard listing each change, a repeat reading "· 2 times",
    and each entry's `series_id`;
  - then every test row, object and account deleted, and the activity entries the throwaway
    admin wrote (by its id, with the project's secret key, because admins can't delete
    them). Check that nothing remains.
- **The owner's walkthrough,** at `http://localhost:3000`: they type their real tags and
  create their first series (details and poster), and leave it a draft for D12.

## Record it

- **The app's AGENTS.md:** a Decisions entry, "D11 as built": the screens, the actions,
  the menu, the calls as the owner left them, the new strings for review, what the
  walkthrough saw, and whether it was published.
- **The dashboard's AGENTS.md:** Screen Inventory entries for Series, the series editor
  and Tags (A8 to A10, *proposed*); Layout's sidebar line updated to the new groups;
  Upload Rules gains "Posters" beside "Cover images"; a bullet in "The micro-drama
  conversion", as D04's to D08's.
- **The report** ends with § Owner reminders' open items, one line each. Commit only if
  the owner asks, with Conventional Commits subjects (the owner's standing request,
  2026-12-02).

Do not:
- change a table, view, policy, trigger or bucket: they are D03's, and a missing grant
  goes back to it.
- change the Stories screens, the Story editor, bulk import or Settings beyond the menu;
  they stay as they are until D35. The shared files this page may touch are
  `sidebar-nav.tsx`, `activity.ts`, `queries.ts` (two exports), `catalog.ts`
  (`activityGroupLabel()`) and `cover-image.ts` (one option).
- invent a default or a price: they come from `app_config` or from the admin.
- offer General maturity or AI-made, unless the owner flips those calls.
- reuse or upsert a poster path, upload anything but WebP, or generate art for a poster.
- add Money, App settings, Viewer support or Moderation to the menu (D13, D14), or an
  Episodes screen (D12).
- delete tags first when saving a series' tags, or set `activity_log`'s legacy columns.
- use `createSupabaseAdminClient()` in a read or an action: they run as the admin, under
  RLS.
- push `main` without the owner's yes (Part D), or leave a test row, object or throwaway
  account behind.

Sources: architecture § 2.1, § 6.2, § 6.8, § 9.2, § 9.10, § 9.11, § 12.1, § 13.2,
§ 14.1–14.5, § 15.3; AGENTS.md (Decisions — 2026-12-02, "D03 as built" to "D08 as built");
the dashboard's AGENTS.md (Design System, Layout, Screen Inventory A2–A3, Actionable Rows,
Debugging Playbooks, Upload Rules "Cover images", Performance Rules, Project Rules, Public
pages "Live since 2026-10-01", Prompt Series Notes on prompt 19); its migrations
`20261202080331`, `20261202080338` and `20261202080344`;
`src/components/shell/sidebar-nav.tsx`, `recent-activity-card.tsx`, `page-header.tsx` and
`route-error-card.tsx`; `src/app/actions/books.ts`, `covers.ts`, `activity.ts` and
`types.ts`; `src/lib/queries.ts`, `catalog.ts`, `catalog-mappers.ts`, `cover-image.ts` and
`db-errors.ts`; `src/data/maturity-levels.ts`; `src/components/books/books-table.tsx`,
`book-editor.tsx`, `book-details-form.tsx`, `cover-thumbnail-card.tsx` and
`genre-multi-select.tsx`; `next.config.ts` and `tailwind.config.ts`; the live project as
read on 2026-12-02.
