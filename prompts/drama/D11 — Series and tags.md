Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D11 — Dashboard: series and tags

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 2.1, § 6.8, § 9.2, § 12.1, § 14.1–14.5, § 15.3)
> and the dashboard's code on `dev` that day. Review it against the code and AGENTS.md
> before building ("Review prompt D11 against the code and AGENTS.md, and revise it."),
> then stop.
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
>   because it holds the Team and Account cards, which aren't legacy; § 14.1 lists
>   "settings" with the legacy screens. *(Flip: Settings under Legacy too, as § 14.1 reads;
>   D13 then gives Team a new home.)*
> - **A series' status changes only through Publish and Take down,** never a field, and
>   Publish re-checks its checklist on the server. *(Flip: a status select, as Stories.)*
> - **"Apply to existing episodes" changes every episode it lists, at once.** *(Flip: a
>   tick box per episode.)*
> - **The slug is made from the title at creation and then fixed:** v1.1's share links
>   will use it. *(Flip: editable until the first publish.)*
> - **An "Editorial order" field sets `feature_rank`** (§ 9.2, § 12.1), which § 14.2's
>   editor list leaves out and nothing else sets. *(Flip: leave it out.)*
> - **The Series table filters by search and status.** *(Flip: also by tag.)*
> - **Deleting:** a series only while it has no episodes, a tag only while no series uses
>   it (otherwise it is deactivated). *(Flip: no deleting at all.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D10 is done:** the vendor is decided (and D10a built, if Mux won).
2. **D03's objects exist** and this repository's `src/types/database.ts` holds them:
   `series` (with § 9.2's columns), `tags`, `series_tags`, `app_config` (one row, with
   `default_free_episodes`, `default_coins_per_episode`, `poster_cdn_domain`), the
   `posters` bucket (public read, admins write; note its size limit), the first-publish
   trigger and the episodes' default-access trigger.
3. **Admins may write `series`, `tags` and `series_tags`, and read `app_config`,
   `episodes` and `video_assets`** (§ 9.10): D03's verify script shows it.
4. **The owner said yes to the menu change** (the live dashboard's sidebar changes).

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · Your tags** (on paper first) — *needed by the walkthrough's end; half an hour.* The
genres and tropes viewers browse by (§ 2.1: Werewolf, Romance, Vampire, Fantasy; Second
Chance, Hidden Identity, Fated Mates…), in the order you want them shown. You type them
on the Tags screen once it is built.

**2 · Your first series** — *needed by the walkthrough's end, and by D12.* Its title, a
one-line hook (120 characters at most), a synopsis, its tags, its language, and a 2:3
poster. The poster is yours or a designer's: the agent never generates art.

## Part A — the menu and the routes

1. **The sidebar** (`src/components/shell/sidebar-nav.tsx`): `NAV_ITEMS` becomes groups.
   The main group: Dashboard (`/`), Series (`/series`, lucide `Clapperboard`), Tags
   (`/tags`, lucide `Tags`), Settings (`/settings`). Then a group headed "Legacy (read and
   listen)" (section-label style in `text-white/40`, *proposed*) holding Stories (`/books`).
   Only built screens appear (the dashboard's AGENTS.md: never a nav item pointing at an
   empty page); D13 and D14 add theirs. `isActive()` is unchanged.
2. **Routes** (new), shaped like the `books` routes: `src/app/(dashboard)/series/page.tsx`,
   `loading.tsx`, `error.tsx`; `series/[seriesId]/page.tsx`, `loading.tsx`, `error.tsx`,
   `not-found.tsx`; `tags/page.tsx`, `loading.tsx`, `error.tsx`. Server Components read;
   a failed read shows `QueryErrorCard`; `notFound()` is for an absent row only, never a
   failed read (the dashboard's Prompt Series Notes, prompt 19).

## Part B — reads and server actions

3. **Reads** in `src/lib/series-queries.ts` (new, *proposed*), apart from `lib/queries.ts`,
   so D35 can delete the legacy file alone. Export `withRetry` from `lib/queries.ts` (that
   file's one change) and wrap every read in it.
   - `getSeriesList()`: the series' columns the table shows, and per series its episodes
     and how many have a `ready` current video (`episodes` with the status of the
     `video_assets` row `video_asset_id` names, embedded). Page it by 1,000 with
     `count: "exact"`: the API returns at most 1,000 rows, and a short read must not pass
     as complete ("A failed read must not become a confident lie").
   - `getSeries(id)`, `getTags()` (with each tag's series count), the episode summary the
     checklist and the free-count review need (number, access, current video status), and
     `app_config`'s three values above. A poster's URL is
     `<poster_cdn_domain>/storage/v1/object/public/posters/<poster_path>`; `next.config.ts`
     already allows that path.
   - Row types come from `src/types/database.ts`; screen types go in `src/types/series.ts`
     (new, *proposed*).
4. **`src/app/actions/series.ts`** (new, § 14.4; the action names on this page are
   *proposed*). Every action starts with `requireAdmin()`, validates with zod, returns
   `ActionResult`, and logs with `logActivity()` after the write succeeds, naming the series
   ("<title> — series created"). `activity_log`'s `book_id` and `chapter_id` point at the
   legacy tables, so these entries carry neither.
   - `createSeries({ title })`: `app_config`'s defaults, or an error if the row can't be
     read (never an invented default); a slug from the title (lowercase ASCII and hyphens,
     at most 60 characters, *proposed*), with `-2`, `-3`… on a unique clash; status
     `draft`, maturity `mature_17` (§ 15.3), `release_status` `ongoing` (*proposed*),
     `is_dubbed` false. Returns the id.
   - `updateSeries(id, values)`: title; logline (≤ 120, § 9.2); synopsis (≤ 600,
     *proposed*, the Stories' limit); maturity; `original_language`; `is_dubbed`;
     `audio_language` (the spoken language when dubbed, from the same list; empty
     otherwise, meaning the original language: § 9.2); `production_type` or none; `release_status`; `feature_rank` (a whole number ≥ 1, or
     none); `coins_per_episode` (> 0); `free_episode_count` (≥ 0); the tags in order. Tags
     are written by upserting the chosen rows with their `position`, then deleting the
     series' others: never delete first. Answers whether the free count changed.
   - `createPosterUploadUrl`, `setSeriesPoster`, `removeSeriesPoster`: `covers.ts`'s three,
     for the `posters` bucket: a new path `<seriesId>/<uuid>.webp` every time (the bucket
     holds WebP only, § 9.11), never
     reused or upserted; the row is pointed at the new object first, then the old object is
     deleted (a failure logged and tolerated).
   - `previewFreeCount(id)`: the episodes whose `access` differs from the saved count's
     rule (numbered up to it free, above it locked), each with the access it would take.
     `applyFreeCount(id, episodeIds)` computes the list again on the server, changes only
     the ids still in it, and logs one entry ("4 episodes set locked").
   - `publishSeries(id)` checks, on the server: a poster; at least one episode whose current
     video is `ready`; an episode 1 that is `free`. A failure answers what's missing;
     success sets `published` (D03's trigger stamps `published_at` the first time).
     `takeDownSeries(id)` sets `draft` (§ 14.5).
   - `deleteSeries(id)`: refused while the series has any episode ("Delete its episodes
     first"); after the row, the poster object goes.
5. **`src/app/actions/tags.ts`** (new): `createTag({ label, kind, sort })` (slug from the
   label as above, `kind` `genre` or `trope`); `updateTag` (label, kind, sort; the slug
   stays: analytics read it, § 13.2's `tastes_saved`); `setTagActive`; `deleteTag`,
   refused while a series uses it ("Used by 3 series. Deactivate it instead."), the
   foreign key's refusal as the fallback.
6. **Revalidate only what is on screen:** `/series`, `/series/<id>` and `/tags` as each
   changes; never `/` (the dashboard's Performance Rules).

## Part C — the screens

The dashboard's design system throughout: flat cards, 1px borders, labelled status pills,
one ember button on a screen at a time, skeletons shaped like the content (never a
spinner on a blank page), and no metric nobody asked for. No frame exists for these
screens: compose them from the Story editor's and Stories list's cards (the dashboard's
Design Assets rule), and list every new string for the owner's review.

7. **Series** (`/series`): title "Series", ember "New series" (the dialog: one field,
   Title, and Create). Toolbar: a title search and a status filter (All, Draft,
   Published): § 14.2 asks for filters, unlike the Stories list's search-only rule. Columns:
   the 40 × 60 poster, the title in full, a status pill (Draft warn, Published ok),
   episodes as a mono `ready / total` (warn while short), free episodes, the price ("20
   coins"), the published date (or —). A row opens the editor; its `⋯` menu holds Open and
   Delete series (disabled while it has episodes, saying why), unclipped and with
   `stopPropagation()` on every item (Actionable Rows). Footer count. States: loading, no
   series yet (with New series), no match, a failed read. Test the longest plausible title.
8. **The series editor** (`/series/<id>`): breadcrumb "Series / <title>", "← Back to
   Series", a 2:1 layout.
   - **Series details** (left): Title; Logline (counter to 120); Synopsis (counter to 600);
     Tags (chips of active tags in the picked order, the first marked "Main" because the
     first tag is the main one (§ 9.2), "Make main" on the others; a deactivated tag the
     series already has shows muted, removable); Maturity (segmented, Mature 18+ by
     default); Original language (a select from `src/data/languages.ts`, new, *proposed*:
     English and the eleven other languages Cloudflare's AI captions support (§ 6.2), more
     as content arrives); Dubbed (switch), and when it is on, Audio language (the same
     select: the language spoken in the video, which D12's generated captions use);
     Production type (Not set, Live action,
     Animation, AI-made); Release status (Ongoing or Complete); Editorial order ("Lower
     numbers come first for viewers with no history. Leave empty to sort by newest.");
     Slug (read-only, mono: "Fixed once created. Share links will use it from v1.1.").
   - **Poster** (right): the cover card's states and code path: the 2:3 dashed frame,
     "Compressing…" through `prepareCover()` (`lib/cover-image.ts`), an upload with real
     progress and `Cache-Control: max-age=31536000` (`COVER_CACHE_CONTROL`), failed with
     Retry, Replace and Remove, and the constraint line "JPG, PNG or WebP · 2:3 · saved as
     WebP". An image more than 2% off 2:3 gets a note (*proposed*). The card's XHR upload
     helper is copied, not shared: a second use (the dashboard's Code Simplicity Rules:
     extract on the third).
   - **Pricing** (right): Coins per episode and Free episodes, with § 14.5's helpers:
     "Applies to unlocks from now on. Episodes already unlocked stay unlocked." and "New
     episodes get this. Existing episodes keep their own access." After a save that changed
     the free count while some episode is out of step: "4 episodes don't match the new free
     count" with Review, which lists each ("Episode 9 · becomes locked") and offers
     "Apply to 4 episodes" or "Keep them as they are". With no episodes: "New episodes get
     the free count as they're added."
   - **Publishing** (full width, below): the status pill; the checklist, one row per item,
     ✓ or what's missing (the poster row scrolls to the Poster card; the two episode rows
     carry a `TODO(dashboard-episodes)` marker (*proposed*) that D12 replaces with a link to
     its Episodes screen); warnings that don't block when the logline, synopsis or tags are
     empty (the Story editor's "Published · missing synopsis, genres" precedent); then
     Publish for a draft, or Take down for a published series, behind a confirmation:
     "Viewers lose access at once. Coins already spent stay as unlocks."
   - **One ember at a time:** Save is ember while the form is dirty and "Saved" in outline
     when clean, as the Story editor's; Publish is ember only when the form is clean, and
     disabled while there are unsaved changes ("Save your changes first").
   - One `react-hook-form` and zod form spans Details and Pricing. After a save, call
     `resetDefaultValues()`, never `reset()` (the dashboard's Debugging Playbooks).
9. **Tags** (`/tags`): ember "New tag" (a dialog: Label, Kind, Order). Two cards, Genres
   and Tropes, each a table: label, slug (mono), order, used by (n series), an Active
   switch, and a `⋯` menu with Edit and Delete (disabled while used, saying why). A
   deactivated tag stays listed, muted. A line under the title says what deactivating
   does: gone from the series editor's picker; whether viewers still see it on the series
   that carry it is D03's view rule (read it at review and say which). States: loading,
   no tags yet, a failed read.

## Checks

- The dashboard's `typecheck`, `lint` (0 errors, its known warnings) and `build`.
- Every verify script still passes; nothing here changes the schema.
- **A browser walkthrough by the agent:** the dev server; headless Edge at 1440 × 1024,
  driven through DevTools as the app's web preview was; signed in as a throwaway admin made
  as D09's proofs made one (an unguessable address, a sign-in token, deleted afterwards).
  The agent reads every screenshot and the page text, and checks:
  - the sidebar's groups, and that Stories, the Story editor, a chapter, bulk import and
    Settings still open and save as before;
  - Series: empty, one series, the longest title, a search with no match, each filter;
  - the editor: every field saved and read back after a reload; Save's dirty and clean
    looks; tags picked, made main and removed; a poster uploaded (one of the live story
    covers as a stand-in, Talebrim's own art, as the design boards use them), replaced
    and removed, with its old object gone from the bucket each time;
  - pricing with no episodes, and the review dialog against a throwaway series whose
    episodes a scratch script inserts (no videos) and removes afterwards;
  - Publish refused with each checklist row named; Take down's confirmation;
  - Tags: create, edit, deactivate, the delete refused while used, the delete allowed when
    unused;
  - the activity card on the Dashboard listing each change; then every test row deleted.
- **The owner's walkthrough:** they type their real tags and create their first series
  (details and poster), and leave it a draft for D12.

## Record it

- **AGENTS.md** (the app's): a Decisions entry, "D11 as built": the screens, the actions,
  the menu, the calls as the owner left them, the new strings for review, and what the
  walkthrough saw.
- **The dashboard's AGENTS.md:** Screen Inventory entries for Series, the series editor
  and Tags (numbered after A7, *proposed*); Layout's sidebar line updated to the new groups;
  Upload Rules gains "Posters" beside "Cover images".
- **The report** ends with § Owner reminders' open items, one line each.

Do not:
- change a table, view, policy, trigger or bucket: they are D03's, and a missing grant
  goes back to it.
- change the Stories screens, the Story editor, bulk import or Settings beyond the menu;
  they stay as they are until D35.
- invent a default or a price: they come from `app_config` or from the admin.
- reuse or upsert a poster path, or generate art for a poster.
- add Money, App settings, Viewer support or Moderation to the menu (D13, D14), or an
  Episodes screen (D12).
- delete tags first when saving a series' tags, or set `activity_log`'s legacy columns.

Sources: architecture § 2.1, § 6.8, § 9.2, § 9.10, § 12.1, § 13.2, § 14.1–14.5, § 15.3; the
dashboard's AGENTS.md (Design System, Screen Inventory A2–A3, Actionable Rows, Debugging
Playbooks, Upload Rules "Cover images", Performance Rules, Project Rules); its
`src/components/shell/sidebar-nav.tsx`, `src/app/actions/books.ts`, `covers.ts`,
`activity.ts`, `types.ts`, `src/lib/queries.ts`, `src/lib/cover-image.ts`,
`src/components/books/books-table.tsx`, `book-editor.tsx`, `cover-thumbnail-card.tsx` and
`genre-multi-select.tsx`, and `next.config.ts`.
