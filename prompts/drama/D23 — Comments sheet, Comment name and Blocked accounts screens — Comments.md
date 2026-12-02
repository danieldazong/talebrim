Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D23 — App: comments

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 3.3, § 5.3, § 8.2, § 8.3, § 8.5, § 8.6,
> § 9.10, § 12.2, § 12.6, § 13.1, § 13.2, § 15.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 3.1, § 9,
> § 10.12, § 10.13, § 10.15, § 11.3, § 12 items 20 and 27, § 13, § 16), and the code on the
> `ios` branch that day. Testing order: iPhone first, Android in D32a (the owner,
> 2026-12-02). Review it against the code and AGENTS.md before building ("Review prompt D23
> against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work.** The Comments sheet with its composer and menus, the Comment name
> and Blocked accounts screens with their Profile rows, and the Community guidelines link. It
> replaces D19's `TODO(comments)`. The server side is D08's.
>
> **Why here.** Comments is the rail's last unwired control. Comments are user-generated
> content, so Apple 1.2 and Google's policy apply from the first one: a filter, Report,
> Block and published contact details (§ 12.6). The moderation queue (D14) and the guidelines
> page (D15) exist to receive what this page sends.
>
> **The calls the owner may flip:**
> - **"Copy text" uses `expo-clipboard`,** approved by the owner on 2026-12-02 and
>   installed by D18, so it is already in the iPhone's development build. A keyboard
>   library, if steps 13 and 14 find one needed, still needs its own yes and a new build.
> - **The keyboard: what is installed first,** the iOS sheet's own resize and React Native's
>   `KeyboardAvoidingView`; `react-native-keyboard-controller` only if that fails on a
>   phone, with the owner's yes and a new build (design § 16). *(Flip: ask for the library
>   now.)*
> - **Report is a submenu of the comment's menu,** with the five reasons, so a comment's
>   options stay one menu and never a second sheet (design § 12 item 20). *(Flip: an alert
>   listing the reasons, which Android caps at three buttons.)*
> - **"Thanks. We review every report within 24 hours." takes the reported comment's place**
>   for this visit, and is said aloud: no toast (*proposed* placement). *(Flip: said aloud
>   only.)*
> - **Deleting a comment asks first,** since its replies go with it (*proposed*; no board
>   draws a confirmation). *(Flip: delete at once.)*
> - **The first comment's name is prefilled from the account** (first name and last
>   initial, design § 10.15); an account with no name, such as an email-code sign-in, starts
>   with an empty field. *(Flip: prefill from the email's first letters.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D22 is done,** and `grep -rn "TODO(comments)" src` finds D19's marker.
2. **D08 is live and typed:** the six tables; `comments_feed`, `comment_replies`,
   `post_comment`, `set_comment_like`, `delete_comment`, `report_comment`, `block_viewer`,
   `unblock_viewer`, `blocked_viewers`, `set_display_name` and `commenter_status`;
   `comment_count` in `episodes_catalog`; the comment settings in `app_config`; and
   **`reader_config()` returning `comments_enabled`.** Without the last, the app can't hide
   the control: stop and report it for D08.
3. **D14's moderation queue works** (a report from the phone must arrive there), and **D15
   has drafted the Community guidelines page:** record its path.
4. **Comments are on in the development database** (owner task 1).
5. **Two accounts:** the owner's and reader B (`docs/AGENTS-READER-V1.md`, Decisions —
   2026-09-28, "Audio storage policy").
6. **The iPhone can run it:** Expo Go (`npx expo start --go`) or D18's development build.

If any is false, say which and stop.

## Owner tasks for this prompt, one dashboard at a time

**1 · The dashboard** (talebrim.com → App settings, D13 and D14) — *a minute.* Turn
comments on for testing; leave the limits at their suggested values (5 a minute, 60 a day);
add nothing to the word list (a link proves the filter: links are refused, § 12.6). For
release they stay off until a daily moderator is named (§ 12.6; Owner reminders).

**2 · A keyboard library, only if needed** — `expo-clipboard` is already in D18's build
(approved 2026-12-02). Only if what is installed fails (steps 13 and 14):
`react-native-keyboard-controller`, with the owner's yes. It is native: one new development build carries it
(`npx expo install`, the lock rewritten with npm 11.12.1, then EAS; AGENTS.md § Standing
lessons).

## Steps

