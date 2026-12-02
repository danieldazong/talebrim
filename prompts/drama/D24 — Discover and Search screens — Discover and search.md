Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D24 — App: Discover and search

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 3.3, § 4.9, § 8.5, § 12.1, § 12.2,
> § 12.4, § 13.2, § 19.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 9, § 10.10, § 11, § 13) and
> the code on the `ios` branch that day: `src/app/(tabs)/index.tsx` (today's M3),
> `src/lib/discover-tabs.ts`, `src/hooks/use-discover-tabs.ts`, `src/components/discover/`,
> `src/app/search.tsx`, `src/lib/search.ts`, `src/lib/queries/search.ts` and
> `src/store/search-store.ts`. Testing order as the owner set it on 2026-12-02: the iPhone
> first, Android in D32a. Review it against the code and AGENTS.md before building
> ("Review prompt D24 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: adapted.** Discover is rebuilt for series from today's M3: the tab strip carries
> over (design § 10.10); the hero carousel and its shelves give way to one Tonight card and
> new shelves. Search is adapted from M8.
>
> **Why here.** Discover ties together what D17 to D23 built: the catalogue, the ranking
> with reasons (D19's `lib/feed/rank.ts`), Continue (D21), My List and Updates (D22).
>
> **The calls the owner may flip:**
> - **Every shelf is worked out on the phone from D17's `seriesListOptions()`** (the
>   published series, at most 200, persisted like the rest of the catalogue), so Discover
>   costs one request. *(Flip: one request per shelf, a round trip each.)*
> - **"For you" holds the Tonight card and the shelves; "New" and each genre tab are a poster
>   grid**, newest first (*proposed*). *(Flip: genre tabs get their own Tonight card and
>   shelves.)*
> - **Shelves in design § 10.10's order:** New this week first, then Continue watching.
>   Architecture § 4.9 and § 12.4 put Continue "at the top of Discover". *(Flip: Continue
>   first.)*
> - **"See all" only on tag shelves,** opening Search narrowed to that tag: no route exists
>   for a shelf's full list (§ 8.2). The other shelves show all they hold, at most 20.
>   *(Flip: a list route per shelf, a screen no doc names.)*
> - **The Tonight card keeps the cover fade the owner approved for M3's hero on
>   2026-09-23,** although design § 5.3 doesn't list it among the gradients. *(Flip: no
>   fade; the poster ends at a hard edge.)*
> - **A tag chip on the player opens Discover on that genre's tab; a trope opens Search
>   narrowed to it** (*proposed*), since tropes have no tab. *(Flip: a trope gets a tab
>   while it is open.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D16 to D23 are built and recorded in AGENTS.md:** the `discover.tsx` placeholder
   (`TODO(discover)`), Search's `TODO(search)`, `StateScreen` and the icon map (D16);
   `seriesListOptions()`, `readerConfigOptions()`, `posterUrl()` and `parseSeriesTags()`
   (D17); `lib/feed/rank.ts` (D19); the series player's `episode` and `from` parameters
   (D20); `useContinueWatching()` and the `guest-progress` store (D21); `useMyList()` and
   the adapted Updates with `useUnreadUpdates()` (D22).
2. **D03's `series_catalog` gives what this page reads,** checked in
   `src/types/database.ts`: `tags` (slug, label and kind, by position), `episode_count`,
   `free_episode_count`, `latest_episode_at`, `release_status`, `published_at`,
   `feature_rank`, `logline` and the poster columns; and `reader_config()` returns
   `poster_cdn_domain` and `social_proof` (§ 12.2's thresholds).
3. **Real content:** at least three live series (D12) with different genres, one of them
   `complete` and one published within the last 7 days, so every shelf can be seen.
4. **The owner's iPhone runs the app:** the iOS development build if D18 made one,
   otherwise Expo Go. Everything on this page runs in Expo Go.

If any is false, say which and stop.

**Owner tasks for this prompt:** none, beyond precondition 3's series.

## Part A — Discover

1. **Read what D16 to D23 left** before changing anything: D16's placeholder at
   `src/app/(tabs)/discover.tsx` (this page replaces its `TODO(discover)`), what it kept
   for this page (`src/lib/discover-tabs.ts`, `src/hooks/use-discover-tabs.ts`, the header,
   tab strip, shelf, cover card and states in `src/components/discover/`, and Search's
   files) and what it already removed (the hero, `taste-invite.tsx`,
   `use-picked-for-you.ts`); what D19 made of `src/lib/recommend.ts`; and whether D19 wired
   the overlay's tag chips (step 9). A file a built prompt still imports stays.
2. **The data: one request,** D17's `seriesListOptions()` (`src/lib/queries/series.ts`:
   every published series, explicit columns, at most 200, under the `series` root, so it
   is persisted for 24 hours and every catalogue change refreshes it). Add a column there
   only if a shelf needs one it lacks. Guests read it with no token (`anon` reads the view,
   § 9.7). Its order is `feature_rank`, then the newest: the shelves sort on the phone.
3. **The tabs** (`src/lib/discover-tabs.ts`, adapted; tests adapted): "For you", "New",
   then one tab for each `genre`-kind tag a loaded series carries, and none for a genre
   no series carries (today's rule, from reader Decisions 2026-10-02, "M3's tabs follow the
   genres of the published stories"). Ids `for-you`, `new` and `genre:<slug>`. The label is
   the tag's own `label`, read with D17's `parseSeriesTags()`: `data/genres.ts` and
   `lib/labels.ts` are no longer read here (D25 retires them). **Order:** the dashboard's
   tag order if `series_catalog`'s tags carry it (check; D03), otherwise A to Z by label
   (*proposed*); never by count, so a tab never moves under a finger. A tab that leaves while selected falls back to "For
   you" (today's `resolveTab()`).
4. **The shelves** (*proposed* `src/lib/discover-shelves.ts`, pure, tested), in design
   § 10.10's order, each hidden when it is empty:
   - **New this week:** `published_at` in the last 7 days, newest first.
   - **Continue watching:** D21's `useContinueWatching()` (`continue_watching()` signed
     in; the `guest-progress` store for a guest), as rows with "Episode 13 of 66" and a
     progress line. A tap resumes at the exact second (§ 12.4).
   - **New episodes:** the series on My List with an episode the viewer hasn't seen, by
     D22's rule for Updates, each with the "New episode" pill (design § 9). Signed in
     only.
   - **Picked for you:** `rank.ts`'s list with its reason under each title. When `rank.ts`
     has nothing to go on, no shelf: the newest series are never called "picked for you"
     (reader Decisions 2026-10-08, "Picked for You as built").
   - **One shelf per tag** (genre or trope) that at least 3 live series carry
     (*proposed*), titled by its label, genres first.
   - **Complete series:** `release_status = 'complete'`.
   - **The "New" pill on a poster** while the series is inside `social_proof`'s "New"
     window after its `published_at` (§ 12.2: 14 days as a starting value, read from
     `reader_config()` through D17's `readerConfigOptions()`, never written into the
     code). With the value missing, no pill. No "Rising", no "Top 10", no counts: those
     need `series_stats` and come in v1.1 (§ 2.4, § 12.1).
5. **The Tonight pick** (also in `discover-shelves.ts`): the first series `rank.ts` ranks
   for this viewer, never one they finished (§ 12.1 rule 2), with its reason ("Because you
   finished Reign of Ashes"). With nothing to go on (a new guest), the lowest
   `feature_rank`, then the newest, and no reason line: never an invented one.
6. **The screen** (design § 10.10), top to bottom:
   - **Header:** the large title "Discover" (Large title, `champagne`) and the Updates bell,
     44pt, with its `teal` dot and spoken label from D22's `useUnreadUpdates()` and its
     bell label; the bell opens `/updates`. Today's logo and name leave this header (the
     board draws a title; the logo waits for D34's art).
   - **The search field:** a `surface` field that opens `/search` with the keyboard up
     (*proposed*: a button drawn as the field, labelled "Search series").
   - **The tab strip:** today's `genre-tab-strip.tsx`, restyled to the design (ember
     underline on the active tab, `TAB_ROLE` from `constants/accessibility.ts`).
   - **"For you":** the Tonight card, then the shelves. The card: `surface`, 248pt, the
     poster cropped from the bottom (`contentFit="cover"`, `contentPosition="top"`: the
     image rule), the approved fade into `surface`, the eyebrow "Tonight's pick" (`teal`
     Caption: design § 11.2's one allowed eyebrow), the title (Title 2), the reason, then
     the ember "Play" (the screen's one ember action) and "+ My List" through D22's
     `useMyList(seriesId, "discover")` (`discover` joins D22's `from` values, *proposed*).
     Design § 10.10 calls that button glass, which § 5.3 keeps for controls over video:
     where it sits on `surface`, use the `secondary` button and report it.
   - **"New" and a genre tab:** a three-column poster grid (virtualised `FlatList`,
     `numColumns={3}`), newest first.
   - **Shelves:** the title (Title 3) and, on tag shelves only, "See all" in `teal`; then a
     horizontal, virtualised row of posters (today's `CarouselSection` approach, with
     `getItemLayout`). A poster: 2:3, radius 12 (`Cover` with D17's `posterUrl()`), the
     title under it (Subheadline 600, two lines, `titleCase()`: titles are stored as typed,
     § 9.2) and the main tag (Footnote, `muted`).
   - **Taps:** a poster or "Play" opens the series player (`/series/[id]`) at the viewer's
     resume point, or episode 1, with D20's `from` set to `discover` for
     `episode_started`. A second tap on the Discover tab scrolls to the top
     (`useScrollToTop`). The content clears the floating tab bar by its height plus 16.
7. **Retire** what only the old Discover and Search read, after checking nothing imports
   it (architecture § 16: never left as dead code; D16 already removed the hero and its
   events): `catalogByTabOptions()`, `genresInUseOptions()`, `newAudioReleasesOptions()`
   and `recommendCandidatesOptions()` in `src/lib/queries/catalog.ts`, the legacy `catalog`
   key, `searchByTermOptions()`, and `app-settings.ts` and `covers.ts` if nothing else
   reads them.
8. **States** (design § 9, the four of them, through D16's `StateScreen`): loading draws
   the header, the strip, the Tonight card's shape and two shelf shapes on `surface`, never
   a spinner; empty (no live series): "Nothing to watch yet" and "New series show up here
   as soon as they're out." (*proposed*) with Try again; failed: "Couldn't load Discover." (*proposed*),
   `CHECK_CONNECTION_LINE` and Try again (`constants/copy.ts`); offline with nothing
   cached: design § 11.3's "You're offline" and "Talebrim plays again when you're back
   online. Your list is still here."; offline with a cache: the cached catalogue shows
   (§ 19.2).
9. **The tag chips on the player** (§ 3.3): if D19 left them unwired, wire them here with
   *proposed* `openTag(tag)` in `src/lib/discover-tabs.ts`: a genre opens
   `/(tabs)/discover?tag=<slug>`, which Discover reads once to select that tab; a trope
   opens `/search?tag=<slug>`.

## Part B — Search

10. **The query** (`src/lib/queries/search.ts`; *proposed* `searchSeriesOptions(term)`
    replacing `searchByTermOptions()`): `series_catalog`, explicit columns, `title` or
    `logline` matching the term case-insensitively, with today's `toIlikeOperand()`
    escaping kept word for word, ordered by title, 50 rows plus one to tell "more". A
    term that matches a tag's label (from the loaded series' tags) also returns that tag's
    series, through a containment filter on `tags` (PostgREST `cs`). Check against the live
    view that `tags` is `jsonb` and that the filter works inside `or()`, quoted as
    `toIlikeOperand()` quotes; if it can't be expressed, make a second request and merge
    the rows on the phone.
11. **`?tag=<slug>`** (from a tag shelf's "See all" or a trope chip) narrows Search to that
    tag, with an empty term: its series, newest first, and the tag's chip selected.
12. **Chips** (`src/lib/search.ts`, adapted; tested): "All" plus one chip for each genre the
    results carry (*proposed*), narrowing on the phone, so switching chips never costs a
    request (today's rule). "Books", "Audiobooks" and "Authors" retire.
13. **Rows** (`src/components/search/search-result-row.tsx`, adapted): the poster, the
    title (Headline, `titleCase()`), then "66 episodes" and the main tag on their own lines
    (design § 11.2 forbids middle-dot meta lines). A tap, D16's `TODO(search)`, opens the
    series player as step 6 does, with `from` `search`, and keeps the term in recent
    searches. The query's key stays under today's `search` root.
14. **Recent searches** stay on the phone (`src/store/search-store.ts`, unchanged: 8,
    newest first, cleared at sign-out). The idle screen shows them, or "Find a series" with
    one line (*proposed*) when there are none.
15. **States:** loading rows, no results (today's line, naming the term to the viewer
    only), failed with Try again, offline (`SearchOffline`).
16. **Words:** the field's placeholder "Search series" and its label "Search series by
    title, story or tag" (*proposed*).

## Accessibility and analytics

17. **Accessibility** (AGENTS.md § Accessibility; design § 4.3): content text scales to
    200% and reflows (shelf titles wrap, poster titles keep two lines and grow); each
    poster is one element ("{title}, {main tag}, New"); each "See all" names its shelf
    ("See all Werewolf"); the Tonight card's "Play" and "+ My List" are siblings, never one
    button inside another; every target is 44pt or more; nothing on Discover animates
    except native scrolling.
18. **Analytics** (§ 13.2): `search_performed` sends `results`, a count, never the words:
    rename today's `result_count` in `src/lib/analytics.ts`. `episode_started` comes from
    the player with `from` `discover` or `search`; a My List add from the Tonight card
    sends D22's `series_followed` with `from` `discover`.

## Checks

- **Tests:** `discover-shelves.test.ts` (each shelf's rule, the hidden empty shelf, the
  Tonight pick with and without signals, the "New" window from the data and no pill
  without it), the adapted `discover-tabs.test.ts` (genres only, the order, the fallback)
  and the search narrowing. A control run for each rule (a hard-coded 14 days, a shelf of
  the newest series under "Picked for you", tabs ordered by count) fails a test. The
  `no-leaks` guard (`src/lib/__tests__/no-leaks.test.ts`) covers the new module.
- `npm run typecheck`, `npm run lint`, `npm test`; then export the iOS bundle and, after
  it, the Android one, to a folder outside the repo (AGENTS.md § Linting and
  Validation): both build and hold the new modules, so Android keeps building.
  `grep -rn "TODO(discover)\|TODO(search)" src` finds nothing.
- **The originality check** (design § 13, "Where the app opens" and "Signals"): side by
  side with the research screenshots, kept outside both repositories: no catalogue grid
  under seven tabs, no "Hot", no view counts, one pick rather than a carousel.

## iOS checklist (must pass; the owner's iPhone, Expo Go or the development build)

- Discover from the tab bar: the title, the bell, the field, the strip ("For you", "New",
  the live genres), the Tonight card with a real series and its reason (none for a new
  guest), the shelves in order with real posters. The owner compares it with the design
  board; the canvas is private to them.
- "New" and a genre tab show their grids; a second tap on the tab scrolls to the top.
- A series published in the dashboard while Discover is open shows within seconds when
  signed in, and after returning to the app as a guest (guests don't join Realtime).
- "Play" opens the series player at the right episode; a Continue row resumes at the exact
  second; the bell's dot follows D22's rule and opens Updates.
- Search by a title, a word of a logline and a tag's name; the chips narrow; recent
  searches; a tag shelf's "See all" opens Search narrowed; a trope chip on the player does
  too.
- Airplane mode: a warm start shows the cached Discover; a cold start with nothing cached
  shows the offline state.
- The largest text size (Settings → Accessibility → Display & Text Size → Larger Text):
  nothing cut off. VoiceOver: the strip, a poster, the Tonight card's two buttons, the bell.
- **The agent reads over Metro** (AGENTS.md § Running the development build on the
  phones, the iPhone): the tab list, each shelf's series ids in order, and the
  `search_performed` capture with a count only.

## Android checklist (run in D32a, the Android pass)

- The same screen on the itel: the strip, the Tonight card, the shelves, a grid.
- TalkBack reads the strip as tabs; Android back from Search returns to Discover.
- Airplane mode, warm and cold.

## Record it

A Decisions entry in AGENTS.md, "D24 as built": the files, the calls taken, every name
marked *proposed* and what it became, the retired code, what was seen on the iPhone and
what wasn't. Commit only if the owner asks. The report ends with § Owner reminders' open
items, one line each.

Do not:
- show a count, a rank, "Rising", "Top 10" or "Hot", or write a threshold the data gives
  into the code (the owner's rule of 2026-09-25; § 12.2).
- read `series`, `episodes` or `tags` directly: the views only (rule 3).
- call the newest series "picked for you", or give the editorial pick a reason.
- add a gradient beyond the approved fade, a second ember action, raw hex, or glass on
  anything but controls over video.
- send a search term, a title or a tag label to analytics.
- keep any code this page replaces, or add a route or a library.
- copy any other app's layout or words.

Sources: architecture § 2.4, § 3.2, § 3.3, § 4.9, § 8.2, § 8.5, § 9.2, § 9.7, § 12.1,
§ 12.2, § 12.4, § 13.2, § 16, § 19.2; design § 4.3, § 5.3, § 9, § 10.10, § 11, § 13; the
reader app's AGENTS.md (D02 moves it to `docs/AGENTS-READER-V1.md`): § Colors (the two
fades approved on 2026-09-23, the M3 hero card's among them) and the Decisions of
2026-10-02 ("M3's tabs follow the genres of the published stories") and 2026-10-08
("Picked for You as built"); PostgREST's operators,
https://docs.postgrest.org/en/stable/references/api/tables_views.html#operators .
