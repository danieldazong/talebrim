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

export const queryKeys = {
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
