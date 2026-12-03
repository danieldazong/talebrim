import { isBelowMinimum } from "@/lib/app-version";

// The minimum supported version (D17; architecture § 9.2): a build below it is
// asked to update. A missing or malformed value never blocks.

describe("isBelowMinimum", () => {
  it("compares part by part, as numbers", () => {
    expect(isBelowMinimum("1.2.9", "1.2.10")).toBe(true);
    expect(isBelowMinimum("1.2.10", "1.2.9")).toBe(false);
    expect(isBelowMinimum("1.0.0", "99.0.0")).toBe(true);
    expect(isBelowMinimum("2.0.0", "1.9.9")).toBe(false);
    expect(isBelowMinimum("1.9.9", "2.0.0")).toBe(true);
  });

  it("lets the minimum itself and anything above it through", () => {
    expect(isBelowMinimum("1.0.0", "1.0.0")).toBe(false);
    expect(isBelowMinimum("1.0.1", "1.0.0")).toBe(false);
  });

  it("reads a missing part as 0", () => {
    expect(isBelowMinimum("1.2", "1.2.0")).toBe(false);
    expect(isBelowMinimum("1.2.0", "1.2")).toBe(false);
    expect(isBelowMinimum("1.2", "1.2.1")).toBe(true);
    expect(isBelowMinimum("1", "1.0.1")).toBe(true);
  });

  it("ignores spaces around a version", () => {
    expect(isBelowMinimum(" 1.0.0 ", "1.0.1\n")).toBe(true);
  });

  it("never blocks without a minimum: none set, or no settings at all", () => {
    for (const minimum of [null, undefined, ""]) expect(isBelowMinimum("1.0.0", minimum)).toBe(false);
  });

  it("never blocks a build that reports no version, as the web preview doesn't", () => {
    for (const current of [null, undefined, ""]) expect(isBelowMinimum(current, "99.0.0")).toBe(false);
  });

  it("never blocks on a malformed value, on either side", () => {
    for (const bad of ["v1.2.0", "1.2.x", "1..2", ".1", "1.", "1.2.0-beta", "latest", "1,2,0", "-1"]) {
      expect(isBelowMinimum("1.0.0", bad)).toBe(false);
      expect(isBelowMinimum(bad, "99.0.0")).toBe(false);
    }
  });
});
