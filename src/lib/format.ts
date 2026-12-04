// Pure formatting helpers. No React, no hooks, no JSX — AGENTS.md § lib/.

const DURATION_UNKNOWN = "Duration unknown";

/**
 * A calendar date in the reader's locale, day, short month and year ("21 Sept
 * 2026", "Sep 21, 2026"). Null for a string that isn't a date.
 */
export function formatDate(iso: string): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Formats a duration in seconds as `h:mm:ss` / `m:ss`.
 *
 * `null` means UNKNOWN, not zero — a chapter can have audio in storage with
 * no duration ever measured (AGENTS.md Data Contract). This is the ONLY
 * place duration is formatted; never print "00:00" for a null value.
 */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return DURATION_UNKNOWN;
  }

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

function unit(count: number, name: string): string {
  return `${count} ${name}${count === 1 ? "" : "s"}`;
}

/**
 * Formats a duration in seconds for a screen reader — "4 minutes 15 seconds",
 * "1 hour 2 minutes" — where `formatDuration()`'s "4:15" would be read out
 * as a time of day. Same null contract: `null` is UNKNOWN, never zero.
 */
export function formatDurationSpoken(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return DURATION_UNKNOWN;
  }

  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const parts = [
    hours > 0 ? unit(hours, "hour") : null,
    minutes > 0 ? unit(minutes, "minute") : null,
    secs > 0 || totalSeconds === 0 ? unit(secs, "second") : null,
  ].filter((part) => part !== null);
  return parts.join(" ");
}

/**
 * Formats a duration in seconds as a compact rounded summary — `18h`, `45m`
 * — for totals like M3's hero card ("Audio Parity"), never for a scrub bar
 * or a chapter row (those use `formatDuration()`'s `h:mm:ss` instead).
 *
 * Same null contract as `formatDuration()`: `null` is UNKNOWN, never `0h`.
 */
