// A like's optimistic change (D19; design § 9, the rail; architecture § 12.5):
// what the heart and its count show before the server answers, and what they
// go back to if it refuses. No React, no hooks, no JSX (AGENTS.md § lib/);
// `hooks/use-episode-like.ts` applies these to the query cache.
import type { EpisodeRow } from "@/types/series";

/** The one count the helpers touch. */
type Countable = Pick<EpisodeRow, "id" | "like_count">;

/**
 * The rows with the one episode's like count moved by `delta`, the others
 * untouched. A count never goes below 0: an unlike of an episode whose count
 * the catalogue hasn't caught up with shows 0, never −1. A count the view left
 * null starts from 0.
 */
export function withLikeCount<Row extends Countable>(rows: readonly Row[], episodeId: string, delta: 1 | -1): Row[] {
  return rows.map((row) =>
    row.id === episodeId ? { ...row, like_count: Math.max(0, (row.like_count ?? 0) + delta) } : row,
  );
}

/** The viewer's liked episode ids with `episodeId` added once, or removed. */
export function withLiked(liked: readonly string[], episodeId: string, isLiked: boolean): string[] {
  const without = liked.filter((id) => id !== episodeId);
  return isLiked ? [...without, episodeId] : without;
}
