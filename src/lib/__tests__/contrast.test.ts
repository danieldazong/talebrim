/// <reference types="jest" />
/// <reference types="node" />

import * as fs from "fs";
import * as path from "path";

import { colors, type ColorName } from "@/theme";

// WCAG 2.2 AA for what the app draws (prompt 27 step 2): 4.5:1 for text, 3:1
// for the icons, progress and state marks a control is read by. Every pair
// below is a foreground on the background it is really drawn on, tinted fills
// blended over what is beneath them, from the tokens in `src/theme/colors.ts`:
// a token change that breaks AA fails here, instead of showing up on a phone.
//
// Left out on purpose, with why (docs/accessibility.md has the measured numbers):
// - Disabled controls, logos, skeletons and hairlines: exempt or decorative.
// - Card, field and chip BORDERS (`raised` and `muted/40` on `bg`, 1.1 to 2.1:1):
//   the control's own text or icon names it, and its state is a fill. The
//   owner decides whether to raise them (needs M2's and M8's frames to change).
// - `destructive` on `raised` (4.35): it is never drawn there, only on `bg` and
//   `surface`. Keep it off sheets.
// - The switch's off track: reported as a gap.
//
// Over video (design § 3.2) the worst frame is white, so each backing is
// blended over white. The measured gaps there are pinned as failures below,
// so they are never forgotten.

type Rgb = readonly [number, number, number];

