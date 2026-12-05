/// <reference types="jest" />

import { QueryClient } from "@tanstack/react-query";

import { retryDelayFor, shouldPersistQuery } from "@/lib/query-client";
import { queryKeys } from "@/lib/query-keys";

// What the persisted TanStack cache writes to disk: never RevenueCat's
// answers; the catalogue and settings, yes.

jest.mock("@react-native-community/netinfo", () =>
  jest.requireActual("@react-native-community/netinfo/jest/netinfo-mock.js"),
);
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

const client = new QueryClient();

// Each query's garbage-collection timer would keep Jest running.
afterAll(() => client.clear());

function persisted(queryKey: readonly unknown[]): boolean {
  client.setQueryData(queryKey, "value");
  const query = client.getQueryCache().find({ queryKey, exact: true });
  if (query === undefined) throw new Error("no query");
  return shouldPersistQuery(query);
}

describe("shouldPersistQuery", () => {
  it("never persists RevenueCat's answers", () => {
    expect(persisted(queryKeys.billing.entitlement("user_a"))).toBe(false);
    expect(persisted(queryKeys.billing.offering("user_a"))).toBe(false);
  });

  // Architecture § 8.5: a balance, a quote or a comment kept on disk could show
  // a number that is no longer true. Each root is listed now, before its prompt.
  it("never persists a coin balance, an unlock quote or a comment, whatever the prompt adds under them", () => {
    for (const root of [queryKeys.coins.all(), queryKeys.unlockQuote.all(), queryKeys.comments.all()]) {
      expect(persisted(root)).toBe(false);
      expect(persisted([...root, "user_a", "anything"])).toBe(false);
    }
  });

  it("persists the catalogue, the settings and a viewer's own rows", () => {
    expect(persisted(queryKeys.series.list())).toBe(true);
    expect(persisted(queryKeys.series.detail("series_a"))).toBe(true);
    expect(persisted(queryKeys.episodes.bySeries("series_a"))).toBe(true);
    expect(persisted(queryKeys.episodes.first())).toBe(true);
    expect(persisted(queryKeys.config.all())).toBe(true);
    for (const root of [
      queryKeys.likes,
      queryKeys.episodeUnlocks,
      queryKeys.progress,
      queryKeys.follows,
      queryKeys.tastes,
      queryKeys.rewards,
    ]) {
      expect(persisted(root.all("user_a"))).toBe(true);
    }
    // A viewer's likes, by the episodes on screen (D19): their own rows, kept.
    expect(persisted(queryKeys.likes.episodes("user_a", ["e1", "e2"]))).toBe(true);
    // A viewer's likes and unlocks in one series (D20): their own rows, kept.
    expect(persisted(queryKeys.likes.series("user_a", "series_a"))).toBe(true);
    expect(persisted(queryKeys.episodeUnlocks.bySeries("user_a", "series_a"))).toBe(true);
    // The read-and-listen keys, until D22 and D24.
    expect(persisted(queryKeys.catalog.byTab("discover", null))).toBe(true);
    expect(persisted(queryKeys.appSettings.all())).toBe(true);
  });
});

// Android runs no timer for an app in the background, except a zero-length
// one (2026-10-02): a delayed retry there waited until the app came back.
describe("retryDelayFor", () => {
  it("backs off on screen, as TanStack does by default", () => {
    expect([0, 1, 2, 5, 10].map((count) => retryDelayFor(count, "active"))).toEqual([1_000, 2_000, 4_000, 30_000, 30_000]);
  });

  it("retries at once in the background, or before the app's state is known", () => {
    expect(retryDelayFor(1, "background")).toBe(0);
    expect(retryDelayFor(1, "inactive")).toBe(0);
    expect(retryDelayFor(1, null)).toBe(0);
  });
});
