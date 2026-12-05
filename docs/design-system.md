# Design system reference

The class vocabulary available when building screens, rewritten for the
micro-drama app by D16 (2026-12-03).

**Source of truth is [`src/global.css`](../src/global.css)** — the `@theme`
block is the single place raw hex appears (AGENTS.md § Styling Rules; Tailwind
v4 + NativeWind v5 are CSS-first, so there is no `tailwind.config.js` and one
must not be created). This file is a usage guide, not a second definition.
For the *design rules* — when to use ember, contrast over video, screen specs
— see `docs/MICRO-DRAMA-DESIGN.md` and AGENTS.md § UI rules.

---

## Colours

`bg-*`, `text-*`, `border-*` all accept these twelve (design § 3.1). Nothing
is added without the owner's yes.

| Class token | Hex | Role |
|---|---|---|
| `bg` | `#150E1F` | Screens, and the area around a video that doesn't fill the screen |
| `surface` | `#1F1530` | Cards, grouped lists, the search field, poster placeholders |
| `raised` | `#2C1E42` | Sheets, the tab bar's tint, raised fills, the hairline inside `surface` cards |
| `ember` | `#E8663F` | The one primary action per screen, progress lines, the active tab, the chapter card's ring, the selected plan's border |
| `ember-pressed` | `#FF8A5C` | The pressed state of ember only |
| `teal` | `#9FD8D0` | Secondary accent: "New episode", "See all", the Updates dot, captions on, a switch that is on, the My List disc when saved |
| `blush` | `#E9A8C0` | Decorative: a selected tag chip, the "Best value" badge, the plan pill, a liked heart, the Like disc when liked. **Never text** |
| `champagne` | `#F4E3CE` | Headings and titles; the coin |
| `body` | `#F7F4F0` | Text and icons |
| `muted` | `#A79BB5` | Secondary text, inactive tabs, placeholders, chevrons |
| `ink` | `#1A1420` | Text on ember, blush, teal and champagne; the icon on a filled rail disc |
| `destructive` | `#C9705F` | Sign out, Delete account, error lines. Never on `raised` (4.35:1) |

Opacity modifiers work and cost nothing at runtime: `bg-body/20` compiles to a
baked colour at build time. The derived values (hairlines, tracks, scrims,
glass) are design § 3.1's second table.

Rules classes can't enforce: **one ember action per screen**; labels on ember,
blush, teal and champagne are `ink`; flat surfaces, no shadows; the only
gradients are design § 5.3's. **Increase Contrast** (`useIncreaseContrast()`)
turns `muted` text into `body/80` and doubles hairlines; scrims follow in D19.
`src/lib/__tests__/contrast.test.ts` pins every pair the app draws, and the
known gaps over video as failures.

## Type

**Inter only, no serif anywhere** (design § 4). One family per weight: React
Native cannot select a weight from a family, so `font-semibold` would not pick
a SemiBold file. The weight is in the token name; never pair these with a
font-weight utility.

| Face class | File | Use |
|---|---|---|
| `font-ui` | Inter 18pt Regular | Body, Subheadline, Footnote |
| `font-ui-medium` | Inter 18pt Medium | Captions, tab labels |
| `font-ui-semibold` | Inter 18pt SemiBold | Headline, buttons, Title 3 |
| `font-ui-bold` | Inter 18pt Bold | Bold text under 22 |
| `font-ui-extrabold` | Inter 24pt ExtraBold | Display; the first-launch headline |
| `font-title-semibold` | Inter 24pt SemiBold | 600 at 22 and above (the larger captions, D29) |
| `font-title-bold` | Inter 24pt Bold | Large title, Title 1, Title 2 |

**The ramp** (design § 4.2) sets size, line height and tracking only. Pair
each with a face class, so two classes never set the same property:

