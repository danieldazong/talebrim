// Words that three or more screens say, written once (prompt 26 step 9). A
// screen's own message keeps its own words and stays where it lives; the pure
// `lib/` modules (billing, alerts, paywall, profile, support, updates) keep
// theirs, which their tests pin.

/** The title of every offline state: the phone has no connection, and nothing is wrong. */
export const OFFLINE_TITLE = "You're offline.";

/** The caption under a "We couldn't load …" line. */
export const CHECK_CONNECTION_LINE = "Check your connection and try again.";

/** The one button that asks for a failed load again. */
export const TRY_AGAIN_LABEL = "Try again";
