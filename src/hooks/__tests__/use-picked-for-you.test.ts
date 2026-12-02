/// <reference types="jest" />

import { QueryClient, QueryClientProvider, onlineManager } from "@tanstack/react-query";
import { act, createElement, useEffect, type ReactElement } from "react";

import { usePickedForYou, type PickedForYouView } from "@/hooks/use-picked-for-you";
import { useOnboardingStore } from "@/store/onboarding-store";

// "Picked for You" as M3 reads it (Decisions — 2026-10-08, "Picked for You as
// built"): the states, and how My List, the reading positions and the
// downloads reach the ranking, which `lib/__tests__/recommend.test.ts` tests
// on its own. Rendered with `react-test-renderer`, as `use-announce.test.ts`
// is; Supabase, Clerk and the downloads index are stood in for.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- untyped, and loaded once, for these tests
const { create } = require("react-test-renderer") as {
  create: (element: ReactElement) => { unmount: () => void };
};

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);
jest.mock("@clerk/expo", () => ({ useAuth: () => ({ userId: "user_1" }) }));

let mockDownloads: { book: { id: string } }[] = [];
jest.mock("@/hooks/use-downloads", () => ({ useDownloadEntries: () => mockDownloads }));

type Answer = { data: unknown; error: unknown };
/** What each table answers. A table set to `null` answers only once the test is over. */
let mockAnswers: Record<string, Answer | null> = {};
/** The requests still waiting: a promise nobody ever settles would keep Jest from exiting. */
const mockWaiting: (() => void)[] = [];

