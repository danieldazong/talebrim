Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D15 — Dashboard: the public pages

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 0.1, § 10.7, § 11, § 12.6, § 12.7, § 13.1,
> § 14.6, § 15.3, § 17 stages 3 and 6, § 19.5), `docs/MICRO-DRAMA-DESIGN.md` (§ 10.12,
> § 10.13, § 10.15, § 11), the dashboard's public pages as they stood that day, and the
> record of how they were first drafted, reviewed and published
> (`docs/AGENTS-READER-V1.md`, the reader app's AGENTS.md as D02 moved it: Decisions
> 2026-10-01, "Legal pages, support and analytics deletion" and "talebrim.com's pages
> are live"; 2026-10-02, "The pages name Nouvrix LLC" and "Subscriber access on the
> server as built").
> **Reviewed 2026-12-03**, after D11's build and the reviews of D12 to D14, with D09, D10
> and D12 to D14 not built, against both repositories (`micro-drama`, `dev`), the live
> site, D03 to D08 as built, the pages that read this one (D23, D25, D34) and AGENTS.md
> ("Review prompt D15 against the code and AGENTS.md, and revise it"). Checked then:
> `src/data/public-pages.ts` has `UPDATED` "2 October 2026", `SUPPORT_EMAIL`
> `support@nouvrix.com` and `OPERATOR` "Nouvrix LLC", exports none of `p`, `list`,
> `steps`, `email`, `OPERATOR` and `OPERATOR_FULL`, and types `PublicDocument.path` as the
> four live paths; `PUBLIC_PAGES` is Help, Terms, Privacy, Delete account, and the footer
> maps it; https://talebrim.com/privacy answers 200 with "Last updated 2 October 2026";
> `requireAdmin()` sends no session to `/sign-in` and a non-admin to `/not-authorised`,
> and `proxy.ts` guards nothing; Next's guide is
> `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/dynamic-routes.md`;
> the app's `src/constants/legal.ts` holds `terms` and `privacy` only. Findings that
> changed the page:
> - **Nothing here needs D09 to D14,** only their facts, which D03 to D08's records and the
>   reviewed pages give. The video service is Cloudflare by D01's answer 2 until D10 says
>   otherwise (a call).
> - **The analytics and alerts switches are on Profile,** not in Settings: design § 10.12
>   and architecture § 3.2 put every setting but playback and captions on Profile.
>   Architecture § 13.1 and § 15.3 still say "Settings": flagged, and the drafts follow
>   the design (a call).
> - **Crash and error reports were missing** from the Privacy Policy: D18 adds PostHog's
>   crash plugin and D30 the error tracking (§ 13.5).
> - **The daily reward stores the phone's time zone** (`coin_accounts.reward_timezone`,
>   D06), a coarse hint of where a viewer is, beside "no location": the Privacy Policy
>   says so.
> - **What deletion keeps is known now,** not *verify*: `admin_adjust_coins()` writes an
>   activity entry naming the account's Clerk id, with the amount and the admin's reason;
>   moderation's entries name no viewer (D05, D08).
> - **What a refund does,** in D05's words: the coins left from that purchase go, and
>   those already spent become a debt that comes off the balance until coins bought later
>   repay it. Unlocks stay.
> - **The deletion list** is D08's sixteen tables and `delete-account`'s own steps, in
>   viewers' words (step 9).
> - **The non-admin check needs a throwaway,** signed in as D11's walkthrough did.
> - **The email before a significant change** (the owner, 2026-12-02) needs a way to email
>   every account; none exists. For D34 and the owner (step 12).
> - Smaller: comments are plain text with no links, and a name posing as Talebrim or its
>   staff is refused; earned coins are spent soonest-expiring first; bonus coins are bought
>   coins; coin purchases keep the store's transaction id; Help in the app opens the
>   message form; the hand-off adds `communityGuidelines` to the app's `legal.ts` for D23
>   and D25.
>
> **Reviewed again 2026-12-03**, after D13's and D14's builds and the owner's Git rule,
> with D09, D10 and D12 not built ("Review prompt D15 against the code and AGENTS.md, and
> revise it"). Checked again: the public pages' module, the four routes, the footer,
> `requireAdmin()`, `proxy.ts`, Next's guide and the app's `legal.ts` are as above;
> https://talebrim.com/privacy still shows "Last updated 2 October 2026"; no doc has
> changed since the first review. Findings that changed the page:
> - **D13 and D14 are built,** so their records win where they differ: precondition 1 and
>   the first call name D09, D10 and D12 only.
> - **Support can see an account** (D13's Viewer support; architecture § 14.2): by its
>   account ID, never its email, its coins, unlocks and plan, and it can correct the coins
>   with a reason the viewer reads in Wallet's history. The Privacy Policy says so.
> - **Moderators see a reported comment's author** (D14): the comment name and account ID,
>   and every comment that account wrote. The Privacy Policy says so.
> - **A viewer deletes their own comment only while it's visible, and a hidden or removed
>   one stays until the account is deleted,** as the record of the decision (§ 12.6, the
>   owner's call of 2026-12-02; D08's `delete_comment()`, D14's Restore). The Privacy
>   Policy, the guidelines, Help and Delete your account say so.
> - **Earned coins come from the daily reward and tasks** (D06; D13's Reward tasks): Help
>   had left the tasks out, and the Terms name them too.
> - **An older version can be asked to update** (`min_supported_app_version`, § 9.2, set in
>   D13's App settings): the Terms say so.
> - **Commenting has limits a minute and a day** (D14's Comments card): the guidelines say
>   so, with no number.
> - **The owner's Git rule** (AGENTS.md § Committing and pushing to GitHub): once the owner
>   has said yes to the drafts, the report's one Git question is their approval.
> - **The walkthrough's two lessons:** the dev server's log goes to a file, filtered for
>   `__clerk_ticket` before reading (D11), and stopping the server leaves Next's own
>   listener on port 3000, stopped by its command line (D13).
>
> Next: "Implement prompt D15."
>
> **Kind: content, adapted.** Drafts of five pages, one of them new, and an admin-only
> preview to read them in. The live pages don't change.
>
> **Why here.** talebrim.com's pages describe the read-and-listen app. Before the new app
> is submitted, they must describe video, coins, comments and guests (architecture
> § 14.6), and Apple 1.2 asks for published contact details beside the comment rules.
> Stage 3 drafts them, next to the screens they describe (§ 17). D34 publishes them with
> the owner's yes, because until launch they would describe features viewers can't use,
> and the dashboard's rule is that every statement on these pages describes what the app
> does today (its AGENTS.md, Public pages, "Keep them true").
>
> **The calls the owner may flip:**
> - **D15 can go now, before D09, D10 and D12:** it writes text, not code that depends on
>   theirs, and its README row needs only D14, which is built. The video service is named
>   Cloudflare (D01's answer 2); if D10 chooses Mux, D34's check replaces the name.
>   *(Flip: wait for D12.)*
> - **The drafts sit beside the live pages, not over them:** in their own module, read at
>   an admin-only preview (`/drafts/{page}`, *proposed*). `main` can then move for D11 to
>   D14's screens without publishing them. *(Flip: write them into the live pages on
>   `dev` and keep `main` back until D34, which keeps D11 to D14 off talebrim.com too.)*
> - **The new page lives at `/community-guidelines`** (*proposed*: no doc names its
>   path). *(Flip: `/guidelines`.)*
> - **The switches are named where the design puts them:** Profile → Usage analytics and
>   Profile → Notifications (design § 10.12), not "Settings" as architecture § 13.1 and
>   § 15.3 say. *(Flip: Settings, and the design and D25 change with it.)*
> - **"Terms of Service" becomes "Terms of Use",** the words the app's links use (design
>   § 10.6, § 10.12, § 10.13). The path stays `/terms`. **Decided by the owner on
>   2026-12-02.**
> - **Every series is Talebrim's own** (the owner, 2026-12-02: Talebrim creates them all,
>   and only its admins upload them through the dashboard). The Terms say the series
>   belong to Nouvrix LLC, with no "authors and licensors" clause unless the owner later
>   licenses content.
> - **Both stores are named from the start,** because v1 ships on Android and iOS. If iOS
>   isn't ready at launch, D34 removes the App Store lines. *(Flip: Google Play only.)*
> - **No number the owner can change appears on a page.** The wait, the expiry, the
>   ladder, coin amounts, the comment limits and prices are "shown in the app": a page that
>   says "24 hours" becomes untrue the day Money changes it. *(Flip: print today's values,
>   and update the pages with every change.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D08 is done,** with D03 to D07, **and D13 and D14 are built** (AGENTS.md, their "as
   built" entries): their records win over this page where they differ, as D12's will if
   it is built first. If D10 has chosen the video service, its "as built" entry names it.
2. **The live pages are as last recorded:** `src/data/public-pages.ts` has `UPDATED`
   "2 October 2026", `SUPPORT_EMAIL` `support@nouvrix.com` and `OPERATOR` "Nouvrix LLC",
   and https://talebrim.com/privacy shows the same date. If anything changed, read why in
   the dashboard's AGENTS.md (Public pages) before drafting.
3. **The dashboard** is on `dev` with a clean tree; `npm run typecheck`, `npm run lint` and
   `npm run build` pass; port 3000 is free. Another session may be building there: agree
   on `src/data/public-pages.ts` and the dashboard's AGENTS.md before editing them.
4. **The owner says yes** to one throwaway viewer and one throwaway admin on Clerk's
   development instance for the preview's checks, both deleted at the end, and **can
   review the drafts:** this prompt isn't finished until the owner says yes (step 12).

If any is false, say which and stop.

**Owner tasks for this prompt:** read the five drafts and answer step 12's questions. As
on 2026-10-01, the agent changes only what the owner asks.

## Steps

1. **Inventory.** Read the four live pages and mark each statement **keeps**, **changes**
   or **goes**, with its source. What goes is the reader app: reading and listening,
   chapters, narration, the reading settings and Atkinson Hyperlegible, the genre picker,
   downloads, "Android only" lines, Google Play as the only store, "Profile → New chapter
   alerts", and "we'll tell you in the app" before a change. What keeps: the operator and
   "Who we are", the governing law, the support address, the email route for deletion and
   its 30 days, backups "for a limited time", "Children", "Security" (its "reading data"
   becomes viewing data), "Changes" (with the owner's new promise) and "Contact".
2. **The draft module,** `src/data/public-pages-draft.ts` (new, *proposed*). It holds the
   five drafts as `PublicDocument`s and `DRAFT_PAGES` in the footer's order: Help,
   Community guidelines, Terms of Use, Privacy Policy, Delete your account. In
   `src/data/public-pages.ts`, change only two things: export the helpers the drafts need
   (`p`, `list`, `steps`, `email`, `OPERATOR`, `OPERATOR_FULL`), and add
   `"/community-guidelines"` to `PublicDocument`'s `path`. Every live document,
   `PUBLIC_PAGES`, the layout's footer and the four live routes stay as they are.
3. **The preview,** `src/app/(public)/drafts/[page]/page.tsx` (new, *proposed*; read Next's
   dynamic-routes guide first, as the dashboard's AGENTS.md asks: `params` is a promise in
   this Next.js). It awaits `requireAdmin()` before anything else, finds the draft whose
   path matches, calls `notFound()` for any other, sets `robots: { index: false, follow:
   false }` in its metadata, and renders it with `PublicDocumentView`
   (`src/components/public/public-document.tsx`) under one muted line: "Draft, not
   published. Links inside open the published pages." It sits in `(public)` so it looks
   as the published page will, header and footer included.
4. **Rules for every draft:**
   - Each statement comes from the architecture, the design, the code or the owner, and
     describes what the app will do at launch. Where a later prompt fixes the exact place
     of a setting (Settings: D29; Profile: D25; Sign in with Apple: D25), follow the
     design's words now; D34 checks every "where to tap" against the built app.
   - No number the owner sets in Money or App settings (the last call). The promises that
     are not settings stay: deletion by email within 30 days, and every report reviewed
     within 24 hours (design § 10.15).
   - The app's own words: "Talebrim Unlimited", "My List", "Get coins", "Wallet",
     "Rewards", "Report comment", "Block", "Comment name", "Blocked accounts", "Usage
     analytics", "Notifications" (design § 10, § 11.3). "Talebrim" with a capital T,
     sentence case, no exclamation marks.
   - Both stores, Google Play and the App Store, and the three sign-ins: Apple, Google and
     email.
   - Never describe the stores' refund policies (design § 11.2): "not refundable except as
     the stores or the law require" is as far as a page goes (§ 14.6).
   - Nothing from v1.1 or v2: no downloads, share links, "Rising" lists or ads.
   - `updated` is the date of the draft; D34 sets the date of publication.
5. **Privacy Policy** (`/privacy`; architecture § 14.6, § 19.5, § 13.1, § 13.5, § 15.3):
   - The introduction: an app for watching drama series told in short episodes (§ 0.1).
     "We don't sell your personal information, and we don't use it for advertising" stays
     true: v1 has no ads.
   - **What we collect,** in place of reading activity:
     - the age check: one answer, kept on the phone; no date of birth;
     - the account, as today, plus Sign in with Apple: the email Apple gives, which can be
       a private relay address, and the name if the viewer shares it;
     - watching: progress in each episode and whether it was finished, My List, likes
       (others see only the count, § 12.7), and the tags picked in Your tastes;
     - comments: the text, the comment name, comment likes, reports and their reasons, and
       blocks. Comments are public to anyone who can open that episode, shown with the
       comment name and initials, never the email or photo (§ 12.6). A viewer can delete
       their own comment while it's visible, with its replies; one that was hidden or
       removed stays, seen only by Talebrim's admins, until the account is deleted, as the
       record of the decision (§ 12.6);
     - coins: bought and earned coins, unlocks, expiries, refunds and any correction
       Talebrim's support makes, with its reason, all of which Wallet's history shows, and
       the store's transaction id for each purchase; daily reward and task records, with
       the phone's time zone, so the daily reward follows the viewer's own midnight; the
       stores take the payment, as today;
     - what a refund does (§ 11.4, D05): the coins left from that purchase are taken back,
       those already spent become a debt that comes off the balance until coins bought
       later repay it, and unlocked episodes stay unlocked;
     - the subscription status and the alert token, as today;
     - analytics (§ 13.1): events carry ids, counts and fixed words, never titles,
       searches or comment text; a guest's events carry a random id, linked to the
       account at sign-in; how playback went (start time, pauses to load, errors); no IP
       address or location; Profile → Usage analytics turns it off;
     - error and crash reports (§ 13.5): what went wrong, the app's version and the
       phone's model and system, never what was being watched by title. D34 checks this
       against what D18 and D30 send, and whether the switch covers them;
     - messages, as today; on the phone: playback and caption settings, the catalogue
       cache, and a guest's progress until sign-in.
   - **How we use it** adds unlocking episodes, coins and rewards; keeping comments safe
     (the filter, reports and suspensions), which shows Talebrim's admins a reported
     comment with its author's comment name and account ID, and the comments that account
     wrote (D14); and answering a support request, for which an admin looks up an account
     by its ID, never its email, to see its coins, unlocks and plan, and can correct its
     coins with a reason the viewer reads in Wallet (D13; § 14.2).
   - **Who processes it** adds the video service (Cloudflare, storing and streaming the
     episodes; the first call) and Apple (App Store payments, Sign in with Apple, and
     Apple's push service for iPhone alerts). Clerk, Supabase, PostHog, Expo with Firebase
     Cloud Messaging, RevenueCat with both stores, Resend and Vercel stay.
   - **How long we keep it** uses the Delete account page's lists (step 9). **Your
     choices** names Profile → Usage analytics, Profile → Notifications, Comment name,
     Blocked accounts and Delete account, and the email for a copy or a correction.
6. **Terms of Use** (`/terms`; § 11, § 14.6):
   - **Who can use Talebrim:** 18 or older; free episodes need no account; My List,
     likes, comments, coins, rewards and Talebrim Unlimited need one.
   - **What Talebrim offers:** series told in short episodes; the first episodes of each
     series are free; the rest open with coins, with Talebrim Unlimited, or as one free
     episode of a series after a wait (§ 11.1). An older version of the app can be asked
     to update before it carries on (§ 9.2's `min_supported_app_version`, set in D13's
     App settings).
   - **Coins** (§ 11.3, § 11.4): no cash value; bought coins, bonus coins included, never
     expire; earned coins, from the daily reward and tasks, expire on the date the app
     shows, and are spent first, the soonest to expire first; coins work only in
     Talebrim, belong to the account, and are lost when it is deleted; not refundable
     except as the stores or the law require; what a refund does (step 5); auto-unlock is
     the viewer's choice, and every automatic unlock shows its cost (§ 11.7).
   - **Talebrim Unlimited** (§ 11.2): plans and prices shown in the app before buying;
     billed by Google Play or the App Store; any first-period price, then the full price;
     it renews until cancelled in the store, with access until the paid period ends;
     deleting the account doesn't cancel it; Restore purchases.
   - **Comments:** the rules are the Community guidelines (a link), and Talebrim may
     remove a comment or stop an account from commenting (§ 14.6).
   - **Using the series:** today's licence, for videos: personal use only, no recording
     or sharing, no getting around locked episodes. The Downloads section goes. The series
     belong to Nouvrix LLC (the owner's call).
   - **Changes:** the owner's promise (step 12).
7. **Community guidelines** (`/community-guidelines`, new; § 12.6, § 14.6, design
   § 10.15):
   - what comments are for: talking about the episode with other viewers. Each episode has
     its own comments, so nothing under episode 7 spoils episode 30;
   - what isn't allowed: harassment, hate, sexual content, spam, spoilers for later
     episodes, and links (comments are plain text);
   - what happens: some comments are stopped before they post, and an account can post
     only so many comments a minute and a day; a comment reported by several viewers is
     hidden until it's reviewed; comments that break the guidelines are removed, and an
     account can be stopped from commenting for a time; a comment removed by mistake is
     restored; serious or repeated breaches can close the account under the Terms;
   - deleting your own: its author can delete a comment while it's visible, with its
     replies; a hidden or removed one stays until the account is deleted;
   - how to report: More on a comment, then Report comment and a reason. "We review every
     report within 24 hours";
   - how to block: More, then Block. Profile → Blocked accounts undoes it;
   - the name others see: first name and last initial at first, changed in Profile →
     Comment name; a name that poses as Talebrim or its staff isn't accepted;
   - contact: `support@nouvrix.com` (Apple 1.2: "published contact information").
8. **Help** (`/help`; § 14.6): getting started (the age check; watching at once with no
   account; signing in with Apple, Google or email when it's needed); watching (the feed,
   the next episode starting by itself and "Stay here", autoplay, captions and the data
   saver in Settings); My List and new-episode alerts (Profile → Notifications); coins
   (Get coins, bought and earned coins and the expiry date shown, auto-unlock, the rest of
   a series); free after a wait; the daily reward, the streak saver and tasks; Talebrim
   Unlimited (subscribing, Restore purchases, Manage subscription, cancelling in the
   store); comments (the comment name, reporting, blocking, deleting your own, a link to
   the guidelines); your account (signing out, deleting, Usage analytics); contact
   (Profile → Help sends a message, or email).
9. **Delete your account** (`/delete-account`; § 10.7, § 14.6; D08's record): in the app,
   Profile → Delete account, then confirm (the confirmation says how many unspent coins
   will be lost); without the app, as today.
   - **What's deleted,** in viewers' words: the account; watch progress, My List, likes
     and tastes; your comments, hidden and removed ones too, and the replies under them,
     the likes and reports on them, your comment likes and reports, your comment name,
     and blocks you made or that name you; unlocked episodes; coins and their history, so
     unspent coins are lost; reward records; the subscription status and the record at
     RevenueCat; the alert token; the analytics profile and its events.
   - **What's kept,** said plainly: the stores' own purchase records, as today, for both
     stores ("cancel it in Google Play or the App Store first"); a coin adjustment an admin
     made to the account, which the admins' activity log keeps under the account's id with
     the amount and the reason, as an audit record; copies in backups for a limited time.

## Checks

10. `npm run typecheck`, `npm run lint` (0 errors; its known warnings) and
    `npm run build`, whose output still lists `/terms`, `/privacy`, `/help` and
    `/delete-account` as static pages, and `/drafts/[page]` as dynamic.
11. **The work proves itself:**
    - **The live pages didn't change.** Before the first edit, save the text of `<main>`
      and the footer of the four live pages from `npm run dev`, signed out; after the
      last, save it again. Identical.
    - **The preview is guarded,** with the throwaways made as D11's walkthrough made its
      admin (unguessable `example.com` addresses, signed in through a sign-in ticket whose
      link is never printed, deleted at the end). The dev server's log goes to a file,
      filtered for `__clerk_ticket` before reading; once the server is stopped, Next's own
      listener on port 3000 is stopped by its command line (D13's lesson). Signed out,
      `/drafts/privacy` answers
      307 to `/sign-in`; the throwaway viewer lands on `/not-authorised`; the admin gets
      200 for all five; an unknown page answers 404; the page carries `noindex`.
    - **It reads well:** each draft at 393 and 1280 wide in a headless browser, as the
      live pages were checked: no sideways scroll, every list and heading readable.
      Screenshots stay in the scratchpad, never in a repository.
    - **Nothing from the old app is left:** a scratch script (never committed) scans the
      draft strings for chapter, narration, narrated, listen, reading, audio, download,
      Ad-Free, Atkinson, sepia, book, story and stories. Each hit is rewritten or
      explained in the report. The only email address is `support@nouvrix.com`, and every
      internal link points at one of the five paths, or at an anchor that exists.
    - **No owner-set number:** the same scan lists every digit in the drafts; each is a
      date, "18", "24 hours", "30 days" or an episode number in an example.
    - **Every fact has a source:** the report lists any statement the agent couldn't tie
      to one, for the owner.
12. **The owner's review.** Show the five drafts (screenshots at 393 wide, or the
    preview on talebrim.com if `main` has moved since for other work, signed in as an
    admin), with these questions:
    - the promises: every report reviewed within 24 hours; deletion by email within 30
      days; copies in backups "for a limited time";
    - the promise about changes, **decided by the owner on 2026-12-02**: "We'll update the
      date at the top, and email you before a significant change takes effect." It needs a
      way to email every account (Clerk's addresses, sent through Resend's support
      sender); none exists, so the owner says whether D34 builds one or sends it by hand;
    - "Terms of Use", the Community guidelines' list of what isn't allowed and what
      happens, and the switches on Profile (the fourth call);
    - still no court, venue or arbitration clause: a lawyer's call, as on 2026-10-02.

    Change only what the owner asks, and record the yes with its date.

## Record it

- **AGENTS.md:** a Decisions entry, "D15 as built": the draft module, the preview route,
  the calls as the owner left them, the owner's answers and the date of the yes, and the
  hand-off to D34 (below).
- **The path `/community-guidelines`** for D23 and D25, which link it: the hand-off adds
  `communityGuidelines` to `LEGAL_URLS` in the app's `src/constants/legal.ts`. Until D34 it
  answers 404 on talebrim.com.
- **The dashboard's AGENTS.md,** Public pages: the drafts, the guarded preview in
  `(public)`, and the hand-off.
- **The hand-off to D34:** check every statement against the built app (the "where to
  tap", the video service D10 chose, what D18 and D30 send); move the drafts into
  `src/data/public-pages.ts` in place of the live documents, with `PUBLIC_PAGES` holding
  all five; add `src/app/(public)/community-guidelines/page.tsx` (new), shaped like the
  other four; delete the draft module and the preview route; set `updated` to the day of
  publication; run the gates; then publish the established way, with the owner's yes
  (`dev` pushed, `main` fast-forwarded), and check live that the five pages answer 200 and
  `/drafts/privacy` answers 404.
- **The report:** the first, with the drafts, asks step 12's questions. Once the owner has
  said yes and the record is written, the report asks one thing about Git, the owner's
  approval (AGENTS.md § Committing and pushing to GitHub: `micro-drama` and the
  dashboard's `dev`, never `main`), and ends with § Owner reminders' open items, one line
  each.

Do not:
- change a live page, `PUBLIC_PAGES`, the footer or the four live routes.
- publish, or push `main` for this work. If `main` moves before D34 for other work, the
  preview goes live behind the admin sign-in: check on talebrim.com that it is guarded.
- state anything the sources don't give: mark it for the owner instead.
- describe the stores' refund policies, or print a number the owner sets in Money or App
  settings.
- change the header's logo (D34 brings the new mark), the operator, the governing law or
  the support address.
- add a court, venue or arbitration clause.
- write any email address but `support@nouvrix.com`.
- describe v1.1 or v2 features as present.
- give a throwaway a `+clerk_test` address, print a sign-in ticket, or leave a throwaway
  behind.

Sources: architecture § 0.1, § 3.2, § 6.4, § 9.2, § 10.7, § 11.1–§ 11.4, § 11.7, § 12.6,
§ 12.7, § 13.1, § 13.5, § 14.2, § 14.6, § 15.3, § 17, § 19.5; design § 10.6, § 10.8,
§ 10.12, § 10.13, § 10.15, § 11; AGENTS.md, § Committing and pushing to GitHub and
Decisions, "D05 as built", "D06 as built", "D08 as built", "D11 as built", "D13 as built"
and "D14 as built"; the dashboard's AGENTS.md (Public pages); its code:
`src/data/public-pages.ts`, `src/app/(public)/`,
`src/components/public/public-document.tsx`, `src/lib/auth.ts`, `src/proxy.ts`; the app's
`src/constants/legal.ts`; `docs/AGENTS-READER-V1.md` (the four Decisions entries above);
Apple App Review Guidelines 1.2 and 5.1.1,
https://developer.apple.com/app-store/review/guidelines/ ; Google Play's user-generated
content policy, https://support.google.com/googleplay/android-developer/answer/9876937 .
