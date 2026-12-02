Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D02 — Rewrite AGENTS.md for the micro-drama app

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 15.4, § 16, § 18.2),
> `docs/MICRO-DRAMA-DESIGN.md` (§ 3–§ 9, § 16) and the reader app's AGENTS.md.
> **Reviewed 2026-12-02**, after D01, against both repositories, AGENTS.md (8,590 lines,
> 571 KB) and every citation of it in this series ("Review prompt D02 against the code
> and AGENTS.md, and revise it."). Next: "Implement prompt D02."
>
> **Kind: documentation.** No code, no migration, no setting.
>
> **Why here.** Every later prompt starts with "Read AGENTS.md first and follow it
> strictly". Today's file describes the read-and-listen app: its five rules name
> `books` and `chapters`, and its longest sections are the reader, the audio player and
> read/listen parity, all retiring. An agent following it would build the wrong app.
> `CLAUDE.md` also loads all 571 KB of it into every session. The architecture says what
> replaces it and what is kept (§ 15.4, "Kept from today's AGENTS.md").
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
> - **Old citations stay as they are and resolve in the moved file.** 132 files in `src`,
>   and 39 of this series' prompts and docs, cite AGENTS.md by section or Decisions entry.
>   The new file says once, near its top, where those now point, and keeps every section
>   name the series cites. *(Flip: rewrite the citations now. That touches source files,
>   most of which D16 to D35 retire anyway.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D01 is done.** `reader-v1-final` is in both repositories (the app's `4b11011`, the
   dashboard's `cdb1838`), the app is on `micro-drama` (its first commit is `e5788db`),
   and AGENTS.md holds "D01 as built" (Decisions — 2026-12-02). Run `git status` in both:
   the only uncommitted paths allowed are prompts revised by their reviews, in
   `prompts/drama/`.
2. **The owner has answered D01's questions 7 and 8** (the text-size caps and the new
   type rules), which this page writes into the rules. **Answered 2026-12-02: yes to
   both** ("D01 as built"; the series README, "The owner's decisions").

If any is false, say which and stop.

## Steps

1. **Read today's AGENTS.md.** It is already in your context through `CLAUDE.md`, so
   don't read it again with tools. Open a Decisions entry by its line number only when a
   lesson needs its detail. Then read architecture § 15.4 and § 16, design § 3 to § 9
   and § 16, and the D01 entry. List, for yourself, every section and every Decisions
   lesson, and mark each **keep**, **rewrite** or **history** with the table in step 4.
   A lesson is kept when it is about something the micro-drama app still has: NativeWind,
   Pressables, EAS, the phones, Clerk, Supabase, RevenueCat, push, PostHog, the
   dashboard, git and the public repositories. It is history when it is about books,
   chapters, text, narration, parity or the reader's screens.
2. **Move the old file:** `git mv AGENTS.md docs/AGENTS-READER-V1.md`, and add one line
   at its top: "History: the read-and-listen app's AGENTS.md, replaced on {date} by the
   micro-drama AGENTS.md. Nothing here is a current rule." `CLAUDE.md` keeps
   `@AGENTS.md`, so the new file is the one every session loads.
3. **Write the new AGENTS.md** in this order. Keep each section short, and link to the
   docs' sections for the detail. **Keep these headings word for word**, because the
   series already cites them: "Owner reminders", "Styling Rules", "Accessibility",
   "Linting and Validation", "Running the development build on the phones" (a new
   name the series uses), "Connecting — project, keys and instances", "Standing
   lessons", and a "Colors" subsection.
   1. **Who you are, and the product:** an expert React Native and Expo engineer
      building Talebrim, a vertical micro-drama app (architecture § 0.1), with the
      audience and v1's scope (§ 0.5).
      - The two docs are the specs: the architecture says what and how, the design how
        it looks. The prompts in `prompts/drama/` are the build order. Where AGENTS.md and
        a doc disagree, say so rather than choosing silently.
      - App work happens on `micro-drama` until D34 merges it into `dev` and `main`. The
        read-and-listen app is the tag `reader-v1-final`.
      - **Older citations:** a Decisions entry dated 2026-12-02 or earlier, or a section
        this file no longer has, is in `docs/AGENTS-READER-V1.md`. Source comments,
        the docs and the prompts cite it that way; leave them.
   2. **STOP — the rules that cannot be broken:** the seven of architecture § 15.4, word
      for word. Each gets a one-line reason: today's file gives rules 1, 2, 4 and 5
      theirs (adapted to the new tables), and the architecture gives 3, 6 and 7 theirs.
      Add "when reads suddenly return nothing, check the session-token claim first",
      kept from today's file.
   3. **Owner reminders — repeat them at the end of every feature,** as they stood on
      2026-12-02. One line each, with the prompt that needs it, the iPhone's first:
      - **Apple:** enrolled (the owner, 2026-12-02). Next, the Team ID to the agent, the
        iPhone registered with Developer Mode on, Clerk's iOS entry and the push key at
        the first build (D18). Then the private email relay (D25).
      - **The Supabase upgrade:** Pro with Small compute, before D17's phone tests.
      - **Cloudflare with Stream** (D09).
      - **The first test series:** videos, posters and captions (D10–D12).
      - **The comment filter's word list** (D14's editor, before comments go on at D34).
        The owner checks reports every day (D01's question 11).
      - **App Store Connect:** the Paid Applications Agreement with bank and tax, the app
        record, the plans and coin packs, then RevenueCat (D33).
      - **Google Play:** an organization account for Nouvrix LLC, then Play Console's
        products and RevenueCat (D33).
      - **Play Console's settings:** the privacy policy and deletion URLs, and the
        contact address (D34).
      - **The designer:** the logo, the app icon and Android's art (D34).
      - **Legal:** approve the updated public pages and the Community guidelines (D15,
        D34).
      - **Clerk:** rotate the open keys, then the production cutover (D34).
      - **TestFlight and App Review** (D34). The owner chose on 2026-12-02 to wait for
        the new app before TestFlight for friends.

      Keep the rule: end every feature's report with the open items, and remove one only
      when the owner says it is done.
   4. **Tech stack:** what is installed and kept (architecture § 8.10, "Keep"), what
      arrives and where (`expo-video` and the other approved libraries, all in D18), and
      what leaves (`expo-audio`, its patch and `buildFromSource` entry, `expo-keep-awake`,
      and `patch-package` if no patch remains: D16 and D18). Keep the version notes that
      are still true:
      - NativeWind v5 is a pre-release (`5.0.0-rc.0`);
      - `react-native-purchases` is required inside `lib/revenuecat.ts` only, and imported
        elsewhere as types;
      - `expo-notifications` is required only inside `lib/push.ts`;
      - `expo-blur` is required only inside the tab bar;
      - PostHog's rules.
   5. **Development philosophy, decisions and clarifications:** today's text, with the
      reader examples replaced (for example, the library question uses the episode grid).
      Unchanged: ask before any new library; never invent product decisions (prices,
      plan names, coin amounts and free-episode counts come from config or the stores).
   6. **Where code goes:** the `src/` layout, routes (architecture § 8.2), library
      modules (§ 8.3), stores (§ 8.4) and the cache rules (§ 8.5).
   7. **UI rules:**
      - The design direction is binding for layout and tokens, and sample content on the
        boards is never hard-coded.
      - **Colors,** a subsection: the twelve tokens (design § 3.1); flat surfaces with no
        drop shadows; and the only gradients (design § 5.3). Those are the two scrims
        over video, the first-launch collage fade, the Tonight card's poster fade, and
        the tab bar's glass and sheen.
      - Inter only and the type ramp (design § 4); space, radius and surfaces (§ 5);
        motion and haptics (§ 6); icons (§ 7); components (§ 9).
      - The one ember action per screen; every word over video on a backing of 70% or
        more; real numbers only; the originality check (design § 13) for every screen.
   8. **Styling Rules, the NativeWind Rule and the style exceptions:** kept nearly word
      for word, including `inlineRem: 16` and the Pressable rule with `usePressed()` and
      its test guard. Raw hex lives only in `src/global.css`'s `@theme` and its mirror in
      `src/theme/colors.ts`.
   9. **Accessibility:** today's section, with the text-size caps the owner chose for
      D01's question 7 (content text to 200%; controls over video and tab labels to
      1.5×), and the glass and video contrast rules (design § 3.2, § 3.3).
   10. **Images:** posters 2:3 from Storage through `expo-image`, never generated art,
       the placeholder rule, and the centralised `constants/images.ts`.
   11. **State:** the TanStack Query and Zustand split, restated for episodes. The
       progress writer replaces the parity writer (architecture § 8.7). Playback URLs
       and tokens are never persisted. Every persisted store has a version and a
       migrate function.
   12. **Data:** the who-writes-what summary (architecture § 9.10) and a pointer to § 9.
       Migrations live only in the dashboard repository, with today's discipline:
       additive, RLS from the start, the owner's yes, verify scripts, type diffs, and the
       three gates.
   13. **Supabase, identity and Clerk,** kept: the `accessToken` client, the deprecated
       pattern, RLS by `sub`, and one Clerk application and instance.
       - **Guests:** no token, so the `anon` role, which reads the catalogue views,
         `series_stats` and `reader_config()`, and calls `comments_feed()` and
         `comment_replies()` to read comments; nothing else (architecture § 8.6, § 9.10,
         § 15.2).
       - **"Connecting — project, keys and instances"** stays its own section, updated:
         the project and its key formats; every Edge Function that exists, with its
         secrets by name (later prompts add theirs); both Clerk instances and issuers;
         and the session-token claim.
   14. **Video rules (new):** signed playback from the `playback` function, never stored
       on disk; the three-player pool; preloading and token prefetch; captions drawn by
       the app from WebVTT; the data saver; and sound, background and picture-in-picture
       (architecture § 6, § 7).
   15. **Billing and coins (rewritten):**
       - RevenueCat sells the plans and coin packs.
       - The coin ledger lives on the server and changes only through its functions.
       - Bought coins never expire (Apple 3.1.1).
       - Prices are the store's own price string, with no maths on money.
       - Restore and Manage are always reachable, with store words per platform.
       - The Test Store key goes only in development builds (architecture § 11).
   16. **Content rules:** Talebrim creates every series, and only its admins upload them,
       through the dashboard (D01's question 1). Adults only: the age check comes before
       any content, and the label is "Mature 18+". Content is reviewed against Apple
       1.1.4 before it is published (architecture § 15.3).
   17. **Code simplicity, components, TypeScript, and Linting and Validation:** kept,
       including the rule to export a platform's bundle after changing a platform file.
   18. **Running the development build on the phones:** today's section, kept nearly word
       for word, minus anything about audio.
       - **Reordered, the iPhone first:** the owner tests every app prompt on the iPhone
         first, and Android in one pass, D32a (2026-12-02). Say so in the opening: each
         app prompt's iOS checklist must pass; its Android checklist runs in D32a; and
         Android must still typecheck, lint, test and export its bundle at every prompt.
       - Keep the `adb` steps, the itel over USB, and the iPhone over Metro.
       - Keep the "Learned on {date}" notes under those exact labels, which the series
         cites ("Learned on 2026-10-06").
       - The Apple Developer Program is active (2026-12-02), so the iOS development build
         comes with D18. Expo Go serves until then.
   19. **Communication style and important constraints:** kept, with the product words
       updated.
   20. **Decisions:** a fresh log. Its first entry, under `## Decisions — {date}`, is "The
       micro-drama pivot". It lists the decisions the docs rest on (architecture § 0.2),
       D01's answers by question number, the testing order (the iPhone first, Android in
       D32a) and where the documents are.
       - Then **Standing lessons**: the reader app's lessons that still bite, each in two
         or three lines under a short title, with a pointer to its full entry in
         `docs/AGENTS-READER-V1.md`.
       - Two titles must be exactly these, because the series cites them:
         - **"Development build":** EAS builds need `EAS_NO_VCS=1` on this PC, Node
           24.15.0, the lock rewritten with npm 11.12.1, `.easignore`, and the splash's
           `image`, without which Android's build fails at resource linking.
         - **"The GitHub repos are public":** no personal email address or secret in a
           commit, and the leak check before every push.
       - The others, at least: NativeWind's rem was 14 on native; a Pressable with both
         `className` and a `style` function loses its styles; Fast Refresh can't swap a
         plain component for a memoised one; Android pauses JavaScript timers in the
         background, so retries run at once while inactive; Clerk tokens are judged by
         the server's clock (`lib/token-age.ts`); the Supabase advisor's
         `auth_rls_initplan` warning is a false positive; RevenueCat's Test Store quirks;
         Expo Go versus a development build on each phone; and the session-token claim.
       - From D01 (2026-12-02): `git fetch` before trusting `origin/main`, because the
         owner edits READMEs on GitHub; and run `supabase functions download` only from
         an empty folder outside the repositories, because it writes into
         `supabase/functions/`.
   21. **Final reminder:** the seven rules again, and "end every report with the owner
       reminders".
4. **The keep / rewrite / history table** for step 1:

   | Today's section | Becomes |
   | --- | --- |
   | STOP — five rules; Identity model; Clerk Rules; Supabase Rules | Rewritten as § 15.4's seven rules; identity, Clerk and Supabase kept (step 3.13) |
   | Connecting — project, keys and instances | Kept and updated (step 3.13) |
   | Owner reminders | Rewritten (step 3.3) |
   | Project Overview, Screen Inventory, `data/`, Read/listen parity, Audio Rules, Data Contract, Build order | Replaced by pointers to the docs |
   | Tech Stack | Rewritten (step 3.4) |
   | Billing Rules | Rewritten for plans and coins (step 3.15) |
   | Content Rules | Rewritten (step 3.16) |
   | Development Philosophy, Decision Making, Architecture Guidelines | Kept, examples updated |
   | UI Implementation Rules, Design System | Replaced by the design direction's rules, with a Colors subsection (step 3.7) |
   | Image Generation Rules, Image Rule | Kept, adapted to posters |
   | Styling Rules, NativeWind Rule, Style Exception Rules | Kept |
   | UI Quality Bar, Accessibility | Kept, caps updated |
   | store/, lib/, State Management Rules | Rewritten for the new stores and modules |
   | TypeScript, Feature Implementation, Code Simplicity, Component Creation, Linting and Validation | Kept |
   | Running the development build on the owner's phone | Kept as "…on the phones", the iPhone first, audio checks removed |
   | Communication Style, Important Constraints, Final Reminder | Kept, product words updated |
   | Decisions 2026-09-23 to 2026-12-02 (D01's record included) | History, with the standing lessons and D01's answers carried |
5. **The dashboard's AGENTS.md:** add one section after its Project Overview, "The
   micro-drama conversion". Change nothing else in that file. The section says:
   - the plan lives in the app repository's `docs/MICRO-DRAMA-ARCHITECTURE.md`, and the
     build order in `prompts/drama/`;
   - the new tables, who writes them, and the new sections (architecture § 9, § 14);
   - books and chapters stay live under a Legacy menu group until D35;
   - every new migration follows the existing discipline;
   - the app's AGENTS.md before {date} is now the app repository's
     `docs/AGENTS-READER-V1.md`, where this file's three citations of it point.
6. **Check the result:**
   - every "§" reference in the new file resolves to a heading in the doc it names (a
     small script outside the repository);
   - every AGENTS.md citation in `prompts/drama/` and the two micro-drama docs resolves:
     the headings named in step 3 exist in the new file, and the dated Decisions entries
     exist in `docs/AGENTS-READER-V1.md`. List any citation that resolves in neither;
   - no current rule names `books`, `chapters`, narration, the reader, parity,
     `expo-audio` or `can_play_audio()`, except the "legacy until D35" lines;
   - the seven rules appear at the top and again at the end;
   - the file is a fraction of today's length (aim for 700–1,000 lines);
   - neither file holds a personal email address or a secret's value: only the support
     addresses and `example.com` test accounts;
   - `npm run typecheck`, `lint` and `test` still pass (nothing in `src` changed).

## Record it

Add "D02 as built" as the new log's second entry: the move, the new file's length, the
sections, the lessons carried, and the citation check's result. Commit only if the owner
asks, in one commit with the revised prompts. End the report with § Owner reminders'
open items (the new list), one line each.

Do not:
- delete the old AGENTS.md or rewrite its content: move it, and add only the history
  line.
- edit the citations in `src` comments, the docs or the other prompts.
- copy the architecture or design into AGENTS.md wholesale; point to them.
- invent a rule that neither doc, the owner nor a carried lesson gives.
- drop a lesson about something the new app still uses, or carry one about books,
  chapters, text or audio as a rule.
- change any code, configuration, migration or setting.
- put a secret, a key's value or a personal email address in either file.

Sources: architecture § 0, § 8, § 9.10, § 11, § 15.4, § 16 and § 18.2; design § 3 to
§ 9 and § 16; today's AGENTS.md, including "D01 as built"; the series' citations of
AGENTS.md (D10, D18, D20, D21, D24 and D28 among them).
