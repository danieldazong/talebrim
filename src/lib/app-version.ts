// Pure. No React, no hooks, no JSX (AGENTS.md § Where code goes).

/** Dotted whole numbers: "1", "1.2", "1.2.10". */
const VERSION = /^\d+(\.\d+)*$/;

function parts(version: string): number[] | null {
  const trimmed = version.trim();
  return VERSION.test(trimmed) ? trimmed.split(".").map(Number) : null;
}

/**
 * Whether this build is older than the oldest one Talebrim still supports
 * (`reader_config()`'s `min_supported_app_version`; architecture § 9.2). Part
 * by part, as numbers: 1.2.10 is above 1.2.9, and 1.2 is 1.2.0.
 *
 * Fails open: a missing or malformed value on either side is never below, so
 * no setting, an unreadable one, or a build that reports no version (the web)
 * never blocks the app.
 */
export function isBelowMinimum(current: string | null | undefined, minimum: string | null | undefined): boolean {
  if (!current || !minimum) return false;
  const have = parts(current);
  const need = parts(minimum);
  if (have === null || need === null) return false;
  for (let i = 0; i < Math.max(have.length, need.length); i++) {
    const a = have[i] ?? 0;
    const b = need[i] ?? 0;
    if (a !== b) return a < b;
  }
  return false;
}
