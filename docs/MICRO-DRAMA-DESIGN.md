# Talebrim micro-drama: the design direction

Written 2026-12-01, step 2 of the pivot (the architecture is step 1, `docs/MICRO-DRAMA-ARCHITECTURE.md`; the prompt series is step 3). Revised the same day after the owner's review of the first draft: that draft ("Moonlit") used a new palette, a serif for story titles and a moon motif, and the owner found it generic and asked for Talebrim's existing colours, a modern sans everywhere, no serif, and the cleanliness of the leading drama apps without copying them. This is the direction as revised; the first draft isn't kept. Revised a second time the same day, after the owner's review of the boards: every episode gets comments, the rail's Follow action became My List, and the Episodes sheet is drawn, with the path from a locked episode to the unlock sheet (sections 9, 10.2, 10.5 and 10.15). Revised a third time the same day: episodes get likes, Share takes the curved arrow, the rail runs Like, Share, Comments, Episodes, My List, and a toggle on the rail fills its disc when it is on (sections 3, 6, 7, 9 and 10.2).

The mockups, 16 boards, are on a Design canvas (private until shared): https://claude.ai/artifact/AkEEL8aLHASFgX9tGssZRB. They are drawn from one generator, so every board shares the same tokens and components, and the posters are Talebrim's own covers standing in for series key art.

---

## 0. Summary

**The idea.** Talebrim already has a look: deep plum surfaces, warm off-white text, one ember accent. The micro-drama app keeps it exactly, so the brand carries over and nothing has to be invented. The video is the picture; the interface is a thin, quiet layer around it, drawn the way the best feed apps draw theirs: edge-to-edge video, a labelled rail of actions, a story block bottom-left, a floating tab bar.

**What changes from today's app.**
- **Type:** Inter for every word, including captions. No serif anywhere (Fraunces, Literata and Atkinson go). Titles are Inter Bold with tight tracking, as the platform's own large titles are.
- **The one ember action per screen** stays. Progress lines and the active tab are ember too, as they are today.
- **The tab bar** is the one already built: the glass capsule with the ember circle that slides between tabs.
- **No gimmicks:** no moon, no serif voice, no countdown offers, no "Hot" badges, no flame counts. Density and polish instead.

**The one signature moment** stays functional: when an episode ends, a chapter card names the next episode over the dimmed last frame, with an ember ring counting down and "Stay here". It is a cancellable timer, not decoration.

**Five actions on the rail, each doing what it says.** Like (a heart with the real number of likes; a double-tap on the video likes too) and Share (the curved arrow) come first. Comments opens that episode's comments. Episodes opens the episode grid, where a locked episode leads to the unlock sheet. My List (a plus) saves the series to the My List tab. A toggle that is on fills its disc: pink for a liked episode, teal for a saved series.

**Native by choice.** Native sheets with grabbers, SF Symbols on iOS and Material Symbols on Android, Liquid Glass only on controls, Dynamic Type, a plain launch screen, Apple's own Sign in with Apple button, and subscription screens where the billed amount is the largest price.

---

## 1. The brief

| | |
| --- | --- |
| Subject | Serialized micro-dramas: romance, werewolves, vampires, fantasy. Fated love, hidden identities, second chances. Every episode ends on a cliffhanger |
| Audience | Women aged 25–44 at the core, worldwide (US, Nigeria, the Philippines, Brazil). Phones, evenings and late nights, often in a dark room, often with the sound off |
| Primary job | Start a story instantly and carry the viewer from cliffhanger to cliffhanger. Sell episodes honestly at the lock |
| Look | Talebrim's existing palette (`docs/design-system.md`) and a modern sans, no serif. As clean as the leading drama apps, and never a copy of one (the owner, 2026-12-01) |
| Platforms | iOS and Android, one React Native code base. Dark only, which Apple allows for immersive media: "In rare cases, consider using only a dark appearance", with an app for media viewing as Apple's example (HIG Dark Mode) |
| Must not | Look like DramaBox or any other drama app (architecture § 1.2). Break any Apple rule (section 13). Use deceptive patterns (architecture § 1.1) |

---

## 2. What was wrong with the first draft, and what changed

The first draft followed the frontend-design skill's advice against "generic" choices: a serif display face, a pale violet accent, a moon motif. On the boards it read as a template, not a product. What the owner compared it with (the leading drama apps, TikTok, YouTube Shorts, Instagram) is the opposite: a neutral grotesk, real posters, dense grids, standard platform patterns, one accent.

| First draft | Now | Why |
| --- | --- | --- |
| A new palette (true black, blue-violet, moon white, pale violet, gold) | Talebrim's existing 12 tokens, unchanged | The brand exists; the owner asked for it |
| Bodoni Moda for story titles, Atkinson Hyperlegible Next for the app | Inter for everything | The owner: no serif in the UI; a modern sans like the category's, or better. Inter is the closest open face to the system font the category uses, scales with Dynamic Type, and is the same on Android, where the system face differs |
| A waxing moon in three places | None. The chapter card's countdown is an ember ring | Geometry that means nothing to a viewer is decoration |
| Grey boxes as poster placeholders | Talebrim's own covers (the four live stories) | Placeholders made the boards look unfinished; the covers show the real density |
| Pale text buttons on black | Ember primary, raised secondary, outlined tertiary, as today's `Button` | The app's own components |

Still from the first draft, because they were right: no eyebrow labels, ALL-CAPS labels, middle-dot meta lines or arrows on buttons; native sheets; guests watch first; nothing invented (no "Hot", no fake counts, no timers on offers).

---

## 3. Colour

### 3.1 Tokens

The tokens are `src/global.css`'s `@theme` block, mirrored in `src/theme/colors.ts`. Nothing is added. Two tokens retire with the reader (`reader-light`, `reader-sepia`).

| Token | Hex | Role in the micro-drama app |
| --- | --- | --- |
| `bg` | #150E1F | Screens, and the area around a video that doesn't fill the screen |
| `surface` | #1F1530 | Cards, grouped lists, the search field, poster placeholders |
| `raised` | #2C1E42 | Sheets, the tab bar's tint, raised fills, the hairline inside `surface` cards |
| `ember` | #E8663F | The one primary action per screen, progress lines, the active tab, the chapter card's ring, the selected plan's border |
| `ember-pressed` | #FF8A5C | The pressed state of ember only |
| `teal` | #9FD8D0 | Secondary accent: "New episode", "See all", the Updates dot, captions on, a switch that is on, the My List disc when a series is saved |
| `blush` | #E9A8C0 | Decorative: a selected tag chip, the "Best value" badge, the plan pill on Profile, a liked comment's heart, the Like disc when an episode is liked. Never text |
| `champagne` | #F4E3CE | Headings and titles; the coin |
| `body` | #F7F4F0 | Text and icons |
| `muted` | #A79BB5 | Secondary text, inactive tabs, placeholders, chevrons |
| `ink` | #1A1420 | Text on ember, blush, teal and champagne; the icon on a filled rail disc |
| `destructive` | #C9705F | Sign out, Delete account, error lines |

Derived values, from the tokens:

| Value | Use |
| --- | --- |
| `raised` | Hairlines inside `surface` cards |
| `muted` at 25% | Hairlines inside `raised` sheets |
| `muted` at 40% | Outlined buttons and chips |
| `body` at 20–25% | Progress tracks |
| `bg` rising to 88% | Scrims over video (section 5.3) |
| `bg` at 70% | The captions box and the rail's label tags |
| `raised` at 70% + blur, rim `body` at 18% | Glass controls over video, with an icon or with text |
| `muted` at 22% | A sheet's close button |
| `raised` at 90% + blur, rim `body` at 18%, a top sheen `body` at 14% | The tab bar (as built: `tabGlass` in `src/theme/colors.ts`) |
| `body` at 8% over the element | Pressed feedback |

### 3.2 Contrast (WCAG 2.x, computed)

Apple asks for at least 4.5:1, and "strive for a contrast ratio of 7:1, especially in small text" (HIG Dark Mode). `src/lib/__tests__/contrast.test.ts` already pins the pairs the app uses; the new pairs join it.