| Style | Classes | Size / line | Tracking |
|---|---|---|---|
| Display | `type-display font-ui-extrabold` | 40 / 46 | −0.6 |
| Large title | `type-large-title font-title-bold` | 34 / 41 | −0.4 |
| Title 1 | `type-title-1 font-title-bold` | 26 / 32 | −0.3 |
| Title 2 | `type-title-2 font-title-bold` | 22 / 28 | −0.2 |
| Title 3 | `type-title-3 font-ui-semibold` | 20 / 25 | 0 |
| Headline | `type-headline font-ui-semibold` | 17 / 22 | 0 |
| Body | `type-body font-ui` | 17 / 24 | 0 |
| Subheadline | `type-subheadline font-ui` | 15 / 20 | 0 |
| Footnote | `type-footnote font-ui` | 13 / 18 | 0 |
| Caption | `type-caption font-ui-medium` | 12 / 16 | 0 |

Titles are `text-champagne`; everything else `text-body` or `text-muted`.
Numbers (times, balances, counts, prices) add `tabular-nums`. Sentence case
everywhere. The subtitles' four sizes are D29's. `Heading` is Large title and
`Body` is Body (`components/ui/typography.tsx`). `text-heading` (24pt Bold in
champagne) remains for the screens later prompts rebuild with the ramp.

**Text size** (design § 4.3), as `maxFontSizeMultiplier`, from
`constants/accessibility.ts`: content text scales to 200%
(`CONTENT_MAX_FONT_SCALE`); controls over video and the tab labels stop at
1.5× (`OVER_VIDEO_MAX_FONT_SCALE`). Never `allowFontScaling={false}`.

Fonts load in [`src/lib/fonts.ts`](../src/lib/fonts.ts), static files from
Google Fonts' Inter download, never the variable ones beside them. The OFL
licence is `assets/fonts/Inter-OFL.txt` and ships with the files.

## Icons

SF Symbols on iOS, Material Symbols on Android, never emoji (design § 7):

```tsx
import { Icon } from "@/components/ui";

<Icon name="watch" size={22} color={colors.muted} />
```

`name` is a key of `ICONS` ([`src/constants/icons.ts`](../src/constants/icons.ts)),
which holds every § 7 row as an `{ ios, android }` pair: screens never write a
symbol name inline. Outline when idle, filled when selected or on (the
`…Selected` and `…On` keys). The SF Symbol names typecheck against SF Symbols
4.2, the app's iOS 16.4 floor (`src/types/sf-symbols.d.ts`), so a newer
symbol fails `npm run typecheck`. Android draws Material Symbols in medium
from a static font loaded at start, which has one outlined glyph per icon:
`favorite` and `bookmark` draw the same as their `_border` names. `Icon` is
decorative: the control around it carries the label.

## Radius

`rounded-card` 16 (cards, grouped sections, plan cards) · `rounded-cover` 12
(posters) · `rounded-field` 12 (fields, segmented tracks) · `rounded-pill`
(buttons, chips, pills, glass controls, the tab bar). Sheets are 32 at the
top; My List's row posters 10; the captions box 8 (design § 5.2).

**Every non-capsule corner uses `borderCurve: "continuous"`**, Apple's
smoother corner, as a style (`style={{ borderCurve: "continuous" }}`).

## Spacing

