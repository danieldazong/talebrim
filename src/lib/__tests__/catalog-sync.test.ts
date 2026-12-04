import { QueryClient, type QueryKey } from "@tanstack/react-query";

import { invalidateCatalog, mergeCatalogChanges, parseCatalogChange, staleCatalogKeys } from "@/lib/catalog-sync";
import { queryKeys } from "@/lib/query-keys";

// The new catalogue's broadcast, as D03 built it: `{ series_ids, episode_ids }`
// on `drama_catalog`, plus the `id` that `realtime.send()` adds (D17).

const SERIES_A = "a8c1e7d2-1f3b-4c5d-9e6f-7a8b9c0d1e2f";
const SERIES_B = "b9d2f8e3-2a4c-4d6e-8f7a-8b9c0d1e2f3a";
const EPISODE_1 = "c0e3a9f4-3b5d-4e7f-9a8b-9c0d1e2f3a4b";
const EPISODE_2 = "d1f4b0a5-4c6e-4f8a-8b9c-0d1e2f3a4b5c";

describe("parseCatalogChange", () => {
  it("reads a series change, and an episode change, ignoring the message's own id", () => {
    expect(parseCatalogChange({ id: "e5a6b7c8", series_ids: [SERIES_A], episode_ids: [] })).toEqual({
      seriesIds: [SERIES_A],
      episodeIds: [],
    });
    expect(parseCatalogChange({ series_ids: [SERIES_A, SERIES_B], episode_ids: [EPISODE_1] })).toEqual({
      seriesIds: [SERIES_A, SERIES_B],
      episodeIds: [EPISODE_1],
    });
  });

  it("keeps null for over 100 episodes", () => {
    expect(parseCatalogChange({ series_ids: [SERIES_A], episode_ids: null })).toEqual({
      seriesIds: [SERIES_A],
      episodeIds: null,
    });
  });

  it("is null, refresh everything, for anything malformed", () => {
    const malformed: unknown[] = [
      null,
      undefined,
      "changed",
      [SERIES_A],
      {},
      { series_ids: [], episode_ids: [] },
      { series_ids: null, episode_ids: [] },
      { series_ids: [SERIES_A, 7], episode_ids: [] },
      { series_ids: [""], episode_ids: [] },
      { series_ids: [SERIES_A] },
      { series_ids: [SERIES_A], episode_ids: "all" },
      { series_ids: [SERIES_A], episode_ids: [null] },
      // The read-and-listen topic's shape never reaches this parser, but if it did:
      { book_ids: [SERIES_A], chapter_ids: [] },
    ];
    for (const payload of malformed) expect(parseCatalogChange(payload)).toBeNull();
  });
});

describe("mergeCatalogChanges", () => {
  it("joins the ids, each once", () => {
    expect(
      mergeCatalogChanges(
        { seriesIds: [SERIES_A], episodeIds: [EPISODE_1] },
        { seriesIds: [SERIES_A, SERIES_B], episodeIds: [EPISODE_1, EPISODE_2] },
      ),
    ).toEqual({ seriesIds: [SERIES_A, SERIES_B], episodeIds: [EPISODE_1, EPISODE_2] });
  });

  it("is null for the episodes when either side was too many to list", () => {
    expect(
      mergeCatalogChanges({ seriesIds: [SERIES_A], episodeIds: null }, { seriesIds: [SERIES_B], episodeIds: [EPISODE_1] })
        .episodeIds,
    ).toBeNull();
    expect(
      mergeCatalogChanges({ seriesIds: [SERIES_A], episodeIds: [] }, { seriesIds: [SERIES_A], episodeIds: null }).episodeIds,
    ).toBeNull();
  });
});

describe("staleCatalogKeys", () => {
  it("always includes the feed's episode-1 query: any series' episode 1 can change", () => {
    expect(staleCatalogKeys({ seriesIds: [SERIES_A], episodeIds: [] })).toEqual([
      queryKeys.series.list(),
      queryKeys.episodes.first(),
      queryKeys.series.detail(SERIES_A),
      queryKeys.episodes.bySeries(SERIES_A),
    ]);
    // The `episodes` root covers it when the scope is unknown.
    expect(staleCatalogKeys(null)).toEqual([queryKeys.series.all(), queryKeys.episodes.all(), queryKeys.config.all()]);
  });
});

describe("invalidateCatalog", () => {
  let client: QueryClient;

  const cached: QueryKey[] = [
    queryKeys.series.list(),
    queryKeys.series.detail(SERIES_A),
    queryKeys.series.detail(SERIES_B),
    queryKeys.episodes.bySeries(SERIES_A),
    queryKeys.episodes.bySeries(SERIES_B),
    queryKeys.episodes.first(),
    queryKeys.config.all(),
    queryKeys.coins.all(),
    queryKeys.likes.all("user_a"),
    queryKeys.likes.episodes("user_a", ["e1"]),
  ];

  function stale(): QueryKey[] {
    return cached.filter((queryKey) => client.getQueryState(queryKey)?.isInvalidated);
  }

  beforeEach(() => {
    client = new QueryClient();
    for (const queryKey of cached) client.setQueryData(queryKey, []);
  });

  afterEach(() => client.clear());

  it("refreshes the list, the feed's episode 1s and the named series' page and episodes, nothing else", async () => {
    await invalidateCatalog(client, { seriesIds: [SERIES_A], episodeIds: [EPISODE_1] });
    expect(stale()).toEqual([
      queryKeys.series.list(),
      queryKeys.series.detail(SERIES_A),
      queryKeys.episodes.bySeries(SERIES_A),
      queryKeys.episodes.first(),
    ]);
  });

  it("refreshes the whole catalogue and the settings when the scope is unknown, never a viewer's rows", async () => {
    await invalidateCatalog(client, null);
    expect(stale()).toEqual([
      queryKeys.series.list(),
      queryKeys.series.detail(SERIES_A),
      queryKeys.series.detail(SERIES_B),
      queryKeys.episodes.bySeries(SERIES_A),
      queryKeys.episodes.bySeries(SERIES_B),
      queryKeys.episodes.first(),
      queryKeys.config.all(),
    ]);
  });
});
