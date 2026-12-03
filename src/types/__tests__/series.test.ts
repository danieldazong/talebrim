import { parseReaderConfig, parseSeriesTags } from "@/types/series";

// `series_catalog.tags` and `reader_config()` are JSON the generated types
// can't describe: each is read as untrusted data (D17).

const ROMANCE = { id: "8a1f6c2e-3b4d-4e5f-8a9b-0c1d2e3f4a5b", slug: "romance", label: "Romance", kind: "genre", sort: 1 };
const FATED = { id: "1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e", slug: "fated-mates", label: "Fated mates", kind: "trope", sort: 4 };

describe("parseSeriesTags", () => {
  it("keeps every tag in the series' own order, the main tag first", () => {
    expect(parseSeriesTags([FATED, ROMANCE])).toEqual([FATED, ROMANCE]);
  });

  it("is no tags for anything that isn't a list", () => {
    for (const value of [null, undefined, "romance", 3, {}, { 0: ROMANCE }]) {
      expect(parseSeriesTags(value)).toEqual([]);
    }
  });

  it("drops a malformed entry and keeps the rest", () => {
    const malformed = [
      null,
      "romance",
      [ROMANCE],
      { ...ROMANCE, id: 7 },
      { ...ROMANCE, id: "" },
      { ...ROMANCE, slug: null },
      { ...ROMANCE, label: "  " },
      { ...ROMANCE, kind: "mood" },
      { ...ROMANCE, sort: "1" },
      { ...ROMANCE, sort: Number.NaN },
      { slug: "romance", label: "Romance", kind: "genre", sort: 1 },
    ];
    expect(parseSeriesTags([...malformed, FATED])).toEqual([FATED]);
  });

  it("keeps only the five keys", () => {
    expect(parseSeriesTags([{ ...ROMANCE, position: 0, is_active: true }])).toEqual([ROMANCE]);
  });
});

/** The answer D03 built, read live on 2026-12-03. */
const LIVE = {
  poster_cdn_domain: "https://fwjrdzzdtshbqrfkgivd.supabase.co",
  default_coins_per_episode: 20,
  min_supported_app_version: null,
  comments_enabled: false,
  social_proof: {
    like_count_min: 1,
    comment_count_min: 1,
    new_label_days: 14,
    rising_top_percent: 10,
    rising_min_viewers_24h: 200,
    top_in_tag_min_series: 20,
  },
};

describe("parseReaderConfig", () => {
  it("reads the live answer as it is", () => {
    expect(parseReaderConfig(LIVE)).toEqual(LIVE);
    expect(parseReaderConfig({ ...LIVE, min_supported_app_version: "1.2.0" })?.min_supported_app_version).toBe("1.2.0");
  });

  it("is null for an answer that isn't an object: no settings row, or garbage", () => {
    for (const value of [null, undefined, "settings", 1, true, [LIVE]]) {
      expect(parseReaderConfig(value)).toBeNull();
    }
  });

  it("makes a missing or mistyped key that key's null, and keeps the others", () => {
    const config = parseReaderConfig({
      poster_cdn_domain: 42,
      default_coins_per_episode: "20",
      min_supported_app_version: 1.2,
      comments_enabled: "yes",
      social_proof: { ...LIVE.social_proof, new_label_days: "14", rising_top_percent: Infinity },
    });
    expect(config).toEqual({
      poster_cdn_domain: null,
      default_coins_per_episode: null,
      min_supported_app_version: null,
      comments_enabled: null,
      social_proof: { ...LIVE.social_proof, new_label_days: null, rising_top_percent: null },
    });
  });

  it("reads an empty text as no value", () => {
    const config = parseReaderConfig({ ...LIVE, poster_cdn_domain: "", min_supported_app_version: "  " });
    expect(config?.poster_cdn_domain).toBeNull();
    expect(config?.min_supported_app_version).toBeNull();
  });

  it("gives every threshold null when social_proof isn't an object", () => {
    for (const socialProof of [undefined, null, [], "on", 3]) {
      expect(parseReaderConfig({ ...LIVE, social_proof: socialProof })?.social_proof).toEqual({
        like_count_min: null,
        comment_count_min: null,
        new_label_days: null,
        rising_top_percent: null,
        rising_min_viewers_24h: null,
        top_in_tag_min_series: null,
      });
    }
  });

  it("ignores keys it doesn't know", () => {
    expect(parseReaderConfig({ ...LIVE, comment_blocked_words: ["secret"] })).toEqual(LIVE);
  });
});