const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** `top` at `alpha` over `base`: the colour the eye gets from a tinted fill. */
function over(top: Rgb, alpha: number, base: Rgb): Rgb {
  return [0, 1, 2].map((i) => top[i] * alpha + base[i] * (1 - alpha)) as unknown as Rgb;
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.x relative luminance. */
function luminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG 2.x contrast ratio, 1 to 21, whichever colour is lighter. */
function ratio(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const C = Object.fromEntries(Object.entries(colors).map(([name, hex]) => [name, rgb(hex)])) as Record<ColorName, Rgb>;
const WHITE: Rgb = [255, 255, 255];

// The backings over video, on the brightest frame (design § 3.2, § 5.3).
/** The bottom scrim at 85%. */
const SCRIM_85 = over(C.bg, 0.85, WHITE);
/** `bg` at 70%: the captions box, the rail's label tags, the scrim's weakest point. */
const BACKING_70 = over(C.bg, 0.7, WHITE);
/** Glass controls over video: `raised` at 70%. */
const GLASS_70 = over(C.raised, 0.7, WHITE);
/** The chapter card's dim and the locked page: `bg` at 72% (D20). */
const DIM_72 = over(C.bg, 0.72, WHITE);
/** The countdown ring's disc: `raised` at 70% over the dim. */
const RING_DISC = over(C.raised, 0.7, DIM_72);

type Pair = { name: string; fg: Rgb; bg: Rgb; min: number };

const TEXT = 4.5;
const NON_TEXT = 3;

const pairs: Pair[] = [];
const text = (name: string, fg: Rgb, bg: Rgb) => pairs.push({ name, fg, bg, min: TEXT });
const mark = (name: string, fg: Rgb, bg: Rgb) => pairs.push({ name, fg, bg, min: NON_TEXT });

// Text on the three dark surfaces.
for (const surface of ["bg", "surface", "raised"] as const) {
  text(`body on ${surface}`, C.body, C[surface]);
  text(`champagne on ${surface}`, C.champagne, C[surface]);
  text(`muted on ${surface}`, C.muted, C[surface]);
  text(`teal on ${surface}`, C.teal, C[surface]);
  text(`ember on ${surface} (the welcome headline)`, C.ember, C[surface]);
}
for (const surface of ["bg", "surface"] as const) {
  text(`destructive on ${surface} (sign out, delete, inline errors)`, C.destructive, C[surface]);
}
// Increase Contrast (design § 3.3): `muted` text becomes `body` at 80%.
text("body/80 on bg (a state screen's line, with Increase Contrast)", over(C.body, 0.8, C.bg), C.bg);
text(
  "body/80 on raised/90 over bg (the tab bar's labels, with Increase Contrast)",
  over(C.body, 0.8, over(C.raised, 0.9, C.bg)),
  over(C.raised, 0.9, C.bg),
);

// Text on tinted fills, over what is beneath them.
text("blush on blush/15 over surface (M10's badges)", C.blush, over(C.blush, 0.15, C.surface));
text("blush on blush/10 over surface (M11's plan pill)", C.blush, over(C.blush, 0.1, C.surface));
text("teal on teal/10 over raised (M10's Active pill)", C.teal, over(C.teal, 0.1, C.raised));
text("teal on teal/15 over bg (Updates' New pill)", C.teal, over(C.teal, 0.15, C.bg));
text("body on muted/25 over bg (a selected segment)", C.body, over(C.muted, 0.25, C.bg));
text("body on muted/25 over surface (a selected segment on a surface track)", C.body, over(C.muted, 0.25, C.surface));

// Labels on filled controls.
text("ink on ember (every ember button)", C.ink, C.ember);
text("ink on ember, pressed", C.ink, C.emberPressed);
text("ink on blush (a selected chip)", C.ink, C.blush);
text("ink on teal (text on a teal fill: the First top-up pill)", C.ink, C.teal);
text("ink on champagne (text on champagne)", C.ink, C.champagne);

// Over video (design § 3.2), on the brightest frame.
text("body on bg/85 over a white frame (the scrim under the story block)", C.body, SCRIM_85);
text("body on bg/70 over a white frame (the captions box, the rail's tags)", C.body, BACKING_70);
text("body on raised/70 over a white frame (text on glass)", C.body, GLASS_70);
// The Watch feed's story block (D19), where the bottom scrim is 70% at the title's start.
text("champagne on bg/70 over a white frame (the series title at the scrim's start)", C.champagne, BACKING_70);
text("body/85 on bg/70 over a white frame (\"Episode 1 of 66\" at the scrim's start)", over(C.body, 0.85, BACKING_70), BACKING_70);
// A state screen over a card's picture sits on `bg` at 92% (D19).
text("body on bg/92 over a white frame (a state screen's title over a card)", C.body, over(C.bg, 0.92, WHITE));
text("muted on bg/92 over a white frame (a state screen's line over a card)", C.muted, over(C.bg, 0.92, WHITE));
// D20's chapter card and locked page, on the 72% dim over a white frame.
text("champagne on bg/72 over a white frame (\"Episode 8\" on the chapter card; \"Episode 13 is locked\")", C.champagne, DIM_72);
text("body/85 on bg/72 over a white frame (the card's series name and \"Next episode in 2\")", over(C.body, 0.85, DIM_72), DIM_72);
text("body on bg/72 over a white frame (\"Stay here\", the end card's lines)", C.body, DIM_72);
// D20's series player: the scrubber's times row sits where the bottom scrim is at least 70%.
text("body/85 on bg/70 over a white frame (the scrubber's times row)", over(C.body, 0.85, BACKING_70), BACKING_70);

// Placeholders in M1's field (raised), M8's field and Support's message (surface).
text("muted on raised (M1's placeholder)", C.muted, C.raised);
text("muted on surface (M8's and Support's placeholder)", C.muted, C.surface);

// The tab bar's labels on its Android and web fill, `raised` at 90%, over the
// app's own background.
text("muted on raised/90 over bg (the tab bar's labels)", C.muted, over(C.raised, 0.9, C.bg));

// Icons, progress and state marks: 3:1.
mark("ink on ember (the tab bar's selected icon)", C.ink, C.ember);
mark("muted on bg (a state screen's symbol)", C.muted, C.bg);
mark("teal on teal/20 over raised (M10's check disc)", C.teal, over(C.teal, 0.2, C.raised));
mark("ember on body/20 over bg (the progress line on its track)", C.ember, over(C.body, 0.2, C.bg));
mark("ember on bg (the genre strip's underline)", C.ember, C.bg);
mark("teal on raised (M1's active code box)", C.teal, C.raised);
mark("ember on surface (M10's selected plan border)", C.ember, C.surface);
mark("muted on surface (M10's unselected radio)", C.muted, C.surface);
mark("teal on bg (the bell's dot)", C.teal, C.bg);
mark("muted on raised (a switch's off thumb)", C.muted, C.raised);
mark("teal on surface (a switch's on track)", C.teal, C.surface);
// The rail over video (design § 3.2, § 9): a toggle that is on fills its disc.
mark("ink on blush (the Like disc, liked)", C.ink, C.blush);
mark("ink on teal (the My List disc, saved)", C.ink, C.teal);
mark("teal on raised/70 over a white frame (captions on, on glass)", C.teal, GLASS_70);
mark("blush on raised (a liked comment's heart)", C.blush, C.raised);
// D19's Watch feed over a white frame.
mark("body on raised/70 over a white frame (a glass control's icon: the rail, Search, the play button)", C.body, GLASS_70);
mark("muted on bg/92 over a white frame (a state screen's symbol over a card)", C.muted, over(C.bg, 0.92, WHITE));
mark("ember on bg/88 over a white frame (the progress line against the scrim's foot)", C.ember, over(C.bg, 0.88, WHITE));
// D20's chapter card, Episodes sheet and series player.
mark("body on raised/70 over the dim (the countdown ring's play icon on its disc)", C.body, RING_DISC);
mark("ember on raised/70 over the dim (the countdown ring's arc on its disc)", C.ember, RING_DISC);
mark("ember on bg (the playing tile's ring on its fill)", C.ember, C.bg);
mark("teal on raised (a locked tile's new dot on the sheet)", C.teal, C.raised);
mark("body on muted/22 over raised (the sheet close button's icon on its disc)", C.body, over(C.muted, 0.22, C.raised));

describe("colour contrast", () => {
  it("measures a ratio the way WCAG does", () => {
    expect(ratio(WHITE, [0, 0, 0])).toBeCloseTo(21, 5);
    expect(ratio(C.body, C.body)).toBe(1);
    // The criterion's own example: #767676 on white is 4.54:1.
    expect(ratio(rgb("#767676"), WHITE)).toBeCloseTo(4.54, 2);
    expect(ratio(over(C.ink, 0.5, WHITE), WHITE)).toBeLessThan(ratio(C.ink, WHITE));
  });

  it("would catch a failure: the first draft's #6E6478 for muted text is under AA on every surface", () => {
    for (const surface of ["bg", "surface", "raised"] as const) {
      expect(ratio(rgb("#6E6478"), C[surface])).toBeLessThan(TEXT);
    }
    // And the measured gaps this file leaves out stay failures, so they are not forgotten.
    expect(ratio(C.destructive, C.raised)).toBeLessThan(TEXT);
    expect(ratio(over(C.muted, 0.4, C.bg), C.bg)).toBeLessThan(NON_TEXT);
    expect(ratio(C.raised, C.bg)).toBeLessThan(NON_TEXT);
  });

  it("pins the gaps over video (design § 3.2), so they are never forgotten", () => {
    // A blush heart drawn on glass over a white frame: why a toggle that is on fills its disc.
    expect(ratio(C.blush, GLASS_70)).toBeCloseTo(2.97, 2);
    expect(ratio(C.blush, GLASS_70)).toBeLessThan(NON_TEXT);
    // Glass at 55%, the value first drawn: why it is 70%.
    const glass55 = over(C.raised, 0.55, WHITE);
    expect(ratio(C.body, glass55)).toBeCloseTo(3.3, 1);
    expect(ratio(C.body, glass55)).toBeLessThan(TEXT);
    expect(ratio(C.teal, glass55)).toBeCloseTo(2.28, 2);
    expect(ratio(C.teal, glass55)).toBeLessThan(NON_TEXT);
    // The tab bar's `muted` labels on its 90% fill over a white frame: the
    // labels over video, which D19 meets first and decides.
    const bar90 = over(C.raised, 0.9, WHITE);
    expect(ratio(C.muted, bar90)).toBeCloseTo(4.31, 2);
    expect(ratio(C.muted, bar90)).toBeLessThan(TEXT);
    // The progress line's `body` 20% track over the scrim's foot (88% `bg`) on
    // a white frame is lighter than `raised`, so the ember line reads under
    // 3:1 against its own track there (D16 pinned 2.54 on `raised`); against
    // the scrim itself it passes. Reported to the owner by D19.
    const trackAtFoot = over(C.body, 0.2, over(C.bg, 0.88, WHITE));
    expect(ratio(C.ember, trackAtFoot)).toBeLessThan(NON_TEXT);
    expect(ratio(C.ember, over(C.bg, 0.88, WHITE))).toBeGreaterThanOrEqual(NON_TEXT);
    // The countdown ring's ember arc against its own `body` 20% track on the
    // disc (D20): the same kind of gap as the progress line's. Against the disc
    // itself the arc passes (above). Reported to the owner by D20.
    const ringTrack = over(C.body, 0.2, RING_DISC);
    expect(ratio(C.ember, ringTrack)).toBeCloseTo(2.13, 2);
    expect(ratio(C.ember, ringTrack)).toBeLessThan(NON_TEXT);
  });

  it.each(pairs.map((pair) => [pair.name, pair] as const))("%s", (_name, { fg, bg, min }) => {
    expect(ratio(fg, bg)).toBeGreaterThanOrEqual(min);
  });

  it("is measuring the colours the app draws: colors.ts mirrors global.css", () => {
    const css = fs.readFileSync(path.resolve(__dirname, "../../global.css"), "utf8");
    const camel = (kebab: string) => kebab.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
    const declared = Object.fromEntries(
      [...css.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6});/g)].map((match) => [camel(match[1]), match[2].toUpperCase()]),
    );
    expect(declared).toEqual(Object.fromEntries(Object.entries(colors).map(([name, hex]) => [name, hex.toUpperCase()])));
  });
});
