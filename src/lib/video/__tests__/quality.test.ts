/// <reference types="jest" />

import {
  beginQuality,
  recordFirstFrame,
  recordStatus,
  recordTime,
  summarizeQuality,
} from "@/lib/video/quality";

// One playback's numbers (D18; architecture § 7.9): time to first frame,
// stalls and their total time, and the error.

const T = 1_000_000;

describe("time to first frame", () => {
  it("runs from the moment the player became current to its first frame", () => {
    const record = recordFirstFrame(beginQuality(T), T + 240);
    expect(summarizeQuality(record, T + 5_000).timeToFirstFrameMs).toBe(240);
  });

  it("is unknown until the first frame, and only the first counts", () => {
    const started = beginQuality(T);
    expect(summarizeQuality(started, T + 900).timeToFirstFrameMs).toBeNull();
    // Expo fires it again when the stream switches quality.
    const record = recordFirstFrame(recordFirstFrame(started, T + 300), T + 4_000);
    expect(summarizeQuality(record, T + 5_000).timeToFirstFrameMs).toBe(300);
  });
});

describe("stalls", () => {
  it("doesn't count loading before the first frame", () => {
    let record = beginQuality(T);
    record = recordStatus(record, "loading", T + 10);
    record = recordStatus(record, "readyToPlay", T + 200);
    record = recordFirstFrame(record, T + 220);
    expect(summarizeQuality(record, T + 1_000)).toMatchObject({ stalls: 0, stallMs: 0 });
  });

  it("counts each return to loading after the first frame, and their total time", () => {
    let record = recordFirstFrame(beginQuality(T), T + 200);
    record = recordStatus(record, "loading", T + 1_000);
    record = recordStatus(record, "readyToPlay", T + 1_600);
    record = recordStatus(record, "loading", T + 3_000);
    // A second loading while still stalled is the same stall.
    record = recordStatus(record, "loading", T + 3_100);
    record = recordStatus(record, "readyToPlay", T + 3_400);
    expect(summarizeQuality(record, T + 5_000)).toMatchObject({ stalls: 2, stallMs: 1_000 });
  });

  it("counts a stall still open up to now", () => {
    let record = recordFirstFrame(beginQuality(T), T + 200);
    record = recordStatus(record, "loading", T + 1_000);
    expect(summarizeQuality(record, T + 1_750)).toMatchObject({ stalls: 1, stallMs: 750 });
  });

  it("ends a stall when the picture moves on, if no readyToPlay comes", () => {
    let record = recordFirstFrame(beginQuality(T), T + 200);
    record = recordTime(record, 12, T + 900);
    record = recordStatus(record, "loading", T + 1_000);
    record = recordTime(record, 12, T + 1_500);
    expect(summarizeQuality(record, T + 1_500).stalls).toBe(1);
    record = recordTime(record, 12.5, T + 2_000);
    expect(summarizeQuality(record, T + 9_000)).toMatchObject({ stalls: 1, stallMs: 1_000 });
  });

  it("keeps a stall open through an error and its recovery", () => {
    let record = recordFirstFrame(beginQuality(T), T + 200);
    record = recordStatus(record, "loading", T + 1_000);
    record = recordStatus(record, "error", T + 2_000, "segment refused");
    record = recordStatus(record, "loading", T + 2_100);
    record = recordStatus(record, "readyToPlay", T + 3_000);
    expect(summarizeQuality(record, T + 4_000)).toMatchObject({ stalls: 1, stallMs: 2_000 });
  });

  it("ignores a time that isn't one", () => {
    const record = recordFirstFrame(beginQuality(T), T + 200);
    expect(recordTime(record, Number.NaN, T + 300)).toBe(record);
    expect(recordTime(record, -1, T + 300)).toBe(record);
  });
});

describe("errors", () => {
  it("keeps the last error, never an address or a token in it", () => {
    let record = recordStatus(beginQuality(T), "error", T + 50, "Bad");
    record = recordStatus(
      record,
      "error",
      T + 60,
      "HTTP 403 for https://customer-x.cloudflarestream.com/eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ4In0.c2ln/manifest/video.m3u8 (token eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiJ4In0.c2ln)",
    );
    const { error } = summarizeQuality(record, T + 100);
    expect(error).toBe("HTTP 403 for <address> (token <token>)");
    expect(error).not.toMatch(/cloudflarestream|eyJ/);
  });

  it("names an error with no message unknown", () => {
    expect(summarizeQuality(recordStatus(beginQuality(T), "error", T + 1), T + 2).error).toBe("unknown");
  });
});
