import { queryOptions } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { supabase } from "@/lib/supabase";

// A viewer's own `episode_unlocks` rows (architecture § 9.10; D05): read
// here, never written. The app opens an episode only through the server's
// functions (D26); these rows feed the Episodes sheet's display rule
// (`lib/video/rules.ts`, `isOpen()`), and the server decides at play time.

/**
 * The episodes of one series the viewer has unlocked, in one request. RLS
 * scopes the rows to the caller; `userId` keys the cache per account, in the
 * viewer's persisted bucket (`episodeUnlocks` root). D26 refetches it after
 * an unlock.
 */
export const unlocksBySeriesOptions = (userId: string, seriesId: string) =>
  queryOptions({
    queryKey: queryKeys.episodeUnlocks.bySeries(userId, seriesId),
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase.from("episode_unlocks").select("episode_id").eq("series_id", seriesId);
      if (error) throw error;
      return data.map((row) => row.episode_id);
    },
  });
