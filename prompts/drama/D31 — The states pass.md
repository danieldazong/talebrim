Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D31 — App: the states pass

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 1.2, § 1.3, § 3.2, § 4.1–§ 4.3, § 7.3, § 7.8,
> § 8.5, § 8.7, § 11.5, § 11.7, § 12.2, § 19.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 3, § 5.3,
> § 9, § 10, § 11), prompt 26 and its record (the reader app's AGENTS.md, which D02 moves to
> `docs/AGENTS-READER-V1.md`: Decisions — 2026-10-07, "Prompt 26 as built") and the code on
> the `ios` branch that day. Review it against the code and AGENTS.md before building
> ("Review prompt D31 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: a pass** over the screens D16 to D30 built. It fixes states, words and markers.
> It changes no layout, navigation, colour token or data query: a fix that needs one is
> listed and asked about first. **The iPhone is the device of record** (the owner,
> 2026-12-02: iPhone first). Android keeps building here; its on-device checks run in D32a,
> the Android pass.
>
> **Why here.** After D30 every v1 screen exists, so the state matrix can be complete, and
> D32 then checks accessibility on states that are final. It is also the series' marker
> gate: nothing is released between prompts, and D31 fails on any `TODO(...)` marker left
> (README, "Who builds what").
>
> **The calls the owner may flip:**
> - **Zero `TODO(...)` markers, with one planned exception:** D19's `// TODO(store-link)`,
>   because the Share link needs the App Store's app id, which exists only after D33, and
>   architecture § 12.5 gives the link to the release prompt (D34). It is listed with its
>   owner and passes. Any other marker whose owner is D30 or earlier is unfinished work,
>   reported and never hidden; one naming a later prompt stops this pass for the owner.
>   *(Flip: no exception, as the README's rule reads; the store-link marker then stops
>   D31 too.)*
> - **Design § 11.3's words win over the architecture's examples,** as the README rules.
>   Architecture § 4.3's "Episode 13 unlocked · −20 coins" and § 11.5's "Unlock episode 13 ·
>   20 coins" use the middle dot that design § 11.2 bans. The app says "Episode 13 unlocked.
>   20 coins used, 100 left." and "Unlock episode 13 for 20 coins". *(Flip: the
>   architecture's.)*
> - **`src/constants/copy.ts` takes design § 11.3's offline words**: the title "You're
>   offline" and the line "Talebrim plays again when you're back online. Your list is still
>   here." *(Flip: keep today's "You're offline.", with its full stop.)*
> - **No shared skeleton component,** as prompt 26 ruled: one that only forwards a
>   `className` is what AGENTS.md's simplicity rules forbid. *(Flip: extract one.)*
> - **No toasts.** The only message that comes and goes by itself is the designed note
>   after an automatic unlock (architecture § 11.7; design § 11.3, "Unlocked").
>   *(Flip: none proposed.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D16 to D30 are built,** each with its "Dnn as built" entry in AGENTS.md, and
   `npm run typecheck`, `npm run lint` and `npm test` pass on `micro-drama`.
2. **The iPhone runs the development build** D18 made, on Metro (AGENTS.md § Running the
   development build on the phones). If D18 had no Apple account yet, Expo Go stands in,
   and the report says which states it couldn't show.
3. **Test data on the development data** (D12 to D14): a live series with free and locked
   episodes, captions on some episodes and not on others, a scheduled episode, and comments
   switched on. Taking a series down to draft for the "unavailable" states, and back, needs
   the owner's yes each time.
4. **Accounts:** a guest (signed out, past the age check); a throwaway viewer on the
   development instance (`…+clerk_test@example.com`, code `424242`), given coins by the
   owner through D13's Viewer support; a member (a Test Store purchase in the development
   build). The owner's own account is used only with their yes.
5. **The tree is shared.** Run `git status` and `git branch` first and say what is already
   modified. Touch only the files this pass needs, and commit only when the owner asks.

If any is false, say which and stop.

**Forcing a state** (prompt 26's way, unchanged; a shell variable wins over `.env.local`,
and Metro inlines it for both phones):
- error: `$env:EXPO_PUBLIC_SUPABASE_URL = "https://invalid.invalid"; npx expo start --dev-client -c`
- loading: the same with `"http://10.255.255.1"`, where nothing answers;
- offline: Airplane Mode on the iPhone.

Restart Metro normally afterwards and never print a key. The first screen showing its error
proves the override took.

## Steps

1. **Audit every screen, and paste the matrix before changing anything.** List every route
   with `find src/app -name "*.tsx"` and add any route this table lacks. `health.tsx` is
   owner-only and not audited. `downloads.tsx` must not exist in v1 (architecture § 3.2:
   v1.1): report it if it does.

   | Screen | Route or file | Design | Its own states, beside the four |
   | --- | --- | --- | --- |
   | Age check; the under-18 screen | `age-check.tsx` | § 10.1 | covers not loaded yet; under 18 |
   | Watch | `(tabs)/index.tsx` | § 10.2 | before the first frame; a stall; playback refused or failed; the resume card; the taste card; a series taken down; comments switched off |
   | Series player, chapter card, end card | `series/[id].tsx` | § 10.3, § 6.1 | next episode locked; autoplay off (Replay and Next); the end of a complete and of an ongoing series; no captions |
   | Episodes sheet | in the player | § 10.5 | the three states § 10.5 names |
   | Comments sheet | `comments/[episodeId].tsx` | § 10.15 | the five states § 10.15 names; a refused comment; a guest |
   | Unlock sheet | `unlock/[episodeId].tsx` | § 10.6 | every row of architecture § 11.5, and `already_open`, `insufficient`, `unavailable` |
   | Sign-in sheet | `sign-in.tsx`, `verify.tsx`, `sso-callback.tsx` | § 10.13 | each reason line; a wrong code; Apple or Google cancelled |
   | Alerts explanation | `alerts.tsx` | § 10.14 | alerts blocked in Settings; unavailable |
   | Discover | `(tabs)/discover.tsx` | § 10.10 | a shelf with nothing to show; no Tonight pick |
   | Search | `search.tsx` | — | recent searches; no results |
   | My List | `(tabs)/my-list.tsx` | § 10.11 | Saved empty; History empty; a guest |
   | Updates | `updates.tsx` | — | nothing on My List; nothing new |
   | Profile | `(tabs)/profile.tsx` | § 10.12 | a guest; a free viewer; a member |
   | Get coins | `coins.tsx` | § 10.8 | first top-up offered or not; billing unavailable; a pending purchase |
   | Unlimited | `unlimited.tsx` | § 10.7 | a member; a plan bought in the other store; billing unavailable |
   | Wallet | `wallet.tsx` | § 10.8 | no history; a debt after a refund; earned coins about to expire |
   | Rewards | `rewards.tsx` | § 10.9 | claimed today; a guest |
   | Settings, Your tastes, comment name, blocked accounts | `settings.tsx`, `tastes.tsx`, D23's `comment-name.tsx` and `blocked-accounts.tsx` | — | no blocked accounts; a name the filter refuses |
   | Help | `support.tsx` | — | sent; refused; offline keeps the draft |
   | Error fallback; not found | `components/error-fallback.tsx`, `+not-found.tsx` | — | — |

   The four are loading, empty, error and offline. Mark each cell *present* (the file and
   component, and seen on the iPhone), *missing*, or *not applicable* with the reason. Read
   the states in each screen's `*-states.tsx` and the hooks that resolve them. Fix the gaps,
   then paste the matrix again: it is as much the deliverable as the fixes.
2. **Every state sits on its own surface.** Over video, every word is on the bottom scrim
   or a backing of 70% or more, never the bare picture (design § 3.2, § 5.3). Sheets are on
   `raised`; tab and pushed screens on `bg` with `surface` cards. A state screen is design
   § 9's: a 34 pt symbol in `muted`, a Headline title, one Subheadline line, one action. A
   block that vanishes into its card is the tell of a state bolted on.
3. **Loading looks like what loads.** A skeleton is flat blocks at the real sizes, read as
   one busy "Loading …" element or hidden: the Episodes sheet's thirty `bg` tiles without
   numbers (§ 10.5), the comments' six rows (§ 10.15). Video keeps its thumbnail or poster
   until `onFirstFrameRender`, never a black frame (architecture § 7.3), and a stall shows
   the player's buffering mark over the last frame. A spinner belongs only inside a control,
   on `sso-callback.tsx` (on `bg`) and as that buffering mark. No shimmer, no animation.
4. **Empty, error and offline look different on every screen.** One retry label,
   `TRY_AGAIN_LABEL` ("Try again"). Search's no-results names the term typed. My List's
   empty state is § 10.11's and the comments' "No comments yet" is § 10.15's. A failed
   request offers Try again. Two states that look alike on one screen are a bug.
5. **Offline is its own state** (architecture § 19.2).
   - Check the NetInfo wiring in `src/lib/query-client.ts` and leave it.
   - A warm cache reads with no banner; a cold one shows the offline state, never the error.
   - Episodes need a connection in v1. With Wi-Fi off mid-episode, the buffer plays out,
     the player waits for the connection and plays on from the same place (§ 7.8). See it.
   - Progress recorded offline waits in the writer's queue (§ 8.7) and arrives on reconnect:
     count a throwaway viewer's `watch_progress` rows before and after, read-only from the
     dashboard repo (`npx supabase db query --linked`, ids and counts only).
   - Every action that needs the network says so where it is: like, My List, comment,
     unlock, buy, claim, delete account, Help. Report what a like or a My List change made
     offline does (§ 8.5: shown at once, put back if the server refuses).
6. **Errors are said in the app's voice.** Playback follows § 7.8: one fresh `playback`
   call after a refused segment, then an error card with Try again ("Couldn't load this
   episode. Check your connection and try again.", design § 11.1). Each server answer
   (`insufficient`, `price_changed`, `unavailable`, `filtered`, `rate_limited`,
   `suspended`, `locked`) maps to the design's words, and an unknown answer is a failure
   line, never a crash. Prove the refusal path with D30's development-only switch that
   breaks the next grant's token (`lib/video/tokens.ts`); if it isn't there, say the path
   was read in code only.
7. **The error boundary and not-found stay** (Expo Router's `ErrorBoundary` export in
   `src/app/_layout.tsx`, `src/components/error-fallback.tsx`, `src/app/+not-found.tsx`).
   Prove both: a temporary `throw` in a Watch card, in the series player and in a sheet
   shows the fallback, and Try again recovers; "Go to Discover" lands on `/discover` (D16
   moved it off `/`, which is Watch now, the first route, where a crash can't be escaped);
   before the age check, both lead to `/age-check` (D17); `talebrimapp://nowhere` opens
   not-found for a guest and a viewer. The fallback reports its error once through D30's
   `reportError()`: confirm one development throw reached PostHog. Remove every throw and
   compare the files byte for byte.
8. **Banned patterns, by grep, pasted.**
   - `Alert.alert` only for a system confirmation (`src/lib/confirm.ts`: sign out, delete
     account; D23's block question if it used one). No toast library, no toast.
   - No raw `error.message`, code or stack on screen.
   - Extend `src/lib/__tests__/no-leaks.test.ts` to the pure modules D16 to D30 added
     (`lib/video/rules.ts`, `lib/coins/rules.ts`, `lib/rewards/rules.ts`,
     `lib/comments/rules.ts`, `lib/feed/rank.ts`'s reasons, `lib/updates.ts`,
     `lib/billing.ts`, `lib/format.ts`), fed `null`, `NaN` and `Infinity`: no "null",
     "undefined", "NaN", "Infinity", "[object Object]", "0:00" or "00:00" comes out. Drop
     any retired reader module D16 left in it.
   - No count below its threshold (architecture § 12.2): the words "Like" and "Comments",
     never "0".
9. **Copy and voice** (design § 11).
   - § 11.3's key strings, exactly, wherever a screen shows one. A difference is fixed, or
     listed when the code's words came from a recorded owner decision.
   - § 11.2's never-list, by grep: eyebrows other than "Tonight's pick", ALL-CAPS labels,
     middle-dot meta lines, "→" on a button, "!", "Hurry", "Last chance", "Only today",
     words about the stores' refunds, notifications that tell people to do a task, and the
     competitor words of architecture § 1.2 ("Join Membership", "Why Join?", "Watch Full
     Series", "Enable Daily Dramas?", "Reminder Set", "Top Up", "Exclusive").
   - No reader-app word reaches a viewer: "chapter", "book", "read", "listen",
     "narration", "audiobook", "Ad-Free" (an identifier in code is fine). Viewers never read
     "follow" (design § 15, change 13).
   - "Talebrim" with a capital T in every sentence; the plan from `PLAN_NAME`; `mature_17`
     shown as "Mature 18+"; store words per platform (`storeWords()`).
   - Strings stay where they live; only a message said on three or more screens goes in
     `src/constants/copy.ts`.
   - List every string written or changed, for the owner (design § 11.3: strings change only
     with their yes). Flag "Your list is still here." for a guest, who has no list.
10. **Markers.** Run this, and search `app.json`, `eas.json` and `package.json` for `TODO`:
    `grep -rnE "(//|/\*|\{/\*)\s*(TODO|MISSING ASSET|UNBACKED|NO BACKING METRIC|UNDEFINED)" src`
    - No `TODO(...)` may remain but D19's `// TODO(store-link)` (the first call above).
      Name each one's owning prompt from the README. D30 or earlier: report it as that
      prompt's unfinished work, and ask whether this pass finishes it (only if it is small).
      A later prompt: stop.
    - `MISSING ASSET` markers name art the owner supplies at D34 (the logo, the app icon,
      the notification icon): listed, not failures.
    - Read-only, in the dashboard repo: `grep -rn "TODO(" src supabase/functions`, reported.
11. **Invariants, with evidence** (design § 3, § 5.3, § 6; AGENTS.md's UI rules).
    - One ember action per screen; name each screen's. Exempt marks: progress lines, the
      active tab, the chapter card's ring (the card's action), the playing tile's ring and
      mark, the streak chip's dot, the reward track's claimed days, the selected plan's border.
    - Gradients: the two scrims over video, the first-launch collage fade, the tab bar's glass
      and sheen. The Tonight card's "fade into `surface`" (design § 10.10) is not in § 5.3's
      list: report it for the owner.
    - Teal and blush only in design § 3.1's roles. The Profile plan pill's `blush` label
      (§ 9) sits against "blush … never text" (§ 3.1): report it.
    - `destructive` only on Sign out, Delete account, error lines and the comment menu's
      delete. `ink` on ember, never white.
    - No raw hex outside `src/global.css`'s `@theme` and `src/theme/colors.ts`, except
      Google's button colours (design § 10.13): list every survivor with its reason.
    - Inter only: no Fraunces, Literata or Atkinson in `src`, `src/global.css`,
      `src/lib/fonts.ts` or `assets/fonts`.
    - Posters through the poster component (`expo-image`), local images through
      `src/constants/images.ts`, nothing generated; the Clerk account photo is the one
      remote image that isn't a poster.
    - Flat: grep `shadow`, `elevation` and `textShadow`, and give a reason for any survivor.
12. **Locked stays locked, from every way in** (architecture § 1.3, § 4.3, § 11.5). As a
    guest and as a free viewer, each path ends at the sign-in sheet or the unlock sheet,
    never at the video: the countdown, a swipe, a locked tile, a push tap, the resume card,
    Continue on Discover, My List's History, and a deep link
    (`talebrimapp://series/<id>?episode=<n>`). A member never meets the unlock sheet. A locked
    episode has no comments to read or write. The server agrees: from the dashboard repo, run
    `drama_playback_grants.sql`, `drama_catalog_rls.sql`, `drama_viewer_rows_rls.sql`,
    `drama_coins.sql` and D08's comments script, each with
    `npx supabase db query --linked -f supabase/verify/<file>`, and paste each pass count.
    Each rolls back what it seeds.
13. **Finish.** `npm run typecheck`, `npm run lint`, `npm test`, and the Android bundle
    export, so Android keeps building:
    `npx expo export --platform android --no-minify --no-bytecode --output-dir <outside the repo>`
    If a platform file changed, also export iOS, one platform at a time, and find the file's
    code in the bundle (AGENTS.md's rule for platform files). Paste: the matrix before and
    after, the greps, the markers, the flagged copy, the invariants, the locked-path
    results, and every temporary change, each confirmed reverted.

## iOS checklist (the device of record; the owner watches, the agent reads)

- Airplane Mode on each tab, after a warm start and after a cold one.
- Wi-Fi off in the middle of an episode, then on again: it plays on from the same second.
- The error override: each screen shows its error and Try again recovers.
- A temporary throw: the fallback, Try again, Go to Discover; an unknown link: not-found.
- As a guest, a free viewer and a member: the locked paths of step 12.
- Comments: none yet, offline (the composer says "You're offline"), a refused comment.
- The unlock sheet: enough coins, not enough coins, the wait counting down and over.
- **What the agent reads over Metro:** each screen's resolved state from its hook, and the
  strings in the React tree (AGENTS.md § Running the development build on the phones, its
  iPhone notes).

## Android checklist (run in D32a, the Android pass)

- The same states on the owner's Android development build: offline on each tab, the error
  override, the fallback with Android back, a locked episode, the keyboard states (sign-in,
  comments, Help), and Android's own words (Google Play, Android's settings).
- Here, in D31: typecheck, lint, the tests and the Android bundle export pass.

## Record it

A Decisions entry in AGENTS.md, "D31 as built": the matrix in brief, every deviation from
this page, the flagged copy, the markers with their owners, and the open items (the Tonight
fade, the plan pill's `blush` label, the middle dots in the architecture's examples). The
report ends with § Owner reminders' open items, one line each.

Do not:
- add a feature, screen, route or dependency. A missing state is built; a missing feature is
  reported.
- change a layout, token, query or navigation structure.
- add a shimmer, a toast library or a crash-reporting SDK.
- move strings into one module.
- touch text size, screen-reader labels or contrast: D32 owns them.
- resolve a reported contradiction on your own.
- alter a table, policy, view or function.
- change `slug`, `scheme`, the package name or the bundle ID.
- commit unless the owner asks.

Sources: architecture § 1.2, § 1.3, § 3.2, § 4.1–§ 4.3, § 7.3, § 7.8, § 8.5, § 8.7, § 11.5,
§ 11.7, § 12.2, § 19.2; design § 3, § 5.3, § 9, § 10, § 11, § 15; `prompts/drama/README.md`;
prompt 26 and its record; Expo Router's error handling,
https://docs.expo.dev/router/error-handling/ ; TanStack Query in React Native,
https://tanstack.com/query/latest/docs/framework/react/react-native .