export function formatDurationCompact(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) {
    return DURATION_UNKNOWN;
  }

  const hours = Math.round(seconds / 3600);
  if (hours >= 1) {
    return `${hours}h`;
  }
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes}m`;
}

/**
 * A playback rate as M6 prints it: "1.0", "1.25", "2.0" — always at least one
 * decimal, as the frame shows "1.0x". The caller adds the "x" or "times". A
 * rate that isn't a number reads as the normal one, never "NaN".
 */
export function formatSpeed(speed: number): string {
  if (!Number.isFinite(speed)) return "1.0";
  return Number.isInteger(speed) ? speed.toFixed(1) : String(speed);
}

const KB = 1000;
const MB = 1000 * 1000;
const GB = 1000 * 1000 * 1000;

/**
 * A size on disk, in the decimal units Android's own storage screens use:
 * "350 KB", "4.8 MB", "48 MB", "1.2 GB".
 */
export function formatBytes(bytes: number): string {
  const value = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  if (value >= GB) return `${(value / GB).toFixed(1)} GB`;
  if (value >= MB) {
    const megabytes = value / MB;
    return megabytes < 9.95 ? `${megabytes.toFixed(1)} MB` : `${Math.round(megabytes)} MB`;
  }
  return `${Math.max(value > 0 ? 1 : 0, Math.round(value / KB))} KB`;
}

/** `formatBytes()` for a screen reader: "48 megabytes", where "MB" reads badly aloud. */
export function formatBytesSpoken(bytes: number): string {
  return formatBytes(bytes).replace(/ KB$/, " kilobytes").replace(/ MB$/, " megabytes").replace(/ GB$/, " gigabytes");
}

/** `formatCount()`'s units, each with its letter. */
const COUNT_UNITS = [
  { from: 1_000_000_000, letter: "B" },
  { from: 1_000_000, letter: "M" },
  { from: 1_000, letter: "K" },
] as const;

/**
 * A like or comment count as the rail's tag shows it (D19; design § 11.3,
 * "real numbers only"): "86" and "999" as they are, then shortened from a
 * thousand, rounding DOWN so no count reads higher than it is: "1.7K" for
 * 1,799, "12K" for 12,431, "1.2M". One decimal below ten of a unit, none from
 * ten ("1K", never "1.0K"). "0" for nothing, and for a count that isn't a
 * number: the caller shows its word in place of a "0" ("Comments").
 */
export function formatCount(count: number): string {
  if (!Number.isFinite(count) || count < 1) return "0";
  const whole = Math.floor(count);
  for (const { from, letter } of COUNT_UNITS) {
    if (whole < from) continue;
    // Whole tenths of the unit, by integer division, so 1,700 is 17 tenths
    // and never 16.999… of them.
    const tenths = Math.floor(whole / (from / 10));
    return `${tenths < 100 ? tenths / 10 : Math.floor(tenths / 10)}${letter}`;
  }
  return String(whole);
}

/**
 * `formatCount()` for a screen reader: the exact count, grouped in the
 * viewer's locale ("2,431"), where "2.4K" would be read as a decimal. "0" for
 * nothing and for a count that isn't a number.
 */
export function formatCountSpoken(count: number): string {
  if (!Number.isFinite(count) || count < 1) return "0";
  return Math.floor(count).toLocaleString();
}

/**
 * Words a title keeps in lowercase: articles, the short conjunctions and the
 * short prepositions. Not when they open or close the title, or a subtitle.
 * To capitalise every word instead ("Proper Case"), empty this set.
 */
const SMALL_WORDS = new Set([
  "a", "an", "and", "as", "at", "but", "by", "for", "in", "nor", "of", "on", "or", "the", "to",
]);

/**
 * Words a title keeps in capitals, which lowercasing would wreck ("Ceo", "Ii"):
 * acronyms and the Roman numerals a sequel carries. Not VI or XI, which are
 * names as well. Add an acronym here when a title carries one.
 */
const CAPITAL_WORDS = new Set([
  "ai", "ceo", "cia", "dj", "dna", "fbi", "hfy", "ii", "iii", "iv", "ix", "nyc", "tv", "ufo", "uk", "usa", "vii", "viii", "vip",
]);

/** A word: letters and digits, with the apostrophes inside it ("don't", "Alpha’s"). */
const TITLE_WORD = /[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;

/** The text before a word ends where a sentence, a subtitle or a bracket opens. */
const BEFORE_OPENING = /(?:[:.!?…()[\]—–]|\s-)\s*$/;

/**
 * A story's title as the app prints it: Title Case, whatever case the admin
 * typed it in ("THEY INVADED THE WRONG PLANET" and "they invaded the wrong
 * planet" both read "They Invaded the Wrong Planet").
 *
 * Every word is lowercased, then its first letter capitalised, except the
 * `SMALL_WORDS` in the middle of a title. The first and last words, and the
 * first word after a colon, a full stop, a dash or a bracket, are always
 * capitalised. `CAPITAL_WORDS` stay in capitals. Spacing and punctuation are
 * never touched. Names with capitals inside them ("McKenzie") and acronyms
 * outside `CAPITAL_WORDS` are re-cased like any other word.
 */
export function titleCase(text: string): string {
  const lower = text.toLowerCase();
  const count = (lower.match(TITLE_WORD) ?? []).length;
  let position = -1;

  return lower.replace(TITLE_WORD, (word: string, offset: number) => {
    position += 1;

    // "CEO's" is the word "ceo" and its possessive.
    const stem = word.replace(/['’].*$/, "");
    if (CAPITAL_WORDS.has(stem)) return stem.toUpperCase() + word.slice(stem.length);

    const opensTitle = position === 0 || position === count - 1 || BEFORE_OPENING.test(lower.slice(0, offset));
    if (SMALL_WORDS.has(word) && !opensTitle) return word;
    return word.charAt(0).toUpperCase() + word.slice(1);
  });
}
