Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D14 — Dashboard: the moderation queue

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 9.10, § 12.6, § 14.2, § 17 stage 6, § 18.2,
> § 18.3, § 20 risk 14), `docs/MICRO-DRAMA-DESIGN.md` (§ 10.15, § 11.3, § 12.2 item 27),
> Apple's guideline 1.2, and the dashboard's code and AGENTS.md as they stood that day.
> **Reviewed 2026-12-03**, after D11's build and D13's review, with D09, D10, D12 and D13
> not built, against both repositories (`micro-drama`, `dev`), the live project, D08 and
> D11 as built, D12's and D13's revised pages, and AGENTS.md ("Review prompt D14 against
> the code and AGENTS.md, and revise it"). Checked then: none of this page's routes,
> actions or files exists; D08's five admin functions are live, with
> `admin_resolve_report()` as replaced by `20261202204141_drama_comment_log_wording.sql`;
> comments are off and the word list is empty; `MessageSquareWarning` is in the installed
> lucide-react 1.46.0. Findings that changed the page:
> - **Step 1's questions are answered** (Part A), from D08's migration: the agent checks
>   they still hold rather than working them out again.
> - **Keep makes a hidden comment visible again,** and Restore also closes its open reports
>   as kept, so Restore on a hidden comment is a Keep. A suspension is never shortened by a
>   new one, and a lift changes no comment. Each decision, restore and lift writes its own
>   `activity_log` row, naming no viewer and holding no text.
> - **A comment hidden by reports is in both lists,** Waiting (its reports are open) and
>   Hidden; the hidden and removed lists hold at most 200 each; one viewer's comments come
>   20 at a time, newest first, with a cursor.
> - **The filter matches whole words and phrases, in any case,** never parts of words; it
>   ignores zero-width characters and extra spaces, checks names as well as comments, and
>   never re-checks a comment already posted. The helper lines now say so.
> - **The walkthrough's posts would have been refused:** a comment needs a comment name
>   first (`name_needed`), and the same text twice within an hour is `filtered`, so the
>   rate-limit posts differ.
> - **A decision can meet a changed comment:** another admin's decision first
>   (`already_resolved`), or the author's delete, which takes its reports with it
>   (`unavailable`). Each has its words.
> - **The lists scroll the page,** not a bounded card: the dashboard's rule is never an
>   inner scroll on a screen whose content is one list. The three lists are views of one
>   screen, chosen by a segmented control, so each view is one list.
> - **The generated types mark nullable columns non-null** (D08's note): the queue's
>   `report_id`, `reported_at`, `decided_at`, `author_name` and `suspended_until`, and the
>   viewer list's `display_name` and `suspended_until`. An ended suspension still has a
>   date: only a future one counts.
> - **Home counts comments, not reports:** the queue is one row per comment.
> - **D12 isn't needed but for Home's card,** and D13's review lets D13 go before D12: if
>   D12 isn't built, D14 makes the card with its one line (a call). The test episode comes
>   from a scripted test series, as D13's walkthrough does.
> - **The throwaways sign in as D11's did** (an unguessable `example.com` address and a
>   sign-in ticket), never with a `+clerk_test` address and its fixed code: the live
>   dashboard runs on the same Clerk instance.
> - **A check violation on `app_config` carries the whole row,** word list included, in
>   the error's `details`: nothing logs it.
> - **Publishing was never said:** Part F, as D11's.
> - Smaller: times are formatted in the browser after mount, as D12's are; turning
>   comments on with an empty word list warns (a call); the activity entries for the
>   comment settings are one per part changed.
>
> Next: "Implement prompt D14."
>
> **Kind: new build work,** in the dashboard repository only: one screen, the comment
> settings on App settings, and one line on Home. No migration, nothing in the app.
>
> **Why here.** Comments are user-generated content. Apple 1.2 asks for "a mechanism to
> report offensive content and timely responses", and the app tells every reporter "We
> review every report within 24 hours" (design § 10.15). D08 built the reports and the
> admin functions, but no person can see a report yet. This comes before the app's
> comments (D23), so the queue exists before the first real report can arrive.
>
> **The calls the owner may flip:**
> - **D14 can go before D12,** as D13 can. If D12 hasn't built Home's "Series: needs
>   attention" card, D14 makes it with its one line, and D12 adds its four kinds to it
>   (D12 reads "D14 as built"). *(Flip: wait for D12.)*
> - **Keep takes one click; Remove and "Remove and suspend" ask first,** showing the
>   comment. *(Flip: every decision asks first.)*
> - **Suspensions last 1, 7 or 30 days** (*proposed*: § 14.2 says only "for a chosen
>   time"; D08 takes 1 to 365). Nothing longer in v1: a serious case is handled under the
>   Terms, outside the queue. *(Flip: other lengths.)*
> - **The comment settings live on App settings,** as § 14.2 says. Moderation shows whether
>   comments are on, with a link there. *(Flip: the switch on Moderation too.)*
> - **Turning comments on with an empty word list warns, and allows it** (the walkthrough
>   needs that). *(Flip: refuse it.)*
> - **Home marks a wait longer than the app's promise:** an "Over 24 hours" pill when the
>   oldest open report is older than 24 hours. *(Flip: the age alone.)*
> - **The word list is the owner's; the agent drafts a starter list** (decided by the owner
>   on 2026-12-02): in a scratch file outside both repositories, its full path given to the
>   owner, never committed, logged or in chat, for the owner to edit, approve and paste into
>   the editor themselves. The agent never types a real word into it; the walkthrough uses
>   one nonsense test word and removes it.
> - **A decision can be undone** (decided by the owner on 2026-12-02): Restore on a hidden
>   or removed comment, and Lift suspension on a suspended viewer, each on its own.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D13 is done:** App settings is one form with `updateAppConfig`
   (`app/actions/app-config.ts`), its read and the menu's new items; read "D13 as built"
   for their final names.
2. **D08 is as built** (AGENTS.md, "D08 as built"). If a migration after
   `20261202204141_drama_comment_log_wording.sql` touches the comment tables, their
   functions or `app_config`'s comment columns, read it: the migrations win over this page,
   and the report says where. A missing function is a schema change, which belongs to
   D08, not here.
3. **D12** is done, or the owner keeps the first call (Home's card is then D14's).
4. **The dashboard** is on `dev` with a clean tree; `npm run typecheck`, `npm run lint` and
   `npm run build` pass; port 3000 is free. Another session may be building there: agree
   on the shared files (`sidebar-nav.tsx`, `page.tsx`, `app-config.ts`, the dashboard's
   AGENTS.md) before editing them.
5. **The owner says yes** to the walkthrough's throwaway accounts on Clerk's development
   instance (one admin, four viewers), its scripted test series, published for a few
   minutes, and comments switched on for those minutes (Checks).

If any is false, say which and stop.

**Owner tasks for this prompt** (none blocks the build):
1. **Check Moderation every day** once comments are on: that is the owner (decided on
   2026-12-02; D34; architecture § 17, stage 6).
2. **Fill in the word list,** in App settings → Comments, once this is built, from the
   agent's starter list as you edited it (architecture § 18.2: "approve the filter's word
   list"). D34 doesn't turn comments on while it is empty.
3. **Publishing** (Part F) — *optional, after your walkthrough:* say whether Moderation
   goes to talebrim.com now.

## Part A — what D08 built (check it still holds)

1. Confirm each fact against the migrations and `src/types/database.ts`. A difference that
   changes a step stops the build and goes in the report; write no SQL here. Every admin
   function answers 42501 to anyone but an admin (`is_admin()`).
   - **`admin_moderation_queue(p_status)`**, one row per comment: `open` (comments with an
     open report, oldest report first, no limit), `hidden` or `removed` (that status,
     newest decision first, at most 200); another status is 22023. Columns: `comment_id`,
     `body`, `status`, `created_at`, `episode_id`, `episode_number`, `series_id`,
     `series_title`, `reports` and `reasons` (the open reports: their count, and a JSON
     object of counts by reason), `report_id` and `reported_at` (the oldest open report),
     `decided_at` (a removed comment's last decision, a hidden one's newest report),
     `author_name`, `author_id` (the Clerk id) and `suspended_until`. A comment hidden by
     reports is in `open` and `hidden` alike. It reads the base tables, so a series taken
     down still shows.
   - **`admin_viewer_comments(p_user_id, p_cursor, p_limit)`:** one viewer's comments in
     every status, newest first, 20 by default (1 to 50), with `cursor` for the next page;
     columns `comment_id`, `body`, `status`, `created_at`, `episode_id`, `episode_number`,
     `series_id`, `series_title`, `like_count`, `report_count`, `display_name`,
     `suspended_until`, `cursor`. An id that isn't `^user_[A-Za-z0-9]+$`, or an unknown
     cursor, is 22023.
   - **`admin_resolve_report(p_report_id, p_action, p_suspend_days)`:** `keep`, `remove`
     or `remove_and_suspend` (1 to 365 days; else 22023). Under the comment's lock, one
     decision settles **every** open report of the comment: `keep` makes it `visible`
     (a hidden one too) and marks them `kept`; the other two make it `removed`, and
     `remove_and_suspend` sets the author's `suspended_until` to the later of the current
     one and now plus the days. Answers `resolved`, `already_resolved` (decided already) or
     `unavailable` (no such report: the author deleted the comment, and its reports with
     it). One `activity_log` row: "{series}, episode {n} — comment kept", "… removed", or
     "… removed, its author suspended from commenting for 7 days" ("1 day"), with the
     series and episode ids.
   - **`admin_restore_comment(p_comment_id)`:** a hidden or removed comment becomes
     `visible`, and its open reports `kept`; never ends a suspension. Answers `restored`,
     `already_visible` or `unavailable`; logs "{series}, episode {n} — comment restored".
   - **`admin_lift_suspension(p_user_id)`:** ends a suspension still running; touches no
     comment. Answers `lifted` or `not_suspended`; 22023 for a malformed id; logs "A
     viewer's suspension from commenting was lifted".
   - **Comment statuses** are `visible`, `hidden` and `removed`. An author can delete only
     their own visible comment, which goes with its replies and reports. Report reasons
     are `spam`, `harassment`, `sexual`, `spoiler` and `other`; one report per viewer per
     comment, never their own; a comment hides itself when its open reports reach
     `comment_auto_hide_reports`, at the report that reaches it.
   - **`app_config`'s comment columns:** `comments_enabled` (false),
     `comment_auto_hide_reports` (3, above 0), `comment_limit_per_minute` (5, above 0),
     `comment_limit_per_day` (60, above 0), `comment_blocked_words` (`text[]`, empty; no
     null or empty entry).
     `reader_config()` carries only `comments_enabled`.
   - **The filter** (`comment_text_refused()`), for comments and names: it reads the text
     without zero-width characters, with runs of spaces as one; a blocked entry matches
     whole, in any case, bounded by the text's ends or a character that isn't a letter or
     digit, so "ass" never blocks "class"; each entry is escaped, so the list can't inject
     a pattern. Links are refused, names posing as Talebrim or its staff or holding an @
     are refused without being listed, and a comment repeating the author's own within an
     hour is refused. A change reaches the next post; nothing posted is checked again.
     The limits come before the filter.

## Part B — reads and actions

2. **Reads,** beside D13's (*proposed:* `getModerationQueue()`, `getModeratedComments()`,
   which merges `hidden` and `removed` by `decided_at`, `getViewerComments(userId,
   cursor)`, and `getReportsWaiting()` for Home: the number of comments waiting and the
   oldest open report's time). All run as the signed-in admin through `serverSupabase()`,
   in `withRetry()`, never with the service-role key: anon and viewers hold no rights on
   the comment tables, and admins reach them only through these functions (§ 9.10). The
   nullable columns (Part A) are typed nullable where they are mapped.
3. **Server actions** in `src/app/actions/moderation.ts` (*proposed*; § 14.4 names no file
   for Moderation), each after `requireAdmin()` and a `.strict()` zod check:
   `resolveReport({ reportId, action, suspendDays })` (`suspendDays` only with "remove and
   suspend", and only 1, 7 or 30) calls `admin_resolve_report()`; `restoreComment({
   commentId })` calls `admin_restore_comment()`; `liftSuspension({ userId })` calls
   `admin_lift_suspension()`. Each calls its function and nothing else, logs nothing (the
   functions do), turns every answer into words (step 4), and revalidates `/moderation`
   and `/`.

## Part C — Moderation

4. **The screen** (*proposed* route `/moderation`,
   `src/app/(dashboard)/moderation/page.tsx`): title "Moderation", with a status line under
   it: "Comments are on" or "Comments are off", and "Change in App settings" as a link. A
   segmented control picks the view, kept in the address so a reload or a link keeps it
   (*proposed* `?view=hidden`, `?viewer=<id>`): "Waiting", "Hidden and removed" and "By
   viewer". Each view is one list, and the page scrolls it. The screen has no ember
   button: every decision belongs to one row. Times are formatted in the browser after
   mount (the server renders in UTC).
   - **Waiting,** oldest report first (§ 14.2). One row per comment:
     - its text as plain text, wrapped in full (React escapes it; never render HTML);
     - the author's comment name ("No name" when there is none), and their Clerk id in
       mono, linking to their "By viewer" list; "Suspended until {date}" when a suspension
       is still running;
     - the series and episode ("{series}, episode 7"), linking to that series' editor (its
       Episodes table once D12 is built);
     - the reasons with their counts, in the app's words (design § 10.15): `spam` Spam,
       `harassment` Harassment or hate, `sexual` Sexual content, `spoiler` Spoiler,
       `other` Something else;
     - how many viewers reported it, and how long ago the first did;
     - a labelled pill: "Visible", or "Hidden" when reports reached the threshold;
     - three actions: "Keep" (outlined), "Remove" (outlined destructive, with a confirm
       that shows the comment) and "Remove and suspend" (outlined destructive, a dialog
       with 1, 7 or 30 days, saying "A longer suspension they already have stays."). Both
       confirms say the comment can be restored from "Hidden and removed".

     After a decision the row leaves the list, with a toast in the past tense ("Comment
     kept.", "Comment removed.", "Comment removed. Its author can't comment for 7 days.").
     `already_resolved` says "Another decision was made on this comment first." and
     `unavailable` "Its author deleted this comment."; both refresh the list.
   - **Hidden and removed:** newest decision first; the text, the episode, a "Hidden" or
     "Removed" pill, the date and "Restore" (outlined, one click, like Keep). The comment is
     visible again, its open reports are closed, and the row leaves ("Comment restored.");
     its author's suspension, if any, stays, and the toast says so. A list of 200 says
     "The newest 200."
   - **By viewer:** a Clerk id field, checked against `^user_[A-Za-z0-9]+$`, listing that
     viewer's comments, newest first, with each one's status, date, likes and reports, and
     "Show more" while a cursor comes back. A running suspension shows "Can't comment until
     {date}" above the list, with "Lift suspension" (outlined, asks first: "Lift the
     suspension? Their comments stay as they are."). An id with no comments says "No
     comments from this viewer."

   States: skeleton rows while loading; "No reports waiting." when the queue is empty;
   "Nothing hidden or removed." for the second view; `QueryErrorCard` with a retry when a
   read fails, never an empty list; a failed decision keeps the row and says why above its
   buttons.

## Part D — App settings → Comments

5. **A card added to D13's form** and to `updateAppConfig`'s schema:
   - **Comments:** a switch. A save that turns it on asks first: "Turn comments on?
     Someone must check Moderation every day: the app tells viewers that every report is
     reviewed within 24 hours." With an empty word list it adds "The blocked-word list is
     empty." (a call). A save that turns it off asks too: "Turn comments off? Viewers won't
     see or post comments until you turn them on again. Nothing is deleted." § 12.6: off,
     the app shows no Comments control and the functions refuse.
   - **Hide a comment after** {n} reports from different viewers (§ 12.6 suggests 3).
     Helper: "Applies from the next report."
   - **Comments per minute** and **comments per day,** for each account (§ 12.6 suggests 5
     and 60). Whole numbers from 1 of at most nine digits.
   - **Blocked words:** a text box, one word or phrase per line. The action trims each
     line, drops empty lines and repeats, and stores the list as `comment_blocked_words`.
     Helper, with the count ("42 words"): "Each line blocks that word or phrase whole, in
     any case: "ass" doesn't block "class". Put plurals and other spellings on their own
     lines. Comments already posted aren't checked again. Names that pose as Talebrim or
     its staff are refused without being listed."
   - **The activity log,** one entry per part that changed, never the words: "Comments
     turned on", "Comments turned off", "Comment settings updated", beside D13's "App
     settings updated" for the rest.

## Part E — Home and the menu

6. **Home** (`src/app/(dashboard)/page.tsx`): one row in D12's "Series: needs attention"
   card while any comment waits: "{n} reported comments waiting", "oldest {age}" ("5 h",
   "2 d"), and a destructive "Over 24 hours" pill when the oldest is older than that. It
   opens `/moderation`. Its read runs beside the card's others, in `withRetry`, with D12's
   rules: a failed read shows its own `QueryErrorCard`, and "Nothing needs attention"
   shows only when every read succeeded. **If D12 isn't built** (the first call): D14 adds
   that card, first on Home, with this row alone, in D12's words and at 304px, as Needs
   attention is; "Nothing needs attention" when no comment waits.
7. **Menu:** "Moderation" after Viewer support (D13's order), with `MessageSquareWarning`
   from `lucide-react`. No count badge on it; Home carries the count.
8. **Copy for the owner:** every new user-facing string goes in the report.

## Part F — publishing (only when the owner asks)

As D11's Part D and D13's Part G: after the owner's walkthrough and their yes, commit, push
`dev`, fast-forward `main` to `dev` and push it (a fast-forward only: if `main` has moved,
stop and ask), having listed for the owner what else `main` gains (`git diff --stat
origin/main...dev -- src`). Then, live: `/moderation` signed out redirects to the sign-in
(307), and the owner opens it signed in. Without the yes, `main` doesn't move.

## Checks

9. `npm run typecheck`, `npm run lint` (0 errors; its known warnings) and `npm run build`.
   Nothing here changes the schema: both type generators still match the committed files,
   and `drama_comments` (569) passes live, before and after.
10. **The throwaways,** as D11's walkthrough made its admin: Clerk's Backend API on the
    development instance (check it is that one); unguessable `example.com` addresses,
    written down nowhere; an admin (`public_metadata.role` `admin`), an author and three
    reporters. Whoever signs in to the dashboard does so through a short-lived sign-in
    token with Clerk's `ticket` strategy, its link never printed (the dev server's log goes
    to a file, with `__clerk_ticket` filtered out before reading it). The viewers call
    over HTTP with session tokens minted through the Backend API.
11. **The scripted test series** (the project's secret key, read in-process in a scratch
    script outside both repositories, never printed; as D13's walkthrough does): a
    published series with a free episode 1 holding a `ready` test video row and
    `publish_at` now.
12. **Admins only:** a throwaway viewer lands on `/not-authorised` at `/moderation`, and
    the five moderation functions called over HTTP with its token are refused (42501 in
    the body).
13. **The walkthrough.** The viewers call D08's functions over HTTP as the app will
    (`set_display_name()`, `post_comment()`, `report_comment()`, `comments_feed()`); the
    admin uses the dashboard in headless Edge at 1440 × 1024 on `npm run dev`, driven
    through DevTools by a scratch script. The agent reads every screenshot, the page text,
    and the database (read-only, `npx supabase db query --linked`). It first saves the
    comment settings, and puts them back at the end.
    - **The switch:** off, `post_comment()` answers `comments_off`; turned on in App
      settings (both confirms shown, the empty-list warning among them), the author sets a
      comment name and posts comments A and B under episode 1.
    - **One report:** a reporter reports B. Moderation shows B with one report and
      "Visible"; Home shows "1 reported comment waiting" with its age.
    - **The threshold:** the three reporters report A. A is "Hidden" and in both lists, and
      `comments_feed()` called as a guest no longer returns it.
    - **Keep:** on B. B is visible, its report closed, and `activity_log` has one row.
    - **Remove and suspend:** on A, for 1 day. A is removed, every open report on A is
      closed, `commenters.suspended_until` is about a day away, the author's next
      `post_comment()` answers `suspended`, and A shows under "Hidden and removed".
    - **A second decision:** the same report decided again from a stale page answers
      `already_resolved`, with its words.
    - **Undo:** Restore on A. A is visible, and the author is still `suspended`. Lift
      suspension, from "By viewer": the author posts again. `activity_log` has one row for
      each, with no viewer's id.
    - **By viewer:** the author's Clerk id lists A, B and the new comment with their
      statuses; a malformed id is refused at the field.
    - **The filter,** from a reporter's account with a comment name: a nonsense test word
      added to the list makes `post_comment()` answer `filtered`; with the word removed,
      the same text posts.
    - **The limit,** from the same account: with comments per minute set to 2, the third
      quick post (each text different) answers `rate_limited`.
    - **States:** loading; the empty queue; a failed read (the dev server started once with
      an unreachable Supabase address, then restarted as it was); a failed decision.
    - **The rest still works:** App settings' other cards save as before, and Home's other
      cards render.
14. **Clean up, in this order:** the comment settings back to the saved ones (comments off
    unless the owner says otherwise) and compared; the four viewers through
    `delete-account`, after which their comments, reports and comment names are gone
    (§ 10.7) and the queue is empty; the test series, its episode and video; the activity
    entries the throwaway admin wrote and the functions wrote for it, by its id, with the
    project's secret key (admins can't delete them); the admin in Clerk (404 afterwards).
    Then nothing of the walkthrough remains, and the test word is in no file.

## Record it

- **The app's AGENTS.md:** a Decisions entry, "D14 as built": the route, the actions, the
  calls as the owner left them, anything in Part A that differed, whether Home's card was
  D14's or D12's, the copy for review, what the walkthrough saw, and whether it was
  published.
- **The dashboard's AGENTS.md:** Moderation in its Screen Inventory, the Comments card on
  App settings, the Home row; Layout's sidebar line; a bullet in "The micro-drama
  conversion", as D11's.
- **The report** ends with § Owner reminders' open items, one line each: who checks
  Moderation every day, and the word list, are among them. Commit only if the owner asks,
  with Conventional Commits subjects.

Do not:
- read or write the comment tables directly, or with the service-role key: only the
  moderation functions.
- log a decision twice, or write the blocked words into the activity log, a log, the
  report or chat; never log an `app_config` error's `details`, which hold the whole row.
- type real words into the word list, or leave the test word in it.
- render a comment as HTML, or shorten it so a decision is made on part of it.
- add an email or push to the moderator: Home's row and the daily check are the plan
  (architecture § 12.6).
- leave comments switched on after the walkthrough unless the owner asks: D34 turns them
  on once a moderator is named (§ 17, stage 6).
- give a throwaway a `+clerk_test` address, print a sign-in ticket, or leave a throwaway,
  test row or activity entry behind.
- build the app's comments sheet (D23), D12's other attention rows, or any SQL: a missing
  function goes back to D08.
- push `main` without the owner's yes (Part F).

Sources: architecture § 9.10, § 10.7, § 12.6, § 14.2, § 14.4, § 17 (stage 6), § 18.2,
§ 18.3, § 20; design § 10.15, § 11.3, § 12.2 (item 27); AGENTS.md, Decisions, "D08 as
built" and "D11 as built"; D12's Part F and D13's Part D; the dashboard's migrations
`20261202194354_drama_comments.sql` and `20261202204141_drama_comment_log_wording.sql`;
the dashboard's AGENTS.md (UI Quality Bar; Known implementation defects, "Nested scroll
container"; Debugging Playbooks; A1 Dashboard; "The micro-drama conversion"); its code:
`src/app/(dashboard)/page.tsx`, `src/app/actions/activity.ts`, `src/lib/queries.ts`,
`src/lib/db-errors.ts`, `src/components/shell/`; Apple App Review Guidelines 1.2,
https://developer.apple.com/app-store/review/guidelines/#user-generated-content ;
Google Play's user-generated content policy,
https://support.google.com/googleplay/android-developer/answer/9876937 .