### Part A — the rules, pure and tested first

1. **`src/lib/comments/rules.ts`** (architecture § 8.3), each name *proposed*:
   - `commentsState(...)`: loading, empty, ready, failed, offline, locked or off;
   - the count: D19's format for likes ("86", "1.2K", "12K", "1.2M", the exact number spoken;
     never a second one), and "Comments" at 0 (§ 12.2);
   - `commentAge(createdAt, now)`: "Just now", "5 min", "2 h", "3 d", then the date; spoken
     "2 hours ago"; a time ahead of the phone's clock reads "Just now" (the forms beyond the
     design's "2 h" are *proposed*);
   - `commentMenu(comment, { canCopy })`: someone else's comment, Copy text, Report comment
     (the five reasons) and Block {name}; one's own, Copy text and Delete comment (design
     § 10.15); no Copy text without a clipboard;
   - a parser for every function's answer, read as untrusted data: `posted` (with its row),
     `filtered`, `rate_limited`, `suspended`, `locked`, `unavailable`; anything else is a
     failure;
   - `defaultCommentName(first, last)`: "Ada O."; empty without a first name;
     `validCommentName(name)`: 2 to 24 characters after trimming (the server's filter still
     decides);
   - the reasons: `spam` "Spam", `harassment` "Harassment or hate", `sexual` "Sexual
     content", `spoiler` "Spoiler", `other` "Something else";
   - `refusalLine(reason)`: `filtered`, "That comment can't be posted. Please keep it kind."
     (design § 11.3); `rate_limited`, "You've posted a lot just now. Try again in a few
     minutes."; `suspended`, "You can't comment until {date}."; `locked`, "Comments open with
     the episode."; `unavailable`, "Comments are off right now." (the last four *proposed*).
2. **Tests,** `src/lib/comments/__tests__/rules.test.ts` (*proposed*): every branch, and
   that nothing the rules pass on holds a user id. Break each rule once: a test fails.

### Part B — data

3. **`src/lib/queries/comments.ts`** (*proposed*, like its names):
   `commentsFeedOptions(viewer, episodeId, sort)`, an infinite query on
   `comments_feed(p_episode_id, p_sort, p_cursor, p_limit)`, 20 at a time with the cursor as
   D08 returns it; `commentRepliesOptions(viewer, commentId)` on
   `comment_replies`; `commenterStatusOptions(userId)` on `commenter_status()`; and one call
   each for the other functions. Keys under a `comments` root (*proposed*), keyed by the
   account or `guest`, since the feed differs per viewer; the root joins `NEVER_PERSISTED`
   in `src/lib/query-client.ts` (§ 8.5: fetched again each time the sheet opens). After any
   change, invalidate that episode's comments; after a post or a delete, also the episode's
   catalogue row, so the rail's count follows.

### Part C — the Comments sheet

4. **The route** `src/app/comments/[episodeId].tsx` (§ 8.2): a native form sheet,
   `sheetAllowedDetents: [0.72, 1]`, the grabber, `raised` content and D20's Sheet close
   button. D20's focus rule pauses the episode beneath; check it plays on from the same
   frame.
