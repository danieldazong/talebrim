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
// - The tab bar's glass over a bright cover, the reader's progress bar on sepia
//   (ember on #F2E5D0, 2.64), the switch's off track: reported as gaps.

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
  text(`ember on ${surface} (the welcome headline, M9's Reading pill)`, C.ember, C[surface]);
}
for (const surface of ["bg", "surface"] as const) {
  text(`destructive on ${surface} (sign out, delete, inline errors)`, C.destructive, C[surface]);
}
text("body/70 on bg (M4's synopsis)", over(C.body, 0.7, C.bg), C.bg);

// Text on tinted fills, over what is beneath them.
text("blush on blush/20 over bg (M4's genre pills)", C.blush, over(C.blush, 0.2, C.bg));
text("blush on blush/20 over surface (the hero's genre pills)", C.blush, over(C.blush, 0.2, C.surface));
text("blush on blush/15 over surface (M10's badges)", C.blush, over(C.blush, 0.15, C.surface));
text("blush on blush/10 over surface (M11's plan pill)", C.blush, over(C.blush, 0.1, C.surface));
text("ember on ember/10 over surface/40 over bg (M9's Reading pill)", C.ember, over(C.ember, 0.1, over(C.surface, 0.4, C.bg)));
text("teal on teal/10 over raised (M10's Active pill)", C.teal, over(C.teal, 0.1, C.raised));
text("teal on teal/15 over bg (Updates' New pill)", C.teal, over(C.teal, 0.15, C.bg));
text("body on muted/25 over bg (a selected segment)", C.body, over(C.muted, 0.25, C.bg));
text("body on muted/25 over surface (a selected segment on M7 and M9)", C.body, over(C.muted, 0.25, C.surface));

// Labels on filled controls.
text("ink on ember (every ember button)", C.ink, C.ember);
text("ink on ember, pressed", C.ink, C.emberPressed);
text("ink on blush (a selected chip)", C.ink, C.blush);

// Over cover art, which is anyone's: the worst case is white art.
text("teal on bg/80 over white art (M3's hero badge)", C.teal, over(C.bg, 0.8, WHITE));

// M5's three reader pages.
text("ink on reader-light", C.ink, C.readerLight);
text("ink on reader-sepia", C.ink, C.readerSepia);
text("ink/65 on reader-light (its secondary text)", over(C.ink, 0.65, C.readerLight), C.readerLight);
text("ink/65 on reader-sepia (its secondary text)", over(C.ink, 0.65, C.readerSepia), C.readerSepia);
text("body on bg (the dark page)", C.body, C.bg);
text("champagne on bg (the dark page's headings)", C.champagne, C.bg);
text("muted on bg (the dark page's secondary text)", C.muted, C.bg);

// Placeholders in M1's field (raised), M8's field and Support's message (surface).
text("muted on raised (M1's placeholder)", C.muted, C.raised);
text("muted on surface (M8's and Support's placeholder)", C.muted, C.surface);

// The tab bar's labels on its Android and web fill, `raised` at 90%, over the
// app's own background.
text("muted on raised/90 over bg (the tab bar's labels)", C.muted, over(C.raised, 0.9, C.bg));

// Icons, progress and state marks: 3:1.
mark("ink on teal (the Downloaded disc's arrow)", C.ink, C.teal);
mark("ink on ember (the tab bar's selected icon, the play glyph)", C.ink, C.ember);
mark("muted on raised (the reader toolbar's sun and M6's transport)", C.muted, C.raised);
mark("teal on teal/20 over raised (M10's check disc)", C.teal, over(C.teal, 0.2, C.raised));
mark("teal icon on bg/80 over white art (M7's headphone disc)", C.teal, over(C.bg, 0.8, WHITE));
mark("ember on raised (the progress fill on its track)", C.ember, C.raised);
mark("ember on surface (the progress fill on a card)", C.ember, C.surface);
mark("ember on bg (M3's tab underline, M6's thumb and the play button)", C.ember, C.bg);
mark("ember on reader-light (the reader's progress bar)", C.ember, C.readerLight);
mark("ember on bg (the reader's progress bar on the dark page)", C.ember, C.bg);
mark("teal on raised (M1's active code box)", C.teal, C.raised);
mark("ember on surface (M10's selected plan border)", C.ember, C.surface);
mark("muted on surface (M10's unselected radio)", C.muted, C.surface);
mark("teal on bg (the bell's dot)", C.teal, C.bg);
mark("body on bg (the hero's current dot)", C.body, C.bg);
mark("muted/60 on bg (the hero's other dots)", over(C.muted, 0.6, C.bg), C.bg);
mark("muted on raised (a switch's off thumb)", C.muted, C.raised);
mark("teal on surface (a switch's on track)", C.teal, C.surface);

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
    expect(ratio(C.ember, C.readerSepia)).toBeLessThan(NON_TEXT);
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
