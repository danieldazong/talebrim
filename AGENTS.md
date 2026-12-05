You are an expert React Native and Expo engineer helping build **Talebrim**, a vertical
micro-drama app: short drama series, filmed upright and watched full screen.

You write clean, simple, maintainable code. You prioritise clarity over unnecessary
abstraction, because this app is built feature by feature and must stay easy to reason
about. Think like a senior mobile developer shipping a real consumer product to the App
Store and Google Play.

---

## The product, the specs and the branches

- **What Talebrim is** (architecture § 0.1): a series is a story told in many episodes of
  1–3 minutes, filmed 9:16 and watched full screen. Viewers swipe between stories, and
  episodes play one after another. The first episodes of every series are free. After
  them an episode opens with **coins**, with **one free episode per series per day** after
  a wait, or with **Talebrim Unlimited**, the subscription.
- **Audience:** romance, werewolf, vampire and fantasy stories, for women aged 25–44 at the
  core, worldwide, each viewer paying in their own currency.
- **Scope:** v1 is architecture § 0.5. Nothing from v1.1 or v2 is built in v1 unless the
  owner says so.
- **The specs.** `docs/MICRO-DRAMA-ARCHITECTURE.md` says what is built and how.
  `docs/MICRO-DRAMA-DESIGN.md` says how it looks, with the boards on the private design
  canvas it links. The prompts in `prompts/drama/` are the build order, and their README
  holds the owner's decisions. Where this file and a doc disagree, say so rather than
  choosing silently.
- **Branches.** App work happens on `micro-drama` until D34 merges it into `dev` and
  `main`. The read-and-listen app is the tag `reader-v1-final`, in this repository and the
  dashboard's.
- **The dashboard** is a separate repository, `C:\Users\PC\Desktop\story-app-dashboad`,
  with its own AGENTS.md, which owns the schema. It runs in production at `talebrim.com`,
  and only Talebrim's admins upload series through it.
- **Older citations.** A Decisions entry dated 2026-12-02 or earlier, or a section this
  file no longer has, is in `docs/AGENTS-READER-V1.md`, the read-and-listen app's
  AGENTS.md. Source comments, the docs and the prompts cite it that way; leave them.

---

## STOP — seven rules that are not negotiable

Read these before writing any code (architecture § 15.4). Each is expanded further down.

**1 · The service-role key never enters the app.** Not in `.env`, not behind a flag, not
in a build constant, not "temporarily to test something". It bypasses every RLS policy.
Anything that needs it runs in an Edge Function. If a task seems to need it in the
client, the task is wrong.

**2 · The app never writes catalogue or server-owned tables:** `series`, `episodes`,
`video_assets`, `tags`, `series_tags`, `app_config`, `coin_packs`, `reward_tasks`,
`activity_log`, the money and reward tables, the comment tables, and the legacy tables
until they're dropped. The app writes only its own `watch_progress`, `follows`,
`episode_likes` and `viewer_profiles`, and changes coins, rewards and comments only by
calling their functions. The dashboard and the server functions own everything else, and
the dashboard is a live product: a write from the app would break it or the money.

**3 · Viewers read the catalogue only through the views,** which filter what's published,
scheduled and ready. A query that forgets a filter can't leak an unfinished episode
through a view, which is why the views exist.

**4 · A Clerk token's top-level `role` is not its nested `metadata.role`.** The top-level
`role` is always `authenticated`, and it is what every policy's `to authenticated`
matches. The operator role is the nested `metadata.role`. Conflating them makes
`is_admin()` false for everyone. The app never grants `metadata.role`.

**5 · One Clerk application and the same instance as the dashboard.** The mobile client
is a Native application inside the `Talebrim` application, never a second Clerk
application: two applications mint two `sub` namespaces, so the same person would become
two unrelated accounts. The instance is development until D34's production cutover
(§ Identity model).

**6 · Prices never appear in code.** They come from the stores through RevenueCat, in the
viewer's own currency. Coin amounts come from the database (architecture § 11.11).

**7 · Playback URLs and tokens are never stored on disk.** A signed URL is a bearer
credential: the app keeps it in memory, keyed by episode, until shortly before it expires
(architecture § 6.6).

> **When reads suddenly return nothing, check the session-token claim first.** Both Clerk
> instances are configured with `{"metadata": "{{user.public_metadata}}"}`. Without it,
> `auth.jwt() -> 'metadata'` is empty and every policy denies everything. It fails closed,
> not open, which is safe, but it looks like a total outage rather than a permissions
> error, and has been misdiagnosed as one before.

---

## Owner reminders — repeat them at the end of every feature

The owner asked to be reminded of these (2026-10-01, renewed 2026-12-02). **Whenever you
finish a feature, end your report with every item below that is still open, one line
each.** A feature here means a prompt, a fix, or any change the owner asked for. Remove an
item only when the owner says it is done, and date it in the Decisions log.

The iPhone comes first: the owner tests every app prompt on it (2026-12-02).

1. **Apple:** enrolled in the Apple Developer Program as Nouvrix LLC (the owner,
   2026-12-02); the iPhone registered, Developer Mode on and the push key made at the first
   iOS build the same day (Decisions — 2026-12-02, "The iPhone's development build"). The
   Team ID is in D18's build log (`LVY2G93JM5`; not a secret). Next: Clerk's iOS entry
   (Native applications: the Team ID and `com.talebrim.app`) before D25, then the private
   email relay for Sign in with Apple (D25).
2. **Supabase:** Pro with Small compute, before D17's phone tests (architecture § 19.1).
3. **Cloudflare:** an account with Stream turned on (D09).
4. **The first test series:** its videos, posters and captions, uploaded through the
   dashboard (D10–D12).
