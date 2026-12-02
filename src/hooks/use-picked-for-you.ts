import { useAuth } from "@clerk/expo";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useDownloadEntries } from "@/hooks/use-downloads";
import { libraryItemsByUserOptions } from "@/lib/queries/library-items";
import { recommendCandidatesOptions } from "@/lib/queries/catalog";
import { recentPositionsOptions } from "@/lib/queries/reading-position";
import { rankPicks, reasonText, type StartedBook } from "@/lib/recommend";
import { useOnboardingStore } from "@/store/onboarding-store";
import type { CarouselBookRow } from "@/types/catalog";

/**
 * What M3's "Picked for You" shows.
 * - `ranked`: the rail, with a caption for each story.
 * - `invite`: nothing to go on yet (no picks and no habits): a card asking
 *   what the reader likes, never a rail called "Picked for You".
 * - `hidden`: the reader's picks match no story yet. A rail that says nothing
 *   is worse than none.
 */
export type PickedForYouView =
  | { status: "loading" | "offline" | "failed" | "invite" | "hidden" }
  | { status: "ranked"; books: CarouselBookRow[]; captions: ReadonlyMap<string, string> };

/**
 * The ranking of `lib/recommend.ts` over the newest published stories, from
 * the reader's picks (the `onboarding` slice), My List, where they got to in
 * each story and what they downloaded. Each is data the app already holds:
 * My List and the positions are the keys Library and Continue read, and
 * the ranking is worked out on the phone.
 *
 * The stories are required; the reader's habits are waited for only while
 * they are on their way. Offline or failed, the rail is ranked without them
 * rather than not shown.
 */
export function usePickedForYou(): { view: PickedForYouView; retry: () => void } {
  const { userId } = useAuth();
  const picks = useOnboardingStore((state) => state.selectedGenres);
  const downloads = useDownloadEntries();
  const candidates = useQuery(recommendCandidatesOptions());
  const list = useQuery({ ...libraryItemsByUserOptions(userId ?? ""), enabled: Boolean(userId) });
  const recent = useQuery({ ...recentPositionsOptions(userId ?? ""), enabled: Boolean(userId) });

  // "Now" for the ranking is when the newest of these answers arrived: pure,
  // and a habit that fades over 30 days doesn't care about the minutes between.
  const now = Math.max(candidates.dataUpdatedAt, list.dataUpdatedAt, recent.dataUpdatedAt);

  const ranked = useMemo(() => {
    if (candidates.data === undefined) return null;
    const started: StartedBook[] = [];
    const seen = new Set<string>();
    // Newest first, so a story's first row is where the reader is now.
    for (const row of recent.data ?? []) {
      if (!row.book_id || seen.has(row.book_id)) continue;
      seen.add(row.book_id);
      started.push({
        bookId: row.book_id,
        chapter: row.chapter.number ?? 1,
        // The table's check constraint allows exactly these two.
        mode: row.last_mode === "audio" ? "audio" : "text",
        at: row.updated_at,
      });
    }
    return rankPicks(candidates.data, {
      picks,
      saved: (list.data ?? []).map((item) => ({ bookId: item.book_id, savedAt: item.created_at })),
      started,
      downloaded: downloads.map((entry) => entry.book.id),
      now,
    });
  }, [candidates.data, picks, list.data, recent.data, downloads, now]);

  const retry = () => {
    void candidates.refetch();
    void list.refetch();
    void recent.refetch();
  };

  if (ranked === null) {
    if (candidates.isError) return { view: { status: "failed" }, retry };
    // Offline with nothing cached: the query is paused, not loading.
    if (candidates.fetchStatus === "paused") return { view: { status: "offline" }, retry };
    return { view: { status: "loading" }, retry };
  }

  // The habits on their way: wait for them, so the rail doesn't reorder a
  // moment after it appears.
  if ([list, recent].some((query) => query.isPending && query.fetchStatus === "fetching")) {
    return { view: { status: "loading" }, retry };
  }

  if (ranked.status === "invite") return { view: { status: "invite" }, retry };
  if (ranked.status === "empty") return { view: { status: "hidden" }, retry };

  return {
    view: {
      status: "ranked",
      books: ranked.picks.map((pick) => pick.book),
      captions: new Map(
        ranked.picks.flatMap((pick) => (pick.book.id ? [[pick.book.id, reasonText(pick.reason)] as const] : [])),
      ),
    },
    retry,
  };
}
