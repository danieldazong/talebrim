# Talebrim micro-drama architecture

**Status:** proposal for review, 2026-12-01. Nothing in this document is built yet. It changes no code, database object or dashboard screen until the owner approves it.

**Who it is for:** the engineers and agents who will build the micro-drama app and convert the dashboard, and the owner and lead engineer who review it.

**How to read it:**
- Section 0 is the summary.
- Sections 1 to 4 describe the product: its principles, screens and journeys.
- Sections 5 to 11 describe the system: video, the player, the app's code, the database, the server and money.
- Sections 12 to 15 cover engagement, analytics, the dashboard and identity.
- Sections 16 to 18 cover the migration from today's app and the release plan.
- Sections 19 to 22 cover quality targets, risks, sources and a glossary.

**Sources:**
- **Today's code.** `docs/ARCHITECTURE.md` (extracted 2026-11-30) is the "before" map of the read-and-listen app. Paths in this document point at files that exist today.
- **The dashboard repository** (`story-app-dashboad`, branch `dev`). Its paths carry the prefix `dashboard:`.
- **Vendor documentation**, read on 2026-12-01 and listed in section 21.

Anything not proven by one of these sources is marked **verify**, with the place it gets proven.

**Words used throughout:**
- **The app** is the mobile app (this repository).
- **The dashboard** is the admin site at talebrim.com (Next.js).
- **The server** is the one Supabase project (Postgres, Edge Functions, Realtime, Storage).
- **A viewer** is anyone watching, signed in or not.
- **A guest** is a viewer who is not signed in.

---

## 0. Summary

### 0.1 What Talebrim becomes

Talebrim becomes a vertical micro-drama app.
- **What people watch:** a series is a story told in many 1–3 minute episodes, filmed upright (9:16) and watched full screen. Viewers swipe between stories, and episodes play one after another.
- **How episodes open:** the first episodes of every series are free. After them, an episode opens in one of three ways:
  - with **coins**, bought in packs or earned;
  - with **one free episode per series per day**, after a wait;
  - with **Talebrim Unlimited**, the subscription that opens every episode.
- **Audience:** the lane Talebrim already has. Romance, werewolf, vampire and fantasy stories, for women aged 25–44 at the core.
- **Who it's for:** viewers worldwide, each paying in their own currency.

### 0.2 Decisions this document is built on

Recommended on 2026-12-01 and accepted by the owner ("go ahead with your recommendations").

| Question | Decision |
| --- | --- |
| How Talebrim makes money | Talebrim Unlimited (already built) + coins (unlock one episode or the rest of a series; a one-off first top-up pack; no countdown timers) + a daily reward + one free episode per series after a wait. Rewarded ads come later. |
| Audience | Talebrim's lane: romance, werewolf, vampire and fantasy, women 25–44 at the core |
| Video hosting | A streaming service, not Supabase Storage. Compared in section 6; **Cloudflare Stream is recommended** |
| The read-and-listen app | Retired in stages. The live dashboard and the public pages keep working throughout (section 17) |
| Brand | The name Talebrim stays. The headphones logo means audio, so a new logo and app icon are needed; the owner or a designer supplies the art |
| Services | Clerk, Supabase, RevenueCat and PostHog stay |
| Dashboard | The same repository converts, and the new prompt series covers it |
| Engagement | The owner's rule of 2026-09-25 stays: no invented urgency, no invented rankings, no tricks (section 1.1) |
| Prices | Set in the stores in US dollars and shown in each viewer's own currency. Coins per pack and per episode are the same in every country (section 11.11) |

**Where the videos come from** (answered by the owner on 2026-12-02): Talebrim creates every series itself, and only Talebrim's admins upload them, through the dashboard. No licensed studio content and no video from viewers, so no DRM is needed, and Cloudflare Stream's signed URLs are enough (section 6.4). AI-made series wait until after launch at the earliest.

### 0.3 The system at a glance

```
 The app (Expo, React Native; Android and iOS; guests and signed-in viewers)
   │ catalogue reads, money and reward calls ──► Supabase: Postgres + row level security
   │                                              + database functions
   │ playback tokens ─────────────────────────► Supabase Edge Function "playback"
   │ HLS video, signed for a few hours ◄─────── Cloudflare Stream
   │ purchases ───────────────────────────────► RevenueCat ──webhook──► Supabase Edge Functions
   │ events ──────────────────────────────────► PostHog
   │ sign-in ─────────────────────────────────► Clerk (Supabase and the functions verify its tokens)

 The dashboard (Next.js on Vercel, talebrim.com; admins only, plus the public pages)
   │ catalogue writes ────────────────────────► Supabase
   │ video uploads (tus, resumable) ──────────► Cloudflare Stream ──webhook──► Edge Function
   │                                                                          "video-webhook"
```

### 0.4 What is new, what stays and what goes

**New:**
- the series and episode catalogue;
- video on Cloudflare Stream, with signed playback;
- a full-screen feed and a series player;
- watch progress;
- follows;
- likes on episodes;
- a coin wallet with a server ledger;
- an unlock sheet;
- a daily reward;
- free episodes after a wait;
- guest viewing;
- an 18+ check on first launch.

**Stays, adapted:**
- Clerk sign-in;
- the Supabase client and its token handling;
- the query cache;
- RevenueCat billing and the server's copy of who subscribes (`entitlements`, `has_active_plan()`);
- push alerts;
- the Updates inbox;
- recommendations with reasons;
- analytics;
- account deletion and the support form;
- accessibility rules and test guards;
- the custom tab bar;
- downloads (from v1.1, as video files).

**Retired:**
- the text reader;
- the audio player and its native patch;
- read/listen parity;
- the mini player;
- the story page and the chapter list;
- every books-and-chapters table, view, function, bucket and job, once the new app has shipped (section 17, stage 7).

### 0.5 Phases

| Phase | What ships |
| --- | --- |
| **v1 (launch)** | Guest viewing, the 18+ check, the Watch feed, the series player with auto-advance, progress and Continue, My List (following a series), Discover and Search, new-episode alerts, likes on episodes (section 12.7), comments on episodes with reporting, blocking and a moderation queue (section 12.6), the unlock sheet, coins, Talebrim Unlimited, the daily reward, free episodes after a wait, Profile, Wallet, settings (data saver, captions, autoplay), analytics, the dashboard's series, episodes, video, money and moderation screens |
| **v1.1** | Offline downloads (MP4 files), share links that open the episode, picture-in-picture polish, server-side "Rising" lists once enough viewing data exists |
| **v2** | Rewarded ads, referrals, more interface languages, gifting |

### 0.6 Costs to budget

| Item | Launch scale | Growth scale | Source |
| --- | --- | --- | --- |
| Video (Cloudflare Stream) | about $310 a month | about $6,045 a month | section 6.3 |
| Video (Mux, for comparison) | about $144–185 a month | about $4,700–5,900 a month (upper bound) | section 6.3 |
| Supabase | Pro $25 a month + a compute size of Small ($15) or Medium ($60) | Medium or Large ($110) | supabase.com/pricing |
| Store fees, RevenueCat, PostHog | per their own pricing | | not read for this document |

The assumptions behind these numbers are in section 6.3.

### 0.7 The biggest risks

1. **The content source,** settled on 2026-12-02: Talebrim makes every series, so no DRM. What remains is making enough of them: the catalogue must grow faster than viewers finish it.
2. **Clerk is still on its development instance.** Launch needs the production instance, and the dashboard must move with it (rule 5).
3. **Distance and database size.** The database is in `us-east-1` and runs on the smallest compute. Both slow every request from Nigeria (section 19.1).
4. **Coins in RevenueCat's Test Store.** Its documentation doesn't say it supports coin packs, so coin testing may need the real store sandboxes, and with them the store accounts.
5. **Lookalike risk at App Review.** Apple rejects apps "indistinguishable from what's already widely available" (guideline 4.3(b)), which makes originality part of passing review.

---

## 1. Principles

### 1.1 Hooked, not tricked

Talebrim competes on how effortless it is to keep watching, never on deception. Each rule below is a product rule, and most are also store or legal requirements.

| Rule | Why |
| --- | --- |
| Watching starts with no decision. The feed plays at once, and the next episode starts by itself after a short countdown the viewer can cancel | The core of the product |
| Real numbers only: view counts, follower counts and rankings come from real data. Below a threshold, show "New" or "Rising" (section 12.2) | The owner's rule, 2026-09-25 |
| No countdown timers on offers. A timer appears only when something really ends, such as the wait for a free episode, and it counts the server's time | The owner's rule; in the EU, a false "limited time" claim is an unfair practice |
| Before any purchase, say what the viewer gets. The amount billed is the most prominent price, and the renewal price is as visible as the first price | Apple 3.1.2(c); Google's subscriptions policy lists "Annual subscriptions that most prominently display their pricing in terms of monthly cost" as a violation |
| Bought coins never expire. Earned coins may expire, the date is always shown, and earned coins are spent first | Apple 3.1.1: purchased "credits or in-game currencies ... may not expire" |
| No coins or other rewards for allowing notifications or tracking | Apple 5.1.2(i): an app "may not require users to enable system functionalities (such as push notifications, location services, tracking) in order to ... receive monetary or other compensation" |
| Rewards for in-app actions are fine (watching an ad, a daily visit, finishing a task) | Apple 3.2.2(x): "Apps may otherwise incentivize users to take specific actions within apps (such as by completing a level or watching an ad)" |
| Ask for notifications in context, once (after the first series is added to My List), and never for marketing without explicit consent and an in-app opt-out | Apple 4.5.4 |
| Auto-unlock is the viewer's choice. Every automatic unlock shows a small note with its cost | Trust; surprise charges become refunds and 1-star reviews |
| Managing or cancelling a subscription is always one tap away | Google's subscriptions policy: "include in your app access to an easy-to-use, online method to cancel" |
| Accessible by default: WCAG 2.2 AA, captions on every episode, 44pt touch targets, Reduce Motion respected | The app's standing accessibility rules (AGENTS.md § Accessibility) |

### 1.2 Originality

Genre conventions are free to use. Every drama app has a vertical feed, episode locks, coins, rankings and an episode grid, and the vertical feed is TikTok's pattern. A competitor's own expression is not free to use. From the DramaBox research (2026-12-01), none of these enters Talebrim:
- their name, their "Exclusive" watermark, their gold "V" badge or their gift counter;
- their look: black with hot pink, gold and purple tags, their icon set, their 3D empty-state and coin art;
- their screen layouts, such as the plan card with the coloured side panel, the notification card with its toggle, or the ranking rows;
- their words: "Join Membership", "Why Join?", "Watch Full Series", "Enable Daily Dramas?", "Reminder Set", "first share gets 10 coins";
- their titles, posters, synopses or any of their content.

This also matters for App Review. Apple guideline 4.1(a) says "Don't simply copy the latest popular app ... or make some minor changes to another app's name or UI", and 4.3(b) says "Don't submit apps that are indistinguishable from what's already widely available."

Process:
- The design step (owner-approved, next) sets Talebrim's own visual system.
- Every screen prompt includes a side-by-side check against the research screenshots before it is built.
- The screenshots stay out of both repositories, which are public on GitHub.

### 1.3 Engineering principles

1. **The server decides access and money.**
   - Whether an episode may play is decided by one database function, `can_watch_episode()`, and enforced by the `playback` function. The app's own lock display is UX, not security.
   - Coins move only inside database transactions run by server functions.
2. **One writer per table** (section 9.10). The app writes only its own viewer rows: progress, follows, likes and its profile.
3. **Migrations live only in the dashboard repository.** They are additive until the final contract stage. Each needs the owner's yes, a verify script and a diff of the regenerated types. This is the existing discipline (AGENTS.md § Phase 2).
4. **No prices in code.** Prices come from the stores through RevenueCat, and coin amounts come from the database.
5. **Signed URLs are short-lived and never stored on disk.** Neither are tokens.
6. **The video vendor can be swapped.** Video is referenced through a vendor-neutral `video_assets` table, and one Edge Function knows the vendor.
7. **Build feature by feature and finish vertically.** A screen is done when it shows real data and handles loading, empty, error and offline.
8. **Measure before optimising.** Time to first frame, rebuffering and crashes are measured from v1 (section 13.5).

---

## 2. Product

### 2.1 The catalogue

| Thing | What it holds |
| --- | --- |
| **Series** | Title, a one-line hook (logline), synopsis, a portrait poster, tags (genres and tropes), the maturity flag (shown as "Mature 18+"), the original language and whether the audio is dubbed, the release status (ongoing or complete), the price per episode in coins, and how many episodes are free |
| **Episode** | Number, an optional title, its own access (free or locked), a publish time (draft, scheduled or live), and one video: 9:16, usually 1–3 minutes, with captions |
| **Tag** | A genre (Werewolf, Romance, Vampire, Fantasy...) or a trope (Second Chance, Hidden Identity, Fated Mates...). The dashboard manages tags with their labels, so the app needs no hard-coded list. Today's `data/genres.ts`, which has to be kept in step with the dashboard by hand, goes away |

### 2.2 The core loop

```
 discover ──► hook ──► binge ──► lock ──► unlock ──► follow ──► return ──► binge ...
 (feed,       (episode  (next      (a cliff-  (coins,    (alerts   (alert, daily
  Discover,    1 plays   episode    hanger     Unlimited, for new   reward, resume
  search)      at once)  starts     ends the   or a free  episodes) at the
                         by itself) free run)  wait)                 cliffhanger)
```

### 2.3 How Talebrim makes money

Each viewer pays either with money or with their attention:
- subscribers pay the most over time;
- coin buyers pay the most per episode;
- viewers who never pay come back daily for free unlocks, and see the paid options at every lock.

Section 11 has the full design.

### 2.4 Scope by phase

| Area | v1 | v1.1 | v2 |
| --- | --- | --- | --- |
| Viewing | Feed, series player, auto-advance, speed, captions, data saver | Picture-in-picture polish | |
| Library | My List (Saved, History), Continue, the Updates inbox | Downloads | |
| Discovery | Discover shelves, search, tags, Picked for You with reasons | "Rising" and "Top 10 in a tag", once enough data exists | |
| Money | Unlimited, coins, rest-of-series unlock, auto-unlock, daily reward, free after a wait | | Rewarded ads, gifting |
| Social | Likes and comments on each episode (sections 12.7 and 12.6); Share (system share sheet: the series name, and a store link once the listings exist; section 12.5) | Share links that open the episode | Referrals |
| Platform | Android and iOS, guests, the 18+ check, English interface | | More interface languages |

---

## 3. Navigation and screens

### 3.1 The tabs

There are four tabs. The names here are working names; the design step sets the labels, icons, order and look.

| Tab | Job |
| --- | --- |
| **Watch** | The full-screen feed. This is where the app opens; for a returning viewer, the first card is their cliffhanger |
| **Discover** | Browsing: shelves, tags and search |
| **My List** | The series they saved and their watch history (downloads from v1.1) |
| **Profile** | Account or sign-in, Unlimited status, the wallet, rewards, settings and help |

Membership has no tab of its own. It appears at the unlock sheet, in Profile and on the Get coins screen.