| Pair | Ratio |
| --- | --- |
| body on bg / surface / raised | 17.2 / 15.9 / 14.0 |
| champagne on bg / surface / raised | 15.0 / 13.8 / 12.2 |
| muted on bg / surface / raised | 7.2 / 6.6 / 5.8 |
| teal on bg / surface / raised | 11.9 / 10.9 / 9.6 |
| ink on ember / teal / blush / champagne | 5.5 / 11.3 / 9.3 / 14.4 |
| destructive on bg / surface | 5.4 / 4.9 (never on `raised`: 4.35, as AGENTS.md § Accessibility records) |
| body over video, on an 85% `bg` scrim, brightest frame | 11.3 |
| body over video, on a 70% `bg` backing, brightest frame | 6.5: the captions box, the rail's label tags, and the weakest point of the scrim under the story block |
| body and teal on glass over video (`raised` at 70%), brightest frame | 5.3 and 3.6: text passes 4.5:1, and the teal state icon (captions on) passes the 3:1 that graphics need. At 55%, the value first drawn, they were 3.3 and 2.3 |
| ink on a filled rail disc (Like `blush`, My List `teal`) | 9.3 and 11.3. A `blush` heart drawn on glass would be 2.97 over a white frame, under the 3:1 graphics need, so a toggle that is on fills its disc instead |
| muted over video, on an 85% scrim, brightest frame | 4.7: passes the floor, misses Apple's 7:1 aim for small text, so muted never goes over video; secondary text there is body at 85% |
| blush on raised | 7.9: a liked heart |
| destructive on the comment menu (`bg`) | 5.3 |

**Text over video.** Primary text is `body`, headings `champagne`; secondary text is `body` at 85%. Every word has a backing of 70% or more, never the bare picture: the bottom scrim under the story block, the captions box, the rail's label tags, or glass (section 5.3).

### 3.3 Increase Contrast and Liquid Glass

- **Increase Contrast** (Apple: "provide a higher contrast color scheme when the system setting Increase Contrast is turned on"):
  - `muted` text becomes `body` at 80%;
  - hairlines double their opacity;
  - scrims go from 85% to 92%.
- **Liquid Glass adaptivity.** Apple: "Even if your app ships in a single appearance mode, provide both light and dark colors to support Liquid Glass adaptivity" (HIG Color). Icons and labels drawn on glass (the tab bar, the glass buttons over video) get a light-appearance pair, used when the system turns the glass light over bright content: `body` becomes `ink`, `muted` becomes `ink` at 70%. How the app switches them (a dynamic colour per platform) is **verify** in the tab bar prompt.

---

## 4. Type

### 4.1 One family: Inter

