Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D14 — Dashboard: the moderation queue

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 9.10, § 12.6, § 14.2, § 17 stage 6, § 18.2,
> § 18.3, § 20 risk 14), `docs/MICRO-DRAMA-DESIGN.md` (§ 10.15, § 11.3, § 12.2 item 27),
> Apple's guideline 1.2, and the dashboard's code and AGENTS.md as they stood that day.
> Review it against the code and AGENTS.md before building ("Review prompt D14 against
> the code and AGENTS.md, and revise it."), then stop.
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
> - **Keep takes one click; Remove and "Remove and suspend" ask first,** showing the
>   comment. *(Flip: every decision asks first.)*
> - **Suspensions last 1, 7 or 30 days** (*proposed*: § 14.2 says only "for a chosen
>   time"). Nothing longer in v1: a serious case is handled under the Terms, outside the
>   queue. *(Flip: other lengths, or a permanent one.)*
> - **The comment settings live on App settings,** as § 14.2 says. Moderation shows
>   whether comments are on, with a link there. *(Flip: the switch on Moderation too.)*
> - **Home marks a wait longer than the app's promise:** an "Over 24 hours" pill when the
>   oldest open report is older than 24 hours. *(Flip: the age alone.)*
> - **The word list is the owner's; the agent drafts a starter list** (decided by the owner
>   on 2026-12-02): in a scratch file outside both repositories, never committed, logged or
>   in chat, for the owner to edit, approve and paste into the editor themselves. The agent
>   never types a real word into it; the walkthrough uses one nonsense test word and removes
>   it.
> - **A decision can be undone** (decided by the owner on 2026-12-02): Restore on a hidden or
>   removed comment, and Lift suspension on a suspended viewer, each on its own (D08, step
>   8).

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D13 is done:** App settings exists as one form (`updateAppConfig`), and the menu has
   its new items.
2. **D08's migration is live:** the six comment tables, `app_config`'s comment keys
   (`comments_enabled`, `comment_auto_hide_reports`, the two limits and the word list)
   and the admin functions. Read them in `supabase/migrations/` and the regenerated
   `src/types/database.ts`. The dashboard needs six things from D08, each through an
   admin-only function:
   - (a) open reports, oldest first: the comment, its episode, the reasons and how many
     viewers reported it;
   - (b) hidden and removed comments;
   - (c) one viewer's comments, by Clerk id;
   - (d) a decision: keep, remove, or remove and suspend;
   - (e) a hidden or removed comment restored;
   - (f) a suspension lifted.

   § 12.6 names `admin_moderation_queue(p_status)` for (a) and (b),
   `admin_viewer_comments(p_user_id, p_cursor, p_limit)` for (c),
   `admin_resolve_report(p_report_id, p_action, p_suspend_days)` for (d),
   `admin_restore_comment(p_comment_id)` for (e) and `admin_lift_suspension(p_user_id)` for
   (f). A missing function is a schema change, which belongs to D08, not here.
3. **D12's Home attention list exists,** and D12's test series has a free live episode
   to post test comments under.
4. **The owner says yes** to the walkthrough's throwaway accounts on Clerk's development
   instance (one admin, four viewers), all deleted at its end.

If any is false, say which and stop.

**Owner tasks for this prompt** (neither blocks the build):
1. **Check Moderation every day** once comments are on: that is the owner (decided on
   2026-12-02; D34; architecture § 17, stage 6).
2. **Fill in the word list,** in App settings → Comments, once this is built, from the
   agent's starter list as you edited it (architecture § 18.2: "approve the filter's word
   list"). D34 doesn't turn comments on while it is empty.

## Steps

1. **Read D08's functions** and put the answers in the report:
   - each function's parameters and what it returns, including the statuses that
     `p_status` accepts;
   - what one decision does to the other open reports on the same comment (one decision
     should close them all, because the queue shows one row per comment);
   - what Keep does to a comment hidden by reports (visible again?), what a restore and a
     lift each change and leave alone, and whether the functions write `activity_log`
     themselves (§ 12.6 says they do);
   - the comment keys' names, types, checks and defaults (`comments_enabled` is expected
     to start off), and how the filter matches a word: case, whole words or parts of
     words.
2. **Reads,** beside D13's (*proposed:* `getModerationQueue()`, `getModeratedComments()`,
   `getViewerComments()`, and `getReportsWaiting()` for Home: the count and the oldest
   open report's time). All run as the signed-in admin through `serverSupabase()`, never
   with the service-role key: anon and viewers hold no rights on the comment tables, and
   admins reach them only through the moderation functions (§ 9.10).
