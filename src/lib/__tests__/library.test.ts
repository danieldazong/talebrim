/// <reference types="jest" />

import { QueryClient, onlineManager } from "@tanstack/react-query";

import { withBookAdded, withBookRemoved } from "@/lib/library";
import type { LibraryItem } from "@/lib/queries/library-items";

// What D16 kept of M7 Library: My List's optimistic updates, which
// `use-my-list.ts` uses, and a paused My List change dropped at sign-out.

function item(bookId: string, audioCount: number | null = 0, overrides: Partial<LibraryItem["book"]> = {}): LibraryItem {
  return {
    id: `item-${bookId}`,
    book_id: bookId,
    created_at: "2026-09-25T10:00:00+00:00",
    book: {
      id: bookId,
      title: `Title ${bookId}`,
      author: `Author ${bookId}`,
      cover_path: null,
      chapter_count: 10,
      audio_count: audioCount,
      ...overrides,
    },
  };
}

describe("optimistic My List", () => {
  const listed = [item("a"), item("b")];

  it("puts an added book first, once", () => {
    const added = withBookAdded(listed, item("c"));
    expect(added.map((entry) => entry.book_id)).toEqual(["c", "a", "b"]);
    expect(withBookAdded(added, item("c"))).toBe(added);
  });

  it("changes nothing when the book is already on the list", () => {
    expect(withBookAdded(listed, item("b"))).toBe(listed);
  });

  it("drops a removed book", () => {
    expect(withBookRemoved(listed, "a").map((entry) => entry.book_id)).toEqual(["b"]);
    expect(withBookRemoved(listed, "z").map((entry) => entry.book_id)).toEqual(["a", "b"]);
  });
});

// Step 14: sign-out's `clearUserScopedState()` calls `queryClient.clear()`.
// A My List change paused offline must never be sent after it, or it would
// go out under the next account's token.
describe("sign-out", () => {
  afterEach(() => onlineManager.setOnline(true));

  it("drops a paused My List change, so it is never sent", async () => {
    const queryClient = new QueryClient();
    queryClient.mount();
    const mutationFn = jest.fn(async () => {});
    onlineManager.setOnline(false);

    const mutation = queryClient
      .getMutationCache()
      .build(queryClient, { mutationFn, scope: { id: "my-list:book-1" } });
    void mutation.execute("add").catch(() => {});
    await Promise.resolve();
    expect(mutation.state.isPaused).toBe(true);

    queryClient.clear();
    onlineManager.setOnline(true);
    await queryClient.resumePausedMutations();
    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(queryClient.getMutationCache().getAll()).toHaveLength(0);
    expect(mutationFn).not.toHaveBeenCalled();

    // Orphaned and still pending, it reschedules its gc timer forever, which
    // would keep jest from exiting. Harmless in the app.
    mutation.destroy();
    queryClient.unmount();
  });
});
