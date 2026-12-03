// ⚠️ MIRROR — NOT THE SOURCE OF TRUTH.
//
// The source of truth is the @theme block in src/global.css (AGENTS.md
// § Styling Rules: "Raw hex appears in exactly one place"). This file exists
// ONLY for AGENTS.md § Style Exception Rules — props that accept no
// className: StatusBar, Stack contentStyle, Modal, TextInput
// placeholderTextColor, expo-linear-gradient colors, react-native-svg props.
//
// If you change a value here, change it in global.css too.
// Never import this to do something a className could do.

export const colors = {
  bg: "#150E1F",
  surface: "#1F1530",
  raised: "#2C1E42",
  ember: "#E8663F",
  emberPressed: "#FF8A5C",
  teal: "#9FD8D0",
  blush: "#E9A8C0",
  champagne: "#F4E3CE",
  body: "#F7F4F0",
  muted: "#A79BB5",
  ink: "#1A1420",
  destructive: "#C9705F",
} as const;

export type ColorName = keyof typeof colors;

/**
 * The first-launch collage fade, one of design § 5.3's few gradients (the
 * owner approved it on 2026-09-23: a stacked-opacity-band approximation
 * banded visibly over photographic cover art; a real gradient does not).
 */
export const collageFadeGradient = [
  "transparent",
  `${colors.bg}CC`,
  colors.bg,
] as const;

/**
 * The tab bar's glass, asked for by the owner on 2026-10-07 (AGENTS.md,
 * Decisions — 2026-10-07, "Liquid Glass tab bar"). `tint` colours iOS 26's
 * Liquid Glass. Before iOS 26, iOS blurs what scrolls beneath and lays `frost`
 * over the blur; Android and the web, with no blur, lay `fill`. Both add a
 * light `rim` and a `sheen` that catches the top edge and, faintly, the bottom.
 */
export const tabGlass = {
  bar: {
    tint: `${colors.raised}80`,
    frost: `${colors.raised}66`,
    fill: `${colors.raised}E6`,
    rim: `${colors.body}2E`,
    sheen: [`${colors.body}24`, `${colors.body}00`, `${colors.body}0F`],
  },
  circle: {
    tint: colors.ember,
    frost: `${colors.ember}D9`,
    fill: colors.ember,
    rim: `${colors.body}66`,
    sheen: [`${colors.body}66`, `${colors.body}00`, `${colors.body}24`],
  },
} as const;
