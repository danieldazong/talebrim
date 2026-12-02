// New-chapter alerts' pure rules — prompt 23a. No React, no hooks, no JSX
// (AGENTS.md § lib/), and no SDK: `lib/push.ts` talks to the phone, this
// decides. Tested in `lib/__tests__/alerts.test.ts`.
import { isUuid } from "@/lib/ids";

/** Where the alerts sheet was opened from: analytics' `from`. */
export const ALERTS_FROM = ["my_list", "bell", "updates", "profile"] as const;
export type AlertsFrom = (typeof ALERTS_FROM)[number];

export function isAlertsFrom(value: unknown): value is AlertsFrom {
  return ALERTS_FROM.some((from) => from === value);
}

/**
 * The system's notification permission, as the sheet needs it: granted, can
 * still be asked, or blocked (denied, and the system won't show its prompt
 * again: only the phone's settings can turn it back on. iOS shows its prompt
 * once, so every refusal there lands here).
 */
export type AlertsPermission = "granted" | "can_ask" | "blocked";

/** The phone's system, which words where a reader turns alerts back on. */
export type AlertsSystem = "android" | "ios";

export function permissionFrom(status: { granted: boolean; canAskAgain: boolean }): AlertsPermission {
  if (status.granted) return "granted";
  return status.canAskAgain ? "can_ask" : "blocked";
}

/** Alerts on this phone for this account, as `useAlertsStatus()` reads them. */
export type AlertsStatus = "unavailable" | "loading" | "off" | "on" | "blocked";

/**
 * The alerts rows' words, on Updates and M11 (2026-10-01). Nothing while
 * the system's permission is still being read. Blocked names the phone's own
 * settings, in its own words (Decisions — 2026-10-06, "iOS alerts as built").
 */
export function alertsStatusWords(status: AlertsStatus, system: AlertsSystem): string {
  switch (status) {
    case "on":
      return "On";
    case "off":
      return "Off";
    case "blocked":
      return system === "ios" ? "Off in Settings" : "Off in Android settings";
    case "unavailable":
      return "In the Talebrim mobile app";
    case "loading":
      return "";
  }
}

/** The alerts sheet's line when the system has blocked alerts: where to turn them back on. */
export function alertsBlockedLine(system: AlertsSystem): string {
  return system === "ios"
    ? "Notifications for Talebrim are turned off in Settings."
    : "Notifications for Talebrim are turned off in Android's settings.";
}

/** The alerts sheet's line where push can't run: the web preview and Expo Go. */
export const ALERTS_UNAVAILABLE_LINE = "New chapter alerts work in the Talebrim mobile app.";

/**
 * Whether the first My List add opens the sheet by itself: only where push
 * runs, only while alerts are off, never when the system has blocked them
 * (the sheet could only point to settings, unasked), and only once per
 * account. After "Not now", "Notify me" or closing the sheet, the app never
 * opens it on its own again. The bell always opens it: the reader asked.
 */
export function shouldAskForAlerts(state: {
  available: boolean;
  enabled: boolean;
  answered: boolean;
  permission: AlertsPermission;
}): boolean {
  return state.available && !state.enabled && !state.answered && state.permission !== "blocked";
}

/**
 * The book an alert names. The server sends `book_id` as its only data; a
 * malformed or missing one opens nothing.
 */
export function alertBookId(data: unknown): string | null {
  if (typeof data !== "object" || data === null) return null;
  const bookId = (data as { book_id?: unknown }).book_id;
  return isUuid(bookId) ? bookId : null;
}