The 4-point grid: 4, 8, 12, 16, 20, 24, 32, 48. Tailwind's default scale **is**
that grid (`p-4` is 16). Do not override `--spacing`. Gutters are 16 on
screens and over video, 20 inside sheets; touch targets at least 44 (the
rail's 52). The tab bar is `h-14` (56).

## Components

From `components/ui/` (design § 9), the Watch feed's and the series player's
pieces from `components/video/` (D19, D20), and the Episodes sheet's and the
chapter card's from `components/series/` (D20). Later prompts add the comment
row and composer (D23), and the pill and the list row with their first screens.

| Component | What it is |
|---|---|
| `Button` | A 50dp capsule in every variant, Headline label. `primary` (ember, ink label; pressed `ember-pressed`), `secondary` (raised), `outlined` (1.5 `muted/40`), `accent` (1.5 teal, teal label), and `text` (no fill, body label, 44 tall: the age check's "I'm under 18"). Disabled 40%; loading keeps the label for screen readers |
| `Chip` | 32 visible in both variants, 44 to touch; outlined `muted/40`, `filled` on `surface`; selected is a blush fill with ink text |
| `ProgressBar` | 2dp of ember on a `body/20` track (the `progress` utility); a plain bar for lists and sheets |
| `GlassSurface`, `GlassControl` | `components/ui/glass.tsx`. The surface is the glass: real Liquid Glass on iOS 26 (`clear` adds a 35% `bg` dim under it), a blur on `raised` 70% before it, and `raised` 70% on Android, with a `body` 18% rim. The control is a round glass button (44, 52 on the rail, 72 for the play button) with a `body` icon; `fill` makes it a solid disc with an `ink` icon (a toggle that is on). `expo-blur` is required here only |
| `ProgressScrubber` | `components/video/progress-scrubber.tsx`: the 2dp ember line over video that follows the player's `timeUpdate` with a linear tween, 4dp with a 14 rimmed thumb while a finger drags it, 44 to touch; an `adjustable` element that steps 10 s. `expanded` (the series player, while its controls show) keeps the 4dp line and the thumb and adds a times row 8 beneath: the time played and the time left, Footnote medium `body` 85% with tabular figures |
| `ActionRail` | `components/video/action-rail.tsx`: Like, Share, Comments, Episodes, My List as five 52 glass controls 12 apart, each with a Caption tag on `bg` 70% beneath; Like fills blush and My List teal when on |
| `EpisodePicture` | `components/video/episode-picture.tsx`: the episode edge to edge with its gestures (tap, double-tap, hold), its poster and signed thumbnail until the first frame, and the card's accessibility actions; one for Watch's card and the series player's page. Every control is its sibling, never its child |
| `StoryBlock`, `DoubleTapHeart`, `FeedCardView` | `components/video/`: the title, episode line, logline with More, and tag chips over the bottom scrim; the heart a double-tap leaves; one card of the feed with its gestures, which takes `endCard` (the chapter card) in place of its rail, story block and scrubber |
| `PlayerTopRow` | `components/video/player-top-row.tsx`: the series player's top row: Close (`closeModal`), the glass capsule "Episode 7 of 66" with a chevron that opens the Episodes sheet (36 tall, 44 to touch), the captions toggle (its icon `teal` when on) and More, a native menu (`@expo/ui`'s `MenuView`: Speed, Data saver, Report a problem). With the chapter card up, Close alone |
| `EpisodeGrid`, `EpisodeTile` | `components/series/episode-grid.tsx`: five tiles a row, 10 apart, radius 12, the number in Subheadline and a 10–11 mark beneath it: free (`bg` fill), playing (`bg` fill, a 2 ember ring, an ember play mark), watched (`muted` number, a check), unlocked (an open lock), locked (no fill, a 1 `muted/40` outline, a lock); a 6 teal dot for a new episode. A locked tile offline is disabled, "needs a connection". `EpisodeGridSkeleton` is thirty `bg` tiles |
| `SegmentedControl` | Restyled in D20 as the [Episodes sheet] board: a 40 `bg` track, radius 12, the selected segment `muted` 25% with a Subheadline semibold `body` label, the rest `muted` medium; a radio group, 44 to touch. Past five segments, or when a label no longer fits, it scrolls sideways, each segment its label's width plus 16 a side, scrolled to the selected one |
| `SheetCloseButton` | `components/ui/sheet-close-button.tsx`: the 30 disc at a sheet's top right (`muted` 22% with a 14 `closeSheet` icon in `body`), 44 to touch, labelled "Close" |
| `CountdownRing` | `components/series/countdown-ring.tsx`: an 80 button: a `raised` 70% disc, a 4 `body` 20% track on a 68 circle, an ember arc with round ends filling clockwise over 3 s on the UI thread (two half-rings turned by Reanimated and two 4 dots: no SVG), a 30 `body` icon. Under Reduce Motion, or when not running, the track alone |
| `ChapterCard` | `components/series/chapter-card.tsx`: what follows an episode's last frame, in the player and on Watch: the 72% `bg` dim, a column 24 from each side from 300/852 down: the series name (Subheadline `body` 85%), "Episode 8" (Display extrabold `champagne`), the ring (or a lock, or "Replay" and "Play episode 8" as two 44 glass capsules), "Next episode in 2" and "Stay here" (a text button); or the end card: "You've finished {Title}" (Title 1 `champagne`), "New episodes are coming" and My List for an ongoing series, two picks (2:3 posters 120 wide with title and reason), and in the player "Back to Watch" (outlined) |
| `StateScreen` | Empty, error and offline: a 34 `Icon` in muted, a Headline title, one Subheadline line, at most one action; a polite live region; text to 200% |
| `Icon` | Above |
| `Heading`, `Body` | Large title in champagne; Body in muted |
| `Screen`, `Sheet`, `Cover`, `Badge`, `TextLink`, `MarqueeText` | As built; restyled by the prompts that first draw them |
| Tab bar | `components/nav/tab-bar.tsx`: the floating glass capsule with the sliding ember circle, four tabs |

Compose a utility with its modifiers: `className="btn btn--primary"`.

```
btn              50dp capsule, flex row, gap 8, px 24
  btn--primary     ember fill, ink label
  btn--secondary   raised fill, body label
  btn--outlined    1.5 muted/40 border, body label
  btn--accent      1.5 teal border, teal label
  btn--text        no fill, body label, 44 tall in place of 50
chip             32dp outlined capsule, Inter Medium 14
  chip--filled     surface fill, raised border
  chip--selected   blush fill, ink label
progress         2dp track, body/20
  progress__fill   ember
nav              56dp capsule; nav__item a slot; nav__label Caption in Inter Medium
card             surface, 16 radius, 16 padding
field            input wrapper, raised, 48dp
  field--search    surface capsule, raised border
icon-btn         44dp tinted square; icon-btn--round, icon-btn--outline
tab-strip__*     the genre strip's tabs and ember underline
type-*           the ramp, above
```

**A progress fill's width is an inline style**, computed at run time
(AGENTS.md § Style Exception Rules). Pressed, disabled and selected states
are `Pressable` props, never CSS pseudo-classes, and **never give a
Pressable both a `className` and a `style` function** (`usePressed()`).

## When className will not work

Some React Native props take no `className`. For those, and **only** those,
import the typed mirror from [`src/theme/`](../src/theme):

```tsx
import { colors, fonts, radius, layout } from "@/theme";
```

Covers `SafeAreaView`, `StatusBar`, `Stack` `contentStyle`, `Modal`,
`TextInput` `placeholderTextColor`, `Icon`'s `color`, `expo-linear-gradient`
colour arrays (`collageFadeGradient`, `tabGlass`, `controlGlass`, `videoScrimTop`,
`videoScrimBottom`), and run-time values.

`src/theme/` is a **mirror, not a source of truth** — change a value there and
you must change it in `global.css` too (`contrast.test.ts` checks the
colours). The full list of exceptions is AGENTS.md § Style Exception Rules.

## Gotchas

- **`npx expo start -c` after editing `global.css`.** The CSS→RN stylesheet is
  cached; this is the most common reason a token change appears not to work.
- **A `@utility` class only compiles if Tailwind sees it used** in a file
  matched by the `@source` globs (`src/app/**`, `src/components/**`). If a
  class silently does nothing, it was tree-shaken for lack of a usage site.
  The ramp and `tabular-nums` are listed in `@source inline(...)`, so they
  always compile.
- **CSS fallback stacks are discarded on native.** NativeWind takes only the
  first family name.
- **`inlineRem: 16` stays in `metro.config.js`**, or every rem-based class
  draws at 87.5% on the phone.
