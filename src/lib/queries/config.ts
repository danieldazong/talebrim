import { queryOptions } from "@tanstack/react-query";

import { queryKeys } from "@/lib/query-keys";
import { supabase } from "@/lib/supabase";
import { parseReaderConfig, type ReaderConfig } from "@/types/series";

/**
 * The app's settings through `reader_config()` (architecture § 9.8), never
 * the `app_config` table, which viewers can't read. Guests call it too. Its
 * answer is typed `Json`, so it is read as untrusted data: null when there is
 * no settings row or the answer isn't an object.
 *
 * Settings-like, so an hour fresh; every catalogue catch-up refreshes it
 * anyway (`invalidateCatalog(null)`), which is how a new minimum version
 * reaches an open app.
 */
export const readerConfigOptions = () =>
  queryOptions({
    queryKey: queryKeys.config.all(),
    queryFn: async (): Promise<ReaderConfig | null> => {
      const { data, error } = await supabase.rpc("reader_config");
      if (error) throw error;
      return parseReaderConfig(data);
    },
    staleTime: 60 * 60 * 1000,
  });
