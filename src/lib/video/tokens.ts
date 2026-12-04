// Playback URLs from the `playback` Edge Function (architecture § 6.6,
// § 10.1; D18), asked for ahead of time and kept in memory only. No React, no
// hooks, no JSX (AGENTS.md § lib/).
//
// A signed URL is a bearer credential (rule 7). It lives in this module's
// memory, keyed by episode, until 10 minutes before it expires, and never in
// AsyncStorage, a file, TanStack Query or a log: logs hold counts and codes.
// Only playable answers are kept, so an unlock or a plan shows at the next
// ask. The answer is read as untrusted data.
//
// The call adds no header: supabase-js sends a guest's call with the
// publishable key as `apikey` only, which `playback` answers as a guest (free
// episodes only), and a signed-in viewer's with their Clerk token
// (`lib/supabase.ts`). A token that doesn't verify answers 401: an error
// here, never asked again as a guest.
import { FunctionsHttpError, FunctionsRelayError } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";
import { needsFreshUrl } from "@/lib/video/rules";

/** `playback` signs at most this many episodes per call (§ 6.6, rule 3). */
export const PLAYBACK_BATCH_SIZE = 10;

/** A call that hangs would hold every caller sharing it (*proposed*). */
const REQUEST_TIMEOUT_MS = 15_000;

const PLAYABLE_STATUSES = ["free", "unlocked", "member"] as const;
const CLOSED_STATUSES = ["locked", "unavailable"] as const;

type PlayableStatus = (typeof PLAYABLE_STATUSES)[number];

/** What `can_watch_episode()` says about one episode for this viewer. */
export type PlaybackStatus = PlayableStatus | (typeof CLOSED_STATUSES)[number];

/** A playable episode's signed URLs: bearer credentials, in memory only. */
export type PlaybackUrls = {
  hlsUrl: string;
  /** The placeholder before the first frame; null when the answer carried none. */
  thumbnailUrl: string | null;
  /** One signed WebVTT URL per language, for D29's caption layer. */
  captionUrls: Readonly<Record<string, string>>;
  /** When the token stops working, epoch ms. */
  expiresAt: number;
};

/** One episode as `playback` answered it. */
export type Playback =
  | { episodeId: string; status: PlayableStatus; urls: PlaybackUrls }
  /** Nothing to play: locked, unavailable, or a playable answer whose URLs didn't read. */
  | { episodeId: string; status: PlaybackStatus; urls: null };

/** Why a call gave no answer: a 401, no connection, the server, or an answer that isn't one. */
export type PlaybackFailure = "unauthorized" | "network" | "server" | "malformed";

export class PlaybackError extends Error {
  constructor(
    readonly failure: PlaybackFailure,
    readonly status: number | null = null,
  ) {
    super(status === null ? `playback ${failure}` : `playback ${failure} ${status}`);
    this.name = "PlaybackError";
  }
}

type Playable = Extract<Playback, { urls: PlaybackUrls }>;

const cache = new Map<string, Playable>();
const inFlight = new Map<string, Promise<Playback>>();
/** Bumped by every clear: an answer to a call made before it is never kept. */
let generation = 0;
/** Whose URLs these are: a Clerk user id, null for a guest, undefined before the first. */
let viewer: string | null | undefined;

function log(...args: unknown[]) {
  if (__DEV__) console.log("[playback]", ...args);
}

/**
 * The episodes' playback, one per distinct id in the order first asked: from
 * memory when it is fresh, from a call already under way, or from one new
 * call for every 10 others. Rejects with a `PlaybackError` when a call fails.
 */
export function getPlayback(episodeIds: readonly string[]): Promise<Playback[]> {
  const ids = [...new Set(episodeIds)];
  const now = Date.now();
  const missing = ids.filter((id) => fromMemory(id, now) === null && !inFlight.has(id));
  for (let start = 0; start < missing.length; start += PLAYBACK_BATCH_SIZE) {
    ask(missing.slice(start, start + PLAYBACK_BATCH_SIZE));
  }
  return Promise.all(
    ids.map((id) => fromMemory(id, now) ?? inFlight.get(id) ?? Promise.resolve(closed(id, "unavailable"))),
  );
}

/** `getPlayback()` without waiting, for the next feed items and episodes (D19, D20). */
export function prefetchPlayback(episodeIds: readonly string[]): void {
  getPlayback(episodeIds).catch(() => undefined);
}

/**
 * One episode asked for again, past the cache: after a player error, a
 * refused segment being the likely cause (§ 6.6, item 5). A call already
 * under way is just as fresh, and is shared.
 */
export async function refreshPlayback(episodeId: string): Promise<Playback> {
  cache.delete(episodeId);
  const [answer] = await getPlayback([episodeId]);
  return answer ?? closed(episodeId, "unavailable");
}

/**
 * An episode's playback from memory alone, with no call: its playable answer
 * while that is still fresh, else null. The feed reads it as it renders
 * (D19), so a card the head start has already loaded into the pool
 * (`lib/feed/head-start.ts`) is known at once, rather than unloaded while
 * `getPlayback()` resolves.
 */
export function peekPlayback(episodeId: string): Playback | null {
  const kept = cache.get(episodeId);
  if (kept === undefined || needsFreshUrl(kept.urls.expiresAt, Date.now())) return null;
  return kept;
}

/** Forgets every URL, and every answer still on its way. */
export function clearPlaybackCache(): void {
  generation += 1;
  cache.clear();
  inFlight.clear();
}

