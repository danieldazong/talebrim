Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D02 — Rewrite AGENTS.md for the micro-drama app

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 15.4, § 16, § 18.2),
> `docs/MICRO-DRAMA-DESIGN.md` (§ 3–§ 9, § 16) and the reader app's AGENTS.md as it
> stood that day (8,515 lines). Review it against the code and AGENTS.md before
> building ("Review prompt D02 against the code and AGENTS.md, and revise it."), then
> stop.
>
> **Kind: documentation.** No code, no migration, no setting.
>
> **Why here.** Every later prompt starts with "Read AGENTS.md first and follow it
> strictly". Today's file describes the read-and-listen app: its five rules name
> `books` and `chapters`, and its longest sections are the reader, the audio player and
> read/listen parity, all retiring. An agent following it would build the wrong app.
> The architecture says what replaces it (§ 15.4) and what is kept (§ 15.4, "Kept from
> today's AGENTS.md").
>
> **The calls the owner may flip:**
> - **The old file is kept, moved to `docs/AGENTS-READER-V1.md`** with `git mv`, so its
>   history and its thousands of lines of decisions stay searchable without checking out a
>   tag. *(Flip: delete it and rely on the `reader-v1-final` tag.)*
> - **The new AGENTS.md states rules and points to the two docs** for the detail,
>   instead of copying them, so there is one source for each fact. *(Flip: copy the key
>   specs in.)*
> - **The Decisions log starts fresh.** Lessons from the reader app that still apply
>   are carried into a "Standing lessons" section; everything else stays in the moved
>   file. *(Flip: keep the whole log in the new file.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D01 is done:** both trees are clean, `reader-v1-final` exists, and the app is on
   the `micro-drama` branch with the two docs and this series committed.
2. **The owner has answered D01's questions 7 and 8** (the text-size caps and the new
   type rules), which this page writes into the rules. **Answered 2026-12-02: yes to
   both** (the series README, "The owner's decisions"). The other answers are recorded
   if given, and listed as open if not.

If any is false, say which and stop.

## Steps

1. **Read the whole of today's AGENTS.md**, then architecture § 15.4 and § 16, design
   § 3 to § 9 and § 16, and the D01 entry. List, for yourself, every section and every
   Decisions lesson, and mark each **keep**, **rewrite** or **history** using the table
   in step 4. A lesson is kept when it is about something the micro-drama app still
   has (NativeWind, Pressables, EAS, the phones, Clerk, Supabase, RevenueCat, push,
   PostHog, the dashboard, the public repositories); it is history when it is about
   books, chapters, text, narration, parity or the reader's screens.
2. **Move the old file:** `git mv AGENTS.md docs/AGENTS-READER-V1.md`, and add one line
   at its top: "History: the read-and-listen app's AGENTS.md, replaced on {date} by the
   micro-drama AGENTS.md. Nothing here is a current rule." `CLAUDE.md` keeps
   `@AGENTS.md`.
3. **Write the new AGENTS.md** in this order. Keep each section short; link to the
   docs' sections for the detail.
   1. **Who you are, and the product:** an expert React Native and Expo engineer
      building Talebrim, a vertical micro-drama app (architecture § 0.1), with the
      audience and v1's scope (§ 0.5). The two docs are the specs: the architecture
      says what and how, the design how it looks; the prompts in `prompts/drama/` are
      the build order. Where AGENTS.md and a doc disagree, say so rather than choosing
      silently.
   2. **STOP — the rules that cannot be broken:** the seven of architecture § 15.4,
      word for word, each with its one-line reason, plus "when reads suddenly return
      nothing, check the session-token claim first" (kept from today's file).
   3. **Owner reminders,** updated from architecture § 18.2 and today's five items, one
      line each with the prompt that needs it, the iPhone's first (the owner tests on
      the iPhone first: 2026-12-02): the Apple Developer Program, the Team ID and the
      iPhone (D18, and every iPhone test after it); App Store Connect, the Paid
      Applications Agreement, plans and coin packs (D33); TestFlight and App Review
      (D34); the Google Play account (D33); Play Console's privacy, deletion and contact
      settings (D34); Cloudflare (D09), if D01 didn't finish it; the Supabase upgrade (before
      D17's phone tests); the logo and app icon (D34); the first series and where
      videos come from (D10–D12); the comment moderator and the word list (before
      comments are switched on); Clerk's key rotations and production cutover (D34).
      Keep the rule: end every feature's report with the open items, and remove one
      only when the owner says it is done.
   4. **Tech stack:** what is installed and kept (architecture § 8.10, "Keep"), what
      arrives and where (`expo-video` and the approved libraries in D18), and what
      leaves (`expo-audio`, its patch and `buildFromSource` entry, `expo-keep-awake`,
      `patch-package` if no patch remains: D16 and D18). Keep the version notes still
      true (NativeWind v5 pre-release, `react-native-purchases` required only inside
      `lib/revenuecat.ts`, `expo-notifications` only inside `lib/push.ts`,
      `expo-blur` only inside the tab bar, PostHog's rules).
   5. **Development philosophy, decisions and clarifications:** today's text, with the
      reader examples replaced (for example, the library question uses the episode grid).
      Unchanged: ask before any new library; never invent product decisions (prices,
      plan names, coin amounts, free-episode counts come from config or the stores).
   6. **Where code goes:** `src/` layout, routes (architecture § 8.2), library modules
      (§ 8.3), stores (§ 8.4) and the cache rules (§ 8.5).
   7. **UI rules:** the design direction is binding for layout and tokens; sample
      content on the boards is never hard-coded; the twelve tokens (design § 3.1) with
      the derived values; Inter only and the type ramp (design § 4); space, radius and
      surfaces (§ 5); motion and haptics (§ 6); icons (§ 7); components (§ 9); the one
      ember action per screen; every word over video on a backing of 70% or more; the
      gradients allowed (the two scrims over video, the first-launch collage fade, the
      tab bar's glass and sheen); real numbers only; the originality check (design
      § 13) for every screen.
   8. **Styling rules, NativeWind and the style exceptions:** kept nearly word for
      word, including `inlineRem: 16` and the Pressable rule with `usePressed()` and
      its test guard. Raw hex lives only in `src/global.css`'s `@theme` and its mirror
      in `src/theme/colors.ts`.
   9. **Accessibility:** today's section, with the text-size caps as the owner answered
      D01's question 7 (recommended: content to 200%, controls over video and tab
      labels to 1.5×), and the glass and video contrast rules (design § 3.2, § 3.3).
   10. **Images:** posters 2:3 from Storage through `expo-image`, never generated art,
       the placeholder rule, the centralised `constants/images.ts`.
   11. **State:** the TanStack Query and Zustand split, restated for episodes; the
       progress writer replaces the parity writer (architecture § 8.7); playback URLs
       and tokens are never persisted; every persisted store has a version and a
       migrate function.
   12. **Data:** the who-writes-what summary (architecture § 9.10) and a pointer to § 9;
       migrations only in the dashboard repository, with today's discipline (additive,
       RLS from the start, the owner's yes, verify scripts, type diffs, the three
       gates).
   13. **Supabase, identity and Clerk:** kept (the `accessToken` client, the deprecated
       pattern, RLS by `sub`, one Clerk application and instance), plus guests: no
       token, the `anon` role, which reads the catalogue views, `series_stats` and
       `reader_config()`, and calls `comments_feed()` and `comment_replies()` to read
       comments; nothing else (architecture § 8.6, § 9.10, § 15.2).
   14. **Video rules (new):** signed playback from the `playback` function, never stored
       on disk; the three-player pool; preloading and token prefetch; captions drawn by
       the app from WebVTT; the data saver; sound, background and picture-in-picture
       (architecture § 6, § 7).
   15. **Billing and coins (rewritten):** RevenueCat for plans and coin packs; the coin
       ledger lives on the server and changes only through its functions; bought coins
       never expire (Apple 3.1.1); the store's price string, never maths on money;
       Restore and Manage always reachable; store words per platform; the Test Store
       key only in development builds (architecture § 11).
   16. **Content rules:** adults only; the age check before any content; "Mature 18+";
       content reviewed against Apple 1.1.4 before it is published (§ 15.3).
   17. **Code simplicity, components, TypeScript, linting and validation:** kept,
       including the rule to export a platform's bundle after changing a platform file.
   18. **Running the development build on the phones:** kept nearly word for word (the
       iPhone over Metro, the itel over USB, `adb`, the "Learned on" notes), minus
       anything about audio, and reordered: **the iPhone first**, because the owner
       tests every app prompt on it first and Android in one pass, D32a (2026-12-02).
       Add that rule to the section's opening: each app prompt's iOS checklist must
       pass; its Android checklist runs in D32a; Android must still typecheck, lint,
       test and export its bundle at every prompt.
   19. **Communication style and important constraints:** kept.
   20. **Decisions:** a fresh log. Its first entry, "Decisions — {date}: the micro-drama
       pivot", lists the decisions the docs rest on (architecture § 0.2), D01's answers,
       the testing order (the iPhone first, Android in D32a), and the documents'
       locations. Then **Standing lessons**: the reader app's
       lessons that still bite, each in two or three lines with a pointer to its full
       entry in `docs/AGENTS-READER-V1.md`. At least these: NativeWind's rem was 14 on
       native; a Pressable with both `className` and a `style` function loses its
       styles; Fast Refresh can't swap a plain component for a memoised one; Android
       pauses JS timers in the background, so retries run at once while inactive;
       Clerk tokens are judged by the server's clock (`lib/token-age.ts`); EAS builds
       need `EAS_NO_VCS=1` on this PC, Node 24.15.0 and the lock rewritten with npm
       11.12.1; the Supabase advisor's `auth_rls_initplan` warning is a false positive;
       RevenueCat's Test Store quirks; Expo Go versus a development build on each
       phone; both GitHub repositories are public; the session-token claim.
   21. **Final reminder:** the seven rules again, and "end every report with the owner
       reminders".