| | |
| --- | --- |
| Family | **Inter** (Google Fonts, SIL Open Font License), already bundled: `assets/fonts/Inter_18pt-Regular/Medium/SemiBold.ttf` and the variable files beside them |
| Added | Bold (700) and ExtraBold (800) static files, and the 24pt optical cuts for titles at 22 and above (Inter's display sizes tighten the spacing). From Google Fonts, with the licence file beside them |
| Removed | Fraunces, Literata and Atkinson Hyperlegible, as the screens that use them are replaced (architecture § 16). `global.css` keeps `--font-ui`, `--font-ui-medium`, `--font-ui-semibold` and gains `--font-ui-bold` and `--font-ui-extrabold`; `--font-display`, `--font-body*` and `--font-reader-accessible*` go |
| Weights | 400 body, 500 labels, 600 headlines and buttons, 700 titles, 800 the chapter card's episode number and the first-launch headline. Apple: "In general, avoid light font weights" |

**Why Inter, and not a new face.** The owner asked for "modern fonts just like or better than" the category's. The category draws in the system font (SF Pro on iPhone, Roboto on Android). Inter is the closest open face to SF Pro, it is the same on both phones, it has tabular figures, and it is already in the app. A more characterful grotesk would make the app less like the category's, not more. The frontend-design skill lists Inter as a generic choice; here the brief outranks the skill, and the identity comes from the palette, the posters and the tab bar.

**The alternative** is the system font itself (`SF Pro` / `Roboto`), which costs nothing and is exactly what DramaBox shows. It differs between the two phones and gives the brand no face of its own. Not recommended, but a one-line change if the owner prefers it.

### 4.2 The ramp

The ramp follows Apple's text styles. Apple's default body size is 17pt and its minimum is 11pt, "for both custom and system fonts" (HIG Typography). Titles and headings are `champagne`; everything else `body` or `muted`.

| Style | Size / line | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| Display | 40 / 46 | 800 | −0.6 | The chapter card's episode number |
| Large title | 34 / 41 | 700 | −0.4 | Tab screen titles, the first-launch headline (800) |
| Title 1 | 26 / 32 | 700 | −0.3 | The series title on Watch and in the player |
| Title 2 | 22 / 28 | 700 | −0.2 | Sheet titles, the Tonight card's title, plan prices, "3 days in a row" |
| Title 3 | 20 / 25 | 600 | 0 | Shelf titles, the unlock sheet's series line |
| Headline | 17 / 22 | 600 | 0 | Row titles, buttons |
| Body | 17 / 24 | 400 | 0 | Loglines, explanations |
| Subheadline | 15 / 20 | 400 | 0 | Episode lines, secondary text, logline on Watch |
| Footnote | 13 / 18 | 400 | 0 | Small print, legal, row second lines, poster tags |
| Caption | 12 / 16 | 500 | 0 | Pills and the rail's label tags (both 600), the eyebrow "Tonight's pick", the tab labels (12 as built: the smallest size used) |
| Captions (subtitles) | 20 / 26 at medium | 600 | 0 | Small 18, medium 20, large 24, extra large 28 |

### 4.3 Rules

- **Numbers** (times, balances, counts, prices) use tabular figures.
- **Dynamic Type.** Apple: "give people the option to enlarge text by at least 200 percent". So:
  - content text (sheets, lists, rows, explanations, captions) scales to 200%, and layouts reflow: rows grow, chips wrap;
  - controls over the video and tab labels stop at 1.5×, because their space is fixed.

  This replaces today's caps of 1.3× for chrome and 1.5× for state screens (AGENTS.md § Accessibility). Approved by the owner on 2026-12-02.
- **Line length** stays under about 60 characters in sheets.
- **Sentence case** everywhere. No ALL-CAPS labels.

---

## 5. Space, shape and surfaces

### 5.1 Grid

- **The grid:** 4-point steps: 4, 8, 12, 16, 20, 24, 32, 48. Tailwind's default scale is that grid (`docs/design-system.md`).
- **Gutters:** 16 on screens and over video; 20 inside sheets.
- **Touch targets** are at least 44 × 44 pt (Apple: 44 × 44 by default on iOS, 28 × 28 the minimum). The rail's are 52.
- **Safe areas** are always respected.
- **Video** fills the screen underneath the status area and the tab bar. Apple: "extend it underneath sidebars, toolbars, and tab bars".

### 5.2 Radius, by hierarchy

| Element | Radius |
| --- | --- |
| Sheets | 32 at the top (the system's own where the sheet is native) |
| Cards, grouped sections, the Tonight card, plan cards | 16 (`rounded-card`) |
| Posters, fields, segmented tracks | 12 (`rounded-cover`, `rounded-field`) |
| Row posters in My List | 10 |
| Captions box | 8 |
| Buttons, chips, pills, glass controls, the tab bar | Capsule (`rounded-pill`) |

Every non-capsule corner uses `borderCurve: "continuous"`, Apple's smoother corner (`expo-native-ui`).

### 5.3 Surfaces, glass and scrims

- **Depth comes from tone:** `bg`, then `surface`, then `raised`. There are no drop shadows (AGENTS.md § Colors).
- **Liquid Glass (iOS 26 and later)** goes only on the controls and navigation layer: the tab bar, and the controls floating over video or poster art (the action rail, the top buttons, chips over video, the play button, the Tonight card's "+ My List"). Apple: "Don't use Liquid Glass in the content layer", and use "clear Liquid Glass" over photos and videos, with "a dark dimming layer of 35% opacity" when the content is bright. It never goes on posters, rows or sheet content.
- **Before iOS 26 and on Android:** today's tab bar approach (a blur before iOS 26; a 90% `raised` tint on Android: `tabGlass`), extended to the glass controls over video at 70%, the lowest tint at which text and the teal state icons pass over a white frame (section 3.2).
- **Scrims:** two functional gradients over video. One at the top, behind the status area and the glass header controls (65% to 0 over 130 pt). One at the bottom, behind the story block: 0 at its top edge, 70% where the series title starts, 88% at the bottom of the screen (440 pt tall in the feed, 360 in the series player). With the first-launch collage fade and the Tonight card's poster fade into `surface` (both the same idea as the fades approved on 2026-09-23 for the reader app's collage and hero card), they are the only gradients in the app.
- **Every word over video has a backing of 70% or more:** the bottom scrim under the story block, the captions box (`bg` at 70%), the rail's label tags (the same `bg` at 70%, radius 8), or glass. Nothing is written on the bare picture, so no text shadow is needed.

---

## 6. Motion and feedback

### 6.1 The chapter card (the one signature moment)

At an episode's end, the last frame dims to 72% `bg`.
- The series name in Subheadline, then the next episode's number in Display ("Episode 8"), centred.
- An 80 pt ring button: a 4 pt `body` 20% track, an ember arc that fills over three seconds, a play icon inside. "Next episode in 2" counts down beneath it. Tapping the ring plays now.
- "Stay here" cancels and leaves Replay and Next.
- If the next episode is locked, the unlock sheet rises over the card instead.
- At the end of a series it becomes the end card: "You've finished Shadow of the Moon"; for an ongoing series "New episodes are coming", with My List if the series isn't saved yet; two Picked for You series; "Back to Watch".

The ring is a progress indicator for a real countdown, as Apple allows: it has text beside it and can be cancelled. With Reduce Motion the arc doesn't animate; the number counts down alone. With a screen reader on, the card doesn't count down at all: it waits for "Play episode 8 now" or "Stay here", as the reader app's carousel stopped moving for screen readers (a 3-second limit is too short to reach a button; WCAG 2.2.1).

### 6.2 Motion tokens

| Token | Value | Use |
| --- | --- | --- |
| `press` | 150 ms | Pressed feedback |
| `fade` | 250 ms | Overlays, the chapter card's dim |
| `like` | 400 ms | The double-tap heart: it appears where the finger was, grows a little and fades |
| `countdown` | 3,000 ms, linear | The ring filling (a timer, so linear) |
| Tab circle | Today's spring (520 ms, damping ratio 0.72) | The active marker |
| Sheets, navigation | The system's own | |

- **No decorative motion on frequent actions:** no animated counts, no burst on a like button, no confetti on unlock, no bouncing badges, no fade-in on every section (Apple: "Don't add motion for the sake of adding motion"). The one like animation is the double-tap heart, because a double-tap has no button to show that it worked. It is quick, sits where the finger was and never blocks the video.
- **Reduce Motion.** Apple: reduce "automatic and repetitive animations" and replace "transitions in x-, y-, and z-axes with fades". So the chapter card shows a plain number counting down, the tab circle moves without stretching (today's behaviour), the double-tap heart fades in and out without growing, and pushed screens fade.

### 6.3 Haptics

Haptics are optional and need the owner's yes for `expo-haptics`: a success tap on unlock, purchase and reward claim; a light tick when press-and-hold reaches 2×, when a series is added to My List and when an episode or a comment is liked. Native switches carry their own haptics.

---

## 7. Icons

- **iOS: SF Symbols** through `expo-symbols`, which is installed and unused today. **Android: Material Symbols.**
  - Expo's rule: "never SF-only iconography".
  - Weight is matched to the text beside the icon (medium). Outline when inactive, filled when selected or on.
  - No emoji, ever.

| Meaning | SF Symbol (iOS) | Material (Android) |
| --- | --- | --- |
| Watch tab | `play.rectangle` / `.fill` | `smart_display` |
| Discover tab | `square.grid.2x2` / `.fill` | `grid_view` |
| My List tab | `bookmark` / `.fill` | `bookmark_border` / `bookmark` |
| Add to My List; in My List | `plus`; `checkmark` | `add`; `check` |
| Comments | `text.bubble` | `comment` |
| Like an episode or a comment | `heart` / `.fill` | `favorite_border` / `favorite` |
| Post a comment | `arrow.up` | `arrow_upward` |
| Report; block; copy | `flag`; `nosign`; `doc.on.doc` | `flag`; `block`; `content_copy` |
| Close a sheet | `xmark` | `close` |
| Profile tab | `person.crop.circle` / `.fill` | `account_circle` |
| Episodes | `square.grid.3x3` | `apps` |
| Share | `arrowshape.turn.up.right` | `reply`, mirrored: a curved arrow pointing right |
| More | `ellipsis` | `more_horiz` |
| Captions | `captions.bubble` / `.fill` | `closed_caption` |
| Search | `magnifyingglass` | `search` |
| Updates | `bell` | `notifications` |
| Locked, unlocked | `lock.fill`, `lock.open.fill` | `lock`, `lock_open` |
| Play, pause | `play.fill`, `pause.fill` | `play_arrow`, `pause` |
| Close a modal | `chevron.down` | Android's back arrow |

Exact symbol names and their minimum iOS versions are **verify** in the shell prompt. The **coin** (a champagne disc with an inner ring and dot in `ink` at 35%) is drawn in code.

---

## 8. Captions

- **Talebrim draws captions itself,** from the episode's WebVTT file, in Inter SemiBold. Three reasons: they sit above the story block, never under it; the viewer chooses their size; the same layer works offline (v1.1). This changes the architecture (section 16).
- **Style:** `body` text on a `bg` box at 70%, radius 8; centred, at most two lines, 20 pt at medium (small 18, large 24, extra large 28); on by default; the language follows the app's, then English.
- **Sync** with the picture, within about 0.1 s, is **verify** in the player prompt. `expo-video`'s own subtitle tracks are the fallback.
- **Picture-in-picture** shows the system's own player window, where captions drawn by the app don't appear. Whether the system shows the stream's own subtitle track there is **verify** in the settings prompt.

---

## 9. Components

Today's `components/ui/` carries over where it fits; the spec says which.

| Component | Spec | States |
| --- | --- | --- |
| **Primary button** | `ember` fill, `ink` text, capsule, 50 tall, Headline 17/600 (today's `Button` `primary`, 44 → 50). At most one per screen | Pressed (`ember-pressed`), disabled (40%), loading (spinner; the label stays for screen readers) |
| **Secondary button** | `raised` fill, `body` text (today's `secondary`) | Same |
| **Outlined button** | 1.5 pt `muted` 40% outline, `body` text (today's `outlined`) | Same |
| **Accent button** | 1.5 pt `teal` outline, `teal` text (today's `accent`), for a secondary action beside a primary | Same |
| **Text button** | `body` text, 44 tall | Pressed |
| **Destructive** | `destructive` text on `surface` or `bg` (Sign out, Delete account), as today's `TextLink` | Pressed |
| **Glass control** | 44 circle (52 on the rail), `raised` 70% + blur + rim, a 22 pt `body` icon (24 on the rail). A glass capsule carries text the same way: the streak chip, tag chips over video, the player's "Episode 7 of 66" | Pressed. "On": the captions icon turns `teal`; a toggle on the rail fills its disc instead (Action rail) |
| **Action rail** | Five glass controls stacked, 12 apart, top to bottom: Like, Share, Comments, Episodes, My List. Reactions sit at the top (like it, share it, talk about it) and the series' own controls at the bottom, beside its title. Each has its name or number in a tag beneath it: Caption 12/600 in `body` on `bg` at 70%, radius 8, the captions box in small | A toggle that is on fills its disc and its icon turns `ink`, as the round toggles in iOS Control Center do. Like is `heart`, then a `blush` disc with `heart.fill`; My List is `plus`, then a `teal` disc with `checkmark`. The Like tag is the real number of likes from 1 up ("1.7K"), and the word "Like" at none; the Comments tag works the same way, with "Comments". Share's tag reads "Share", and My List's reads "My List" in both states |
| **Episode tile** | 56 tall, five to a row, radius 12, the episode number in Headline with tabular figures. Filled `bg` when it can be played; outlined (`muted` 25%) when locked. A small mark under the number says the rest | Watched: `muted` number and a check. Playing: a 2 pt `ember` ring and an ember play mark. Free: `body` number, no mark. Unlocked with coins or a wait: an open lock. Locked: `muted` number and a lock. New: a `teal` dot |
| **Comment row** | A 36 pt initials disc (`bg`, `champagne` initials; never a photo). The name (first name and last initial, Footnote 600 in `muted`) and the comment's age ("2 h"). The text in Subheadline `body`. Under it "Reply" and More (`ellipsis`); at the right, the heart over its count | Liked: the heart fills `blush` and the count turns `body`. With replies: "View 3 replies" opens them in place, indented |
| **Comment composer** | Pinned to the sheet's bottom edge, above the keyboard: the viewer's initials (32), a 44 pt `bg` capsule field whose placeholder is the name others will see ("Comment as Ada O."), and a 36 pt send button | Empty: the send button is `muted` 25%. With text: `ember` with an `ink` arrow, the sheet's one ember action. Sending: a spinner in the button |
| **Sheet close button** | A 30 pt disc, `muted` 22%, with `xmark` in `body`; 44 pt to touch. On every sheet that has no "Not now" of its own | Pressed |
| **Chip** | Capsule, 32 visible and 44 to touch (today's `Chip`, with its hit slop). Outlined `muted` 40% on `bg`; glass over video; selected is a `blush` fill with `ink` text | Pressed, selected |
| **Pill** | 22 tall, Caption 12/600. "New episode": `teal` outline. "First top-up": `teal` fill, `ink` text. "Best value": `blush` fill, `ink` text. The plan pill on Profile: `blush` fill, `ink` text, like "Best value" (today's pill wrote `blush` text on a 12% tint, which breaks "blush is never text", section 3.1) | — |
| **List row** | At least 52 tall, 16 padding, in a `surface` card with `raised` hairlines. Headline or Body title, Footnote `muted` second line, trailing value in Subheadline `muted` and a `muted` chevron | Pressed, disabled |
| **Poster** | 2:3, radius 12 (`expo-image`, today's `Cover`). Title below at Subheadline 15/600 on two lines, the main tag as a Footnote in `muted` | Loading placeholder: a `surface` block |
| **Progress line** | 2 pt `ember` on a `body` 20% track (today's `ProgressBar`); 4 pt with a 14 pt `ember` thumb rimmed in `body` while scrubbing; 44 pt touch area | Scrubbing |
| **Segmented control** | Today's `SegmentedControl`: a `surface` track with a `raised` hairline on a `bg` screen, a `bg` track on a `raised` sheet; the selected segment `muted` 25% | — |
| **Switch** | Native; tinted `teal` when on | — |
| **Sheet** | `raised`, radius 32 at the top, a grabber and a close button; native form sheet behaviour: detents, swipe to dismiss, one at a time (HIG Sheets). Today's `Sheet` carries over, native where `@expo/ui` gives it | — |
| **Tab bar** | As built (`components/nav/tab-bar.tsx`): the floating glass capsule, 56 tall; the active tab an ember circle with the filled icon in `ink`, the others an outline icon over a 12 pt label in `muted` (over video, the label's contrast against the glass is checked on the phone: architecture § 19.3, D19). Four tabs | — |
| **Empty, error, offline** | A 34 pt symbol in `muted`, a Headline title, one Subheadline line, one action (today's state screens) | — |

---

## 10. Screens

The canvas draws each screen named in brackets, at 393 × 852 (iPhone 15 and 16). Every screen also works on the smallest supported phone (375 × 667) and the largest (430 × 932): text reflows and nothing important leaves the screen. The series on the boards are Talebrim's own four stories, and the posters their covers.

### 10.1 First launch [First launch]

1. **The launch screen is plain `bg`:** no logo, no text. Apple: "The launch screen isn't a branding opportunity", and "Design a launch screen that's nearly identical to the first screen."
2. **The age check** is the first screen, and the one place the brand mark appears, which Apple suggests ("If you need a splash screen, consider displaying it at the beginning of your onboarding flow"). Its contents:
   - the collage of covers across the top 400 pt, fading into `bg` (the approved collage fade);
   - the logo, small;
   - the Large title "Stories worth staying up for", in 800;
   - one line, "Talebrim's series are made for adults. Are you 18 or older?";
   - "I'm 18 or older" (primary) and "I'm under 18" (text button);
   - a footnote linking the Terms of Use and Privacy Policy, saying that anonymous usage data is collected and can be turned off in Settings (guideline 5.1.1).
3. **"I'm under 18"** shows a calm screen saying Talebrim is for adults, with no way into the content.
4. **Then the Watch feed plays.** Episode 1 begins buffering during the age check.

### 10.2 Watch [Watch]

```
 ┌─────────────────────────────────────┐
 │ (status area)                       │
 │ (• Day 3)                  (search) │  streak chip, search: glass, 44pt
 │                                     │
 │           episode video   (Like)    │
 │           (edge to edge)  (Share)   │
 │                           (Comments)│  action rail: five glass controls,
 │   "You signed it.         (Episodes)│  each with its name or number
 │    Now you're mine."      (My List) │  beneath
 │ Shadow of the Moon      (Title 1)   │
 │ Episode 1 of 66                     │
 │ She married a stranger to save her  │
 │ pack. He wasn't a stranger.  More   │
 │ (Werewolf) (Fated mates)    (chips) │
 │ ───●──────────────────────────────── │  progress, ember
 │  ( (Watch)  Discover  My List  Me ) │  the glass tab bar
 └─────────────────────────────────────┘
```

- **The header** holds only the streak chip (signed-in viewers; an ember dot and "Day 3") and Search. Updates lives in Discover.
- **The rail,** top to bottom:
  - **Like** likes the episode on screen. Its disc fills `blush` with an `ink` heart, the number beneath goes up by one, and a screen reader hears "Liked". Tapping it again takes the like back. A guest gets the sign-in sheet first.
  - **Share** (the curved arrow) opens the system's share sheet.
  - **Comments** opens the Comments sheet for the episode on screen (section 10.15).
  - **Episodes** opens the Episodes sheet (section 10.5).
  - **My List** adds the series to the My List tab. Its disc fills `teal` with an `ink` check, the tag keeps the words "My List", and a screen reader hears "Added to My List". Tapping it again removes the series, with no question asked. A guest gets the sign-in sheet first. The first add also opens the alerts explanation, once (section 10.14).
- **Double-tap** anywhere on the video likes the episode, with one `blush` heart where the finger was (section 6.2). It only ever adds a like; taking one back is the rail's job. A guest's double-tap opens the sign-in sheet, as the heart does.
- **"More"** opens the full synopsis and the tags in place, over the scrim; a tap outside folds it again.
- **Tap** pauses and shows a centred play button; tap again plays. A single tap waits about a quarter of a second, to be sure it isn't the start of a double-tap: the trade-off every feed with double-tap likes makes.
- **Press and hold** plays at 2× while held.
- **Swipe up** for the next series.
- **When episode 1 ends,** the chapter card leads into episode 2 in the series player.
- **Numbers on the rail are real.** The Like tag is the number of likes on that episode once there is one, and the word "Like" until then; the Comments tag works the same way. Large numbers are shortened ("1.7K", "12K", "1.2M"), and a screen reader hears the exact number. My List shows no number. No "Hot" badges, ever.
- **A sheet pauses the story.** Opening the Episodes or Comments sheet pauses the episode, and closing it plays on from the same frame. The countdown into the next episode never runs behind a sheet.
- **The taste card** (optional) appears as a feed card after a few episodes: tags to pick, Skip.

### 10.3 Series player [Series player]

- **Presentation:** a full-screen modal over the tabs. Apple allows the tab bar to be covered when "a modal view covers the tab bar".
- **Top:** close (`chevron.down`); a glass capsule, "Episode 7 of 66" with a small chevron, which opens the Episodes sheet; the captions toggle (`teal` when on); More (speed, data saver, report a problem).
- **Paused:** a centred 72 pt glass play button, as the system player shows. Apple: a custom player should "reference the behavior and interface of the system video player".
- **Controls hide** after 3 seconds of playback. Tap shows them and toggles play or pause; double-tap likes, as on Watch.
- **Right:** the action rail, as on Watch. On the board episode 7 is liked and the series is saved, so Like and My List show their filled discs.
- **Bottom:** the series title, one line of logline, and the scrubber, with elapsed and remaining time in tabular figures.
- **Swipe up or down** changes episode.
- **Video fills the screen at its own aspect ratio,** cropped rather than stretched ("Always display video content at its original aspect ratio"; "scale it so that it fills the screen").

### 10.4 Chapter card [Chapter card]

Section 6.1.

### 10.5 Episodes sheet [Episodes sheet]

Opened by Episodes on the rail, or by the "Episode 7 of 66" capsule in the series player.

- **The sheet:** native, opening at about 70% of the screen's height, so the paused episode stays in view above it, and growing to full height for a long series. A grabber and a close button.
- **Header:** the series title (Title 3), then one plain sentence from the data: "66 episodes. The first 12 are free." A member reads "66 episodes. All open with Talebrim Unlimited."
- **Ranges:** a segmented control, thirty episodes to a segment ("1–30", "31–60", "61–66"). It opens on the range that holds the episode playing. A series of thirty or fewer has no control; past five segments the control scrolls sideways.
- **The grid:** five tiles to a row (section 9, Episode tile). A filled tile can be played; an outlined tile is locked. Each state has a shape as well as a colour:

| State | Tile |
| --- | --- |
| Watched | Filled; `muted` number; a small check |
| Playing now | Filled; a 2 pt `ember` ring; a small ember play mark |
| Free, not watched yet | Filled; `body` number; no mark |
| Unlocked with coins or a wait | Filled; `body` number; a small open lock |
| Locked | Outlined; `muted` number; a small lock |
| New since the viewer's last visit | A `teal` dot at the tile's top right, added to its other state |

- **Tapping a tile:**
  - one that can be played: the sheet closes and that episode plays, from its start or from where the viewer left it;
  - a locked one: the Episodes sheet gives way to the unlock sheet for that episode (section 10.6). One sheet at a time, never one on top of another. A guest gets the sign-in sheet first; a member never meets a lock.
- **No synopsis tab.** The synopsis opens from "More" on the logline, so the sheet has one job.
- **Screen readers** hear, for example, "Episode 13, locked" and "Episode 7, playing now".
- **States:** loading shows the header and thirty `bg` tiles without numbers; a failure shows one line and "Try again" in place of the grid; offline, the grid comes from the cache and a locked tile says it needs a connection.

### 10.6 Unlock sheet [Unlock: enough coins] [Unlock: buy coins]

```
 ┌─────────────────────────────────────┐
 │ (the last frame or poster, dimmed)  │
 │╭───────────────────────────────────╮│
 ││              ─────                ││ grabber
 ││ Shadow of the Moon     (Title 3)  ││
 ││ Episode 13 is locked              ││
 ││ (coin) You have 120 coins         ││
 ││ ( Unlock episode 13 for 20 coins )││ primary, ember
 ││ Unlock next episodes automatically││ native switch, off
 ││ 20 coins each. We'll show a note. ││
 ││ ───────────────────────────────── ││
 ││ Unlock the rest                 > ││
 ││ 53 episodes for 901 coins, not    ││
 ││ 1,060                             ││
 ││ Talebrim Unlimited              > ││
 ││ Every episode of every series     ││
 ││ Free in 6 h 12 min                ││
 ││ One free episode of this series   ││
 ││ every 24 hours                    ││
 ││ Coins have no cash value.         ││
 ││ Terms of Use      Privacy Policy  ││
 │╰───────────────────────────────────╯│
 └─────────────────────────────────────┘
```

- **Opens from** a locked tile in the Episodes sheet (which it replaces), from the chapter card when the next episode is locked, and from a locked episode reached by swiping. Its close button returns to the episode that was playing.
- **Not enough coins.** The primary button gives way to the packs. Each pack is one row, and the row is the button:
  - the coins, in Headline 700;
  - any bonus, in the Footnote line ("Includes 50 bonus coins. About 27 episodes");
  - the store's price, in the viewer's currency, in an outlined capsule at the right.

  The first top-up pack comes first, with its "First top-up" pill; the best-value pack carries "Best value".
- **Screen readers** hear each pack as "Buy 550 coins for {price} and unlock episode 13".
- **Talebrim Unlimited opens its own screen,** where every subscription term is shown. A plan is never bought from this sheet (section 16).
- **A guest** sees the sign-in sheet first.

### 10.7 Talebrim Unlimited [Unlimited]

- **Title:** a native large title, "Talebrim Unlimited", then the line "Every episode of every series, for as long as you're a member."
- **Two plan cards** on `surface` (the selected one has a 2 pt `ember` border and an ember check):

| Plan | Largest line (the billed amount, Title 2) | Then |
| --- | --- | --- |
| Weekly | "{intro price} a week for the first 3 weeks" | "Then {price} a week. Renews automatically until you cancel." at full strength, never faded |
| Yearly | "{price} a year" | "About {price} a week", smaller and in `muted`, a subordinate breakdown as Apple requires |

- **Three plain lines of what's included,** with `teal` checks, then the primary button "Subscribe", which opens the store's own confirmation sheet (Apple: "Use the default confirmation sheet").
- **Links:** "Restore purchases", "Terms of Use", "Privacy Policy".
- **Small print, in the store's own words:** "Payment is charged to your Apple Account when you confirm. Cancel anytime in your Apple Account settings." (Google Play's words on Android, as today's `storeWords()`.)
- **A subscriber** sees their plan, the renewal date and "Manage subscription", which opens the store's own page. No upsell is shown to a subscriber (Apple: "Encourage a new subscription only when someone isn't already a subscriber").

### 10.8 Coins and Wallet (described)

- **Coins:** the balance in Title 2 tabular figures beside the coin; a line for earned coins and when they expire ("30 earned coins expire on 31 December"); the pack rows of 10.6; the terms: "Coins have no cash value. Bought coins never expire. Earned coins expire on the date shown."
- **Wallet:** the history (top-ups, unlocks, expiries, refunds), newest first; the auto-unlock switch.

### 10.9 Daily reward [Daily reward]

- **The week:** a seven-step track in a `surface` card: a 2 pt line, `ember` up to today, with a 32 pt circle per day (claimed: `ember` with an `ink` check; today: an `ember` ring with the day number in `champagne`; ahead: `raised` with a `muted` number) and each day's coins beneath. Then "3 days in a row" (Title 2) and the primary button "Claim 20 coins".
- **After claiming:** "Claimed. Come back tomorrow for 20 coins."
- **The streak saver:** "Streak saver: 1 left this week. If you miss a day, your streak stays."
- **Tasks:** a grouped list. Each row shows its progress ("2 of 3") and its coins, and gets an outlined "Claim 20" button when done.
- **The reminder:** an opt-in switch, "Remind me in the evening".
- **The expiry line:** "Earned coins expire 30 days after you get them."
- **No task ever rewards allowing notifications or tracking** (guideline 5.1.2(i)).

### 10.10 Discover [Discover]

- **Header:** a large title, "Discover", with the Updates bell (a `teal` dot when there's news), then a `surface` search field.
- **A tab strip** under the field, as today's M3: "For you", "New", then one tab per genre the live series carry, with an ember underline on the active tab (`lib/discover-tabs.ts` carries over).
- **The Tonight card:** one large `surface` card (248 pt) with the poster cropped below its lettering, a fade into `surface`, the eyebrow "Tonight's pick" in `teal` Caption, the title (Title 2), the reason ("Because you finished Reign of Ashes"), an ember "Play" and a glass "+ My List". One pick, not a carousel.
- **Then shelves** of posters with a title and "See all" in `teal`: New this week; Continue watching (rows with progress); New episodes, from the series on My List; Picked for you, with reasons; shelves by tag; Complete series.
- **Signals:** posters show a "New" pill at most.

### 10.11 My List [My List]

- **Header:** a large title, then the segmented control, "Saved | History". Saved is every series the viewer added with My List; History is every series they have watched.
- **Rows** (104 tall, `raised` hairlines): a poster (56 × 84, radius 10); the title (Headline); "Episode 13 of 66" (Subheadline `muted`); a 120 pt progress line; a "New episode" pill when there is one. A tap resumes at the exact second.
- **Empty states** say what to do and offer the way there ("Add a series with My List, on Watch or Discover, and it shows up here." with "Go to Discover").

### 10.12 Profile [Profile]

- **Header:** a large title, "Profile".
- **Account card** (`surface`): initials or the account photo in a 56 pt `raised` circle with a `teal` 20% ring (today's `Avatar`), the name, "Signed in with Apple", and the plan pill ("Free plan" or "Unlimited").
- **The upsell card** (`raised`, today's `UpsellCard`): "Talebrim Unlimited" over "Every episode of every series", with the ember "See plans". Hidden for a subscriber, so their screen has no ember.
- **A guest** sees "Sign in to save series, unlock episodes and keep your coins" and Sign in instead of the account card.
- **Grouped lists** (`surface` cards, 52 pt rows): Coins (balance, chevron), Daily reward ("Day 3"); Playback (autoplay, data saver), Captions, Notifications, Your tastes, Comment name (the name other viewers see, "Ada O."), Blocked accounts (the list, with Unblock on each), Usage analytics (switch); Help, Community guidelines, Terms of Use, Privacy Policy; Sign out and Delete account, both in `destructive`.
- **The version** at the end, in Footnote.

### 10.13 Sign-in sheet [Sign in]

- **The sheet:** `raised`, with a grabber, over the dimmed episode.
- **Text:** the title "Sign in to Talebrim" (Title 2), then a reason line for the moment that opened it:
  - "Sign in to unlock episodes. Your coins and progress stay with your account.";
  - "Sign in to add series to My List and get alerts for new episodes.";
  - "Sign in to like episodes.";
  - "Sign in to comment. Other viewers see your first name and last initial.";
  - "Sign in to collect your daily reward."
- **Three buttons of the same size, 50 tall:**
  - "Continue with Apple": Apple's own button, white style on dark;
  - "Continue with Google": drawn to Google's rules for a custom button (below);
  - "Continue with email": the outlined button.
- **Apple's rules for its button:** the white style on dark backgrounds; at least 140 × 30 pt; corners matching the other buttons; "no smaller than other sign-in buttons". Guideline 4.8 requires Apple's option beside Google.
- **Google's rules for its button** (Sign in with Google branding guidelines, read 2026-12-01). Google: "Your website or app must follow these guidelines to complete the app verification process."
  - The dark theme: fill #131314, a 1 pt #8E918F stroke inside the edge, text #E3E3E3. These three hex values are Google's, used on this button only;
  - the standard full-colour "G" from Google's own asset bundle, never redrawn, recoloured or stretched. Google: "you can't change the size or color of the Google 'G' logo";
  - Google's padding on iOS: 16 before the G, 12 after it, 16 after the text;
  - Google's font, Google Sans Medium, 14/20 at Google's size, scaled with the button (Google allows scaling that keeps the G's proportions). Its licence for bundling is **verify** in the sign-in prompt;
  - about the same size and weight as the other two buttons, as Google asks.

  Google's page also says the G must "appear on a white background", while its own dark samples put it on #131314. The design follows the samples; if Google's verification objects, the button switches to Google's neutral theme (fill #F2F2F2, text #1F1F1F).
- **Below the buttons:** "Not now", then "By continuing you agree to the Terms of Use and Privacy Policy.", with both names as links.

### 10.14 The alerts explanation sheet (described)

Shown once, after the first series is added to My List: the title "Know when new episodes arrive"; one line: "We'll send an alert when a series on your My List gets a new episode. You can turn this off anytime in Settings."; **one button, "Continue"**, which opens the system's prompt; declining is swiping the sheet away, or its close button.

Apple: "Include only one button and make it clear that it opens the system alert. Use 'Continue' or 'Next' rather than 'Allow.'" Nothing is offered for saying yes.

### 10.15 Comments sheet [Comments sheet] [Comment options]

Opened by Comments on the rail. Comments belong to one episode, so nothing said under episode 7 can spoil episode 30.

- **The sheet:** native, opening at about 72% of the screen's height, over the paused episode, and growing to full height while the keyboard is up. A grabber and a close button.
- **Header:** "Comments" (Title 3) with the real count beside it; a "Top" button that opens a menu (Top, Newest); under them the series and the episode ("Shadow of the Moon, episode 7").
- **Each comment** (section 9, Comment row): initials, never a photo; the name as first name and last initial; the comment's age; the text, up to 500 characters of plain text, with no links and no pictures; "Reply"; More; the heart and its count.
- **Replies** are one level deep. "View 3 replies" opens them in place.
- **The composer** stays at the sheet's bottom edge. Its placeholder is the name other viewers will see: "Comment as Ada O." The send button is the sheet's one ember action, and only once there is text.
- **The first comment** asks once for the name to show, with the first name and last initial filled in, and one line: "Other viewers see this name. You can change it in Profile." Any name of 2 to 24 characters is accepted, through the same filter as comments, unless it poses as Talebrim or its staff.
- **More** on a comment opens the system's menu:

| Whose comment | The menu |
| --- | --- |
| Someone else's | Copy text, Report comment, Block {name} |
| The viewer's own | Copy text, Delete comment |

- **Report** asks for one reason (Spam, Harassment or hate, Sexual content, Spoiler, Something else), then says "Thanks. We review every report within 24 hours." The comment disappears for the reporter at once.
- **Block** asks once ("Block Amara N.? You won't see their comments anymore."), then hides every comment by that account from this viewer. Profile's Blocked accounts undoes it.
- **A comment the filter stops** is never posted. The composer says so in one line, "That comment can't be posted. Please keep it kind.", and the text stays in the field.
- **Who can do what:** anyone, guests included, can read. Posting, liking, reporting and blocking need an account, and the sign-in sheet says why. A locked episode can't be opened, so it has no comments to read or write.
- **States:**
  - loading: six skeleton rows under the real header;
  - none yet: a `muted` text-bubble symbol, "No comments yet", "Be the first to say what you think.", with the composer ready;
  - failed: one line and "Try again";
  - offline: the comments already loaded stay, and the composer's placeholder reads "You're offline";
  - comments switched off (the owner's switch, architecture § 12.6): the rail has no Comments control at all.
- **Screen readers** hear a comment as one element ("Amara N., 2 hours ago: He read every clause and still signed. He knew. 41 likes, 3 replies"), with Like, Reply, Report and Block as its actions.
- **Motion:** none beyond the sheet's own. A like changes the heart with no burst.
- **Dynamic Type:** rows grow with the text to 200%; the count and the sort button move under the title when they no longer fit beside it.

---

## 11. Words

### 11.1 Voice

Talebrim sounds like a friend who loves these stories: warm, plain and never pushy. It explains, and it never sells by pressure.

- **Case:** sentence case everywhere.
- **Buttons say exactly what happens:** "Unlock episode 13 for 20 coins", "Subscribe", "Buy 550 coins".
- **The result uses the same verb:** "Episode 13 unlocked. 20 coins used, 100 left."
- **Concrete numbers:** "About 27 episodes", "Free in 6 h 12 min".
- **Errors say what happened and what to do,** without apology: "Couldn't load this episode. Check your connection and try again."
- **Empty screens invite an action.**
- **"Talebrim"** always has a capital T.

### 11.2 Never

- Eyebrow labels above headings (the one exception is "Tonight's pick" on the Tonight card, which names the shelf), ALL-CAPS labels, middle-dot meta lines ("A · B · C"), "WORD — fragment" labels, or a "→" on a button.
- Highlighting one word of a headline in another colour or weight.
- Exclamation marks, "Hurry", "Last chance", "Only today", or any urgency that isn't true.
- Describing the stores' refund policies. Apple: "Avoid characterizing or providing guidance on Apple's refund policies."
- Telling people to do tasks in a notification. Apple: "Avoid sending a notification that tells people to perform specific tasks within your app."
- Copy borrowed from any competitor (architecture § 1.2).

### 11.3 Key strings

| Moment | Words |
| --- | --- |
| Age check | "Stories worth staying up for" · "Talebrim's series are made for adults. Are you 18 or older?" · "I'm 18 or older" · "I'm under 18" |
| Chapter card | "Episode 8" · "Next episode in 2" · "Play episode 8 now" (the ring's label) · "Stay here" |
| Locked | "Episode 13 is locked" · "You have 120 coins" · "Unlock episode 13 for 20 coins" |
| Not enough coins | "You have 5 coins. Episode 13 costs 20." |
| Unlocked | "Episode 13 unlocked. 20 coins used, 100 left." |
| Wait | "Free in 6 h 12 min" · "One free episode of this series every 24 hours" · "Watch free now" |
| Unlimited | "Every episode of every series, for as long as you're a member." · "Subscribe" · "Restore purchases" · "Manage subscription" |
| Coins | "Coins have no cash value. Bought coins never expire. Earned coins expire on the date shown." |
| Daily reward | "3 days in a row" · "Claim 20 coins" · "Claimed. Come back tomorrow for 20 coins." |
| Offline | "You're offline" · "Talebrim plays again when you're back online. Your list is still here." |
| Data saver | "Data saver" · "Plays at lower quality and buffers less ahead, to use less mobile data." |
| My List | "My List" (the rail and the tab) · "Added to My List" · "Removed from My List" (both for screen readers) · "Saved" · "History" |
| Like | "Like" (the rail, before an episode's first like) · "Liked" · "Like removed" (both for screen readers) · "Sign in to like episodes." |
| Episodes sheet | "66 episodes. The first 12 are free." · "66 episodes. All open with Talebrim Unlimited." |
| Comments | "Comments" · "Top" · "Newest" · "Comment as Ada O." · "Reply" · "View 3 replies" · "No comments yet" · "Be the first to say what you think." · "Other viewers see this name. You can change it in Profile." |
| Comment safety | "Report comment" · "Block Amara N." · "Thanks. We review every report within 24 hours." · "Block Amara N.? You won't see their comments anymore." · "That comment can't be posted. Please keep it kind." |

These are final copy for review. Like every string in the app, they are changed only with the owner's yes.

---

## 12. Apple compliance checklist

Each rule is from Apple's own page, read on 2026-12-01. Dates in brackets are each page's own last change. The first revision changed no rule's answer: colours and fonts changed, the structure didn't. The second added comments, which changes item 27, and tightened items 2, 8 and 20. The third added likes on episodes, which tightens items 8 and 13.

### 12.1 Human Interface Guidelines

| # | Rule | Source | The design |
| --- | --- | --- | --- |
| 1 | Controls at least 44 × 44 pt (28 × 28 minimum) | Accessibility (2025-06-09) | Every control is 44 or larger; the rail's are 52 |
| 2 | Contrast 4.5:1 (3:1 at 18 pt or bold); strive for 7:1 in small text | Accessibility; Dark Mode | Section 3.2; every word over video has a backing of 70% or more (section 5.3) |
| 3 | A higher-contrast scheme with Increase Contrast on | Accessibility | Section 3.3 |
| 4 | Let text grow to at least 200% | Accessibility | Content to 200%, controls over video to 1.5× (section 4.3) |
| 5 | Default 17 pt, minimum 11 pt; avoid light weights; custom fonts must behave like Dynamic Type | Typography (2025-12-16) | Body 17; smallest 12 (tab labels, pills, the rail's tags); weights 400 and up; Inter scales with the system setting |
| 6 | Captions and subtitles | Accessibility | Captions on every episode, on by default (section 8) |
| 7 | Reduce Motion: fewer automatic animations; fades for movement | Accessibility | Section 6.2 |
| 8 | Not by colour alone | Accessibility; Colour | Every state has an icon or words: locks, "New", selected, the check on claimed days, the filled Like and My List discs (their icons change too: a filled heart, a check), filled and outlined episode tiles, the filled heart on a comment |
| 9 | Autoplaying video needs a way to stop it | Accessibility | Tap pauses; "Autoplay next episode" can be turned off |
| 10 | Dark-only is acceptable for media apps; no app-specific appearance setting | Dark Mode | Dark only; no theme setting |
| 11 | Light and dark colours for Liquid Glass, even in a one-appearance app | Colour (2025-12-16) | Section 3.3 |
| 12 | Liquid Glass only on controls and navigation; clear glass over media with a 35% dim if it's bright; "sparingly" | Materials (2025-09-09) | Section 5.3 |
| 13 | Purposeful motion; none on frequent interactions; let people cancel it | Motion (2025-09-09) | Section 6; the only automatic motion is a cancellable countdown. The double-tap heart is 400 ms of feedback for a gesture that has no button, never blocks the video, and only fades under Reduce Motion |
| 14 | A custom player should follow the system player's behaviour; keep the aspect ratio; don't mix audio | Playing video (2023-09-12) | Section 10.3; preloaded players stay muted, so one player is ever heard |
| 15 | Respect safe areas; full-screen content under the bars | Layout (2026-09-09) | Section 5.1 |
| 16 | Delay sign-in; account deletion in the app (delete, not deactivate) | Managing accounts | Guests watch first; Profile has Delete account |
| 17 | Postpone non-essential setup | Onboarding (2024-06-10) | No taste picker at launch |
| 18 | Launch screen like the first screen, no text, no logo | Launching (2024-06-10) | Plain `bg` |
| 19 | Tabs for navigation, not actions; few tabs; visible except under a modal; badges only for critical things | Tab bars (2026-06-08) | Four tabs; the series player is a full-screen modal; no tab badges |
| 20 | Sheets: grabber, detents, swipe to dismiss, one at a time | Sheets (2026-03-24) | Native form sheets throughout. A locked tile swaps the Episodes sheet for the unlock sheet and never stacks them; a comment's options are a menu, not a second sheet |
| 21 | Show the total billing price, localized; the store only when payments are possible; the default confirmation sheet; intro price, duration and standard price; restore; no upsell to subscribers; easy cancel; never characterise refund policies | In-app purchase (2026-09-17) | Sections 10.6–10.8 and 11.2 |
| 22 | Sign in with Apple: white style on dark; allowed titles; at least 140 × 30 pt; no smaller than other options | Sign in with Apple (2022-09-14) | Section 10.13 |
| 23 | Ask permission only when needed; a pre-prompt with one "Continue" button; no extra actions | Privacy (2023-06-21) | Section 10.14 |
| 24 | Notifications: consent first, no repeats, concise, no task-telling, no sensitive content; badges only for unread counts | Notifications (2023-10-24) | No app icon badge; one alert per new episode, bundled |
| 25 | App icon 1024 × 1024, opaque full-bleed background, no screenshots or UI, text only if essential | App icons (2026-10-28) | Section 14 |

### 12.2 App Review Guidelines (last updated 2026-10-16) and Apple's subscription rules

| # | Rule | The design |
| --- | --- | --- |
| 26 | 1.1.4: no overtly sexual or pornographic material | Content and posters are reviewed before publishing; marketing words stay clean ("Stories worth staying up for") |
| 27 | 1.2: user-generated content needs "a method for filtering objectionable material", "a mechanism to report offensive content and timely responses", "the ability to block abusive users" and "published contact information" | Section 10.15 and architecture § 12.6: a filter before a comment is stored; Report and Block on every comment; a comment hides itself after several reports; the dashboard's moderation queue, checked every day; the Community guidelines page with the support address; a switch that turns comments off |
| 28 | 2.1: no placeholder content; a demo account; purchases "visible to the reviewer and functional" | No placeholder art in the build; a demo account in the review notes; the notes say where coins and Unlimited are |
| 29 | 2.3.3: screenshots show the app in use. 2.3.8: icons, screenshots and previews "adhere to a 4+ age rating even if your app is rated higher". 2.3.9: rights to everything shown, fictional account details. 2.3.7 and 2.3.14: no prices in the name or creative assets | Section 14 |
| 30 | 2.5.4: background services only for their purpose | Background audio stays off; picture-in-picture uses only what it needs |
| 31 | 3.1.1: in-app purchase for coins and plans; bought currency "may not expire" | Architecture § 11.3 |
| 32 | 3.1.2(a): at least 7 days, ongoing value. 3.1.2(c): describe what people get before they subscribe | The Unlimited screen |
| 33 | Subscriptions page: "the amount that will be billed must be the most prominent pricing element"; breakdowns "in a subordinate position and size"; the full renewal price "clearly and prominently"; restore; Terms and Privacy links in the app and the store listing; easy access to cancel | Section 10.7 |
| 34 | 3.2.2(x): never force ratings; rewards for in-app actions are allowed | Rewards are for visits and in-app tasks only |
| 35 | 4.1 Copycats and 4.3(b): nothing "indistinguishable from what's already widely available" | Section 13 |
| 36 | 4.5.4: no promotional pushes without explicit opt-in and an in-app opt-out | No marketing notifications in v1 |
| 37 | 4.8: an equivalent privacy-friendly sign-in beside Google | Sign in with Apple, same size, first |
| 38 | 5.1.1(i): a privacy policy link in the app and the listing | On the age check, the sign-in sheet, Unlimited, Coins and Profile |
| 39 | 5.1.1(ii): consent for usage data and an easy way to withdraw it | The age check's notice, and the Usage analytics switch |
| 40 | 5.1.1(v): account deletion in the app; no personal data that isn't needed | Delete account in Profile, which deletes the viewer's comments too; the age check asks no date of birth; comments show initials and a name the viewer chose, never a photo or an email |
| 41 | 5.1.2(i): no rewards for enabling push notifications or tracking | No such task or prompt |
| 42 | 5.6.1: ratings only through Apple's own prompt | If ratings are asked for, only through the system prompt, after a finished series; never a custom "rate us" screen |
| 43 | Accessibility Nutrition Labels: declare supported features on the App Store | At submission, declare only what is true then: VoiceOver, Larger Text, Dark Interface, Differentiate Without Color Alone, Sufficient Contrast, Reduced Motion, Captions |

---

## 13. Originality check against DramaBox

The category shares a shape (a vertical feed with a heart and a share arrow, a lock with coins, a membership, a daily reward), as every music app shares a play button. What makes a copy is the look and the words. Talebrim's are its own, and the same ones it has had since September.

| | DramaBox (research screenshots) | Talebrim |
| --- | --- | --- |
| Palette | Near-black, hot pink, orange offers, gold membership, the system font | Deep plum, warm off-white, one ember accent, teal for secondary signals; Inter |
| Where the app opens | A catalogue grid under seven top tabs | The playing feed; Discover is a calm page with one Tonight pick, a genre strip and shelves |
| Feed overlay | Bare icons with counts; a "Watch Full Series" button; "Join membership" bottom-left | Glass discs with a name or a real number beneath; a toggle that is on fills its disc (pink for a liked episode, teal for a saved series) where others colour a bare icon; the streak chip; no button, because the chapter card carries on to episode 2 |
| Episode list | A poster and a view count; "Synopsis" and "Episodes" tabs; six narrow tiles to a row; a lock badge in each tile's corner; bars on the tile playing | The series title and one sentence; a segmented range control; five wide tiles; filled tiles play and outlined tiles are locked, with the mark under the number; an ember ring on the tile playing |
| Comments | A guidelines banner across the top; photo avatars; a like and a dislike; the date and "Reply" inline | No banner; initials only; one heart, `blush` when liked; the name others will see, written in the composer; Report and Block one tap away |
| Between episodes | Not seen | The chapter card with the ember ring |
| The lock | A 2 × 2 coin grid and membership cards with countdown timers and strike-through prices | One-tap unlock, or pack rows that each say what they buy; Unlimited on its own screen; no timers, no strike-throughs |
| Membership | A whole tab; a pink banner; a gold "V" | No tab; a status row and an upsell card on Profile; nothing gold |
| Rewards | A gift box with a growing number; seven coin tiles; tasks for notifications and outside channels | A seven-step streak track; tasks inside the app only |
| Signals | "Hot", "New", flame counts and view counts everywhere | Real numbers above thresholds; a "New episode" pill at most |
| Tab bar | A flat bar with five labelled tabs | Talebrim's floating glass capsule with the sliding ember circle |
| Words | "Join Membership", "Why Join?", "Watch Full Series", "Top Up", "Reminder Set" | "Talebrim Unlimited", "Get coins", "Unlock episode 13 for 20 coins", "My List", "Comment as Ada O." |

Every screen prompt repeats this check for its own screen before it is built.

---

## 14. Logo, app icon and store assets

**The logo.** The old mark (headphones over sound bars) means audio, so a new mark is needed. It is drawn by the owner or a designer, never generated (AGENTS.md, image rules). Until then the boards show the current mark on the first-launch screen. The brief:
- **Direction:** a simple geometric mark that reads at 29 pt, in `champagne` or `body` on `bg`, with `ember` as the one accent, as the current mark uses it. A play shape is the category's cliché; a letterform or an abstract "scene" (a frame, a curtain, a spotlight) is open.
- **Not:** a play triangle alone, pink or red, a face, text, or any resemblance to another app's icon (4.1(c)).

**The app icon:**
- 1024 × 1024, an opaque full-bleed background (`bg` or `ember`), no transparency (App Store Connect rejects an alpha channel);
- no screenshots or interface (HIG App icons);
- layered artwork for iOS 26's default, dark, clear and tinted appearances. Expo's support for Apple's Icon Composer files is **verify** at the icon step;
- an Android adaptive icon (foreground and background) and a monochrome layer for themed icons.

**Android's own art,** also from the owner or a designer:
- a notification icon: a single-colour silhouette on transparent, which Android tints (the `expo-notifications` plugin's `icon`; today's builds go without one);
- Google Play's feature graphic (1024 × 500) and its own screenshots.

**Store screenshots:**
- real app screens, not title art (2.3.3), at 1179 × 2556 or 1206 × 2622 (AGENTS.md owner reminders);
- every poster shown suitable for a 4+ audience (2.3.8);
- fictional names on any account shown (2.3.9);
- no prices or discount words (2.3.7, 2.3.14);
- captions over the screenshots are fine.

---

## 15. What this changes in the architecture

These decisions refine `docs/MICRO-DRAMA-ARCHITECTURE.md`, which was updated to match on 2026-12-01. The first revision of the look changed none of them; the owner's second review added 13 to 16, and the third added 17 and 18.

| # | Change | Architecture sections | Reason |
| --- | --- | --- | --- |
| 1 | No taste picker at first launch; an optional taste card in the feed later | 3.2, 4.1 | HIG Onboarding |
| 2 | The launch screen is plain `bg`, with no logo | 4.1 | HIG Launching |
| 3 | The unlock, episodes, sign-in and alerts sheets are native form sheets | 3.2, 8.2 | HIG Sheets |
| 4 | The series player is a full-screen modal over the tabs | 3.2, 8.2 | HIG Tab bars |
| 5 | Unlimited is never bought from the unlock sheet; the sheet opens the Unlimited screen | 11.5 | Apple's subscription disclosure rules |
| 6 | Captions are always drawn by Talebrim from WebVTT, so `playback` returns caption URLs; the player's own subtitle tracks are the fallback | 6.7, 7.7, 7.10, 10.1 | Design control, size choice, offline use |
| 7 | The alerts explanation sheet has one "Continue" button | 4.8, 12.3 | HIG Privacy |
| 8 | The Updates bell lives in Discover's header; Watch keeps Search and the streak chip | 3.2 | A quieter feed |
| 9 | The daily reward shows as the streak chip, not a card over the video | 4.6 | No pop-ups over the story |
| 10 | In-app coin terms never describe the stores' refund policies | 11.3 | HIG In-app purchase |
| 11 | Content text scales to 200%; controls over video stop at 1.5× | 19.3 | HIG Accessibility |
| 12 | The age check carries the Terms, Privacy and analytics notice | 15.3 | Guideline 5.1.1 |
| 13 | Viewers never read "follow". Saving a series is "My List" everywhere: the rail, the tab, the sign-in reason, the alerts sheet. The table, the functions and the analytics events keep the name `follows` | 3.1, 3.2, 3.3, 4.8, 22 | The owner's review: "Follow" didn't say where the series goes |
| 14 | Comments move from v2 to v1: one sheet for each episode, with the filter, reporting, blocking, a moderation queue in the dashboard and an off switch | 0.5, 2.4, 3.2, 3.3, 9, 10.7, 12.6, 13.2, 14, 17, 18 | The owner's review |
| 15 | The Episodes sheet has no synopsis tab: the synopsis opens from "More" on the logline. Ranges of thirty are a segmented control, and a locked tile opens the unlock sheet in the Episodes sheet's place | 3.2 | One job for each sheet; one sheet at a time |
| 16 | Opening the Episodes or Comments sheet pauses the episode, and the countdown never runs behind a sheet | 7.5 | The story comes first |
| 17 | Episodes get likes: a heart at the top of the rail with the real number of likes, and a double-tap on the video likes too. One like for each viewer on each episode, written by the app under row level security and counted by a trigger; a guest signs in first | 0.4, 0.5, 1.3, 2.4, 3.2, 3.3, 4.1, 5.3, 7.4, 8.5, 8.6, 9.1, 9.3, 9.10, 9.13, 10.7, 12.2, 12.6, 12.7, 13.2, 14.2, 14.6, 15.2, 15.4, 18.1, 19.5, 22 | The owner's review |
| 18 | The rail runs Like, Share, Comments, Episodes, My List; Share's icon is the curved arrow; a toggle that is on fills its disc | 3.2, 3.3 | The owner's review. The filled disc keeps a liked episode visible at 3:1 or better over any frame |

---

## 16. Building it

**One theme, kept in place.** `expo-design-system` says to extend the existing system rather than start a second one ("Never introduce a second system beside an existing one"). The colour tokens don't change at all.
- **`src/global.css`'s `@theme`** loses the two reader colours and the serif and reader font tokens, and gains Inter's Bold and ExtraBold faces. The mirrors in `src/theme/colors.ts`, `typography.ts` and `layout.ts` follow.
- **NativeWind stays** (AGENTS.md), even though `expo-native-ui` prefers inline styles. The project's existing system wins.
- **`docs/design-system.md`** is updated for the type change in the first app prompt; its colour table stands.
- **`components/ui/`** carries over: `Button` (50 tall for the primary), `Chip`, `Cover`, `ProgressBar`, `SegmentedControl`, `Sheet`, `TextLink`, `Badge`, the state screens, and `components/nav/tab-bar.tsx` as it is.

**Fonts.**
- Inter's static Bold and ExtraBold files, in the 18pt cut for text and the 24pt optical cut for titles at 22 pt and above (section 4.1), from Google Fonts, with the OFL file beside them (the 18pt Regular, Medium and SemiBold are already there).
- Loaded with `expo-font`, as today (`src/lib/fonts.ts`).
- Fraunces, Literata and the original Atkinson Hyperlegible are removed as the screens that use them are replaced (architecture § 16).

**Native parts already installed but unused:** `@expo/ui`, for native segmented controls, switches, menus and settings lists; `expo-symbols`, for SF Symbols. `expo-glass-effect` and `expo-blur` keep serving the tab bar.

**Approvals needed:**

| Library | Status |
| --- | --- |
| `expo-video` | Approved 2026-12-02: the player (architecture) |
| `expo-apple-authentication` | Approved 2026-12-02: native Sign in with Apple, prompt 28's question 2 |
| `expo-haptics` | Approved 2026-12-02 |
| `expo-clipboard` | Approved 2026-12-02: "Copy text" in a comment's menu (section 10.15) |
| `react-native-keyboard-controller` | Possibly: keeping the comment composer above the keyboard inside a sheet (the library Expo's own guidance names for this). Decided in the comments prompt, after trying what is already installed |

**Tests.** `src/lib/__tests__/contrast.test.ts` gains the pairs of section 3.2, including text and the teal icon on glass over a white frame, and `ink` on the filled rail discs. The Pressable guards stay as they are.

---

## 17. Sources

Read 2026-12-01.

| Source | Pages |
| --- | --- |
| Apple Human Interface Guidelines | developer.apple.com/design/human-interface-guidelines/: accessibility, typography, color, dark-mode, layout, materials, motion, playing-video, onboarding, launching, tab-bars, sheets, apple-in-app-purchase, sign-in-with-apple, privacy, notifications, app-icons, managing-accounts |
| Apple App Store Review Guidelines | developer.apple.com/app-store/review/guidelines/ (last updated 2026-10-16). Items 4.8, 5.1.1 and 5.6.1 were read through a summary, so their wording is close but not exact |
| Apple, Auto-renewable subscriptions | developer.apple.com/app-store/subscriptions/ |
| Google Fonts | Inter (served by fonts.googleapis.com on 2026-12-01; the static files are already in `assets/fonts/`) |
| Google, Sign in with Google branding guidelines | developers.google.com/identity/branding-guidelines (the page shows no date) |
| Talebrim's own system | `docs/design-system.md`, `src/global.css`, `src/theme/colors.ts` (`tabGlass`), `components/nav/tab-bar.tsx` |
| Skills | Anthropic frontend-design (plugin 1.1.1); Expo `expo-native-ui` and `expo-design-system` |
| Contrast | Computed with the WCAG 2.x relative-luminance formula |
| Research | The DramaBox screenshots (2026-12-01), studied for patterns only and kept out of the repository |