jest.mock("@/lib/supabase", () => ({
  supabase: {
    from: (table: string) => {
      const query = {
        select: () => query,
        order: () => query,
        limit: () => query,
        then: (resolve: (answer: Answer) => unknown) => {
          const answer = mockAnswers[table];
          if (answer) return Promise.resolve(answer).then(resolve);
          return new Promise<unknown>((settle) => {
            mockWaiting.push(() => settle(resolve({ data: [], error: null })));
          });
        },
      };
      return query;
    },
  },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NOW = Date.now();
const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(NOW - days * DAY).toISOString();

function story(id: string, title: string, genres: string[], extra: Record<string, unknown> = {}) {
  return {
    id,
    title,
    author: `Author of ${id}`,
    genres,
    cover_path: null,
    chapter_count: 10,
    audio_count: 0,
    free_chapter_count: 3,
    total_duration_seconds: null,
    created_at: ago(90),
    updated_at: ago(90),
    published_at: ago(90),
    ...extra,
  };
}

// The live catalogue's shape on 2026-10-08: a werewolf story, two romances, a fantasy.
const CATALOGUE = [
  story("whispers", "(PART 1) Whispers In the Mist", ["dark_romance", "romance"]),
  story("eclipse", "Eternal Eclipse", ["romance"]),
  story("ashes", "Man of Ashes 001", ["werewolf"]),
  story("planet", "THEY INVADED THE WRONG PLANET", ["fantasy"]),
];

function saved(bookId: string, daysOld = 1) {
  return { id: `item-${bookId}`, book_id: bookId, created_at: ago(daysOld), book: {} };
}

function position(bookId: string, number: number, mode: "text" | "audio") {
  return {
    id: `pos-${bookId}`,
    chapter_id: `chapter-${bookId}`,
    book_id: bookId,
    audio_ms: null,
    text_offset: null,
    last_mode: mode,
    updated_at: ago(1),
    chapter: { number, access: "free", has_text: true, has_audio: true, audio_duration_seconds: 100 },
  };
}

function answers(overrides: Record<string, Answer | null> = {}) {
  mockAnswers = {
    books_catalog: { data: CATALOGUE, error: null },
    library_items: { data: [], error: null },
    reading_positions: { data: [], error: null },
    ...overrides,
  };
}

let latest: PickedForYouView | null = null;
let renderer: ReturnType<typeof create> | null = null;
let client: QueryClient | null = null;

function Probe() {
  const { view } = usePickedForYou();
  // After the commit, not during render: the test reads what the screen would draw.
  useEffect(() => {
    latest = view;
  });
  return null;
}

/** Mounts the hook and lets every request answer. */
async function mount() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client = queryClient;
  await act(async () => {
    renderer = create(createElement(QueryClientProvider, { client: queryClient }, createElement(Probe)));
  });
  // TanStack tells its observers on a timer, so a few real ticks, not just promises.
  await act(async () => {
    for (let i = 0; i < 5; i++) await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function ranked(): { ids: string[]; captions: Map<string, string> } {
  if (latest?.status !== "ranked") throw new Error(`expected a rail, got ${latest?.status}`);
  return {
    ids: latest.books.map((book) => book.id ?? ""),
    captions: new Map(latest.captions),
  };
}

beforeEach(() => {
  latest = null;
  mockDownloads = [];
  answers();
  useOnboardingStore.setState({ selectedGenres: [], hasCompletedOnboarding: true });
});

afterEach(async () => {
  const mounted = renderer;
  renderer = null;
  if (mounted) await act(async () => mounted.unmount());
  // Answer what is still waiting first: a request that settles after the cache
  // is cleared schedules a garbage-collection timer that keeps Jest from exiting.
  for (const answer of mockWaiting.splice(0)) answer();
  await new Promise((resolve) => setTimeout(resolve, 0));
  client?.clear();
  client = null;
  onlineManager.setOnline(true);
});

describe("the states", () => {
  it("is loading until the stories arrive", async () => {
    answers({ books_catalog: null });
    await mount();
    expect(latest).toEqual({ status: "loading" });
  });

  it("fails when the stories can't be read", async () => {
    answers({ books_catalog: { data: null, error: { message: "boom" } } });
    await mount();
    expect(latest).toEqual({ status: "failed" });
  });

  it("is offline, not loading, when there is no connection and nothing cached", async () => {
    onlineManager.setOnline(false);
    await mount();
    expect(latest).toEqual({ status: "offline" });
  });

  it("waits for My List and the positions, so the rail never reorders as they arrive", async () => {
    useOnboardingStore.setState({ selectedGenres: ["romance"] });
    answers({ library_items: null });
    await mount();
    expect(latest).toEqual({ status: "loading" });
  });

  it("ranks without a habit that failed to load, instead of showing nothing", async () => {
    useOnboardingStore.setState({ selectedGenres: ["romance"] });
    answers({ library_items: { data: null, error: { message: "boom" } } });
    await mount();
    expect(ranked().ids).toEqual(["eclipse", "whispers"]);
  });
});

describe("what the reader sees", () => {
  it("invites a reader with no picks and no habits to say what they like", async () => {
    await mount();
    expect(latest).toEqual({ status: "invite" });
  });

  it("shows no rail for picks that match no story yet", async () => {
    useOnboardingStore.setState({ selectedGenres: ["vampire"] });
    await mount();
    expect(latest).toEqual({ status: "hidden" });
  });

  it("ranks a reader who picked two genres no single story carries together", async () => {
    // The old rail asked for both at once and showed nothing.
    useOnboardingStore.setState({ selectedGenres: ["romance", "werewolf"] });
    await mount();
    const { ids, captions } = ranked();
    expect(ids.sort()).toEqual(["ashes", "eclipse", "whispers"]);
    expect(captions.get("eclipse")).toBe("Because you like Romance");
    expect(captions.get("ashes")).toBe("Because you like Werewolf");
  });

  it("builds on a story saved to My List, and doesn't offer it back", async () => {
    answers({ library_items: { data: [saved("whispers")], error: null } });
    await mount();
    const { ids, captions } = ranked();
    expect(ids).toEqual(["eclipse"]);
    expect(captions.get("eclipse")).toBe("Because you saved (Part 1) Whispers in the Mist");
  });

  it("builds on where the reader got to, by what they did last", async () => {
    answers({
      reading_positions: {
        data: [position("whispers", 4, "audio"), position("whispers", 1, "text"), position("ashes", 2, "text")],
        error: null,
      },
    });
    await mount();
    const { ids, captions } = ranked();
    // The story's newest row says how: the first row, a listen. Both stories are out of the rail.
    expect(ids).toEqual(["eclipse"]);
    expect(captions.get("eclipse")).toBe("Because you listened to (Part 1) Whispers in the Mist");
  });

  it("leaves out what is downloaded, and builds on it", async () => {
    mockDownloads = [{ book: { id: "ashes" } }, { book: { id: "ashes" } }];
    useOnboardingStore.setState({ selectedGenres: ["werewolf", "fantasy"] });
    await mount();
    const { ids } = ranked();
    expect(ids).toEqual(["planet"]);
  });

  it("follows a change of picks with no new request", async () => {
    useOnboardingStore.setState({ selectedGenres: ["fantasy"] });
    await mount();
    expect(ranked().ids).toEqual(["planet"]);
    await act(async () => useOnboardingStore.setState({ selectedGenres: ["werewolf"] }));
    expect(ranked().ids).toEqual(["ashes"]);
  });
});