4. **The keep / rewrite / history table** for step 1:

   | Today's section | Becomes |
   | --- | --- |
   | STOP — five rules; Identity model; Clerk Rules; Supabase Rules | Rewritten as § 15.4's seven rules; identity, Clerk and Supabase kept |
   | Owner reminders | Rewritten (step 3.3) |
   | Project Overview, Screen Inventory, Read/listen parity, Audio Rules, the reader parts of Billing Rules, Data Contract, Build order | Replaced by pointers to the docs |
   | Tech Stack | Rewritten (step 3.4) |
   | Development Philosophy, Decision Making, Architecture Guidelines | Kept, examples updated |
   | UI Implementation Rules, Design System | Replaced by the design direction's rules (step 3.7) |
   | Image Generation Rules, Image Rule | Kept, adapted to posters |
   | Styling Rules, NativeWind Rule, Style Exception Rules | Kept |
   | UI Quality Bar, Accessibility | Kept, caps updated |
   | store/, lib/, State Management Rules | Rewritten for the new stores and modules |
   | TypeScript, Feature Implementation, Code Simplicity, Component Creation, Linting and Validation | Kept |
   | Running the development build on the owner's phone | Kept, audio checks removed |
   | Communication Style, Important Constraints, Final Reminder | Kept, product words updated |
   | Decisions 2026-09-23 to 2026-10-08 | History, with the standing lessons carried |