3. **Server actions** in `src/app/actions/moderation.ts` (new, *proposed*; § 14.4 names
   no file for Moderation): `resolveReport({ reportId, action, suspendDays })` calls
   `admin_resolve_report()` and nothing else, after `requireAdmin()` and a zod check
   (`suspendDays` only with "remove and suspend", and only 1, 7 or 30). If the function
   logs the decision (step 1), the action doesn't: one decision, one activity row. Beside
   it, `restoreComment({ commentId })` calls `admin_restore_comment()` and
   `liftSuspension({ userId })` calls `admin_lift_suspension()` (both *proposed*), guarded
   and checked the same way. Each revalidates `/moderation` and `/`.
4. **Moderation** (new; *proposed* route `/moderation`,
   `src/app/(dashboard)/moderation/page.tsx`), title "Moderation", with a status line
   under it: "Comments are on" or "Comments are off", and "Change in App settings"
   as a link. A segmented control picks the list: "Waiting" or "Hidden and removed".
   - **Waiting,** oldest first (§ 14.2). One row per comment:
     - its text as plain text, wrapped in full (React escapes it; never render HTML);
     - the author's comment name, and their Clerk id in mono if the function returns it
       (the search below finds their other comments by it);
     - the series and episode ("{series}, episode 7"), linking to that series' Episodes
       table (D12);
     - the reasons with their counts, in the app's words (design § 10.15): `spam` Spam,
       `harassment` Harassment or hate, `sexual` Sexual content, `spoiler` Spoiler,
       `other` Something else;
     - how many viewers reported it, and how long ago the first did;
     - a labelled pill: "Visible", or "Hidden" when reports reached the threshold;
     - three actions: "Keep" (outlined), "Remove" (outlined destructive, with a confirm
       that shows the comment) and "Remove and suspend" (outlined destructive, a dialog
       with 1, 7 or 30 days). The confirm says that the comment can be restored from
       "Hidden and removed".

     After a decision the row leaves the list, with a toast in the past tense ("Comment
     removed. Its author can't comment for 7 days.").
   - **Hidden and removed:** newest decision first; the text, the episode, a "Hidden" or
     "Removed" pill, the date and "Restore" (outlined, one click, like Keep). The comment
     is visible again and the row leaves ("Comment restored."); its author's suspension, if
     any, stays, and the toast says so.
   - **Find a viewer's comments:** a Clerk id field, checked against
     `^user_[A-Za-z0-9]+$`, listing that viewer's comments with each one's status, date,
     likes and reports. A suspended viewer shows "Can't comment until {date}" above the
     list, with "Lift suspension" (outlined, asks first); it changes no comment.

   Both lists are bounded cards that scroll inside themselves, as Home's lists do. The
   screen has no ember button: every decision belongs to one row. States: skeleton rows
   while loading; "No reports waiting." when the queue is empty; `QueryErrorCard` with a
   retry when a read fails, never an empty list; a failed decision keeps the row and says
   why above its buttons.
5. **App settings → Comments,** a card added to D13's form and to `updateAppConfig`'s
   schema:
   - **Comments:** a switch. A save that turns it on asks first: "Turn comments on?
     Someone must check Moderation every day: the app tells viewers that every report is
     reviewed within 24 hours." A save that turns it off asks too: "Turn comments off?
     Viewers won't see or post comments until you turn them on again. Nothing is
     deleted." § 12.6: off, the app shows no Comments control and the functions refuse.
   - **Hide a comment after** {n} reports from different viewers (§ 12.6 suggests 3).
   - **Comments per minute** and **comments per day,** for each account (§ 12.6 suggests
     5 and 60).
   - **Blocked words:** a text box, one word or phrase per line. The action trims each
     line, drops empty lines and repeats, and stores the list in D08's format. The helper
     line says how the filter matches, from step 1, and shows the count ("42 words"). It
     also says that names posing as Talebrim or its staff are refused without being listed
     (D08, step 6).

   The activity log says "Comments turned on", "Comments turned off" or "Comment settings
   updated", and never the words themselves.
6. **Home** (`src/app/(dashboard)/page.tsx`): one line in D12's attention list while any
   report waits: "{n} comment reports waiting", "oldest {age}" ("5 h", "2 d"), and a
   destructive "Over 24 hours" pill when the oldest is older than that. It links to
   `/moderation`. With no report waiting, it follows D12's rule for an empty list.
7. **Menu:** "Moderation" in D11's menu, beside D13's items (*proposed* icon:
   `MessageSquareWarning` from `lucide-react`). No count badge on it; Home carries the
   count.
8. **Copy for the owner:** list every new user-facing string in the report.

## Checks

9. `npm run typecheck`, `npm run lint` (0 errors; its known warnings) and `npm run build`.
10. **The throwaways:** five `+clerk_test` addresses with a random suffix, made through
    Clerk's Backend API: an admin (`public_metadata.role` set to `admin`), an author and
    three reporters. They sign in to the dashboard with the code `424242`; for calls over
    HTTP, the viewers' session tokens are minted through the Backend API, as earlier
    proofs did (they live 60 seconds).
11. **Admins only:** a throwaway viewer lands on `/not-authorised` at `/moderation`, and
    the moderation functions called over HTTP with its token are refused.
12. **The walkthrough.** The viewers call D08's functions over HTTP as the app will
    (`post_comment()`, `report_comment()`, `comments_feed()`); the admin uses the
    dashboard in a browser on `npm run dev`. The agent reads each result on screen and
    in the database (read-only `npx supabase db query --linked`). Note the settings
    first, set the threshold to 3 for the test, and put everything back at the end.
    - **The switch:** off, `post_comment()` is refused; turned on in App settings (the
      confirm shows), the author posts comments A and B under the free live episode.
    - **One report:** a reporter reports B. Moderation shows B with one report and
      "Visible"; Home shows "1 comment report waiting" with its age.
    - **The threshold:** the three reporters report A. A is "Hidden", and
      `comments_feed()` called as a guest no longer returns it.
    - **Keep:** on B. B is visible, its report closed, and `activity_log` has one row.
    - **Remove and suspend:** on A, for 1 day. A is removed, every open report on A is
      closed, `commenters.suspended_until` is about a day away, the author's next
      `post_comment()` answers `suspended`, and A shows under "Hidden and removed".
    - **Undo:** Restore on A. A is visible, and the author is still `suspended`. Lift
      suspension, from the search: the author posts again. `activity_log` has one row for
      each, with no viewer's id.
    - **The search:** the author's Clerk id lists A and B with their statuses.
    - **The filter,** from a reporter's account: a nonsense test word added to the list makes `post_comment()` answer `filtered`;
      with the word removed, the same text posts.
    - **The limit,** from the same account: with comments per minute set to 2, the third
      quick post answers `rate_limited`.
    - **States:** loading; the empty queue; a failed read (the Supabase URL broken for
      one load and restored, as the dashboard's prompt 19 did).
13. **Clean up:** the settings back to the owner's values (comments as they were before
    the test, which is off unless the owner says otherwise); the four viewers deleted
    through `delete-account`, after which their comments, reports and comment names are
    gone (§ 10.7) and the queue is empty; the admin deleted in Clerk (404 afterwards).

## Record it

- **AGENTS.md:** a Decisions entry, "D14 as built": the route, the actions, step 1's
  answers about D08's functions, the suspension lengths, and the copy for review.
- **The dashboard's AGENTS.md:** Moderation in its Screen Inventory, the Comments card on
  App settings, and the Home line.
- Commit only if the owner asks. End the report with § Owner reminders' open items, one
  line each: who checks Moderation every day, and the word list, are among them.

Do not:
- read or write the comment tables directly, or with the service-role key: only the
  moderation functions.
- log a decision twice, or write the blocked words into the activity log, the report or
  chat.
- type real words into the word list, or leave the test word in it.
- render a comment as HTML, or shorten it so a decision is made on part of it.
- add an email or push to the moderator: Home's line and the daily check are the plan
  (architecture § 12.6).
- leave comments switched on after the walkthrough unless the owner asks: D34 turns them
  on once a moderator is named (§ 17, stage 6).
- build the app's comments sheet (D23), or any SQL: a missing function goes back to D08.

Sources: architecture § 9.10, § 12.6, § 14.2, § 14.4, § 17 (stage 6), § 18.2, § 18.3,
§ 20; design § 10.15, § 11.3, § 12.2 (item 27); the dashboard's AGENTS.md (UI Quality Bar;
Debugging Playbooks; A1 Dashboard); its code: `src/app/(dashboard)/page.tsx`,
`src/app/actions/activity.ts`, `src/lib/queries.ts`, `src/components/shell/`; Apple App
Review Guidelines 1.2, https://developer.apple.com/app-store/review/guidelines/#user-generated-content ;
Google Play's user-generated content policy,
https://support.google.com/googleplay/android-developer/answer/9876937 .
