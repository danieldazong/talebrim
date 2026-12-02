Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D01 — Commit, tag and branch

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 17, stage 0; § 18.2) and both repositories.
> **Reviewed 2026-12-02** against both repositories and AGENTS.md ("Review prompt D01
> against the code and AGENTS.md, and revise it."). Every count, hash and check result
> below is from that review. Next: "Implement prompt D01."
>
> **Kind: housekeeping.** Git, the record of the owner's answers, and one line of prose
> in each AGENTS.md. No source file, migration, function or setting changes.
>
> **Why first.** The read-and-listen app needs a restore point before anything is
> removed. The database needs its migration files to match its history before any new
> migration is written (architecture § 17, stage 0). The micro-drama work then starts
> from a clean `micro-drama` branch.
>
> **The calls the owner may flip:**
> - **Three commits on `ios`, each of which builds:** the code with its record; then the
>   reader's architecture and the unbuilt iOS series; then the CLI's local state,
>   untracked. About a dozen overlapping pieces of work changed the 121 source files over
>   three days, and only whole files can be grouped here. A split by feature would leave
>   commits that don't build on their own. This repository's own history does the same
>   (`dfe6c61`, `dd21d32`: several pieces of work per commit, each listed in the body).
>   *(Flip: split by feature, proving each commit in a scratch worktree.)*
> - **`dev` and `main` fast-forward to `ios`; `ios` stays local.** It was never pushed,
>   and it equals `dev` afterwards. *(Flip: push `ios` too.)*
> - **Both repositories get the tag `reader-v1-final`** on `main`. *(Flip: tag only
>   the app.)*
> - **The micro-drama docs, this series and D01's record are committed on
>   `micro-drama`**, so the tag holds only the reader app. *(Flip: commit them with the
>   reader work.)*
> - **The Supabase CLI's two tracked files leave the index:** `supabase/.temp/cli-latest`
>   and `supabase/.temp/linked-project.json`. `.gitignore` has listed `supabase/.temp/`
>   since 2026-09-23 (`dfa30b4`). Files committed before that rule stay tracked, though,
>   so every CLI run shows a change. *(Flip: leave them tracked.)*
> - **The dashboard admin's personal Google address leaves the current files:** one
>   line in each repository's AGENTS.md. It stays in old commits, public since
>   2026-10-01, because no history is rewritten. AGENTS.md recommended this on 2026-10-02
>   ("The GitHub repos are public"), and the owner never answered. *(Flip: leave it.)*
> - **One question for every push, at the end.** Everything is committed and tagged
>   locally first, and the leak check runs on exactly what would be pushed. Then the
>   owner answers once, for both repositories. *(Flip: ask before each push.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **The owner asked for these commits.** Running this prompt is that instruction, for
   the commits on this page only. Pushing needs one more yes (Part D, step 5).
2. **No other session is working in either tree.** Sessions share one working tree
   (AGENTS.md), so a commit would sweep up another session's half-finished files.
   List the other Claude sessions on this machine, and ask the owner if one might be in
   either repository.
3. **The branches are where the review found them.** Run `git fetch origin` in both
   repositories, then compare:
   - **The app:** `ios` at `bdde930`, the same commit as `dev`, `origin/dev` and
     `origin/main`. Local `main` is at `7f4b50e`, three behind, with nothing of its own,
     and there is no `origin/ios`.
   - **The dashboard:** `dev` at `4b82395`, the same commit as `origin/dev` and
     `origin/main`. Local `main` is at `dc039c2`, seven behind.

   If a branch moved, say how and stop.
4. **The trees hold what step 1 of Parts A and B lists, and nothing else.** A path on
   neither list belongs to someone: ask before going on.
5. **`git config user.email` is still the placeholder** that AGENTS.md names ("The
   GitHub repos are public"), in both repositories. It is set in the user's global git
   config, so every commit and tag carries it. Compare it without printing it.

If any is false, say which and stop.

## Part A — the app repository

Everything in Part A stays local until Part D. Nothing is checked out, so the working
tree, a running Metro and the held-back files never change.

1. **Inventory.** On 2026-12-02, `git status --porcelain` listed 143 paths:
   - **121 under `src`:** 98 modified, 3 deleted (`app/(tabs)/_layout.ios.tsx`,
     `hooks/use-tab-bar-inset.ts`, `hooks/use-tab-bar-inset.ios.ts`) and 20 new (22
     files with `-uall`).
   - **`AGENTS.md`, `app.json`, `package.json` and `package-lock.json`.**
   - **Prompts 26, 27 and 28** (modified), and **28a to 28h** (new).
   - **`docs/ARCHITECTURE.md`**, the reader's architecture (1.7 MB, 13,476 lines),
     **`docs/accessibility.md`** and **`docs/accessibility-checklist.md`**.
   - **`supabase/.temp/cli-latest`** (modified).
   - **Held back for Part D:** `docs/MICRO-DRAMA-ARCHITECTURE.md`,
     `docs/MICRO-DRAMA-DESIGN.md` and `prompts/drama/` (37 files).

   AGENTS.md's Decisions entries from 2026-10-06 to 2026-10-08 say what each change is.
2. **Prove the tree before the first commit.** Run the three checks; on 2026-12-02 they
   gave:
   - `npm run typecheck`: clean.
   - `npm run lint`: no problems.
   - `npm test`: 648 tests in 40 suites, all passing.

   Then export each platform to a folder outside the repository, one after the other
   (two at once ran out of memory: AGENTS.md, "Learned on 2026-10-06"):
   `npx expo export --platform ios --no-minify --no-bytecode --output-dir <folder>`,
   then the same with `android`. The exports matter here because this work deleted
   platform files, which the other three checks can't see (AGENTS.md, § Linting and
   Validation). A failure stops the prompt: report it and fix nothing.
3. **The admin's address.** In AGENTS.md's "M11 as built" (2026-10-01), the line
   "An admin, with the owner's yes (`…`): the token was decoded first…" names the
   dashboard admin's Google address. Replace the backticked address inside the brackets
   with the words "the dashboard's admin account", so the line reads "An admin, with the
   owner's yes (the dashboard's admin account): …". Find it as the file's only
   `@gmail.com` address, and edit it without printing it. Skip this step if the owner
   flipped the call.
4. **Stage by path, never `git add -A` or `git add .` at the root:** either would sweep
   in the held-back files. Never stage an `.env` file, a key, a certificate, an `.ipa`,
   an `.apk`, a build folder or a scratch file. After each `git add`, read
   `git diff --cached --stat` against the list before committing.
5. **Commit 1, the code and its record:** `git add -A -- src`, then `app.json`,
   `package.json`, `package-lock.json`, `AGENTS.md`, `docs/accessibility.md`,
   `docs/accessibility-checklist.md` and the prompt files of 26 and 27.
   - Title: "Reader v1 on iOS, the states and accessibility passes, and Picked for You".
   - The body has one bullet per piece of work, each naming its Decisions entry, as
     `dd21d32` does:
     - iOS billing, alerts and downloads, and Test Store purchases in Expo Go
       (2026-10-06);
     - the bell announcing new stories, `published_at` dating, and the alert's platform
       label and sound, whose server side is the dashboard's (2026-10-06);
     - downloaded chapters opening from the phone (2026-10-07);
     - the circle tab bar on iOS and Liquid Glass with `expo-blur` (2026-10-07);
     - Title Case, the 16px banner title and the sliding titles (2026-10-07);
     - prompt 26, the states pass, and prompt 27, the accessibility pass, with their
       tests and the two accessibility documents (2026-10-07 and 08);
     - Picked for You and Your genres (2026-10-08);
     - AGENTS.md: these entries, prompt 28's review and record, and the admin's
       address taken out.
6. **Commit 2, the reader's documents:** `docs/ARCHITECTURE.md`, the prompt file of 28
   and those of 28a to 28h. Title: "The reader's architecture, and the iOS series 28a–28h
   (written, not built)".
7. **Commit 3, the CLI's local state:**
   `git rm --cached -- supabase/.temp/cli-latest supabase/.temp/linked-project.json`.
   The files stay on disk, and `.gitignore` already keeps the folder out, so
   `.gitignore` itself doesn't change. Title: "Stop tracking the Supabase CLI's local
   state".

   Every commit message ends with the attribution line that this session's own
   instructions give (this repository's commits end with a `Co-Authored-By: Claude …`
   line). Messages say what changed, not which session did it.
8. **Move `dev` and `main` without checking them out:** `git fetch . ios:dev ios:main`.
   A fetch into the same repository updates a branch only by fast-forward, so a refusal
   means something moved: stop and report. Then `git branch -vv` shows `ios`, `dev` and
   `main` on commit 3.
9. **Tag:** `git tag -a reader-v1-final -m "The read-and-listen app, before the
   micro-drama conversion" main`.

## Part B — the dashboard repository

Also local until Part D. Stay on `dev`.

1. **Inventory.** On 2026-12-02 the dashboard held 7 uncommitted paths:
   - **two migrations already applied to the live database:**
     `supabase/migrations/20261006190000_push_token_platform.sql` and
     `20261006190100_books_published_at.sql` (new);
   - **two verify scripts:** `supabase/verify/books_published_at.sql` (new) and
     `new_chapter_alerts_rls.sql` (changed);
   - **the function:** `supabase/functions/notify-new-chapters/index.ts`, the alert
     sound, redeployed on 2026-10-06;
   - **`src/types/database.ts`**, regenerated for both migrations;
   - **`AGENTS.md`.**
2. **Prove the files match what is live:**
   - **The migrations.** `npx supabase migration list --linked` gave 26 rows on
     2026-12-02, local and remote alike, the last `20261006190100`. It runs without a
     password: the CLI signs in with a temporary login role. It suggests a newer CLI;
     don't update it.
   - **The function.** Download the deployed copy into an empty folder outside both
     repositories, using the dashboard's own CLI from that folder:
     `<dashboard>/node_modules/.bin/supabase functions download notify-new-chapters
     --project-ref fwjrdzzdtshbqrfkgivd --use-api --workdir <that folder>`. Compare it
     with the repository's file, ignoring line endings. On 2026-12-02 they were
     identical, and both differ from `HEAD`. **Never run the download inside a
     repository:** it writes to `supabase/functions/<name>/` and would overwrite the
     uncommitted file.

   A mismatch stops this part.
3. **Gates:** `npm run typecheck` (clean on 2026-12-02), `npm run lint` (0 errors and
   its 4 known warnings, React Hook Form's "Compilation Skipped: Use of incompatible
   library"), and `npm run build`.
4. **The admin's address.** In the dashboard's AGENTS.md, the line "An admin (`…`, with
   the owner's yes; the token was decoded first…" names the same address. Make it "An
   admin (the dashboard's admin account, with the owner's yes; …", as in step A3, unless
   the owner flipped the call.
5. **Two commits on `dev`,** staged by path, with bodies in the style of `4b82395`:
   - "Mobile app: the alert's platform label and sound": the first migration, the
     function and `new_chapter_alerts_rls.sql`;
   - "Mobile app: stories are dated from when they went live": the second migration,
     its verify script, `src/types/database.ts` (its body says the types cover both
     migrations) and AGENTS.md (both changes, and the address).

   The first commit builds without the new types, because no dashboard code reads either
   new column.
6. **Move `main` and tag:** `git fetch . dev:main`, which also only fast-forwards. Then
   `git tag -a reader-v1-final -m "The dashboard of the read-and-listen app, before the
   micro-drama conversion" main`.

The dashboard keeps working on `dev`. It gets no `micro-drama` branch, because its
changes are additive and live.

## Part C — the stage 0 answers

The owner answered every question on 2026-12-02: "yes to all" the recommendations.
For question 1 the owner gave their own words. The series README's "The owner's
decisions" holds the same list. Keep the numbers: later prompts cite "D01's question 3",
"D01 Part C, question 4" and so on.

| # | Question | Needed by | Answer (2026-12-02) |
| --- | --- | --- | --- |
| 1 | Where do the videos come from? | D09–D12 (architecture § 6.4) | **Talebrim creates every series itself, and only Talebrim's admins upload them, through the dashboard.** No licensed studio content and no video from viewers, so no DRM. AI-made series not before launch |
| 2 | A Cloudflare account with Stream on | D09 | Now: owner task 1 |
| 3 | Supabase Pro, with Small or Medium compute (§ 19.1) | Before D17's phone tests | Pro with Small; Medium only if videos start slowly. Owner task 2 |
| 4 | Approve `expo-video` (§ 8.10) | D18 | Yes |
| 5 | Sign in with Apple: native on iOS with `expo-apple-authentication`, or Clerk's browser flow only (prompt 28's Q2) | D18 (the build), D25 (the code) | Native: Apple's own button on iOS |
| 6 | Approve `expo-haptics` (design § 6.3) | D18 | Yes |
| 6a | Approve `expo-clipboard`, for "Copy text" in a comment's menu (design § 10.15) | D18 (the build), D23 | Yes |
| 7 | Text size: content to 200%, controls over video to 1.5× (design § 4), in place of today's 1.3× and 1.5× caps | D02, D32 | Yes |
| 8 | The new type rules replace AGENTS.md's Fraunces, Literata and Atkinson Hyperlegible rules (design § 4, § 16) | D02 | Yes: Inter everywhere |
| 9 | The bundle ID `com.talebrim.app`, permanent once on the App Store (prompt 28's Q1) | D18 | Yes |
| 10 | iPhone only in v1 (prompt 28's Q3) | D18 | Yes |
| 11 | Who checks comment reports every day (architecture § 12.6) | Before comments go on (D34) | The owner, every day. Comments are on at the first submission |
| 12 | The logo and app icon brief (design § 14) | D34 | Brief a designer now: owner task 4 |
| 13 | Enrol Nouvrix LLC in the Apple Developer Program, D-U-N-S number first | D18's iOS development build, which every later iPhone test uses | Now: owner task 3. It is the longest lead time, and Expo Go on the iPhone covers part of the testing until then |

**Decided the same day, outside this table** (the README holds each):
- **The testing order:** the iPhone first. Every app prompt is proven on the iPhone, and
  Android is tested in one pass, D32a, after D32.
- **Libraries:** PostHog's crash plugin, `@posthog/react-native-plugin`, with
  `posthog-react-native` at the version it needs (D30). D18 installs all five approved
  libraries in one build.
- **The daily tasks:** "watch 5 episodes" stays, with limits (D06, D28).
- **The public pages:** "Terms of Use", and a significant change is announced by email
  first (D15).

Questions 2, 3, 12 and 13 are actions the owner takes. Ask only whether each is done,
and record what isn't as open.

**Owner tasks, one dashboard at a time:**

**1 · Cloudflare** (dash.cloudflare.com; the account that already holds talebrim.com's
DNS, or a new one). *Blocks D09; minutes.*
1. Stream → turn it on, and choose the plan. Cloudflare bills by minutes stored and
   minutes delivered; architecture § 6.3 has the estimate.
2. Nothing else yet. D09 creates the API token, the signing key and the webhook with the
   owner, and never in chat.

**2 · Supabase** (supabase.com/dashboard). *Before D17's phone tests. The move restarts
the database for a few minutes, so do it when nobody is testing.*
1. The organization → Billing: the plan becomes Pro.
2. The `story-app-dashboad` project → Project Settings → Compute and Disk: Small.

**3 · The Apple Developer Program** (developer.apple.com). *Blocks D18's iOS
development build; days to weeks for an organization.* The steps are prompt 28a's owner
task 1, unchanged:
1. Choose **Organization: Nouvrix LLC**, so the company is the App Store seller. Apple
   needs the legal entity, a **D-U-N-S Number**, legal authority for the person
   enrolling, a website on a domain, and a work email and phone on that domain.
   *Individual* is quicker, but the person's legal name becomes the seller.
2. Look up or request Nouvrix LLC's D-U-N-S Number at
   developer.apple.com/enroll/duns-lookup. The same number serves the Google Play
   organization account later.
3. Enrol at developer.apple.com/programs/enroll and pay US$99 for the year. Apple may
   verify the company by phone.
4. When it is active: Membership details → **Team ID**. Tell the agent the Team ID,
   which is not a secret. The agent never asks for the Apple ID, its password or a code.

**4 · A designer** (no dashboard). *Needed by D34; the agent never generates art.* Send
design § 14's brief: the mark, the 1024 × 1024 app icon with no transparency, iOS 26's
layered appearances, Android's adaptive and monochrome icons, and its notification icon.

## Part D — Record it, then push

1. **The branch:** in the app, `git switch -c micro-drama main`. `main` is the commit
   you are on, so nothing on disk changes.
2. **Record it in AGENTS.md**, the reader's file, which is still current on
   `micro-drama`. Add a new `## Decisions — {date}` section after 2026-10-08's, with
   one entry, "D01 as built":
   - the three reader commits and the dashboard's two, with their hashes;
   - `dev` and `main` moved in both repositories, and `ios` kept local;
   - `reader-v1-final` on both repositories' `main`;
   - `micro-drama`, whose first commit adds this entry, the two micro-drama docs and
     this series;
   - the CLI's files untracked, and the admin's address out of both AGENTS.md files
     (old commits keep it);
   - the leak check's result (step 4);
   - Part C's answers, one line per question number, and the decisions taken outside
     the table;
   - which owner tasks are done and which are open.

   D02 reads this entry and carries the answers into the new AGENTS.md. Write no push
   result here: git and the report hold that.
3. **Commit on `micro-drama`:** `AGENTS.md`, `docs/MICRO-DRAMA-ARCHITECTURE.md`,
   `docs/MICRO-DRAMA-DESIGN.md` and `prompts/drama/`, in one commit. Title:
   "Micro-drama: the architecture, the design direction, the prompt series and D01's
   record". From here on, app work happens on `micro-drama`. `ios`, `dev` and `main`
   stay at the tag until the micro-drama app merges back (D34).
4. **The leak check**, on exactly what would be pushed: in the app, the added lines of
   `git diff origin/main micro-drama`; in the dashboard, those of
   `git diff origin/main main`. Use a scratch script outside both repositories that
   reads `.env.local` and the dashboard's `.env` in-process (AGENTS.md, "The GitHub repos
   are public").
   - **It reports two things:** any line holding the value of a setting from either file
     (by the setting's name and the file's path, never the value), and every email
     address (masked, apart from the expected ones below).
   - **Expected, found on 2026-12-02:**
     - values that are public by design: `EXPO_PUBLIC_SUPABASE_URL` and
       `NEXT_PUBLIC_SUPABASE_URL` (the API address in AGENTS.md, § Connecting), and
       `NEXT_PUBLIC_CLERK_SIGN_IN_URL` (the `/sign-in` route the code also uses);
     - `support@nouvrix.com` and `support@talebrim.com`;
     - `+clerk_test@example.com` test readers;
     - image file names with `@2x` or `@3x` in `docs/ARCHITECTURE.md`.

     The dashboard's diff matched nothing.
   - **Anything else stops the push and goes to the owner:** any other setting's value,
     the value of `EXPO_PUBLIC_DEVELOPER_EMAIL`, or any other email address.
5. **Ask once, with the result in front of the owner:** "Push both repositories to
   GitHub?" The recommended answer is yes. The question lists what each push sends:
   - **the app:** `dev`, `main`, `micro-drama` and the tag;
   - **the dashboard:** `dev`, `main` and the tag. Its `main` makes Vercel rebuild
     talebrim.com, with no page changed.

   If the owner says not yet, nothing is pushed. D02 can still run, and the push waits
   for the owner's word.
6. **Push, with the yes:**
   - the app: `git push origin dev main`, then `git push -u origin micro-drama`, then
     `git push origin reader-v1-final`;
   - the dashboard: `git push origin dev main`, then `git push origin reader-v1-final`.

   A rejected push means the remote moved: stop and report, and never force.
7. **The report:**
   - the commits with their hashes, what was pushed, the tag and the branch;
   - the leak check's result, and the owner tasks still open;
   - § Owner reminders' open items, one line each, then the open owner tasks of Part C.

## Checks

- `git status --porcelain` is empty in both repositories; ignored files don't show.
- **The app:** `git rev-parse ios dev main "reader-v1-final^{commit}" micro-drama^`
  prints one hash five times: `micro-drama` is one commit above the tag.
- **The dashboard:** `git rev-parse dev main "reader-v1-final^{commit}"` prints one
  hash three times.
- **After the push:** `git ls-remote origin` shows `dev` and `main`, and in the app
  `micro-drama`, at the local heads, and `refs/tags/reader-v1-final` in both.
- `npx supabase migration list --linked` (dashboard) still shows 26 rows alike.
- **About two minutes after the dashboard's push:** talebrim.com's `/privacy`, `/terms`,
  `/help` and `/delete-account` answer 200, and `/` answers 307 to `/sign-in`.

Do not:
- force-push, rewrite history, rebase a pushed branch, or delete a branch: `ios` stays.
- check out `dev` or `main`, or run `git add -A` or `git add .` at a repository's root.
- push anything without the owner's yes, or tag a commit other than `main`'s head.
- commit an `.env` file, a key, a token, a certificate, a build folder or a personal
  email address, or print a value from an env file.
- run `supabase functions download` inside a repository, update the Supabase CLI, or
  install or update any package.
- apply, repair or write a migration, deploy a function or change a secret. Part B only
  commits what is already live.
- put the micro-drama docs or this series into the reader commits or under the tag.
- change a source file to make a check pass. Report it instead.

Sources: architecture § 17 (stage 0) and § 18.2; the series README, "The owner's
decisions"; AGENTS.md Decisions 2026-10-02 ("The GitHub repos are public"), 2026-10-06
("The alert's platform label and sound", "A story is new from when it went live") and
2026-10-08 ("Prompt 28 as built", question 5), and § Linting and Validation; the
Supabase CLI 2.117.0's own help for `functions download` (its `--workdir` and
`--use-api` flags); `migration list`,
https://supabase.com/docs/reference/cli/supabase-migration-list .