/**
 * The account the URLs are for: a Clerk user id, or null for a guest. Any
 * change clears them, so a guest's answers never serve an account, nor one
 * account's another (`components/providers.tsx` calls it as it renders).
 */
export function setPlaybackViewer(next: string | null): void {
  if (next === viewer) return;
  viewer = next;
  clearPlaybackCache();
}

function fromMemory(id: string, now: number): Promise<Playback> | null {
  const kept = cache.get(id);
  if (kept === undefined) return null;
  if (!needsFreshUrl(kept.urls.expiresAt, now)) return Promise.resolve(kept);
  cache.delete(id);
  return null;
}

function closed(episodeId: string, status: PlaybackStatus): Playback {
  return { episodeId, status, urls: null };
}

/** One call for up to 10 episodes, shared by every caller until it answers. */
function ask(ids: string[]): void {
  const asked = generation;
  const answers = request(ids).then((episodes) => {
    if (asked === generation) {
      const now = Date.now();
      for (const episode of episodes.values()) {
        if (episode.urls !== null && !needsFreshUrl(episode.urls.expiresAt, now)) cache.set(episode.episodeId, episode);
      }
    }
    return episodes;
  });
  for (const id of ids) {
    const answer = answers.then((episodes) => episodes.get(id) ?? closed(id, "unavailable"));
    inFlight.set(id, answer);
    const settle = () => {
      if (inFlight.get(id) === answer) inFlight.delete(id);
    };
    answer.then(settle, settle);
  }
}

async function request(ids: string[]): Promise<Map<string, Playback>> {
  let data: unknown;
  try {
    const response = await supabase.functions.invoke<unknown>("playback", {
      body: { episode_ids: ids, kind: "stream" },
      timeout: REQUEST_TIMEOUT_MS,
    });
    if (response.error) throw response.error;
    data = response.data;
  } catch (error) {
    const failure = failureOf(error);
    log("failed", failure.failure, failure.status ?? "", `${ids.length} asked`);
    throw failure;
  }
  const episodes = readAnswer(data, ids);
  if (episodes === null) {
    log("failed", "malformed", `${ids.length} asked`);
    throw new PlaybackError("malformed");
  }
  return episodes;
}

function failureOf(error: unknown): PlaybackError {
  if (error instanceof FunctionsHttpError) {
    const status = (error.context as Response | undefined)?.status ?? null;
    return new PlaybackError(status === 401 ? "unauthorized" : "server", status);
  }
  if (error instanceof FunctionsRelayError) return new PlaybackError("server");
  // `FunctionsFetchError`: no connection, or the timeout.
  return new PlaybackError("network");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStatus(value: unknown): value is PlaybackStatus {
  return (
    (PLAYABLE_STATUSES as readonly unknown[]).includes(value) || (CLOSED_STATUSES as readonly unknown[]).includes(value)
  );
}

function isPlayable(status: PlaybackStatus): status is PlayableStatus {
  return (PLAYABLE_STATUSES as readonly string[]).includes(status);
}

/** Only an https address with no space in it: anything else isn't a URL to hand a player. */
function httpsUrl(value: unknown): string | null {
  return typeof value === "string" && /^https:\/\/[^\s/?#]+[^\s]*$/i.test(value) ? value : null;
}

/** `{ episodes: [...] }`, kept for the ids asked; null when the answer isn't that shape. */
function readAnswer(data: unknown, asked: readonly string[]): Map<string, Playback> | null {
  if (!isRecord(data) || !Array.isArray(data.episodes)) return null;
  const wanted = new Set(asked);
  const episodes = new Map<string, Playback>();
  let unread = 0;
  for (const raw of data.episodes) {
    const episode = readEpisode(raw);
    if (episode === null || !wanted.has(episode.episodeId) || episodes.has(episode.episodeId)) {
      unread += 1;
      continue;
    }
    if (isPlayable(episode.status) && episode.urls === null) unread += 1;
    episodes.set(episode.episodeId, episode);
  }
  if (unread > 0) log("unread", unread, `of ${data.episodes.length}`);
  return episodes;
}

/**
 * One episode. An unknown status is unavailable. A locked or unavailable one
 * never carries a URL, whatever came with it. A playable one needs its
 * `hls_url` and `expires_at`, or it plays nothing; a bad thumbnail or caption
 * entry drops only itself, since captions never fail a playback (D09).
 */
function readEpisode(raw: unknown): Playback | null {
  if (!isRecord(raw) || typeof raw.episode_id !== "string" || raw.episode_id.length === 0) return null;
  const episodeId = raw.episode_id;
  const status = isStatus(raw.status) ? raw.status : "unavailable";
  if (!isPlayable(status)) return closed(episodeId, status);

  const hlsUrl = httpsUrl(raw.hls_url);
  const expiresAt = typeof raw.expires_at === "string" ? Date.parse(raw.expires_at) : Number.NaN;
  if (hlsUrl === null || !Number.isFinite(expiresAt)) return closed(episodeId, status);
  return {
    episodeId,
    status,
    urls: { hlsUrl, thumbnailUrl: httpsUrl(raw.thumbnail_url), captionUrls: readCaptions(raw.caption_urls), expiresAt },
  };
}

function readCaptions(value: unknown): Record<string, string> {
  const captions: Record<string, string> = {};
  if (!isRecord(value)) return captions;
  for (const [language, raw] of Object.entries(value)) {
    const url = httpsUrl(raw);
    if (url !== null && /^[a-z]{2,3}(-[A-Za-z0-9]{1,8})*$/.test(language)) captions[language] = url;
  }
  return captions;
}
