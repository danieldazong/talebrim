// My List's optimistic updates — prompt 21 step 12. What D16 kept of M7
// Library's pure parts: `hooks/use-my-list.ts` uses these two, and D22
// rebuilds My List (architecture § 16).
// No React, no hooks, no JSX — AGENTS.md § Where code goes.
import type { LibraryItem } from "@/lib/queries/library-items";

/** An optimistic add: the book goes first, once. Already listed, nothing changes. */
export function withBookAdded(items: LibraryItem[], item: LibraryItem): LibraryItem[] {
  return items.some((existing) => existing.book_id === item.book_id) ? items : [item, ...items];
}

/** An optimistic remove. */
export function withBookRemoved(items: LibraryItem[], bookId: string): LibraryItem[] {
  return items.filter((item) => item.book_id !== bookId);
}