**One word for following.** Viewers never read "follow". Saving a series is "My List": the action on the player, the tab and the alerts all say so (the owner's review, 2026-12-01; design direction § 15, change 13). In this document, the database and the analytics, "follow" and `follows` stay as the technical name for the same thing.

### 3.2 Screen inventory

All screens follow the standing state rules: loading, empty, error and offline, never a spinner on a blank screen.

| Screen (route) | Purpose | Key contents | Phase |
| --- | --- | --- | --- |
| Age check (first launch) | Confirm the viewer is 18 or older | One question, "I'm 18 or older" and "I'm under 18" (which ends at a polite exit screen). Asked once per phone | v1 |
| Taste card (inside the Watch feed) | Optional: seed the feed | A feed card offering tags to pick, with Skip, after a few episodes; changeable later from Profile. Never shown at launch (design direction § 15) | v1 |
| **Watch** (`/(tabs)/index`) | Hook and keep watching | Full-screen video, series title, episode number, logline, tags, the rail (Like, Share, Comments, Episodes, My List); the countdown into episode 2 | v1 |
| **Series player** (`/series/[id]?episode=N`, a full-screen modal over the tabs) | Binge one series | Full-screen video. Swipe up or down for the next or previous episode. Scrubbable progress, speed, captions, the episodes and comments sheets, auto-advance | v1 |
| Episodes sheet (on the player) | Jump to any episode | The series title with its episode and free counts; ranges of thirty; an episode grid showing each episode's state (watched, playing, free, locked, unlocked, new). A locked episode opens the unlock sheet in this sheet's place. The synopsis opens from the logline, not here (design direction § 10.5) | v1 |
| Comments sheet (`/comments/[episodeId]`, a native form sheet) | Talk about the episode | That episode's comments, by Top or Newest; replies one level deep; likes; the composer; Report and Block on every comment (section 12.6; design direction § 10.15) | v1 |
| **Unlock sheet** (`/unlock/[episodeId]`, a native form sheet) | The money moment | Section 11.5 | v1 |
| Sign-in sheet (`/sign-in`, a native form sheet) | Turn a guest into an account when it matters | Apple, Google, email code. Shown at Like, My List, comment, unlock, purchase, daily reward and from Profile | v1 |
| **Discover** (`/(tabs)/discover`) | Browse | Search field; shelves such as Continue, New episodes, Picked for You, New series, by tag, Complete series | v1 |
| Search (`/search`) | Find a series | Results by title, logline and tag; recent searches stay on the phone | v1 |
| **My List** (`/(tabs)/my-list`) | Come back | Saved (with a "new episode" marker), History (series with "Episode x of y" progress) | v1 |
| Updates (`/updates`) | What's new for me | New episodes of followed series, new series; opened from the bell in Discover's header, which carries the dot | v1 |
| **Profile** (`/(tabs)/profile`) | Account and settings hub | Account card or Sign in; Unlimited status; wallet row (balance, Get coins); rewards row (streak); settings; help; legal; sign out; delete account; version | v1 |
| Get coins (`/coins`) | Buy coins | Packs (store price in the viewer's currency, coins + bonus, "≈ N episodes"), the first top-up pack if eligible, coin terms, a link to Unlimited | v1 |
| Unlimited (`/unlimited`) | Subscribe or manage | Plans (weekly with an introductory price, yearly), what it gives, billed amount and renewal terms, Restore, Manage subscription, Terms, Privacy | v1 |
| Wallet (`/wallet`) | Trust | One balance, split into bought and earned (with expiry dates); history of top-ups, unlocks, expiries and refunds; the auto-unlock switch | v1 |
| Rewards (`/rewards`) | The daily habit | The 7-day ladder, today's claim, the streak saver, tasks, the next reset in local time | v1 |
| Settings (`/settings`) | Playback and captions | The screen behind Profile's Playback and Captions rows: autoplay next episode, data saver, picture-in-picture; captions (on by default; size). Every other setting is a row on Profile itself (design direction § 10.12): notifications, usage analytics, your tastes, the comment name, blocked accounts. One home for each setting | v1 |
| Help (`/support`) | Contact support | Today's form (`src/app/support.tsx`), unchanged | v1 |
| Downloads (`/downloads`) | Offline episodes | Section 6.11 | v1.1 |
| Error and not-found | Recovery | Today's error boundary and `+not-found` (`src/components/error-fallback.tsx`, `src/app/+not-found.tsx`) | v1 |
| Health (`/health`) | Owner-only development probe | Today's screen | kept |

### 3.3 The player's overlay

| Area | Contents |
| --- | --- |
| Top | Back (series player only), the episode number (it opens the episodes sheet), the captions toggle, More (speed, quality and data saver, report a problem) |
| Right side | Top to bottom: Like (the real number of likes once there is one), Share, Comments (the real number of comments once there is one: section 12.2), Episodes, My List (no number) |
| Bottom | Series title (opens the episodes sheet), the logline or synopsis line (expandable), tags (open Discover filtered by that tag), a thin progress bar that can be dragged |
| Gestures | Tap pauses or plays. Press and hold plays at 2× while held. Drag on the progress bar scrubs. Swipe up or down changes item. Double-tap likes the episode and never takes a like back (section 12.7), so a single tap waits about 250 ms to rule out a double-tap |

Overlay text sits on a scrim so it meets contrast over any frame. The design step defines it.

---

## 4. Key journeys

### 4.1 First launch, as a guest

1. The launch screen (plain `bg`, no logo), then the age check. There is no taste picker at launch; an optional taste card appears in the feed after a few episodes (design direction § 15).
2. The Watch feed plays the first series' episode 1 with sound. Episode 1 starts buffering during the age check if the network allows. The time to first frame target is in section 19.1.
3. No account is needed to watch free episodes, browse or search.
4. The sign-in sheet appears only when the viewer:
   - adds a series to My List;
   - likes an episode;
   - comments, likes a comment, reports one or blocks someone;
   - reaches a locked episode;
   - claims the daily reward;
   - opens the wallet;
   - taps Sign in in Profile.

### 4.2 Binge

1. In the feed, when episode 1 ends, a countdown shows: "Episode 2 of {series}" over the last frame, with a 3-second countdown and "Stay here".
2. When it ends (or the viewer taps it), the series player opens at episode 2. Episode 2 is already buffered, so the switch is near-instant.
3. Back returns to the feed at the same card.
4. In the series player, episodes follow the same rule. Swiping up skips to the next episode at any time.
5. Turning off "Autoplay next episode" in Settings replaces the countdown with Replay and Next buttons.
6. Reduce Motion keeps the countdown as plain text, with no animation.

### 4.3 The lock moment

When the next episode is locked:
- **Not signed in:** the sign-in sheet opens first, saying why ("Sign in to unlock episodes. Your coins and progress stay with your account").
- **Auto-unlock on and enough coins:** the episode unlocks at the end of the countdown. A note shows "Episode 13 unlocked. 20 coins used, 100 left." (design direction § 11.3).
- **Otherwise:** the unlock sheet opens over what is already on screen. Its states are in section 11.5.
- **After an unlock or a purchase:** the sheet closes and the episode plays from its start.

### 4.4 Buying coins

1. The viewer picks a pack, either on the unlock sheet or on Get coins.
2. The store's purchase sheet completes the purchase.
3. The app calls `sync-purchases`, which credits the coins at once (section 10.4).
4. If the purchase started at a lock, the episode unlocks automatically. The button said so: "Buy 550 coins and unlock episode 13".
5. RevenueCat's webhook arrives later and changes nothing, because crediting is idempotent.

### 4.5 Subscribing to Talebrim Unlimited

This is today's purchase path, kept:
- `usePurchase()`;
- then `sync-purchases`, which replaces today's `sync-entitlement` call (`src/lib/server-plan.ts`);
- then every episode opens.

When a plan ends, the episode on screen finishes playing and the next locked episode checks access again.

### 4.6 The daily reward

1. On the first open of the day, the streak chip at the top of Watch shows that a reward is waiting. Nothing pops up over the story (design direction § 15).
2. Claiming adds that day's coins, and the streak advances.
3. One missed day a week is forgiven.
4. An optional reminder, a local notification the viewer turns on in Rewards, comes in the evening (design direction § 10.9).
5. Days follow the viewer's own midnight (section 11.8).

### 4.7 Free after a wait

1. The unlock sheet shows "Free in 6 h 12 min" from the server's time, or "Watch free now" when the wait is over.
2. Claiming unlocks that episode permanently and starts the next wait for that series.
3. The phone schedules a local notification for when the wait ends, if notifications are allowed. It never asks for permission here.

### 4.8 My List, alert, return

1. Adding a series to My List (following it) needs an account.
2. The first add opens Talebrim's own explanation sheet once, with a single Continue button that opens the system's prompt. Swiping the sheet away declines (Apple's permission guidance; design direction § 10.14).
3. A new episode going live sends a push within about a minute (section 10.6).
4. Tapping the push opens the series player at that episode.

### 4.9 Resume

- The Watch feed's first card for a returning viewer is their last unfinished episode, at the place they stopped.
- If that episode was finished, the next episode is the card instead.
- Continue also appears at the top of Discover and in My List's History.

### 4.10 Signing in from a guest session

What changes at sign-in:
- **Progress:** the progress kept on the phone is uploaded with `merge_guest_progress()`. The server's own row wins if it exists.
- **Tastes and settings:** they carry over.
- **Analytics:** PostHog links the anonymous history to the account (`identify`).
- **RevenueCat:** it logs in with the Clerk user id, as today.

### 4.11 Signing out and deleting the account

**Signing out:**
- It stops the player pool and clears tokens, the cache and each viewer's own stores, in the order in section 8.8.
- Downloads (v1.1) are removed, as today.

**Deleting the account:**
- It runs the extended `delete-account` function (section 10.7).
- The confirmation states how many unspent coins will be lost.
- Store purchases follow the stores' own refund rules.

---

## 5. System overview

### 5.1 The parts

| Part | What it is | Talks to |
| --- | --- | --- |
| The app | This repository: Expo SDK 57, React Native 0.86, TypeScript, Expo Router, NativeWind, Zustand, TanStack Query. One code base for Android and iOS | Supabase (database functions, views, Edge Functions, Realtime), Cloudflare Stream (HLS video through signed URLs), RevenueCat (purchases), PostHog (events), Clerk (sign-in), Expo push |
| Clerk | Sign-in. One application shared with the dashboard, on one instance (rule 5). Must move to the production instance before launch (section 15.1) | Issues the tokens Supabase and the functions verify |
| Supabase Postgres | The system of record: catalogue, viewers' rows, coins, rewards, the server's copy of who subscribes | Row level security decides what each request returns; the money and reward database functions run as `security definer` |
| Supabase Edge Functions | Server code with secrets, kept in `dashboard:supabase/functions/` | Cloudflare's API (`video-admin`, `video-webhook`, `playback`), RevenueCat's API (`sync-purchases`, `revenuecat-webhook`), Expo push (`notify-new-episodes`), Clerk's API (`delete-account`, `contact-support`), PostHog's API (`delete-account`), Resend (`contact-support`) |
| Supabase Storage | Posters: a new public `posters` bucket, compressed and cached like today's covers. The legacy buckets stay until stage 7 | The app builds poster URLs from the public CDN domain |
| Supabase Realtime | One private broadcast topic for catalogue changes, as today | The app (signed in, in the foreground) |
| Cloudflare Stream | Video storage, encoding, HLS delivery, thumbnails, captions, MP4 downloads | The dashboard uploads to it directly; it calls `video-webhook`; the app streams from it |
| RevenueCat | Subscriptions and coin-pack purchases on Google Play and the App Store | Its webhook goes to `revenuecat-webhook`, and the server reads its REST API |
| PostHog | Product analytics and experiments (feature flags) | The app |
| The dashboard | Next.js 16 on Vercel at talebrim.com: admin screens and the public legal pages. Guards admin pages with `requireAdmin()` (`dashboard:src/lib/auth.ts`) | Supabase (with the admin's Clerk token), `video-admin`, Cloudflare (tus upload) |

### 5.2 What runs where

| Concern | On the phone | On the server |
| --- | --- | --- |
| Who the viewer is | Clerk's session (secure store), or a guest with no session | Supabase verifies Clerk's token on every request; the functions verify it against Clerk's JWKS |
| Whether an episode may play | The unlock sheet and the lock icons (UX only) | `can_watch_episode()`, enforced when `playback` signs the URL |
| Coins | Shows the balance the server reports | `coin_lots` and `coin_transactions`, changed only by database functions |
| Subscription | RevenueCat's SDK, for display | The `entitlements` mirror and `has_active_plan()` (live since 2026-10-02) |
| Watch progress | Recorded in memory and sent in batches | `watch_progress`; the server sets `updated_at`, and the newest server write wins |
| Feed order | Ranked on the phone from catalogue, tastes, follows and history (section 12.1) | Aggregated statistics (`series_stats`) from v1.1 |
| Video | Player pool, preloading, captions display | Cloudflare encodes and delivers; `playback` signs |
| New-episode alerts | Permission, token, the tap | `notify-new-episodes`, run every minute |
| Secrets | None: only public `EXPO_PUBLIC_*` values | Function secrets and Vault |

### 5.3 Request paths and their targets

| Path | Round trips | Target (after the compute upgrade, section 19.1) |
| --- | --- | --- |
| Open the app (warm cache) | The cached catalogue renders at once; one refresh in the background | First frame within 1 s of the feed showing |
| Swipe to the next card | None: token and buffer were fetched ahead | First frame ≤ 300 ms |
| Episode ends, next one is open to this viewer | None: prefetched | Next episode's first frame ≤ 500 ms |
| Episode ends, next is locked, auto-unlock on | `unlock_episode()` + `playback` | ≤ 1.5 s |
| Open the unlock sheet | `unlock_quote()` (one call returns every number the sheet needs) | ≤ 400 ms |
| Open the comments sheet | `comments_feed()` (one call: the first 20 comments, with the viewer's own likes) | ≤ 600 ms |
| Post a comment | `post_comment()` | ≤ 800 ms, with the send button busy meanwhile; nothing shows as posted until the server says so |
| Like an episode | One insert or delete of the viewer's own row | The heart changes on the tap; the write finishes in the background within 800 ms, and a refusal puts the heart back |
| Coin purchase to balance updated | The store's sheet + `sync-purchases` | ≤ 3 s after the store confirms |

These are targets for v1. The app measures and reports them (section 13.5), so they get tuned rather than assumed.

---

## 6. Video

### 6.1 Requirements

1. **Adaptive HLS streaming that starts fast and survives weak networks.** Viewers are in Nigeria, the Philippines, Brazil and the US.
2. **Playback the server can refuse:** signed, expiring URLs for every episode, including free ones, so that locking an episode later takes effect.
3. **Uploads of large files from the browser** that survive dropped connections, and bulk uploads of a whole season.
4. **Captions** in English at least, and other languages over time.
5. **Thumbnails** for episode grids and posters.
6. **Downloadable files** for offline viewing (v1.1).
7. **Cost that grows with viewing,** with no large minimums.
8. **A webhook** that tells the server when a video is ready.

Supabase Storage meets only part of this. It stores files but does not encode or stream adaptively, so a streaming vendor is needed.

### 6.2 Cloudflare Stream and Mux compared

Facts from each vendor's documentation, read 2026-12-01 (section 21).

| | Cloudflare Stream | Mux |
| --- | --- | --- |
| Billing | "Minutes of video stored" and "minutes of video delivered", nothing else | Encoding, storage and delivery, each per minute, by quality level and resolution |
| Storage price | $5 a month per 1,000 minutes, prepaid in 1,000-minute steps | Basic quality: $0.0024 a minute a month at 720p, $0.003 at 1080p (1-month minimum per video) |
| Delivery price | $1 per 1,000 minutes ($0.001 a minute), same at every resolution | Basic: $0.0008 a minute at 720p, $0.001 at 1080p (lower above 500,000 minutes); the first 100,000 minutes each month are free |
| Encoding | "Ingress ... and encoding are always free" | Free at basic quality; plus quality costs $0.025–0.031 a minute at 720p–1080p |
| Monthly allowances | None stated | $20 usage credit a month on pay-as-you-go; prepaid "Launch" credits give $100 of usage for $20 |
| Signed playback | JWT (RS256) from a signing key, generated locally: "not a rate-limited operation". Expiry at most 24 hours. Optional allow or block by country or IP inside the token | JWT (RS256) from a signing key, generated locally; separate tokens for thumbnails and storyboards; any expiry |
| Thumbnails | `/thumbnails/thumbnail.jpg?time=…`; a signed URL is needed when the video requires one; animated GIF previews | Thumbnails, GIFs and storyboards, with their own token audience |
| Uploads from the browser | Direct creator uploads: a one-time URL; the tus resumable protocol for files over 200 MB; 30 GB maximum | Direct uploads: a resumable PUT in chunks that are multiples of 256 KB |
| Webhook | Fires when processing finishes (`state` `ready` with `readyToStream`, or `error` with a reason code). HMAC-SHA256 signature. One subscription per account | `video.asset.ready`, `.errored`, static rendition and caption-track events. HMAC signature. Retries for 24 hours |
| Captions | WebVTT upload (10 MB maximum). AI-generated in 12 languages (cs, nl, en, fr, de, it, ja, ko, pl, pt, ru, es); cost not stated | SRT or WebVTT upload. Auto-generated at no extra charge: en, es, it, pt, de, fr stable, more in beta; no translation |
| Offline files | MP4 downloads per video, signed with a `downloadable` claim. Resolution not stated. The docs disagree on billing ("the duration of the video each time" against "percentage of the file delivered") | MP4 renditions: "highest" generated free; 270p–2160p generated for a per-minute fee; downloads billed as streamed minutes; signed like playback |
| DRM | Not covered in the pages read (**verify** if needed) | Plus and premium quality (beta); not on basic |
| Quality analytics | Not covered | Mux Data is included, but its React Native SDK is for `react-native-video` (beta). There is none for `expo-video` |
| Edge presence where Talebrim's viewers are | Lists Lagos, 32 more African cities (Accra, Abidjan, Nairobi, Johannesburg…), 4 in the Philippines (Manila, Cebu, Cagayan de Oro, Tarlac City), 31 in Brazil | Mux "partners with multiple CDNs". The only named partners are in a 2019 post (Fastly, Highwinds). No Africa, Philippines or Brazil information |
| Fit with the dashboard | tus, the protocol the dashboard already uses for narration (`tus-js-client` in `dashboard:package.json`; dashboard AGENTS.md § Upload Rules) | Needs a chunked-PUT uploader (Mux's UpChunk, or our own) |
| Fit with the app | HLS URL into `expo-video` | Mux's own React Native guide uses `expo-video` |

### 6.3 Cost estimates

These are assumptions, to be replaced with real numbers after launch:
- **Episode length:** 1.5 minutes on average.
- **Launch:** 20 series of 60 episodes, so 1,800 minutes stored; 5,000 monthly viewers watching 60 minutes each, so 300,000 minutes delivered.
- **Growth:** 100 series, so 9,000 minutes stored; 50,000 monthly viewers watching 120 minutes each, so 6,000,000 minutes delivered.

| | Launch | Growth |
| --- | --- | --- |
| Cloudflare Stream | Storage $10 (a 2,000-minute step) + delivery $300 = **about $310 a month** | Storage $45 + delivery $6,000 = **about $6,045 a month** |
| Mux, basic, 720p | Storage $4.32 + delivery $160 (after 100,000 free minutes) − $20 credit = **about $144 a month** | Storage $21.60 + delivery at most $4,720 = **at most about $4,740 a month** (volume tiers lower this) |
| Mux, basic, 1080p | Storage $5.40 + delivery $200 − $20 = **about $185 a month** | Storage $27 + delivery at most $5,900 = **at most about $5,930 a month** |

Mux is cheaper:
- about half the price at launch;
- about 20% cheaper at growth if videos stay at 720p;
- roughly the same at 1080p.

Cloudflare's price doesn't change with resolution, so good connections get its full quality at the same price.

### 6.4 Recommendation: Cloudflare Stream, confirmed by a one-week test

Recommended: **Cloudflare Stream.** Reasons, in order:
1. **Playback in the core markets.**
   - Cloudflare documents servers in Lagos, across Africa, in the Philippines and in Brazil. Mux's pages say nothing about where its delivery network reaches.
   - Slow starts and stalls lose viewers faster than anything else in a feed app, and Nigeria is the market where that is most at risk.
2. **One flat price per minute,** whatever the resolution, with free encoding and no egress fees.
3. **Uploads use tus,** which the dashboard already uses.
4. **Signed tokens are made locally,** with no per-token API call and no rate limit. Country rules can be added if licensed content needs regional limits.
5. **AI captions in 12 languages,** including Portuguese and Spanish for Brazil and Latin America.

**The test, at stage 2 (one week, under $10):**
1. Upload the same 3 episodes to both vendors.
2. Play each 20 times on the owner's phone in Lagos, over Wi-Fi and over mobile data, with the measurement code the app will ship (section 13.5). Add a tester in the US or Brazil if one is available.
3. **Decision rule:** choose Mux if its median time to first frame and its stall rate are both within 10% of Cloudflare's, because it is cheaper at 720p. Otherwise, keep Cloudflare.

**Revisit the choice if:**
- **The owner licenses studio content that requires DRM.** Mux offers DRM on plus and premium quality (beta); DRM wasn't covered in the Cloudflare pages read.
- **The bill grows large enough that Mux's 720p delivery price matters.**

The data model is vendor-neutral (section 6.12), so switching changes one function and the dashboard's upload step, not the app.

### 6.5 The upload pipeline (Cloudflare)

1. **Request an upload.** The admin picks a video for an episode, or drops a whole batch, named so the numbers sort (`001.mp4`, `002.mp4`...). The dashboard calls the `video-admin` function with the file size and the episode.
2. **Create it at Cloudflare.** `video-admin` asks Cloudflare for a one-time tus upload URL, with three settings:
   - `maxDurationSeconds` set to the real limit;
   - signed URLs required;
   - the episode id as the name.

   It then records a `video_assets` row with the status `uploading`. Cloudflare counts the reserved duration as storage until the upload completes or expires, so the limit should be honest (section 6.9).
3. **Upload.** The browser sends the file with `tus-js-client`, with real progress, retry and resume, following the dashboard's existing rules for large files.
4. **Processing.** Cloudflare encodes the video and calls `video-webhook`, which checks the HMAC signature and the timestamp:
   - **Ready** (`ready` with `readyToStream`): it records the duration and size, sets the status to `ready`, and makes it the episode's video.
   - **Error:** it records the reason code (for example `ERR_DURATION_EXCEED_CONSTRAINT` or `ERR_MALFORMED_VIDEO`), and the dashboard shows it with Retry.
5. **Captions.** "Generate captions" asks Cloudflare for AI captions in the episode's language, or the admin uploads a WebVTT file. `video_assets.caption_languages` records the result.
6. **Publish.** The admin sets the episode live now or at a scheduled time. The dashboard refuses to publish an episode whose video isn't ready.
7. **Replace a video.** The new upload stays pending until ready, then becomes the episode's video. The old one is deleted at Cloudflare 7 days later by a cleanup job, so viewers in the middle of it aren't cut off. Captions belong to a video, so the new one needs its own: the dashboard generates them again, or takes the corrected WebVTT again, before the swap.

### 6.6 Playback security

1. **Signing.** Every episode's video requires a signed URL. `playback` (section 10.1) signs a JWT with the Cloudflare signing key held in its secrets:
   - expiry: 6 hours (Cloudflare allows at most 24);
   - the `downloadable` claim only for downloads.

   The token replaces the video id in the HLS and thumbnail URLs.
2. **Who gets a URL.** A guest gets URLs for free episodes only. A signed-in viewer gets them for whatever `can_watch_episode()` allows. A locked episode gets no URL at all.
3. **Batching.** The app asks for up to 10 episodes in one call, ahead of time (section 7.3).
4. **Storage.** The app keeps URLs in memory only, keyed by episode, until 10 minutes before they expire. They are never written to disk. This is today's rule for signed audio URLs (`src/lib/queries/audio.ts`).
5. **Refusal.** A refused segment (an expired token) triggers one fresh `playback` call, then an error state with Try again.

### 6.7 Captions

- Every episode should carry English captions. A share of viewers watch with the sound off, and captions are an accessibility requirement.
- AI captions are the baseline. The owner reviews them for the top series.
- **Display.** Talebrim draws captions itself, from the episode's WebVTT file, in a caption layer above the story text (design direction § 8). `playback` returns a signed caption URL for each language (section 10.1). The same layer serves offline episodes (v1.1), whose MP4 files carry no caption tracks, and lets the viewer choose the caption size. Its sync with the picture, within about 0.1 s through `timeUpdate`, is **verify** in the player prompt.
- **Fallback.** If the layer can't keep sync, `expo-video`'s own subtitle tracks (`availableSubtitleTracks`, `subtitleTrack`) are the fallback. That needs Cloudflare to list captions in the HLS manifest, which is **verify** (stage 2).

### 6.8 Posters and thumbnails

| Image | Where it lives | How it is served |
| --- | --- | --- |
| Series poster | Supabase Storage, new public `posters` bucket | Compressed to WebP in the browser before upload, served with a one-year `Cache-Control`, never reusing a path: today's cover rules (dashboard AGENTS.md § Upload Rules, "Cover images") |
| Episode thumbnail | Cloudflare Stream, at a chosen second | Signed URL from `playback` |
| Feed placeholder before the first frame | The episode thumbnail, or the poster | `expo-image`: posters cached in memory and on disk; signed thumbnails in memory only, because a signed URL never touches the disk (rule 7) |

### 6.9 What editors upload

So that every video looks right and costs what it should:
- **Format:** vertical 9:16, 1080 × 1920, H.264, AAC audio, MP4 with "fast start".
- **Length:** at most 10 minutes per episode. `maxDurationSeconds` is set to 600, since a reserved duration counts as storage until the upload ends.
- **Content:** no burned-in captions, because captions are added as tracks. A burned-in logo is the owner's choice.

### 6.10 Quality and the data saver

- **Normal viewing.** Adaptive streaming picks the quality for each network.
- **The data saver (Settings):**
  - caps quality at a low rendition;
  - shortens how far ahead the next card buffers;
  - allows downloads on Wi-Fi only (v1.1).
- **How quality gets capped is verify** (stage 2 and the player prompt): either by choosing a video track in `expo-video`, which lists `availableVideoTracks`, or with a vendor URL option.
- Data saver is a visible feature, because data cost matters in markets like Nigeria.

### 6.11 Offline downloads (v1.1)

Today's downloads system carries over (`src/lib/downloads/`):
- the resumable queue;
- an index tied to the account;
- the 30-day rule;
- deletion at sign-out.

What changes:
- **The file** becomes the episode's MP4 download (`/downloads/default.mp4`, signed with `downloadable: true`).
- **Playback** plays the local file in `expo-video`. Playing a `file://` URI isn't stated in Expo's page: **verify** in the player prompt.
- **Captions** use the downloaded WebVTT file (section 6.7).

Before turning downloads on, **confirm with Cloudflare**:
- **the MP4 resolution.** A full 1080p file is about 4–5 times the size of a 540p one, which matters for a 60-episode series;
- **how MP4 downloads are billed,** since its two pages disagree.

### 6.12 Vendor-neutral by design

- `video_assets` records `provider`, `provider_asset_id` and `provider_playback_id`.
- Only `video-admin`, `video-webhook` and `playback` know the vendor's API.
- The app only ever receives a URL.

Moving to Mux, or running both during the test, changes those three functions and the dashboard's upload component, and nothing else.

---

## 7. The player in the app

### 7.1 The library: `expo-video`

**Recommended:** `expo-video` (Expo's page for SDK 57 recommends `~57.0.5`).
- **Needs approval:** it is a new library, so it needs the owner's yes before it is installed. It isn't in `package.json` today.
- **It covers v1:** the SDK 57 documentation (read 2026-12-01) lists everything v1 needs:
  - HLS sources;
  - players created outside a view and released by hand;
  - `replaceAsync`;
  - playback-rate control;
  - subtitle and audio tracks;
  - picture-in-picture;
  - background playback;
  - `playToEnd`, `timeUpdate`, `statusChange` and `sourceLoad` events, and `onFirstFrameRender`;
  - buffer options;
  - `keepScreenOnWhilePlaying`;
  - DRM (FairPlay on iOS; Widevine, PlayReady and ClearKey on Android);
  - thumbnail generation.
- **It's in Expo Go.** Picture-in-picture and background playback need a new binary after the config plugin options are set.

**Why not `react-native-video`:**
- `expo-video` is Expo's own module, matched to SDK 57, and Mux's own React Native guide uses it.
- The one thing `react-native-video` would add is Mux Data's beta SDK, which doesn't matter with Cloudflare.

**What it replaces:**
- `expo-audio`, with its Android patch and `buildFromSource` entry, which is no longer needed (section 16);
- `expo-keep-awake`, replaced by `keepScreenOnWhilePlaying`.

### 7.2 The player pool and the feed list

- **A pool of three players** (previous, current, next), created with `createVideoPlayer(null)` and released with `release()` at sign-out and when the screen unmounts. Expo's page: "it is your responsibility to call the release() method".
  - The pool assigns sources with `replaceAsync`. On iOS, `replace` "can block" the UI thread.
  - Only the visible card and its neighbours hold a player. Every other card shows its thumbnail.
  - A player is never mounted in two `VideoView`s at once, which doesn't work on Android.
- **The feed** is a vertical paging list, one card per screen height, with a small render window. The active card is decided when the swipe settles, and only the active player plays.
- **`VideoView` settings:**
  - `nativeControls={false}` (our own overlay);
  - `contentFit="cover"`;
  - on Android, `surfaceType="textureView"` for feed cards. Expo documents this as the fix for overlapping `cover` views drawing outside their bounds. Its performance is **verify**.

### 7.3 Preloading and token prefetch

1. **Fetch URLs early.** The app asks `playback` for the next 5 feed items, and the next 3 episodes in the series player, before they're needed.
2. **Buffer the next card.** The next card's player gets its source as soon as the current one starts. Expo documents that a player fills its buffer even when it isn't connected to a view.
3. **Save data on preloads.** A preloaded player buffers only a few seconds ahead (`bufferOptions`), and the active player buffers more. The data saver shortens both.
4. **Hide the swap.** The thumbnail stays on screen until `onFirstFrameRender`, so a viewer never sees a black frame.

### 7.4 Gestures and controls

| Input | Action | Notes |
| --- | --- | --- |
| Tap | Pause or play | Gesture Handler tap, already installed. It waits for a double tap to fail first (about 250 ms) |
| Double-tap | Like the episode | The double tap and the single tap are exclusive, double first. A heart shows where the finger was (design direction § 6.2) |
| Press and hold | Play at 2× while held | `playbackRate`, pitch kept (`preservesPitch` defaults to true) |
| Drag on the progress bar | Scrub | Today's custom scrubber approach (`src/components/player/player-scrubber.tsx`) |
| Swipe up or down | Next or previous item | The list's own scrolling |
| Screen readers | Custom actions on the card: next story, previous story, play or pause, like, My List, episodes | Swipe gestures belong to the screen reader, so every gesture has an action |

### 7.5 Auto-advance

1. `playToEnd` shows the countdown into the next episode (section 4.2).
2. When the countdown ends, the next episode plays from its prefetched URL.
3. A locked next episode goes to the lock moment (section 4.3).
4. **The last episode of a series** shows an end card instead: "You've finished {series}", with three ways on:
   - two Picked for You series;
   - My List, for series that are still ongoing and not saved yet;
   - Back to Watch.
5. `loop` stays off.
6. **Never behind a sheet.** Opening the episodes or comments sheet pauses the episode, and closing it plays on from the same frame. The countdown doesn't start while a sheet is open (design direction § 15, change 16).

### 7.6 Leaving the app, picture-in-picture, sound and the screen

- **Leaving the app** pauses the episode, unless picture-in-picture starts. Picture-in-picture is a setting, on by default, using `allowsPictureInPicture` and `startsPictureInPictureAutomatically` (Android 12+ and iOS) with the config plugin's `supportsPictureInPicture`.
  - Whether iOS picture-in-picture also needs `supportsBackgroundPlayback` is **verify**.
- **Background audio** (sound with no picture) is off in v1.
- **The screen stays awake** while playing (`keepScreenOnWhilePlaying`).
- **Headphones and other apps.** Today's narration needed a patch to pause when headphones are unplugged and when another app plays sound (AGENTS.md, Decisions 2026-09-25 and 2026-09-30). `expo-video`'s behaviour in both cases isn't stated: **verify** on both phones in the first player prompt.

### 7.7 Captions and audio tracks

- **Captions are on by default.** The viewer can turn them off or change their size.
- The caption layer picks the viewer's language, falling back to English (section 6.7).
- A dubbed version can be offered as an extra audio track (`availableAudioTracks`) once the content exists.

### 7.8 Errors and retries

| Error | Handling |
| --- | --- |
| Token expired (a refused segment) | One fresh `playback` call |
| No network | Waits for the connection through the existing `onlineManager`, and shows today's offline state |
| Anything else | An error card with Try again, written in the interface's voice, never the raw error text (the prompt-26 rules) |

### 7.9 Measuring playback

From v1, every episode reports:
- **time to first frame:** from the card becoming active to `onFirstFrameRender`;
- **stalls:** returns to `loading` after the first frame, and their total time;
- **errors;**
- **context:** the network type (NetInfo) and the data saver setting.

The report is one event per episode at its end (section 13.2). Section 19.1's targets are checked against these numbers.

### 7.10 To verify on the phones, in the first player prompt

Each item is checked on both Android and iOS:
1. A `file://` MP4 plays offline (needed for downloads).
2. The caption layer keeps sync with the picture; and, for the fallback, Cloudflare's caption tracks appear in `availableSubtitleTracks`.
3. How to cap quality for the data saver.
4. Feed scrolling performance with `textureView` on Android.
5. Picture-in-picture on iOS, and whether background mode is needed for it.
6. Unplugging headphones pauses the episode, and another app's sound pauses it.
7. Three pooled players stay within memory on the owner's oldest test phone (an itel A662LM, Android 12).

---

## 8. The app's code

### 8.1 Layers

The rule stays as it is today (`docs/ARCHITECTURE.md` § 5.1): routes call hooks, hooks call `lib`, and `lib` holds no React. There is one Supabase client. Server data lives in TanStack Query, with query keys declared in one place. Client state lives in Zustand stores, one per concern.

### 8.2 Routes

```
src/app/
  _layout.tsx              providers, the age check gate, screen tracking, error boundary
  (tabs)/_layout.tsx       the custom tab bar (today's mechanics, restyled in the design step)
  (tabs)/index.tsx         Watch
  (tabs)/discover.tsx      Discover
  (tabs)/my-list.tsx       My List
  (tabs)/profile.tsx       Profile
  series/[id].tsx          series player (?episode=N), a full-screen modal over the tabs
  unlock/[episodeId].tsx   unlock sheet (native form sheet)
  episodes/[seriesId].tsx  episodes sheet (native form sheet)
  comments/[episodeId].tsx comments sheet (native form sheet)
  comment-name.tsx  blocked-accounts.tsx         the name shown with comments; blocks
  sign-in.tsx  verify.tsx  sso-callback.tsx     sign-in, as a modal for guests
  age-check.tsx  tastes.tsx
  coins.tsx  unlimited.tsx  wallet.tsx  rewards.tsx
  search.tsx  updates.tsx  alerts.tsx  settings.tsx  support.tsx
  downloads.tsx            (v1.1)
  health.tsx               owner-only development probe (kept)
  +not-found.tsx
```

### 8.3 Library modules

| Module | Job | Comes from |
| --- | --- | --- |
| `lib/video/pool.ts` | The three-player pool | New |
| `lib/video/tokens.ts` | Prefetching URLs and the in-memory cache | New (the never-persist rule from `lib/queries/audio.ts`) |
| `lib/video/rules.ts` | Next episode, countdown, end card and preload decisions (pure, tested) | New (the shape of `lib/audio/rules.ts`) |
| `lib/progress/writer.ts` | The one writer of `watch_progress` | Adapted from `lib/parity/writer.ts` |
| `lib/feed/rank.ts` | Feed and Picked for You ranking with reasons | Adapted from `lib/recommend.ts` |
| `lib/coins/rules.ts` | The unlock sheet's state, "≈ N episodes", the rest-of-series price display (pure, tested) | New (the shape of `lib/paywall.ts`) |
| `lib/rewards/rules.ts` | Streak, ladder and local-day display (pure, tested) | New |
| `lib/comments/rules.ts` | The comments sheet's states, the count's label ("86", "1.2K"), a comment's age ("2 h"), what a comment's menu offers, the server's answers read as untrusted data (pure, tested) | New |
| `lib/revenuecat.ts`, `lib/billing.ts` | Billing, store words, plans, now also coin packs | Kept, extended |
| `lib/server-plan.ts` | Calls `sync-purchases` after a purchase, once per session, and when access looks wrong | Adapted |
| `lib/push.ts`, `lib/alerts.ts` | Alerts | Kept; new channel and wording |
| `lib/updates.ts` | The Updates inbox | Adapted (episodes, series) |
| `lib/catalog-sync.ts` | Live catalogue changes | Adapted (new topic and payload) |
| `lib/supabase.ts`, `lib/token-age.ts` | The client and fresh Clerk tokens | Kept. Guests send no token |
| `lib/session.ts` | Sign-out clean-up | Adapted (section 8.8) |
| `lib/query-client.ts`, `lib/query-keys.ts`, `lib/query-status.ts` | Cache, keys, status helpers | Kept; keys rewritten |
| `lib/analytics.ts` | PostHog, explicit events only | Kept; new event map (section 13.2) |
| `lib/developer.ts`, `lib/dev-preview.ts`, `lib/confirm.ts`, `lib/format.ts`, `lib/ids.ts`, `lib/support.ts`, `lib/profile.ts`, `lib/auth-errors.ts` | Shared helpers | Kept or lightly adapted |
| `lib/downloads/*` | Offline episodes | Adapted in v1.1 |

### 8.4 Stores

| Store | Holds | Persisted | Comes from |
| --- | --- | --- | --- |
| `device` | Age check passed | Yes, per phone | Adapted from `splash-store` |
| `progress` | The in-session watch positions, each with the server time it last saw and a dirty flag | No (session only) | Adapted from `parity-store`; only the progress writer writes it (section 8.7) |
| `player-settings` | Autoplay next, data saver, captions on and size, picture-in-picture | Yes, per phone | New (the role `reader-store` had) |
| `tastes` | Picked tags | Yes. Per phone for guests; for signed-in viewers, also in `viewer_profiles` | Adapted from `onboarding-store` |
| `guest-progress` | A guest's progress (last 200 episodes) | Yes, per phone; uploaded and cleared at sign-in | New |
| `search` | Recent searches | Yes, cleared at sign-out | Kept |
| `notifications` | The alerts ask was answered, alerts on | Yes, cleared at sign-out | Kept |
| `updates` | When Updates was last seen | Yes, cleared at sign-out | Kept |
| `downloads` | The offline index | Yes, cleared at sign-out | Kept (v1.1) |
| `parity`, `playback`, `reader` | — | — | **Retired** |

Every persisted store keeps the existing rule: a `version` and a `migrate` function from its first commit.

### 8.5 Server data in the cache

- **The catalogue is persisted** (series, episodes, tags, config), as today, for 24 hours under the viewer's own key, so a warm start paints at once.
- **Never persisted:**
  - playback URLs;
  - unlock quotes;
  - coin balances and history, refetched on focus with a short `staleTime`;
  - comments, fetched again each time the sheet opens;
  - entitlement answers (as today).
- **Writes:**
  - follows and progress use their writers;
  - a like is the viewer's own row, inserted or deleted at once and put back if the server refuses, one episode at a time (today's `use-my-list.ts` pattern);
  - coins and rewards change only through database functions, followed by an invalidation of the balance key;
  - comments, likes, reports and blocks change only through their database functions, followed by an invalidation of that episode's comments key.

### 8.6 Guests in the app

| Area | A guest | Signed in |
| --- | --- | --- |
| Supabase requests | No token: the `anon` role, which can read the catalogue views and `series_stats`, call `reader_config()`, and read comments through `comments_feed()` and `comment_replies()`; nothing else (section 9.10). A guest's access to an episode comes from `playback` | Clerk token |
| Playback | Free episodes only | Whatever `can_watch_episode()` allows |
| RevenueCat | Not configured (no anonymous customers) | Logged in with the Clerk user id, as today |
| PostHog | Anonymous id | Identified at sign-in, reset at sign-out (today's rule) |
| Progress | `guest-progress` store | `watch_progress` |
| Reading comments | Yes, on the episodes they can open, through `comments_feed()` | The same, without the accounts they blocked |
| My List | History, from the phone's own progress; Saved asks them to sign in | Both, from the account |
| Updates | New series; a line inviting them to sign in for their series' new episodes | Both |
| Likes, My List, commenting (and liking comments, reporting, blocking), unlock, buy, rewards, wallet, alerts | The sign-in sheet | Available |

### 8.7 The watch-progress writer

This is the parity writer's proven design (AGENTS.md § Read/listen parity, prompt 16), reduced to one medium:
- **The module.** One module owns `watch_progress`. Its queue and timers are module state, so unmounting a screen never cancels a write.
- **Recording.** A position is kept in memory at once.
- **Sending.** Positions are debounced: 2 seconds, at most 10 seconds between sends, 3 attempts. They are flushed on pause, episode change, leaving the app and sign-out.
- **Conflicts.** The server sets `updated_at`, and the newest server write wins. Device clocks are never compared.
- **Finished.** An episode counts as finished at 90% watched, or at `playToEnd`.
- **Failures.** A failed send never loses the local position.

### 8.8 Signing out

The order is today's `clearUserScopedState()` (`src/lib/session.ts`), adapted:
1. Stop and release the player pool.
2. Flush progress, waiting at most 2 seconds.
3. Release the push token.
4. Clear the query cache and the URL cache.
5. Reset analytics.
6. Log out of RevenueCat.
7. Clear each viewer's own stores.
8. Delete downloads (v1.1).

Phone-level settings stay: the age check, the data saver and captions.

### 8.9 Live catalogue changes

Today's design is kept (`src/hooks/use-catalog-sync.ts`):
- **The channel.** A private Realtime channel, joined while signed in and in the foreground, with fresh tokens and backoff.
- **The signal.** Triggers on `series`, `episodes`, `series_tags` and `video_assets` broadcast the changed ids.
- **The topic.** It is new (section 9.12), so the old app's handler never sees the new shape during the transition.

A scheduled episode becoming visible isn't a database write, so `notify-new-episodes` broadcasts it when its time passes (section 10.6).

Guests don't join Realtime. They refresh when the app returns to the foreground.

### 8.10 Libraries to add and remove

| Change | Library | Why | Approval |
| --- | --- | --- | --- |
| Add | `expo-video` | The player | **Approved** 2026-12-02 |
| Add | `expo-haptics` | Light feedback on press-and-hold, likes, My List and unlock | **Approved** 2026-12-02 |
| Add (iOS) | `expo-apple-authentication` | Native Sign in with Apple (prompt 28's question 2: native) | **Approved** 2026-12-02 |
| Add | `expo-clipboard` | "Copy text" in a comment's menu (design direction § 10.15) | **Approved** 2026-12-02 |
| Add | `@posthog/react-native-plugin`, and `posthog-react-native` at the version it needs | Native crash capture (section 13.5) | **Approved** 2026-12-02 |
| Remove | `expo-audio`, its patch and `buildFromSource` entry, and `patch-package` if no other patch remains | No narration | Part of this plan |
| Remove | `expo-keep-awake` | `keepScreenOnWhilePlaying` replaces it | Part of this plan |
| Keep | `expo-blur`, `expo-glass-effect`, `expo-image`, `expo-file-system`, `expo-notifications`, `react-native-purchases`, `posthog-react-native`, Gesture Handler, Reanimated | Still used | — |
| Owner's call | `expo-symbols`, `@expo/ui` | Declared, imported nowhere (`docs/ARCHITECTURE.md` § 21.3) | — |

---

## 9. Data model

Every table, view and function below is **new and additive**. Nothing existing is altered until stage 7 (section 17). Migrations are written, tested and pushed from the dashboard repository, each with the owner's yes. Enum values, status words and limits are given exactly; column types are what the migrations will use.

A viewer is identified as today: `user_id text`, the Clerk user id from `auth.jwt() ->> 'sub'`, never a `uuid`. There is no viewers table.

### 9.1 How the tables relate

```
 series 1──n episodes ──► video_assets (the current video; a replacement waits as "pending")
 series n──n tags            through series_tags
 series 1──1 series_stats    (hourly aggregates, no personal data)

 viewer 1──n watch_progress n──1 episodes
 viewer 1──n follows        n──1 series
 viewer 1──n episode_likes  n──1 episodes   (one for each viewer on each episode; section 12.7)
 viewer 1──1 viewer_profiles (tastes)

 viewer 1──n comments       n──1 episodes   (replies one level deep; section 12.6)
 viewer 1──n comment_likes, comment_reports, viewer_blocks
 viewer 1──1 commenters      (the name shown with comments; any suspension)

 viewer 1──1 coin_accounts
 viewer 1──n coin_lots        (each credit; purchased or earned)
 viewer 1──n coin_transactions (the history the viewer sees)
 viewer 1──n episode_unlocks n──1 episodes   (permanent)
 viewer 1──n daily_checkins, task_claims

 app_config (one row) · coin_packs (store product → coins) · reward_tasks
```

### 9.2 Catalogue tables (written by the dashboard)

**`series`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` primary key | |
| `slug` | `text` unique, not null | For share links (v1.1): lowercase, hyphens |
| `title` | `text` not null | Stored as typed; the app formats it for display |
| `logline` | `text` | One line, at most 120 characters |
| `synopsis` | `text` | |
| `maturity` | the existing maturity enum (`general`, `mature_17`) | Every label reads "Mature 18+" (today's rule) |
| `status` | the existing status enum (`draft`, `published`) | |
| `poster_path`, `poster_width`, `poster_height` | `text`, `int`, `int` | In the `posters` bucket; no path shows a placeholder |
| `coins_per_episode` | `int` not null, > 0 | Defaults from `app_config` when the series is created |
| `free_episode_count` | `int` not null, ≥ 0 | Used when episodes are created (trigger, 9.9) |
| `release_status` | `text`: `ongoing` or `complete` | |
| `original_language` | `text` (BCP 47) | |
| `is_dubbed` | `boolean` default `false` | |
| `audio_language` | `text` (BCP 47), nullable | The language spoken in the video when it is dubbed; empty means `original_language`. Generated captions need it |
| `production_type` | `text`: `live_action`, `animation` or `ai`, nullable | The open content-source question |
| `feature_rank` | `int` nullable | Editorial order for viewers with no history (lowest first) |
| `published_at` | `timestamptz` | Stamped on the first publish by a trigger: today's `books.published_at` design (migration `20261006190100`) |
| `created_at`, `updated_at` | `timestamptz` | `set_updated_at()` |

**`episodes`**

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` primary key | |
| `series_id` | `uuid` → `series`, on delete cascade | |
| `number` | `int` not null, > 0 | Unique with `series_id` |
| `title` | `text` nullable | Shown as "Episode 3" when empty |
| `access` | `text`: `free` or `locked`, not null | Set on insert from the series' free count (9.9). After that, only the dashboard's choice counts: an episode's own access decides, never its number (AGENTS.md, Decisions 2026-09-30) |
| `publish_at` | `timestamptz` nullable | No value means a draft; a past time means live; a future time means scheduled |
| `video_asset_id` | `uuid` → `video_assets`, on delete restrict | The current video |
| `pending_video_asset_id` | `uuid` → `video_assets`, nullable | A replacement being processed |
| `created_at`, `updated_at` | `timestamptz` | |

**`video_assets`** (written by `video-admin` and `video-webhook`; admins can read)

| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` primary key | |
| `provider` | `text`: `cloudflare_stream` or `mux` | |
| `provider_asset_id` | `text` not null | Cloudflare's video id; unique with `provider` |
| `provider_playback_id` | `text` nullable | Mux only |
| `status` | `text`: `uploading`, `processing`, `ready` or `error` | |
| `error_reason` | `text` | The vendor's reason code |
| `duration_seconds` | `numeric` | From the webhook |
| `size_bytes` | `bigint` nullable | The uploaded file's size, from the webhook |
| `width`, `height` | `int` | Portrait expected; the dashboard warns otherwise |
| `caption_languages` | `text[]` default empty | |
| `download_status` | `text`: `none`, `processing`, `ready` or `error` | v1.1 |
| `thumbnail_seconds` | `numeric` default `1` | |
| `delete_after` | `timestamptz` nullable | Set when replaced; a cleanup job deletes the video at the vendor |
| `created_by` | `text` | The admin's Clerk id |
| `created_at`, `updated_at` | `timestamptz` | |

**`tags`** and **`series_tags`**

| Table | Columns |
| --- | --- |
| `tags` | `id uuid` primary key; `slug text` unique; `label text` not null; `kind text` (`genre` or `trope`); `sort int`; `is_active boolean`; `created_at`, `updated_at` |
| `series_tags` | `series_id` → `series` (cascade); `tag_id` → `tags`; `position int` (the first tag is the series' main one); primary key (`series_id`, `tag_id`) |

**`app_config`** (one row, `id = 1`)

| Column | Notes |
| --- | --- |
| `default_free_episodes`, `default_coins_per_episode` | Defaults for new series |
| `rest_of_series_discount_pct` | 0–50 |
| `daily_reward_ladder` | `int[]` of exactly 7 values |
| `streak_saver_per_week` | Default 1 |
| `earned_coin_expiry_days` | > 0 |
| `wait_unlock_enabled`, `wait_unlock_hours` | Free after a wait |
| `ad_unlocks_per_day`, `ad_coin_reward`, `ad_coin_views_per_day` | v2; 0 until ads exist |
| `poster_cdn_domain` | Builds poster URLs (today's `public_cdn_domain` idea) |
| `min_supported_app_version` | A release can ask older builds to update |
| `social_proof` | `jsonb`: the thresholds of section 12.2 (when a follower count shows, the "Rising" rule, the minimum for "Top 10 in a tag") |
| `updated_at` | |

Viewers read it only through `reader_config()`, which returns the subset the app needs.

**`coin_packs`**

| Column | Notes |
| --- | --- |
| `product_id` `text` primary key | The store product id, the same string on both stores (section 11.3) |
| `coins` `int` > 0, `bonus_coins` `int` ≥ 0 | What the server credits |
| `is_first_top_up` `boolean` | At most one active (partial unique index) |
| `badge` `text` nullable: `best_value` | |
| `sort`, `is_active` | |

There is no price column: prices come from the store.

**`reward_tasks`**

| Column | Notes |
| --- | --- |
| `slug` `text` primary key | For example `follow_three`, `watch_five_today` |
| `label`, `description` | |
| `coins` `int` | |
| `cadence` `text`: `once` or `daily` | |
| `rule` `jsonb` | Parameters the server checks, for example `{"type":"follows","count":3}` |
| `sort`, `is_active` | |

### 9.3 Viewer tables (the app writes its own rows)

| Table | Columns | Keys and indexes |
| --- | --- | --- |
| `watch_progress` | `user_id text` (defaults to the caller's id); `episode_id` → `episodes` (cascade); `series_id` → `series` (cascade, copied for history); `position_seconds numeric ≥ 0`; `duration_seconds numeric`; `completed boolean`; `updated_at` (set by the server on every write); `created_at` | Primary key (`user_id`, `episode_id`); (`user_id`, `updated_at desc`); (`user_id`, `series_id`) |
| `follows` | `user_id text`; `series_id` → `series` (cascade); `created_at` | Primary key (`user_id`, `series_id`); (`series_id`) for alerts |
| `episode_likes` | `user_id text` (defaults to the caller's id); `episode_id` → `episodes` (cascade); `series_id` → `series` (cascade, copied so one query reads a series' likes); `created_at` | Primary key (`user_id`, `episode_id`); (`user_id`, `series_id`) |
| `viewer_profiles` | `user_id text` primary key; `taste_tag_ids uuid[]`; `created_at`, `updated_at` | |

The comment tables aren't here, because the app never writes them directly: they change only through server functions, and are listed with their rules in section 12.6.

### 9.4 Money and reward tables (written only by server functions)

| Table | Columns | Keys and indexes |
| --- | --- | --- |
| `coin_accounts` | `user_id text` primary key; `auto_unlock boolean` default false; `debt int ≥ 0` (coins owed after a refund of coins already spent); `first_top_up_at timestamptz` (no value means eligible for the first top-up pack); `reward_timezone text` (IANA name); `last_timezone_change_at`; `created_at`, `updated_at` | |
| `coin_lots` | `id uuid`; `user_id`; `bucket`: `purchased` or `earned`; `original_amount int > 0`; `remaining int ≥ 0`; `expires_at` (always empty for `purchased`); `source`: `purchase`, `daily_reward`, `task`, `ad`, `referral` or `admin`; `source_ref text` (store transaction id, check-in key, task claim key...); `created_at` | Unique (`source`, `source_ref`) for idempotency; (`user_id`, `bucket`, `expires_at`) where `remaining > 0` |
| `coin_transactions` | `id uuid`; `user_id`; `kind`: `credit`, `spend`, `expire`, `refund` or `adjust`; `amount int` (signed); `balance_after int`; `episode_id`, `series_id`, `lot_id` (nullable); `note text` (product id, task, admin reason); `created_at` | (`user_id`, `created_at desc`) |
| `episode_unlocks` | `user_id`; `episode_id` → `episodes`, **on delete restrict**; `series_id`; `source`: `coins`, `rest_of_series`, `wait`, `ad`, `gift` or `admin`; `coins_spent int`; `created_at` | Primary key (`user_id`, `episode_id`); (`user_id`, `series_id`, `source`, `created_at`) for the wait rule |
| `daily_checkins` | `user_id`; `local_date date`; `streak_day int` (1–7); `coins int`; `used_streak_saver boolean`; `created_at` | Primary key (`user_id`, `local_date`) |
| `task_claims` | `user_id`; `task_slug` → `reward_tasks`; `period_key text` (`once`, or the local date); `coins int`; `created_at` | Primary key (`user_id`, `task_slug`, `period_key`) |
| `coin_pending_refunds` | `source_ref text` (the store transaction id); `user_id`; `received_at` | Primary key (`source_ref`). A refund that arrived before its purchase; applied and deleted when the purchase is credited |

**The delete rule.** `episode_unlocks` restricts deletes. Once anyone has unlocked an episode, the dashboard can't delete it (or its series) by accident; it replaces the video instead (section 14.5). Unlocks are permanent, as today.

### 9.5 Tables kept from today

| Table | Use |
| --- | --- |
| `entitlements`, with `has_active_plan()` | The server's copy of who subscribes (migration `20261002120000`), unchanged except the entitlement id (section 11.2) |
| `push_tokens`, with `set_push_token()` | Unchanged (platform label since migration `20261006190000`) |
| `push_tickets` | Reused by the new alert job |
| `activity_log` | The dashboard's audit trail; new admin actions are logged here. It gains nullable `series_id` and `episode_id` (on delete set null) beside `book_id` and `chapter_id`, so a new entry can name what it changed (the catalogue migration) |

The new alert job gets its own two server-only state tables, `episode_alerts` and `series_alerts`, shaped like today's `chapter_alerts` and `book_alerts`.

### 9.6 `series_stats`

Computed every hour by a scheduled job from `watch_progress` and `follows`. It holds aggregates only and no personal data.

| Column | Notes |
| --- | --- |
| `series_id` | Primary key |
| `viewers_24h`, `viewers_7d` | Distinct viewers who started an episode |
| `completions_7d` | Finished episodes |
| `follows_total` | |
| `rank_24h`, `rank_in_main_tag_24h` | Used only above the thresholds in section 12.2 |
| `updated_at` | |

Everyone can read it.

### 9.7 The views viewers read

| View | Rows | Columns |
| --- | --- | --- |
| `series_catalog` | Published series | Everything from `series` that the app shows, plus: `tags` (a JSON list of each tag's id, slug, label, kind and `sort`, in the series' own order: the ids are what `viewer_profiles.taste_tag_ids` stores, and `sort` orders Discover's tag strip as the dashboard set it); `episode_count` (live episodes with a ready video); `free_episode_count` (live free ones); `latest_episode_at` |
| `episodes_catalog` | Live episodes: series published, `publish_at` reached, current video ready | `id`, `series_id`, `number`, `title`, `access`, `duration_seconds`, `published_at`, `has_captions`, `thumbnail_seconds`. **No vendor ids** |

Both views follow today's catalogue pattern (migration `20261002130000`): they run as their owner with `security_barrier`, so a caller's filter never runs before the published filter. Unlike today's catalogue views, `anon` gets `SELECT` too. That is guest viewing, a deliberate change.

### 9.8 Database functions

Every function below is `security definer` with `set search_path = ''`. `EXECUTE` is granted only to the roles listed and revoked from `public` and `anon` otherwise. The project's default privileges hand `anon` `EXECUTE` on new functions, which a verify script caught on 2026-09-28 (AGENTS.md).

Every money and reward function takes a transaction-scoped advisory lock on the viewer. The archived wait-for-free design proved this: five simultaneous claims gave exactly one unlock (AGENTS.md, Decisions 2026-10-03).

| Function | Called by | What it does |
| --- | --- | --- |
| `reader_config()` | anon, authenticated | Returns the app-facing keys of `app_config`: among them `min_supported_app_version` and the thresholds of section 12.2, and, from the comments group, `comments_enabled`. Never the comment word list or the limits |
| `can_watch_episode(p_episode_id)` | authenticated; used inside others (a guest's answer comes through `playback`) | Returns `free`, `unlocked`, `member`, `locked` or `unavailable`. **The one lock rule:** free by the episode's own access, or unlocked by the viewer, or the viewer subscribes (`has_active_plan()`). It is today's `resolveChapterState()` rule (`src/types/states.ts`), moved to the server |
| `unlock_quote(p_episode_id)` | authenticated | Everything the unlock sheet shows, in one call: the state, the price, the balance (purchased, earned, debt), how many episodes are left and their discounted price, the wait status and seconds left, first top-up eligibility, and `auto_unlock` |
| `unlock_episode(p_episode_id, p_expected_price)` | authenticated | Spends and unlocks in one transaction. Answers `unlocked`, `already_open`, `insufficient` (with the balance), `price_changed` (with the new price) or `unavailable` |
| `unlock_rest_of_series(p_series_id, p_expected_price)` | authenticated | The same, for every remaining locked live episode, at the discounted price |
| `set_auto_unlock(p_on)` | authenticated | |
| `coin_summary()` | authenticated | The balance by bucket, any debt, and the next earned coins to expire, with dates |
| `coin_history(p_before, p_limit)` | authenticated | The viewer's transactions, newest first |
| `claim_daily_reward(p_timezone)`, `daily_reward_status(p_timezone)` | authenticated | Section 11.8 |
| `claim_wait_unlock(p_episode_id)`, `wait_unlock_status(p_series_id)` | authenticated | Section 11.9, adapted from the archived design (migration `20261003120000`, `docs/v2/README.md`) |
| `claim_task(p_slug)`, `task_status()` | authenticated | The server checks the task's rule |
| `merge_guest_progress(p_rows jsonb)` | authenticated | Inserts a guest's progress; the server's existing rows win |
| `continue_watching(p_limit)` | authenticated | Latest progress per series, with the episode to resume |
| `playback_grants(p_user_id, p_episode_ids)` | service_role (`playback`) | For each episode: `episode_id`, `access` (`can_watch_episode()`'s answer for that viewer, or a guest when the id is empty), `video_asset_id`, `provider_asset_id`, `thumbnail_seconds` and `caption_languages`. Vendor ids leave the database only through `playback` |
| `credit_coin_purchase(...)`, `refund_coin_purchase(...)` | service_role | Idempotent by store transaction id (section 11.4) |
| `admin_viewer_summary(p_user_id)`, `admin_adjust_coins(p_user_id, p_amount, p_bucket, p_reason)` | admins only (`is_admin()`) | Support tools. Every adjustment is written to `coin_transactions` and `activity_log` |
| `expire_earned_coins()` | service_role, daily | |
| `compute_series_stats()` | service_role, hourly | |
| `notify_find_new_episodes()`, `notify_due_series()`, `notify_mark_episodes_sent()` | service_role | The alert job's three steps, today's design. The last is named apart from today's `notify_mark_sent()`, which has the same argument types and keeps serving the reader's job until stage 7 |
| `has_active_plan()`, `set_push_token()` | existing | Unchanged |

### 9.9 Triggers

| Trigger | Does |
| --- | --- |
| `set_updated_at()` | On `series`, `episodes`, `video_assets`, `tags`, `app_config`, `coin_packs`, `coin_accounts`, `viewer_profiles` |
| Progress clock | Before insert or update on `watch_progress`, sets `updated_at = now()` and overwrites whatever the client sent: today's `reading_positions` trigger (migration `20260924190305`) |
| First publish | Stamps `series.published_at` once |
| Default access | Before insert on `episodes`: when `access` is missing, `free` for numbers up to the series' `free_episode_count`, otherwise `locked` |
| Catalogue broadcast | Statement-level, after writes on `series`, `episodes` and `series_tags`, and after `video_assets` becomes `ready`. Sends the changed ids on the new Realtime topic. Built so it can never fail the write, today's `broadcast_catalog_change()` design (migration `20260923000002`) |

### 9.10 Who may do what

| Object | anon (guest) | authenticated (viewer) | admin (dashboard) | service_role (functions) |
| --- | --- | --- | --- | --- |
| `series`, `episodes`, `tags`, `series_tags` | — | — | all | all |
| `video_assets` | — | — | read (writes through `video-admin`) | all |
| `series_catalog`, `episodes_catalog` | read | read | read | read |
| `app_config` | through `reader_config()` | through `reader_config()` | all | all |
| `coin_packs`, `reward_tasks` | — (buying and rewards need an account) | active rows | all | all |
| `series_stats` | read | read | read | all |
| `watch_progress`, `follows` | — | own rows: read, insert, update, delete | — | all |
| `episode_likes` | — | own rows: read, insert (a live episode only), delete | — | all |
| `episode_like_counts` | — (read through `episodes_catalog`) | — (read through `episodes_catalog`) | read | all |
| `viewer_profiles` | — | own row: read, insert, update | — | all |
| `coin_accounts`, `coin_lots`, `coin_transactions`, `episode_unlocks`, `daily_checkins`, `task_claims` | — | own rows, **read only** (changes go through functions) | through admin functions | all |
| `comments`, `comment_likes`, `comment_reports`, `viewer_blocks`, `commenters`, `episode_comment_counts` | — (reads through `comments_feed()`) | — (reads and writes through the comment functions, section 12.6) | through the moderation functions | all |
| `entitlements` | — | — | — | all (unchanged) |
| `push_tokens` | — | own row read; writes through `set_push_token()` | — | all (unchanged) |

- **"Own rows"** uses today's policy shape: `user_id = (select auth.jwt() ->> 'sub')`. Supabase's advisor flags it as a false positive (AGENTS.md, Decisions 2026-09-23).
- **No admin branch on per-user tables.** As today, per-user tables have no `is_admin()` branch; support reads go through `admin_viewer_summary()`.

### 9.11 Storage

| Bucket | Access | Rules |
| --- | --- | --- |
| `posters` (new) | Public read; admins write | WebP, one-year `Cache-Control`, a new path for every upload |
| `captions` (new) | Private. Written by the video functions with the service role; read by viewers only through signed URLs that `playback` returns; admins read | WebVTT copies at `<video_asset_id>/<language>.vtt`. Cloudflare serves caption files only through its API, with the API token, so the app reads these copies instead |
| `covers`, `audio`, `scripts` | Legacy | Unchanged until stage 7 |

### 9.12 Realtime

- **A new private topic** for the new catalogue. The name is fixed in its prompt.
- **Access:** a select-only policy for signed-in viewers, and no insert policy.
- **The payload** carries ids only: `{ series_ids, episode_ids }`.
- **The old topic,** `catalog`, keeps serving the old app until stage 7.

### 9.13 Proving the access rules

Each migration group gets a verify script in `dashboard:supabase/verify/`, written as today's are:
- it plays the part of a guest, two viewers, a subscriber, an admin and `service_role`;
- it rolls everything back;
- it runs live.

| Script | Proves |
| --- | --- |
| `drama_catalog_rls.sql` | Drafts, scheduled episodes and episodes without a ready video are invisible; no vendor ids leak; guests read the catalogue |
| `drama_viewer_rows_rls.sql` | Own rows only; the progress clock overrides the client; a like needs a live episode, counts once for each viewer, and the count follows every like and delete |
| `drama_coins.sql` | Spend order (earned first, soonest expiry first); expiry; idempotent credit; refund with debt; price changes; five simultaneous unlocks give one |
| `drama_rewards.sql` | Local day boundaries; the timezone-change rule; the streak saver; the wait rule |
| `drama_playback_grants.sql` | Free, unlocked, member, locked and unavailable, for each role |

Every existing script must still pass, unchanged. Today's counts:

| Script | Checks |
| --- | --- |
| `reader_tables_rls` | 47 |
| `new_chapter_alerts_rls` | 67 |
| `audio_read_policy` | 27 |
| `entitlements_rls` | 31 |
| `locked_text_rls` | 29 |
| `books_published_at` | 31 |

### 9.14 Generated types

After every migration, `src/types/database.ts` is regenerated in both repositories, and the diff must show additions only until stage 7. That diff is the proof a migration was additive. It is never edited by hand.

---

## 10. Server functions and scheduled jobs

All Edge Functions live in `dashboard:supabase/functions/`. Each is deployed with Supabase's own JWT check off, and checks its own credential (today's rule, AGENTS.md § Connecting, "Edge Functions"). A Clerk token is verified against Clerk's JWKS with `jose`, as `delete-account` does today.

### 10.1 `playback` (new)

| | |
| --- | --- |
| Called by | The app, with or without a Clerk token |
| Input | `{ episode_ids: uuid[] (1–10), kind: "stream" or "download" }` |
| Steps | 1. Verify the token if present; a guest has no user id. 2. Call `playback_grants(user_id, episode_ids)`: one query returning each episode's access state and video id. 3. For every playable episode, sign a Cloudflare JWT locally with the signing key: 6 hours, plus `downloadable` for downloads. 4. Build the HLS and thumbnail URLs (and the MP4 URL for downloads) |
| Output | Per episode: `status` (`free`, `unlocked`, `member`, `locked` or `unavailable`), and for playable ones `hls_url`, `thumbnail_url`, `caption_urls` (one per language), `download_url` (downloads only) and `expires_at` |
| Rules | Guests get free episodes only. Nothing is cached on the server. Logs hold counts and codes, never URLs or tokens |

### 10.2 `video-admin` (new)

| | |
| --- | --- |
| Called by | The dashboard, with the admin's Clerk token. Rejects any token whose nested `metadata.role` isn't `admin` (rule 4) |
| Actions | `create_upload` (a tus one-time upload URL plus a `video_assets` row; section 6.5); `generate_captions` (language); `upload_captions` (a WebVTT file); `enable_download` (v1.1); `delete_asset`; and the daily clean-up of section 10.9, called by the schedule with its own secret rather than an admin's token |
| Why a function | The Cloudflare API token lives in one place, beside the signing key. The dashboard never holds it |

### 10.3 `video-webhook` (new)

| | |
| --- | --- |
| Called by | Cloudflare, when processing finishes (one webhook per Cloudflare account) |
| Checks | The `Webhook-Signature` header: HMAC-SHA256 of `time + "." + body` with the webhook secret, compared in constant time. Cloudflare gives no tolerance, so requests older than 5 minutes are refused |
| Does | Updates the `video_assets` row: status, duration, size and error reason. Promotes a ready pending video to the episode's current video, and marks the old one for deletion. It is idempotent, so a repeat changes nothing |

### 10.4 `sync-purchases` (new; replaces `sync-entitlement` for the new app)

- **Called by:** the app, with the viewer's Clerk token:
  - after any purchase or restore;
  - once per session;
  - whenever access looks wrong (today's three triggers, `src/lib/server-plan.ts`).
- **Does:** asks RevenueCat's REST API about the customer, then:
  - writes the `entitlements` mirror exactly as today's shared module (`dashboard:supabase/functions/_shared/entitlements.ts`);
  - credits every coin purchase not yet credited through `credit_coin_purchase()`.
- **Answers** `{ active, expires_at, balance }`.
- **Keeps a throttle, shortened:** a call within 3 seconds of the viewer's last sync answers from the table, so a purchase's balance still meets section 5.3's 3-second target; the call that follows a purchase or a restore always asks RevenueCat.
- **Verify:** the exact RevenueCat endpoint for a customer's one-time purchases is fixed in the purchases prompt.
- **The old function:** `sync-entitlement` stays for the old app until stage 7.

### 10.5 `revenuecat-webhook` (extended)

Today it mirrors subscriptions. It gains:

| Event | Action |
| --- | --- |
| `NON_RENEWING_PURCHASE` (a coin pack) | The server asks RevenueCat's API for that customer's purchases and credits, through `credit_coin_purchase()`, only what the API confirms, keyed by the store transaction id. The event's own fields are never trusted, as for subscriptions. A repeat credits nothing |
| `CANCELLATION` of a non-renewing purchase (a refund; RevenueCat sends a negative `price`) | Confirmed the same way, then `refund_coin_purchase()` (section 11.4) |
| Subscription events | Unchanged: the server syncs from RevenueCat's API, never trusting the event |

RevenueCat's documentation shapes four rules:
- **Delivery:** at least once, with up to 5 retries over about 80 minutes and a 60-second timeout. So every handler is idempotent and keyed by event or transaction id.
- **Order:** not guaranteed. So a refund that arrives before its purchase is kept, and applied when the purchase arrives.
- **Authorization:** today's header check stays.
- **Signature:** RevenueCat's optional HMAC signature is added as well.

### 10.6 `notify-new-episodes` (new; today's alert job, adapted)

- **Schedule:** every minute, through `pg_cron` and `pg_net`, with a shared secret kept in Vault. This is today's design (migrations `20260928120000`, `20260930130000`).
- **Finds:** episodes that went live since the last run (publish time passed, video ready).
- **Groups:** by series, so episodes found in the same run send one alert. Nothing waits for a quiet period: the owner's rule since 2026-09-30 is that alerts go out right away.
- **Sends:** to the followers' push tokens, with:
  - sound and high priority;
  - Android's new-episodes channel, `episode-alerts`;
  - a tap that opens the series player at that episode.

  It checks the receipts as today.
- **Also:** broadcasts the newly visible episodes on the catalogue topic, because a scheduled episode going live is not a database write.

### 10.7 `delete-account` (extended)

It adds the new viewer rows to its delete list:
- `watch_progress`, `follows`, `episode_likes` (the counts follow), `viewer_profiles`;
- the viewer's `comments` (the replies under them go too), `comment_likes`, `comment_reports`, their `commenters` row, and `viewer_blocks` in both directions (the blocks they made and the blocks that name them);
- `episode_unlocks`;
- `coin_accounts`, `coin_lots`, `coin_transactions`, `coin_pending_refunds`;
- `daily_checkins`, `task_claims`.

The existing steps are unchanged: the `entitlements` row, the RevenueCat customer, the PostHog person and the Clerk user.

The app's confirmation states the unspent coins that will be lost.

### 10.8 Unchanged functions

| Function | Status |
| --- | --- |
| `contact-support` | Unchanged |
| `sync-entitlement`, `notify-new-chapters` | Serve the legacy app until stage 7 |

### 10.9 Scheduled jobs

| Job | Every | Does |
| --- | --- | --- |
| `notify-new-episodes` | minute | Section 10.6 |
| `compute_series_stats()` | hour | Fills `series_stats` |
| `expire_earned_coins()` | day | Zeroes expired earned lots and writes their transactions |
| Video clean-up (through `video-admin`) | day | Deletes vendor videos past `delete_after`, and uploads never completed after 24 hours |

### 10.10 Secrets, by name only

| Function | Secrets |
| --- | --- |
| `playback` | `CLERK_ISSUER`, `CLOUDFLARE_STREAM_CUSTOMER_CODE`, `CLOUDFLARE_STREAM_SIGNING_KEY_ID`, `CLOUDFLARE_STREAM_SIGNING_KEY` |
| `video-admin` | `CLERK_ISSUER`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_STREAM_API_TOKEN` |
| `video-webhook` | `CLOUDFLARE_STREAM_WEBHOOK_SECRET` |
| `sync-purchases`, `revenuecat-webhook` | Today's `REVENUECAT_*` names, plus an optional webhook HMAC secret |
| `notify-new-episodes` | Today's `NOTIFY_CRON_SECRET` and `EXPO_ACCESS_TOKEN` |

The project's own secret key is injected by Supabase. No secret ever enters the app or either repository.

---

## 11. Money

### 11.1 Three ways past a lock

| Way | Who it suits | What it costs |
| --- | --- | --- |
| **Talebrim Unlimited** | People who binge | A weekly or yearly plan opens every episode of every series |
| **Coins** | People who won't subscribe | One episode, or the rest of a series at a discount |
| **Free after a wait** | People who won't pay | One locked episode per series, free every 24 hours |

The daily reward tops up coins every day. Rewarded ads come in v2.

### 11.2 Talebrim Unlimited

- **Plans:** weekly and yearly at launch. A monthly plan can be added later by experiment. Apple requires a subscription period of at least seven days (3.1.2(a)).
- **First period:** the stores' own introductory pricing: a lower price for the first few weeks, then the normal price. **No free trial,** because a free week lets a viewer finish a whole series for nothing.
- **Disclosure:** the amount billed is the largest price on the screen. The renewal price and terms are stated plainly. Restore, Manage subscription, Terms and Privacy are always reachable. These rules are already in today's code (`src/lib/billing.ts`, `src/app/subscription.tsx`) and carry over.
- **Recommended rename:** change the entitlement id from `ad_free` to `unlimited` now, before any real store product exists. Today there are only Test Store products, and "ad_free" will confuse once ads exist for viewers who don't subscribe. The rename touches:
  - `REVENUECAT_ENTITLEMENT_ID`;
  - `has_active_plan()`'s check;
  - `ENTITLEMENT_ID` in `src/lib/revenuecat.ts`;
  - the `ENTITLEMENT` constant in `dashboard:supabase/functions/_shared/entitlements.ts`, and the `entitlements` rows already stored, rewritten in the same migration;
  - the plan check inside `playback_grants()`, which tests a named viewer rather than the caller (one shared helper is better than two literals);
  - every verify script that seeds a subscriber.
- **The server's copy** (`entitlements`) works as today.
- **When a plan ends,** the episode on screen finishes, and the next locked episode checks access again.

### 11.3 Coins

- **Products.** Coin packs are consumable store products, sold through the stores' billing. Both stores require their own billing for virtual currency: Apple 3.1.1, and Google's Payments policy, which lists "virtual currencies".
  - The product ids are the same string on both stores (for example `talebrim_coins_550`).
  - They sit in a RevenueCat offering named `coins`, with custom package identifiers. RevenueCat documents consumables in offerings this way.
- **What the screen shows:**
  - the coins come from `coin_packs`;
  - the price is the store's own string, in the viewer's currency (as `src/lib/billing.ts` uses it today);
  - "≈ N episodes" uses the series' price on the unlock sheet, and the default price on Get coins.
- **Bought coins never expire** (Apple 3.1.1). Bonus coins in a pack are part of the purchase, so they never expire either.
- **Earned coins expire** after `earned_coin_expiry_days`. 30 days is suggested; the number is the owner's.
- **Spending order:** earned coins first, soonest expiry first, then bought coins, oldest first.
- **Coins work only in Talebrim.** Google: "In-app virtual currencies must only be used within the app".
- **Coins belong to the account,** so they're on every phone after sign-in. Consumables aren't "restorable purchases", and nothing needs restoring.
- **Terms shown on Get coins:** no cash value; bought coins never expire; earned coins expire on the date shown; coins are lost if the account is deleted. The app never describes the stores' refund policies (Apple: "Avoid characterizing or providing guidance on Apple's refund policies").

### 11.4 The ledger

Each credit is a lot. The balance is the sum of what remains in every unexpired lot, minus any debt.

| Operation | Steps (one database transaction, under the viewer's lock) |
| --- | --- |
| **Credit a purchase** (`credit_coin_purchase`) | 1. Look up the pack's coins and bonus. 2. Insert a purchased lot keyed by the store transaction id; if it exists already, return the current balance and change nothing. 3. Repay any debt from the new coins. 4. Set `first_top_up_at` if it was empty. 5. Write the transaction |
| **Unlock** (`unlock_episode`) | 1. `can_watch_episode()` must say `locked`. 2. Check the price against `p_expected_price`. 3. Check the available balance. 4. Take coins from lots in spending order. 5. Insert the unlock with the coins spent. 6. Write the transaction with `balance_after` |
| **Expire** (daily) | Lots past `expires_at` with coins remaining are zeroed, with an `expire` transaction |
| **Refund** (`refund_coin_purchase`) | 1. Take what remains of that purchase's lot. 2. Coins already spent become `debt`, repaid from the next purchase; meanwhile the available balance can't go below zero. 3. Episodes already unlocked stay unlocked. 4. Write a `refund` transaction |

**RevenueCat's In-App Currency** (read 2026-12-01) was considered and not chosen:
1. **Two systems for every unlock.** Spending needs our server to call RevenueCat's REST API (spending from the app is iOS-only and in private beta), so every unlock would write to two systems.
2. **Rate limit.** The currency endpoints allow 900 requests a minute, which a busy evening of unlocks could exceed.
3. **Expiry and history.** Currency from one-time purchases "cannot be expired", and API adjustments "do not generate webhook events", so earned coins and their history would live with us anyway.
4. **Refunds.** "Negative balances are not supported", so refunds of spent coins would still need our own debt.

Our own ledger keeps the spend and the unlock in one transaction.

### 11.5 The unlock sheet

It opens over what is already on screen: the chapter card's dimmed last frame, or the series poster, dimmed, when it is opened from the Episodes sheet or by a swipe. A locked episode's own frames are never sent before it is unlocked: a Cloudflare token covers the whole video, so even a thumbnail token would open its stream (section 6.6). It reads everything from one `unlock_quote()` call.

| Situation | The sheet |
| --- | --- |
| Guest | The sign-in sheet comes first |
| Subscriber | Never shown: the episode opens |
| Enough coins | One tap: "Unlock episode 13 for 20 coins". Below it: the rest of the series, Unlimited, and free after a wait |
| Not enough coins | A header line: "You have 5 coins. Episode 13 costs 20." (design direction § 11.3). Then the coin packs (the first top-up pack first when eligible), each saying what it buys: "Buy 550 coins and unlock episode 13". Then Unlimited, then free after a wait |
| Wait over | "Watch free now" is a real choice, below the paid ones |
| The price changed between the quote and the tap | The sheet refreshes with the new price; nothing is charged |

The Unlimited option opens the Unlimited screen, where every subscription term is shown. A plan is never bought from the sheet itself (Apple's subscription disclosure rules; design direction § 10.6).

**Where it opens from:** the countdown reaching a locked episode, a swipe onto one, and a locked tile in the episodes sheet, which the unlock sheet replaces (one sheet at a time). Any locked episode can be unlocked, in any order; "the rest of the series" covers a viewer who wants them all.

After any success, the sheet closes and the episode plays from its start.

**Auto-unlock** is offered at the first coin unlock, as a switch: "Unlock next episodes automatically (20 coins each)".

### 11.6 The rest of the series

- **The price:** the live locked episodes the viewer hasn't unlocked × the price per episode × (100 − `rest_of_series_discount_pct`) ÷ 100, rounded up. The sheet shows it with the full price and the saving.
- **Episodes released later aren't included.** The sheet says so: "Unlocks the 40 episodes out now. New episodes unlock one at a time."

### 11.7 Auto-unlock

- One setting per account, off until the viewer turns it on. It can also be changed in Wallet.
- When on, the next locked episode unlocks at the end of the countdown if the balance covers it. A note shows the cost and the new balance.
- When the balance doesn't cover it, the unlock sheet opens instead.

### 11.8 The daily reward

- **The ladder:** 7 values from `app_config`, with the largest on day 7. After day 7 it starts again at day 1.
  - Calibrate it to about one episode's coins a day. DramaBox's ladder pays 135 coins a week, roughly one 20-coin episode a day.
  - Example only, for the owner to set: 10, 15, 15, 20, 20, 25, 35.
- **The streak saver:** one missed day in any 7 doesn't break the streak (Duolingo's "streak freeze" idea), so a streak feels worth protecting.
- **Days follow the viewer's own midnight.**
  - The app sends its timezone (an IANA name), and the first claim stores it.
  - A later timezone is accepted only if at least 20 hours have passed since the last claim, so changing the phone's timezone can't claim twice.
- **The coins are earned coins,** so they expire.
- **An optional reminder** in the evening is a local notification (design direction § 10.9: one switch in Rewards). It is offered only through the normal alerts permission, and never with a reward.

### 11.9 Free after a wait

- **The rule:** one free unlock per series every `wait_unlock_hours` (24 by default).
  - It applies only to a live locked episode the viewer can't otherwise open, and never to subscribers.
  - The wait starts at the claim. The unlock source is `wait`.
- **Built from the archive.** It comes from the design built and archived on 2026-10-03, including its tested countdown rule: the words on screen and the timer behind them come from the same numbers (`countdownAt()`, AGENTS.md, Decisions 2026-10-03).
- **The server's time.** The server returns the seconds left, and the app counts down from them on the monotonic clock.
- **When the wait ends,** a local notification is scheduled if notifications are already allowed.

### 11.10 Rewarded ads (v2)

The archived design (prompt 23, AGENTS.md, Decisions 2026-10-03) carries over:
- **The ad:** AdMob, shown only after the viewer's own tap.
- **The reward:** granted only from Google's signed server-side callback, through an `ad-reward` function that checks Google's signature and our own ad unit.
- **What it gives:** earned coins or one unlock, within daily caps from `app_config`.
- **Consent:** Google's consent form where required.
- **Before turning it on:** a check of the new video content against AdMob's content policies.

Apple allows rewarding a watched ad (3.2.2(x)).

### 11.11 Prices in each country

- **Where prices come from.** Prices are set in the stores, never in the app. Each product gets one US-dollar price.
- **Apple** uses it as the base for comparable prices on its other 174 storefronts:
  - automatically, accounting for exchange rates and certain taxes;
  - updated from time to time, with notice.
  - A storefront priced by hand stops being adjusted.
- **Google Play** converts it "to the local currency, add[s] tax in select countries, appl[ies] locally relevant pricing patterns and valid exchange rates for the date on which you set the price":
  - it can be refreshed by hand, and prices can be set per country;
  - pricing templates were withdrawn on 2025-10-27, so changes are made product by product.
- **Recommended for the store setup (the owner's choice):**
  - keep the automatic conversion for most countries;
  - lower prices by hand in markets like Nigeria, the Philippines and Brazil;
  - lower coin packs and plans together, so the ratios in 11.12 hold everywhere.
- **The app** shows only the store's price string, and never converts or formats money.

### 11.12 Ratios to set prices by

The owner sets the prices. DramaBox's numbers are given for reference.

| What | Target | DramaBox |
| --- | --- | --- |
| Free episodes | The first 10–12, adjusted per series | 12 of 52 |
| First top-up pack | 3–5 times the normal value | 5.3 times |
| Bonus on bigger packs | +10% to +15% | +10%, +15% |
| Weekly plan | Half to two-thirds of the coin cost of finishing one series | ₦6,900 against ₦10,400–14,900 |
| Yearly plan | About 8 weeks at the full weekly price | 8.1 weeks |
| Daily reward | About one episode's coins a day | 135 coins a week |
| Rest-of-series discount | 10–20% | Not seen |

### 11.13 What Talebrim never does

- A countdown on an offer, or an offer that resets.
- A renewal price in small print, or a plan priced mainly "per week" or "per month" when it isn't billed that way.
- Coins or rewards for allowing notifications or tracking (Apple 5.1.2(i)).
- Marketing notifications without explicit consent and an in-app opt-out (Apple 4.5.4).
- Auto-unlock switched on without the viewer choosing it.
- Bought coins that expire.
- Charging before the viewer has decided to watch.
- Cancellation hidden more than one screen away.

### 11.14 Experiments

- **What changes only what's shown** can be tested with PostHog feature flags:
  - the order of the unlock sheet's options;
  - which pack is first;
  - the countdown's length.
- **Changes to what something costs or whether it's free** must be enforced by the server, with a cohort the server knows. That isn't in v1.
- **RevenueCat Experiments** can test offerings and prices on its Pro and Enterprise plans, after launch.

---

## 12. Engagement and notifications

### 12.1 The feed's order

**v1, ranked on the phone.** This adapts today's "Picked for You" (`src/lib/recommend.ts`, built 2026-10-08), which already gives a reason for each pick. Its inputs:
- the catalogue;
- the viewer's tastes;
- the series they follow;
- their watch history (finished episodes count most);
- how recently a series went live;
- the editorial `feature_rank` for viewers with no history.

Its rules:
1. **The first card for a returning viewer** is their resume card (section 4.9).
2. **Finished series** are never offered again.
3. **Variety:** no tag fills more than two of the first five places.
4. **Reasons** go under the title on Discover's cards and the Tonight card: "Because you like Werewolf", "Because you finished {series}". The Watch feed shows none (design direction § 10.2).
5. **The weights** are starting values, tuned once real viewing exists.

**From v1.1, with `series_stats`.**
- A popularity signal joins the ranking.
- Discover gains "Rising" and "Top 10 in {tag}" lists.
- When the catalogue passes a few hundred series, ranking moves to the server, as the 2026-10-08 entry already planned.

### 12.2 Honest social proof

| Signal | Shown only when | Otherwise |
| --- | --- | --- |
| How many viewers saved a series | Not shown on the player in v1: the rail's My List carries no number (design direction § 10.2) | No number |
| Like count on the rail | At least 1 like | The word "Like" |
| Comment count on the rail and in the comments sheet | At least 1 visible comment | The word "Comments" |
| "Rising" label | In the top 10% of new series by viewers in 24 hours, with at least 200 viewers | "New" for 14 days after launch, then nothing |
| "Top 10 in {tag}" | That tag has at least 20 live series | Not shown |

These thresholds are starting values, kept in `app_config` so they can be tuned without a release. Every number shown is real, as the owner's rule of 2026-09-25 requires.

### 12.3 Notifications

| Kind | How it's sent | Permission and consent |
| --- | --- | --- |
| New episode of a series on My List | Push, from `notify-new-episodes` | The alerts permission, asked once after the first series is added to My List, with Talebrim's own one-button explanation sheet first (design direction § 10.14) |
| A reply to the viewer's comment | — | **Not in v1.** Later only with its own opt-in |
| Free episode ready (wait over) | Local, scheduled on the phone | Only if notifications are already allowed; never asks |
| Daily reward reminder | Local, in the evening (design direction § 10.9: one switch; the time is a setting in `app_config`) | Opt-in in Rewards |
| Offers and marketing | — | **Not in v1.** Later only with explicit consent and an in-app opt-out (Apple 4.5.4) |

- **Right away, without pile-up.** A new episode's push goes out within about a minute (the owner's rule, 2026-09-30), and episodes released together share one push. A quiet period that bundles bursts is the owner's call, not the default.
- **No push into the show.** None arrives while the viewer is watching that series. Today's quiet-banner rule extends to the players (`quietAlertBanners()` in `src/lib/push.ts`).

### 12.4 Resume everywhere

The viewer's unfinished episode appears in four places:
- the first card in Watch;
- the top of Discover;
- My List's History;
- the Updates inbox when a followed series has a new episode.

A tap always lands on the exact second.

### 12.5 Sharing

- **v1:** the system share sheet with the series name, and a store link once the store listings exist (the release prompt adds it). There is no public series page to link to until v1.1.
- **v1.1:** links that open the episode, using universal links and Android App Links on talebrim.com, served by the dashboard. The page shows the poster and a "Get the app" button.

No coins are given for sharing in v1.

### 12.6 Comments

Moved from v2 to v1 at the owner's request (2026-12-01): every episode has a comments sheet (design direction § 10.15). Comments are user-generated content, so both stores' rules apply from the first comment.

**What the stores require.** Apple 1.2 requires:
- "a method for filtering objectionable material";
- "a mechanism to report offensive content and timely responses";
- "the ability to block abusive users";
- "published contact information".

Google's user-generated content policy adds:
- accepting the app's terms before posting;
- in-app reporting;
- in-app blocking.

**How Talebrim meets them.**

| Requirement | Talebrim |
| --- | --- |
| Filtering | `post_comment()` checks every comment before it is stored: a word list kept in `app_config`, no links, no flood of repeats. A comment that fails is refused and never saved |
| Reporting | Report on every comment, with a reason. A comment reported by `comment_auto_hide_reports` different viewers (suggested: 3) hides itself until a moderator decides |
| Timely responses | The dashboard's Moderation queue (section 14.2). The owner, or someone the owner names, checks it every day; the app promises a review within 24 hours |
| Blocking | Block on every comment. A blocked account's comments never reach the blocker again, on any episode |
| Contact details | The Community guidelines page on talebrim.com names the support address, and Profile links to the page |
| Terms before posting | Everyone accepts the Terms of Use at sign-in, and the Terms gain the rules for comments (section 14.6) |

**The rules of the feature.**
- **One episode, one thread.** A comment belongs to an episode. Replies are one level deep.
- **Who can read:** anyone who can open the episode, guests included. A locked episode can't be opened, so its comments can't be read.
- **Who can post:** a signed-in viewer for whom `can_watch_episode()` says the episode is open, and who isn't suspended.
- **What a comment is:** plain text, 1 to 500 characters. No links, pictures or mentions in v1.
- **The name others see** is the commenter's `display_name`: first name and last initial by default, and theirs to change. Never the email, the Clerk id or a photo. A name that poses as Talebrim or its staff is refused (the owner, 2026-12-02).
- **Limits:** 5 comments a minute and 60 a day for each account (suggested; kept in `app_config`).
- **Likes:** one for each viewer on each comment. Episodes have their own likes (section 12.7).
- **Order:** Top (most likes, then newest) or Newest, 20 at a time.
- **Deleting:** a viewer can delete their own comment while it is visible, and its replies go with it. A hidden or removed one stays until the account is deleted, as the moderator's evidence and the author's record (the owner, 2026-12-02). Editing isn't offered in v1.
- **No push for replies in v1** (section 12.3).
- **The off switch** is `app_config.comments_enabled`. It starts off, and isn't turned on for release while the word list is empty (the owner, 2026-12-02). Off, the app shows no Comments control and the functions refuse. It pauses comments if moderation can't keep up, and lets a build go to App Review before the queue has an owner. If comments are off at a submission, the review notes say so (the feature exists, is off, and is turned on once moderation is staffed), because Apple refuses hidden or dormant features (App Review Guidelines 2.3.1); switching them on later without having said so is that risk.

**Data.** Six tables, all written and read only through functions: `anon` and `authenticated` hold no rights on them.

| Table | Columns | Keys and indexes |
| --- | --- | --- |
| `comments` | `id uuid`; `episode_id` → `episodes` (cascade); `series_id` → `series` (cascade, copied for moderation); `user_id text`; `parent_id` → `comments` (cascade; empty for a top-level comment); `body text` (1–500); `status` (`visible`, `hidden`, `removed`); `like_count`, `reply_count`, `report_count`; `created_at` | (`episode_id`, `created_at desc`) and (`episode_id`, `like_count desc`), both for visible top-level comments; (`parent_id`); (`user_id`) |
| `comment_likes` | `user_id text`; `comment_id` → `comments` (cascade); `created_at` | Primary key (`user_id`, `comment_id`) |
| `comment_reports` | `id uuid`; `comment_id` → `comments` (cascade); `reporter_id text`; `reason` (`spam`, `harassment`, `sexual`, `spoiler`, `other`); `status` (`open`, `removed`, `kept`); `handled_by text`; `handled_at`; `created_at` | Unique (`comment_id`, `reporter_id`); (`status`, `created_at`) |
| `viewer_blocks` | `id uuid` (what `unblock_viewer()` names, so the app never holds the other viewer's id); `blocker_id text`; `blocked_id text`; `created_at` | Unique (`blocker_id`, `blocked_id`) |
| `commenters` | `user_id text` primary key; `display_name text`; `suspended_until timestamptz`; `created_at`, `updated_at` | Kept apart from `viewer_profiles`, which viewers write themselves: a viewer must not be able to lift their own suspension, or set a name that skipped the filter |
| `episode_comment_counts` | `episode_id` primary key → `episodes` (cascade); `visible_count int` | Kept by a trigger on `comments`. `episodes_catalog` joins it as `comment_count`. The count never touches `episodes`, so a comment never looks like a catalogue change |

`app_config` gains `comments_enabled`, `comment_auto_hide_reports`, the two limits and the word list.

| Function | Called by | What it does |
| --- | --- | --- |
| `comments_feed(p_episode_id, p_sort, p_cursor, p_limit)`, `comment_replies(p_comment_id, p_cursor, p_limit)` | anon, authenticated | Visible comments, without the ones the caller blocked or reported. Each row carries the comment's id, the name, the initials, the text, the counts, `liked_by_me` and `is_mine`. Never a user id |
| `post_comment(p_episode_id, p_parent_id, p_body)` | authenticated | Checks the switch, access to the episode, any suspension, the limits and the filter, then stores the comment. Answers `posted` (with the row), `filtered`, `rate_limited`, `suspended`, `locked`, `unavailable`, `name_needed` (no comment name yet: the app asks for one first, design direction § 10.15) or `comments_off` |
| `set_comment_like(p_comment_id, p_on)` | authenticated | |
| `delete_comment(p_comment_id)` | authenticated | The caller's own comment only, while it is visible |
| `report_comment(p_comment_id, p_reason)` | authenticated | One report for each viewer on each comment; hides the comment at the threshold |
| `block_viewer(p_comment_id)`, `unblock_viewer(p_block_id)`, `blocked_viewers()` | authenticated | A block names a comment and the server finds its author, so the app never holds another viewer's id |
| `set_display_name(p_name)`, `commenter_status()` | authenticated | 2 to 24 characters, through the same filter, and never a name that poses as Talebrim or its staff; the caller's own name and any suspension |
| `admin_moderation_queue(p_status)`, `admin_resolve_report(p_report_id, p_action, p_suspend_days)` | admins only (`is_admin()`) | The queue, and its three decisions: keep, remove, or remove and suspend the author from commenting. Every decision is written to `activity_log` |
| `admin_restore_comment(p_comment_id)`, `admin_lift_suspension(p_user_id)` | admins only (`is_admin()`) | The undo (the owner, 2026-12-02), each on its own: a hidden or removed comment made visible again, its author's suspension unchanged; a suspension ended, no comment changed. Each is written to `activity_log` |
| `admin_viewer_comments(p_user_id, p_cursor, p_limit)` | admins only (`is_admin()`) | One viewer's comments, newest first, in every status: the Moderation section's search by Clerk id (section 14.2) |

Their verify script follows section 9.13: two viewers, a guest, an admin and the service role, proving that a blocked account's comments never come back, that a hidden comment reaches nobody, that a viewer can't post under a locked episode or while suspended, and that no call returns a user id.

**Elsewhere in this document:** the screens (3.2), the rail (3.3), the request targets (5.3), the code (8.2 to 8.6), the access table (9.10), the rows deleted with an account (10.7), the comment number's rule (12.2), the events (13.2), the dashboard's queue (14.2), the public pages (14.6), the stages and prompts (17 and 18.1), the owner's tasks (18.2) and the check before submitting (18.3).

**To verify in the comments prompt:** keeping the composer above the keyboard inside the sheet on both phones (possibly `react-native-keyboard-controller`, which needs the owner's yes), and whether the limits above are enough against a flood.

### 12.7 Likes on episodes

Added after the owner's third review of the design (design direction § 10.2): a heart at the top of the rail.

- **One like for each viewer on each episode.** It stays until the viewer takes it back. Liking needs an account: a guest gets the sign-in sheet, with the reason `like` (section 4.1).
- **Two ways to like:** the heart, which also takes a like back, and a double-tap on the video, which only ever adds one (section 7.4).
- **The number** shows from 1 up, shortened ("1.7K"), and the word "Like" before that (section 12.2). It is the real count, and nobody can see who liked what.
- **The app writes the like itself,** as it writes a follow: it inserts or deletes its own row in `episode_likes` under row level security, shows the change at once, and puts it back if the server refuses (section 8.5). The policy allows a like only on a live episode.
- **The count** lives in `episode_like_counts`: one row for each episode, kept by a `security definer` trigger on `episode_likes`, and joined into `episodes_catalog` as `like_count`. As with the comment count, it never touches `episodes`, so a like never looks like a catalogue change. The viewer's own like shows at once; other viewers' likes arrive with the next catalogue refresh.
- **The viewer's own likes** are read from their rows for the episodes on screen: the feed's current page, or the series open in the player.
- **Built in** the viewer-rows migration group (section 17), which also adds `like_count` to `episodes_catalog`.
- **Not in v1:** a list of liked episodes, and likes as a signal for the feed or Picked for You. The data allows both later.

| Table | Columns | Keys and indexes |
| --- | --- | --- |
| `episode_likes` | Section 9.3 | Section 9.3 |
| `episode_like_counts` | `episode_id` primary key → `episodes` (cascade); `like_count int ≥ 0` | Written only by the trigger; viewers read it through `episodes_catalog` |

**Elsewhere in this document:** the rail and gestures (3.3, 7.4), sign-in (4.1), the request target (5.3), the cache (8.5), guests (8.6, 15.2), the tables and their access (9.1, 9.3, 9.10), the verify script (9.13), account deletion (10.7), the number's rule (12.2), the events (13.2), the dashboard (14.2), the public pages (14.6) and privacy (19.5).

---

## 13. Analytics and experiments

### 13.1 Rules

Today's rules stay (`src/lib/analytics.ts`, AGENTS.md, Decisions 2026-09-25):
- **What is sent:** explicit events only, with ids, counts and fixed words. No titles, no search terms, no free text.
- **Identity:** a guest's events carry an anonymous id; sign-in identifies them with the Clerk id; sign-out resets.
- **Location:** no IP address and no location (`$geoip_disable` on every event).
- **Opt-out:** the analytics switch in Settings stays.

### 13.2 Events

Every event is typed in one map, as today.

| Event | Properties |
| --- | --- |
| `age_check_passed`, `age_check_failed` | — |
| `tastes_saved` | `tags` (slugs), `from` |
| `feed_card_viewed` | `series_id`, `position`, `reason` (including `resume` for the resume card) |
| `episode_started` | `series_id`, `episode_id`, `number`, `from` (`feed`, `series`, `resume`, `alert`, `discover`, `search`, `updates`, `end_card`), `access` |
| `episode_finished` | `series_id`, `episode_id`, `number`, `seconds_watched` |
| `episode_left_early` | `series_id`, `episode_id`, `number`, `percent` |
| `autoplay_next` | `result` (`played`, `cancelled`) |
| `playback_quality` | `episode_id`, `ttff_ms`, `stalls`, `stall_ms`, `played_ms` (the watch time the stall rate is measured against), `start` (how playback began: `feed`, `swipe`, `next`, `resume` and so on, for the per-path targets of section 5.3), `network`, `data_saver`, `error` |
| `series_followed`, `series_unfollowed` | `series_id`, `from` |
| `episode_liked`, `episode_unliked` | `series_id`, `episode_id`, `from` (`button`, `double_tap`; an unlike is always `button`) |
| `unlock_sheet_shown` | `series_id`, `episode_id`, `state` (`enough_coins`, `need_coins`), `wait_available`, `first_top_up_eligible` |
| `unlock_completed` | `episode_id`, `method` (`coins`, `rest_of_series`, `wait`, `auto`), `coins` |
| `unlock_failed` | `reason` |
| `coins_viewed`, `unlimited_viewed` | `from` |
| `purchase_started`, `purchase_completed`, `purchase_cancelled`, `purchase_failed` | `product_kind` (`coins`, `plan`), `product_id`, `from`, `episode_id` |
| `daily_reward_claimed` | `streak_day`, `saver_used` |
| `task_claimed` | `task` |
| `signin_prompt_shown`, `signin_completed` | `reason` (`follow`, `like`, `comment`, `unlock`, `reward`, `profile`) |
| `share_tapped` | `series_id` |
| `episodes_sheet_opened`, `episode_picked` | `series_id`, `from` (`rail`, `title`); for a pick, `number` and `access` |
| `comments_opened` | `series_id`, `episode_id`, `count` |
| `comment_posted`, `comment_refused` | `episode_id`, `is_reply`; on a refusal, `reason` (`filtered`, `rate_limited`, `suspended`). Never the text |
| `comment_liked`, `comment_reported`, `viewer_blocked` | `episode_id`; on a report, `reason` |
| `search_performed` | `results` (a count; never the words) |
| `notify_prompt_shown`, `notify_prompt_accepted`, `notify_prompt_declined`, `notification_opened` | as today, with `series_id` |
| `updates_opened` | `new_episodes`, `new_series` (counts) |
| `signed_out`, `account_deleted`, `restore_tapped`, `restore_completed`, `support_message_sent` | as today |

### 13.3 The numbers that matter

| Area | Measures |
| --- | --- |
| Activation | Share of new viewers who reach episode 3 on day 0 |
| Retention | Day 1, day 7 and day 30 return rates; episodes per active viewer per day |
| Money | Share of viewers who see an unlock sheet; share who pay within 7 days; revenue per daily active viewer (RevenueCat's revenue over PostHog's active viewers, since PostHog never sees a price); coins against subscriptions |
| Quality | Median time to first frame; stall rate; playback errors per 1,000 episodes; crash-free sessions |

### 13.4 Experiments

PostHog feature flags run display-only experiments (section 11.14). Each experiment is written down before it starts: its hypothesis, its main measure, and when it stops.

### 13.5 Errors and crashes

Today the app has an error boundary but no crash reporting. For v1:
- **The first choice** is PostHog's error tracking, if its React Native support captures native crashes. No new vendor is needed.
- **Otherwise** a crash-reporting service, with the owner's approval.
- **Verify** at the analytics prompt.

The `playback_quality` event (13.2) carries the player's numbers from section 7.9.

---

## 14. The dashboard

### 14.1 What stays

| Part | Path | Status |
| --- | --- | --- |
| Admin sign-in and the guard | Clerk, one app; `requireAdmin()` in `dashboard:src/app/(dashboard)/layout.tsx` and in every server action (`dashboard:src/lib/auth.ts`) | Unchanged |
| Team management and invitations | `dashboard:src/app/actions/team.ts` | Unchanged |
| The public pages | `/terms`, `/privacy`, `/help`, `/delete-account` (`dashboard:src/app/(public)/`) | Content updated (14.6) |
| The shell | Sidebar, breadcrumbs, offline banner, error cards (`dashboard:src/components/shell/`) | Gains new menu items |
| Books, chapters, import, and the reader's settings | Today's screens | Stay until stage 7, under a "Legacy (read and listen)" menu group, so nothing live breaks. The Account and Team cards on today's Settings page are not legacy, and stay outside that group |

The stack stays as it is: Next.js 16.3, React 19.2, `@clerk/nextjs`, supabase-js, react-hook-form with zod, Radix and shadcn/ui, TanStack Table, sonner and `tus-js-client`.

### 14.2 New sections

| Section | What it does |
| --- | --- |
| **Series** | A table (poster, title, status, ready and total episodes, free count, price per episode, published date) with filters, and New series |
| **Series editor** | Details: title, the slug (made from the title, editable until the first publish), logline, synopsis, tags, maturity, language, dubbed and the audio language, production type, release status, and the feature rank for viewers with no history. Poster upload, with today's WebP compression and cache rules. Pricing: coins per episode, and free episodes (applies to new episodes, with an explicit "apply to existing episodes" that lists exactly which ones change). Publish, with a checklist: poster, at least one ready episode, episode 1 free |
| **Episodes** (inside a series) | A table: number, title, video status, duration, access, publish time (now or scheduled), captions, download status, likes. **Bulk upload:** drop a season's files, which sort by number, upload in turn with real progress and create their episodes. Replace video. Generate or upload captions. Delete, refused when anyone has unlocked the episode |
| **Tags** | The genre and trope list with labels and order |
| **Money** | Coin packs (product id, coins, bonus, first top-up, badge, order, active; a note that prices live in the stores); the daily reward ladder; the streak saver; the reward tasks (`reward_tasks`: label, coins, cadence, rule, order, active); free-after-a-wait on/off and hours; earned-coin expiry; the rest-of-series discount; ad caps (v2) |
| **Moderation** | The queue of reported comments, oldest first: the comment, its episode, the reasons and how many viewers reported it. Three decisions: Keep, Remove, or Remove and suspend the author from commenting for a chosen time. A second list shows hidden and removed comments, each with Restore, and a search finds one viewer's comments by Clerk id, with Lift suspension when they are suspended. Uses the admin functions only (section 12.6) |
| **App settings** | `app_config`: defaults, thresholds, minimum supported app version; the comments switch, limits and word list |
| **Viewer support** | Look up a viewer by Clerk id. See their coins (lots and history), unlocks and plan mirror. Add or remove coins with a required reason, written to the history and the activity log. Uses the admin functions only (section 9.8) |
| **Home** | An attention list: videos in error, series with no poster, episodes scheduled today, uploads still processing, comment reports waiting (with the age of the oldest). Recent activity |

### 14.3 Upload and publish, step by step

1. Create the series, add tags, upload the poster.
2. Drop the episode files. Each becomes an episode (numbered, access from the free count, draft) and starts uploading over tus (section 6.5).
3. Watch the statuses move from uploading to processing to ready, with any error and Retry.
4. Generate captions, check them, and fix them by uploading WebVTT where needed.
5. Publish the series, then set the episodes live now or on a schedule ("one episode a day at 20:00").

### 14.4 Where the code goes

| Kind | Files |
| --- | --- |
| Server actions, beside today's | `series.ts`, `episodes.ts`, `tags.ts`, `money.ts`, `viewers.ts` in `dashboard:src/app/actions/`, each starting with `requireAdmin()` |
| Cloudflare calls | Only through `video-admin` (section 10.2) |
| Uploads | `tus-js-client` in the browser, as for narration today |
| Activity log | Every write to the catalogue, money settings or a viewer's coins (`dashboard:src/app/actions/activity.ts`) |

### 14.5 Safety rules

- **Unlocked episodes can't be deleted.** An episode anyone has unlocked can't be deleted. The database refuses (section 9.4), and the dashboard explains why and offers Replace video.
- **Lowering free episodes** never changes existing episodes silently. The dashboard lists them and asks.
- **Changing a price** applies to future unlocks only. An unlock sheet already open refreshes (`price_changed`).
- **Taking a series down** (back to draft) hides it at once. Coins already spent stay as unlocks.

### 14.6 Public pages: what changes, before the app ships

| Page | Changes |
| --- | --- |
| Privacy | Video viewing data (progress, follows, likes); comments, comment likes, reports and blocks, and the name shown with comments; coin purchases and their history; Cloudflare as a processor; guest analytics; what a refund does to coins |
| Terms | Coin terms (no cash value; bought coins never expire; earned coins expire; not refundable except as the stores or the law require); Unlimited terms; acceptable use; the rules for comments, and Talebrim's right to remove a comment or suspend commenting |
| Community guidelines (new) | What comments are for; what isn't allowed (harassment, hate, sexual content, spam, spoilers for later episodes); what happens to a comment or an account that breaks the rules; how to report; the support address |
| Help | Coins, Unlimited, free after a wait, the daily reward, captions, the data saver, comments (the name others see, reporting, blocking) |
| Delete account | Unspent coins are lost; comments are deleted; what else is deleted |

They are published through the existing flow, with the owner's yes, before the app is submitted.

---

## 15. Identity, access and the standing rules

### 15.1 Clerk

- **One application and one instance, shared with the dashboard.** This is rule 5, unchanged.
- **Before launch, move to Clerk's production instance.** The dashboard's cutover was rolled back on 2026-09-19 and deferred, because the dashboard is in-house (dashboard AGENTS.md, Deferred Security Tasks, item 3).
  - A store app with real viewers changes that.
  - The procedure is `dashboard:docs/PRODUCTION-CLERK-CUTOVER.md`. Its secrets move together: `CLERK_SECRET_KEY` and `CLERK_ISSUER` for every function that verifies tokens.
  - The app's publishable key changes in the same step.
- **The Clerk secret-key rotations** still open in that same list are done first.

### 15.2 Guests

- **What guests can do:** watch free episodes, read their comments, browse and search.
- **What needs an account:** liking episodes, My List, commenting (and liking comments, reporting and blocking), unlocking, buying, rewards and the wallet. A guest who tries any of them gets the sign-in sheet.
- **Why this is allowed:** Apple says "If your app doesn't include significant account-based features, let people use it without a login." Talebrim has account features, but letting viewers start without one removes the biggest drop-off between a store page and a playing episode.

### 15.3 The age check

- **Every series is for adults** (`mature_17`, shown as "Mature 18+").
- **The check:** one tap, "I'm 18 or older", before any content. No date of birth is collected, because nothing needs it. The same screen links the Terms of Use and Privacy Policy and says that anonymous usage data is collected, with the switch to turn it off in Settings (guideline 5.1.1).
- **The store rating** will likely be 18+, which lets the stores restrict downloads by account age.
- **Content still has to pass review.** Apple 1.1.4 bans "overtly sexual or pornographic material", so content is reviewed before publishing.
- **This settles an open question.** It answers prompt 28's question 6 for the new app.

### 15.4 The rules for the new AGENTS.md

AGENTS.md is rewritten for the micro-drama app in stage 0 (prompt D02), before any new code. The rules that cannot be broken become:

1. **The service-role key never enters the app.** Unchanged.
2. **The app never writes catalogue or server-owned tables:** `series`, `episodes`, `video_assets`, `tags`, `series_tags`, `app_config`, `coin_packs`, `reward_tasks`, `activity_log`, the money and reward tables, the comment tables, and the legacy tables until they're dropped. The app writes only its own `watch_progress`, `follows`, `episode_likes` and `viewer_profiles`, and changes coins, rewards and comments only by calling their functions.
3. **Viewers read the catalogue only through the views,** which filter what's published, scheduled and ready.
4. **A Clerk token's top-level `role` is not its nested `metadata.role`.** Unchanged.
5. **One Clerk application and the same instance as the dashboard.** Unchanged.
6. **Prices never appear in code.** They come from the stores through RevenueCat. Coin amounts come from the database.
7. **Playback URLs and tokens are never stored on disk.**

Kept from today's AGENTS.md:
- the NativeWind rules: `inlineRem: 16`, and never both `className` and a `style` function on a Pressable;
- the accessibility rules and their test guards;
- the image rules;
- the TypeScript rules;
- the migration discipline;
- the build and phone instructions;
- the owner reminders, updated (section 18.2);
- the rule to export a platform bundle after changing a platform file.

Replaced: the product overview, the screen inventory, the design system (from the design step), read/listen parity, the audio, reader and billing rules (rewritten), the data contract, the build order and status.

---

## 16. What carries over from today's app

"Keep" means unchanged or nearly so. "Adapt" means the design and most of the code stay, applied to episodes. "Retire" means removed in the new app's branch as its replacement lands, never left as dead code.

| Area | Verdict | Today's files |
| --- | --- | --- |
| Sign-in (Clerk, email code, Google, Apple, SSO return) | Keep, shown as a sheet for guests | `src/app/(auth)/sign-in.tsx`, `verify.tsx`, `src/app/sso-callback.tsx`, `src/lib/auth-errors.ts`, `src/lib/auth-routing.ts` |
| The Supabase client and fresh tokens | Keep | `src/lib/supabase.ts`, `src/lib/token-age.ts` |
| Query cache, persistence rules, status helpers | Keep; keys rewritten | `src/lib/query-client.ts`, `query-keys.ts`, `query-status.ts`, `src/components/providers.tsx` |
| The lock rule | Adapt: episode states, decided on the server | `src/types/states.ts` → `can_watch_episode()` |
| Billing (RevenueCat, store words, plans, test-key guard, lapse watcher) | Keep and extend with coin packs | `src/lib/revenuecat.ts`, `billing.ts`, `src/hooks/use-purchase.ts`, `use-plans.ts`, `use-entitlement.ts`, `src/lib/queries/billing.ts` |
| Asking the server to check purchases | Adapt to `sync-purchases` | `src/lib/server-plan.ts` |
| The paywall | Replace with the unlock sheet | `src/app/paywall/[chapterId].tsx`, `src/lib/paywall.ts`, `src/hooks/use-paywall-chapter.ts` |
| M10 subscription screen | Adapt into Unlimited | `src/app/subscription.tsx`, `src/components/subscription/` |
| Alerts | Adapt: episodes, follows | `src/lib/push.ts`, `alerts.ts`, `src/hooks/use-alerts.ts`, `src/app/alerts.tsx`, `src/store/notifications-store.ts` |
| Updates inbox | Adapt: new episodes, new series | `src/app/updates.tsx`, `src/lib/updates.ts`, `src/hooks/use-updates.ts`, `src/store/updates-store.ts` |
| Recommendations with reasons | Adapt into feed ranking | `src/lib/recommend.ts`, `src/hooks/use-picked-for-you.ts` |
| Discover tabs and hero | Adapt or retire in the design step | `src/lib/discover-tabs.ts`, `hero.ts`, `src/components/discover/` |
| Search | Adapt | `src/app/search.tsx`, `src/lib/search.ts`, `src/lib/queries/search.ts`, `src/store/search-store.ts` |
| My List and Continue | Adapt: follows, progress | `src/app/(tabs)/library.tsx`, `src/hooks/use-my-list.ts`, `use-library.ts`, `use-continue.ts`, `src/lib/library.ts` |
| Downloads | Adapt in v1.1 (MP4 episodes) | `src/lib/downloads/`, `src/app/downloads.tsx`, `src/store/downloads-store.ts` |
| Profile, sign-out, delete account, help | Adapt | `src/app/(tabs)/profile.tsx`, `src/hooks/use-sign-out.ts`, `use-delete-account.ts`, `src/app/support.tsx`, `src/lib/session.ts` |
| Analytics | Keep the module; new event map | `src/lib/analytics.ts`, `src/hooks/use-screen-tracking.ts` |
| Live catalogue sync | Adapt: new topic | `src/hooks/use-catalog-sync.ts`, `src/lib/catalog-sync.ts` |
| Tastes (genre picker) | Adapt: tags from the database | `src/app/(auth)/genres.tsx`, `src/app/your-genres.tsx`, `src/lib/onboarding.ts`, `src/store/onboarding-store.ts`; `src/data/genres.ts` and `src/lib/labels.ts` retire |
| UI kit and accessibility guards | Keep; restyled in the design step | `src/components/ui/`, `src/hooks/use-announce.ts`, `use-pressed.ts`, `use-reduce-motion-enabled.ts`, `src/__tests__/pressable-*.test.ts`, `src/lib/__tests__/contrast.test.ts` |
| Tab bar | Keep the mechanics; restyled | `src/components/nav/tab-bar.tsx` |
| Developer tools (owner only) | Keep | `src/lib/developer.ts`, `dev-preview.ts`, `src/app/health.tsx` |
| Text reader | **Retire** | `src/app/reader/`, `src/components/reader/`, `src/hooks/use-chapter-reader.ts`, `use-reading-position.ts`, `use-reader-chrome.ts`, `src/lib/chapter-text.ts`, `src/store/reader-store.ts`, `src/types/reader.ts` |
| Audio player and mini player | **Retire** | `src/app/player/`, `src/components/player/`, `src/lib/audio/`, `src/hooks/use-audio.ts`, `use-audio-playback.ts`, `use-now-playing.ts`, `use-mini-player.ts`, `src/lib/mini-player-visibility.ts`, `src/store/playback-store.ts`, `src/lib/queries/audio.ts` |
| Read/listen parity | **Retire** (its writer design lives on in the progress writer) | `src/lib/parity/`, `src/hooks/use-parity-sync.ts`, `use-handoff-notice.ts`, `src/store/parity-store.ts`, `src/lib/queries/reading-position.ts` |
| Story page and chapter list | **Retire**: the series player and its episodes sheet replace them | `src/app/book/`, `src/app/chapters/`, `src/components/book/`, `src/components/chapters/`, `src/lib/chapter-list.ts`, `src/hooks/use-book-detail.ts`, `use-chapter-list.ts`, `src/lib/queries/book.ts`, `chapters.ts` |
| The `expo-audio` patch | **Retire** with `expo-audio` | `patches/expo-audio+57.0.5.patch`, `package.json` (`postinstall`, `buildFromSource`) |
| Seed data | **Retire** (it has no importer today) | `src/data/seed-catalog.ts` |
| Documentation | `docs/ARCHITECTURE.md` becomes history; AGENTS.md is rewritten | Stage 7 renames it `docs/ARCHITECTURE-READER-V1.md` |

On the server:
- **Kept:** Clerk's issuer registration, the policy patterns, the `entitlements` mirror and its functions, `delete-account`, `contact-support`, `push_tokens` with `set_push_token()`, the alert job's design, the broadcast design, and the verify-script discipline.
- **Legacy, until stage 7:** everything that serves books and chapters.

---

## 17. The migration, in stages

Every stage up to 6 only adds things. The live dashboard and its public pages work at every point. The read-and-listen app has no store release and no real readers (AGENTS.md, build order), so it doesn't need to keep working beside the new one, only to stay recoverable.

### Stage 0 — Prepare (no code)

1. **Commit the app's work.** The app's `ios` branch holds about 139 uncommitted paths: prompts 26 and 27, and the iOS work.
   - Recommended, as in prompt 28's question 5: commit them on `ios` in logical commits, merge to `dev` and `main`, and tag `reader-v1-final`. That tag is the read-and-listen app's restore point.
   - The agent commits only when the owner asks.
2. **Commit the dashboard's work.** The dashboard holds two migrations already applied to the live database but **not committed**:
   - `20261006190000_push_token_platform.sql`;
   - `20261006190100_books_published_at.sql`.

   It also holds uncommitted changes to its `AGENTS.md`, `src/types/database.ts`, the `notify-new-chapters` function and a verify script. Commit these before any new migration, so the migration files match the database's history.
3. **Accounts and approvals** (section 18.2):
   - a Cloudflare account;
   - the answer on where the videos come from;
   - the Supabase upgrade;
   - the logo brief;
   - approval for `expo-video`.

**Done when:** both trees are clean, the tag exists, the Cloudflare account works and the approvals are given.

### Stage 1 — Add the new database objects

- **Migrations in groups,** in this order: catalogue; viewer rows; money; rewards; statistics and alerts; comments.
- **Each group** comes with the owner's yes, its verify script, a type diff showing additions only, and the dashboard's three gates (`typecheck`, `lint`, `build`).
- **Every existing verify script** passes unchanged.

**Done when:** every new verify script passes on the live database.

**Undo:** each group can be dropped without touching anything old, because nothing old refers to it.

### Stage 2 — The video pipeline, and the vendor test

1. **Set up** the Cloudflare signing key and webhook, then `video-admin`, `video-webhook` and `playback`.
2. **Prove over HTTP:**
   - an upload becomes ready;
   - a guest plays a free episode;
   - a locked episode is refused;
   - an unlocked episode, and a subscriber, play;
   - an expired token is refused.
3. **Run the test** of section 6.4.
4. **Check Cloudflare's details:**
   - whether captions appear in the HLS manifest;
   - the MP4 download resolution;
   - the download billing.

**Done when:** a test episode plays from a signed URL on both phones, and the vendor is decided.

### Stage 3 — The dashboard

- **The new sections** (section 14.2), behind today's admin guard.
- **The legacy menu group** for books and chapters.
- **The public pages** drafted, and published at stage 6.

**Done when:** the owner publishes a complete test series by themselves: upload, captions, schedule, live.

### Stage 4 — The new app

- **The branch:** built on a `micro-drama` branch cut from `main` after stage 0, one prompt at a time (section 18.1).
- **No dead code:** retired code is removed as each feature lands.
- **iPhone first** (the owner, 2026-12-02). Every feature is proven on the owner's iPhone as it lands: on the iOS development build that D18 makes when `expo-video` and its config plugin settings arrive, and in Expo Go before that. Android is tested afterwards in one pass (D32a), which makes the Android development build and runs every prompt's Android checks. Until then each prompt keeps Android compiling: typecheck, lint, tests and the Android bundle.

**Done when:** every v1 feature works on both phones (the iPhone through each prompt, Android through D32a), the states and accessibility passes are done, and the device walkthroughs pass.

### Stage 5 — Purchases and the stores

This stage needs the owner's store accounts.
1. **Store products:** the plans and coin packs in Play Console and App Store Connect, with prices per country.
2. **RevenueCat:** the offerings (`default` for plans, `coins` for packs), the entitlement rename, and webhook events for coin packs.
3. **Sandbox tests** in both stores, for each path:
   - buy coins;
   - unlock;
   - subscribe;
   - restore;
   - refund;
   - lapse.

**Done when:** every money path is proven in both sandboxes and recorded.

### Stage 6 — Launch

1. The Clerk production cutover, with the dashboard (section 15.1).
2. The Supabase compute confirmed.
3. The public pages published.
4. Store listings, privacy answers and the age rating.
5. Comments: the moderation queue has a named owner who checks it every day and the word list isn't empty, or `comments_enabled` stays off for the first submission (section 12.6).
6. TestFlight and Play's internal testing.
7. Submission: the owner presses Submit.

### Stage 7 — Remove the legacy (2–4 weeks after a stable launch)

1. **Export first.** Export the old catalogue (books, chapters, narration files, covers) to an archive the owner keeps.
2. **Drop the legacy objects** in one migration, with the owner's yes:

| Kind | Objects |
| --- | --- |
| Tables | `books`, `chapters`, `reading_positions`, `library_items`, `unlocks`, `chapter_alerts`, `book_alerts`, and `app_settings` once any value still needed lives in `app_config` |
| Views | `books_catalog`, `chapters_catalog`, `chapters_list`, `chapters_needing_attention` |
| Functions and triggers | `can_play_audio()`, `reader_settings()`, the old broadcast triggers, and the three `notify_*_chapters`/`books` steps |
| Storage | The `audio`, `scripts` and `covers` buckets |
| Realtime | The old topic's policy |
| Jobs | The `notify-new-chapters` schedule |
| What depends on them | The storage policies on the three buckets; `activity_log`'s references to books and chapters; the reader's enums; and `delete-account`'s steps for the legacy tables, without which every account deletion fails after the drop. **Kept:** the Vault secret `notify_new_chapters_secret` and `NOTIFY_CRON_SECRET`, which the new alert job uses (section 10.10) |

3. **Delete the legacy functions** `notify-new-chapters` and `sync-entitlement`.
4. **Delete the dashboard's legacy screens and actions.**
5. **Rename the old architecture document** to `docs/ARCHITECTURE-READER-V1.md`.
6. **Regenerate the types.** This is the only diff with removals, and each removal is listed.

**Undo:** only from the export, which is why it comes first.

### What happens to the existing prompts

| Prompt | Fate |
| --- | --- |
| 22, Part C (Google Play setup) | Its account and store steps move into stage 5's prompt |
| 23 (rewarded ads, version 2) | The design source for v2 ads |
| 28 and 28a–28h (iOS) | The Apple account, build, sign-in and submission steps carry into stages 4–6. The parts about audio, reading and audio downloads no longer apply |
| 26 and 27 (states, accessibility) | Their rules carry into the new AGENTS.md and the new passes |

---

## 18. Release plan

### 18.1 Build order

Step 3 wrote this as the full prompt series on 2026-12-01: `prompts/drama/`, numbered fresh from D01, in the existing prompt format, with `prompts/drama/README.md` as its index (who builds what, and the rules every prompt follows). As always, each prompt is reviewed against the code before it is built.

| Stage | Prompts |
| --- | --- |
| 0 | D01 commit, tag and branch · D02 rewrite AGENTS.md for the micro-drama app |
| 1 | Database: D03 the catalogue · D04 viewer rows and likes · D05 money and the lock rule · D06 rewards and free after a wait · D07 statistics and new-episode alerts · D08 comments, and account deletion for every new table |
| 2 | Video: D09 Cloudflare Stream and the three functions · D10 the vendor test |
| 3 | Dashboard: D11 series and tags · D12 episodes, bulk upload, captions and schedule · D13 money, app settings and viewer support · D14 the moderation queue · D15 the public pages |
| 4 | App: D16 design tokens and the shell · D17 the catalogue, guests and the age check · D18 the player engine and the new development builds · D19 the Watch feed, its rail and likes · D20 the series player, the Episodes sheet and auto-advance · D21 progress, Continue and history · D22 My List and new-episode alerts · D23 comments · D24 Discover and search · D25 the sign-in sheet, tastes and Profile · D26 the unlock sheet, coins and the wallet · D27 Talebrim Unlimited · D28 the daily reward, tasks and free after a wait · D29 settings, the data saver and captions · D30 analytics, playback quality and errors · D31 the states pass · D32 the accessibility pass · D32a the Android pass (the iPhone is tested first, through every prompt) |
| 5 | D33 stores: products, prices per country, RevenueCat and sandbox tests |
| 6 | D34 release: Clerk production, builds, testing and submission |
| v1.1 | Written after launch: downloads · share links · "Rising" lists |
| 7 | D35 remove the legacy |

### 18.2 What the owner needs to do, by vendor

These update the owner reminders in AGENTS.md. The agent guides each one, one dashboard at a time. Following the dashboard's own rule, no secret is ever revealed on screen: values are copied with the copy button.

| Vendor | Task | Needed by |
| --- | --- | --- |
| Cloudflare | Create the account and turn on Stream; an API token for Stream; the signing key and webhook (the agent sets them up as secrets) | Stage 2 |
| Supabase | Move to Pro with Small or Medium compute | Before stage 4 testing |
| Apple | The Developer Program (today's reminder 3); App Store Connect: the app record, the plans and coin packs, prices, the paid apps agreement and bank details (today's reminder 4) | Stages 4–5 |
| Google | The Play developer account (today's reminder 1); Play Console: the app, the plans and coin packs, prices | Stage 5 |
| RevenueCat | Store apps, the `default` and `coins` offerings, the `unlimited` entitlement, webhook events, the optional signature | Stage 5 |
| Clerk | Rotate the open keys, then the production cutover with the dashboard | Stage 6 |
| Art | The new logo and app icon (1024 × 1024 PNG, no transparency); store screenshots at Apple's sizes (1179 × 2556 or 1206 × 2622) | Stage 6 |
| Content | The first series (videos and posters); review the captions; answer where the videos come from | Stages 0–3 |
| Legal | Approve the updated public pages, the Community guidelines among them | Stage 6 |
| Moderation | Decide who checks comment reports every day; approve the filter's word list | Before comments are switched on |

### 18.3 Before submitting

Every item is checked before the build goes to the stores:
- Every money path is proven in both sandboxes (stage 5).
- Clerk production is live for both the app and the dashboard.
- The public pages are updated and published.
- The privacy answers match the analytics events.
- Content has been reviewed against Apple 1.1.4, and the age rating is answered honestly.
- The time-to-first-frame and stall targets are met on the owner's phones.
- Crash reporting is live.
- The originality check is done for every screen.
- Comments: the filter, Report and Block are proven on both phones and the queue has an owner. Otherwise comments stay switched off for this submission.

---

## 19. Quality targets and cross-cutting rules

### 19.1 Performance

| Measure | Target |
| --- | --- |
| New guest, from the age check to the first frame | ≤ 2.5 s on a mid-range Android over 4G |
| Swipe to the next card | ≤ 300 ms |
| Next episode, already open to the viewer | ≤ 500 ms |
| Locked next episode with auto-unlock | ≤ 1.5 s |
| Stalls | < 1% of watch time on 4G |
| Crash-free sessions | ≥ 99.5% |

The database:
- **Today's measured floor** is about 450 ms for a trivial query on the `t3.nano` instance (AGENTS.md, "Performance ceiling"). Every unlock, quote and progress write pays it. So the compute upgrade comes before stage 4 testing: Pro is $25 a month, with Small at $15 or Medium at $60 (supabase.com/pricing).
- **Distance:** the project is in `us-east-1`, far from Lagos.
- **How the design copes with both:**
  - one call for the unlock sheet;
  - batched URL prefetching;
  - a persisted catalogue;
  - progress sent in batches.

Edge Functions: Pro includes 2 million invocations a month, then $2 per million. Batching keeps `playback` well inside that.

### 19.2 Offline

| Situation | What happens |
| --- | --- |
| No network | The catalogue shows from the cache. Episodes need a connection until downloads arrive in v1.1 |
| Progress recorded while offline | Waits in the writer's queue |
| Every screen | Has an offline state in Talebrim's voice, as today |

### 19.3 Accessibility

The standing rules of AGENTS.md § Accessibility carry over, plus these for video:
- **text size:** content text scales to at least 200% (Apple's accessibility guidance); controls over the video stop at 1.5×, because their space is fixed (design direction § 4.3);
- **captions** on by default;
- **custom actions** for every gesture;
- **Reduce Motion:** turns off the countdown's animation, but not autoplay;
- **contrast:** text over video sits on a scrim;
- **targets:** every control at least 44pt;
- **announcements** for unlocks, purchases and errors (`useAnnounce()`).

### 19.4 Security

| Area | Rule |
| --- | --- |
| Data | Row level security on every table |
| Money | Coins move only inside database functions, under a lock |
| Video | Signed playback for every episode, with a short expiry |
| Webhooks | Signatures checked on every one |
| Secrets | Only in the functions' environment |
| Admin actions | Logged |

No screenshot or screen-recording block in v1. Sharing helps growth, and a video stream without DRM can be recorded anyway. Revisit if piracy shows up (section 20).

### 19.5 Privacy and legal

- **What is collected:** the account, progress, follows, likes on episodes, comments with the name shown beside them, comment likes, reports and blocks, coin history, purchases (through the stores) and analytics events with no IP address.
- **Deletion:** inside the app, removing every row (section 10.7).
- **Store forms:** Apple's privacy answers and Google's Data safety form follow from this list.
- **Before an EU launch,** check the EU's consumer guidance on in-app virtual currencies. It wasn't read for this document.

### 19.6 Languages

- **The interface is English at launch.** Each feature keeps its words in one place, so translation later is mechanical.
- **Captions come first:** AI captions cover Portuguese and Spanish, among others.
- **Interface languages** are v2, with a library chosen then, with approval.

### 19.7 Seeing what happens

| Tool | What it shows |
| --- | --- |
| PostHog | Events, playback quality and errors (section 13) |
| Supabase | Function and database logs |
| Cloudflare Stream | Its own analytics |
| RevenueCat | Its own dashboard, for purchases |

---

## 20. Risks and open questions

| # | Risk or question | Effect | What to do | When |
| --- | --- | --- | --- | --- |
| 1 | Where the videos come from | **Answered 2026-12-02:** Talebrim creates every series and its admins upload them through the dashboard; no licensed content, so no DRM and no regional rights | Keep the catalogue growing faster than viewers finish it | Ongoing |
| 2 | Clerk still on its development instance | Launch blocker | Cut over with the dashboard (section 15.1) | Stage 6 |
| 3 | Small database compute, far from Nigeria | Slow quotes, unlocks and writes | Upgrade; prefetch; one-call quote; measure | Before stage 4 testing |
| 4 | RevenueCat's Test Store support for coin packs isn't documented | Coin testing may need the store sandboxes, so the store accounts come earlier | Check at the start of stage 5; open the accounts early | Stage 5 |
| 5 | `expo-video` points to prove (section 7.10) | Downloads, captions, the data saver, headphones behaviour | Prove them in the first player prompt | Stage 4 |
| 6 | Cloudflare points to prove: captions in HLS, MP4 resolution, download billing, DRM | Captions display; download size and cost | Prove them during the vendor test | Stage 2 |
| 7 | App Review: originality (4.1, 4.3(b)), content (1.1.4), age rating | Rejection | The design step's own visual system; per-screen originality checks; a content review | Stages 4–6 |
| 8 | Ad network approval for the content | Delays v2 ads | Check AdMob's policies against the real catalogue | v2 |
| 9 | Piracy by screen recording | Lost revenue | Watch for it; consider a watermark or DRM later | After launch |
| 10 | Prices per country | Revenue and conversion | Recommended: lower prices by hand in lower-income markets; Google changes product by product | Stage 5 |
| 11 | EU rules on virtual currencies | Compliance in the EU | Read them before an EU launch | Before an EU launch |
| 12 | Logo and app icon | Submission needs them | The owner or a designer supplies the art | Before stage 6 |
| 13 | Uncommitted work in both repositories | Migration history and files diverge | Stage 0 | Stage 0 |
| 14 | Comments need a moderator every day | Reports left unanswered are an App Review risk (guideline 1.2) and a risk to the brand | Name the person before launch. The filter and the auto-hide cover the hours between checks, and the off switch (`comments_enabled`) is the fallback | Before comments are switched on |

---

## 21. Sources

Vendor documentation, read 2026-12-01. "Updated" is the date the page itself shows.

| Vendor | Pages |
| --- | --- |
| Cloudflare Stream | Pricing (updated 2026-10-27), developers.cloudflare.com/stream/pricing/ · Securing your Stream (updated 2026-10-27), /stream/viewing-videos/securing-your-stream/ · Direct creator uploads (updated 2026-10-12), /stream/uploading-videos/direct-creator-uploads/ · Webhooks (updated 2026-09-30), /stream/manage-video-library/using-webhooks/ · Captions (updated 2026-10-12), /stream/edit-videos/adding-captions/ · Downloads (updated 2026-11-10), /stream/viewing-videos/download-videos/ · Thumbnails (updated 2026-04-21), /stream/viewing-videos/displaying-thumbnails/ · Network, cloudflare.com/network/ |
| Mux | Pricing overview, mux.com/docs/pricing/overview · Video quality levels, /docs/guides/use-video-quality-levels · Secure playback, /docs/guides/secure-video-playback · Direct uploads, /docs/guides/upload-files-directly · Webhooks and signatures, /docs/core/listen-for-webhooks, /docs/core/verify-webhook-signatures · Auto-generated captions, /docs/guides/add-autogenerated-captions-and-use-transcripts · Subtitles, /docs/guides/add-subtitles-to-your-videos · Static MP4 renditions, /docs/guides/enable-static-mp4-renditions · React Native playback, /docs/frameworks/react-native-video-playback · Mux Data for React Native, /docs/guides/monitor-react-native-video · Multi-CDN post (2019), mux.com/blog/multi-cdn-support-in-mux-video-for-improved-performance-and-reliability |
| Expo | expo-video for SDK 57, docs.expo.dev/versions/v57.0.0/sdk/video/ |
| RevenueCat | In-App Currency, revenuecat.com/docs/offerings/in-app-currency · Webhooks, event types and sample events, /docs/integrations/webhooks · Test Store, /docs/test-and-launch/sandbox/test-store · Offerings, /docs/offerings/overview · Experiments, /docs/tools/experiments-v1/experiments-overview-v1 |
| Apple | App Store Review Guidelines (last updated 2026-10-16), developer.apple.com/app-store/review/guidelines/ · Setting a price, developer.apple.com/help/app-store-connect/manage-app-pricing/set-a-price |
| Google Play | Payments policy, support.google.com/googleplay/android-developer/answer/9858738 · Subscriptions policy, /answer/9900533 · User generated content policy, /answer/9876937 · Setting prices, /answer/6334373 |
| Supabase | Pricing, supabase.com/pricing |

Repositories:
- **The app:** `docs/ARCHITECTURE.md` and AGENTS.md (this repository).
- **The dashboard:** `dashboard:AGENTS.md` (§ Upload Rules, § Deferred Security Tasks), `dashboard:src/lib/auth.ts`, `dashboard:src/proxy.ts`, `dashboard:package.json`, and the migration and function lists in `dashboard:supabase/`.
- **The research:** the DramaBox screenshots (2026-12-01), studied for patterns only and kept out of both repositories.

---

## 22. Glossary

| Term | Meaning |
| --- | --- |
| Series | One story, told in episodes |
| Episode | One video, usually 1–3 minutes, filmed upright |
| Free run | The episodes at the start of a series that are free by their own access |
| Unlock sheet | The screen shown when the next episode is locked |
| Coins | Talebrim's in-app currency. **Bought** coins (including pack bonuses) never expire; **earned** coins (daily reward, tasks) expire on a shown date |
| Lot | One credit of coins, with what remains of it and, for earned coins, an expiry |
| Ledger | The lots and the transaction history together |
| Talebrim Unlimited | The subscription that opens every episode |
| Daily reward | The once-a-day coin claim that builds a streak |
| Streak saver | One missed day in any 7 that doesn't break the streak |
| Free after a wait | One free unlock per series every 24 hours |
| Auto-unlock | Unlocking the next episode with coins at the end of the countdown, if the viewer turned it on |
| Rest of the series | Unlocking every live locked episode of a series at once, at a discount |
| My List | The viewer's saved series, and the tab that shows them beside the watch history. In the data it is `follows`; viewers never read "follow" |
| Like | A viewer's heart on one episode. The rail shows how many an episode has; nobody sees who liked it |
| Comments sheet | The sheet that shows one episode's comments |
| Moderation queue | The dashboard's list of reported comments waiting for a decision |
| Watch | The full-screen feed tab |
| Series player | The full-screen player for one series, swiped episode by episode |
| Player pool | The three reusable video players the feed and series player share |
| Time to first frame | From a card becoming active to its first picture |
| Stall | Playback stopping to buffer after it started |
| HLS | Apple's adaptive streaming format, played on both platforms |
| Signed URL | A video address that works only with a valid, expiring token |
| Direct creator upload | A one-time upload address the browser sends a file to, so it never passes through our servers |
| tus | A resumable upload protocol |
| Webhook | A call a vendor makes to our server when something happens |
| Row level security | Postgres rules that decide which rows each request can see or change |
| Database function | Server code called through Supabase, such as `unlock_episode()` |
| `security definer` | A database function that runs with its owner's rights, so it can do what the caller can't do directly |
| Additive migration | A database change that only adds things |
| Guest | A viewer who hasn't signed in |
| Entitlement mirror | The server's copy of who subscribes, written from RevenueCat |
| Storefront | A country's App Store; prices and currency follow it |