5. **The header:** "Comments" (Title 3) with the real count beside it (none at 0); a "Top"
   button opening a native menu (`MenuView` from `@expo/ui/community/menu`, as D20's More):
   Top and Newest; under them "{series}, episode 7". When the count and the button no longer
   fit beside the title at large text, they move under it.
6. **Rows** (design § 9, Comment row): a 36 pt initials disc (`bg`, `champagne` initials,
   never a photo); the name (Footnote 600, `muted`) and the age; the text (Subheadline,
   `body`); "Reply" and More; at the right, the heart over its count, `blush` and `body` once
   liked. "View 3 replies" opens them in place, indented, one level deep. A screen reader
   hears one element ("Amara N., 2 hours ago: {text}. 41 likes, 3 replies"), with Like,
   Reply, Report and Block (or Delete) and Copy as its actions.
7. **Liking a comment:** the heart changes at the tap; `set_comment_like()`; a refusal puts
   it back and says aloud "Couldn't like this comment" (*proposed*). `comment_liked` on a like. A
   guest gets `requireAccount("comment")`, here and at every write below.
8. **The composer** (design § 9): pinned to the sheet's bottom edge; the viewer's initials
   (32); a 44 pt `bg` capsule field, plain text, at most 500 characters, whose placeholder is
   "Comment as {name}" ("Add a comment" while no name is known, *proposed*; "You're offline"
   offline); a 36 pt send button, `muted` 25% while empty, `ember` with an `ink` arrow once
   there is text (the sheet's one ember action), a spinner while sending. Nothing shows as
   posted until `post_comment()` answers `posted` (§ 5.3); then it appears at the top, or
   under its parent, and the field clears. A refusal keeps the text and shows its line above
   the field, said aloud (`useAnnounce()`). "Reply" puts the composer in reply mode,
   "Replying to {name}", with a way out (*proposed*). Send `comment_posted` or
   `comment_refused` (`episode_id`, `is_reply`, and `reason` for `filtered`, `rate_limited`
   and `suspended` only); never the text (§ 13.1).
9. **The first comment** (design § 10.15): with no name in `commenter_status()`, Send first
   shows a name step inside the sheet, never a second sheet: the field prefilled with
   `defaultCommentName()` from the Clerk account, the line "Other viewers see this name. You
   can change it in Profile.", and Save → `set_display_name()`; a refusal says "That name
   can't be used. Please choose another." (*proposed*). Then the comment posts.
10. **More** (`MenuView`): Copy text (call 1). Report comment, a submenu of the five reasons
    → `report_comment()`: the comment leaves the list at once, the thanks line takes its
    place for this visit, `comment_reported` with the reason. Block {name}:
    `confirmDestructive()` (`src/lib/confirm.ts`) with "Block Amara N.?" / "You won't see
    their comments anymore." and "Block" → `block_viewer(p_comment_id)`: the server finds the
    author, and the app never holds their id; that comment leaves at once and the feed
    refetches, which drops the author's others; `viewer_blocked`. Delete comment, one's own:
    `confirmDestructive()` with "Delete this comment?" / "Its replies are deleted too." and
    "Delete" (*proposed*) → `delete_comment()`.
11. **Suspended:** the composer gives way to `refusalLine("suspended")` with the end date
    from `commenter_status()`.
12. **States** (design § 10.15): loading, six skeleton rows under the real header; none yet,
    a `muted` text-bubble symbol, "No comments yet", "Be the first to say what you think.",
    the composer ready; failed, one line and "Try again"; offline, what is loaded stays and
    the placeholder reads "You're offline"; locked (reached by a link: D20 draws no rail on a
    locked page) and off, one line each. No motion beyond the sheet's own; a like changes the
    heart with no burst. Text grows to 200% and rows with it.

### Part D — the keyboard

13. **Try what is installed** (§ 12.6, design § 16): on iOS the form sheet grows to its full
    detent when the keyboard rises (react-native-screens resizes it, `src/types.tsx`); add
    `KeyboardAvoidingView`, as `src/app/support.tsx` uses it, only where the field is still
    covered. Check on the iPhone at both detents, with a reply and at the largest text size.
14. **If the composer is covered, jumps, or the sheet fights the keyboard,** stop and ask the
    owner for `react-native-keyboard-controller` (`KeyboardProvider` at the root, its sticky
    view around the composer): native, so a new development build, and check whether Expo Go
    carries it. Report what was tried and what happened, on each phone available.

### Part E — the rail, Profile and the guidelines

15. **The rail's Comments** (D19's `TODO(comments)`): opens the sheet for the episode on
    screen, with `comments_opened` (`series_id`, `episode_id`, `count`); its tag is the real
    `comment_count` from 1 up, and "Comments" before (§ 12.2). With `comments_enabled` off
    the control isn't drawn at all and the rail closes up (design § 10.15). Guests open it
    and read (§ 15.2).
16. **Two screens** (*proposed* routes: § 8.2 lists none): `src/app/comment-name.tsx`, the
    current name in a field, "Other viewers see this name.", and an ember Save →
    `set_display_name()`, with step 9's refusal line; `src/app/blocked-accounts.tsx`,
    `blocked_viewers()` as rows (initials, the name, an "Unblock" text button →
    `unblock_viewer(p_block_id)`, said aloud "{name} unblocked" (*proposed*)), empty "You
    haven't blocked anyone." (*proposed*), and the four states.
17. **Profile** (as D16–D22 left it; D25 rebuilds it and keeps these): signed in only,
    "Comment name" (its second line the name, or "Not set", *proposed*) and "Blocked
    accounts"; for everyone, "Community guidelines", opening talebrim.com's page, whose URL
    joins `src/constants/legal.ts` with D15's path (*proposed*
    `https://talebrim.com/community-guidelines`). Until D34 publishes the pages, the link
    opens a 404, as Terms once did: say so in the report.

