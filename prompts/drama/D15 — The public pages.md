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
> server as built"). Review it against the code and AGENTS.md before building
> ("Review prompt D15 against the code and AGENTS.md, and revise it."), then stop.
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
> - **The drafts sit beside the live pages, not over them:** in their own module, read at
>   an admin-only preview (`/drafts/{page}`, *proposed*). `main` can then move for D11 to
>   D14's screens without publishing them. *(Flip: write them into the live pages on
>   `dev` and keep `main` back until D34, which keeps D11 to D14 off talebrim.com too; or
>   a branch, which is awkward in a working tree that sessions share.)*
> - **The new page lives at `/community-guidelines`** (*proposed*: no doc names its
>   path). *(Flip: `/guidelines`.)*
> - **"Terms of Service" becomes "Terms of Use",** the words the app's links use (design
>   § 10.6, § 10.12, § 10.13). The path stays `/terms`. **Decided by the owner on
>   2026-12-02.**
> - **Every series is Talebrim's own** (the owner, 2026-12-02: Talebrim creates them all,
>   and only its admins upload them through the dashboard). The Terms say the series
>   belong to Nouvrix LLC, with no "authors and licensors" clause unless the owner later
>   licenses content.
> - **Both stores are named from the start,** because v1 ships on Android and iOS. If iOS
>   isn't ready at launch, D34 removes the App Store lines. *(Flip: Google Play only until
>   the Apple account exists.)*
> - **No number the owner can change appears on a page.** The wait, the expiry, the
>   ladder, coin amounts and prices are "shown in the app": a page that says "24 hours"
>   becomes untrue the day Money changes it. *(Flip: print today's values, and update the
>   pages with every change.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D14 is done,** and with it D03 to D10: the tables these pages describe exist under
   their final names, and D10 has chosen the video service (Cloudflare Stream or Mux,
   architecture § 6.4), which the Privacy Policy names.
2. **The live pages are as last recorded:** `src/data/public-pages.ts` has `UPDATED`
   "2 October 2026", `SUPPORT_EMAIL` `support@nouvrix.com` and `OPERATOR` "Nouvrix LLC",
   and https://talebrim.com/privacy shows the same date. If anything changed, read why in
   the dashboard's AGENTS.md (Public pages) before drafting.
3. **The dashboard is on `dev`,** and `npm run typecheck`, `npm run lint` and
   `npm run build` pass before you start.
4. **The owner can review the drafts.** This prompt isn't finished until the owner says
   yes (step 12).

If any is false, say which and stop.

**Owner tasks for this prompt:** read the five drafts and answer step 12's questions. As
on 2026-10-01, the agent changes only what the owner asks.

## Steps

1. **Inventory.** Read the four live pages and mark each statement **keeps**, **changes**
   or **goes**, with its source. What goes is the reader app: reading and listening,
   chapters, narration, the reading settings and Atkinson Hyperlegible, the genre picker,
   downloads, "Android only" lines and Google Play as the only store. What keeps: the
   operator and "Who we are", the governing law, the support address, the email route
   for deletion and its 30 days, backups "for a limited time", "Children", "Security"
   (its "reading data" becomes viewing data), "Changes" and "Contact".
2. **The draft module,** `src/data/public-pages-draft.ts` (new, *proposed*). It holds
   the five drafts as `PublicDocument`s and `DRAFT_PAGES` in the footer's order: Help,
   Community guidelines, Terms of Use, Privacy Policy, Delete your account. In
   `src/data/public-pages.ts`, change only two things: export the helpers the drafts need
   (`p`, `list`, `steps`, `email`, `OPERATOR`, `OPERATOR_FULL`), and add
   `"/community-guidelines"` to `PublicDocument`'s `path`. Every live document,
   `PUBLIC_PAGES`, the layout's footer and the four live routes stay as they are.
3. **The preview,** `src/app/(public)/drafts/[page]/page.tsx` (new, *proposed*; read the
   dynamic-route guide in `node_modules/next/dist/docs/` first, as the dashboard's
   AGENTS.md asks, because this Next.js differs from older ones). It awaits
   `requireAdmin()` before anything else (`src/lib/auth.ts`: no session goes to
   `/sign-in`, a non-admin to `/not-authorised`), finds the draft whose path matches,
   calls `notFound()` for any other, sets `robots: { index: false, follow: false }`, and
   renders it with `PublicDocumentView` (`src/components/public/public-document.tsx`)
   under one muted line: "Draft, not published. Links inside open the published pages."
   It sits in `(public)` so it looks as the published page will, header and footer
   included.
4. **Rules for every draft:**
   - Each statement comes from the architecture, the design, the code or the owner, and
     describes what the app will do at launch. Where a later prompt fixes the exact place
     of a setting (Settings: D29; Profile: D25; Sign in with Apple: D25), follow the
     design's words now; D34 checks every "where to tap" against the built app.
   - No number the owner sets in Money or App settings (the fifth call). The two promises
     that are not settings stay: deletion by email within 30 days, and every report
     reviewed within 24 hours (design § 10.15).
   - The app's own words: "Talebrim Unlimited", "My List", "Get coins", "Wallet",
     "Rewards", "Report comment", "Block", "Comment name", "Blocked accounts" (design
     § 10, § 11.3). "Talebrim" with a capital T, sentence case, no exclamation marks.
   - Both stores, Google Play and the App Store, and the three sign-ins: Apple, Google and
     email.
   - Never describe the stores' refund policies (design § 11.2): "not refundable except as
     the stores or the law require" is as far as a page goes (§ 14.6).
   - Nothing from v1.1 or v2: no downloads, share links, "Rising" lists or ads.
   - `updated` is the date of the draft; D34 sets the date of publication.
5. **Privacy Policy** (`/privacy`; architecture § 14.6, § 19.5, § 13.1, § 15.3):
   - The introduction: an app for watching drama series told in short episodes (§ 0.1).
     "We don't sell your personal information, and we don't use it for advertising" stays
     true: v1 has no ads.
   - **What we collect,** in place of reading activity: the age check (one answer, kept on
     the phone; no date of birth); the account, as today, plus Sign in with Apple (the
     email Apple gives, which can be a private relay address, and the name if the viewer
     shares it); watching (progress in each episode, My List, likes, where others see
     only the count, § 12.7, and the tags picked in Your tastes); comments (the text, the
     comment name, comment likes, reports and their reasons, and blocks; comments are
     public to anyone who can open that episode, shown with the comment name and initials,
     never the email or photo, § 12.6); coins (bought and earned coins, unlocks, expiries
     and refunds, which Wallet shows; daily reward and task records; the stores take the
     payment, as today); what a refund does (the store tells us, the coins left from that
     purchase are taken back, coins already spent become a debt repaid from the next
     purchase, and unlocked episodes stay unlocked, § 11.4); the subscription status and
     the alert token, as today; analytics (§ 13.1: events carry ids, counts and fixed
     words, never titles, searches or comment text; a guest's events carry a random id,
     linked to the account at sign-in; no IP address or location; the switch in
     Settings); messages, as today; on the phone (playback settings, the catalogue cache,
     and a guest's progress until sign-in).
   - **How we use it** adds unlocking episodes, coins and rewards, and keeping comments
     safe (the filter, reports and suspensions).
   - **Who processes it** adds the video service D10 chose (storing and streaming the
     episodes) and Apple (App Store payments, Sign in with Apple, and Apple's push service
     for iPhone alerts). Clerk, Supabase, PostHog, Expo with Firebase Cloud Messaging,
     RevenueCat with both stores, Resend and Vercel stay.
   - **How long we keep it** uses the Delete account page's list (step 9). **Your
     choices** names Settings (analytics, alerts), Comment name, Blocked accounts and
     Delete account.
6. **Terms of Use** (`/terms`; § 11, § 14.6):
   - **Who can use Talebrim:** 18 or older; free episodes need no account; My List,
     likes, comments, coins, rewards and Talebrim Unlimited need one.
   - **What Talebrim offers:** series told in short episodes; the first episodes of each
     series are free; the rest open with coins, with Talebrim Unlimited, or as one free
     episode of a series after a wait (§ 11.1).
   - **Coins** (§ 11.3, § 11.4): no cash value; bought coins, bonus coins included, never
     expire; earned coins expire on the date the app shows and are spent first; coins
     work only in Talebrim, belong to the account, and are lost when it is deleted; not
     refundable except as the stores or the law require; what a refund does (step 5);
     auto-unlock is the viewer's choice, and every automatic unlock shows its cost
     (§ 11.7).
   - **Talebrim Unlimited** (§ 11.2): plans and prices shown in the app before buying;
     billed by Google Play or the App Store; any first-period price, then the full price;
     it renews until cancelled in the store, with access until the paid period ends;
     deleting the account doesn't cancel it; Restore purchases.
   - **Comments:** the rules are the Community guidelines (a link), and Talebrim may
     remove a comment or stop an account from commenting (§ 14.6).
   - **Using the series:** today's licence, for videos: personal use only, no recording
     or sharing, no getting around locked episodes. The Downloads section goes.
7. **Community guidelines** (`/community-guidelines`, new; § 12.6, § 14.6, design
   § 10.15):
   - what comments are for: talking about the episode with other viewers. Each episode
     has its own comments, so nothing under episode 7 spoils episode 30;
   - what isn't allowed: harassment, hate, sexual content, spam, spoilers for later
     episodes, and links (comments are plain text);
   - what happens: some comments are stopped before they post; a comment reported by
     several viewers is hidden until it's reviewed; comments that break the guidelines
     are removed, and an account can be stopped from commenting for a time; serious or
     repeated breaches can close the account under the Terms;
   - how to report: More on a comment, then Report comment and a reason. "We review every
     report within 24 hours";
   - how to block: More, then Block. Profile → Blocked accounts undoes it;
   - the name others see: first name and last initial, unless changed in Profile → Comment
     name;
   - contact: `support@nouvrix.com` (Apple 1.2: "published contact information").
8. **Help** (`/help`; § 14.6): getting started (the age check; watching at once with no
   account; signing in with Apple, Google or email when it's needed); watching (the feed,
   the next episode starting by itself and "Stay here", autoplay in Settings, captions,
   the data saver); My List and new-episode alerts; coins (Get coins, bought and earned
   coins and the expiry date shown, auto-unlock, the rest of a series); free after a wait;
   the daily reward and the streak saver; Talebrim Unlimited (subscribing, Restore
   purchases, Manage subscription, cancelling in the store); comments (the comment name,
   reporting, blocking, a link to the guidelines); your account (signing out, deleting,
   analytics); contact (Profile → Help sends a message, or email).
9. **Delete your account** (`/delete-account`; § 10.7, § 14.6): in the app, Profile →
   Delete account, then confirm (the confirmation says how many unspent coins will be
   lost); without the app, as today. **What's deleted,** in viewers' words: the account;
   watch progress, My List, likes and tastes; your comments and the replies under them,
   comment likes, reports, your comment name, and blocks you made or that name you;
   unlocked episodes; coins and their history, so unspent coins are lost; reward records;
   the subscription status and the record at RevenueCat; the alert token; the analytics
   profile and its events. **What's kept,** as today, for both stores: "cancel it in
   Google Play or the App Store first". Also kept, and said plainly: the admins' activity
   log keeps any coin adjustment an admin made to the account, under its account id, as
   an audit record (*verify* what D05's `admin_adjust_coins()` writes there).

## Checks

10. `npm run typecheck`, `npm run lint` (0 errors; its known warnings) and
    `npm run build`, whose output still lists `/terms`, `/privacy`, `/help` and
    `/delete-account` as static pages, and `/drafts/[page]` as dynamic.
11. **The work proves itself:**
    - **The live pages didn't change.** Before the first edit, save the text of `<main>`
      and the footer of the four live pages from `npm run dev`, signed out; after the
      last, save it again. Identical.
    - **The preview is guarded:** signed out, `/drafts/privacy` answers 307 to `/sign-in`;
      a signed-in non-admin lands on `/not-authorised`; an admin gets 200 for all five; an
      unknown page answers 404; the page carries `noindex`.
    - **It reads well:** each draft at 393 and 1280 wide in a headless browser, as the
      live pages were checked: no sideways scroll, every list and heading readable.
      Screenshots stay in the scratchpad, never in a repository.
    - **Nothing from the old app is left:** a scratch script (never committed) scans the
      draft strings for chapter, narration, narrated, listen, reading, audio, download,
      Ad-Free, Atkinson, sepia, book, story and stories. Each hit is rewritten or
      explained in the report. The only email address is `support@nouvrix.com`, and every
      internal link points at one of the five paths, or at an anchor that exists.
    - **Every fact has a source:** the report lists any statement the agent couldn't tie
      to one, for the owner.
12. **The owner's review.** Show the five drafts (screenshots at 393 wide, or the
    preview on talebrim.com if `main` has moved since for other work, signed in as an
    admin), with these questions:
    - the promises: every report reviewed within 24 hours; deletion by email within 30
      days; copies in backups "for a limited time";
    - the promise about changes, **decided by the owner on 2026-12-02**: "We'll update the
      date at the top, and email you before a significant change takes effect." Email
      goes to the address on the account (Clerk), sent through the support sender that
      already exists (Resend); no app feature is needed;
    - "Terms of Use" (the third call), and the Community guidelines' list of what isn't
      allowed and what happens;
    - still no court, venue or arbitration clause: a lawyer's call, as on 2026-10-02.

    Change only what the owner asks, and record the yes with its date.

## Record it

- **AGENTS.md:** a Decisions entry, "D15 as built": the draft module, the preview route,
  the owner's answers and the date of the yes, and the hand-off to D34 (below).
- **The path `/community-guidelines`** for D23 and D25, which link it (beside the Terms
  and Privacy links in `src/constants/legal.ts`). Until D34 it answers 404 on
  talebrim.com.
- **The dashboard's AGENTS.md,** Public pages: the drafts, the guarded preview in
  `(public)`, and the hand-off.
- **The hand-off to D34:** check every statement against the built app; move the drafts
  into `src/data/public-pages.ts` in place of the live documents, with `PUBLIC_PAGES`
  holding all five; add `src/app/(public)/community-guidelines/page.tsx` (new), shaped
  like the other four; delete the draft module and the preview route; set `updated` to
  the day of publication; run the gates; then publish the established way, with the
  owner's yes
  (`dev` pushed, `main` fast-forwarded), and check live that the five pages answer 200
  and `/drafts/privacy` answers 404.
- Commit only if the owner asks. End the report with § Owner reminders' open items, one
  line each.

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

Sources: architecture § 0.1, § 6.4, § 10.7, § 11.1–§ 11.4, § 11.7, § 12.6, § 12.7,
§ 13.1, § 14.6, § 15.3, § 17, § 19.5; design § 10.6, § 10.12, § 10.13, § 10.15, § 11; the
dashboard's AGENTS.md (Public pages); its code: `src/data/public-pages.ts`,
`src/app/(public)/`, `src/components/public/public-document.tsx`, `src/lib/auth.ts`,
`src/proxy.ts`;
`docs/AGENTS-READER-V1.md` (the four Decisions entries above); Apple App Review Guidelines
1.2 and 5.1.1, https://developer.apple.com/app-store/review/guidelines/ ; Google Play's
user-generated content policy, https://support.google.com/googleplay/android-developer/answer/9876937 .
