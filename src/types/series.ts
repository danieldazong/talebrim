// The catalogue as the app reads it (architecture § 9.7, § 9.8): rows of the
// two views and the answer of `reader_config()`. Never hand-edit
// `types/database.ts`; these are derived from it, or read as untrusted data
// where it types an answer as `Json`.
import type { Database } from "@/types/database";

type SeriesView = Database["public"]["Views"]["series_catalog"]["Row"];
type EpisodeView = Database["public"]["Views"]["episodes_catalog"]["Row"];

/**
 * The views type every column as nullable. The fetchers drop a row whose `id`
 * is null, so a row the app holds always has one; every other column keeps
 * the view's type.
 */
type WithId<Row extends { id: string | null }> = Omit<Row, "id"> & { id: string };

/** A published series: the columns `lib/queries/series.ts` selects. */
export type SeriesRow = WithId<
  Pick<
    SeriesView,
    | "id"
    | "title"
    | "logline"
    | "synopsis"
    | "poster_path"
    | "release_status"
    | "feature_rank"
    | "published_at"
    | "tags"
    | "episode_count"
    | "free_episode_count"
    | "latest_episode_at"
  >
>;

/** A live episode, with its like and comment counts: the columns `lib/queries/series.ts` selects. */
export type EpisodeRow = WithId<
  Pick<
    EpisodeView,
    | "id"
    | "series_id"
    | "number"
    | "title"
    | "access"
    | "duration_seconds"
    | "published_at"
    | "has_captions"
    | "like_count"
    | "comment_count"
  >
>;

/** A tag on a series, as `series_catalog.tags` lists it: in the series' own order, the main tag first. */
export type SeriesTag = {
  /** What `viewer_profiles.taste_tag_ids` stores (D25). */
  id: string;
  slug: string;
  label: string;
  kind: "genre" | "trope";
  /** The dashboard's order for Discover's tag strip (D24). */
  sort: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** A non-blank string, or null: an empty value is no value. */
function textOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function numberOrNull(value: unknown): number | null {
  return isFiniteNumber(value) ? value : null;
}

/**
 * `series_catalog.tags`, a JSON list of `{ id, slug, label, kind, sort }`.
 * Kept in the order given; an entry that isn't that shape is dropped, and
 * anything that isn't a list is no tags.
 */
export function parseSeriesTags(value: unknown): SeriesTag[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): SeriesTag[] => {
    if (!isRecord(entry)) return [];
    const { id, slug, label, kind, sort } = entry;
    if (typeof id !== "string" || id === "" || typeof slug !== "string" || slug === "") return [];
    if (typeof label !== "string" || label.trim() === "") return [];
    if (kind !== "genre" && kind !== "trope") return [];
    if (!isFiniteNumber(sort)) return [];
    return [{ id, slug, label, kind, sort }];
  });
}

/** `reader_config()`'s thresholds for the numbers the app shows (architecture § 12.2). */
export type SocialProof = {
  like_count_min: number | null;
  comment_count_min: number | null;
  new_label_days: number | null;
  rising_top_percent: number | null;
  rising_min_viewers_24h: number | null;
  top_in_tag_min_series: number | null;
};

/** What `reader_config()` answers, each key null when it is missing or of the wrong type. */
export type ReaderConfig = {
  /** Builds poster addresses (`lib/posters.ts`). */
  poster_cdn_domain: string | null;
  default_coins_per_episode: number | null;
  /** Below it, a build asks to be updated (`lib/app-version.ts`). Null: every version is fine. */
  min_supported_app_version: string | null;
  comments_enabled: boolean | null;
  social_proof: SocialProof;
};

/**
 * Reads `reader_config()`'s answer, which the generated types call `Json`, as
 * untrusted data. Anything that isn't an object is null (no settings row
 * answers null); a key that is missing or of the wrong type is that key's
 * null, so one bad value never hides the others.
 */
export function parseReaderConfig(value: unknown): ReaderConfig | null {
  if (!isRecord(value)) return null;
  const proof = isRecord(value.social_proof) ? value.social_proof : {};
  return {
    poster_cdn_domain: textOrNull(value.poster_cdn_domain),
    default_coins_per_episode: numberOrNull(value.default_coins_per_episode),
    min_supported_app_version: textOrNull(value.min_supported_app_version),
    comments_enabled: typeof value.comments_enabled === "boolean" ? value.comments_enabled : null,
    social_proof: {
      like_count_min: numberOrNull(proof.like_count_min),
      comment_count_min: numberOrNull(proof.comment_count_min),
      new_label_days: numberOrNull(proof.new_label_days),
      rising_top_percent: numberOrNull(proof.rising_top_percent),
      rising_min_viewers_24h: numberOrNull(proof.rising_min_viewers_24h),
      top_in_tag_min_series: numberOrNull(proof.top_in_tag_min_series),
    },
  };
}
