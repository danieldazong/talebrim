/// <reference types="jest" />
/// <reference types="node" />

import AsyncStorage from "@react-native-async-storage/async-storage";
import { FunctionsFetchError, FunctionsHttpError } from "@supabase/supabase-js";
import * as fs from "fs";
import * as path from "path";

import {
  clearPlaybackCache,
  getPlayback,
  PLAYBACK_BATCH_SIZE,
  PlaybackError,
  prefetchPlayback,
  refreshPlayback,
  setPlaybackViewer,
} from "@/lib/video/tokens";

// The `playback` client (D18; architecture § 6.6, § 10.1): batches of at most
// 10, a call in flight shared, URLs kept in memory until 10 minutes before
// they expire, locked and unavailable answers never kept, the answer read as
// untrusted data, and nothing on disk or in a log.

const mockInvoke = jest.fn();
jest.mock("@/lib/supabase", () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => mockInvoke(...args) } },
}));
jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

type InvokeOptions = { body: { episode_ids: string[]; kind: string }; headers?: unknown };

const NOW = Date.parse("2026-12-04T12:00:00.000Z");
const SIX_HOURS = 6 * 60 * 60 * 1000;
const TEN_MINUTES = 10 * 60 * 1000;

const episode = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const hlsUrl = (id: string) => `https://customer-test.cloudflarestream.com/eyJ.token-${id}/manifest/video.m3u8`;

function playable(id: string, fields: Record<string, unknown> = {}) {
  return {
    episode_id: id,
    status: "free",
    hls_url: hlsUrl(id),
    thumbnail_url: `https://customer-test.cloudflarestream.com/eyJ.token-${id}/thumbnails/thumbnail.jpg?time=2s`,
    caption_urls: { en: `https://test.supabase.co/storage/v1/object/sign/captions/${id}/en.vtt?token=abc` },
    expires_at: new Date(NOW + SIX_HOURS).toISOString(),
    ...fields,
  };
}

/** `playback` answers every id it is asked for with `build(id)`. */
function answerWith(build: (id: string) => unknown) {
  mockInvoke.mockImplementation(async (_name: string, { body }: InvokeOptions) => ({
    data: { episodes: body.episode_ids.map(build) },
    error: null,
  }));
}

/** Like `answerWith`, but each call waits until `release()`. */
function answerLater(build: (id: string) => unknown) {
  const waiting: (() => void)[] = [];
  mockInvoke.mockImplementation(
    (_name: string, { body }: InvokeOptions) =>
      new Promise((resolve) => {
        waiting.push(() => resolve({ data: { episodes: body.episode_ids.map(build) }, error: null }));
      }),
  );
  return { release: () => waiting.splice(0).forEach((go) => go()) };
}

const asked = (call: number) => (mockInvoke.mock.calls[call][1] as InvokeOptions).body.episode_ids;

let clock: jest.SpyInstance<number, []>;
let logs: jest.SpyInstance;

