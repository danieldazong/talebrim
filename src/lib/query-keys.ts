// TanStack Query key factory — single source for every query key in the
// app. Hierarchical so a prefix invalidates its children:
// https://tanstack.com/query/latest/docs/framework/react/guides/query-keys
//
// Every user-scoped key includes the Clerk user id as a segment so the
// AsyncStorage-persisted cache (lib/query-client.ts) can never leak one
// account's rows into another's restored session — same discipline as
// `queryCacheKey()` there.
//
// No React, no hooks, no JSX — AGENTS.md § lib/.
//
// The micro-drama roots (D17), with what is persisted (architecture § 8.5):
// - the catalogue, the same for every viewer, persisted 24 hours: `series`,
//   `episodes`, `config`;
// - one viewer's rows, keyed by the Clerk user id and persisted in that
//   viewer's bucket: `likes` (D19), `episodeUnlocks` (D20), `progress` (D21), `follows` (D22),
//   `tastes` (D25), `rewards` (D28);
// - never persisted (`NEVER_PERSISTED`, lib/query-client.ts): `billing`,
//   `coins` and `unlockQuote` (D26), `comments` (D23).
// Playback URLs are no query: D18 keeps them in `lib/video/tokens.ts`'s own
// memory (architecture § 6.6). Later prompts add their keys under these roots.
// The read-and-listen keys below them stay for the interim screens until D22
// and D24 rebuild them.

export const queryKeys = {
  series: {
    all: () => ["series"] as const,
    /** Every published series (`seriesListOptions()`). */
    list: () => [...queryKeys.series.all(), "list"] as const,
    /** One published series (`seriesDetailOptions()`). */
    detail: (seriesId: string) => [...queryKeys.series.all(), "detail", seriesId] as const,
  },

  episodes: {
    all: () => ["episodes"] as const,
    /** A series' live episodes (`episodesBySeriesOptions()`). */
    bySeries: (seriesId: string) => [...queryKeys.episodes.all(), "bySeries", seriesId] as const,
    /** Every live episode 1, for the feed (`firstEpisodesOptions()`, D19). */
    first: () => [...queryKeys.episodes.all(), "first"] as const,
  },

  /** `reader_config()`'s answer (`readerConfigOptions()`). */
  config: {
    all: () => ["config"] as const,
  },

  likes: {
    all: (userId: string) => ["likes", userId] as const,
    /** The viewer's own likes among `episodeIds` (`likedEpisodesOptions()`, D19): the feed's episodes, or a series'. */
    episodes: (userId: string, episodeIds: readonly string[]) =>
      [...queryKeys.likes.all(userId), "episodes", [...episodeIds].sort()] as const,
    /** The viewer's own likes in one series (`likedEpisodesBySeriesOptions()`, D20): the series player's rail. */
    series: (userId: string, seriesId: string) => [...queryKeys.likes.all(userId), "series", seriesId] as const,
  },

  /** The viewer's own `episode_unlocks` rows, read-only (D20); D26 refetches them after an unlock. */
  episodeUnlocks: {
    all: (userId: string) => ["episodeUnlocks", userId] as const,
    /** The rows for one series (`unlocksBySeriesOptions()`): the Episodes sheet's display rule. */
    bySeries: (userId: string, seriesId: string) => [...queryKeys.episodeUnlocks.all(userId), "bySeries", seriesId] as const,
  },

  progress: {
    all: (userId: string) => ["progress", userId] as const,
  },

  follows: {
    all: (userId: string) => ["follows", userId] as const,
  },

  tastes: {
    all: (userId: string) => ["tastes", userId] as const,
  },

  rewards: {
    all: (userId: string) => ["rewards", userId] as const,
  },

  /** A coin balance or history, in memory only: never persisted. Keys add the user id below the root, as `billing`'s do. */
  coins: {
    all: () => ["coins"] as const,
  },

  /** An unlock sheet's quote, in memory only: never persisted. */
  unlockQuote: {
    all: () => ["unlockQuote"] as const,
  },

  /** Comments, fetched again each time the sheet opens: never persisted. */
  comments: {
    all: () => ["comments"] as const,
  },

  catalog: {
    all: () => ["catalog"] as const,
    /**
     * Published books for one M3 tab-strip entry. `tab` is the strip entry's
     * id (`DiscoverTab.id`: "discover", "new" or "genre:<slug>") rather than
     * just the genre, because "Discover" and "New" both query with
     * `genre: null` but are semantically different lists and must cache
     * under separate keys (prompt 11 step 9). `genre` is any slug a story
     * carries, not only the ones `data/genres.ts` knows.
     */
    byTab: (tab: string, genre: string | null) =>
      [...queryKeys.catalog.all(), "byTab", tab, genre] as const,
    /** The pool "Picked for You" ranks on the phone (`recommendCandidatesOptions()`): the same for every reader. */
    recommendCandidates: () => [...queryKeys.catalog.all(), "recommendCandidates"] as const,
    // NO BACKING METRIC — there is no view-counts or reads table behind a
    // "trending" ranking (AGENTS.md Data Contract). Key reserved so callers
    // that need it later invalidate correctly; no fetcher exists for it.
    trending: () => [...queryKeys.catalog.all(), "trending"] as const,
    /** "New Audio Releases" — `audio_count > 0`, ordered newest-first. */
    newAudioReleases: () =>
      [...queryKeys.catalog.all(), "newAudioReleases"] as const,
    /** The genres with a published story — which genre tabs M3 lists (`genresInUseOptions()`). */
    genresInUse: () => [...queryKeys.catalog.all(), "genresInUse"] as const,
  },

  search: {
    all: () => ["search"] as const,
    /** `term` is already normalised by `normalizeSearchTerm()` — see `lib/queries/search.ts`. */
    byTerm: (term: string) => [...queryKeys.search.all(), "byTerm", term] as const,
  },

  appSettings: {
    all: () => ["appSettings"] as const,
  },

  // --- User-scoped: Clerk user id is always the leading segment below the
  // domain, per AGENTS.md step 7's leak-prevention requirement. ---

  unlocks: {
    /** Every `unlocks` row the reader holds — `lib/queries/unlocks.ts`. */
    byUser: (userId: string) => ["unlocks", userId] as const,
  },

  libraryItems: {
    /** The reader's My List — `lib/queries/library-items.ts`. */
    byUser: (userId: string) => ["libraryItems", userId] as const,
  },

  updates: {
    /** Everything the Updates inbox reads for one account: what catalog sync invalidates. */
    all: (userId: string) => ["updates", userId] as const,
    /** Recent chapters of the books on My List — `lib/queries/updates.ts`. */
    byBooks: (userId: string, bookIds: readonly string[]) =>
      [...queryKeys.updates.all(userId), "byBooks", [...bookIds].sort()] as const,
  },

  billing: {
    /** Everything RevenueCat answers — never persisted (`shouldPersistQuery()`, lib/query-client.ts). */
    all: () => ["billing"] as const,
    /** The reader's `ad_free` entitlement — `lib/queries/billing.ts`. */
    entitlement: (userId: string) => [...queryKeys.billing.all(), userId, "entitlement"] as const,
    /** RevenueCat's current offering: M10's plans. Per account, as RevenueCat can target one. */
    offering: (userId: string) => [...queryKeys.billing.all(), userId, "offering"] as const,
  },
} as const;
