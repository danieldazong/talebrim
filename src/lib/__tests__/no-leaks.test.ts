/// <reference types="jest" />

import { parsePeriod, plansFrom, renewalLine, storeTitle, type Entitlement, type PlanPackage } from "@/lib/billing";
import {
  formatBytes,
  formatBytesSpoken,
  formatCount,
  formatCountSpoken,
  formatDate,
  formatDuration,
  formatDurationCompact,
  formatDurationSpoken,
  formatSpeed,
  titleCase,
} from "@/lib/format";
import {
  storyChapterCount,
  updateAge,
  updateChapterLabel,
  updatesBellLabel,
} from "@/lib/updates";

// What the app prints must never be the words of a bug: "null", "undefined",
// "NaN", "Infinity", "[object Object]", or "0:00" over a length nobody measured
// (prompt 26 step 7). Each formatter below is given what a bad row, a dropped
// event or a corrupt cache could hand it, and the text it returns is read.

// Loading the SDK pulls in its browser bundle, which Jest can't parse
// (`billing.test.ts` does the same).
jest.mock("react-native-purchases", () => ({
  PURCHASES_ERROR_CODE: jest.requireActual("@revenuecat/purchases-typescript-internal").PURCHASES_ERROR_CODE,
}));

const LEAK = /\bnull\b|\bundefined\b|\bNaN\b|\bInfinity\b|\[object Object\]/;

/** Fails if `text` carries one of the words of a bug. */
function expectClean(text: string | null): void {
  if (text !== null) expect(text).not.toMatch(LEAK);
}

/** What arithmetic makes of a number that was never one. */
const NOT_FINITE = [NaN, Infinity, -Infinity] as const;

/** A length, a count or a price cannot be these either. */
const BAD_NUMBERS = [...NOT_FINITE, -1] as const;

describe("lib/format.ts", () => {
  it("calls a duration nobody measured unknown, never 0:00, NaN or Infinity", () => {
    for (const bad of [null, ...BAD_NUMBERS]) {
      expect(formatDuration(bad)).toBe("Duration unknown");
      expect(formatDurationSpoken(bad)).toBe("Duration unknown");
      expect(formatDurationCompact(bad)).toBe("Duration unknown");
    }
  });

  it("prints a size as 0 KB, never NaN, for a size that isn't a number", () => {
    for (const bad of [NaN, Infinity, -Infinity, -1, 0]) {
      expect(formatBytes(bad)).toBe("0 KB");
      expect(formatBytesSpoken(bad)).toBe("0 kilobytes");
    }
  });

  it("shows 0 for a like or comment count that isn't a number, never NaN or a minus", () => {
    for (const bad of BAD_NUMBERS) {
      expect(formatCount(bad)).toBe("0");
      expect(formatCountSpoken(bad)).toBe("0");
    }
    expect(formatCount(1_799)).toBe("1.7K");
  });

  it("reads a playback rate that isn't a number as the normal one", () => {
    for (const bad of [NaN, Infinity, -Infinity]) expect(formatSpeed(bad)).toBe("1.0");
    expect(formatSpeed(1)).toBe("1.0");
    expect(formatSpeed(1.25)).toBe("1.25");
  });

  it("returns null for a date that isn't one, and a title of nothing as nothing", () => {
    for (const bad of ["", "not a date", "2026-13-45T99:99:99Z"]) expect(formatDate(bad)).toBeNull();
    expect(titleCase("")).toBe("");
  });
});

describe("lib/updates.ts", () => {
  it("has no chapter count for one that isn't a number or is below one", () => {
    for (const bad of [null, ...BAD_NUMBERS, 0]) expect(storyChapterCount(bad)).toBeNull();
    expect(storyChapterCount(1)).toBe("1 chapter");
    expect(storyChapterCount(15)).toBe("15 chapters");
  });

  it("says how long ago without the words of a bug, for a time that isn't one", () => {
    const now = Date.parse("2026-10-07T12:00:00Z");
    for (const bad of [NaN, Infinity, -Infinity]) {
      expectClean(updateAge(bad, now, null).shown);
      expectClean(updateAge(bad, now, "7 Oct 2026").shown);
      expectClean(updateAge(now, bad, null).spoken);
    }
    expect(updateAge(now - 5 * 60_000, now, null).shown).toBe("5 min ago");
  });

  it("labels the bell and a chapter without the words of a bug", () => {
    expect(updatesBellLabel({ chapters: NaN, stories: NaN })).toBe("Updates");
    expect(updatesBellLabel({ chapters: 0, stories: 0 })).toBe("Updates");
    expect(updateChapterLabel(8, null)).toBe("Chapter 8");
    expect(updateChapterLabel(8, "   ")).toBe("Chapter 8");
  });
});

describe("lib/billing.ts", () => {
  function pkg(identifier: string, period: string | null, perWeek: number | null, perWeekString: string | null): PlanPackage {
    return {
      identifier,
      product: {
        identifier: `plan:${identifier}`,
        title: `Plan ${identifier} (Talebrim)`,
        priceString: "$4.99",
        pricePerWeek: perWeek,
        pricePerWeekString: perWeekString,
        subscriptionPeriod: period,
      },
    };
  }

  it("has no period for anything but a real one", () => {
    for (const bad of [null, "", "P", "PW", "P0W", "P-1W", "PNaNW", "P1.5W", "P1H", "1W", "P1W2D"]) {
      expect(parsePeriod(bad)).toBeNull();
    }
    // More digits than a number holds is Infinity, not a period.
    expect(parsePeriod(`P${"9".repeat(400)}D`)).toBeNull();
    expect(parsePeriod("P1W")).toEqual({ unit: "week", count: 1 });
  });

  it("builds plan cards from prices that are missing, zero or not a number without the words of a bug", () => {
    for (const bad of [null, 0, ...BAD_NUMBERS]) {
      const plans = plansFrom([pkg("weekly", "P1W", 4.99, "$4.99"), pkg("yearly", "P1Y", bad, null), pkg("other", null, bad, null)], "play");
      for (const plan of plans) {
        for (const text of [plan.name, plan.title, plan.price, plan.subline, plan.spoken, plan.renewal]) expectClean(text);
        if (plan.badge !== null) {
          expect(Number.isInteger(plan.badge.percent)).toBe(true);
          expect(plan.badge.percent).toBeGreaterThan(0);
        }
      }
    }
  });

  it("builds the status card's date line only from a date, never 'Renews null'", () => {
    const entitlement = (expiresAt: string | null, willRenew = true): Entitlement => ({
      active: true,
      expiresAt,
      willRenew,
      productId: null,
      planId: null,
      store: null,
      managementUrl: null,
    });
    for (const bad of [null, "", "not a date"]) expect(renewalLine(entitlement(bad), null)).toBeNull();
    expect(renewalLine(entitlement("2026-10-09T09:00:00Z"), null)).toMatch(/^Renews /);
    expect(renewalLine(entitlement("2026-10-09T09:00:00Z", false), null)).toMatch(/^Ends /);
    expect(storeTitle("")).toBe("");
  });
});