beforeEach(() => {
  mockInvoke.mockReset();
  clearPlaybackCache();
  clock = jest.spyOn(Date, "now").mockReturnValue(NOW);
  logs = jest.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("asking", () => {
  it("asks playback for streams, adds no header, and reads its answer", async () => {
    answerWith((id) => playable(id));
    const [answer] = await getPlayback([episode(1)]);

    expect(mockInvoke).toHaveBeenCalledTimes(1);
    expect(mockInvoke).toHaveBeenCalledWith(
      "playback",
      expect.objectContaining({ body: { episode_ids: [episode(1)], kind: "stream" } }),
    );
    // A guest's call goes with `apikey` alone, a viewer's with their token: supabase-js's.
    expect(mockInvoke.mock.calls[0][1]).not.toHaveProperty("headers");
    expect(answer).toEqual({
      episodeId: episode(1),
      status: "free",
      urls: {
        hlsUrl: hlsUrl(episode(1)),
        thumbnailUrl: expect.stringMatching(/^https:\/\/.*thumbnail\.jpg/),
        captionUrls: { en: expect.stringMatching(/^https:\/\/.*en\.vtt/) },
        expiresAt: NOW + SIX_HOURS,
      },
    });
  });

  it("asks in batches of at most 10, and answers each distinct id once, in the order asked", async () => {
    answerWith((id) => playable(id));
    const ids = Array.from({ length: 23 }, (_, n) => episode(n));
    const answers = await getPlayback([...ids, ids[0], ids[5]]);

    expect(PLAYBACK_BATCH_SIZE).toBe(10);
    expect(mockInvoke).toHaveBeenCalledTimes(3);
    expect([asked(0).length, asked(1).length, asked(2).length]).toEqual([10, 10, 3]);
    expect(answers.map((answer) => answer.episodeId)).toEqual(ids);
  });

  it("shares a call in flight with a caller asking for the same episode", async () => {
    const later = answerLater((id) => playable(id));
    const first = getPlayback([episode(1), episode(2)]);
    const second = getPlayback([episode(2), episode(3)]);

    expect(mockInvoke).toHaveBeenCalledTimes(2);
    expect(asked(1)).toEqual([episode(3)]);
    later.release();
    const [one, two] = await Promise.all([first, second]);
    expect(two[0]).toBe(one[1]);
  });

  it("asks nothing for nothing", async () => {
    await expect(getPlayback([])).resolves.toEqual([]);
    expect(mockInvoke).not.toHaveBeenCalled();
  });
});

describe("the memory cache", () => {
  it("keeps a playable answer until 10 minutes before its expiry", async () => {
    answerWith((id) => playable(id));
    await getPlayback([episode(1)]);

    clock.mockReturnValue(NOW + SIX_HOURS - TEN_MINUTES - 1);
    await getPlayback([episode(1)]);
    expect(mockInvoke).toHaveBeenCalledTimes(1);

    clock.mockReturnValue(NOW + SIX_HOURS - TEN_MINUTES);
    await getPlayback([episode(1)]);
    expect(mockInvoke).toHaveBeenCalledTimes(2);
  });

  it("never keeps a locked or unavailable answer, so an unlock shows at the next ask", async () => {
    answerWith((id) => ({ episode_id: id, status: id === episode(1) ? "locked" : "unavailable" }));
    await expect(getPlayback([episode(1), episode(2)])).resolves.toEqual([
      { episodeId: episode(1), status: "locked", urls: null },
      { episodeId: episode(2), status: "unavailable", urls: null },
    ]);

    answerWith((id) => playable(id, { status: "unlocked" }));
    const [unlocked] = await getPlayback([episode(1)]);
    expect(mockInvoke).toHaveBeenCalledTimes(2);
    expect(unlocked).toMatchObject({ status: "unlocked", urls: { hlsUrl: hlsUrl(episode(1)) } });
  });

  it("hands out but never keeps an answer that is already too close to its expiry", async () => {
    answerWith((id) => playable(id, { expires_at: new Date(NOW + TEN_MINUTES).toISOString() }));
    const [answer] = await getPlayback([episode(1)]);
    expect(answer.urls).not.toBeNull();
    await getPlayback([episode(1)]);
    expect(mockInvoke).toHaveBeenCalledTimes(2);
  });

  it("asks once more, past the cache, for a refresh, and keeps the fresh answer", async () => {
    answerWith((id) => playable(id));
    await getPlayback([episode(1)]);
    const fresh = await refreshPlayback(episode(1));

    expect(mockInvoke).toHaveBeenCalledTimes(2);
    expect(fresh.urls?.hlsUrl).toBe(hlsUrl(episode(1)));
    await getPlayback([episode(1)]);
    expect(mockInvoke).toHaveBeenCalledTimes(2);
  });

  it("forgets every URL when cleared, and never keeps an answer to a call made before", async () => {
    answerWith((id) => playable(id));
    await getPlayback([episode(1)]);
    clearPlaybackCache();
    await getPlayback([episode(1)]);
    expect(mockInvoke).toHaveBeenCalledTimes(2);

    const later = answerLater((id) => playable(id));
    const before = getPlayback([episode(2)]);
    clearPlaybackCache();
    later.release();
    // Its own caller still gets it.
    await expect(before).resolves.toHaveLength(1);
    answerWith((id) => playable(id));
    await getPlayback([episode(2)]);
    expect(mockInvoke).toHaveBeenCalledTimes(4);
  });

  it("clears for a new viewer only: a guest's answers never serve an account", async () => {
    answerWith((id) => playable(id));
    setPlaybackViewer(null);
    await getPlayback([episode(1)]);
    setPlaybackViewer(null);
    await getPlayback([episode(1)]);
    expect(mockInvoke).toHaveBeenCalledTimes(1);

    setPlaybackViewer("user_viewer");
    await getPlayback([episode(1)]);
    expect(mockInvoke).toHaveBeenCalledTimes(2);
    setPlaybackViewer(null);
    await getPlayback([episode(1)]);
    expect(mockInvoke).toHaveBeenCalledTimes(3);
  });
});

describe("failures", () => {
  it("treats a 401 as an error and never asks again as a guest", async () => {
    mockInvoke.mockResolvedValue({ data: null, error: new FunctionsHttpError({ status: 401 } as unknown as Response) });
    const failure = getPlayback([episode(1)]);
    await expect(failure).rejects.toBeInstanceOf(PlaybackError);
    await expect(failure).rejects.toMatchObject({ failure: "unauthorized", status: 401 });
    expect(mockInvoke).toHaveBeenCalledTimes(1);
  });

  it("names the server's errors and a lost connection, and asks again at the next call", async () => {
    mockInvoke.mockResolvedValueOnce({ data: null, error: new FunctionsHttpError({ status: 500 } as unknown as Response) });
    await expect(getPlayback([episode(1)])).rejects.toMatchObject({ failure: "server", status: 500 });

    mockInvoke.mockResolvedValueOnce({ data: null, error: new FunctionsFetchError(new TypeError("Network request failed")) });
    await expect(getPlayback([episode(1)])).rejects.toMatchObject({ failure: "network" });

    mockInvoke.mockRejectedValueOnce(new TypeError("Network request failed"));
    await expect(getPlayback([episode(1)])).rejects.toMatchObject({ failure: "network" });

    answerWith((id) => playable(id));
    await expect(getPlayback([episode(1)])).resolves.toHaveLength(1);
    expect(mockInvoke).toHaveBeenCalledTimes(4);
  });

  it("rejects an answer that isn't `{ episodes: [...] }`", async () => {
    for (const data of [null, "<html>", [], { episodes: "none" }, { items: [] }]) {
      mockInvoke.mockResolvedValueOnce({ data, error: null });
      await expect(getPlayback([episode(1)])).rejects.toMatchObject({ failure: "malformed" });
    }
  });

  it("swallows a prefetch's failure", async () => {
    mockInvoke.mockRejectedValue(new TypeError("Network request failed"));
    expect(() => prefetchPlayback([episode(1)])).not.toThrow();
    await new Promise((resolve) => setImmediate(resolve));
    expect(mockInvoke).toHaveBeenCalledTimes(1);
  });
});

describe("the answer, read as untrusted data", () => {
  it("plays only what it can trust, and never a URL for a locked episode", async () => {
    const ids = Array.from({ length: 10 }, (_, n) => episode(n));
    mockInvoke.mockResolvedValue({
      data: {
        episodes: [
          // A locked episode never carries a URL, whatever came with it.
          playable(ids[0], { status: "locked" }),
          playable(ids[1], { hls_url: "http://customer-test.cloudflarestream.com/x/manifest/video.m3u8" }),
          playable(ids[2], { hls_url: "javascript:alert(1)" }),
          playable(ids[3], { expires_at: "soon" }),
          playable(ids[4], { status: "vip" }),
          playable(ids[5], {
            thumbnail_url: 42,
            caption_urls: { en: "http://insecure/en.vtt", fr: 7, "../etc": "https://x/y.vtt", pt: "https://x/pt.vtt" },
          }),
          playable(ids[6], { caption_urls: undefined }),
          // Repeated: the first is kept.
          playable(ids[7]),
          playable(ids[7], { status: "member" }),
          // Not asked for, and not an episode at all.
          playable(episode(99)),
          "episode",
          { status: "free" },
          // ids[8] missing; ids[9] answered.
          playable(ids[9], { status: "member" }),
        ],
      },
      error: null,
    });

    const answers = await getPlayback(ids);
    const byId = new Map(answers.map((answer) => [answer.episodeId, answer]));
    expect(answers.map((answer) => answer.episodeId)).toEqual(ids);
    expect(byId.get(ids[0])).toEqual({ episodeId: ids[0], status: "locked", urls: null });
    expect(byId.get(ids[1])).toEqual({ episodeId: ids[1], status: "free", urls: null });
    expect(byId.get(ids[2])).toEqual({ episodeId: ids[2], status: "free", urls: null });
    expect(byId.get(ids[3])).toEqual({ episodeId: ids[3], status: "free", urls: null });
    expect(byId.get(ids[4])).toEqual({ episodeId: ids[4], status: "unavailable", urls: null });
    expect(byId.get(ids[5])?.urls).toMatchObject({ thumbnailUrl: null, captionUrls: { pt: "https://x/pt.vtt" } });
    expect(byId.get(ids[6])?.urls?.captionUrls).toEqual({});
    expect(byId.get(ids[7])?.status).toBe("free");
    expect(byId.get(ids[8])).toEqual({ episodeId: ids[8], status: "unavailable", urls: null });
    expect(byId.get(ids[9])?.status).toBe("member");

    // Only the playable ones with URLs were kept.
    mockInvoke.mockReset();
    answerWith((id) => ({ episode_id: id, status: "unavailable" }));
    await getPlayback(ids);
    expect(asked(0)).toEqual([ids[0], ids[1], ids[2], ids[3], ids[4], ids[8]]);
  });
});

describe("rule 7: never on disk, never in a log", () => {
  it("writes nothing to AsyncStorage", async () => {
    answerWith((id) => playable(id));
    await getPlayback([episode(1), episode(2)]);
    await refreshPlayback(episode(1));
    expect(AsyncStorage.setItem).not.toHaveBeenCalled();
    expect(AsyncStorage.multiSet).not.toHaveBeenCalled();
    expect(AsyncStorage.mergeItem).not.toHaveBeenCalled();
  });

  it("imports no storage, and no query cache", () => {
    const source = fs.readFileSync(path.join(__dirname, "..", "tokens.ts"), "utf8");
    expect(source).not.toMatch(/async-storage|expo-file-system|expo-secure-store|@tanstack|zustand/);
  });

  it("logs counts and codes, never a URL or a token", async () => {
    mockInvoke.mockResolvedValueOnce({ data: null, error: new FunctionsHttpError({ status: 403 } as unknown as Response) });
    await expect(getPlayback([episode(1)])).rejects.toBeInstanceOf(PlaybackError);
    mockInvoke.mockResolvedValueOnce({ data: { episodes: [playable(episode(2), { expires_at: "never" })] }, error: null });
    await getPlayback([episode(2)]);
    mockInvoke.mockResolvedValueOnce({ data: { nope: hlsUrl(episode(3)) }, error: null });
    await expect(getPlayback([episode(3)])).rejects.toBeInstanceOf(PlaybackError);

    expect(logs).toHaveBeenCalled();
    const printed = JSON.stringify(logs.mock.calls);
    expect(printed).not.toMatch(/https?:|eyJ|token-|cloudflarestream|supabase/);
  });
});
