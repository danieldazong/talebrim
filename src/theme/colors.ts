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
 * Glass controls over video (design § 3.2, § 9; D19): `raised` at 70%, the
 * least that keeps `body` text and icons at AA over a white frame
 * (`contrast.test.ts`), the same whether iOS 26 tints its Liquid Glass with
 * it, an older iOS frosts a blur with it, or Android fills with it. A light
 * `rim` and no sheen: a control is flat (design § 5.4).
 */
export const controlGlass = {
  tint: `${colors.raised}B3`,
  frost: `${colors.raised}B3`,
  fill: `${colors.raised}B3`,
  rim: `${colors.body}2E`,
} as const;

/**
 * The two scrims over video, design § 5.3's approved gradients (D19), each
 * `bg` at changing opacity, so the words over the picture sit on a backing of
 * 70% or more (design § 3.2). The top one: 65% under the status area, gone
 * 130pt down. The bottom one, 440pt tall and anchored to the foot: nothing at
 * its top, 70% where the story block's title starts (40% of the way down) and
 * 88% at the foot; with Increase Contrast, 92% (design § 3.3). The series
 * player's is 360 tall (`playerHeight`; design § 5.3, D20) with the same stops.
 */
export const videoScrimTop = {
  colors: [`${colors.bg}A6`, `${colors.bg}00`],
  locations: [0, 1],
  height: 130,
} as const;

export const videoScrimBottom = {
  colors: [`${colors.bg}00`, `${colors.bg}B3`, `${colors.bg}E0`],
  contrastColors: [`${colors.bg}00`, `${colors.bg}B3`, `${colors.bg}EB`],
  locations: [0, 0.4, 1],
  height: 440,
  playerHeight: 360,
} as const;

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