5. **The dashboard's AGENTS.md:** add one section after its Project Overview, "The
   micro-drama conversion": the plan lives in the app repository's
   `docs/MICRO-DRAMA-ARCHITECTURE.md`, the build order in `prompts/drama/`; the new
   tables, who writes them and the new sections (architecture § 9, § 14); books and
   chapters stay live under a Legacy menu group until D35; every new migration
   follows the existing discipline. Change nothing else in that file.
6. **Check the result:**
   - every "§" reference in the new file resolves to a heading in the doc it names (a
     small script, as `check-md.js` did for the docs);
   - no current rule names `books`, `chapters`, narration, the reader, parity,
     `expo-audio` or `can_play_audio()`, except the "legacy until D35" lines;
   - the seven rules appear at the top and again at the end;
   - the file is a fraction of today's length (aim for 700–1,000 lines);
   - `npm run typecheck`, `lint` and `test` still pass (nothing in `src` changed).

## Record it

Add "D02 as built" as the new log's second entry: the move, the new file's length, the
sections, and the lessons carried. Commit only if the owner asks. End the report with
§ Owner reminders' open items (the new list), one line each.

Do not:
- delete the old AGENTS.md or rewrite its content: move it, and add only the history
  line.
- copy the architecture or design into AGENTS.md wholesale; point to them.
- invent a rule that neither doc, the owner nor a carried lesson gives.
- drop a lesson about something the new app still uses, or carry one about books,
  chapters, text or audio as a rule.
- change any code, configuration, migration or setting.
- put a secret, a key's value or a personal email address in either file.

Sources: architecture § 0, § 8, § 9.10, § 11, § 15.4, § 16 and § 18.2; design § 3 to
§ 9 and § 16; today's AGENTS.md.