## Checks

- `npm run typecheck`, `npm run lint`, `npm test` (the Pressable guards included); `grep -rn
  "TODO(comments)" src` finds nothing; export the iOS bundle, then the Android one: Android
  must keep building.
- **Read over Metro, on the iPhone:** no comments key in the stored cache after a restart;
  no user id in any comment object the app holds.
- **The server, read only** (counts only): the report in `comment_reports` and in the
  dashboard's queue; the block's row; a deleted comment gone.
- **Apple 1.2** (design § 12, item 27): the filter (a link refused), Report, Block and the
  guidelines page with the support address, each seen working; list them in the report.
- **Originality** (design § 13, "Comments"): no banner across the top, initials only, one
  heart, the name written in the composer, Report and Block one tap away; no DramaBox words.

## iOS checklist (must pass: the owner's iPhone)

Every step runs in Expo Go or on the development build; with `expo-clipboard` or the
keyboard library added, the steps that use them run on a build made after it.
1. The rail's Comments: the sheet opens at about 72% over the paused episode; closing it
   plays on from the same frame.
2. As a guest: comments read; Like, Reply and the composer open the sign-in sheet with the
   comment reason.
3. Signed in, the first comment asks for the name, prefilled; it shows only once the server
   answers; the rail's count goes up.
4. The keyboard: the composer stays above it at both heights, while replying and at the
   largest text size.
5. A comment with a link is refused, the text kept, the line said aloud.
6. Six comments in a minute: the sixth gets the rate line.
7. Like and unlike; Top and Newest; "View replies".
8. As reader B, report the owner's comment: it leaves, the thanks line shows, and the
   dashboard's queue lists it.
9. As reader B, block the owner: after the confirmation, the owner's comments are gone on
   every episode; Profile → Blocked accounts → Unblock brings them back.
10. Delete your own comment that has a reply: both go after the confirmation.
11. Comments off in the dashboard: after a refresh, the rail has no Comments control.
12. Offline: loaded comments stay; the placeholder reads "You're offline".
13. VoiceOver: a comment is one element with its actions; both menus are reachable.

## Android checklist (run in D32a, the Android pass)

Steps 1, 3, 4, 8, 9 and 13 on the itel with TalkBack. The keyboard over a Material bottom
sheet is the risk to watch; the menus are Compose's dropdowns.

## Record it

A Decisions entry, "D23 as built": the libraries asked for and the answers, what the keyboard
needed on each phone, the guidelines URL, the Apple 1.2 items seen working, what was and
wasn't seen on the iPhone, and the copy for the owner (the refusal lines, "Add a comment",
"Replying to {name}", the delete confirmation, "Not set", "You haven't blocked anyone.",
"{name} unblocked", the ages). Commit only if the owner asks. End the report with § Owner
reminders' open items, one line each; the daily moderator and the word list among them.

Do not:
- write a comment table directly, or hold, log or send another viewer's id (§ 12.6).
- show a comment as posted before the server says so, or resend a refused one by itself.
- send comment text, names or anything but ids, flags and fixed words to analytics (§ 13.1).
- show a photo, an email or a Clerk id beside a comment.
- open a second sheet for a comment's options, or stack the Comments sheet on another.
- install a library without the owner's yes.
- switch comments on for release, or let the Android bundle stop exporting.

Sources: architecture § 3.2, § 3.3, § 5.3, § 8.2–§ 8.6, § 8.10, § 9.10, § 12.2, § 12.6,
§ 13.1, § 13.2, § 15.2; design § 3.1, § 7, § 9, § 10.12, § 10.13, § 10.15, § 11.3, § 12, § 13,
§ 16; `node_modules/@expo/ui/src/community/menu/types.tsx` (`MenuView`'s actions and
`subactions`); react-native-screens 4.26.2 (`src/types.tsx`); Apple's App Review Guidelines
1.2, https://developer.apple.com/app-store/review/guidelines/ ; Google Play's user-generated
content policy, https://support.google.com/googleplay/android-developer/answer/9876937 .