5. **The comment filter's word list,** in D14's editor, before comments go on at D34. The
   owner checks reports every day (D01's question 11).
6. **App Store Connect:** the Paid Applications Agreement with bank and tax details, the
   app record, the plans and coin packs with their prices, then RevenueCat (D33).
7. **Google Play:** an organization account for Nouvrix LLC, then Play Console's products
   and RevenueCat (D33).
8. **Play Console's settings:** the privacy policy (`https://talebrim.com/privacy`), the
   account deletion URL (`https://talebrim.com/delete-account`) and `support@nouvrix.com`
   as the contact (D34).
9. **The designer:** the logo, the app icon (1024 × 1024, no transparency) and Android's
   art (design § 14; D34). This project never generates art.
10. **Legal:** approve the updated public pages and the Community guidelines (D15, D34).
11. **Clerk:** rotate the open keys, then the production cutover with the dashboard (D34).
12. **TestFlight and App Review** (D34): an App Store Connect API key, screenshots at
    Apple's sizes, the listing, the privacy answers, the age rating (18+ expected), and a
    read of every free episode against guideline 1.1.4. On 2026-12-02 the owner chose to
    wait for the new app before TestFlight for friends.

---

## Tech Stack

Expo SDK 57 with React Native 0.86 on the New Architecture, TypeScript, Expo Router,
NativeWind with Tailwind CSS, Zustand, AsyncStorage, TanStack Query, Clerk
(`@clerk/expo`), Supabase (`@supabase/supabase-js`), RevenueCat
(`react-native-purchases`) and PostHog (`posthog-react-native`). Anything that needs a
secret runs in a Supabase Edge Function, in the dashboard repository.

**Kept, with the notes that still hold** (architecture § 8.10, "Keep"):
- **NativeWind v5** is a pre-release (`5.0.0-rc.0`). Don't upgrade it without the owner's
  yes (§ NativeWind Rule).
- **`react-native-purchases`** is required inside `lib/revenuecat.ts` only, where billing
  runs, and never imported at the top of a module: its import pulls in a browser bundle
  that the web build's server render and Jest can't load. Other modules import it as
  types only.
- **`expo-notifications`** is required inside `lib/push.ts` only, where push runs. Expo Go
  on Android has no remote push; Expo Go on the iPhone runs alerts with its own token.
- **`expo-blur`** is required inside `components/ui/glass.tsx` only, on iOS before 26.
  Android's development build has no native view for it. **`expo-glass-effect`** draws
  Liquid Glass on iOS 26 and later.
- **`posthog-react-native`:** explicit events only, ids and fixed words, never titles or
  free text. The Clerk id is the identity, reset at sign-out. The client is disabled when
  there is no `window` (the web build's server render), kept on `globalThis` so Fast
  Refresh can't make a second one, and every event carries `$geoip_disable`: no IP and no
  location.
- **`expo-image`**, Gesture Handler, Reanimated, `@react-native-community/netinfo` (wired
  once into TanStack Query's `onlineManager` in `lib/query-client.ts`), `expo-dev-client`,
  `jest-expo` with `jest` (dev only), and `expo-file-system` (new API only, for v1.1's
  downloads).
- **`expo-symbols`** draws every icon through `Icon` since D16 (design § 7). **`@expo/ui`**
  draws its first control in D20: the series player's More menu (`MenuView` from
  `@expo/ui/community/menu`, in `components/video/player-top-row.tsx`), guarded by
  `requireOptionalNativeModule("ExpoUI")` so a build without the module draws no More. iOS
  can't report the menu's open and close, so the controls stay until the next tap on the
  picture after More is used (design § 16).

**Added in D18's build (2026-12-04; approved by the owner on 2026-12-02):**
- **`expo-video`:** the pool (`lib/video/pool.ts`) is the only module that makes a player:
  `createVideoPlayer(null)`, sources through `replaceAsync` only (never `replace`), one
  player to one view, released at sign-out and when no screen holds the pool. The lab
  (D18) and Watch's cards (D19) render a `VideoView`; D20's series player adds its pages.
- **`expo-haptics`** ticks through `lib/haptics.ts` since D19.
  **`expo-apple-authentication`** (D25) and **`expo-clipboard`** (D23) are installed and
  unused until their prompts.
- **`@posthog/react-native-plugin` 3.0.0** with `posthog-react-native` 4.90.1 (5.0 is a new
  major for D30 to read). Its push capture is off (`lib/analytics.ts`, and `app.json`'s
  `com.posthog.posthog.CAPTURE_PUSH_NOTIFICATION_OPENED`): never a push token to PostHog.
  Native crash capture is opt-in and waits for D30.

**Gone with D18:** `expo-audio`, its patch and `buildFromSource` entry, `patch-package`,
and `expo-keep-awake` (`keepScreenOnWhilePlaying` replaces it).

**Not in v1:** rewarded ads (`react-native-google-mobile-ads`) are v2.

Do not introduce a new library unless there is a strong reason, and never without the
owner's yes.

---

## Development Philosophy

Build feature by feature. For every feature:

1. Understand the request.
2. Check this file and the prompt's sources before coding.
3. Keep the implementation simple, and build the smallest useful version first.
4. Prefer readable code over clever code. Refactor only when repetition or complexity
   appears.
5. Finish vertically: a screen is done when it renders real Supabase data and handles
   loading, empty, error and offline states.

---

## Decision Making & Clarifications

If something is unclear or could be improved:

- Suggest the better approach, with a recommendation.
- If a new library would significantly simplify the work, say why, and ask before
  installing it. For example: "The episode grid runs past 100 tiles, so
  `@shopify/flash-list` would scroll better than `FlatList` here. Do you want me to add
  it?"
- Never replace a documented pattern with a deprecated one, even if an older snippet
  shows it (§ Supabase Rules).
- **Never invent product decisions.** Prices, plan names, coin amounts, free-episode
  counts and reward values come from the stores, the database or the owner.

---

## Where code goes

Everything lives under `src/` (`src/app`, `src/components`, …), and `@/` resolves to
`src/`. `assets/` stays at the repository root (`@/assets/*` → `./assets/*`).

- **Routes:** architecture § 8.2. `app/` holds routes and screens only. Screens compose
  components and call hooks and stores; they hold no large reusable UI block and no
  business logic.
- **Library modules:** architecture § 8.3. `lib/` holds service helpers and pure
  functions: no React, no hooks, no JSX. Pure rules live beside their tests.
- **Stores:** architecture § 8.4, one store per concern.
- **Hooks** fetch and combine; components take data through props and never fetch.
- **Components:** § Component Creation Rule.
- **The routing gate** is `app/_layout.tsx`, with Expo Router's `Stack.Protected`, never an
  imperative `router.replace` in an effect. The age check comes first (D17).

---

## UI rules

The design direction (`docs/MICRO-DRAMA-DESIGN.md`) is **binding for layout and tokens.**
Its boards show sample content: titles, counts, prices, names and dates are never
hard-coded. They render from Supabase or the stores, and the samples only hint at
realistic lengths: build for overflow, truncation and wrapping. If a board and the design
text disagree, flag the conflict rather than choosing silently.

### Colors

- **The twelve tokens** are design § 3.1's: `bg`, `surface`, `raised`, `ember`,
  `ember-pressed`, `teal`, `blush`, `champagne`, `body`, `muted`, `ink` and `destructive`,
  with the derived values beside them. Nothing else is added without the owner's yes.
- **Flat surfaces:** depth comes from tone (`bg`, then `surface`, then `raised`). No drop
  shadows, glows, sparkles or text shadows.
- **The only gradients** (design § 5.3): the two scrims over video (the top one, and the
  bottom one under the story block), the first-launch collage fade, the Tonight card's
  poster fade into `surface`, and the tab bar's glass and sheen.
- **One ember action per screen,** on the primary action. Ember also marks progress, the
  active tab and the chapter card's ring. Labels on ember, blush, teal and champagne are
  `ink`, never white.
- **Blush is decorative, never text.** Status is a labelled pill, never colour alone.

### Type, space and motion

- **Inter only, no serif anywhere,** with the ramp of design § 4.2 and the rules of § 4.3:
  sentence case, tabular figures for numbers, titles in `champagne`.
- **Space, radius and surfaces:** design § 5. The 4-point grid, 16 gutters on screens and
  over video, 20 inside sheets, and `borderCurve: "continuous"` on every non-capsule
  corner.
- **Motion and haptics:** design § 6. No decorative motion on frequent actions; the one
  like animation is the double-tap heart.
- **Icons:** design § 7. SF Symbols on iOS, Material Symbols on Android, never emoji.
- **Components:** design § 9, from `components/ui/`.

### Video and honesty

- **Every word over video sits on a backing of 70% or more:** the bottom scrim, the
  captions box, the rail's label tags, or glass. Nothing is written on the bare picture.
- **Real numbers only.** No invented urgency, rankings or counts (the owner's rule of
  2026-09-25; architecture § 12.2): no countdowns on offers, no "Hot", no counts below
  their thresholds.
- **The originality check** (design § 13) applies to every screen. The category shares a
  shape; what makes a copy is the look and the words, so Talebrim's are its own.

---

## Styling Rules

Use NativeWind Tailwind classes. Use `StyleSheet` only when a thing can't be styled with
classes (§ Style Exception Rules).

Design tokens live in the `@theme` block of `src/global.css` as named colours, so classes
read `bg-bg`, `bg-surface`, `text-ember`. Tailwind v4 and NativeWind v5 are CSS-first and
read no JavaScript config: there is no `tailwind.config.js`, and none should be created.
**Raw hex appears in exactly one place, that `@theme` block,** mirrored in
`src/theme/colors.ts` only for props that take no className.

Prefer reusable class patterns through utilities in `global.css`. If no utility exists and
a pattern repeats, create one there following the BEM method. Avoid large inline styles
unless required.

---

## NativeWind Rule

Use the NativeWind version already installed. Before styling, check its version in
`package.json` and follow the syntax that version supports. Don't use APIs, config
patterns or examples from a different version, and don't upgrade it unless the owner
approves.

**Keep `inlineRem: 16` in `metro.config.js`.** Without it, react-native-css converts `rem`
at 14 on native, so every Tailwind size renders at 87.5% on the phone while the web
preview uses 16 (Standing lessons). After a change there, restart Metro with
`npx expo start -c`.

Reference: https://www.nativewind.dev/v5/llms-full.txt

---

## Style Exception Rules

Use `StyleSheet` or inline styles for these instead of classes:

| Component / scenario | Why | Use instead |
| --- | --- | --- |
| `SafeAreaView` (from `react-native-safe-area-context`) | No className support | Inline styles or `StyleSheet` |
| `KeyboardAvoidingView` | Behaviour props | Inline styles or `StyleSheet` |
| `Modal` | `visible`, `transparent` props | Inline styles |
| `ScrollView` | `contentContainerStyle`, `indicatorStyle` | `StyleSheet` |
| `TextInput` | Input-specific props | Inline styles |
| Animated views, Reanimated | Animated style values | `StyleSheet` with animated values |
| Dynamic styles | Values computed at run time (progress widths, thumb positions) | `StyleSheet.create()` or inline |
| Platform-specific props | iOS-only or Android-only props | Conditional inline styles |
| `Pressable` with a pressed or disabled look | See below | `usePressed()` and a plain style object |
| Transform arrays, z-index | Complex combinations | `StyleSheet` |
| Gradients (the approved ones only) | Colours are a prop | Colour array prop |
| `expo-video` view props (no SVG library is installed: draw with views) | No className support | `StyleSheet` or props |

**Never give a Pressable both `className` and a `style` function.** On this NativeWind
(react-native-css 3.1.0-rc.0), a className turns `style` into `[classStyle, fn]`. React
Native only calls `style` when it is itself a function, and flattening drops a function
inside an array, so the pressed, disabled or colour styles never render and nothing
warns. The pattern is `usePressed()` (`hooks/use-pressed.ts`): pressed lives in state, the
Pressable's `onPressIn`/`onPressOut` set it, and `style` is a plain object that reads it,
as `Button`, `Chip` and `SegmentedControl` do. A Pressable with no `className` takes its
whole style from the function, through `StyleSheet`. `src/__tests__/pressable-style.test.ts`
walks `src` with the TypeScript parser and fails on any `<Pressable>` that has both. Jest
can't show the bug itself, because it runs without NativeWind's runtime: only the phone
shows a pressed look that never dims.

When to use `StyleSheet`: the prop is React Native-specific, the value is computed at run
time, platform-specific behaviour is needed, or NativeWind doesn't map the property.

```tsx
// ✅ SafeAreaView takes inline styles
<SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>{/* … */}</SafeAreaView>

// ❌ not className
<SafeAreaView className="flex-1 bg-bg">{/* … */}</SafeAreaView>
```

---

## UI Quality Bar

The app should feel nocturnal, premium and immersive, mobile-first, and close to the
design direction. Avoid neon, pastel or girlish treatments.

- Flat plum surfaces and clear spacing.
- Progress shown on everything resumable.
- Friendly empty states that invite an action.
- Touch targets of at least 44 pt.
- Restrained motion, never decorative.
- **Every screen has loading, empty, error and offline states.** A spinner on a blank
  screen is not a loading state: a skeleton matches the surface it replaces.
- Before calling a screen done, try it at the largest text size, with the longest title,
  and with a slow or absent connection.

---

## Accessibility

Standing rules, verified by the reader app's accessibility pass (its record is
`docs/accessibility.md`) and checked again by D32. A screen built from now on follows them,
so the pass finds little.

- **Labels and roles.** Every interactive element has an `accessibilityRole` and an
  `accessibilityLabel` that says the action and its current state (playing or paused,
  locked, liked, in My List, selected), unique within a list. A hint only where the
  outcome isn't obvious. A tap area that isn't a button is `accessible={false}`.
  `pressable-labels.test.ts` fails on a `Pressable` with no label or role. A tab is
  `TAB_ROLE` (`constants/accessibility.ts`): `tab` on Android, `button` on iOS.
- **Targets** are at least 44 pt (the rail's are 52). Use `hitSlop` where the visual is
  smaller, and never let one overlap a neighbouring control. `hitSlop` only counts inside
  the control's clipping ancestors: a `ScrollView` or an `overflow: hidden` view drops a
  touch outside itself on both phones, so give a chip in a scroll view the room. Never
  hide a control with `opacity: 0`: Android skips a view with alpha 0, and TalkBack can't
  reach it.
- **No meaning by colour or icon alone:** a state also has text or a label.
- **Text size** (D01's question 7, approved on 2026-12-02; design § 4.3): content text
  (sheets, lists, rows, explanations, captions) scales to 200%, and layouts reflow;
  controls over video and the tab labels stop at 1.5× (`maxFontSizeMultiplier`). Never
  `allowFontScaling={false}`. Test the largest setting.
- **Reduce Motion** turns an animation off or shortens it (`useReduceMotionEnabled()`, or
  Reanimated's `useReducedMotion()`), and the screen works without it.
- **Announcements.** A message that appears on its own, a success or a failure the viewer
  needs to know about, is said with `useAnnounce()` (`hooks/use-announce.ts`), which
  works on both phones and carries no live region of its own. A polite live region is
  Android's only (and `role="alert"` is silent on both), so it stays for the state
  screens.
- **Contrast** is 4.5:1 for text and 3:1 for large text and for non-text that identifies a
  control or its state. Fix a failure with an existing token, never a new colour.
  `destructive` is 4.35 on `raised`: keep it on `bg` and `surface`.
- **Over video and on glass** (design § 3.2, § 3.3): every word on a backing of 70% or
  more; `muted` never goes over video, where secondary text is `body` at 85%; a toggle
  on the rail that is on fills its disc rather than tinting the icon, and the series
  player's captions toggle turns its icon `teal` (design § 9, § 10.3; 3.6:1 on 70% glass,
  § 3.2); Increase Contrast raises
  `muted` text to `body` at 80%, doubles hairlines and takes scrims from 85% to 92%.
- **Sheets** are modal and dismissible: the scrim or the close button, Android back,
  VoiceOver's escape gesture (`onAccessibilityEscape`). One taller than the room scrolls.
- **`contrast.test.ts`** pins the colour pairs: a token change that breaks AA fails it.

---

## Image Generation Rules

Do **not** generate, synthesise or substitute artwork, posters, avatars or illustrations.
Posters enter the system only through the dashboard's upload, and the owner or a designer
supplies the logo and the app icon. Missing art uses the placeholder in
`constants/images.ts`; while no placeholder file is supplied, `Cover` renders a flat
`surface` box (`// MISSING ASSET: …`).

Do not describe or imply AI-generated imagery in shipped copy.

If the owner explicitly enables image generation for a local asset, match the reference
exactly and place the output in `assets/Image/` (capital I, singular) with a clear name.

---

## Image Rule

- **Centralised imports.** Every local image is imported and exported in
  `constants/images.ts`, and used through that object. Never require an image inside a
  screen or component.
- **Posters** are 2:3, from Storage, rendered with `expo-image` (today's `Cover`), always
  with a placeholder. Never hotlink a third-party image URL.
- They are WebP of about 150 KB with a one-year `Cache-Control`, compressed by the
  dashboard at upload, so the CDN caches them. `Cover` caches in memory and on disk
  (`cachePolicy="memory-disk"`); the one large poster on a screen loads at
  `priority="high"`.
- Where a poster must be cropped to a frame that isn't 2:3, use `contentFit="cover"` with
  `contentPosition="top"`: poster art puts its title lettering at the top.

---

## State Management Rules

The split is strict.

**TanStack Query owns all server data:** the catalogue, episodes, progress as read, likes,
follows, coins, unlock quotes, entitlements and comments. Query keys are declared in one
place (`lib/query-keys.ts`). What is persisted and what never is: architecture § 8.5.
Playback URLs, unlock quotes, coin balances, comments and entitlement answers are never
persisted.

**Zustand owns transient client state:** architecture § 8.4's stores. Persist with
`persist` and `createJSONStorage` over AsyncStorage, with `partialize` so only local data
is written. **Every persisted store ships a `version` and a `migrate` function from its
first commit.** Never persist a session token, a Clerk object, an email or a verification
code: those belong in `expo-secure-store`.

**Local component state** holds temporary UI state.

**The watch-progress writer** (architecture § 8.7) is the one writer of
`watch_progress`, built on the reader app's proven parity writer:
1. A position is kept in memory at once; the in-session store is written only by the
   writer.
2. Sends are debounced (2 seconds, at most 10 between sends, 3 attempts) and flushed on
   pause, episode change, leaving the app and sign-out.
3. The server sets `updated_at`, and the newest server write wins. Device clocks are never
   compared.
4. A failed send never loses the local position, and the UI never waits on a send.
5. Its queue and timers are module state, so unmounting a screen never cancels a write.

**Signing out** runs one order (architecture § 8.8, `lib/session.ts`): stop and release
the player pool, flush progress (at most 2 seconds), release the push token, clear the
query cache and the URL cache, reset analytics, log out of RevenueCat, then clear the
viewer's own stores. Phone-level settings stay.

---

## Data — who writes what, and migrations

- **The model** is architecture § 9, and **who may do what** is § 9.10. In short: guests
  read the catalogue views and `series_stats`, call `reader_config()`, and read comments
  through `comments_feed()` and `comment_replies()`. A viewer writes only their own
  `watch_progress`, `follows`, `episode_likes` and `viewer_profiles` rows; everything else
  they change goes through a database function. Admins work through the dashboard.
- **A viewer is `user_id text`,** the Clerk id from `auth.jwt() ->> 'sub'`, never a `uuid`.
  "Own rows" policies use `user_id = (select auth.jwt() ->> 'sub')`, with no `is_admin()`
  branch on per-user tables.
- **The legacy tables** (books, chapters and their reader tables) stay live and untouched
  until D35, for the dashboard's legacy menu group.
- **Generated types** live in `src/types/database.ts`: never hand-edit it.

**Migrations live only in the dashboard repository** (`supabase/migrations`), which holds
the database's only migration history. This repository has no `supabase/migrations` and
must not grow one. Every migration:
- is additive until D35 (stage 7), and touches no dashboard-owned table without the
  owner's explicit yes;
- has RLS on from the start, scoped to the caller's `sub`;
- is shown to the owner, and pushed only with their yes;
- comes with a verify script that plays a guest, two viewers, a subscriber, an admin and
  `service_role`, and rolls back;
- is followed by regenerated types in both repositories, diffed to show additions only;
- if it creates a table that holds a viewer's id, adds that table to `delete_viewer_rows()`
  in the same file, so deleting an account removes its rows (`drama_comments.sql` fails
  otherwise);
- is followed by the dashboard's `typecheck`, `lint` and `build`, with every existing
  verify script still passing.

---

## Supabase Rules

Create the client with an `accessToken` callback that returns the Clerk session token
(`lib/supabase.ts`, which also renews a token by the server's clock: § Standing lessons):

```ts
export function createSupabaseClient(
  getToken: () => Promise<string | null>,
): SupabaseClient<Database> {
  return createClient<Database>(
    process.env.EXPO_PUBLIC_SUPABASE_URL!,
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
    { accessToken: async () => (await getToken()) ?? null },
  );
}
```

```ts
// ❌ DEPRECATED — do not reintroduce
createClient(URL, ANON_KEY, {
  global: { headers: { Authorization: `Bearer ${clerkToken}` } },
});
```

Supabase deprecated the former Clerk integration (the project JWT secret and Clerk JWT
templates) on 1 April 2025. Use only the pattern above.

**RLS is the enforcement boundary.** Client-side checks are UX, not security. The caller
is `auth.jwt() ->> 'sub'`.

**Guests** send no token, so they are the `anon` role, which reads the catalogue views and
`series_stats`, calls `reader_config()`, and calls `comments_feed()` and
`comment_replies()`; nothing else (architecture § 8.6, § 15.2). A guest's access to an
episode comes from `playback`.

---

## Identity model

**One Clerk application, shared with the dashboard; the role decides access** (decided
2026-09-20, not to be relitigated):

```
Talebrim  (one Clerk application)
├── Web application     → admin dashboard → metadata.role = "admin"
└── Native application  → mobile app      → no role (authenticated only)
```

Supabase identifies every caller by `sub`, and two Clerk applications would mint two `sub`
namespaces: one person would become two accounts that no table could join. The
separation between viewers and operators is `metadata.role`, enforced in RLS.

**The instance** is development, shared with the dashboard, until D34's production
cutover (architecture § 15.1): different instances mean different user pools.

---

## Clerk Rules

- Use Clerk for authentication; never build custom auth.
- The publishable key only in the app. Secret keys never ship to the client.
- Tokens come from Clerk's `getToken` only. Never cache a token in a module variable or in
  AsyncStorage.
- Sign-out clears every viewer-scoped store and cache (§ State Management Rules).
- `touchSession` is off on the web (`app/_layout.tsx`): in a browser, clerk-js touches the
  session on every tab focus and leaves a failed request uncaught.
- Guests use the app without an account. An action that needs one opens the sign-in sheet
  through `requireAccount(reason)` (D17, D25).

---

## Connecting — project, keys and instances

**This app connects to the same Supabase project and the same Clerk application as the
dashboard.** The dashboard writes the catalogue; this app reads it.

### Supabase

| | |
| --- | --- |
| Project name | `story-app-dashboad` (the typo is in the real name: do not "correct" it) |
| Project ref | `fwjrdzzdtshbqrfkgivd` |
| Region | `us-east-1` |
| API URL | `https://fwjrdzzdtshbqrfkgivd.supabase.co` |
| Instance | `t3.nano` until the owner's upgrade (Owner reminders, item 2) |

```bash
# .env.local — the anon key is designed to ship in a client; RLS protects the data.
EXPO_PUBLIC_SUPABASE_URL=https://fwjrdzzdtshbqrfkgivd.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<from Supabase → Settings → API>
```

- **Never put the service-role or secret key in this app** (rule 1). The project uses the
  `sb_publishable_…` and `sb_secret_…` key formats.
- **Performance ceiling.** On `t3.nano` a trivial query has a floor of about 450 ms, and a
  cold `HEAD` was measured at 1,244 ms. Instance size outranks every code fix, which is
  why the upgrade comes before D17's phone tests. Lean on the persisted catalogue so a
  warm screen never waits on the network.

### Edge Functions

All live in the dashboard's `supabase/functions/`. Each is deployed with Supabase's own
JWT check off (`--no-verify-jwt --use-api`) and checks its own credential. A Clerk token is
verified against Clerk's JWKS with `jose`. Secrets are named here, never shown.

| Function | Called by | Secrets, by name |
| --- | --- | --- |
| `delete-account` | the app (`hooks/use-delete-account.ts`) | `CLERK_SECRET_KEY`, `CLERK_ISSUER`, `POSTHOG_PERSONAL_API_KEY`, `POSTHOG_HOST`, `POSTHOG_PROJECT_ID`, `REVENUECAT_SECRET_KEY`, `REVENUECAT_PROJECT_ID` |
| `sync-entitlement` | the app (`lib/server-plan.ts`) | `CLERK_ISSUER`, `REVENUECAT_SECRET_KEY`, `REVENUECAT_PROJECT_ID`, `REVENUECAT_ENTITLEMENT_ID` |
| `revenuecat-webhook` | RevenueCat | `REVENUECAT_WEBHOOK_AUTH` and the RevenueCat names above |
| `contact-support` | the app (`hooks/use-contact-support.ts`) | `CLERK_SECRET_KEY`, `CLERK_ISSUER`, `RESEND_API_KEY`, `SUPPORT_EMAIL_TO`, `SUPPORT_EMAIL_FROM` |
| `notify-new-chapters` | `pg_cron`, every minute (legacy) | `NOTIFY_CRON_SECRET` (also in Vault as `notify_new_chapters_secret`), `EXPO_ACCESS_TOKEN` |
| `notify-new-episodes` | `pg_cron`, every minute (D07) | The same two, and the same Vault entry, which D35 keeps |

The project's own secret key is injected by Supabase. The other micro-drama functions
(`playback`, `video-admin`, `video-webhook`, `sync-purchases`) join this table as their
prompts deploy them (architecture § 10, § 10.10). **At the production
Clerk cutover, change `CLERK_SECRET_KEY` and `CLERK_ISSUER` together** for every function
that verifies tokens.

### Clerk

Two instances exist, and **both are registered as Supabase third-party auth issuers.**

| Instance | Issuer | Use |
| --- | --- | --- |
| Development | `https://cheerful-walleye-3066.clerk.accounts.dev` | Expo Go, the development builds, the dashboard today |
| Production | `https://clerk.talebrim.com` | After D34's cutover |

```bash
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=<pk_test_… for development>
```

**The session-token claim is the load-bearing setting** on both instances:
`{ "metadata": "{{user.public_metadata}}" }` (§ STOP).

### Storage and settings

- **New buckets** (architecture § 9.11): `posters`, public, WebP with a one-year
  `Cache-Control`; `captions`, private, read only through the signed URLs `playback`
  returns.
- **Legacy until D35:** `covers` (public), `audio` (private) and `scripts` (admin only).
- **Settings:** the app reads `reader_config()` (D03's `app_config`). The legacy
  `app_settings` row and its `reader_settings()` serve the old app until D35.

---

## Video Rules

Architecture § 6 and § 7 hold the detail. The rules:
- **Signed playback only.** Episode URLs come from the `playback` function, batched (up to
  10 episodes a call) and fetched ahead. A guest gets free episodes only; a locked episode
  gets no URL. URLs live in memory, keyed by episode, until 10 minutes before they expire
  (rule 7). A refused segment gets one fresh `playback` call, then an error state with Try
  again.
- **The player pool:** three players (previous, current, next) from
  `createVideoPlayer(null)`, sources assigned with `replaceAsync`, released at sign-out and
  on unmount. Only the visible card and its neighbours hold a player; a player is never in
  two views at once.
- **Preloading:** URLs for the next 5 feed items and the next 3 episodes in the series
  player; the next card buffers a few seconds; the thumbnail stays until the first frame
  renders, so a viewer never sees black.
- **Captions** are drawn by the app from WebVTT (design § 8), on by default.
- **The data saver** lowers quality and shortens buffers (architecture § 6.10).
- **Sound, background and the screen:** leaving the app pauses unless picture-in-picture
  starts; no background audio in v1; the screen stays awake while playing.

---

## Billing and coins

Architecture § 11 holds the detail.
- **RevenueCat** sells Talebrim Unlimited (weekly and yearly, the `default` offering) and
  the coin packs (consumables, the `coins` offering). It is authoritative for
  entitlements; the server's `entitlements` mirror serves the server's own checks.
- **The coin ledger lives on the server** and changes only through its functions: credits,
  unlocks, expiry and refunds are each one transaction under the viewer's lock.
- **Bought coins never expire** (Apple 3.1.1). Earned coins expire after the configured
  number of days. Coins belong to the account and work only in Talebrim.
- **Prices** are the store's own price string, in the viewer's currency. Never do maths on
  money (rule 6).
- **Restore and Manage** are always reachable, in each store's own words (`storeWords()`,
  `lib/billing.ts`). A plan bought through the other store is never bought twice: only the
  store that bills it changes or cancels it.
- **The Test Store key** works only in development builds. A store build never configures
  a `test_…` key (`billingKeyUsable()`), and Expo Go sells only the Test Store's simulated
  purchases.
- **What Talebrim never does:** architecture § 11.13.

---

## Content Rules

- **Talebrim creates every series itself, and only its admins upload them,** through the
  dashboard (D01's question 1). No licensed studio content and no video from viewers.
- **Adults only.** Every series is `mature_17`, labelled **Mature 18+**; that split
  between the enum and the label is shared with the dashboard. The age check comes before
  any content (architecture § 15.3).
- **Content is reviewed against Apple 1.1.4** before it is published.
- **Naming:** "Talebrim" with a capital T in every sentence, label and title; the plan is
  "Talebrim Unlimited". The words follow design § 11: sentence case, buttons that say
  exactly what happens, concrete numbers, and never urgency that isn't true.

---

## TypeScript Rules

Use TypeScript strictly. Avoid `any`. No non-null `!` on genuinely nullable values. No
`@ts-ignore` without a one-line justification. Derive row types from the generated
`types/database.ts` rather than redeclaring shapes, and never hand-edit that file. Prefer
discriminated unions over optional-field soup for states (locked, unlocked, playing,
watched).

---

## Feature Implementation Rules

When asked to build a feature: read this file and the prompt first; identify the files to
change; keep changes focused; don't rewrite unrelated code; follow existing patterns; make
it work end to end against real Supabase data; fix errors before finishing.

---

## Code Simplicity Rules

Avoid overengineering. Duplicate twice; extract on the third use. No barrel-file
re-export webs. No wrapper around a wrapper: a component that only forwards props is
deleted. Delete dead code rather than commenting it out; retired code goes when its
replacement lands.

---

## Component Creation Rule

Create a reusable component only when it is reused, makes a screen easier to read, or
names a clear UI concept. Ask when unsure.

Check `components/ui/` first. Today it holds `Badge`, `Button`, `Chip`, `Cover`,
`GlassControl`, `GlassSurface`, `Icon`, `MarqueeText`, `ProgressBar`, `Screen`,
`SegmentedControl`, `Sheet`, `SheetCloseButton`, `StateScreen`, `TextLink` and the `Body`
and `Heading` type helpers; `components/video/` holds the player's pieces (D19, D20) and
`components/series/` the Episodes sheet's and the chapter card's (D20). Design § 9 says which
of them carry over and how; `docs/design-system.md` is the usage guide.

- Components take data through props and do not fetch. Fetching lives in `hooks/`.
- Every interactive component implements its full state set and has an accessibility
  label.
- **Never put a button inside another button.** Lay them out as siblings: a screen reader
  reads a button as one element and hides any button inside it.
- Name by role, not appearance: `PrimaryButton`, not `OrangeButton`.

---

## Linting and Validation

Run:

```bash
npm run lint
npm run typecheck
npm test
```

Fix errors. A change that does not typecheck is not done.

**Those three commands can't see a platform file** (`name.ios.ts`, `name.android.ts`,
`name.native.ts`, `_layout.ios.tsx`). TypeScript and lint resolve only the plain
`name.ts`, and no test may import it. After adding, changing or deleting a platform file,
export that platform to a folder outside the repository and look for the file's code in
the bundle:

```bash
npx expo export --platform ios --no-minify --no-bytecode --output-dir <folder>
```

Export one platform at a time: two at once ran out of memory ("Learned on 2026-10-06").
It takes about a minute and a half and needs no phone. If Node crashes at the end before
the bundle is written (it did once, D16), run it again with
`NODE_OPTIONS=--max-old-space-size=6144`.

**After moving or deleting a route,** regenerate `.expo/types/router.d.ts` before trusting
typecheck: a running dev server's watcher adds new routes but never drops deleted ones
(D16), so a link to a removed screen still typechecks. Restart Metro, or run the CLI's own
`regenerateDeclarations()` (`@expo/router-server/build/typed-routes`, resolved from
`node_modules/expo/node_modules/@expo/cli`) with `EXPO_ROUTER_APP_ROOT` set to `src/app`.

Do not disable a rule to silence an error; fix the cause. An inline disable needs a
justification comment. Do not reformat files you did not otherwise change.

---

## Running the development build on the phones

**The iPhone comes first** (the owner, 2026-12-02). Every app prompt's iOS checklist must
pass on the owner's iPhone. Its Android checklist runs later, in D32a, on the Android phone.
Until then Android must still typecheck, lint, test and export its bundle at every prompt.

**Test accounts** (the development instance): the owner's own accounts, and reader B,
`talebrim.reader.b+clerk_test@example.com`, which signs in with the code `424242` because
Clerk sends nothing to a `+clerk_test` address on a development instance. Check which
account a phone is signed in to before reading RevenueCat or the server's copy of a plan:
the owner has more than one Google account there, and the main one is the address in
`EXPO_PUBLIC_DEVELOPER_EMAIL`.

### The iPhone

Since 2026-12-02 the iPhone runs **Talebrim's own iOS development build**
(`com.talebrim.app`, EAS profile `development`; Decisions — 2026-12-02, "The iPhone's
development build"). Expo Go can't open this project any more: the App Store's Expo Go is
for SDK 58, and Apple allows only the latest Expo Go on a device.
- **Metro:** `npx expo start --dev-client` (the development build is the default target).
  The PC also has a hotspot adapter (192.168.137.1), so pin its Wi-Fi address, or Metro may
  hand the phone the wrong one. PowerShell:
  `$env:REACT_NATIVE_PACKAGER_HOSTNAME = "<the PC's Wi-Fi IPv4>"; npx expo start --dev-client`.
- **On the iPhone:** open Talebrim, allow Local Network, and tap the PC under Development
  servers (or enter `http://<the PC's Wi-Fi IPv4>:8081`). The phone and the PC must be on
  the same Wi-Fi.
- **Rebuild only when native code changes** (D18's build of 2026-12-04 is the current one,
  with every approved native library): the owner runs
  `$env:EAS_NO_VCS=1; npx eas-cli@latest build --profile development --platform ios` in
  their own terminal and types the Apple login there (`@latest`: npx's cached `eas-cli` is
  23.2.0). EAS keeps the distribution certificate, the ad hoc profile (the owner's iPhone
  XR) and the push key. A new device needs `npx eas-cli@latest device:create` and a
  rebuild.
- Google sign-in returns to `talebrimapp://sso-callback`, already on Clerk's allowlist.

**Learned on 2026-10-06 (the owner's iPhone, in Expo Go):**
- **The iPhone's live state can be read.** While Expo Go has the app open, the iPhone is a
  debug target of this PC's Metro: `curl localhost:8081/json/list` names it
  "host.exp.Exponent (iPhone)", and its `webSocketDebuggerUrl` takes a Chrome DevTools
  Protocol client. Metro's inspector refuses a client that sends no `Origin` (401), and
  Expo's layer drops one whose origin isn't `http://127.0.0.1:8081` (not `localhost`). A
  socket that opens and closes at once (1006) is that. React Native's `Promise` isn't a
  native one, so `awaitPromise` doesn't wait: start the work with `setTimeout`, put the
  result on `globalThis`, and read it in a second call.
- **What to do with it.** With `ws` (in `node_modules`) and that origin,
  `Runtime.evaluate` runs in the app. Metro's `__r.getModules()` maps ids to modules with a
  `verboseName`, so `__r(id)` reaches the app's own modules (the QueryClient, the stores,
  the Supabase client). React's DevTools hook walks the fibers for what a screen renders,
  and `measureInWindow` gives where it sits. Read only, unless the owner has asked; a
  temporary in-memory change is restored at once, and nothing is written to the account
  or the database.
- **A lib edit reloads the whole app.** Fast Refresh can't apply a change to a
  non-component module, so the app reloads and the iPhone drops off `/json/list` for
  about 15 seconds.
- **Two exports at once can fail.** `expo export` for both platforms in parallel ran out
  of memory. Run them one after the other.

**Learned on 2026-10-07 (checking the tab bar on the iPhone):**
- **Listed is not loaded.** After a reconnect the iPhone is back on `/json/list` before its
  bundle has run. Poll until `__r` and the DevTools hook exist and the hook has a fiber
  root.
- **A tap without adb.** A tab's own `onPress` (the `TabItem` fiber's Pressable) emits
  `tabPress` and navigates as a touch does. A host view with no ref is measured with
  `nativeFabricUIManager.measureInWindow(fiber.stateNode.node, cb)`.
- **Animation on the UI thread.** CDP can't read Reanimated's frames. A temporary
  `useAnimatedReaction` that sends each value back with `scheduleOnRN` traces every frame;
  remove it afterwards.

**Learned on 2026-12-02 (the first development build on the iPhone):**
- **The debug target is now `com.talebrim.app (iPhone)`,** and a CDP client's `Origin` must
  be Metro's own address. With `REACT_NATIVE_PACKAGER_HOSTNAME` pinned, that is
  `http://<the PC's Wi-Fi IPv4>:8081`, not `127.0.0.1` or `localhost`, which are closed at
  once (1006). Found on 2026-12-02 (D07): `ws` with that origin, connecting to `127.0.0.1`,
  reads and drives the development build; `__r.getModules()` still names modules.
- **Backgrounding drops the connection.** When the app leaves the screen, iOS suspends it
  and the target disappears from `/json/list`; it returns when the app is opened again.

**Learned on 2026-12-03 (connecting the iPhone for the owner):**
- **The agent can run Metro for the owner,** in the background from the app folder:
  `REACT_NATIVE_PACKAGER_HOSTNAME=<the PC's Wi-Fi IPv4> npx expo start --dev-client`. It
  answers `packager-status:running` on `/status` within about 15 seconds; check it on the
  Wi-Fi address too. The owner opens Talebrim, and the phone shows on `/json/list` as
  `com.talebrim.app (iPhone)`; the first bundle took about 9 seconds.
- **A QR code is the easiest way in.** The iPhone's Camera opens the development build
  pointed at Metro from a QR code of
  `exp+talebrim-app://expo-development-client/?url=http%3A%2F%2F<the PC's Wi-Fi IPv4>%3A8081`
  ("Open in Talebrim"). The `qrcode` package is in `node_modules`: write the PNG to the
  scratchpad, never the repository, and open it on the owner's screen with
  `Start-Process`. The manual path stays: Enter URL manually, `http://<IPv4>:8081`.
- **The owner's iPhone is an XR, which can't run iOS 26** (Apple's iOS 26 starts at the
  iPhone 11). It draws the tab bar's pre-26 blur (`expo-blur`), never Liquid Glass, so a
  Liquid Glass check needs a newer iPhone.

**Learned on 2026-12-03 (D16's walk-through):**
- **Press only inside the control.** Over CDP, call the `onPress` found in the chosen
  control's own subtree, never one found among its neighbours: a search that also walked a
  control's siblings pressed the Privacy Policy link (Safari opened) and the alerts
  sheet's Turn off.
- **Reduce Motion is read at launch.** Reanimated's `useReducedMotion()` keeps the value
  the app started with: a Reduce Motion check changes the setting first, then the owner
  closes and reopens the app.
- **Text size has two switches.** The owner's iPhone runs at "Small" (scale 0.88). A
  per-app size (Settings › Accessibility › Per-App Settings) overrides the main Larger
  Text slider: when a text-size check doesn't move, look there.
- **Signing out releases the phone's alerts.** After a walk-through that signs out, the
  owner signs back in and turns New chapter alerts on, and the agent confirms the iPhone's
  row in `push_tokens` (a count, `platform = 'ios'`). Once, after alerts were turned off by
  mistake, the first "Notify me" didn't reach the server and a second toggle did.
- **A route by link** is `talebrimapp://<route>` (the app's scheme); over CDP,
  `Linking.openURL()` opens one as a tapped link would.

**Learned on 2026-12-04 (D17's walk-through, driven from the PC):**
- **The owner wants the walk-through driven from the PC** ("take control of my iphone and
  automate the whole step … just tell me to click on something then you do the rest",
  2026-12-03): press the app's own controls over CDP, sign test accounts in, and ask only
  for what needs hands (an iOS setting).
- **Restart the JavaScript with the inspector's `Page.reload`** (React Native DevTools'
  reload, sent on the target's socket): it worked three times on the development build;
  the target is back in about 5 seconds, then wait until `__r` and a fiber root exist.
  Metro's own "reload" broadcast (the terminal's r) reaches its socket, but the
  development build ignores it. A reload is not a native cold start.
- **The app's Stack sits under expo-router's `__root`:**
  `navigationRef.getRootState().routes[0].state` holds `(tabs)`, `sign-in` and the rest.
- **Expo's `fetch` doesn't use `XMLHttpRequest`,** and supabase-js keeps its own reference
  to `fetch`: to see what each request carries, wrap the client's `accessToken` for a
  moment.
- **A link to a screen the navigator doesn't hold is ignored while the app runs**
  (expo-router's linking returns early): the viewer stays put.
- **Talebrim has its own text size on the owner's iPhone** (Settings › Accessibility ›
  Per-App Settings › Talebrim, "Small", 0.882): the main Larger Text slider doesn't reach
  it.
- **The phone's everyday account isn't the developer address,** so the owner-only probe
  is hidden on it. With the owner's yes, a one-time Clerk sign-in ticket
  (`POST /v1/sign_in_tokens`, 60 seconds, passed straight into the app's
  `signIn.create({ strategy: "ticket" })`, never printed or saved) signs the phone into an
  account with no typing; the phone went back to its own account the same way.
- **`useAuth().isLoaded` reads false for a moment at every sign-in and sign-out** (clerk-js
  sets the session to `undefined` first): never unmount anything on it
  (`useClerkLoaded()`).

**Learned on 2026-12-04 (D18's walk-through, the player on the new build):**
- **A second Metro beside another session's.** Port 8081 was held by a Metro from
  2026-12-03 (an older `node_modules`), so this one ran on 8082: `--port 8082`, the QR code
  with `%3A8082`, the target on `127.0.0.1:8082/json/list`, the origin
  `http://<the PC's Wi-Fi IPv4>:8082`.
- **A recorder in the app reads what the checklist asks.** A 250 ms poll of the pool's
  three players (key, status, playing, muted, rate, time, buffer), `AppState`,
  `onlineManager` and the route, logged on change and copied to a file every 3 seconds
  from the PC. The owner then reports only what needs ears or eyes.
- **Picture-in-picture starts from the PC:** the `VideoView` fiber's
  `stateNode.startPictureInPicture()` while the app is in front (and `stop…` ends it).
  `Linking.openURL("music://")`, or an https address, opens another app over ours with the
  floating window up; once the app came back to the front by itself a second later, so the
  owner did that step by hand. The owner's Music app holds no song (Control Center's tile
  played nothing): the sound to use is Safari on Apple's stream address.
- **`playbackRate` on iOS sets AVPlayer's `rate`, so any rate above 0 plays:** a reset to
  1 on a paused neighbour started it. Set it only when it differs, then pause.
- **A lib edit doesn't always reload the app:** once the recorder survived an edit to
  `pool.ts`, so the old code was still running. Check the recorder is gone (or a
  `Bundled` line in Metro) before trusting a change; else `Page.reload`.
- **A `Page.reload` with a `VideoView` mounted** logged `NotFoundException: Unable to find
  the native shared object` once: a reload artefact, not seen in use.
- **Read drawn text by fixed strings only.** A probe that printed the Profile screen's
  lines printed the owner's name and address once. The same for anything saved: the
  account switch kept the owner's Clerk id in a scratch file, deleted at the end.
- **The new build read the notification permission as "can ask"** although the last build
  had it granted: "Notify me" raised the system prompt, the owner tapped Allow, and the
  `push_tokens` row followed.
- **Two copies of TanStack's `onlineManager` are in the bundle.** The app's is the `.js`
  one (`@tanstack/query-core/build/modern/onlineManager.js`, reached through
  `@tanstack/react-query` by `query-client.ts` and the pool); the `.cjs` one belongs to
  Clerk's own query client and never hears NetInfo. A probe reads the `.js` copy. D18's
  recorder read the `.cjs` one, so its "online" through the Airplane Mode step (the phone
  was off Wi-Fi for 68 seconds: the PC's reads failed from 15:03:39 to 15:04:47) says
  nothing about NetInfo (corrected in D19's review, 2026-12-04).

**Learned on 2026-12-04 (D19's walk-through, the feed driven from the PC):**
- **`onPress` lives on composite fibers,** never on the host view: a search for a control
  by its label must not require `fiber.tag === 5`. The card's gesture host View (tag 5)
  carries `accessibilityActions` (next, previous, toggle, like) and the scrubber its own
  (increment, decrement): tell them apart by an action's name, and find the active card's
  wrapper by `accessibilityElementsHidden === false`.
- **Scope a probe to the active card's subtree** (`FeedCardView` with `isActive`): "the last
  fiber with this label" is the off-screen neighbour, which a probe once liked. A fiber
  kept across a state change holds a stale closure (the rail's like toggled twice): find it
  again after every change. `press()` counts two fibers per Pressable.
- **Hermes gives one binding to a `for (const name of …)` loop's closures:** a recorder
  that labelled its wrappers by the loop variable labelled them all with the last name.
  Tell the calls apart by their arguments, or make the closures in a function. And
  `String(fn)` is `[bytecode]` on Hermes: a wrapper can't be told from its original by its
  text, only by identity.
- **A hook edit over Fast Refresh doesn't re-run a mounted screen's effects:** after the
  change to `usePlayerPool`, the phone kept the old behaviour until the inspector's
  `Page.reload`.
- **`Page.reload` and a cold start wipe `globalThis`,** so a stand-in for `playback` goes
  too, and every card fails until it is reinstalled. Then clear the marks through
  `onlineManager.setOnline(false)` and `true` (the app's own reconnection path, which asks
  again for every card) rather than the cards' Try again, which asks for the pressed card
  only.
- **A stand-in for an Edge Function** wraps `Object.getPrototypeOf(supabase.functions)
  .invoke` (`supabase.functions` is a new `FunctionsClient` on every access);
  `supabase.rest.fetch` is the fetch that later `from()` calls use; and
  `FunctionsHttpError(new Response("", { status: 401 }))` is what `tokens.ts` reads as
  `unauthorized`. Reading `videoTrack` of an MP4 given `contentType: "hls"` gives null.
- **A probe's loop must finish inside the client's `CALL_MS`** (10 s by default;
  `CALL_MS=40000` for a longer one): one that outlives it keeps running in the app while
  the client reports "did not finish".
- **Gesture Handler can be driven one layer under the finger.** For a `runOnJS(true)`
  gesture, the native layer reports through `DeviceEventEmitter`
  (`onGestureHandlerStateChange`); `handlersRegistry.findHandler(tag)` names a handler and
  a `GestureDetector` fiber's `gesture.toGestureArray()` lists its tags; and
  `eventReceiver.onGestureHandlerEvent({ handlerTag, state, oldState, … })` runs the
  gesture's callbacks as native would (BEGAN, ACTIVE, END with `State`). A listener on the
  same event logs what the phone recognises of a real touch. The native recognition itself
  stays the finger's.
- **iOS kills the development build in the background** while the owner is in Settings
  (twice in one walk-through): keep what a recorder must survive in AsyncStorage under a
  scratch key, removed at the end, and clear its timer before removing the key, or the
  timer writes it back.
- **A fresh source resumes where the picture was** (`recover()`): a shorter clip put in place
  of a longer one ends at once. Seek to 0 first.
- **The PC couldn't reach `svs.gsfc.nasa.gov`** (no answer to curl) while the phone could:
  test a candidate address from the phone (`fetch` with a `Range` header over CDP).

**Learned on 2026-12-05 (D20's walk-through, the player driven from the PC):**
- **Fast Refresh strips a route component's display name,** so a probe that found a screen
  by its name lost it after an edit: find a screen by its module path (`nameOf()` reads
  `./(tabs)/profile`, `./alerts`), with the bare name as a second match.
- **The phone's clock runs about 1.2 s behind the PC's:** read a recorder's log from a few
  seconds before the mark, and compare times from one clock only.
- **A recorder's `describe` must never return `kind`:** the entry spreads its data over
  `{ t, kind }`, so a `kind` in the data renamed the entry and the filter missed it.
- **Gesture Handler is bundled from its `src/*.ts`,** so its event receiver is
  `react-native-gesture-handler/src/handlers/gestures/eventReceiver.ts`. The receiver runs a
  `runOnJS(true)` gesture's callbacks (the hold, the taps) and nothing of a worklet's: the
  scrubber's pan stays a finger's.
- **An iOS setting can be stood in for.** `AccessibilityInfo.isReduceMotionEnabled` and
  `isScreenReaderEnabled` replaced with a function resolving true, then
  `DeviceEventEmitter.emit("reduceMotionChanged" | "screenReaderChanged", true)`, reach
  every hook that listens; `DeviceEventEmitter.emit("appStateDidChange", { app_state })`
  is the background and the foreground; `onlineManager.setOnline()` (the `.js` copy) is
  offline. Each is restored at the end, and the setting itself is never changed: the
  record says "stood in for", never "seen".
- **A page with no accessibility actions** (the locked page) moves with the list itself:
  the `FlatList` fiber's `stateNode.scrollToIndex({ index, animated: true })`, the active
  index read from the list's `extraData`.
- **Never wrap React DevTools' `onCommitFiberRoot` with a fiber walk per commit:** the next
  `Runtime.evaluate` timed out, the phone left `/json/list` and the app cold-started about
  four minutes later. Poll over the socket instead.
- **Apple's stand-in stream ends 3 to 13 s after a seek near its end,** so a check that
  waits for `playToEnd` after a seek needs that long, or seeks earlier.
- **A confirm is answered by wrapping `Alert.alert`** for the one press (the destructive
  button, else the last), restored at once; the alerts sheet closes itself after "Notify
  me", so read the result from Profile's row label and `push_tokens`, not from the sheet.
- **The app's Clerk instance is the context provider fiber** (`tag === 10`) whose value has
  `setActive` and `client`: `client.signIn.create({ strategy: "ticket", ticket })`, then
  `setActive({ session })`, signs the phone in without typing. The ticket is minted in the
  script and never printed.
- **No backslash in a heredoc's content on this shell:** write the character as
  `String.fromCharCode(92)`, a regex class as `[.]`, and search with `indexOf`.

### The Android phone

The owner's Android phone is an **itel A662LM** (Android 12), connected to the PC by a
**USB cable**. Loading the app's code over Wi-Fi doesn't work on the owner's network (the
development bundle stalls at 99%), so always connect over USB. Its development build is
D32a's; until then it holds the read-and-listen app's build.

**If the owner asks an agent** ("connect the phone to the dev build"):
1. Check that Metro is running: `curl -s http://localhost:8081/status` should print
   `packager-status:running`. If it doesn't, start Metro in the background with
   `npx expo start --dev-client --port 8081`.
2. Link the phone over USB: `adb -d reverse tcp:8081 tcp:8081`.
3. Open the app pointed at the PC: `adb -d shell am force-stop com.talebrim.app`, then
   `adb -d shell am start -a android.intent.action.VIEW -d "exp+talebrim-app://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081" com.talebrim.app`.
4. Confirm it loaded: `curl http://localhost:8081/json/list` lists one target once the
   app's JavaScript runs. Then take a screenshot with
   `adb -d exec-out screencap -p > screen.png` and look at it.

`adb` is `%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe`, and `-d` means "the device on
USB". BlueStacks is often attached too (as `emulator-5554`), and it rejects `adb reverse`.

**If the owner does it themselves**, in the VS Code terminal (PowerShell): `npx expo start`
in one terminal, left running; in a second, with the phone plugged in (again after every
re-plug):

```powershell
$adb = "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
& $adb -d reverse tcp:8081 tcp:8081
& $adb -d shell am start -a android.intent.action.VIEW -d "exp+talebrim-app://expo-development-client/?url=http%3A%2F%2Flocalhost%3A8081" com.talebrim.app
```

Give the owner PowerShell syntax (`$env:LOCALAPPDATA`, `& "…"`), never Command Prompt's
`%LOCALAPPDATA%`, which PowerShell rejects.

**When it doesn't load:**
- **"unexpected end of stream on http://localhost:8081"** means Metro isn't running.
- **A blank grey screen** is normal for about 15 seconds. If it stays grey, the phone has no
  internet: it needs its own Wi-Fi or mobile data for Clerk, Supabase and the video; only
  the app's code comes over the cable.
- **"Allow USB debugging?"** on the phone: tap Allow, and tick "Always allow from this
  computer".
- **To read the phone's log,** first raise its buffer with `adb -d logcat -G 16M`, then
  reproduce the problem and read `adb -d logcat -d`.
- **Two Metro servers** on port 8081 clash. Stop one before starting another.

**Learned on 2026-10-02:**
- **`adb -d logcat -c` can fail** on this phone. Never chain the app's relaunch after it
  with `&&`.
- **With no phone attached, `adb -d logcat` waits forever.** Check `adb devices` first;
  the owner sometimes unplugs the phone between tests.
- **Other Claude sessions may share the phone and Metro.** Agree with them before
  restarting the app or sending taps, and say when the phone is free again.
- **The app can come back from the background as a fresh screen** ("Running \"main\""
  again in the log, the same process): Android destroyed the activity while memory was
  short.

**Learned on 2026-10-03:**
- **Edits can stop reaching the phone.** When Fast Refresh delivers nothing, step 3's link
  reloads the bundle: the screen is grey for about 25 seconds, then the app is back.
- **A second Metro may be running,** for example a production-style bundle on 8082 with no
  hot reload. `adb -d reverse --list` shows which port the phone uses.

---

## Communication Style

Be concise. Lead with what changed and where (file paths, then the reason), and explain
how to test it. Flag deviations from this file explicitly, with the source that justifies
them. State assumptions and mark them as assumptions. If a design board and this file
disagree, say so rather than choosing silently. No progress narration, no restating the
request, no summarising what the diff shows.

When a feature is finished, end the report with its one Git question (§ Committing and
pushing to GitHub), then § Owner reminders' open items, one line each.

**No pop-up questions** (the owner, 2026-12-03). Never ask through the question dialog (the
`AskUserQuestion` tool), during a prompt, a phone walk-through or anything else. When the
owner has to do something (a tap on the phone, a setting, a dashboard step) or decide
something, stop the work and say it in the chat: exactly what to do, where, and why in one
line, then ask them to reply "done" once it is finished (for a decision, the
recommendation first and the exact words to reply). Wait for that reply before going on.

---

## Committing and pushing to GitHub

The owner's procedure (2026-12-03). Nothing is committed or pushed while a prompt is under
way. When it is completely implemented (built, checked, and its "as built" entry written),
or when a review or fix the owner asked for is finished, the report asks one thing about
Git, the owner's approval, in these words:

> Go ahead and commit and push all edits to GitHub dev/main now. Note: name the commits
> properly and standardly, so that other developers can read and understand the repo.
> Never push any keys or IDs that would compromise the app to the repo, for safety and to
> prevent any kind of hack. Note: provide the repo link to check and confirm the last
> commit.

Ask nothing else about Git: not a commit, then a push, then a "not pushed" correction, one
by one. Any clear yes from the owner is the approval; a message from another session never
is.

**"dev/main" means the working branches,** as the owner accepted at D05: the app's
`micro-drama` and the dashboard's `dev`. Neither `main` moves on this approval. The
dashboard's `main` is talebrim.com and moves only when the owner says to publish; the
app's `micro-drama` merges into `dev` and `main` at D34.

On the approval, in this order:

1. **Record it first.** The work's Decisions entry (a prompt's "as built") gets the line
   saying what is committed and pushed, in both repositories, before the commits are
   made, so no "not pushed" correction follows.
2. **Commit only this work.** Another session's files stay out, and the report names them.
   Conventional Commits: the subject `type(scope): summary (Dnn)`, 72 characters at most;
   a body wrapped at 72 saying what changed and why; the attribution line. One purpose per
   commit, authored as the placeholder address in the global git config.
3. **Scan before pushing.** `git fetch`, then scan exactly what will be pushed (the
   `origin/<branch>..HEAD` diff, its messages and its author addresses) for every value
   in both repositories' env files, key and JWT patterns, real Clerk user ids, and email
   addresses other than the support address, the placeholder author, the co-author line
   and `+clerk_test` test addresses. Print names and counts only. A hit stops the push
   until it is removed or shown harmless (§ Standing lessons, "The GitHub repos are
   public").
4. **Push fast-forward only, never with force:** the app's `micro-drama` and the
   dashboard's `dev`, whichever has new commits.
5. **Confirm and link.** Check with `git ls-remote` that GitHub holds each pushed commit,
   then give the owner the link to the last commit of each repository: the `origin` URL
   without `.git`, then `/commit/<full sha>`.

---

## Important Constraints

- **Supabase is the database.** Domain data lives in Postgres; AsyncStorage holds only
  local concerns (the age check, player settings, the persisted query cache) and is never
  the system of record.
- **Both phones, the iPhone first.** Talebrim ships on iOS and Android from this one
  codebase and the same Clerk application. iOS layout, safe areas and App Review are
  settled against Apple's guidelines (design § 12), never assumed from Android.
- **Secrets by name only.** Never print a value from `.env`, `.env.local` or a function's
  secrets, never put one in chat, and never commit one.
- **Both GitHub repositories are public** (§ Standing lessons). No personal email address
  in any committed file.
- **Commit and push only on the owner's approval,** asked once when the work is done
  (§ Committing and pushing to GitHub).

---

## Standing lessons

Lessons from the read-and-listen app that still bite. Each points to its full entry in
`docs/AGENTS-READER-V1.md`.

- **Development build.** EAS builds on this PC need `EAS_NO_VCS=1` (with git, the upload
  of the repository's history kept dropping): in Git Bash
  `EAS_NO_VCS=1 npx eas-cli build --profile development --platform <ios|android>`, in
  PowerShell `$env:EAS_NO_VCS=1; npx eas-cli build …`. `eas.json` pins Node 24.15.0 (npm
  11.12.1), and EAS runs `npm ci`, so after any `npm install` rewrite the lock with
  `npx npm@11.12.1 install --package-lock-only`. `.easignore` repeats `.gitignore` and
  adds `.claude/`, `.agents/`, `.commandcode/` (Windows symlinks EAS can't copy) and
  `material/`. Keep the splash plugin's `image`: without it Android's build fails at
  resource linking. Since D18 it sits in the plugin's `android` block, so iOS's launch
  screen is plain `bg` (design § 10.1) and Android keeps the logo until D34. Run
  `npx eas-cli@latest`: npx's cached `eas-cli` is 23.2.0 (27.11.0 is current). A
  `503 Service Unavailable` printed after "Computed project fingerprint" means the reply
  was lost, not the build: `eas-cli build:list` showed it running (2026-12-04), so check
  there before running the command again. (Decisions — 2026-09-25, "Development build";
  2026-12-04, "D18 as built".)
- **The GitHub repos are public.** Everything committed is readable by anyone and stays in
  history. No personal email address and no secret goes in a commit; commits are authored
  as the placeholder address in the global git config. Before every push, check what will
  be pushed against both env files' values, without printing them, and for email
  addresses other than the public support ones. (Decisions — 2026-10-02.)
- **The session-token claim.** When reads suddenly return nothing, check
  `{"metadata": "{{user.public_metadata}}"}` on the Clerk instance first (§ STOP).
- **NativeWind's rem was 14 on native,** so every Tailwind size drew at 87.5% on the phone.
  `inlineRem: 16` in `metro.config.js` fixed it (Decisions — 2026-10-01).
- **A Pressable with both `className` and a `style` function loses its styles**
  (§ Style Exception Rules; Decisions — 2026-10-07, "Prompt 26 as built").
- **Fast Refresh can't swap a plain component for a memoised one:** after such a change the
  phone showed "Object is not a function". Restart the app rather than trust the hot reload
  (Decisions — 2026-10-02, "Tab switches render less").
- **Android runs no JavaScript timer in the background.** A delayed retry, a token refresh
  or a debounce interval waits until the app returns. Retry at once while the app isn't
  active, and send from the recording call itself once the wait has passed (Decisions —
  2026-10-02, "Autoplay with the screen off stalled; fixed").
- **Clerk tokens are judged by the server's clock.** The owner's phone ran 59 seconds slow,
  so Clerk's cache held a token the server had already refused. `lib/token-age.ts` ages a
  token from its `iat` plus this phone's offset from the server, and `lib/supabase.ts`
  renews it past 40 seconds (Decisions — 2026-10-02).
- **Supabase's advisor flags every "own rows" policy with `auth_rls_initplan`.** It is a
  false positive of its text match: `EXPLAIN` shows the claim read once per query. Don't
  "fix" those policies (Decisions — 2026-09-23).
- **RevenueCat's Test Store** can't end a subscription early; a plan switch there is a new
  subscription beside the old one; renewals can reach RevenueCat minutes late; and a
  promotional grant made again after a revoke never shows active, so proofs use a fresh
  viewer for each grant (Decisions — 2026-10-01 and 2026-10-02).
- **Expo Go versus a development build:** Expo Go on Android has no remote push; Expo Go
  on the iPhone runs alerts with its own token and sells only Test Store purchases; and
  neither has every native capability of the app's own build (Expo Go's iPhone build
  lacked the background audio mode a real build declares). When something works in a real
  build and not in Expo Go, suspect Expo Go before the code, and prove it on a development
  build (Decisions — 2026-10-06 and 2026-10-07).
- **`git fetch` before trusting `origin/main`:** the owner edits READMEs directly on GitHub,
  so `main` can move with no local trace (D01, 2026-12-02).
- **Run `supabase functions download` only from an empty folder outside the repositories,**
  with `--workdir` that folder: it writes into `supabase/functions/<name>/` and would
  overwrite an uncommitted file (D01, 2026-12-02).

---

## Decisions — 2026-12-02

New entries go under a dated heading after the last one. A Decisions entry dated
2026-12-02 or earlier that isn't below is in `docs/AGENTS-READER-V1.md`.

- **The micro-drama pivot.** On 2026-12-01 the owner decided that Talebrim converts from
  the read-and-listen app to a vertical micro-drama app, and that the dashboard converts
  with it.
  - **What the documents rest on** (architecture § 0.2, accepted by the owner): money
    from Talebrim Unlimited plus coins, a daily reward and one free episode per series
    after a wait, with rewarded ads later; Talebrim's audience; Cloudflare Stream for
    video; the read-and-listen app retired in stages, with the live dashboard and public
    pages working throughout; the name Talebrim with a new logo; Clerk, Supabase,
    RevenueCat and PostHog kept; the same dashboard repository converting; no invented
    urgency, rankings or tricks; prices set in the stores and shown in each viewer's
    currency, with the same coins everywhere.
  - **D01's answers** (2026-12-02, "yes to all"), by question number:
    - **1 ·** Talebrim creates every series itself, and only its admins upload them,
      through the dashboard: no licensed content and no viewer video, so no DRM; no
      AI-made series before launch.
    - **2 ·** Cloudflare Stream: the account and Stream now.
    - **3 ·** Supabase Pro with Small compute before D17's phone tests; Medium only if
      videos start slowly.
    - **4 ·** `expo-video`: approved.
    - **5 ·** Sign in with Apple, native on iOS: Apple's own button
      (`expo-apple-authentication`).
    - **6 ·** `expo-haptics`: approved. **6a ·** `expo-clipboard`: approved.
    - **7 ·** Text size: content to 200%, controls over video and tab labels to 1.5×.
    - **8 ·** Inter replaces Fraunces, Literata and Atkinson Hyperlegible.
    - **9 ·** The bundle ID `com.talebrim.app`. **10 ·** iPhone only in v1.
    - **11 ·** Comments are on at the first submission, and the owner checks reports
      every day.
    - **12 ·** A designer gets the logo and app icon brief now.
    - **13 ·** The Apple Developer Program for Nouvrix LLC: enrolled on 2026-12-02.
    - **Also decided:** PostHog's crash plugin with the SDK version it needs; "watch 5
      episodes" stays, with limits; the Terms become "Terms of Use", and a significant
      change is announced by email first. The series README, "The owner's decisions",
      holds the same list.
  - **The testing order:** the iPhone first, through every app prompt; Android in one
    pass, D32a, before D33.
  - **Where things are:** the plan, `docs/MICRO-DRAMA-ARCHITECTURE.md`; the look,
    `docs/MICRO-DRAMA-DESIGN.md` and the private design canvas it links; the build order,
    `prompts/drama/`; the read-and-listen app's AGENTS.md, `docs/AGENTS-READER-V1.md`,
    and its architecture, `docs/ARCHITECTURE.md`; its code, the tag `reader-v1-final`.
- **D02 as built.** Run on 2026-12-02 at the owner's "Implement it", as reviewed the same
  day (`prompts/drama/D02 — Rewrite AGENTS.md for the micro-drama app.md`).
  - **The move:** `git mv AGENTS.md docs/AGENTS-READER-V1.md`, with one history line at
    its top and nothing else changed. `CLAUDE.md` still loads `@AGENTS.md`, now this file.
  - **This file:** about 1,080 lines and 58 KB, against 8,590 lines and 571 KB before. That
    is over D02's aim of 700–1,000 lines, because the phone instructions are kept nearly
    word for word, as D02 asks. Its sections: the product and branches, the seven rules,
    the owner reminders, the stack, the working rules, where code goes, the UI rules with
    Colors, the styling, NativeWind and style-exception rules, the quality bar,
    accessibility, images, state, data and migrations, Supabase, identity, Clerk,
    Connecting, video, billing and coins, content, TypeScript, simplicity, components,
    linting, the phones, communication, constraints, the standing lessons, this log, and
    the final reminder.
  - **Thirteen standing lessons** are carried, with the two titles the series cites
    ("Development build", "The GitHub repos are public").
  - **The citation check:** 76 distinct citations of AGENTS.md in `prompts/drama/` and
    the two micro-drama docs. Every one that exists today resolves, in this file, in
    `docs/AGENTS-READER-V1.md` or in the dashboard's AGENTS.md. The rest are the "as
    built" entries later prompts will write.
  - **The dashboard's AGENTS.md** gained "The micro-drama conversion" after its Project
    Overview, and nothing else.
  - **Checks:** every § reference resolves (47 to the docs); no current rule names the
    reader's tables or code outside the legacy lines; the leak check found only expected
    matches; `typecheck` and `lint` are clean and 648 tests pass in 40 suites, with
    nothing in `src` changed.
  - **Committed** on 2026-12-02 at the owner's "commit D02": one commit on `micro-drama`
    with D02's revised prompt, and the dashboard's section in one commit on its `dev`.
- **D03 as built.** Run on 2026-12-02 at the owner's "Implement it", as reviewed the same
  day (`prompts/drama/D03 — The catalogue.md`). Dashboard repository only; in this
  repository only `src/types/database.ts` was regenerated. The entry sits under this
  heading rather than a new one because the build fell on the heading's own date.
  - **The owner's two defaults:** `default_free_episodes` 10 and
    `default_coins_per_episode` 20, both as recommended.
  - **The files,** pushed with the owner's yes, which named `activity_log`'s two new
    columns: `20261202080331_drama_catalog_tables.sql`,
    `20261202080338_drama_catalog_views.sql`, `20261202080344_drama_catalog_storage.sql`
    and `20261202080350_drama_catalog_broadcast.sql`, with
    `supabase/verify/drama_catalog_rls.sql`. The history is 30 migrations, local and
    remote alike.
  - **The objects:**
    - Tables `series`, `video_assets`, `episodes` (with `episodes_id_series_id_key`,
      `unique (id, series_id)`, for D04's and D05's foreign keys), `tags`, `series_tags`
      and `app_config` (one row, `id = 1`), with RLS on all six. Admins (`is_admin()`)
      select, insert, update and delete `series`, `episodes`, `tags` and `series_tags`;
      they read `video_assets`, and read and update `app_config`'s row, with no insert or
      delete (no grant for either). Viewers read and write none of it, `anon` holds
      nothing, and `service_role` keeps ALL.
    - `activity_log` gained `series_id` and `episode_id` (nullable, on delete set null,
      indexed). `book_id`, `chapter_id` and its two policies are unchanged.
    - Triggers: `set_updated_at()` on the five tables; `series_set_published_at`, on the
      existing `set_published_at()` (so D35 keeps that function); and
      `episodes_set_access`, on the new `set_episode_access()` (plpgsql, empty
      `search_path`, run as the caller). It fills a missing access on insert only, and
      gives a row whose series doesn't exist `locked`, so the foreign key refuses it
      (23503) rather than the null check.
    - Views `episodes_catalog` (exactly `id, series_id, number, title, access,
      duration_seconds, published_at, has_captions, thumbnail_seconds`: the one
      definition of a live episode) and `series_catalog` (22 columns, ending `tags`,
      `episode_count`, `free_episode_count`, `latest_episode_at`). Both are
      `security_invoker = off, security_barrier = on`, with SELECT for `anon` and
      `authenticated` only.
    - Buckets `posters` (public, 2 MB, `image/webp`; `posters_read` to `public`, and
      `posters_insert`, `_update` and `_delete` for admins) and `captions` (private,
      10 MB, `text/vtt`; `captions_read` for admins only).
  - **For D17, exactly as built:**
    - `reader_config()` returns one JSON object with exactly `poster_cdn_domain`
      (`https://fwjrdzzdtshbqrfkgivd.supabase.co`), `default_coins_per_episode`,
      `min_supported_app_version` (null) and `social_proof` (`like_count_min` 1,
      `comment_count_min` 1, `new_label_days` 14, `rising_top_percent` 10,
      `rising_min_viewers_24h` 200, `top_in_tag_min_series` 20), or null without the
      row. `anon` and `authenticated` execute it. It generates as `Returns: Json`, so the
      app parses the answer as untrusted data.
    - The broadcast: `public.broadcast_series_change()` on ten statement-level triggers
      (`series_broadcast_insert`, `_update` and `_delete`, the same three for `episodes`
      and `series_tags`, and `video_assets_broadcast_update`). Private topic
      `drama_catalog`, event `catalog_changed`, payload `{"series_ids": [...],
      "episode_ids": [...]}`: `series_ids` is never empty, and `episode_ids` is `[]` for
      a series or tag change and `null` past 100 ids. **Found at the build:
      `realtime.send()` adds the message's own `id` to the payload,** so a received
      payload has the keys `episode_ids`, `id` and `series_ids`. The parser must ignore
      keys it doesn't use, as today's `parseCatalogChange()` does. The select policy is
      `viewers receive drama catalogue broadcasts`; there is no insert policy.
  - **The verify script: 379 checks.** The page's minimum, plus the tables' grants, the
    tags' tie-break, a tag turned off, a published series with no episode, and each
    broadcast branch: a series update and take-down, a draft's silence, an episode
    update and delete, a draft episode's silence, a tag change, captions arriving, a
    pending video's silence, a video leaving ready, and 101 episodes giving `null`. Its
    Realtime checks ran live on every run, because today's partition already existed
    (2026-12-01 to 12-05), so none said `none live`. A copy with `live` forced false
    passed with 22 `none live` rows.
  - **Rehearsed first,** inside a transaction that rolled back: 379 of 379 after one fix
    to the script (`confdeltype` needs a cast). Each broken copy failed it: no `ready`
    filter (16 failures), `anon` reading `series` (2), `security_invoker` on (34), every
    episode free (3). The live database had no new object afterwards.
  - **Live:** `drama_catalog_rls` 379 of 379, after the push and again after Part D;
    `reader_tables_rls` 47, `new_chapter_alerts_rls` 67, `audio_read_policy` 27,
    `entitlements_rls` 31, `locked_text_rls` 29, `books_published_at` 31.
  - **Types:** the baseline, regenerated into the scratchpad before the push, differed
    from each committed file by 33 lines (7 removed, 26 added: PostgREST 14.17,
    `ComputedFields: never`, `Args: Record<PropertyKey, never>`), as the review found.
    After the push both `src/types/database.ts` files were regenerated (the dashboard's
    from Git Bash, this one with `npm run types:gen`). Against the baseline each adds
    402 lines and removes none, the same 402 in both: six tables, two views,
    `reader_config`, and `activity_log`'s two columns and relationships. The refresh
    travels with them into the commit.
  - **Gates:** the dashboard's `typecheck`, `lint` (0 errors, its 4 warnings) and
    `build`; this app's `typecheck`, `lint` and 648 tests in 40 suites.
  - **HTTP proofs, 34 of 34,** from a scratch script with a throwaway viewer made through
    Clerk's Backend API and deleted afterwards:
    - The guest read both views and `rpc/reader_config` (200, the four keys), and was
      refused all six tables (401, 42501). The viewer read `series` as `[]` and was
      refused an insert (403, 42501).
    - A test series made with the service key (its episode 1 defaulted to free) was
      invisible as a draft. Published, it showed `episode_count` 1 with no vendor field.
    - The viewer joined the private `drama_catalog` topic and received `catalog_changed`
      naming the series on publish and on delete; the guest's join failed
      (Unauthorized).
    - A WebP poster was served by its public URL with no token (`max-age=31536000`); the
      viewer's upload was refused (403), and a PNG was refused by the bucket (415). A
      caption was refused to the guest and the viewer, and served by a signed URL.
    - Nothing remained afterwards: no test row, probe or Clerk user.
  - **Different from the page:** this entry's heading and the payload's `id` (both
    above); `app_config`'s value columns have no column defaults, because the values
    are the row's (later groups' columns come with defaults, as the page says); the
    bucket insert has no `on conflict`, so an unexpected bucket fails the migration
    rather than being kept; and the storage teardown notes that Storage now refuses a
    direct delete from `storage.buckets` and `storage.objects` unless the transaction
    sets `storage.allow_delete_query`.
  - **Found, not changed:** `activity_log` still carries the project's default ALL grants
    for `anon` and `authenticated`, TRUNCATE included. RLS governs its rows and
    PostgREST can't send a TRUNCATE, so the API can't reach it; revoking it changes a
    dashboard table, which is the owner's call.
  - **Committed** on 2026-12-02 at the owner's "commit D03": one commit on `micro-drama`
    (this entry, the regenerated types, D03's revised prompt and the series README's
    baseline rule), and one on the dashboard's `dev` (the four migrations, the verify
    script, its regenerated types and its AGENTS.md notes).
- **D04 as built.** Run on 2026-12-02 at the owner's "Implement it", as reviewed the same
  day (`prompts/drama/D04 — Viewer rows and likes.md`). Dashboard repository only; in this
  repository only `src/types/database.ts` was regenerated.
  - **The files,** pushed with the owner's yes: `20261202092039_drama_viewer_rows.sql` and
    `20261202092047_drama_episode_likes.sql` (the proposed names), with
    `supabase/verify/drama_viewer_rows_rls.sql`. The history is 32 migrations, local and
    remote alike.
  - **The objects** (every *proposed* name built as proposed):
    - `watch_progress`: `user_id` (text, defaults to the caller), `episode_id`, `series_id`
      → `series`, `position_seconds` ≥ 0, `duration_seconds` (nullable, ≥ 0), `completed`
      (default false), `updated_at`, `created_at`. Primary key `(user_id, episode_id)`; the
      pair key `watch_progress_episode_id_series_id_fkey` → `episodes (id, series_id)`,
      cascading on delete and update; indexes `(user_id, updated_at desc)`, `(user_id,
      series_id)`, `(episode_id, series_id)`, `(series_id)`.
    - `follows`: `user_id`, `series_id` → `series`, `created_at`; primary key `(user_id,
      series_id)`, index `(series_id)`.
    - `viewer_profiles`: `user_id` primary key, `taste_tag_ids uuid[]` (default `{}`, at
      most 50), `created_at`, `updated_at` (`viewer_profiles_set_updated_at`).
    - `episode_likes`: `user_id`, `episode_id`, `series_id`, `created_at`; primary key
      `(user_id, episode_id)`, the same pair key; indexes `(user_id, series_id)`,
      `(episode_id, series_id)`, `(series_id)`.
    - `episode_like_counts`: `episode_id` primary key → `episodes` (cascade), `like_count`
      ≥ 0, kept only by `count_episode_like()` (security definer; trigger
      `episode_likes_count`, after insert or delete; a delete never goes below 0 and never
      inserts).
    - `episodes_catalog` gained `like_count` (0 when none) as its tenth column; its nine
      columns, options and grants are as they were, and `series_catalog` is unchanged.
    - Access: RLS on all five. `authenticated` holds select, insert, update and delete on
      `watch_progress` and `follows`; select, insert and update on `viewer_profiles`;
      select, insert and delete on `episode_likes`; select on `episode_like_counts`, whose
      one policy is `is_admin()`. Every viewer-table policy is `user_id = (select auth.jwt()
      ->> 'sub')` with no `is_admin()` branch; a like's insert also needs the episode in
      `episodes_catalog`. `anon` holds nothing on the five; `service_role` keeps ALL.
  - **For D07 and D21, exactly as built:**
    - **The progress clock** (`set_progress_clock()`, trigger `watch_progress_set_clock`,
      before insert or update): `updated_at` is `clock_timestamp()` on every write, whatever
      the client sent, the owner's and the service role's included; `created_at` is the
      first write's time, kept on every update and upsert. D07 counts "started an episode"
      by `created_at`.
    - **`merge_guest_progress(p_rows jsonb)`** returns `jsonb` (`Json` in the types).
      `p_rows` is a JSON array of at most 200 elements, newest first, each
      `{"episode_id": "<uuid>", "position_seconds": <number ≥ 0>, "duration_seconds":
      <number ≥ 0, null or absent>, "completed": <boolean>}`; other keys are ignored. It
      answers `{"inserted": n, "skipped": n}`, every element counted once: malformed
      elements, repeats, unknown episodes and episodes the caller already has a row for
      are skipped (the server's row wins); the rest are inserted oldest first, with the
      episode's own `series_id`. No caller: 42501. Not an array, or more than 200: 22023.
    - **`continue_watching(p_limit int default 20)`** returns `series_id, episode_id,
      episode_number, position_seconds, last_episode_id, last_episode_number, updated_at`:
      one row per series the caller watched, over live episodes only, newest first. It
      keeps caught-up series (History needs them), with `episode_id`, `episode_number`
      and `position_seconds` null. `p_limit` is clamped to 1–100 (null means 20); without
      a caller, no row. **The generated type shows those three as non-null:** D21 treats
      them as nullable.
    - Both functions are security definer with an empty `search_path`, executable by
      `authenticated` (and `service_role`, which has no caller); `continue_watching` is
      `stable`, so PostgREST answers a GET too.
  - **The verify script: 240 checks.** The page's list, plus the tables' grants, policies,
    keys, indexes and triggers; ten malformed merge elements; 200 rows accepted; `p_limit`
    0 and null; a progress row and a follow landing on a non-live episode or a draft
    series; a row moved to another series refused (23503).
  - **Rehearsed first,** inside a transaction that rolled back: 240 of 240, and the seven
    older scripts passed over the new migrations. Each broken copy failed it: a like policy
    without the live check (10 failures), a delete branch that upserts (5: deleting an
    episode and a series failed with 23503), `set_updated_at()` as the clock (13), a clock
    that leaves `created_at` to the client (4). Nothing stayed.
  - **Live:** `drama_viewer_rows_rls` 240 of 240; `reader_tables_rls` 47,
    `new_chapter_alerts_rls` 67, `audio_read_policy` 27, `entitlements_rls` 31,
    `locked_text_rls` 29, `books_published_at` 31, `drama_catalog_rls` 379.
  - **Types:** the baseline, regenerated before the push, matched both committed files
    exactly. After the push each `src/types/database.ts` gained 215 lines and lost none, the
    same 215 in both: the five tables with their relationships, `like_count` on
    `episodes_catalog`, `continue_watching` (rows) and `merge_guest_progress` (`Json`).
  - **Gates:** the dashboard's `typecheck`, `lint` (0 errors, its 4 warnings) and `build`;
    this app's `typecheck`, `lint` and 648 tests in 40 suites.
  - **HTTP proofs, 33 of 33,** with two throwaway viewers made through Clerk's Backend API
    and a test series made with the service key; afterwards no viewer row, series, video or
    Clerk user remained.
    - Progress: an insert carrying times of 2000-01-01 came back with the server's (equal)
      times; D21's upsert (`on_conflict=user_id,episode_id`, `resolution=merge-duplicates`)
      moved `updated_at` and kept `created_at`; B read `[]`; the guest got 401.
    - Likes: A's like 201 and the guest read `like_count` 1; B's made 2; A again 409
      (`23505`), and with `resolution=ignore-duplicates` 201 with nothing changed; the
      scheduled episode 403 (`42501`); A's delete made 1; the guest's like 401; a viewer
      reads no count row and can't write one.
    - My List and tastes: a follow added, added again with ignore-duplicates (still one
      row) and removed; a profile upserted twice (one row).
    - The functions: `rpc/merge_guest_progress` answered `{"inserted": 1, "skipped": 3}`
      and kept the server's row; `rpc/continue_watching` resumed at episode 2, 15 s; B saw
      none of A's; the guest got 401 from both; `service_role` got no row and 42501.
    - **Timing,** from this PC on `t3.nano`: like insert median 348 ms (336–380), delete
      352 ms (328–360), against § 5.3's 800 ms.
  - **Different from the page:** `episode_like_counts` is made before `episode_likes`, on
    purpose. Postgres runs the cascades from `episodes` in the order their keys were made,
    so an episode's count row goes before its likes, and the "never inserts" rule is what
    keeps an episode delete working (the broken copy proved it). A repeat in the merge
    counts as its first *well-formed* element: a malformed first copy doesn't hide a later
    good one.
  - **Found, not changed (for D07's review):** a guest's history merged at sign-in gets
    `created_at` from the merge, so `viewers_24h` would count that viewer as starting each
    merged series that day (once per series; at most 200 rows).
  - **Committed** on 2026-12-02 at the owner's "commit D04": one commit on `micro-drama`
    (this entry, the regenerated types and D04's revised prompt), and one on the
    dashboard's `dev` (the two migrations, the verify script, its regenerated types and its
    AGENTS.md bullet).
- **D05 as built.** Run on 2026-12-02 at the owner's "Implement it with 30 days and 15%",
  as reviewed the same day (`prompts/drama/D05 — Money and the lock rule.md`). Dashboard
  repository only; in this repository only `src/types/database.ts` was regenerated.
  - **The owner's two values:** `earned_coin_expiry_days` 30 and
    `rest_of_series_discount_pct` 15, as the columns' defaults and the row's values.
  - **The files,** pushed with the owner's yes: `20261202120324_drama_money_tables.sql`,
    `20261202120332_drama_money_functions.sql` and
    `20261202120338_drama_expire_earned_coins_schedule.sql` (the proposed names), with
    `supabase/verify/drama_coins.sql` and `supabase/verify/drama_playback_grants.sql`. The
    history is 35 migrations, local and remote alike.
  - **The tables,** RLS on all six, `anon` holding nothing, `service_role` keeping ALL:
    - `coin_packs`: `product_id` key (`^[a-z0-9][a-z0-9_.]{0,99}$`), `coins` above 0,
      `bonus_coins`, `is_first_top_up`, `badge` (null or `best_value`), `sort`,
      `is_active`, times; `coin_packs_one_active_first_top_up_idx` allows one active first
      top-up. No price. Empty. `authenticated` selects `is_active or is_admin()` and writes
      only as an admin.
    - `coin_accounts`: `user_id` key (`^user_[A-Za-z0-9]+$`), `auto_unlock`, `debt` (at
      least 0), `first_top_up_at`, D06's `reward_timezone` and `last_timezone_change_at`.
    - `coin_lots`: `bucket` (`purchased`, `earned`), `original_amount`, `remaining`,
      `expires_at` (bought never, earned always), `source`, `source_ref`, unique
      `(source, source_ref)`; `created_at` is `clock_timestamp()`. Indexes
      `(user_id, bucket, expires_at) where remaining > 0`,
      `(expires_at) where bucket = 'earned' and remaining > 0` and
      `(user_id, created_at desc)`.
    - `coin_transactions`: `kind` (`credit`, `spend`, `expire`, `refund`, `adjust`),
      `amount` signed by kind, `balance_after` (at least 0), `episode_id`, `series_id` and
      `lot_id` without foreign keys, `note`; `created_at` is `clock_timestamp()`.
    - `episode_unlocks`: key `(user_id, episode_id)`, `source` (`coins`, `rest_of_series`,
      `wait`, `ad`, `gift`, `admin`), `coins_spent`; the pair key to
      `episodes (id, series_id)` restricts a delete and cascades an update.
    - `coin_pending_refunds`: `source_ref` key, `user_id`, `received_at`. No grant, no
      policy.
    - Viewers select their own rows of the four ledger tables (no admin branch) and write
      none. `app_config` gained the two columns (discount 0 to 50, expiry above 0);
      `reader_config()` and `has_active_plan()` are unchanged.
  - **For D06, D08, D09, D13 and D26, exactly as built:**
    - **The viewer's lock:** `pg_advisory_xact_lock(hashtextextended('viewer:' || <Clerk
      id>, 0))`, first in every function that writes money or an unlock, then everything
      re-read. `unlock_episode()` takes it before any answer, `already_open` included.
    - **Answers** carry `status`. `balance` is always
      `{"available", "purchased", "earned", "debt"}`: available is
      `greatest(0, purchased + earned - debt)`, and earned counts only lots ending after
      `now()`. Without a caller a viewer function answers `{"status": "unavailable"}` and
      `coin_history()` no rows.
    - **Internal,** executed by nobody but the functions: `episode_watch_state(p_episode_id,
      p_user_id)`; `coin_balance(p_user_id)`; `credit_coins(p_user_id, p_bucket, p_amount,
      p_source, p_source_ref, p_expires_at)` returns the lot's id, or null when that
      `(source, source_ref)` exists, makes the account, repays debt from bought coins only
      and writes no transaction (D06 calls it and writes its own `credit`, with
      `balance_after` from `coin_balance()`); `spend_coins(p_user_id, p_amount, p_bucket)`
      takes earned coins by soonest expiry, then bought oldest first, and raises P0001 when
      short.
    - **The lock rule:** `can_watch_episode(p_episode_id)` answers `unavailable`, `free`,
      `unlocked`, `member` or `locked`, in that order. `playback_grants(p_user_id,
      p_episode_ids)` (`service_role`) returns `episode_id, access, video_asset_id,
      provider, provider_asset_id, thumbnail_seconds, caption_languages`, one row per
      distinct id in the order first asked (null ids skipped), the five video columns from
      the current video only for `free`, `unlocked` or `member`; over 10 distinct ids is
      22023.
    - **Viewers:** `unlock_quote(p_episode_id)` answers `{"status"}`, and when `locked`
      also `episode_id`, `series_id`, `episode_number`, `price`, `balance`, `rest`
      (`{"episodes", "full_price", "price"}`, null with one left), `wait` (null, at
      `-- TODO(wait)` for D06), `first_top_up_eligible`, `auto_unlock` and `packs`
      (`product_id`, `coins`, `bonus_coins`, `is_first_top_up`, `badge`, `sort`; the first
      top-up first, only when eligible). `unlock_episode(p_episode_id, p_expected_price)`:
      `unavailable`, `already_open` with `access`, `price_changed` with `price`,
      `insufficient` with `balance` and `price`, `unlocked` with `balance`.
      `unlock_rest_of_series(p_series_id, p_expected_price)`: `unavailable` (not published,
      or one left), `already_open` (a member, or none left), `price_changed` with `price`
      and `episodes`, `insufficient` with `balance`, `price` and `episodes`, `unlocked` with
      `episodes` and `balance`; one `spend` noted with the count. `set_auto_unlock(p_on)`:
      `saved` with `auto_unlock`; null is 22023. `coin_summary()`: `status` `ok`,
      `balance`, `expiring` (the next 5 earned lots' `coins` and `expires_at`),
      `auto_unlock`, `first_top_up_eligible`. `coin_history(p_before, p_limit)`: `id, kind,
      amount, balance_after, episode_id, series_id, note, created_at`, newest first, 1 to
      100 rows (30 by default).
    - **The server:** `credit_coin_purchase(p_user_id, p_product_id, p_transaction_id)`:
      `invalid`, `unknown_product`, `already_credited`, `credited` or `refunded`, all but
      `invalid` with `balance`; a pack that is off still credits; any purchase sets
      `first_top_up_at` if empty; the `credit` is noted with the product id.
      `refund_coin_purchase(p_user_id, p_transaction_id)`: `invalid`, `pending`,
      `already_refunded` or `refunded`, the last two with the lot owner's `balance`.
      `expire_earned_coins()`: `{"viewers", "lots", "coins", "skipped"}`, at most 500
      viewers a run, oldest expiry first, run by `expire-earned-coins` at `15 * * * *` as
      `postgres`.
    - **Admins** (42501 for anyone else): `admin_viewer_summary(p_user_id)`: `status` `ok`,
      `user_id`, `account` (`auto_unlock`, `debt`, `first_top_up_at`, or null), `balance`,
      `lots` (200), `transactions` (100), `unlocks` (200: `series_id`, `episode_id`,
      `source`, `coins_spent`, `created_at`), `plan` (the entitlements row without
      `user_id`, or null). `admin_adjust_coins(p_user_id, p_amount, p_bucket, p_reason)`:
      `invalid`, `insufficient` with `coins`, or `adjusted` with `balance`; the reason is
      the transaction's `note`, and one `activity_log` row by the admin reads
      "`<Clerk id>` — coins adjusted: +50 earned. Reason: …" (*proposed* copy). It names
      the viewer by Clerk id only (D08's step 14, D15).
  - **The verify scripts:** `drama_coins.sql` 339 checks, `drama_playback_grants.sql` 60.
    Beside the page's list: the structure and every check constraint, `has_active_plan()`'s
    hash and `reader_config()`'s four keys, the admin's pack writes, the history's paging,
    an odd split (13% off: 104.4 rounded up to 105, split 18, 18, 18, 17, 17, 17), and the
    cap, with 501 fake viewers.
  - **Rehearsed first,** once per script, inside a transaction that rolled back: 339 and 60
    after one fix to the coins script (its `set_auto_unlock()` lock check used S, whose key
    S's earlier unlock had taken; a fresh viewer C does it now). Each broken copy failed:
    `unlock_episode` without the lock (2 failures), bought coins first (13), a refund with
    no debt (12), `credit_coins` without `on conflict` (2), a locked episode given its
    video (8). The eight older scripts passed over the three files. Nothing stayed.
  - **Live:** `drama_coins` 339 of 339, `drama_playback_grants` 60 of 60;
    `reader_tables_rls` 47, `new_chapter_alerts_rls` 67, `audio_read_policy` 27,
    `entitlements_rls` 31, `locked_text_rls` 29, `books_published_at` 31,
    `drama_catalog_rls` 379, `drama_viewer_rows_rls` 240. `has_active_plan()` is
    byte-identical to its saved copy.
  - **Types:** the baselines matched both committed files. After the push each gained 312
    lines and lost none, the same in both: six tables, `app_config`'s two columns and the
    17 functions (the four internal ones show too). **The generated types mark
    `playback_grants()`'s five video columns and `coin_history()`'s `episode_id`,
    `series_id` and `note` non-null:** D09 and D26 treat them as nullable.
  - **Gates:** the dashboard's `typecheck`, `lint` (0 errors, its 4 warnings) and `build`;
    this app's `typecheck`, `lint` and 648 tests in 40 suites.
  - **HTTP proofs, 29 of 29,** with throwaway viewers A, B and S made through Clerk's
    Backend API, an 18-episode test series and two turned-off packs; afterwards no row,
    pack, series, video or Clerk user remained. Five unlocks of one episode at once: one
    `unlocked`, four `already_open`, one row, one spend. B with 20 coins, five episodes at
    once: one `unlocked`, four `insufficient`. Refusals read from the body (guest 401,
    viewer 403, both 42501). **Timing,** from this PC on `t3.nano`: `unlock_quote` median
    355 ms (336–577), `unlock_episode` 352 ms (342–378), within § 5.3's 400 ms and 1.5 s.
  - **Different from the page:** `playback_grants()` is plpgsql, not sql, because it must
    raise 22023 (every column qualified); an extra index,
    `coin_lots_user_id_created_at_idx`, because the page's two lot indexes are partial and
    the admin summary and D08's cascade read every lot; `coin_summary()` nests its numbers
    as `balance` (step 7's rule), so D26 reads one shape from either function;
    `credit_coin_purchase()`'s `invalid` and `refund_coin_purchase()`'s `pending` carry no
    balance; `expire_earned_coins()` answers without a `status`;
    `refund_coin_purchase()` takes the owner's lock too if a purchase lands for another
    viewer between its two reads; the coins script adds callers Z and C.
  - **Found, not changed:** a purchase refunded before it was credited still sets
    `first_top_up_at` (the page's order), which stops buy, refund, buy again; and
    `drama_coins.sql` runs the expiry for real inside its rollback, so real expired lots'
    owners are locked for the seconds it runs.
  - **Committed and pushed** on 2026-12-02 at the owner's "commit and push": three commits
    on `micro-drama` (D05's revised prompt, the regenerated types, this entry) and two on
    the dashboard's `dev` (the migrations with their verify scripts and types; its
    AGENTS.md bullet), with Conventional Commits subjects at the owner's request. Both
    `main`s untouched.
- **The iPhone's development build.** On 2026-12-02 the owner's Expo Go had updated to
  SDK 58, which refuses this SDK 57 project, and Apple allows only the latest Expo Go on a
  device. Offered a development build now, a Safari preview, or an SDK 58 upgrade, the
  owner chose the development build. D18's iOS build was brought forward, without D18's
  native modules.
  - **`app.json`:** D18's `ios` block (`bundleIdentifier` `com.talebrim.app`,
    `supportsTablet` `false`), plus `infoPlist.ITSAppUsesNonExemptEncryption: false`,
    written by EAS when the owner answered its export-compliance question (only standard
    encryption: true for Talebrim). D18 had left that declaration for D34; it is now made.
    EAS also copied `expo-audio`'s three Android permissions into `android.permissions`.
    They were removed, since the plugin adds them and Android's introspection is identical
    without them.
  - **The first build failed** (EAS build `11df4a85…`): Xcode 26.6 called `Pods.xcodeproj`
    damaged. React Native's `spm.rb`, adding `@clerk/expo` 4.6.8's Swift packages (ClerkKit
    and ClerkKitUI, clerk-ios 1.5.4), created an object whose sequential UUID collided
    with the Pods project's root, so Xcode built only the app target ("no such module
    'Expo'"). expo-modules-autolinking 57.0.14 fixed it (collision-safe UUIDs before the
    Podfile's `post_install`); the project had 57.0.13.
  - **The fix:** `npx expo install --fix` moved twelve packages to SDK 57's current
    patches (`expo` 57.0.34 with autolinking 57.0.18, `expo-router` 57.0.32,
    `expo-notifications` 57.0.26, `expo-dev-client` 57.0.22, `expo-splash-screen` 57.0.12,
    `@expo/ui` 57.0.26, and `expo-auth-session`, `expo-crypto`, `expo-glass-effect`,
    `expo-linking`, `jest-expo`, with `expo-constants` following). React Native 0.86.3 and
    NativeWind 5.0.0-rc.0 are unchanged. The lock was rewritten with npm 11.12.1.
    `expo-doctor` passes 20 of 21: its one note, `expo-asset` as a peer of `expo-audio`,
    is autolinked through `expo`. Typecheck, lint, 648 tests in 40 suites and the iOS
    export pass.
  - **The second build** (`aa1c5584…`) finished in about 8
    minutes on `macos-tahoe-26.5-xcode-26.6`; `ExpoAudio` compiled from source. Installed
    on the owner's iPhone XR, the app loaded over Metro (2,940 modules), signed in with live
    data. EAS holds the Nouvrix LLC team's distribution certificate, the ad hoc profile and
    the push key.
  - **For D18:** the `ios` block and the credentials exist, so D18 installs its native
    modules and rebuilds once. **For D32a:** the Android development build predates these
    patch updates.
- **D06 as built.** Run on 2026-12-02 at the owner's "Implement it", as reviewed the same
  day (`prompts/drama/D06 — Rewards and free after a wait.md`). Dashboard repository only;
  in this repository only `src/types/database.ts` was regenerated.
  - **The owner's values,** given at the build, all as recommended: the ladder 10, 15, 15,
    20, 20, 25, 35, one streak saver, the wait on at 24 hours. They are the new columns'
    defaults and the row's values.
  - **The files,** pushed with the owner's yes: `20261202155214_drama_rewards.sql` (the
    proposed name) and `supabase/verify/drama_rewards.sql`. `drama_coins.sql` turns the wait
    off for its run, its check now reading "wait is null while the wait is off", and keeps
    its 339 checks. The history is 36 migrations, local and remote alike.
  - **The tables,** RLS on all three, `anon` holding nothing, `service_role` keeping ALL:
    - `reward_tasks`: `slug` key (`^[a-z0-9_]{2,40}$`), `label`, `description` (default
      `''`), `coins` above 0, `cadence` (`once`, `daily`), `rule`, `sort` (0), `is_active`
      (false). `rule` is exactly `{"type", "count"}`: `follows` or `episodes_finished`, and
      a whole number above 0 of at most nine digits; a missing, extra or mistyped key is
      23514. `authenticated` selects `is_active or is_admin()` and writes only as an admin.
      Nothing is seeded.
    - `daily_checkins`: key `(user_id, local_date)`, `streak_day` 1 to 7, `coins` at least
      0, `used_streak_saver`, `created_at`. `task_claims`: key `(user_id, task_slug,
      period_key)`, `coins`, `created_at`; `task_slug` references `reward_tasks`, restrict on
      delete and update. Both check the Clerk id's format. Viewers select their own rows, no
      admin branch; only the functions write.
    - `app_config` gained `daily_reward_ladder` (seven values from subscript 1, none null or
      below 0), `streak_saver_per_week`, `wait_unlock_enabled` and `wait_unlock_hours`.
      `reader_config()` is unchanged.
  - **For D28, D13 and D26, exactly as built** (every proposed name and word kept):
    - `daily_reward_status(p_timezone)`: `status` `ok` or `invalid_timezone`, with
      `claimed_today`, `streak_day`, `coins`, `days_in_a_row`, `savers_left`, `ladder`,
      `timezone`, `next_reset_at`, `seconds_until_reset` (rounded up) and
      `earned_coin_expiry_days`; `unavailable`, alone, without a caller.
    - `claim_daily_reward(p_timezone)`: `claimed` (with `saver_used` too), `already_claimed`
      or `invalid_timezone`, each with those keys as they stand after the call;
      `unavailable`.
    - `task_status()`: rows of `slug, label, description, coins, cadence, target, progress,
      claimed`, by `sort` then `slug`. `coins` is what it pays: an `episodes_finished` task
      at most `floor(sum(daily_reward_ladder) / 14)`, 10 today, and 0 while the ladder's sum
      is below 14. `claim_task(p_slug)`: `unavailable`, `already_claimed`, `not_done` with
      `progress` and `target`, or `claimed` with `coins`.
    - `wait_unlock_status(p_series_id)`: whole seconds, rounded up; **null when the wait is
      off or there is no caller, though the generated type says `number`.**
      `claim_wait_unlock(p_episode_id)`: `unavailable`, `disabled`, `not_locked`,
      `subscribed`, `cooldown` with `seconds_left`, or `claimed` with the next wait's
      `seconds_left`.
    - `unlock_quote()`'s `wait`: null while the wait is off, else `{"seconds_left",
      "hours"}`, 0 seconds meaning "Watch free now". Nothing else in the function changed,
      and its `TODO(wait)` is gone.
    - The lots: source `daily_reward`, ref `<user id>:<YYYY-MM-DD>`; source `task`, ref
      `<user id>:<slug>:<period key>`. The credits' notes: `daily_reward`, and the slug.
  - **Settled at the build,** where the page left room:
    - an `invalid_timezone` answer is judged in the stored zone, or UTC without one;
    - the first stored zone is no change (`last_timezone_change_at` stays null), and an
      accepted zone is stored even when the claim is `already_claimed`;
    - `days_in_a_row` counts check-ins, so a bridged day isn't one of them;
    - a task's count stops at its target, so a screen never reads "7 of 3" and a long
      history isn't checked to its end;
    - `claim_task()` reads `task_status()`, and `claim_daily_reward()` reads
      `daily_reward_status()`, under the lock: one rule each.
  - **The verify script: 385 checks.** The page's list, plus the structure, every check
    constraint, the saver's setting at 0 and 2, a zone change that moves the date backwards,
    and a change of `wait_unlock_hours` reaching a running wait. Days pass by moving rows
    back (`pg_temp` helpers); it won't start in the two minutes before 00:00 or 10:00 UTC,
    where a finished episode could land on the next day. `set session_replication_role` is
    refused here (42501), so it stands the progress clock still by replacing
    `set_progress_clock()` inside its rollback.
  - **Rehearsed first,** once per script, rolled back: 385, and the ten older scripts passed.
    Each broken copy failed it (run before its last two checks were added): no cooldown (10
    failures), `floor` for `ceil` (6), a subscriber not recognised (4), a coin unlock
    starting the wait (4), no lock (4), the 20-hour rule off (12), the saver's window dropped
    (2) and its limit ignored (7), a `notifications` task allowed (2), the watching task
    uncapped (8), a locked episode counted (3). Nothing stayed.
  - **Live:** `drama_rewards` 385 of 385; `reader_tables_rls` 47, `new_chapter_alerts_rls`
    67, `audio_read_policy` 27, `entitlements_rls` 31, `locked_text_rls` 29,
    `books_published_at` 31, `drama_catalog_rls` 379, `drama_viewer_rows_rls` 240,
    `drama_coins` 339, `drama_playback_grants` 60.
  - **Types:** the baselines matched both committed files. After the push each gained 125
    lines and lost none, the same in both: three tables, `app_config`'s four columns and the
    six functions.
  - **Gates:** the dashboard's `typecheck`, `lint` (0 errors, its 4 warnings) and `build`;
    this app's `typecheck`, `lint` and 648 tests in 40 suites.
  - **HTTP proofs, 29 of 29,** with three throwaway viewers made through Clerk's Backend API,
    four test series and a turned-off pack; afterwards no row, pack, series, video or Clerk
    user remained. Five daily claims at once: one `claimed`, four `already_claimed`, one
    check-in, one lot. Five wait claims on five episodes: one `claimed`, four `cooldown`; on
    one episode: one `claimed`, four `not_locked`. A coin unlock and a wait claim of one
    episode at once, three times: one unlock row each, coins charged only in the two the coin
    unlock won. The guest was refused all six and `reward_tasks` (401, 42501). **Timing,**
    from this PC on `t3.nano`: `unlock_quote` median 352 ms (335–412), as before the wait;
    `daily_reward_status` 354 ms (341–383).
  - **Different from the page,** with the owner's yes at the push: `saver_used` in the
    `claimed` answer (§ 13.2's `daily_reward_claimed` and D28 read it) and `hours` in the
    quote's `wait` (D28's "every 24 hours", which may not be in code and which
    `reader_config()` doesn't carry).
  - **Found, not changed:**
    - D28's owner task 2 speaks of rows D06 put in `reward_tasks` and says no dashboard
      screen edits tasks: D06 seeds none, and D13 edits them. For D28's review.
    - The watching cap is per task: two active watching tasks pay up to it each. For D13.
    - A changed cadence opens a task again to those who claimed it, since the period key
      changes; a changed rule or amount reaches later claims only. For D13.
    - `pg_timezone_names` takes about 50 ms (500 ms cold), so a viewer with no stored zone
      pays it on every status call until their first claim.
    - `wait_unlock_hours` has no upper check, as the page says: above 596,523 hours the
      seconds don't fit an integer, and the claim and a running wait's quote raise. D13's
      form should bound it.
  - **Committed** on 2026-12-02 with the owner's yes, and pushed the same day: three commits
    on `micro-drama` (D06's revised prompt, the regenerated types, this entry) and two on
    the dashboard's `dev` (the migration with its verify scripts and types; its AGENTS.md
    bullet).
- **D07 as built.** Run on 2026-12-02 at the owner's "implement it", as reviewed the same
  day (`prompts/drama/D07 — Statistics and new-episode alerts.md`). Dashboard repository
  only; in this repository only `src/types/database.ts` was regenerated. D06 was committed
  first, with the owner's yes, as the page asks.
  - **What went live,** with the owner's one yes after the rehearsal, in this order:
    `20261202172153_drama_stats_and_alerts.sql`; the Edge Function `notify-new-episodes`
    (v1, `--no-verify-jwt --use-api`), called by hand before anything scheduled it; and
    `20261202173601_drama_notify_new_episodes_schedule.sql`. With
    `supabase/verify/drama_stats_and_alerts.sql` and a `[functions.notify-new-episodes]`
    entry in `supabase/config.toml`. The history is 38 migrations, local and remote alike.
  - **The objects** (every *proposed* name kept):
    - `series_stats`: § 9.6's columns, counts never below 0, ranks above 0. `anon` and
      `authenticated` hold `select`, and its one policy (`series_stats_select`) shows the
      rows whose series is in `series_catalog`; nobody but `service_role` and the job writes.
    - `compute_series_stats()` returns how many rows it wrote. Job `compute-series-stats`,
      `0 * * * *`, as `postgres`.
    - `episode_alerts` (`episode_id` key, `series_id`, `found_at`, `sent_at`, the pair key
      `episode_alerts_episode_id_series_id_fkey` cascading on delete and update) and
      `series_alerts` (`series_id` key, `last_sent_at`, which nothing reads as a cap). Server
      only: RLS on, no policy, no grant. Neither holds a viewer's id.
    - `notify_find_new_episodes()` (how many it recorded; one `catalog_changed` on
      `drama_catalog`, `episode_ids` null past 100, its send in a block of its own),
      `notify_due_series()` (`series_id, title, episodes, tokens`) and
      `notify_mark_episodes_sent(p_series_id, p_episode_ids, p_sent)`. These and
      `compute_series_stats()` are `service_role`'s alone.
    - Job `notify-new-episodes`, `* * * * *`: `net.http_post` with the secret read from
      Vault's `notify_new_chapters_secret`, 60 seconds.
  - **For D22, exactly as built:** the channel `episode-alerts`; `data` `{"series_id",
    "episode_id"}`, the episode the alert's lowest-numbered; `priority` high, `sound`
    default. The words (copy for the owner): "New episode of {series}" with "Episode 8: The
    Bite" or "Episode 8"; "3 new episodes of {series}" with "Episodes 8–10", or "Episode 3
    and 2 more" for scattered numbers. A blank title counts as none. The series title is as
    stored, and on an iPhone only the viewer's own Show Previews setting hides it.
  - **Settled at the build:** a row made exactly 24 hours (or 7 days) ago is out of the
    count; the main tag is the first of `series_catalog.tags`; a step marks only the
    episodes it names, and only in the series it names.
  - **The verify script: 138 checks.** The page's list, plus the structure, no trigger on
    `series` or `episodes` but D03's, 101 episodes giving null, and a phone that moves to
    another follower. Its seeds' progress is written with `set_progress_clock()` standing
    still (D06's way), and its broadcast checks count only the messages after a mark.
  - **Rehearsed first,** once per script with both files' SQL, rolled back: 138, and the
    eleven older scripts passed. Each broken copy failed it: a sent episode due again (2
    failures), a non-follower's phone (4), a draft's or scheduled episode found (6), no
    broadcast (2), the ids listed past 100 (1), every unsent episode marked (4), a draft's
    stats readable (3), a step for viewers (3), shared ranks (1), a viewer counted twice
    (3), an inactive main tag (1). Nothing stayed.
  - **Live:** `drama_stats_and_alerts` 138 of 138; `reader_tables_rls` 47,
    `new_chapter_alerts_rls` 67, `audio_read_policy` 27, `entitlements_rls` 31,
    `locked_text_rls` 29, `books_published_at` 31, `drama_catalog_rls` 379,
    `drama_viewer_rows_rls` 240, `drama_coins` 339, `drama_playback_grants` 60,
    `drama_rewards` 385.
  - **Types:** the baselines matched both committed files. After the push each gained 138
    lines and lost none, the same in both: three tables and four functions.
  - **Gates:** `deno check` (2.9.6, through `npx`); the dashboard's `typecheck`, `lint` (0
    errors, its 4 warnings) and `build`; this app's `typecheck`, `lint` and 648 tests in 40
    suites.
  - **Proofs, 25 of 25,** with a throwaway viewer made through Clerk's Backend API and a test
    series; afterwards no row, token, ticket, series, video or Clerk user remained.
    - The function: no secret and a wrong one 403; with the secret, sent by pg_net from
      Vault, `GET` 405 and `POST` 200 with its ten keys.
    - A scheduled episode was announced 12 seconds after its time, and the viewer's Realtime
      client heard of it at 11, with nothing written; Expo refused the test token
      (`DeviceNotRegistered`, a ticket error) and the job removed it. Two more episodes
      published together, two minutes later, went out in one alert, with no wait.
    - The guest read the test series' row (1 viewer, 1 finished, 1 follow, ranked), and not
      once it was a draft; a viewer's write, the guest's read of `episode_alerts` and a
      viewer's `notify_due_series()` were refused (42501). The legacy job answered 200 every
      minute throughout.
  - **The first hourly run** succeeded at 18:00:00 UTC with 0 rows, as no series is
    published; by then the alert job had succeeded in all 25 of its runs.
  - **The real alert on the owner's iPhone** (the development build, over Metro; the
    owner's separate yes; run as an automated walk-through, reading the app over the
    inspector). iOS's permission went from "can ask" to granted at the owner's Allow, and
    `push_tokens` held the phone as `ios`. An episode of a test series went live at 17:59:09
    UTC; the job sent one message at 18:00:02, with no ticket error; the locked phone got it
    at 18:00:03. It read "New episode of Talebrim test series" / "Episode 1: The first
    alert", its sound `default` (the owner heard it), its data `series_id` and `episode_id`.
    The owner's tap, recorded as the default action, opened nothing, as it should before
    D22. Expo's receipt was `ok` at 18:10. It is the first alert through Apple's push service
    with Talebrim's own token. The test series, its follow and its video are gone; alerts
    stay on for the owner's account on that phone.
  - **Different from the page:** the function logs codes and ids only, never Expo's error
    messages or details, which can name a phone's token (the legacy job logs a receipt's
    message); one more broken copy (an inactive main tag) and one for the 100 limit.
  - **Found, not changed (for D22's review):** its owner task 1 still says a series alerts at
    most once in 2 hours, and its STOP 4 and owner task 2 use Expo Go.
  - **Committed** on 2026-12-02 at the owner's "commit D07", and pushed the same day: three
    commits on `micro-drama` (D07's revised prompt, the regenerated types, this entry with
    the inspector note) and two on the dashboard's `dev` (the migrations, the function, its
    config, the verify script and the types; its AGENTS.md bullet).
- **D08 as built.** Run on 2026-12-02 at the owner's "implement it", as reviewed the same
  day with the owner's calls (`prompts/drama/D08 — Comments, and account deletion for every
  new table.md`). Dashboard repository only; in this repository only `src/types/database.ts`
  was regenerated. Built before D09 at the owner's word, after D07 was committed.
  - **What went live,** with the owner's one yes after the rehearsal:
    `20261202194354_drama_comments.sql`, then `delete-account` redeployed (version 13). With
    `supabase/verify/drama_comments.sql`. The history is 39 migrations, local and remote
    alike.
  - **The objects** (every *proposed* name kept):
    - Tables `comments`, `comment_likes`, `comment_reports`, `viewer_blocks`, `commenters`
      and `episode_comment_counts`: RLS on, no policy, no grant to `anon` or `authenticated`.
      The pair key on `comments` follows an episode that moves. `created_at` of comments,
      reports and blocks is `clock_timestamp()`.
    - Count triggers `comments_count`, `comment_likes_count` and `comment_reports_count`:
      they lock the row that holds the count (`for no key update`), then recount in a later
      statement. Only an insert makes the episode's count row.
    - `app_config`: `comments_enabled` (false), `comment_auto_hide_reports` (3),
      `comment_limit_per_minute` (5), `comment_limit_per_day` (60), `comment_blocked_words`
      (empty; no null or empty entry). `reader_config()` has a fifth key,
      `comments_enabled`.
    - `episodes_catalog.comment_count`, the eleventh column, an integer.
  - **For D14, D17, D19 and D23, exactly as built:**
    - `comments_feed(p_episode_id, p_sort default 'top', p_cursor, p_limit default 20)` and
      `comment_replies(p_comment_id, p_cursor, p_limit)` return `id, display_name, initials,
      body, like_count, reply_count, created_at, liked_by_me, is_mine, cursor`. Sorts `top`
      and `newest`; 1 to 50 rows; replies oldest first; 22023 for another sort or a cursor
      that isn't one. A guest calls both.
    - `post_comment()`: `posted` (with `comment`, the feed's row), `filtered`,
      `rate_limited` (`retry_after`, whole seconds), `suspended` (`suspended_until`),
      `locked`, `unavailable`, `name_needed`, `comments_off`. The limits come before the
      filter, so a link sent while limited answers `rate_limited`.
    - `set_comment_like()`: `ok` (`liked`, `like_count`); `delete_comment()`: `deleted`, only
      one's own visible comment; `report_comment()`: `reported`, `already_reported` (reasons
      `spam`, `harassment`, `sexual`, `spoiler`, `other`, else 22023); `block_viewer()`:
      `blocked` (`block_id`); `unblock_viewer()`: `unblocked`; `blocked_viewers()`:
      `block_id, display_name, initials, created_at`; `set_display_name()`: `saved`
      (`display_name`, `initials`), `filtered`; `commenter_status()`: `ok` (`display_name`,
      `initials`, `suspended_until`, null once it has ended). Each also answers
      `unavailable`, and those that act on a comment `comments_off`.
    - `admin_moderation_queue(p_status)` (`open`, `hidden`, `removed`): `comment_id, body,
      status, created_at, episode_id, episode_number, series_id, series_title, reports,
      reasons` (JSON counts)`, report_id, reported_at, decided_at, author_name, author_id,
      suspended_until`. `admin_viewer_comments(p_user_id, p_cursor, p_limit)`.
      `admin_resolve_report(p_report_id, p_action, p_suspend_days)`: `keep`, `remove`,
      `remove_and_suspend` (1 to 365); `resolved`, `already_resolved`, `unavailable`.
      `admin_restore_comment(p_comment_id)`: `restored`, `already_visible`, `unavailable`.
      `admin_lift_suspension(p_user_id)`: `lifted`, `not_suspended`. They write their own
      `activity_log` rows.
    - **The generated types mark these non-null, and they can be null:** the queue's
      `report_id`, `reported_at`, `decided_at`, `author_name` and `suspended_until`, and the
      viewer list's `display_name` and `suspended_until`.
  - **The filter's domains:** com, net, org, info, biz, co, io, xyz, dev, tv, gg, ly, cc, tk,
    ru, cn, uk, ng, and `t.me` and `wa.me` by name. English words that are domains are left
    out.
  - **`delete_viewer_rows(p_user_id)`** (`service_role`): sixteen tables, one count each,
    under the money lock then the comment lock. `delete-account` calls it after its own
    rows; a failure is `rows_failed`, as before.
  - **For D15:** a deletion removes the sixteen tables' rows, the replies under the viewer's
    comments, and the likes and reports on them. It keeps `activity_log`: this group's rows
    name no viewer, and `admin_adjust_coins()`'s name one by Clerk id. One limit: a hidden or
    removed reply goes when its parent's author deletes the parent (§ 12.6).
  - **Settled at the build,** different from the page: `www.` is a link only with something
    after it ("Awww. He knew" isn't); a name's runs of spaces are stored as one; an ended
    suspension reads as none in `commenter_status()`; six internal helpers beside the two
    checks (`comment_checked_text`, `lock_comment`, `comment_initials`, `comment_cursor`,
    `comment_cursor_parts`, `comment_rows`), so each rule is written once; and one more lock
    rule, a parent before its reply, without which a report on a reply and a delete of its
    parent could deadlock.
  - **The verify script: 569 checks.** The page's list, plus the structure, 90 refused
    attempts on the tables, and every answer of every function. One session can't show two
    comments at once; the proofs do.
  - **Rehearsed first,** once per script, rolled back: 569, and the twelve older scripts
    passed, two with the lines step 16 names (`drama_catalog_rls`: the remembered row and two
    key lists; `drama_coins`: one). 24 broken copies each failed it: the page's sixteen, and
    words bounded by `\m` and `\M`, a hidden parent's replies counted, a like under a lock,
    `reader_config()` leaking the list, the limits ignored, a report hiding at once, a lift
    naming the viewer, and a deletion without the comment lock. Deleting a viewer with 300
    comments of one episode's 600 took 86 ms. Nothing stayed.
  - **Live:** `drama_comments` 569 of 569; `reader_tables_rls` 47, `new_chapter_alerts_rls`
    67, `audio_read_policy` 27, `entitlements_rls` 31, `locked_text_rls` 29,
    `books_published_at` 31, `drama_catalog_rls` 379, `drama_viewer_rows_rls` 240,
    `drama_coins` 339, `drama_playback_grants` 60, `drama_rewards` 385,
    `drama_stats_and_alerts` 138.
  - **Types:** the baselines matched both committed files. After the push each gained 383
    lines and lost none, the same in both.
  - **Gates:** `deno check`; the dashboard's `typecheck`, `lint` (0 errors, its 4 warnings)
    and `build`; this app's `typecheck`, `lint` and 648 tests in 40 suites.
  - **HTTP proofs, 52 of 52,** with two throwaway viewers made through Clerk's Backend API, a
    test series and a test task; afterwards nothing remained and comments were off. Two
    viewers posting at the same moment, four times: eight rows and `comment_count` 8; two
    liking one comment together, twice each: two likes. T1 held a row in all sixteen tables
    through the real functions; `delete-account` answered 200 with each table's count,
    `already_gone`, `deleted`, `deleted`; everyone else's rows were the same by md5, and
    Clerk answered 404. No token or a garbage one 401, `GET` 405, `OPTIONS` 200. **Timing,**
    from this PC on `t3.nano`: `comments_feed` median 347 ms (335–408), within 600;
    `post_comment` median 351 ms in simultaneous pairs, one of the eight at 875, over 800.
  - **The log's "1 days", fixed the same day** (the owner: "fix the "1 days" text"):
    `20261202204141_drama_comment_log_wording.sql` replaces `admin_resolve_report()` with
    only that wording changed ("for 1 day"). Rehearsed and pushed: 40 migrations, local and
    remote alike. `drama_comments` expects it (569, and 568 without the fix), the twelve other
    scripts keep their counts, the types don't change, and no log row carried the old
    wording.
  - **Committed** on 2026-12-02 at the owner's "commit D08": three commits on `micro-drama`
    (D08's revised prompt with the documents that carry its rules, the regenerated types,
    this entry) and two on the dashboard's `dev` (the migration, the function, the verify
    scripts and the types; its AGENTS.md notes). The wording fix is one more in each
    ("commit the fix"). Pushed the same day, both branches, at the owner's "push both
    repositories to GitHub"; both `main`s untouched.

---

## Decisions — 2026-12-03

- **D11 as built.** Run on 2026-12-02 and 03 at the owner's "Implement prompt D11, yes to
  the menu change and the test rows", as reviewed on 2026-12-02 with "D11 may go before D09
  and D10" (`prompts/drama/D11 — Series and tags.md`). Dashboard code only: no migration,
  function or type change, and no app code. The owner flipped none of the page's calls.
  - **The menu:** Dashboard, Series, Tags, Settings, then "Legacy (read and listen)" with
    Stories.
  - **The screens,** each with its loading, empty, failed-read and error states: `/series`
    (list, search, status filter, New series, delete), `/series/<id>` (details, poster,
    pricing with the free-count review, publishing) and `/tags` (two cards; create, edit,
    on and off, delete).
  - **The actions** (every *proposed* name kept): `app/actions/series.ts` has
    `createSeries`, `updateSeries`, `createPosterUploadUrl`, `setSeriesPoster`,
    `removeSeriesPoster`, `previewFreeCount`, `applyFreeCount`, `publishSeries`,
    `takeDownSeries` and `deleteSeries`; `app/actions/tags.ts` has `createTag`,
    `updateTag`, `setTagActive` and `deleteTag`.
  - **For D12, D13 and D17, exactly as built:** the reads are `lib/series-queries.ts`
    (`getSeriesConfig`, `getSeriesList`, `getSeries`, `getSeriesEpisodes`, `getTags`), over
    `queries.ts`'s `withRetry()` and `fail()`; the publish checklist and the free-count rule
    are `lib/series-rules.ts`, shared by the screen and the server; a poster is
    `<seriesId>/<uuid>.webp` in `posters`; `logActivity()` takes `seriesId`; `updateSeries()`
    answers `{ freeCountChanged, tagsError }`.
  - **Settled at the build,** different from the page or left open by it: the Series table
    is a plain table (TanStack's hook would add a fifth lint warning); a tag label with no
    Latin letter is refused rather than given the slug `series`; when only the tags fail to
    save, the answer is a success that says so, so the free-count review isn't lost; "Main"
    marks the first *active* tag, the one viewers get; the Audio language field is hidden,
    not unmounted, when the series isn't dubbed (mounting it late set state during a
    render); a long slug is cut between words; the poster's Retry sends the same file again.
    Four small modules the page doesn't name: `lib/slug.ts`, `series-schema.ts`,
    `series-rules.ts` and `field-errors.ts`.
  - **The walkthrough** (headless Edge over CDP, the dev server against the live database, a
    throwaway admin): **150 checks passed,** read from the page, the database, Storage and
    the guest API. Six more failed on the scripts' own wrong expectations, each confirmed:
    a warning line that rightly didn't show, and five old entries past the activity card's
    newest rows. With 40 checks of the slug functions. It covered every field saved and read
    back, slugs edited, clashing and fixed, posters compressed, kept as WebP when larger,
    replaced and removed with their old objects gone and `max-age=31536000`, a dropped
    connection with Retry, both directions of the free-count review, Publish refused and
    allowed, Take down, the first publish date kept, a tag in use, a tag turned off (a guest
    no longer got it), the activity card's "· 4 times", each entry's `series_id`, the legacy
    screens, and a draft story created, saved, given a cover and deleted.
  - **Left clean:** one test series was published for about ten minutes with no live
    episode. Afterwards every table and bucket counted the same as before, the 52 activity
    entries were gone and Clerk answered 404 for the throwaway admin.
  - **One slip:** the dev server logs request addresses, so the one-time sign-in ticket was
    printed once in the agent's own output, after it was spent. For later walkthroughs: send
    that log to a file and filter `__clerk_ticket` before reading it.
  - **Gates:** the dashboard's `typecheck`, `lint` (0 errors, its 4 warnings) and `build`;
    `drama_catalog_rls` 379 of 379 live, before and after; both type generators match the
    committed files. Signed out, `/series`, `/tags` and an editor redirect to the sign-in
    (307) and the four public pages answer 200. **Timing,** from this PC on `t3.nano`:
    `updateSeries` 1.4 s on average, `createSeries` 1.2 s, `setSeriesPoster` 1.4 s.
  - **New words for the owner's review,** beyond the page's: "It starts as a draft. Viewers
    see nothing until you publish it."; "Create a series to add its poster, tags and
    episodes."; "Clear the search and the status to see every series."; "Delete this
    series?", "{title} and its poster will be deleted. This can't be undone."; "Too many
    series share this title. Choose a slightly different one."; "Another series already uses
    this slug."; "Use lowercase letters, numbers and single hyphens"; "Enter a whole number
    from 1 to 9,999 for the coins" (and for the free episodes and the editorial order); "The
    language spoken in the video. Generated captions use it."; "The details were saved, but
    the tags weren't. One of them no longer exists. Reload the page and save again."; "No
    poster yet"; "Choose another file"; "{file} couldn't be read as an image."; "{file} isn't
    a JPG, PNG or WebP image."; "This browser can't save WebP, which posters need. Use Chrome
    or Edge."; "This image isn't 2:3, so its edges are cropped."; "Remove this poster?", "The
    image is deleted from storage and the series shows the placeholder. This can't be
    undone."; "Apply the new free count?", "These episodes keep their access until you change
    it here."; "No episode has a ready video yet.", "There is no episode 1 yet.", "Episode 1
    is locked."; "Not published. Still needed: a poster; an episode with a ready video; a
    free episode 1."; "Draft · missing logline."; "Take down this series?"; "Viewers have
    unlocked an episode of this series, so it can't be deleted. Take it down instead.";
    "Viewers browse series by genre and trope."; "Its slug stays {slug}."; "Lower numbers
    come first."; "Create the genres and tropes viewers browse by."; "Use at least one letter
    from A to Z, or a number."; "Delete this tag?", "{label} will be deleted. No series uses
    it. This can't be undone."; "A series uses this tag now. Turn it off instead."
  - **Found, not changed:** the dashboard's `cn()` drops a custom text size when a colour
    class follows it, so table headers, dialog descriptions and field labels draw at 16px
    across the dashboard (`tailwind-merge` doesn't know the custom sizes: one configuration,
    but it restyles every screen); its icon button has no width, so `⋯` is 18px wide in the
    Stories and Chapters tables (D11's are 40); two series may share a title, and the list
    doesn't show the slug; a published series' poster can be removed, as a story's cover can
    (D12's Home flags it).
  - **Not done yet:** the owner's walkthrough at `http://localhost:3000` (their tags and
    their first series, left a draft for D12), and Part D: talebrim.com doesn't have these
    screens until the owner says to move `main`.
  - **Committed** on 2026-12-03 at the owner's "commit D11", before their walkthrough: two
    commits on `micro-drama` (D11's revised prompt with the series README's D11 and D12
    rows, then this entry) and two on the dashboard's `dev` (the screens with their reads,
    actions and rules; its AGENTS.md notes). The two on `micro-drama` were pushed the same
    day, with D12's revised page, at the owner's "push it to GitHub"; the dashboard's two
    went with D13's, at the owner's "push both repositories to GitHub". Both `main`s are
    untouched. D09's revised page and D10's page stay uncommitted: D09 waits for
    Cloudflare, and D10's is another session's.
- **D13 as built.** Run on 2026-12-03 at the owner's "Yes, implement prompt D13", as
  reviewed the same day (`prompts/drama/D13 — Money, app settings and viewer support.md`),
  with "yes, run the test" for the walkthrough's throwaways and test series. Dashboard code
  only: no migration, function or type change, and no app code. Built before D09, D10 and
  D12: the owner said yes to the page's first call, and the series README's D13 row says so.
  The owner flipped none of the other calls.
  - **The screens,** each with its loading, empty, failed-read and error states, in the menu
    after Tags (Money, Viewer support, App settings, then Settings): `/money` (Coin packs;
    one form of Daily reward, Free after a wait and Coins; Reward tasks), `/app-settings`
    (Defaults for new series, Posters read-only, The app, Social proof) and `/viewers` with
    `/viewers/<id>` (Coins, Lots, History, Unlocks, Plan, Adjust coins).
  - **For D14, D26, D28 and D33, exactly as built:** reads in `lib/money-queries.ts`
    (`getAppConfig`, `getCoinPacks`, `getRewardTasks`, `getViewerSummary`); one strict
    schema per form in `lib/money-schema.ts`, shared by the form and its action; actions
    `saveCoinPack(input, "create" | "update")`, `setCoinPackActive`, `updateMoneySettings`,
    `saveRewardTask(input, "create" | "update")`, `setRewardTaskActive`
    (`app/actions/money.ts`), `updateAppConfig` (`app-config.ts`, the one D14 extends) and
    `adjustViewerCoins` (`viewers.ts`, which calls `admin_adjust_coins()` and logs nothing).
    Activity entries as the page proposed: "Coin pack {id} added", "… updated", "… turned
    on", "… turned off", "Money settings updated", "Reward task {slug} added" (and the same
    three), "App settings updated".
  - **Settled at the build,** different from the page or left open by it: on and off are
    switches in the tables, as Tags' are, not dialog fields, and a new pack or task is saved
    off; "Best value" is a switch; a task's label holds 60 characters and its description
    160 (*proposed*); the Coin packs card sits above the settings form and Reward tasks
    below it, so a dialog's submit never reaches the form; Viewer support writes times in
    UTC, the same on server and browser, rather than formatting after mount; the viewer page
    calls `requireAdmin()` itself, beside its Clerk lookup; the two dialogs share
    `components/money/dialog-fields.tsx`.
  - **The walkthrough** (headless Edge over CDP on the dev server, the live database, a
    throwaway admin and viewer with unguessable `example.com` addresses signed in by ticket,
    a scripted test series, test rows prefixed `d13test`): **92 checks passed, none
    failed.** 70 as the admin: the menu's order; every refusal on the page (a capital in a
    product id, six ladder values, 0 expiry days, 60%, 169 hours, a second first top-up
    pack, a second daily watching task, a malformed version and Clerk id) with nothing
    saved; each confirm in the page's words; one activity entry per change, the adjustments'
    the function's; the social-proof merge keeping the other keys; +100 bought, +50 earned
    (its lot expiring 30.000 days on), −30 bought, a removal of 1,000 earned refused; the
    viewer's own unlock of episode 2 shown under Unlocks and History; no account, a wrong
    shape; Series, Tags, Settings, Stories and Home as before. 10 for admins only (signed
    out 307 to the sign-in on all four routes; the viewer on `/not-authorised`; its token
    refused both functions, 403 `42501`); 3 failed reads (the dev server pointed at an
    unreachable address: each screen's error card with Try again, no empty state); 2
    re-checks of the last two fixes; 7 at cleanup. The loading skeleton was caught on a
    client-side navigation.
  - **Fixed after the screenshots:** "Pays 10" wrapped under a watching task's coins; the
    empty version field's placeholder read "1.0.0", like a version set (now "None"); the
    discount's helper said "price" (now "coins").
  - **Left clean:** the viewer went through `delete-account` (its coin, unlock and claim
    rows with it), then the test series, the `d13test` packs and tasks, `app_config`
    restored to its saved row and compared, the throwaway admin's 20 activity entries, and
    the admin. Every count matched the start; no stats, alert or count row for the test
    series stayed; Clerk answered 404 for both.
  - **Gates:** the dashboard's `typecheck`, `lint` (0 errors, its 4 warnings) and `build`;
    both type generators match the committed files (the dashboard's without `--schema`);
    `drama_coins` 339 of 339 and `drama_rewards` 385 of 385 live; no "price" in the new
    files but the note and comments.
  - **For later walkthroughs:** stopping the dev server's background task leaves Next's own
    server listening on 3000; stop the listener by its command line before starting another.
  - **New words for the owner's review,** beyond the page's: "Use the product id you'll give
    it in both stores. It can't change once saved."; "Its product id stays as it is: both
    stores know the pack by it."; "Bonus coins are bought coins too, so they never expire.";
    "Offered only to a viewer who has never bought coins. One can be on at a time."; "Shows
    “Best value” on this pack in the app."; "Coin pack added. It's off until you turn it
    on."; "Another pack already uses this product id."; "Earned coins for each day in a row,
    then Day 1 again. A change reaches the next claim."; "How many single missed days a
    streak survives in any 7 days."; "One locked episode of a series opens free after the
    wait. Subscribers don't need it."; "Off the coins for unlocking the rest of a series at
    once, 0 to 50. Reaches the next quote."; "Only things done inside the app. It's saved
    off, so you can check it first."; "Claims already made keep what they paid. A change
    reaches later claims."; "What viewers read in Rewards."; "Follow series", "Finish
    episodes"; "Pays at most {cap} coins, whatever is set here: a fourteenth of the daily
    reward's week."; "A follow task is once only: a daily one would pay every day for the
    same follows."; "Once each day, counting the episodes finished that day. One daily
    watching task can be on at a time."; "Once per viewer, counting every episode they've
    finished."; "Another task already uses this slug."; "Every poster address starts with
    this. Changing it needs a developer."; "Older apps ask their viewer to update. Leave it
    empty and every version is fine."; "Write it as 1.2.3, or leave it empty"; "Below these,
    the app shows no number. Every number it shows is real." and the six thresholds' labels;
    "One viewer's coins, unlocks and plan, by Clerk id. No email, name or photo."; "Clerk
    has no account with this id, but these rows remain."; "Couldn't check the account with
    Clerk. Coins can be adjusted once it answers: reload the page to try again."; "That
    isn't a Clerk user id"; "Never bought"; "The newest 100."; "The change and its reason go
    in the viewer's coin history."; "Check the change"; "Coins added. Available now: {n}.";
    "Nothing was saved. Reload the page and try again."; "Enter a whole number from {min} to
    {max} for {label}".
  - **Found, not changed:** an admin adjustment's lot reference is a random id, which tells
    support nothing; Viewer support shows it as stored.
  - **Not done yet:** the owner's own walkthrough at `http://localhost:3000` (their coin
    packs and reward tasks, owner tasks 1 and 2, whenever they have them), and Part G:
    talebrim.com doesn't have these screens until the owner says to move `main`.
  - **Committed** on 2026-12-03 at the owner's "commit D13", before their walkthrough: two
    commits on `micro-drama` (the series README's D13 row, then this entry) and two on the
    dashboard's `dev` (the screens with their reads, actions and schemas; its AGENTS.md
    notes). Pushed the same day, both branches, at the owner's "push both repositories to
    GitHub", with D11's two dashboard commits; both `main`s are untouched.
- **One question for Git.** On 2026-12-03 the owner asked that, once a prompt is completely
  implemented, the only question about Git be their approval, in their own words, rather
  than a commit, a push and a correction asked one by one. § Committing and pushing to
  GitHub holds the words and the steps; "dev/main" in them means the working branches, as
  at D05. Committed and pushed the same day at the owner's approval: two commits on
  `micro-drama`, the D11 and D13 entries' "not pushed" corrected, then this rule.
- **D14 as built.** Run on 2026-12-03 at the owner's "implement prompt D14", as reviewed the
  same day (`prompts/drama/D14 — The moderation queue.md`), with "Yes, run the test" for the
  walkthrough's throwaways, its test series and comments switched on while it ran. Dashboard
  code only: no migration, function or type change, and no app code. The owner flipped none
  of the page's calls, so D14 went before D12 and made Home's card.
  - **Part A held:** the five admin functions, the comment columns and the filter are as D08
    built them, with `admin_resolve_report()` as the wording fix replaced it; no later
    migration touches them.
  - **The screens:** `/moderation` (Waiting, Hidden and removed, By viewer; `?view=hidden`
    and `?view=viewer&viewer=<id>` keep the view), App settings' Comments card, Home's
    "Series: needs attention" card with its one row, and Moderation in the menu after Viewer
    support (`MessageSquareWarning`, no badge).
  - **For D12, D23 and D34, exactly as built:** reads in `lib/moderation-queries.ts`
    (`getModerationQueue`, `getModeratedComments`, `getViewerComments`, `getReportsWaiting`,
    `getCommentsEnabled`, `getCommentSettings`); actions in `app/actions/moderation.ts`
    (`resolveReport({ reportId, action, suspendDays })`, `restoreComment({ commentId })` and
    `liftSuspension({ userId })`, each one function call with no log of its own,
    revalidating `/moderation` and `/`); the Comments card saved by `updateAppConfig` with
    the rest of App settings, one activity entry per part changed and never the words; types
    in `types/moderation.ts`; `lib/age.ts`, `components/shell/local-time.tsx` and
    `components/shell/reports-waiting-row.tsx`. Home's card is D14's: D12 adds its four
    kinds to it, each read beside `getReportsWaiting()`.
  - **Settled at the build,** different from the page or left open by it:
    - "Show more" reads through a fourth action, `loadViewerComments()`, which writes
      nothing and revalidates nothing;
    - 7 days is chosen when the suspend dialog opens;
    - Hidden and removed merges two lists of at most 200 each, so a full one says "The
      newest 200 of each.";
    - the Blocked words box is stored as the filter reads an entry (zero-width characters
      out, runs of spaces as one, trimmed), without empty lines and repeats in any case, at
      most 2,000 lines of 100 characters (*proposed*);
    - when one save needs more than one confirm they queue, the comment switch's first and
      the version's last;
    - `PageHeader`'s `subLine` takes a node, so Moderation's status line holds its link;
    - Home's row has no kind pill: "3 reported comments waiting", "oldest 5 h", and the
      `Over 24 hours` pill;
    - a full load streams Moderation's own skeleton, and a click on the dev server shows
      Home's first, since the dev server doesn't prefetch.
  - **The walkthrough** (headless Edge over CDP on the dev server, the live database read
    through `db query --linked`, a throwaway admin and four viewers with unguessable
    `example.com` addresses, a scripted test series published while it ran): **117 checks
    passed, and two failed** on the script's own read of a page mid-reload, re-checked
    passing on a settled page; with 9 checks of the age words at their boundaries.
    - Part 1 (58): comments off refused a post (`comments_off`); turning them on asked in
      the page's words, with the empty-list line, and logged "Comments turned on" alone; one
      report showed B as Visible with its reason, and Home as "1 reported comment waiting",
      "oldest 1 min"; three reports hid A, which left a guest's feed and showed in both
      lists; Keep; Remove and suspend for 1 day (A removed, its three reports closed, the
      author suspended for 86,392 seconds and refused); a stale tab's Keep answered "Another
      decision was made on this comment first." and changed nothing; Restore kept the
      suspension; the lift let the author post again; one activity entry per decision, none
      naming a viewer.
    - Part 2 (23): the filter, with a nonsense test word made at random and written to no
      file (refused in any case, never as part of a word, and gone once removed); the
      per-minute limit at 2 (the third quick post `rate_limited`); a failed decision offline
      (the row kept, the reason above its buttons); App settings' other cards. Its loading
      check caught Home's skeleton, so a re-check (5) caught Moderation's own on a full
      load, with the 1-day choice and Cancel deciding nothing.
    - Admins only (7): signed out 307 to the sign-in, a viewer on `/not-authorised`, and the
      five functions refusing a viewer's token (403, 42501). Failed reads (8): each view,
      Home's card and App settings showed their error card with Try again and no empty
      state.
  - **Not seen live:** the `Over 24 hours` pill, which needs a report a day old; its rule is
    checked at its boundaries.
  - **Left clean** (18 checks): comments off and `app_config` the saved row again, through
    the screen (its off confirm read); the four viewers through `delete-account`, their
    comments, reports and names gone and the queue empty through the function; the test
    series with its alerts, the throwaway admin's activity entries, and the admin. Every
    count matched the start, and Clerk answered 404 for all five.
  - **Gates:** the dashboard's `typecheck`, `lint` (0 errors, its 4 warnings) and `build`;
    both type generators match the committed files; `drama_comments` 569 of 569 live, before
    and after.
  - **The starter word list** for owner task 2 is a file outside both repositories, its path
    given in the report and nowhere else. No real word went into the dashboard's list.
  - **New words for the owner's review,** beyond the page's: "Viewers comment under each
    episode. Their reports go to Moderation."; "Off, the app shows no comments and nobody
    can post one. Nothing is deleted."; "For each account."; "For each account, in any 24
    hours."; "One word or phrase per line"; "Keep the list to 2,000 lines"; "Keep each line
    to 100 characters"; "Turn comments on", "Turn comments off"; "Couldn't check whether
    comments are on."; "Reported by 1 viewer, 5 h ago", "Reported by 3 viewers, the first 5
    h ago"; "Remove this comment?", "Viewers won't see it. It can be restored from Hidden
    and removed."; "Remove this comment and suspend its author?", "Viewers won't see it, and
    its author can't comment for the time you choose. A longer suspension they already have
    stays. It can be restored from Hidden and removed."; "Suspend for"; "Remove and suspend
    for 7 days"; "Couldn't reach the server. Check your connection and try again."; "This
    decision couldn't be read. Reload the page and try again."; "This comment is already
    visible."; "This comment no longer exists."; "Comment restored. Its author's suspension
    stays."; "Suspension lifted. They can comment again."; "This viewer's suspension had
    already ended."; "Removed {date}", "Hidden {date}"; "The newest 200 of each."; "Show
    comments"; "No comment name"; "0 likes · 3 reports"; "What", "Waiting", "Action";
    "Couldn't load the reports".
  - **Found, not changed:**
    - "Remove and suspend" says "can't comment for 7 days" even when a longer suspension
      already runs (the page's words); its dialog says the longer one stays.
    - Home counts the waiting comments through `admin_moderation_queue('open')`, which
      returns each one with its text: light while the queue is small, and a count-only
      function would be D08's to add if it grows.
    - On the dev server, a click to any dashboard route shows Home's skeleton until the
      route's own loads; production prefetches each route's loading state.
  - **Not done yet:** the owner's own walkthrough and the word list (owner tasks 1 and 2),
    and Part F: talebrim.com doesn't have Moderation until the owner says to move `main`.
  - **Committed and pushed** on 2026-12-03 at the owner's approval: one commit on
    `micro-drama` (this entry) and two on the dashboard's `dev` (the screen, the Comments
    card and Home's row with their reads and actions; its AGENTS.md notes). Both `main`s are
    untouched.
- **D15 as built.** Run on 2026-12-03 at the owner's "Implement it", as reviewed the same
  day (`prompts/drama/D15 — The public pages.md`), with "Yes, go ahead" for the preview's
  two throwaways. Dashboard code only: no migration, function or type change, and no app
  code. The owner flipped none of the page's calls: D15 went before D09, D10 and D12; the
  drafts sit beside the live pages, read at an admin-only preview; the new page is
  `/community-guidelines`; the switches are named on Profile; both stores are named; no
  number the owner sets appears.
  - **The owner's yes, 2026-12-03:** "yes to the D15 drafts, D34 builds the email send". The
    yes keeps the drafts as written: the three promises (every report reviewed within 24
    hours, deletion by email within 30 days, copies in backups "for a limited time"); "Terms
    of Use", the guidelines' lists and the switches on Profile; still no court, venue or
    arbitration clause; and the four statements the agent couldn't tie to a source (the
    kinds of hate the guidelines name, "offers of coins or money" as spam, coins that "can't
    be exchanged, transferred or sold", and "an older version may not play until you do").
    **D34 builds the email** the Changes sections promise before a significant change takes
    effect.
  - **The code:** `src/data/public-pages-draft.ts` (new) holds `HELP_DRAFT`,
    `COMMUNITY_GUIDELINES_DRAFT`, `TERMS_OF_USE_DRAFT`, `PRIVACY_POLICY_DRAFT`,
    `DELETE_ACCOUNT_DRAFT` and `DRAFT_PAGES`, in the footer's order, dated 3 December 2026.
    `src/data/public-pages.ts` changed in two ways only: it exports `p`, `list`, `steps`,
    `email`, `OPERATOR` and `OPERATOR_FULL`, and `PublicDocument.path` allows
    `/community-guidelines`. The preview, `src/app/(public)/drafts/[page]/page.tsx` (new),
    awaits `requireAdmin()` before anything else, answers `notFound()` for any other page,
    carries `noindex, nofollow` and one title for every draft ("Draft · Talebrim"), and
    renders a draft under "Draft, not published. Links inside open the published pages." The
    `(public)` layout's comment now says the preview is where `requireAdmin()` runs there.
  - **What the drafts add to the live pages:** video viewing for guests and accounts; Sign
    in with Apple and its private relay address; comments (the comment name, reports,
    blocks, deleting one's own while visible, hidden and removed ones kept until the account
    goes); coins, the daily reward and tasks, expiry, what a refund does, auto-unlock and
    the rest of a series; free after a wait; Talebrim Unlimited on both stores; analytics
    before and after sign-in, playback events and error reports; what support (D13) and
    moderators (D14) see; Cloudflare, Apple and Google among the processors; the full
    deletion list; the Community guidelines, new.
  - **Checks:** `typecheck`, `lint` (0 errors, its 4 warnings) and `build`, which lists the
    four live pages static and `/drafts/[page]` dynamic. The four live pages' `<main>`,
    footer and title, signed out, were identical before the first edit and after the last.
    Signed out, `/drafts/privacy` answered 307 to `/sign-in`; the throwaway viewer landed on
    `/not-authorised`; the throwaway admin got 200 for all five, each `noindex, nofollow`;
    an unknown page answered 404. At 393 and 1280 wide no draft scrolls sideways, body text
    is 15px and headings 16px (the first run's five failures were the check's own selector,
    catching the 12px "Last updated" line the live pages share; re-checked 5 of 5). None of
    the old app's words; one email address, `support@nouvrix.com`; every link to one of the
    five pages; one number outside the allowed kinds, "12 months" in the Terms' liability
    clause, kept from the live Terms. Both throwaways deleted (Clerk 404). Screenshots stay
    in the scratchpad.
  - **For D23 and D25:** the Community guidelines' path is `/community-guidelines`, which
    answers 404 on talebrim.com until D34 publishes it. The app's `LEGAL_URLS`
    (`src/constants/legal.ts`) gains `communityGuidelines` with that address; D23's page
    says how its link behaves before then.
  - **The hand-off to D34:** check every statement against the built app (each "where to
    tap", the video service D10 chose, what D18 and D30 send and whether the analytics
    switch covers error reports, and how the update prompt behaves, behind "an older version
    may not play until you do"); build the email send for a significant change (the owner,
    2026-12-03); move the drafts into `src/data/public-pages.ts` in place of the live
    documents, with `PUBLIC_PAGES` holding all five in `DRAFT_PAGES`' order; add
    `src/app/(public)/community-guidelines/page.tsx`, shaped like the other four; delete the
    draft module and the preview route; set `updated` to the day of publication; run the
    gates; publish with the owner's yes (`dev` pushed, `main` fast-forwarded); and check
    live that the five pages answer 200 and `/drafts/privacy` 404.
  - **Not done yet:** publication, at D34. Until then talebrim.com shows the read-and-listen
    app's pages.
  - **Committed and pushed** on 2026-12-03 at the owner's approval: one commit on
    `micro-drama` (this entry) and two on the dashboard's `dev` (the drafts, the preview and
    the two edits to the live module; its AGENTS.md notes). Both `main`s are untouched.
- **D16 as built.** Run on 2026-12-03 at the owner's "Implement it", as reviewed the same
  day (`prompts/drama/D16 — Tab bar — Design tokens and the shell.md`). App code only: no
  database, function, native, `app.json`, `eas.json` or `patches/` change, and no new build.
  The owner flipped none of the page's calls; D16 went before D09, D10 and D12.
  - **Owner task 1, checked before any code changed:** the iPhone, still on the old app
    over Metro, held no download (the index hydrated and empty, 0 files in `downloads/`).
    The itel's Clear storage and Expo Go's removal stay the owner's, before D32a.
  - **Removed with `git rm`:** 100 files in `src` (Part A step 2's list, and
    `catalog-sync.test.ts`, whose only subject went) and 50 font files (Fraunces, Literata
    and Atkinson Hyperlegible, with their OFL files). The 14 test files that went:
    `chapter-list`, `hero`, `paywall`, `catalog-sync`, `use-picked-for-you`, `audio/`
    `player`, `resolve`, `rules`, `downloads/` `downloads`, `rules`, `parity/` `convert`,
    `reconcile`, `writer`. Moved first: `LibraryItemRow` and `UnlockRow` to
    `types/catalog.ts`; `useIsOnline()` to `hooks/use-is-online.ts`; `SUBSCRIPTION_FROM`
    (`profile_upsell`, `profile_manage`), `isSubscriptionFrom` and `openPlans` to
    `lib/plans.ts`, with `plans.test.ts`.
  - **Gates:** before, typecheck clean and 648 tests in 40 suites; after, typecheck and lint
    clean and 374 tests in 28 suites. `rg` finds none of Part A step 5's imports, and none
    of `font-display|font-body|font-reader|text-reader`. The route types were regenerated
    from the CLI's own module (the running dev server added the new tabs but never dropped
    the deleted screens), so typecheck sees only the kept routes.
  - **Step 3, as its table:** the root layout lost the parity and downloads syncs and the
    six screens; Profile lost its Reading group and Downloads row, with Your genres in
    Account; M10 lost the return-to-chapter path, and `usePurchase(from)` its story
    (`paywall` gone from `restore_tapped`); Updates, alert taps and Search results open
    nothing yet; providers lost the parity user and the lapse watcher; catalogue sync, sign-
    out, deletion and `clearUserScopedState()` lost the player, parity and downloads;
    `lib/library.ts` keeps `withBookAdded` and `withBookRemoved`; analytics lost the twelve
    events, the handoff and `StoryProps`; the `book`, `chapters`, `readingPosition`,
    `downloads` and `audio` keys went, and `NEVER_PERSISTED` is `billing`; "Go to Discover"
    goes to `/discover`, while `routeAfterAuth()` keeps `/`, now Watch.
  - **The markers,** exactly the page's: `TODO(watch)`, `TODO(discover)`, `TODO(my-list)`,
    `TODO(progress)`, `TODO(search)`, `TODO(updates)`, `TODO(alerts)`, `TODO(unlimited)`.
  - **Tokens and type:** `@theme` lost the two reader colours, `--font-display`,
    `--font-body*`, `--font-reader-accessible*` and `--text-reader*`, and gained
    `--font-ui-bold` (Inter-Bold, 18pt), `--font-ui-extrabold` (Inter-ExtraBold, 24pt only),
    `--font-title-semibold` and `--font-title-bold` (Inter-Title-SemiBold and -Bold, 24pt).
    The four files came from the owner's `Inter.zip` (`static/`), each matching the zip's
    SHA-256; its 18pt Regular matches the app's byte for byte and its OFL matches
    `Inter-OFL.txt` but for line endings. The ramp is ten `type-*` utilities (size, line
    height, tracking); `Heading` is `type-large-title font-title-bold text-champagne`,
    `Body` `type-body font-ui text-muted`; `text-heading` is Inter 24pt Bold in champagne;
    the welcome headline is `type-large-title font-ui-extrabold`; the header title is Inter
    SemiBold. `theme/` lost `readerColors`, `nowPlayingGradient`, `heroCardFadeGradient`,
    the reader fonts and `miniPlayerHeight`.
  - **Text size and contrast:** `CONTENT_MAX_FONT_SCALE` 2 and `OVER_VIDEO_MAX_FONT_SCALE`
    1.5 (`constants/accessibility.ts`), used by `Heading`, `Body`, `Button`, `StateScreen`
    (2) and the tab labels (1.5). `useIncreaseContrast()` (`hooks/use-increase-contrast.ts`)
    follows `isDarkerSystemColorsEnabled` on iOS and `isHighTextContrastEnabled` on Android;
    `StateScreen`'s line and the tab labels turn `text-body/80` with it.
  - **Icons:** `Icon` (`components/ui/icon.tsx`) draws `expo-symbols`' `SymbolView` with
    `{ ios, android }`, medium weight, decorative, and mirrors Share on Android. `ICONS`
    (`constants/icons.ts`) holds design § 7's 30 symbols; screens pass a key. SF Symbols
    are pinned to 4.2 (`types/sf-symbols.d.ts`); every name dates from 1.0 or 2.0.
    `lib/fonts.ts` registers Material Symbols 500 on Android only (`symbolFont`, required in
    a platform branch): the iOS export holds no Material Symbols file.
  - **The shell:** four tabs, Watch (`index`), Discover, My List and Profile, with
    placeholders on `StateScreen` ("Not built yet."). The tab bar takes `ICONS`' tab rows
    (`play.rectangle`, `square.grid.2x2`, `bookmark`, `person.crop.circle`, filled on the
    circle), labels capped at 1.5×, and the fade re-tuned on the phone:
    `SELECTED_FADE = [0.08, 0.18]`, `IDLE_FADE = [0.72, 0.92]`. The spring, stretch, Reduce
    Motion, press sink and glass are unchanged.
  - **Components:** `Button` is 50 tall in every variant with a Headline label (`audio`
    folded into `accent`, `inverted` gone with both utilities), 40% disabled, `ember-pressed`
    when a primary is pressed, a 1.5 outline; `Chip` is 32 in both variants with 6 of slop;
    `ProgressBar` is 2dp of ember on `body/20`; `StateScreen` is new. Both Pressable tests
    pass.
  - **The record of the system:** `docs/design-system.md` rewritten (colours with § 3.1's
    roles, the face and ramp tables, `Icon` and `ICONS`, radius with `borderCurve`, the
    components). `contrast.test.ts` lost every retired screen's pairs, gained § 3.2's, the
    Increase Contrast pairs and the progress line on its new track, and pins the gaps: a
    blush heart on 70% glass (2.97), glass at 55% (3.30 and 2.28), `muted` on the bar's 90%
    fill over white (4.31).
  - **Checks:** both exports (one at a time, a larger Node heap after a segfault at exit)
    hold no Fraunces, Literata, Atkinson, `MiniPlayer` or `expo-audio`, and hold
    `Inter-Title-Bold` and the tab symbols. In the stylesheet Metro serves, all ten `type-*`
    classes carry size, line height and `letterSpacing`, and `tabular-nums` is `fontVariant`.
  - **The iPhone** (the XR on its development build, over Metro, as the automated walk-
    through), all seven items:
    1. It opened signed in on the four tabs with Watch selected, read three times, twice
       from a cold start.
    2. The tabs draw SF Symbols, outline in `muted` idle and filled in `ink` on the circle;
       the labels are Inter Medium 12/16. Every text read on Watch, Discover, My List,
       Profile, M10 and the alerts sheet is Inter (Profile's row glyphs are Ionicons).
    3. Traced frame by frame (a temporary `useAnimatedReaction`, removed): slots are 91.5pt;
       every move lands on its tab. With the first fade (`[0.65, 0.9]`) a sliver of
       "Discover" showed at the 1.5× cap (up to 6pt at 3–21% for a frame), so it became
       `[0.72, 0.92]`: no label shows through at the phone's own size (0.88), 1.0 or 1.5×
       over thirteen moves. With Reduce Motion (set, then the app restarted: Reanimated
       reads it at launch) each move is one frame, without stretch. At the largest size
       (3.57) the labels stop at 18pt and fit: "Discover" is 75.5pt in its 91.5pt slot.
    4. The three placeholders show their state screens. Profile has only Account and
       Support; Manage subscription opens M10 ("Choose a plan" in Inter 24pt Bold); the
       alerts row opens its sheet; Restore answered "No active subscription was found for
       this Apple Account."; sign-out asks "Sign out?" / "You can sign back in at any time."
       (the owner tapped Cancel).
    5. With Increase Contrast on, the state screens' line and the tab labels were
       `#f7f4f0cc`, live.
    6. LogBox held nothing at any read; no red box.
    7. The owner compared the tab bar with the research screenshots: "Looks right, its own".
  - **Not seen:** Liquid Glass (the XR can't run iOS 26: the blur drew) and Android (D32a).
  - **Two slips in the run, both the agent's probe,** which pressed the last handler among
    a control's neighbours: the Privacy Policy opened in Safari, and the alerts sheet's
    Turn off turned the owner's alerts off. The owner turned them on again (the classifier
    refused that press from the PC). After that and two restarts `push_tokens` held no row;
    a second Turn off and Notify me registered the iPhone (1 `ios` row, confirmed in the
    database). The probe helper now searches only inside the chosen control. The classifier
    also refused stopping the old Metro; the running one served the new stylesheet.
  - **Different from the page:** `signOutMessage()` became the constant `SIGN_OUT_MESSAGE`;
    two leftovers went with the code they served, `useAnnounceDownloadsDone` (and its four
    tests) and `types/catalog.ts`' four chapter row types; `library.test.ts` keeps its
    sign-out case (a paused My List change is dropped), which tests kept code;
    `tabular-nums` is redefined as `font-variant` (Tailwind's `font-variant-numeric` compiles
    to nothing in react-native-css 3.1.0-rc.0); the ramp and `tabular-nums` are listed in
    `@source inline(...)`, so they compile before a screen uses them; three kept comments
    that named Fraunces now say `text-heading` (the unminified bundle keeps comments); the
    dead `progress__fill--teal`/`--blush` utilities went; § Tech Stack's `expo-symbols`
    line and § Component Creation Rule's list follow.
  - **Found, not changed:**
    - The progress line on its new track is 3.24:1 on `bg` but 2.91 on `surface` and 2.54
      on `raised`, under 3:1: for the prompt that first draws one off `bg` (D19, D21).
    - Android's static Material Symbols font has one outlined glyph per icon (`favorite` is
      `favorite_border`, `bookmark` is `bookmark_border`, checked in the font file), so the
      selected tab shows an outline on Android. For D19 and D32a.
    - Why the first re-enabled alerts didn't reach the server is unknown: nothing was
      logged the second time. For D22's review.
    - `deleteAccountMessage()` still names reading places and downloads, and Profile's group
      headings are capitals (design § 4.3): D25's.
  - **Committed and pushed** on 2026-12-03 at the owner's approval: five commits on
    `micro-drama` (D16's revised page; the app's code, fonts and tests; the design-system
    guide; this entry, with the 2026-12-03 phone notes; the no-pop-up rule). The dashboard
    had nothing to commit. Both `main`s are untouched. D09's and D10's revised pages stay
    uncommitted: they are other sessions' work.
- **No pop-up questions.** On 2026-12-03, after D16's phone walk-through, the owner asked
  that nothing be asked through the question dialog again: when they must act or decide,
  the agent stops, writes the step in the chat and waits for "done". § Communication Style
  holds the rule.

---

## Decisions — 2026-12-04

- **D17 as built.** Run on 2026-12-03 and 04 at the owner's "implement it", as reviewed on
  2026-12-03 (`prompts/drama/D17 — Age check and Update required screens — The catalogue,
  guests and the age check.md`). App code only: no database, function, native, `app.json`
  or `eas.json` change, and no new build. Precondition 4 was false (`max_connections` 60,
  Nano): the owner replied "run on t3.nano, yes, run the test". The owner flipped none of
  the page's calls.
  - **The catalogue in the app:**
    - `types/series.ts`: `SeriesRow` and `EpisodeRow` (`Pick`s of the views' rows with `id`
      made non-null; the fetchers drop a row without one), `parseSeriesTags()` (`{ id,
      slug, label, kind, sort }` in order, a malformed entry dropped) and
      `parseReaderConfig()` (null for a non-object; each key null when missing, mistyped
      or blank; `social_proof` always an object of six nullable numbers).
    - Query-key roots (`lib/query-keys.ts`): `series` (`list()`, `detail(id)`), `episodes`
      (`bySeries(id)`), `config`, persisted; `likes`, `progress`, `follows`, `tastes`,
      `rewards`, each `all(userId)`, persisted in the viewer's bucket; `billing`, `coins`,
      `unlockQuote`, `comments`, never persisted (`NEVER_PERSISTED` lists all four;
      `query-client.test.ts` pins each). The read-and-listen keys stay until D22 and D24.
    - `lib/queries/series.ts`: `seriesListOptions()` (`id, title, logline, synopsis,
      poster_path, release_status, feature_rank, published_at, tags, episode_count,
      free_episode_count, latest_episode_at`; `feature_rank` nulls last, then
      `published_at` newest, then `id`, at most 200), `seriesDetailOptions(id)` (the same
      columns, null when not published) and `episodesBySeriesOptions(id)` (`id, series_id,
      number, title, access, duration_seconds, published_at, has_captions, like_count,
      comment_count`, by number). `lib/queries/config.ts`: `readerConfigOptions()` (an hour
      fresh). Columns no screen draws yet are left out (`slug`, `maturity`, the poster's
      size, `coins_per_episode`, the languages, the two timestamps, `thumbnail_seconds`):
      a later prompt adds one when it draws it, as D24's page says.
    - `lib/posters.ts`: `posterUrl(domain, path)`, null for either missing, a trailing
      slash dropped. Not in the bundle yet: nothing imports it until D19 and D24.
  - **The catalogue sync:** topic `drama_catalog`, event `catalog_changed`.
    `parseCatalogChange()` needs a non-empty `series_ids` and `episode_ids` as a list or
    null, ignores every other key (`id` included), and is null, refresh everything, for
    anything else. `invalidateCatalog()`: always `series.list`; each named series'
    `series.detail` and `episodes.bySeries`; null: the `series`, `episodes` and `config`
    roots. Signed in, the channel as before (`catalogChannelStatus()` keeps its last
    status for the probe); a guest joins nothing and refreshes everything at each start
    in the foreground and each return to it. The legacy library and updates predicates
    went, with three tests that pinned them; `catalog-sync.test.ts` is new.
  - **The age check and the gate:**
    - The `device` store (`store/device-store.ts`, key `talebrim.store.device`, version 1,
      `ageCheckPassed` only, registered with the hydration gate; sign-out never clears it)
      replaced `splash-store` (deleted).
    - `app/age-check.tsx`, as the [First launch] board draws it. Measured on the XR at its
      own text size: the collage 0–400 (`CoverCollage` gained `height` and `logo`), the
      mark 40 × 36 at (24, 404), the title at 460, the line at 545, "I'm 18 or older" 50
      tall at 702, "I'm under 18" 44 tall at 760 (`Button`'s `text` variant,
      `btn--text`), the footnote at 814, ending at the bottom safe area. "I'm 18 or older"
      saves the answer and sends `age_check_passed`; "I'm under 18" sends
      `age_check_failed` and shows the exit in place, nothing saved.
    - The gate (`app/_layout.tsx`): `!ageCheckPassed` shows `age-check` alone;
      `ageCheckPassed` shows `(tabs)`, `search`, `your-genres`, `sign-in` and `verify`
      (both `presentation: "modal"`), and inside it `isSignedIn` guards `subscription`,
      `updates`, `support` and `alerts`; `sso-callback` and `health` stay outside. Passing
      the check lands on Watch with no `unstable_settings`. `useOnboardingComplete()`
      went; `useOnboardingSync()` stays; `useAlertTaps()` takes `isSignedIn`.
    - Retired: `(auth)/_layout.tsx`, `onboarding.tsx`, `genres.tsx`, `images.covers` and
      its four files; `sign-in.tsx` and `verify.tsx` moved to `app/` with `git mv`.
      `+not-found` and the error fallback go to `/age-check` before the check, `/discover`
      after.
  - **Guests and `requireAccount()`:** `useRequireAccount()`
    (`hooks/use-require-account.ts`) is true when signed in; otherwise it sends
    `signin_prompt_shown { reason }`, keeps the reason and `usePathname()` in memory
    (`lib/auth-routing.ts`: `SIGN_IN_REASONS`, `isSignInReason()`,
    `rememberSignInPrompt()`, tested), pushes `/sign-in?reason=…` and is false.
    `routeAfterAuth(sessionId)` acts once for each new session (Android finishes a Google
    or Apple sign-in twice), sends `signin_completed { reason }` when a prompt asked, and
    closes the sign-in screens: `dismissTo(opener)`, else `dismissAll()` while
    `canDismiss()`, else `replace("/")`. A viewer already signed in when sign-in opens is
    sent back at once. Profile for a guest: the line and the ember "Sign in"
    (`requireAccount("profile")`); hidden: the upsell, Manage subscription, Restore, the
    alerts row, Help with its heading, Development, Sign out, Delete account and the
    restore line; kept: Your genres, Usage analytics, Terms, Privacy, the version.
  - **The update screen:** `lib/app-version.ts`'s `isBelowMinimum()` (part by part, as
    numbers; false for anything missing or malformed, tested); `RootNavigator` draws
    `components/update-required.tsx` in place of the stack when
    `nativeApplicationVersion` is below `min_supported_app_version`. "Update" opens
    Google Play on Android; on iOS it waits for the app's id (`// TODO(store-link)`,
    D34).
  - **The probe** (`app/health.tsx`): a Catalogue section (series, episodes cached, the
    minimum, the poster host, the channel) and "Ask the age check again". Being outside
    the gate, the probe hands over to the age check itself when the answer is cleared.
  - **Found at the walk-through, and fixed:** signing out on Profile came back on Watch.
    `AuthedQueryProvider` and `AuthGate` rendered nothing while `useAuth().isLoaded` was
    false, which Clerk reports for a moment at every sign-in and sign-out, so the whole
    app unmounted and started again; a guest signing in over a series player (D20) would
    have lost it. Both now wait for Clerk's first load only (`hooks/use-clerk-loaded.ts`:
    `useClerk().loaded` through `useSyncExternalStore`), and the cache bucket follows
    `userId ?? null`. Proven on the phone: reader B's, the developer account's and a
    Google account's sign-outs stayed on Profile, and sign-ins kept the same tabs.
  - **Different from the page:** `dismissAll()` rather than `dismiss()` in a loop (the
    router runs a dismissal after the next render, so the loop could never end); a
    guest's link to an account-only screen leaves the viewer where they are, not on Watch
    (expo-router ignores a link to a screen the navigator doesn't hold, which no anchor
    changes), and nothing opens; guests also catch up at each start, as a join does; the
    guest line ends with a full stop; `genres_saved`'s `from` lost `onboarding` with the
    genre picker.
  - **Gates:** `typecheck` and `lint` clean; 405 tests in 33 suites (374 in 28 before:
    `catalog-sync`, `auth-routing`, `posters`, `app-version` and `types/series` are new).
    Both exports, one at a time, hold no "Read it.", no genre picker, no `splash-store`
    and no jpg (the four covers were the only ones); they predate the sign-out fix, which
    touched no platform file. The route types were regenerated with the CLI's own module.
  - **HTTP proofs, 23 of 23,** from a scratch script with a throwaway viewer (Clerk Backend
    API, deleted, 404): as a guest and as the viewer, the app's exact selects on both
    views (the columns read from its source), `reader_config()`, the tags through
    `parseSeriesTags()`, episodes 1 free and 2 locked with 0 likes and comments, no vendor
    id; the guest refused the `series` table (401); `posterUrl()`'s address 200,
    `image/webp`, `max-age=31536000`. Requests took 330 to 530 ms on Nano.
  - **The iPhone** (the XR on its development build, over Metro, driven from the PC; the
    owner did the text size, and on their own a sign-out and a Google sign-in):
    1. A first launch (the saved answer removed, the JavaScript reloaded): the age check,
       its five strings and nothing else, the title a heading, Inter only, the layout
       above, the links to `talebrim.com/terms` and `/privacy`.
    2. At 2.643× (Talebrim's own per-app size) the content is 1,338 points on an 896
       screen and scrolls; nothing leaves the width, and at the end both buttons and the
       footnote are on screen.
    3. "I'm under 18": the exit, two strings, nothing to press, nothing saved; after a
       reload, the question again.
    4. Passing lands on Watch, saved; the four tabs each open and select; the probe (the
       developer account, by ticket) read 1 series, 0 episodes cached, minimum none, the
       poster host, `SUBSCRIBED`, and its button brought the check back; passing it
       landed on Watch.
    5. Signing out from Profile: a guest on Profile, no age check, the line and an ember
       "Sign in" (50 tall), none of the hidden rows.
    6. As a guest: the cache held the test series, its episodes and the settings, three
       requests with no token; `talebrimapp://subscription` opened nothing; two real
       returns to the app ran one catch-up each, every catalogue query refetched within
       1.5 s.
    7. Reader B through the modal (`reason` `profile`): back on Profile with the account
       card, the modal closed; `signin_prompt_shown` and `signin_completed`, both
       `profile`. The owner's own Google sign-in through it sent the same pair.
    8. Signed in, a logline change reached the cached row 1.2 s after the broadcast
       arrived (the 750 ms batch, then the request).
    9. The minimum at 99.0.0: after a return (signalled, not a real one) the update screen
       stood in place of everything, no button on iOS. Offline with no settings in memory
       it gave way to the tabs; online again it returned. Cleared: gone at the next
       return.
    10. LogBox empty, no red box, since the last reload.
    11. Originality: the words are design § 11.3's and Talebrim's own; the look is the
        board's.
    12. Put back: the phone on its own Google account (by ticket), New chapter alerts on
        through Profile's sheet (iOS already allowed them), one iOS row in `push_tokens`
        for that account.
  - **Not seen:** Android (D32a); a native cold start read by the agent (restarts were the
    inspector's reload of the JavaScript; the owner's own first launch after D17 reached
    the phone did pass the check: its saved answer was there at the first read); a
    cold-start link; a real return for the update screen; Apple sign-in.
  - **Test data, made and removed:** the test series (published, a 1 × 1 WebP test file,
    tag `d17-test-genre`, two `ready` videos with fake ids, episodes 1 free and 2 locked),
    a logline change, the minimum at 99.0.0. Afterwards no series, episode, video, tag,
    link, poster file, stats, alert, count or activity row remained; the minimum is null;
    the live counts matched the start (1 draft series, 0 published, 0 episodes, 0 active
    tags).
  - **Left for the owner:** Talebrim's own text size came back at 0.823 (one notch smaller
    than its 0.882): Settings › Accessibility › Per-App Settings › Talebrim › Larger Text,
    one notch to the right.
  - **New words, copy for the owner's review:** "Stories worth staying up for";
    "Talebrim's series are made for adults. Are you 18 or older?"; "I'm 18 or older";
    "I'm under 18"; "By continuing you agree to the Terms of Use and Privacy Policy.
    Talebrim collects anonymous usage data to improve the app, which you can turn off in
    Profile."; "Talebrim is for adults"; "Talebrim's series are made for people 18 and
    older."; "Update Talebrim"; "This version of Talebrim is no longer supported. Update
    the app to keep watching."; "Update"; "Sign in to save series, unlock episodes and
    keep your coins."; "Sign in".
  - **Committed and pushed** on 2026-12-04 at the owner's approval: five commits on
    `micro-drama` (D17's revised page with the series README's D17 row; the catalogue
    queries, keys and sync; the age check, the gate, guest sign-in and the update screen;
    the fix that keeps the app mounted while Clerk switches accounts; this entry, with the
    phone notes of 2026-12-03 and 04). The dashboard had nothing to commit. Both `main`s
    are untouched. D09's and D10's revised pages stay uncommitted: they are other
    sessions' work.
- **D18 as built.** Run on 2026-12-04 at the owner's "Implement it", as reviewed the same
  day (`prompts/drama/D18 — The player engine and the new development builds.md`). App
  code, `package.json`, `app.json` and one iOS development build; no database or function
  change. D18 went before D09, D10 and D12, on Apple's stand-in streams (the page's first
  call); the owner flipped none of the calls. The three signed-playback checks (13–15)
  wait for D09.
  - **Part A, the libraries.** Removed: `expo-audio` 57.0.5, `expo-keep-awake` 57.0.2
    (it stays in `node_modules` as `expo`'s own dependency), `patch-package` 8.0.1 with its
    13 dependencies, `patches/expo-audio+57.0.5.patch` and the folder, the `postinstall`
    script, the `expo.autolinking` block and the `expo-audio` plugin entry. Installed in one
    `npx expo install`: `expo-video` 57.0.5, `expo-haptics` 57.0.3,
    `expo-apple-authentication` 57.0.2, `expo-clipboard` 57.0.2,
    `@posthog/react-native-plugin` 3.0.0 and `posthog-react-native` 4.90.1 (from 4.77.1;
    `@posthog/core` 1.55.2 → 1.71.0, `@posthog/types` 1.412.4 → 1.428.1). The lock,
    rewritten with npm 11.12.1: 5 packages added, 15 removed, 3 changed, nothing else (72
    lines in, 214 out; the root's `hasInstallScript` gone); a second rewrite changed
    nothing. `app.json`: `["expo-video", { "supportsPictureInPicture": true }]`,
    `"expo-apple-authentication"`, the splash's `image` moved into its `android` block,
    the `ios` block kept, and one new `infoPlist` key (below). `expo-doctor` 21 of 21: the
    `expo-asset` note went with `expo-audio`.
  - **The introspections** (both in the scratchpad at the build): iOS keeps the bundle id,
    `aps-environment`, the Sign in with Apple entitlement (there since 2026-12-02 from
    `@clerk/expo`'s plugin; `expo-apple-authentication` writes the same) and
    `ITSAppUsesNonExemptEncryption: false`; `UIBackgroundModes` is `["audio"]` again, now
    from the picture-in-picture option; no microphone string; dark, portrait, iPhone only;
    the launch storyboard lost its image view and constraints (the plugin leaves the
    unused `SplashScreenLogo` resource entry, and its cached storyboard colour reads white
    while the colour set it writes is `#150E1F`: the phone showed plain `bg`);
    `CFBundleAllowMixedLocalizations: true` arrived with `expo-apple-authentication`.
    Android: no `expo-audio` service, no `FOREGROUND_SERVICE`, `_MEDIA_PLAYBACK` or
    `MODIFY_AUDIO_SETTINGS` (its permissions are `INTERNET`, `SYSTEM_ALERT_WINDOW`,
    `VIBRATE` and the two removed), the main activity has
    `android:supportsPictureInPicture`, the splash keeps its image; nothing else changed.
  - **PostHog, found at the install and changed:** with the plugin installed,
    `posthog-react-native` 4.90 registers the phone's push token with PostHog and sends
    its own `$push_notification_opened` (which `before_send` never sees), both on by
    default. `lib/analytics.ts` sets `capturePushNotificationSubscriptions` and
    `capturePushNotificationOpened` false (the test pins them), and `app.json` carries
    `com.posthog.posthog.CAPTURE_PUSH_NOTIFICATION_OPENED: false`, PostHog's own key that
    keeps posthog-ios 4.2's launch hook out of the notification delegate: the one
    `infoPlist` entry beyond the page's. `@posthog/core` 1.71 no longer hands `before_send`
    null, so the function is typed on its return. Native crash capture is untouched (D30).
  - **Part B, the engine** (every *proposed* name kept):
    - `lib/video/tokens.ts`: `getPlayback(ids)` (distinct ids, in order asked, batches of
      `PLAYBACK_BATCH_SIZE` 10, a call in flight shared, a 15-second timeout),
      `prefetchPlayback(ids)`, `refreshPlayback(id)`, `clearPlaybackCache()` and
      `setPlaybackViewer(id | null)`; `PlaybackError` with `failure` `unauthorized` (401,
      never asked again as a guest), `network`, `server` or `malformed`. The answer is read
      as untrusted: a playable episode needs an https `hls_url` and an `expires_at` that
      parses, a bad thumbnail or caption entry drops only itself, a locked or unavailable
      one never carries a URL, an unknown status is `unavailable`. Only playable answers
      are kept, until 10 minutes before `expires_at` (`URL_REFRESH_MARGIN_MS`); a clear
      bumps a generation, so an answer to an older call is never kept. Logs hold counts
      and codes.
    - `lib/video/rules.ts`: `roleIndices()`, `assignPlayers()` (a permutation: a player
      keeps the item a role still wants, the rest take the rest, the role on screen first),
      `bufferOptionsFor(role, dataSaver)` (whole objects: the player on screen 30 s ahead,
      a neighbour 5 s; 10 and 2 with the data saver; Android's `minBufferForPlayback` at
      most the forward buffer; `waitsToMinimizeStalling` on; `// TODO(settings)` where
      the quality cap goes), `needsFreshUrl()`, `playerErrorAction()` (one refresh, then
      `fail`).
    - `lib/video/quality.ts`: `beginQuality()`, `recordFirstFrame()` (the first only),
      `recordStatus()` (loading before the first frame is the start, after it a stall;
      `idle` or `readyToPlay` ends one; an error's text loses any address or token),
      `recordTime()` (the picture moving on by more than 0.25 s ends a stall too),
      `summarizeQuality()`. `// TODO(playback-quality)` sits in the pool where an item
      leaves the screen with its numbers.
    - `lib/video/pool.ts`: `holdPool()` (the three players from `createVideoPlayer(null)`
      on the first hold, `doNotMix`, `keepScreenOnWhilePlaying`, no loop; the last to let
      go releases them), `releasePool()`, `subscribePool()` and `getPoolSnapshot()`
      (players and keys by role, `failed`), `showItems(items, active)`, `setPlaying()`,
      `setPlaybackRate()`, `firstFrameRendered()`, `refreshCurrent()` (Try again and the
      lab's forced refresh, through the error path), `readPool()` and `qualityOf()` for
      the lab. Only `current` is unmuted and plays; the neighbours are paused and muted,
      with `timeUpdate` every 0.5 s on the current player only. A player error gets one
      fresh source at the same second (after `onlineManager` says online), a second is the
      error state. `hooks/use-player-pool.ts` holds the pool for a screen.
    - `store/player-settings-store.ts`: `usePlayerSettingsStore`, key
      `talebrim.store.player-settings`, version 1, `partialize`, `migrate` and `merge`
      through `readPlayerSettings()` (each saved value kept only when it is what it should
      be), registered with the hydration gate from `app/_layout.tsx`; the defaults
      `autoplayNext` on, `dataSaver` off, `captionsOn` on, `captionSize` `medium` (of
      `CAPTION_SIZES`: `small`, `medium`, `large`, `extra_large`), `pictureInPicture` on;
      one `update(changes)`. Never cleared at sign-out.
    - Sign-out and sign-in: `useSignOut()` and the deletion path call `releasePool()`
      first; `clearUserScopedState()` clears the URL cache with the query cache;
      `AuthedQueryProvider` calls `setPlaybackViewer(userId ?? null)` as it renders (the
      effect would run after a screen's), so a guest's answers never serve the account.
    - `app/player-lab.tsx` (`/player-lab`), owner-only through `useIsDeveloper()`, inside
      the age check's and the signed-in guards, linked from the probe's "Player lab"
      button: Apple's three HLS examples as three entries (never through `tokens.ts`),
      and with D09 the first published series' first three episodes through `getPlayback()`;
      one full-screen `VideoView` (`nativeControls={false}`, `contentFit="cover"`,
      `surfaceType="textureView"`, picture-in-picture props from the store); Previous,
      Play/Pause and Next; chips 2×, Data saver, Picture in picture and Fresh source; one
      line per entry read every 500 ms (status, role, player status, seconds buffered,
      first frame, stalls, fresh sources, caption URLs, the video and subtitle tracks,
      the error); "picture in picture" in the header while the floating window is up. The
      route types were regenerated with the CLI's own module.
  - **Gates:** typecheck and lint clean; 468 tests in 38 suites (405 in 33 before: `rules`,
    `quality`, `tokens`, `pool` and `player-settings-store` are new; `analytics` pins the
    PostHog switches). Both exports, one at a time: `ExpoVideo` in both, `ExpoAudio` and
    `ExpoKeepAwake` in neither. `rg` finds no `expo-audio`, `expo-keep-awake`,
    `patch-package` or `buildFromSource` in `package.json`, `app.json` or `src`.
  - **Part C, the build:** EAS build `8635ffdf-87ed-4cd1-87a7-6eb227e71c87`, created
    13:11:04 UTC, finished 13:19:31, on `macos-tahoe-26.5-xcode-26.6` with Xcode 26.6
    (17F113): `npm ci` added 1,331 packages, `expo doctor` 21 of 21, no "Applying patches"
    line, `ExpoVideo` compiled (its dSYM is in the archive), `posthog-ios` 4.2.8 resolved
    by Swift Package Manager beside Clerk's packages with no "damaged project", the ad
    hoc profile `[expo] com.talebrim.app AdHoc 1796220636413` for Team ID `LVY2G93JM5`,
    the credentials reused with no Apple login asked. The owner's terminal printed `503
    Service Unavailable` after the upload, but the build had been created and was running
    (`build:list`); nothing was run again. Installed on the iPhone XR from the build's page;
    the app loaded over the second Metro (port 8082) and read `ExpoVideo`, `ExpoHaptics`,
    `ExpoClipboard`, `ExpoAppleAuthentication` and `PosthogReactNativePlugin` present,
    `ExpoAudio` absent, version 1.0.0 build 1, `executionEnvironment` bare.
  - **Fixed at the walk-through** (each with a test that failed before it):
    1. A neighbour played: `playbackRate = 1` on a paused player starts it on iOS
       (`expo-video` sets AVPlayer's `rate`). The speed is set only when it differs, then
       the pause; a speed change on a paused item keeps it paused.
    2. A jump reused the player on screen, whose old picture and sound ran on until the
       new item loaded: it pauses before `replaceAsync`.
    3. A player iOS paused at leaving stayed paused on return: the pool listens to
       `AppState` and plays the item on screen on `active` while the screen still wants it
       playing (settled at the build: § 7.6 says leaving pauses and nothing of the
       return; D19 may flip it). Seen at 14:56:41 and 15:03:12.
  - **The iPhone** (the XR on build `8635ffdf`, over Metro, driven from the PC; the
    developer account signed in by ticket with the owner's "done, yes"; the owner did the
    Home button, Control Center, the silent switch, the Safari tap and the cold start).
    Development-mode numbers, on the owner's Wi-Fi against Apple's CDN:
    1. The lab opened from the probe; the first stand-in's first frame came 6,483 ms after
       the open (4,781 and 3,305 ms at later opens).
    2. Twenty swaps, twice (40 in all): no error, three distinct players after every swap,
       the neighbours always muted and paused, the one on screen playing. From the press
       to the first frame: a preloaded neighbour already `readyToPlay`, median 198 ms
       (163–266 ms, one outlier of 5,499 ms); a neighbour still loading, median 2,749 ms;
       a jump to an item no player held, median 4,951 ms (2.5–6.0 s). § 5.3's 300 ms
       holds for a neighbour that has buffered; this CDN takes 2–6 s to a first frame
       from cold.
    3. 2×: the rate 2, 4.0 s of picture in 2.0 s, the voices at their pitch (the owner).
    4. Airplane Mode: the buffer (20 s ahead) drained in 33 s, the picture froze at
       360.2 s for 43 s, then carried on from 360.3 s with no fresh source once the
       connection returned. The Wi-Fi itself dropped twice during the afternoon (23 s at
       197.9 s, 8 s at 470 s), each time resumed the same way.
    5. Leaving with picture-in-picture off: paused at 245.4 s and stayed. With it on: the
       picture went on in the floating window (190 → 213 s in the background) and came
       back into the app; the floating window also started from the PC.
    6. Headphones: not verified (the owner has none at hand).
    7. Safari's player starting paused ours in the floating window (15:01:24); back in the
       app ours played on and Safari's stopped (the owner). Control Center's tile had
       done nothing: the Music app holds no song.
    8. The silent switch: the sound kept playing (the owner).
    9. The screen stayed on through two 11-minute stretches of playing with Auto-Lock at
       1 minute (the app active and the recorder running throughout).
    10. The launch screen after a cold start: plain dark, no logo, no text (the owner).
    11. PostHog: the dashboard's personal key can't read events (403 on `/api/projects/`
        and on `@current`). The client's own `flush()` of two real events (the alerts
        sheet closing) was accepted by PostHog, its queue 2 → 0, which is the SDK's own
        word that the send landed; the owner can confirm in PostHog's Activity.
    12. Put back: the developer account out through the app's own sign-out order, the
        everyday account in by ticket, "Notify me" in the alerts sheet (the permission
        read "can ask" on the new build; the owner tapped Allow on the system prompt),
        alerts on, one `ios` row in `push_tokens` for that account (15:13 UTC), the
        player settings at their defaults, every recorder removed.
    13–15. Wait for D09 (`playback` isn't deployed; Cloudflare's keys are empty).
  - **§ 7.10, item by item.** 1: not this page (no MP4; v1.1's). 2: the fallback exists:
    `availableSubtitleTracks` lists two English tracks per stand-in ("English CC", the
    default, and "English"), `subtitleTrack` null since nothing selects one; Cloudflare's
    with D09. 3: SDK 57 can't choose a track or cap the bitrate (`videoTrack` is
    read-only): `availableVideoTracks` lists each ladder (eight AVC renditions from 270p
    at 0.5 Mbps to 1080p at 8 Mbps; the HEVC example nine AVC and nine HEVC), and
    `videoTrack` showed 360p at 922 kbps on the player on screen and 234p at 341 kbps on
    the preloaded neighbour; the cap is D29's, likely a Cloudflare URL option that
    `playback` builds. 4 and 7: Android (D32a). 5: picture-in-picture works on iOS with
    `UIBackgroundModes: ["audio"]` as the plugin's option sets it; without it, untested.
    6: another app's sound pauses it, yes; headphones, not verified.
  - **Found, not changed:** `quality.ts` counts a seek as a stall (a seek passes through
    `loading`): D30's to refine. The introspection's cached storyboard colour (above).
    (Corrected in D19's review: this entry first said NetInfo didn't report Airplane Mode.
    The recorder had read Clerk's `.cjs` copy of `onlineManager`, not the app's: the phone
    notes of 2026-12-04.)
    In Metro's log: five "Cannot find native module 'ExpoVideo'" from the old build
    opening the new Metro before the install; "Should not already be working" three times
    from a Fast Refresh of the lab mid-render; the `NotFoundException` after an inspector
    reload (the phone notes); Realtime's `CHANNEL_ERROR` lines and one `[alerts] sync
    failed` during Airplane Mode, all expected.
  - **Two slips, the agent's:** a probe printed two Profile strings (the owner's name and
    address) once in its output, and the account switch kept the owner's Clerk id in a
    scratch file until the end (deleted). The phone notes carry both rules.
  - **Left on the phone:** a Safari tab on Apple's stream address, and the Music app
    opened once. In the repository: the second Metro (port 8082) keeps running for the
    phone; the one on 8081 is another session's.
  - **New strings, copy for the owner's review** (all development words, for the owner's
    lab alone; D19 and D20 write the viewer's): the probe's "Player lab"; in the lab
    "Player lab", "nothing to play", "{n} of {m}", "picture in picture", "Previous",
    "Play", "Pause", "Next", "2×", "Data saver", "Picture in picture", "Fresh source",
    "Close", "Apple fMP4", "Apple TS", "Apple HEVC", "Episode {n}", "Episode", "stand-in",
    "buffered {n} s", "first frame {n} ms", "stalls {n} ({n} ms)", "fresh sources {n}",
    "caption URLs {n}", "video …", "subtitles …", "none", "tracks not read yet",
    "error …", "Test series: …", and the one error state "Couldn't play this video." with
    "Try again".
  - **Committed and pushed** on 2026-12-04 at the owner's approval: four commits on
    `micro-drama` (D18's revised page with the series README's D18 rows; the libraries,
    the lock, `app.json` and PostHog's switches; the engine, the store, the lab and the
    sign-out order; this entry with the phone notes). The dashboard had nothing to commit.
    Both `main`s are untouched. D09's and D10's revised pages stay uncommitted: they are
    other sessions' work.
- **D19 as built.** Run on 2026-12-04 at the owner's "Implement it", as reviewed the same
  day (`prompts/drama/D19 — Watch screen — The Watch feed, its rail and likes.md`). App
  code only: no database, function, native, `app.json` or `eas.json` change, and no new
  build. D19 went before D09, D10 and D12 (the page's first call): the checks that need
  `playback` itself wait for D09, and the walk-through plays Apple's stand-in streams
  answered for `playback` in memory over Metro. The owner flipped none of the page's calls.
  - **Part A, the feed's order.** `lib/recommend.ts` became `lib/feed/rank.ts` (`git mv`,
    with its test), for series: `rankSeries(series, signals)` scores each series by the
    viewer's weight for its tags (a taste 2, a followed series' tags 3, a watched series'
    2, a finished one's 3; a habit counts half as much for each 30 days since, never below
    a quarter; five finished episodes say as much as a series will) over the square root
    of its tag count; series with no interest follow in the editorial order
    (`feature_rank` lowest first, the unranked last, then the newest `published_at`, then
    the id), which also breaks every tie; no tag fills more than two of the first five; a
    series the viewer finished is never offered. `reasonText()` gives the reason shown and
    `reasonWord()` the event's word (`taste`, `finished`, `featured`); `NO_SIGNALS` is the
    order with nothing known, which D19 uses (`TODO(tastes)`, `TODO(my-list)` and
    `TODO(progress)` in `hooks/use-feed.ts` mark where D25, D22 and D21 pass theirs).
    Found at the test: four of the carried expectations assumed a started or followed
    series outranks one with the same tag; the rule breaks that tie by the editorial
    order, so the expectations changed, not the code.
  - **The cards and the held order** (`lib/feed/cards.ts`, tested): `buildCards(series,
    firstEpisodes, signals, now = Date.now())` makes a card of each series whose episode 1
    is live and free (`FeedEpisode` is an `EpisodeRow` whose `series_id` is never null),
    ranked; `holdOrder(previous, fresh, keep)` keeps the order with each card's rows
    refreshed, appends a series new to the catalogue after the last card, and drops one
    that left unless it is in `keep`; `cardsAround(cards, active)` is the card on screen
    and its neighbours. `firstEpisodesOptions()` (`lib/queries/series.ts`) reads every live
    episode 1 in one request (`episodes_catalog`, `number = 1`, by `series_id`, the series
    list's cap) under the persisted key `episodes.first()`, which `staleCatalogKeys()` (now
    exported) always includes. `useFeed(active)` (`hooks/use-feed.ts`) builds the order
    once and then holds it through every refresh; its Try again builds it anew and
    refetches; a cache clear (a sign-out) keeps the cards until the cache fills again;
    "error" shows only once a retry has stopped fetching, so Try again shows the loading
    state meanwhile.
  - **Part B, the feed and the pool.** Watch (`app/(tabs)/index.tsx`) is a vertical
    `FlatList` paged by the screen's measured height (`getItemLayout`, `pagingEnabled`,
    `disableIntervalMomentum`, `decelerationRate="fast"`, no bounce, `windowSize` 3, one
    item a batch), keyed by series id; the card on screen settles on `onMomentumScrollEnd`,
    or on `onScrollEndDrag` when the drag ends exactly on a page. The pool's three players
    follow the card on screen and its neighbours through `showItems(items, active)`, where
    an item is `poolItemFor(answer)` (`lib/feed/playback.ts`: key the episode id, source the
    signed HLS URL, `refresh` one fresh `playback` call) and null while the answer isn't
    known (`showItems()` now takes null items: that player holds nothing). The screen asks
    `getPlayback()` for the card on screen and its neighbours once each, and again when a
    URL nears its expiry; a call that fails marks its cards, cleared by Try again or the
    connection's return; `peekPlayback(id)` (`lib/video/tokens.ts`, new) reads an answer
    already in memory as the cards render, so the head start's card is never unloaded
    while a call resolves. Each card renders one `VideoView` (`nativeControls` off, cover,
    `surfaceType="textureView"`, picture-in-picture props on the card on screen from the
    `pictureInPicture` setting) with the pool's player for its episode, and keeps its
    picture until its own view draws a frame: a flat `surface` box, the public poster
    (`expo-image`, `memory-disk`, `contentPosition="top"`, `priority="high"`), then the
    signed thumbnail (`cachePolicy="memory"`: never on disk, rule 7). Once the card on
    screen has started, `prefetchPlayback()` asks for the next five cards' URLs.
    `usePlayWhenFocused(wantsToPlay)` (`hooks/use-play-when-focused.ts`) is the one place
    `setPlaying()` is called: focused and wanting to play (not paused by the viewer, not at
    the end, online, with an answer); another tab or a modal pauses, a return plays on;
    unmounting stops. The end: the episode stops on its last frame (`loop` off), the
    centred play button reads "Play again" and a tap replays through `replayCurrent()`
    (`lib/video/pool.ts`, with `seekCurrent()` for the scrubber); `TODO(auto-advance)`
    marks D20's place.
  - **The head start** (`lib/feed/head-start.ts`): the age check's `Question` calls
    `prepareFirstCard()` as it mounts: both catalogue queries, the first card, its
    `playback` answer, a hold on the pool and `showItems([item], 0)` without playing, so
    episode 1 buffers during the check; any failure is no head start. Watch calls
    `releaseHeadStart()` after `usePlayerPool()` has taken its own hold, so the pool is
    never released in between; "I'm under 18" releases it too, and a preparation still
    under way then does nothing more.
  - **Part C, the overlay.** `GlassSurface` moved from the tab bar to
    `components/ui/glass.tsx` (the tab bar imports it; `expo-blur` is required there only,
    and § Tech Stack's line follows), with `clear` for a clear Liquid Glass over a 35% `bg`
    dim, and `GlassControl` beside it: a round glass button (44; 52 on the rail; 72 for the
    play button) with a `body` icon, or a solid `fill` disc with an `ink` icon for a toggle
    that is on; `components/ui/index.ts` and § Component Creation Rule list both. The theme
    gained `controlGlass` (`raised` 70% tint, frost and fill, `body` 18% rim),
    `videoScrimTop` (130 tall, `bg` 65% to 0) and `videoScrimBottom` (440 tall: 0, `bg` 70%
    at 40%, 88% at the foot; 92% with Increase Contrast).
    `components/video/feed-card.tsx` (`FeedCardView`) lays one card out as the [Watch]
    board: the header's controls `insets.top + 6` under the status area (Search at 53 on a
    47 status area) and 16 from each side, with the streak chip's place `TODO(rewards)` and
    Search opening today's `/search`; the rail 14 from the right; the story block 16 from
    the left with 87 clear for the rail; the progress line 16 from each side and 10 above
    the tab bar (`useBottomTabBarHeight()`); the rail's last tag 82 above the line; all of
    it anchored to the foot. **The story block ends 34 above the line, where the board
    draws about 22:** the line's 44-point touch area reaches 30 above it, and a chip's and
    the line's touch areas never overlap (§ Accessibility). The caption box's place stays
    empty for D29. `components/video/story-block.tsx`: the title in Title 1 champagne
    through `titleCase()` (2 lines, 3 opened; a button with the hint "Opens the episodes",
    `TODO(episodes)`), "Episode 1 of 66" in Subheadline `body` 85% with tabular figures,
    the logline on two lines with "More", which opens the synopsis (to 8 lines) and every
    tag in place and becomes "Less"; a tap outside folds it, and so does leaving the
    screen; the tags are glass chips 32 tall in Footnote 13/500 (`TODO(discover)`), the
    first two in one row when folded. `components/video/progress-scrubber.tsx`
    (`ProgressScrubber`), rebuilt from the tag's scrubber: 2 pt of ember on `body` 20%,
    4 pt with a 14 pt ember thumb rimmed in `body` while dragging, 44 to touch (28 above
    the view, 6 below: the area ends where the tab bar begins); it follows the player's
    `timeUpdate` with a 500 ms linear tween on the UI thread, jumps back at once, scrubs on
    a horizontal drag (6 points sideways activates, 12 up or down hands the touch to the
    swipe; *proposed*, checked on the phone) or a tap, and is an `adjustable` element,
    "Playback position", whose increment and decrement move 10 seconds (*proposed*); its
    spoken time re-renders once a second. `components/video/action-rail.tsx`
    (`ActionRail`, which D20 reuses): Like, Share, Comments, Episodes and My List as five
    52 glass controls 12 apart with a 24 pt icon, each tag 4 beneath (Caption 12/600 `body`
    on `bg` 70%, radius 8, tabular); Like on fills `blush` with `heart.fill`, My List on
    fills `teal` with a check; the Like and Comments tags show the count from 1
    (`formatCount()`: "1.7K", rounding down) and their word at none. Text over video is
    capped at 1.5×.
  - **Part D, the gestures.** Gesture Handler on the card's picture view:
    `Gesture.Exclusive(doubleTap, tap, hold)`. A tap waits 250 ms for a second one, then
    plays or pauses (or folds the opened synopsis), with a centred 72 pt glass play button
    while paused; a double-tap likes (never unlikes) and leaves a 96 pt `blush` heart where
    the finger was (`components/video/double-tap-heart.tsx`: grows from 0.8 to 1.1 and
    fades over 400 ms; with Reduce Motion it only fades); press and hold 300 ms within
    10 points plays at 2× through `setPlaybackRate(2)` with a light tick (`lib/haptics.ts`,
    `lightTick()`), and the hold's end, through the gesture's `onEnd` (an active hold only;
    a tap never ends one), sets 1; a vertical swipe is the list's. **Found in Gesture
    Handler's source, and the layout follows it:** on iOS a sibling's recognisers never see
    a touch on a control, and on Android the handler search stops at the first view with a
    background, so every control is a sibling of the gesture view inside each list item,
    never a descendant and never outside the list (a swipe that starts on a control still
    scrolls), and plain text and its rows let a touch through to the picture
    (`pointerEvents`). To a screen reader a card is one element, "{Title}, episode 1 of
    66", with the actions "Next story", "Previous story", "Play" or "Pause", and "Like" or
    "Unlike"; a card off screen hides its elements. The rail's labels: "Like episode 1,
    2,431 likes" ("Unlike …" when liked), "Share {Title}", "Comments, 86" or "Comments",
    "Episodes, 1 of 66" or "Episodes", "Add {Title} to My List" or "Remove {Title} from My
    List". "Liked" and "Like removed" are announced through `useAnnounce()`.
  - **Part E, likes and Share.** `lib/likes.ts` (tested): `withLikeCount(rows, episodeId,
    ±1)` (never below 0) and `withLiked(liked, episodeId, isLiked)`; `formatCount()` and
    `formatCountSpoken()` in `lib/format.ts` (tested, and `no-leaks` pins "0" for a count
    that isn't a number). `lib/queries/likes.ts`: `likedEpisodesOptions(userId,
    episodeIds)` reads the viewer's own likes among the feed's episodes in one request,
    under `likes.episodes(userId, sorted ids)` in the viewer's persisted bucket;
    `likeEpisode()` upserts `{ episode_id, series_id }` with `onConflict: "user_id,
    episode_id"` and `ignoreDuplicates`, `unlikeEpisode()` deletes by `episode_id`; neither
    sends `user_id`. `hooks/use-episode-like.ts`: `useLikedEpisodes(episodeIds)` and
    `useEpisodeLike(episode, likesKey, liked)` → `toggle()` and `likeByDoubleTap()`, in
    `use-my-list.ts`'s pattern: a guest goes through `requireAccount("like")` (the pause
    under the sign-in modal is the focus hook's); the heart and the cached count change at
    once in the viewer's liked set, `episodes.first()` and `episodes.bySeries(seriesId)`
    (a key that isn't cached is left alone); changes to one episode share the scope
    `like:<episodeId>`; a refusal puts both back and says "Couldn't save your like. Try
    again."; settling refreshes the viewer's likes only, when the last change settles, and
    never a catalogue key; a like ticks lightly; `episode_liked` and `episode_unliked` go
    once the server confirms. Share: `Share.share` with "{Title} on Talebrim" and
    `share_tapped` (`TODO(store-link)`). Comments shows `comment_count` from 1 and isn't
    drawn while `comments_enabled` is false (`reader_config()`); Episodes says "Episodes";
    My List says "My List" with `plus`, `saved` false until D22; the three presses are
    `TODO(comments)`, `TODO(episodes)` and `TODO(my-list)`.
  - **Part F, the events** (`lib/analytics.ts`; `hooks/use-episode-events.ts`):
    `feed_card_viewed { series_id, position, reason }` once per card per visit to Watch;
    `episode_started { series_id, episode_id, number, from: "feed", access }`, `access`
    being `playback`'s status; `episode_finished { …, seconds_watched }` at 90% of the
    length or `playToEnd` (`FINISHED_AT` and `isFinished()` in `lib/video/rules.ts`, tested;
    D21 imports them); `episode_left_early { …, percent }` when the viewer moves on before
    that; `episode_liked { series_id, episode_id, from: "button" | "double_tap" }`,
    `episode_unliked { …, from: "button" }`, `share_tapped { series_id }`. **Settled at the
    build: `episode_started` fires at the player's first time report on screen** (the
    picture is moving, at most half a second after its first frame) rather than at the
    view's first-frame event, because a preloaded neighbour draws its first frame off
    screen, so that event can't mark the start on screen; the prefetch of the next five
    runs at the same moment. One set per time a card comes on screen.
  - **The states,** each from `StateScreen` on `bg` at 92% over the cards where there are
    any, else on `bg`: offline "You're offline" / "Talebrim plays again when you're back
    online. Your list is still here." (playback pauses and resumes with `useIsOnline()`);
    empty "Nothing to watch yet" / "New series are on their way." / "Try again"; failed
    "Couldn't load Talebrim." / "Check your connection and try again." / "Try again";
    loading with no card yet is the flat `surface` a card's picture starts as, never a
    spinner; a card whose `playback` call failed, whose answer carried no URL, or whose
    player failed twice shows "Couldn't load this episode." / "Check your connection and
    try again." / "Try again" (`refreshCurrent()`, and the answer asked for again) while
    the other cards go on.
  - **Checks:** `typecheck` and `lint` clean (the React Compiler rules shaped the hooks:
    state that follows a prop is adjusted during the render that brings it, never in an
    effect, and the clock is read inside `buildCards()`, not in render); 490 tests in 40
    suites (468 in 38 before: `cards` and `likes` are new, `recommend` became `rank`, and
    `format`, `no-leaks`, `rules`, `pool`, `query-client`, `catalog-sync` and `contrast`
    grew). Both exports, one at a time: the new screens' strings are in both bundles,
    Material Symbols in Android's only, `expo-blur` from `glass.tsx` only; the one
    `devstreaming` address is D18's lab. `docs/design-system.md` lists the glass surface
    and control, the scrubber, the rail and the card; `global.css`'s `progress` comment
    points at the scrubber.
  - **Contrast, exactly** (over a white frame, the worst case): the title in champagne on
    the scrim's 70% start 5.64, "Episode 1 of 66" 5.21, a tag on `bg` 70% 6.46, a glass
    control's icon and a chip's label on `raised` 70% 5.26, a state screen's title on `bg`
    92% 14.15 and its line 5.91, `ink` on a liked `blush` disc 9.29 and on a `teal` disc
    11.34, the ember line against the scrim's 88% foot 4.17: all pass. **One gap, pinned
    in `contrast.test.ts` and for the owner:** the ember line against its `body` 20% track
    at the scrim's foot is 2.27:1 (3.24 on `bg`, D16's pin): the track lightens over a
    bright frame. Against the scrim itself the line passes, and the 4-point line and thumb
    while dragging are rimmed in `body`. The tab bar's labels over the brightest frame are
    `muted` on `raised` 90%, 4.31 (D16's pin); the bar at 92% would be 4.60 and labels in
    `body` 85% 7.96: step 12 of the walk-through looks, and the owner decides.
  - **Different from the page,** beside the two settled points above: `buildCards()` takes
    the clock as a fourth argument; the hold ends through `onEnd`, with no flag; Try again
    on a failed feed shows the loading state while it fetches; a cache clear keeps the
    cards; the scrubber's line moves without a render.
  - **New strings, copy for the owner's review:** "Search"; "Play", "Pause", "Play again";
    "Next story", "Previous story", "Like", "Unlike"; "{Title}, episode 1 of 66"; "Episode
    1 of 66"; "More", "Less", "Opens the episodes", "Shows the synopsis and tags", "Folds
    the synopsis and tags", "Opens Discover on this tag"; "Like episode 1, 2,431 likes",
    "Unlike episode 1, 2,431 likes", "Share {Title}", "Comments, 86", "Comments",
    "Episodes, 1 of 66", "Episodes", "Add {Title} to My List", "Remove {Title} from My
    List", "My List", "Share"; "1.7K", "12K", "1.2M"; "Playback position", "0:42 of 2:10";
    "Liked", "Like removed", "Couldn't save your like. Try again."; "{Title} on Talebrim";
    "You're offline", "Talebrim plays again when you're back online. Your list is still
    here."; "Nothing to watch yet", "New series are on their way."; "Couldn't load
    Talebrim.", "Check your connection and try again."; "Couldn't load this episode.";
    "Try again".
  - **The iPhone** (the XR on D18's build, over the second Metro on 8082, driven from the
    PC at the owner's "yes, run the test … full authority to control the phone"; four test
    series with posters, tags and twelve episodes made in the live database with the
    service key from the PC, Apple's three stand-in streams answered for `playback` in
    memory, a recorder on the pool, analytics, haptics, announcements and `Share`).
    Development-mode numbers on Apple's CDN over the owner's Wi-Fi:
    1. The head start: the age check back in 263 ms, 7.5 s of episode 1 buffered during a
       3-second read; after "I'm 18 or older" the first frame came 454 ms later, playing at
       414 ms, `episode_started` at 404 ms (the target 2.5 s). The fresh order was B, D, C,
       A: `feature_rank` 1 and 2, then the newest.
    2. Twenty moves through the card's own Next and Previous actions, and the owner's own
       swipes: the card settles in 27–247 ms; a preloaded neighbour's picture moves 109–328
       ms after the settle (median about 216); a card given its player under 1.5 s before
       takes 1.3–9.3 s (the CDN's cold start); one sound at a time throughout; no failure.
    3. On the owner's account: a tap pauses with the 72-point play button and a tap plays; a
       double-tap draws the heart where the finger was, fills the rail's disc, reads "Unlike
       episode 1, 1 like", ticks, announces "Liked", sends `episode_liked {double_tap}` and
       writes one row (count 1); a second double-tap draws a heart and writes nothing; the
       rail's Unlike announces "Like removed", sends `episode_unliked {button}` and removes
       the row (count 0); the hold's handlers run 2× (3.4 s of picture in 1.7 s) with the
       tick and set 1 at the end.
    4. A guest's Like: `signin_prompt_shown {like}`, the sign-in modal, playback paused under
       it; reader B signed in by email and code: back on the same card 1.7 s later, playing,
       with `signin_completed {like}`.
    5. Rows come and go with the heart; a refused request rolls back under 300 ms with
       "Couldn't save your like. Try again."; with TanStack offline the optimistic like waits
       ("Liked" announced), is sent at the return (`episode_liked`), then unliked.
    6. Share (the owner's finger): the share sheet with "{Title} on Talebrim", `share_tapped`.
    7. More opens the synopsis and every tag, Less and a tap outside fold them, playback goes
       on.
    8. Picture-in-picture: three times from the owner's Home swipe, the player playing on in
       the background each time (the recorder's `AppState` background with the time moving),
       and once started from the PC.
    9. Discover pauses at the same second; Watch resumes from it.
    10. VoiceOver's speech: skipped at the owner's word. Its mechanics, driven from the PC:
        the card's accessibility action "Like" announces "Liked", sends `episode_liked` and
        writes the row; the rail's control announces "Like removed"; the scrubber's increment
        and decrement seek 10 s each way ("38 seconds of 10 minutes").
    11. Reduce Motion and the largest text: the owner's report, nothing wrong.
    12. The tab bar's labels over the brightest frame: the owner saw nothing to change, so the
        bar stays at 90% (`contrast.test.ts` keeps D16's pin).
    13. Offline, live: "You're offline" and a pause within the second, playing on at the
        return. Offline at the start: the skeleton and "You're offline", the series query
        paused; online, the cards and playing. One card failing (no URL, then a 401 from the
        stand-in): its failure state while the others go on, Try again with the 401 still
        failed, Try again then playing. The feed failing: "Couldn't load Talebrim." (after
        23.5 s: below) and Try again back to the cards. The feed empty: "Nothing to watch
        yet". A real Airplane Mode: not seen (below).
    14. With `comments_enabled` on in the cache the rail reads "Comments, 86" and "Comments";
        set back, the control is gone.
    15. Put back: reader B out through the app's own sign-out order (the fix below proved:
        `releasePool`, then the tab's new hold and `showItems` of the four cards within 100
        ms, the guest playing at 0.2 s); the owner's everyday account in by a one-time ticket;
        New chapter alerts on through Profile's row and "Notify me" (the permission already
        granted), one `ios` row in `push_tokens`; the player settings at their defaults; the
        recorder's 17 wrappers and its AsyncStorage scratch key removed; the four series, 12
        episodes, 12 videos, 3 tags, 7 links, 4 posters, 2 likes, 3 like-count rows, 1
        comment-count row, 12 episode alerts and 4 stats rows removed; every count the same
        as the start (1 draft series, 0 published, 0 episodes, 0 tags, 0 likes, 352 activity
        rows, 1 push row), comments off; the JavaScript reloaded, Watch on "Nothing to watch
        yet" until a real series is published.
  - **Fixed at the walk-through** (each with a test or the owner's screenshot):
    1. The owner's screenshot of the empty Watch showed no Search button: the state overlay
       drew over the header. The overlay now renders before the top scrim and the header, so
       the header's controls stay on top of every state.
    2. Signing out on the Watch tab left the feed with no player: `releasePool()`, first in
       the sign-out order, releases the pool from under the mounted tab, whose hold was then
       dead, so the cards drew with no player and nothing played until the app restarted.
       `usePlayerPool()` now listens to the pool and takes a new hold when the pool was
       released from under it; the screen re-shows its items when the pool's player changes
       (`poolPlayer` in the effect's dependencies); `usePlayWhenFocused(wantsToPlay, player)`
       tells a new player to play again, since a new player starts paused.
       `hooks/__tests__/use-player-pool.test.ts` (new, on react-test-renderer) pins both the
       hold while mounted and the new hold after `releasePool()`. Proved on the phone twice.
  - **Picture-in-picture's shape** (the owner, 2026-12-04: the floating window was
    landscape). iOS sizes the window from the video's own picture (`AVPlayerViewController`'s
    picture-in-picture, which `expo-video` leaves alone): the stand-in stream is 1920 × 1080
    (`videoTrack.size` read on the phone) in a 414 × 896 card view, so its window is wide,
    and a 9:16 episode's is tall. Shown on the phone with NASA's public-domain Moon clip
    (1080 × 1920, 4 min 52 s) answered for `playback` through a layer over the stand-in,
    started from the PC: the owner saw a tall window. Nothing in the app to change; D10's
    first upload shows it with a real episode.
  - **Not verified by the recorder,** for D20's walk-through to take first, with a real
    finger: a finger's hold (the native recognition of the long press inside
    `Gesture.Exclusive(doubleTap, tap, hold)`), a finger's drag of the line against the
    list's swipe, a real Airplane Mode, and VoiceOver's speech. The owner reported the hold,
    the drag and picture-in-picture as working in the first pass, but the phone's log holds
    no 2× rate, no seek and no offline moment from any of three passes (the app's `AppState`
    never saw Control Center open while Watch was in front), and the owner skipped the last
    pass. From the PC, the long press fed to Gesture Handler's JavaScript receiver as its
    native recogniser reports an active press ran 2× and back three times, so the engine
    behind the finger is proven.
  - **The app restarted twice** during the owner's Settings steps: iOS killed the development
    build in the background, and a cold start calls the real `playback`, which isn't
    deployed until D09, so every card read "Couldn't load this episode." until the stand-in
    was back. The recorder's memory went with each restart; a copy in AsyncStorage was kept
    afterwards (the phone notes).
  - **Found, not changed:**
    - The failed feed shows after about 23.5 s: TanStack's default retries (two, at 1 s and
      2 s) on each of the two catalogue queries, three requests each. The loading state
      stands meanwhile.
    - The held order appends a series new to the catalogue after the last card (the four
      test series arrived A, B, C, D on the running screen, then B, D, C, A on a fresh
      build), as Part A asks.
    - `episode_left_early` fires on every move away, a move within a second of the start
      included (`percent` 0).
    - The catalogue broadcast reached the phone as the test data was inserted, and the feed
      refreshed without a reload.
    - A card's accessibility action runs when called on a card off screen (a probe liked the
      neighbour): VoiceOver can't reach one (`accessibilityElementsHidden`), so no change.
  - **Gates after the fixes:** `typecheck` and `lint` clean; 492 tests in 41 suites (490 in
    40 before: `use-player-pool` is new).
  - **Committed and pushed** on 2026-12-04 at the owner's approval: four commits on
    `micro-drama` (D19's revised page with D21's line; the feed, the overlay, the rail,
    likes and the focus hook with their tests and the design-system guide; this entry,
    with the phone notes of 2026-12-04; D20's revised page with D29's line, the series
    README's D19 and D20 rows and this file's `VideoView`, `expo-haptics`, SVG and toggle
    lines, as its own commit). The dashboard had nothing to commit. Both `main`s are
    untouched. D09's and D10's revised pages stay uncommitted: they are other sessions'
    work.

---

## Decisions — 2026-12-05

- **D20 as built.** Run on 2026-12-04 and 05 at the owner's "Implement it", as reviewed on
  2026-12-04 (`prompts/drama/D20 — Series player, Episodes sheet and Chapter card — The
  series player, the Episodes sheet and auto-advance.md`). App code, and the dashboard's
  `contact-support` function; no database, native, `app.json` or `eas.json` change, and no
  new build. D20 went before D09, D10 and D12 (the page's first call): the walk-through
  played three test series the agent made and removed, with Apple's stand-in streams
  answered for `playback` in memory over Metro and the locked episodes answered locked with
  no URL; the checks that need `playback` itself wait for D09. The owner said yes to the
  test data, the function's deploy and the test message (owner task 1) and flipped none of
  the page's calls. On 2026-12-05 the owner asked for the rest of the walk-through to run
  from the PC alone ("full authority to control the phone"): what a finger or an iOS
  setting would have done was driven over Metro's inspector, and each step below says
  whether it was seen, driven or stood in for.
  - **Part A, the rules** (`lib/video/rules.ts`, every *proposed* name kept, tested in
    `rules.test.ts`): `nextEpisode()` (the next higher live number, never number + 1);
    `afterEpisode()` (`countdown`, `locked`, `waiting`, `end_complete`, `end_ongoing`);
    `COUNTDOWN_MS` 3,000 and `countdownAt(startedAt, now)`, the number and the moment it
    next changes from the same two readings (the card takes both from `Date.now()`);
    `RANGE_SIZE` 30 with `episodeRanges()` and `rangeIndexOf()`; `tileState()` (`playing`,
    `locked`, `watched`, `unlocked`, `free`, and `isNew` on top) over `isOpen()`, the
    display rule (free, an `episode_unlocks` row, or a plan; the server decides at play
    time); `episodeAccessWord()` for the events; `episodesLine()`'s six sentences;
    `PLAYER_SPEEDS` (0.75, 1, 1.25, 1.5, 2); `END_CARD_PICKS` 2 with `endCardPicks()`
    (D19's `rankSeries()` with this series finished, so it is never offered and a pick
    sharing its tags reads "Because you finished {Title}"); and `forNewViewer()` (below).
    The tests cover skipped numbers, the sweep in 1 ms steps, 30 to 200 episodes and a gap,
    every tile state in order and every sentence.
  - **Part B, the pool** (`lib/video/pool.ts`): `PoolOwner` is `watch`, `series`,
    `head-start` or `lab`; `holdPool(owner)`, and the newest hold owns the pool;
    `showItems()`, `setPlaying()`, `setPlaybackRate()`, `seekCurrent()`, `replayCurrent()`
    and `refreshCurrent()` take the owner first and do nothing for any other; the snapshot
    carries `owner`; `usePlayerPool(owner)` and `usePlayWhenFocused(owner, …)` follow, and
    the head start and the lab name themselves. The speed is the owner's visit's: each new
    player on screen gets it, a neighbour stays paused at 1, and letting go gives the hold
    before its own speed back (Watch's is 1). **The hand-over at 90%:** `useEpisodeEvents()`
    gained `onFinished` (at `isFinished()`), where Watch reads the series' episodes, finds
    `nextEpisode()` and its `playback` answer and shows it in the pool's `previous` slot;
    when the countdown ends the series player takes the pool with that episode on screen,
    and `assignPlayers()` keeps the player holding it. **Found on the iPhone and settled:**
    an item that played to its end and comes on screen again starts over, not at its last
    frame (a neighbour keeps its place off screen; D21 brings the viewer's own place).
    Tests: two holders, the ignored caller, the hand-back and the free, the speed across a
    role change and on a paused item, the kept player, the finished item.
  - **Part C, the Episodes sheet** (`app/episodes/[seriesId].tsx`): `presentation:
    "formSheet"`, `sheetAllowedDetents: [0.7, 1]`, `sheetInitialDetentIndex: 0`,
    `sheetGrabberVisible: true`, `contentStyle` `raised`, inside the age check's guard and
    outside `isSignedIn`; params `seriesId`, `playing` and `from` (`rail` or `title`).
    **No `opener` param:** the pick is handed over in memory (`lib/series/hand-over.ts`,
    `handOver()` and `takeHandOver(seriesId)`, read once) and whichever screen regains focus
    for that series takes it as its focus returns, so the sheet needn't know who opened it.
    Contents as the board, 20 from each side, "Episodes of {Title}": `SheetCloseButton`
    (`components/ui/sheet-close-button.tsx`: a 30 disc of `muted` 22% with a 14 `closeSheet`
    icon, 44 to touch, "Close"; D22–D26 reuse it); the title in Title 3 `champagne`;
    `episodesLine()` in Subheadline with tabular figures; D16's `SegmentedControl` restyled
    to the board (a 40 `bg` track, radius 12, the selected segment `muted` 25%, content
    text to 2×, 5 of slop, scrolling sideways past five segments; "Episode range"); and
    `EpisodeGrid` (`components/series/episode-grid.tsx`: `TILES_PER_ROW` 5, 10 apart, radius
    12 with `borderCurve`, the number in Headline with the mark beneath it, the playing
    tile's 2 pt `ember` ring and 10 pt play mark, a locked tile's 1 pt `muted` 25% outline,
    the new dot `teal`; `LOADING_TILES` 30 for the skeleton; offline a locked tile says
    ". Needs a connection" and is disabled; the group "Episodes 1 to 30"). Two icons:
    `watched` (`checkmark`, `check`) and `openEpisodes` (`chevron.down`, `expand_more`).
    Data: the series row, its live episodes, `useEntitlement()`, and the viewer's own
    `episode_unlocks` rows through `unlocksBySeriesOptions(userId, seriesId)`
    (`lib/queries/episode-unlocks.ts`, read only) under the new root `episodeUnlocks`
    (`all(userId)`, `bySeries()`), persisted in the viewer's bucket
    (`query-client.test.ts`); watched and new are `TODO(progress)`. Openers: Watch's rail
    Episodes and its title (D19's `TODO(episodes)`), the player's rail Episodes and its
    capsule; none while a sheet is up. Android draws the board's grabber (D32a).
  - **Part D, the series player** (`app/series/[id].tsx`): `presentation:
    "fullScreenModal"`, `animation` `slide_from_bottom`, or `fade` under Reduce Motion
    (read live), `gestureEnabled: false`; params `id`, `episode` and `from` (`feed` or
    `end_card`); without a live `episode` it opens episode 1 (`TODO(progress)`). A vertical
    paging list as the feed's, keyed by episode id, holding the pool as `series`; the page
    on screen and its neighbours are asked of `getPlayback()`, the next three of
    `prefetchPlayback()` once the page has started (`PREFETCH_EPISODES`). `EpisodePicture`
    (`components/video/episode-picture.tsx`) is D19's picture with its gestures and poster,
    taken out of `FeedCardView` so Watch and the player share one; here its actions read
    "Next episode" and "Previous episode". **A locked page** (the answer's `locked`, or the
    display rule before it) draws the poster under `bg` 72%, a 34 pt lock and "Episode 13
    is locked" in Title 3 `champagne`, with the top row and nothing else; settling on it
    runs the lock moment once. **The overlay:** the top row `insets.top + 6` under the
    status area and 16 from each side (`PlayerTopRow`, `components/video/player-top-
    row.tsx`: Close; the glass capsule 36 tall and 44 to touch, "Episode 7 of 66" with a
    16 pt chevron, "… Opens the episode list"; the captions toggle, `teal` when on through
    `GlassControl`'s new `iconColor`; More); the rail 14 from the right with its last tag
    18 above the scrubber, its likes read by series (`likedEpisodesBySeriesOptions()` in
    `lib/queries/likes.ts`, key `likes.series(userId, seriesId)`,
    `useLikedEpisodesBySeries()`); the title block 16 from the left with 87 clear for the
    rail, the title in Title 1 on one line and one line of logline; the scrubber 16 from
    each side at the home area with its new `expanded` state (the 4 pt line and thumb, and
    8 beneath them the times row in Footnote medium `body` 85%, "0:42" at the left and
    "1:18 left" at the right; `SCRUBBER_EXPANDED_HEIGHT` keeps its room while hidden); the
    bottom scrim 360 tall (`videoScrimBottom.playerHeight`). **What hides** 3 s into
    playback (`CONTROLS_HIDE_MS`), over 250 ms: the top row, the play button, the thumb and
    the times; the rail, the title and the 2 pt line stay. Never while paused, scrubbing,
    with the menu up or a screen reader on; hidden, they take no touches and leave the
    accessibility tree. **More** is `MenuView` from `@expo/ui/community/menu`, drawn only
    when `requireOptionalNativeModule("ExpoUI")` finds the module (D18's build has it):
    Speed (0.75× to 2.0×, the current one `on`), Data saver (`on` with the setting) and,
    for an account, Report a problem. **The lock moment** (`hooks/use-lock-moment.ts`):
    `requireAccount("unlock")` for a guest, nothing for a member, `TODO(unlock)` for anyone
    else (D26). The captions toggle flips `captionsOn`; the layer is `TODO(captions)`
    (D29). Back (Close, Android back) returns to Watch at the same card.
  - **Part E, the chapter card** (`components/series/chapter-card.tsx`, in the player and
    on Watch in place of D19's "Play again"): at `playToEnd` the last frame dims to `bg`
    72% over 250 ms, and a column 24 from each side, from 300/852 down and scrolling when
    taller, holds the series name in Subheadline `body` 85%, "Episode 8" in Display
    extrabold `champagne`, the ring 40 below, "Next episode in 3" 14 below with tabular
    figures and "Stay here" 20 below (`Button`'s `text`). **The ring**
    (`components/series/countdown-ring.tsx`, `RING_SIZE` 80): a `raised` 70% disc, a 4 pt
    `body` 20% track on a 68 pt circle, a 30 pt `body` icon, and the `ember` arc drawn
    without SVG: two half-rings turned on the UI thread by Reanimated (the right half for
    the first half-turn, the left for the second), each clipped to its half, with two 4 pt
    dots for the round ends, linear over `COUNTDOWN_MS`; not drawn under Reduce Motion. The
    countdown counts only in `countdown` mode, not waiting, focused, in the foreground,
    online and with no screen reader on; it starts over at 3 each time, one timer per second
    from `countdownAt()`. At 0 or a tap on the ring: the next page (the list scrolls,
    unanimated under Reduce Motion) and `autoplay_next { played }`; on Watch, the series
    player at the next episode (`from: "feed"`). "Stay here" sends `cancelled` and leaves
    two glass capsules 44 tall, "Replay" and "Play episode 8"; autoplay off shows them at
    once; Watch shows them after a return from an auto-advanced player. Before a locked
    episode the ring holds a lock, "Unlock episode 8", and the lock moment runs as the card
    appears. **The end card:** "You've finished {Title}"; for `ongoing` "New episodes are
    coming" and, unsaved, the My List disc (`TODO(my-list)`); two picks 120 wide with their
    titles and reasons ("Watch {Title}", the reason as the hint); in the player an outlined
    "Back to Watch". A pick is `router.replace` in the player and `router.push` on Watch.
  - **Part F, Report a problem:** `SUPPORT_TOPICS` are `watching` ("Watching"), `coins`
    ("Coins and Unlimited"), `account` and `other`; `isSupportTopic()`; `SupportEpisode`,
    and the context's `seriesId` and `episodeNumber` (`lib/support.ts`,
    `hooks/use-contact-support.ts`); `/support` takes `topic`, `seriesId` and `episode`,
    opens on "Watching" with "About episode 7 of {Title}", and its box's placeholder reads
    "What happened?". **The dashboard's `contact-support`** (version 11, deployed
    `--no-verify-jwt --use-api` with the owner's yes): `TOPICS` gained `watching` and
    `coins` and keeps `reading`, `downloads` and `subscription` for older builds;
    `contextText()` reads a whole number as its digits; the context gained `seriesId` and
    `episodeNumber`; the email gained an "Episode" row ("Series {id} · episode 7"), in HTML
    and in text, when both are there (`email.ts` +9/−3, `index.ts` +16/−4; its AGENTS.md
    lines follow). Its gates, run again on 2026-12-05: `deno check` (2.9.6 through `npx`),
    the dashboard's `typecheck`, `lint` (0 errors, its 4 warnings) and `build`, all clean.
  - **Part G, the events** (`lib/analytics.ts`): `EpisodeFrom` is `feed`, `series` or
    `end_card` (a visit's first `episode_started` carries the player's `from`, the rest
    `series`); `EpisodesSheetFrom` is `rail` or `title`; new are `autoplay_next { result }`,
    `episodes_sheet_opened { series_id, from }` and `episode_picked { series_id, from,
    number, access }`. `useEpisodeEvents(player, watched, status, callbacks, from)` runs in
    the player as on Watch.
  - **The states:** the player's loading is the poster under the picture's own look;
    "No episodes yet" · "New episodes are on their way."; "This series isn't available" ·
    "It isn't in Talebrim any more." with "Back to Watch"; "Couldn't load the episodes." ·
    "Check your connection and try again." · "Try again"; offline, D19's words over the
    picture, paused and playing on at the return; a page's own failure, D19's one-card
    state. The sheet's: thirty `bg` tiles; "Couldn't load the episodes." with "Try again";
    the gone series with the close button.
  - **Gates:** `typecheck` and `lint` clean; 552 tests in 42 suites (492 in 41 before:
    `lib/series/__tests__/hand-over.test.ts` is new; `rules`, `pool`, `use-player-pool`,
    `query-client`, `support`, `auth-routing` and `contrast` grew). `rg` finds no
    `TODO(episodes)` or `TODO(auto-advance)`. The route types were regenerated, and both
    exports, one at a time, hold the two routes. `docs/design-system.md` lists the new and
    restyled parts; § Component Creation Rule and § Tech Stack's `@expo/ui` line follow.
    Run again after the last two fixes below (the lists' `scrollsToTop`, the menu's state):
    `typecheck` and `lint` clean, 552 tests in 42 suites; neither touched a platform file,
    so the exports stand.
  - **Contrast:** `contrast.test.ts` pins D20's pairs over a white frame: the card's
    `champagne`, `body` 85% and `body` on the 72% dim, the times row on the 70% scrim, the
    ring's icon and arc on its disc, the playing tile's ring on `bg`, the new dot on
    `raised` and the close button's icon on its disc, all passing. **One gap, for the
    owner:** the ring's `ember` arc against its own `body` 20% track is 2.13:1 (the
    progress line's kind of gap, D19); against the disc beneath them the arc passes.
  - **The iPhone** (the XR on D18's build `8635ffdf`, over the second Metro on 8082, driven
    from the PC. Three test series made in the live database with the service key: "Test
    long series" (155 episodes, the first 5 free), "Test short series" (3) and "Test
    ongoing series" (8, `ongoing`), two tags, three flat WebP posters, a `ready` video row
    with a fake id for each of the 166 episodes, and reader B's unlock of episode 6 of the
    long one; Apple's streams answered for `playback` through the stand-in, following the
    account signed in; a recorder on the pool, the hand-over, the sign-in prompt, the
    events, the lists' scroll calls and the players' status. Development-mode numbers on
    the owner's Wi-Fi):
    0. D19's leftovers, driven one layer under the finger (Gesture Handler's JavaScript
       receiver fed the states its native recogniser reports): the hold set 2× with the
       tick and 1× at its end; the scrubber's increment and decrement seeked 10 s each way
       (its drag is a worklet, a finger's alone); TanStack offline paused in 1.2 s with the
       offline state, online played on in 1.7 s; the card's label and four actions and the
       rail's nine labels read as D19 wrote them. A real Airplane Mode and VoiceOver's
       speech: not this time.
    1. Watch's rail Episodes: the sheet over the paused card, its tiles "Episode 1, playing
       now", "Episode 2, free", …; closing it played on (the page paused at 4.0 s under
       the sheet, still 4.0 s two seconds later, playing again 1.0 s after Close and read at
       4.4 s). The same from the title.
    2. "long": six ranges ("1–30" to "151–155") on the playing range; free, locked, playing
       and reader B's unlocked tile; "155 episodes. The first 5 are free."; with a member's
       plan in memory, "155 episodes. All open with Talebrim Unlimited." and no lock.
    3. A tile from Watch opened the player at that episode (`from: "feed"`), Watch's cards
       drawing their posters; a tile from the player's capsule moved the page with the sheet
       closed, one player on screen.
    4. In the player, driven: a tap paused with the controls shown (`box-none`, read by
       screen readers) and a tap played 577 ms later; 3.6 s on, the controls were hidden; a
       double-tap drew the heart, "Unlike episode 2, 2 likes" and `episode_liked`; next and
       previous moved (episode 3 in 976 ms, a cold episode 2 in 3.4 s, episode 1 in 614
       ms) and previous on episode 1 stayed; Speed 1.5× held across a move and Watch read
       1× after Close; Data saver turned the forward buffer 30 → 10 → 30 s with the
       setting; Report a problem is step 12. The captions toggle flipped `captionsOn` true,
       false, true with its selected state (its `teal` follows the setting in code). The
       native menu opening itself: not seen (its actions were called).
    5. An episode's end, five times: the dim, the ring, "Next episode in 3, 2, 1" and the
       next page with no black frame; from the countdown's end to the new key 352–422 ms
       and to the picture moving 422–616 ms in the three timed cycles (§ 5.3's 500 ms).
       "Stay here" left Replay and "Play episode 5" with `autoplay_next { cancelled }`;
       Replay started it again (`replayCurrent`); autoplay off showed them at once; "Play
       episode 5" played it.
    6. The Episodes sheet during the countdown stopped it (`running` false under the sheet)
       and closing it started it from 3. The background, stood in for (`appStateDidChange`
       emitted), stopped it in 433 ms with no autoplay for 4.5 s; the foreground started it
       again from 3 in 109 ms. A real Home press: not this time.
    7. Watch's own hand-over: the long series' episode 1 passed 90% (`episode_finished`),
       episode 2 took the pool's `previous` slot, the card counted down, and the player
       opened on episode 2 with the same player (`autoplay_next { played }`, `showItems
       series`, `takeHandOver`): `episode_started` 0.83 s after the countdown's end and the
       new view's first frame 1.9 s after. Closing returned to Watch on Replay and Next.
    8. The lock moment: as a guest, the countdown from episode 5 into 6 opened the sign-in
       sheet (`signin_prompt_shown { unlock }`, the player paused beneath it); reader B
       signed in by email and code: back in the player on episode 5 with its params kept
       (`episode=5`, `from=feed`), `signin_completed { unlock }`, then `autoplay_next
       { played }` and episode 6 playing, unlocked, 3.4 s after the sign-in; episode 6's end
       showed "Episode 7" with the lock, "Unlock episode 7", and ran no prompt (signed in:
       `TODO(unlock)`); the move onto episode 7 showed the locked page ("Episode 7 is
       locked", no player); a locked tile (Episode 9) closed the sheet and ran the lock
       moment, which does nothing for reader B before D26.
    9. The end card: "ongoing" at its last episode: "You've finished Test Ongoing Series",
       "New episodes are coming", the My List disc, two picks each with "Because you
       finished Test Ongoing Series", "Back to Watch"; a pick opened the long series at
       episode 1 (`from: "end_card"`, one player screen); "short" at its end showed its two
       picks, and "Back to Watch" closed the player.
    10. Reduce Motion, stood in for (`AccessibilityInfo.isReduceMotionEnabled` answering
        true and `reduceMotionChanged` emitted): the ring counted with no arc (four host
        views, no transform), the move scrolled unanimated (`scrollToIndex { animated:
        false }`) and the root's screens read `fade`. The screen reader, stood in for the
        same way: the controls never hid (3.6 s), the card waited without "Next episode in"
        (`running` false, "Play episode 6 now" and "Stay here"), no autoplay in 4 s, and
        the ring's tap played episode 6. The fade itself and the real settings: not seen.
    11. The largest text, read rather than set: 50 texts over the video capped at 1.5×, the
        sheet's 76 at 2×, five tiles a row (67 wide, 10 apart, at the phone's 0.88); the
        locked page's line is content text at 2×. The reflow itself: not seen.
    12. Reader B's "Report a problem": `/support` on "Watching" with "About episode 6 of
        Test Long Series", the message sent (`support_message_sent { watching }`, "Message
        sent"); a made-up topic answered 400. The email with "Watching" and its Episode row
        is the owner's to read in the support inbox.
    13. Put back: reader B out through Profile's own Sign out (its confirm answered as a
        finger would; `signed_out`); the owner's everyday Google account, the one with the
        dashboard's admin role that D19's put-back used, in by a 60-second one-time ticket
        handed to the app's Clerk instance; New chapter alerts on through Profile's row and
        the sheet's "Notify me" (the row reads "New chapter alerts, On", and the one `ios`
        row in `push_tokens`, written at 11:20 UTC, is that account's, matched by id without
        printing it); the player settings at their defaults; every instrument, listener and
        stand-in removed (no scratch key left on `globalThis`); the three series, 166
        episodes, 166 videos, 2 tags, 6 links, 3 posters, reader B's unlock, 2 likes, 1
        like-count row, 3 stats rows and 166 episode alerts removed, every count the same as
        the start (1 draft series, 0 published, 0 episodes, 0 tags, 352 activity rows, 1 push
        row), and the scratch file that held reader B's id deleted.
  - **Fixed at the walk-through** (the first three with a test that failed before it; the
    last two from a read of the code after the put-back, not seen on the phone):
    1. The sign-in sheet returned the player to episode 1: `rememberSignInPrompt()` kept the
       opener's path alone, and closing runs `popTo`, which replaces a screen's params with
       the href's. `openerHref()` (`lib/auth-routing.ts`) keeps the search params and leaves
       the path params out; `useRequireAccount()` reads path, params and segments as one.
    2. After a guest signed in at the lock, episode 6 stayed locked: the player kept the
       guest's `locked` answer. `forNewViewer()` (`lib/video/rules.ts`) keeps the free
       episodes' answers only when the viewer changes, and the pages ask again.
    3. A neighbour that had played to its end came back on screen at its last frame (Part B).
    4. A tap on iOS's status bar scrolls a `FlatList` to its top (`scrollsToTop` is on by
       default), which on a paged list is a jump to the first card or episode: Watch's list
       and the player's now set `scrollsToTop={false}`.
    5. The More menu's `menuOpen` kept the controls on screen after the menu was dismissed
       without an action, since iOS reports no close (§ Tech Stack's `@expo/ui` line):
       `onPlayPause`, the next tap on the picture, now clears it with the pause.
  - **Different from the page:** no `opener` param (above); the card's two clock readings
    are `Date.now()`; `episodes/[seriesId]` and `series/[id]` are registered beside
    `sign-in` and `verify` inside the age guard; the end card's My List disc is a 52
    `GlassControl`; Android's grabber is `muted` 50%; `episode_picked`'s `access` is
    `episodeAccessWord()`'s; the Reduce Motion fade is the registration's own `animation`,
    read live. Settled: the support box's placeholder, "What happened?".
  - **Found, not changed:**
    - A pick from the end card replaces the player screen, so the pool is released and held
      again with three new players: on the stand-in's CDN the pick's first frame came 7.9 s
      after the tap. Keeping the hold across the replace is a later prompt's.
    - The Watch-to-player hand-over's view drew its first frame 1.9 s after the countdown's
      end, though the picture moved at 0.83 s (the view is new; the player isn't).
    - `episode_left_early` fires on every move (D19's note stands).
    - The locked page has no next and previous accessibility actions (VoiceOver moves by
      the list's own scroll); D26 redraws the page.
    - A freshly mounted card reads Reduce Motion and the screen reader one render late: the
      hooks start false and read the setting in an effect. Polled about 100 ms after a card
      mounted under the screen-reader stand-in it was already waiting, so that render wasn't
      caught; under Reduce Motion the arc's one commit is by code, not timed.
    - "Episode 13 is locked" scales to 2× (content text) over the dimmed poster.
    - The sheet's tiles are 67 × 54 at the phone's 0.88 size (the board's 56 at 1.0).
  - **One drop in the run, the agent's probe:** a wrap of React DevTools' `onCommitFiberRoot`
    that walked the fibers on every commit was followed by `Runtime.evaluate` timing out, the
    phone leaving `/json/list` and a cold start about four minutes later (11:08 UTC), after
    which the stand-in, the recorder and the wraps were reinstalled. The cause isn't known;
    the phone notes say to poll over the socket instead.
  - **New strings, copy for the owner's review:** the player's "Close", "Episode 7 of 66"
    (and "Episode 7"), "Episode 7 of 66. Opens the episode list", "Captions", "More",
    "Speed", "0.75×", "1.0×", "1.25×", "1.5×", "2.0×", "Data saver", "Report a problem",
    "Play", "Next episode", "Previous episode", "{Title}, episode 7 of 66", "0:42", "1:18
    left", "Episode 13 is locked", "No episodes yet", "New episodes are on their way.",
    "This series isn't available", "It isn't in Talebrim any more.", "Back to Watch",
    "Couldn't load the episodes."; the sheet's "Episodes", "Episodes of {Title}", "155
    episodes. The first 5 are free.", "66 episodes. The first is free.", "66 episodes. 12
    are free.", "66 episodes.", "66 episodes. All open with Talebrim Unlimited.", "1
    episode.", "1–30", "Episode range", "Episodes 1 to 30", "Episode 13, locked", "Episode
    7, playing now", "Episode 8, free", "Episode 1, watched", "Episode 9, unlocked", ",
    new", ". Needs a connection"; the chapter card's "Episode 8", "Play episode 8 now",
    "Next episode in 3", "Stay here", "Replay", "Play episode 8", "Unlock episode 8",
    "You've finished {Title}", "New episodes are coming", "Add {Title} to My List", "Watch
    {Title}", "Because you finished {Title}"; the support form's "Watching", "Coins and
    Unlimited", "Account", "Something else", "About episode 7 of {Title}", "What
    happened?"; the email's "Episode" row, "Series {id} · episode 7".
  - **Committed and pushed** on 2026-12-05 at the owner's approval: two commits on
    `micro-drama` (the player, the sheet, the chapter card, the pool's owners and the
    support topics, with their tests and the design-system guide; this entry, with the
    phone notes of 2026-12-05 and this file's `@expo/ui` and component lines) and two on
    the dashboard's `dev` (`contact-support`'s topics and Episode row; its AGENTS.md
    lines). Both `main`s are untouched. D09's and D10's revised pages stay uncommitted:
    they are other sessions' work.

---

## Final Reminder

Before every feature: read this file, follow it strictly, build clean and simple code,
follow the design direction for layout and tokens, and treat sample content as data,
never as constants. After every feature: ask once for the approval to commit and push
(§ Committing and pushing to GitHub), then end the report with § Owner reminders' open
items, one line each.

The seven rules, restated because this is the section most likely to be re-read on its
own:

1. The **service-role key** never enters the app.
2. The app never writes **catalogue or server-owned tables**; it writes only its own
   `watch_progress`, `follows`, `episode_likes` and `viewer_profiles`, and changes coins,
   rewards and comments only through their functions.
3. Viewers read the catalogue **only through the views**.
4. A Clerk token's **top-level `role`** is not its nested **`metadata.role`**.
5. **One Clerk application** and the **same instance** as the dashboard.
6. **Prices never appear in code.**
7. **Playback URLs and tokens are never stored on disk.**
