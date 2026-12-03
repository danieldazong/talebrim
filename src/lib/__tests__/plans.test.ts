import { isSubscriptionFrom } from "@/lib/plans";

// `lib/plans.ts` imports expo-router for `openPlans()`; nothing here navigates.
jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));

describe("where M10 was opened from", () => {
  it("knows M10's sources, and nothing else", () => {
    for (const from of ["profile_upsell", "profile_manage"]) {
      expect(isSubscriptionFrom(from)).toBe(true);
    }
    // The retired paywall and chapter list no longer open it.
    for (const from of [undefined, null, "", "profile", "paywall", "chapter_list", "reader_end", ["profile_upsell"]]) {
      expect(isSubscriptionFrom(from)).toBe(false);
    }
  });
});
