Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it owns
the schema, and its rules apply to everything in that repository.

# D33 — Stores: products, prices per country, RevenueCat and sandbox tests

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 4.3–§ 4.5, § 10.4, § 10.5, § 11, § 17 stage 5,
> § 18.2, § 20 risks 4 and 10), `docs/MICRO-DRAMA-DESIGN.md` (§ 10.6–§ 10.8, § 12 items 21
> and 31–33), the store steps of prompt 22's Part C and prompt 28g (written, never run),
> what D26 and D27 leave here, `src/lib/revenuecat.ts` and `src/lib/billing.ts` on the
> `ios` branch that day, and RevenueCat's, Apple's and Google's pages as read on 2026-12-02. Review it against the code
> and AGENTS.md before building ("Review prompt D33 against the code and AGENTS.md, and
> revise it."), then stop.
>
> **Kind: owner setup, then proofs.** Mostly store consoles and RevenueCat, which the owner
> fills in one dashboard at a time. Code changes only where a proof fails, plus one
> development-only control if the owner approves the sixth call below. **The App Store side
> comes first; Google Play follows** (the owner, 2026-12-02: iPhone first).
>
> **Why here.** The app has passed D31, D32 and D32a, so the products are made once, for the
> screens that ship. D26 and D27 used RevenueCat's Test Store, whose pages say nothing of coin
> packs (architecture § 20, risk 4) and which can't show the stores' intro offers, refunds or
> local prices. D34 needs this page's proofs (§ 18.3: every money path, both sandboxes).
>
> **The calls the owner may flip:**
> - **Google Play: one subscription with two base plans,** so the two plans are one product
>   to Play, as they are one group to Apple, and a member can't end up paying for both. Ids
>   *proposed*: the subscription `talebrim_unlimited`, its base plans `weekly` and `yearly`.
>   *(Flip: two subscriptions.)*
> - **App Store: one subscription group, "Talebrim Unlimited", with two products,**
>   `talebrim_unlimited_weekly` and `talebrim_unlimited_yearly` (*proposed*, prompt 28g's
>   names less the monthly). Yearly ranks above Weekly, so moving up to Yearly starts at
>   once and moving down waits for the renewal. *(Flip: Weekly ranked on top.)*
> - **An introductory price on the weekly plan only,** as design § 10.7 draws it, and no
>   free trial (architecture § 11.2). How many weeks, and the price, are the owner's: the
>   board's "first 3 weeks" is sample content. *(Flip: an intro price on Yearly too.)*
> - **Each coin pack's product id is its `coin_packs.product_id`, the same string in both
>   stores** (§ 11.3, for example `talebrim_coins_550`), and the `coins` offering's package
>   identifiers are the same strings (*proposed*, unless D26 recorded others).
>   *(Flip: other package identifiers.)*
> - **Development builds move from the Test Store to the stores' sandboxes:** `.env.local`
>   gets the `appl_` and `goog_` keys. *(Flip: keep the Test Store there and test the stores
>   only on TestFlight and internal-testing builds: slower, with no refund control.)*
> - **An owner-only development control requests an App Store refund,** because Apple's
>   sandbox refunds only through its own sheet: a button on the owner's health probe
>   (`src/app/health.tsx`, beside D30's test buttons), *proposed* "DEV: request a refund",
>   calling `Purchases.beginRefundRequestForProduct()` (react-native-purchases 10.10.2, iOS
>   only). *(Flip: prove refunds on Google Play only.)*
> - **Prices: one US-dollar price per plan and pack, the stores' conversion elsewhere, and
>   Nigeria, the Philippines and Brazil lowered by hand, plans and packs together** (§ 11.11),
>   so the ratios of § 11.12 hold everywhere. Every price is the owner's. *(Flip: the stores'
>   conversion everywhere.)*
> - **Family Sharing stays off for the plans:** a shared plan would open every episode for
>   another Talebrim account, and once on it can't be turned off (verify). *(Flip: on.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D32a is done** (the Android development build ran every prompt's Android checklist),
   and D26 and D27 are recorded: the entitlement is `unlimited`; `sync-purchases` and the
   webhook's coin events and refunds are live; the app reads the `default` and `coins`
   offerings.
2. **Apple:** the Developer Program is active, the App ID `com.talebrim.app` exists (EAS
   made it at D18's first build), and the iPhone runs the development build.
3. **Google:** the Play developer account is open, or its verification has started (Owner
   task 9; AGENTS.md § Owner reminders). Part B needs it verified; Part A doesn't.
4. **The coin packs are in the dashboard** (D13's Money section): each active `coin_packs`
   row has its `product_id`, coins, bonus, first top-up flag, badge and order, and
   `app_config` holds the money values.
5. **The owner has chosen every price:** one US-dollar price per plan and pack, and which
   countries to lower. The agent types none (AGENTS.md: never invent product decisions).
6. **Testers:** two fresh email addresses for Apple sandbox testers (never used as an Apple
   Account), and two Google accounts for Play's license testers.

If any is false, say which and stop. **Start the two long waits on day one, whatever the
order of the work:** Apple's agreement with its bank and tax details (Owner task 1) and
Google's account and payments profile (Owner task 9) each take days.

## Owner tasks for this prompt, one dashboard at a time

### The App Store (first)

**1 · App Store Connect: the agreement** (appstoreconnect.apple.com → Business) — *blocks
every App Store product test; days.* Only the Account Holder can accept. Paid Applications
Agreement → accept; add the bank account and the tax forms (Nouvrix LLC is a US company: its
W-9); wait until it reads Active.

**2 · App Store Connect: the app record,** if D18 didn't make it. Apps → + → New App: iOS;
the name "Talebrim" if it is free on the store; English (U.S.); bundle ID `com.talebrim.app`;
a SKU; Full Access. Note the app's numeric Apple ID (App Information): D34 needs it.

**3 · App Store Connect: Talebrim Unlimited** (the app → Monetization → Subscriptions).
1. A subscription group, reference name "Talebrim Unlimited", localized (English U.S.)
   with the display name "Talebrim Unlimited".
2. In it, two auto-renewable subscriptions: Weekly (1 week) and Yearly (1 year). Both in
   the one group, or a switch buys a second subscription (guideline 3.1.2(b)).
3. For each: the price (the base storefront in US dollars; Apple sets the other 174
   storefronts; then lower Nigeria, the Philippines and Brazil by hand, which stops Apple
   adjusting those three); availability in every storefront where the app is; a localization
   (display name "Talebrim Unlimited", the description "Every episode of every series"); a
   review screenshot of the Unlimited screen from the development build, with a note saying
   where it is; Family Sharing off.
4. Ranking: Yearly above Weekly.
5. On Weekly, an introductory offer: Pay as you go, for the owner's number of weeks at the
   owner's price, in every storefront. Apple offers it to people new to the group.

A product reads Missing Metadata until it is complete, then Ready to Submit. The first ones
are reviewed with the first app version (D34 attaches them). Menu names: verify at review.

**4 · App Store Connect: the coin packs** (Monetization → In-App Purchases → + →
Consumable), one per active `coin_packs` row: a reference name; the product ID exactly the
row's `product_id` (permanent, and never reusable); the price, by the same rule; a
localization (display name and description, *proposed* "{N} coins" and "Coins to unlock
episodes in Talebrim.", copy to flag); a review screenshot of Get coins, with a note.

**5 · App Store Connect: the In-App Purchase key** (Users and Access → Integrations →
In-App Purchase → generate). Download the `.p8` once (Apple shows it once), note the Key ID
and the Issuer ID, keep the file outside the repo, and never paste it into a chat.

**6 · RevenueCat: the App Store app** (the project `talebrim`).
1. Apps → + New → App Store: the name, bundle ID `com.talebrim.app`, and the In-App
   Purchase key (the `.p8`, Key ID, Issuer ID).
2. Its public key (Project settings → API keys), `appl_…`, into `.env.local` as
   `EXPO_PUBLIC_REVENUECAT_IOS_KEY`, pasted with the copy button. Restart Metro with
   `npx expo start -c`.
3. Apple Server to Server notification settings → "Apply in App Store Connect": the URL for
   Production and Sandbox, Version 2. Without it, refunds reach RevenueCat late.
4. Products: add, or import, the two plans and every coin pack for the App Store app.

**7 · App Store Connect: sandbox testers** (Users and Access → Sandbox → Testers → +): a
fresh email each; one tester's storefront the United States, the other's Nigeria, the
Philippines or Brazil, to see a lowered price. On the iPhone: Settings → Developer → Sandbox
Apple Account (it appears after a first sandbox purchase in a development build). The
phone's own Apple Account is not changed.

**8 · RevenueCat: the entitlement, the offerings and the webhook** — the App Store's
products now; Google Play's join the same way at task 14.
1. Entitlements → `unlimited`: attach the plan products. Keep the Test Store's attached.
2. Offerings → `default` (current; D27 left it `$rc_weekly` and `$rc_annual`): each
   package gets its store product beside its Test Store one.
3. Offerings → `coins` (D26's): one custom package per active pack (identifier: the product
   id), each with its store product beside any Test Store one D26 could make. Never
   attached to an entitlement: coins live in the server's ledger.
4. The restore behaviour (Project settings): record it. Recommended: RevenueCat's default,
   which moves a plan to the account that restores it; coins can't follow, because the
   server credits a pack once per store transaction (§ 11.4). Verify the names at review.
5. Integrations → Webhooks → "Talebrim server" (prompt 22a's): production and sandbox, all
   apps, all events. HMAC signing (§ 10.5): if D26 left it off, turn it on and copy the
   secret, shown once, with the copy button into the dashboard's `.env` as
   `REVENUECAT_WEBHOOK_SIGNING_SECRET` (D26's name); the agent sets it as the function's
   secret as D26 step 5 does, and a test event still answers 200.

### Google Play (after the App Store)

**9 · Play Console: the account, payments and the app** — *start on day one; the checks
take days.* If the developer account isn't open: play.google.com/console → sign up, as an
organization for Nouvrix LLC (its D-U-N-S number; US$25; identity verification), which
skips the 12-tester, 14-day closed test a personal account needs before production. Setup
→ Payments profile: the merchant account, bank and tax. Home → Create app: the name
"Talebrim", English (United States), App, Free, the declarations.

**10 · RevenueCat: the Play Store app.** Apps → + New → Google Play Store: the name and the
package `com.talebrim.app`. Its public key, `goog_…`, into `.env.local` as
`EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (copy button), and into EAS's `production` environment
for Part B's build (its step 1).

**11 · Play Console: testers and the first upload.** The account's License testing page
(RevenueCat's guide names it under Play apps settings): add the two Google accounts. Internal
testing → Testers → an email list with them; copy the opt-in link, and each tester opens it
signed in with that account (products don't load otherwise). After Part B's build:
Internal testing → Create new release → upload the `.aab` (Play App Signing on; the EAS
keystore is the upload key) → roll it out to the testers. Play allows products only after an
upload that carries the billing permission.

**12 · Play Console: Talebrim Unlimited and the coin packs** (Monetize with Play →
Products; Google's 2025 model: product, purchase option, offer; verify the menus at review).
1. Subscriptions → Create subscription: `talebrim_unlimited`, "Talebrim Unlimited"; base
   plans `weekly` (auto-renewing, 1 week) and `yearly` (1 year), each priced (US dollars;
   Play converts; lower the three countries by hand, product by product, since Play withdrew
   pricing templates on 2025-10-27), then activated. On `weekly`, an offer: new customers
   only, one discounted recurring phase of the owner's weeks and price; activate it.
2. One-time products → Create, one per active `coin_packs` row: the product ID exactly its
   `product_id`, a name and a description; a purchase option to buy, priced the same way;
   activate.

**13 · Google Cloud and Play Console: RevenueCat's service credentials** (RevenueCat's
guide, read 2026-12-02).
1. Google Cloud: enable the Google Play Android Developer API and the Google Play Developer
   Reporting API; a service account with Pub/Sub Editor and Monitoring Viewer; a JSON key.
2. Play Console → Users and permissions → Invite new users: the service account's email, the
   app, and the account permissions "View app information and download bulk reports
   (read-only)", "View financial data, orders, and cancellation survey responses", "Manage
   orders and subscriptions" and "Manage store presence" → Invite user.
3. RevenueCat → the Play app → Service Account Credentials JSON → upload, then delete the
   local file. Validation can take up to 36 hours.

**14 · Real-time developer notifications, then Play's products in RevenueCat.** Google
Cloud: Pub/Sub on. RevenueCat → the Play app's settings → Connect to Google → copy the
topic ID. Play Console → Monetize with Play → Monetization setup → Real-time developer
notifications: the topic name; notification content "Subscriptions, voided purchases, and
all one-time products"; Save; Send test notification; RevenueCat then shows "Last
received". Then task 8's steps 1 to 3 for Play's products (`talebrim_unlimited:weekly`,
`:yearly` and each pack).

## Steps

### Part A — the App Store side

1. **Re-audit, read-only, and report any difference before going on.**
   - The app: `ENTITLEMENT_ID` is `unlimited` (`src/lib/revenuecat.ts`); how it finds
     `default` and `coins` and joins a package to its `coin_packs` row; D27's
     `introOffer()`; `billingKeyUsable()`; no in-app plan switch (D27 retired it: Manage
     subscription opens the store's page).
   - The functions (dashboard repo): `sync-purchases` and `revenuecat-webhook` credit once per
     store transaction, refund through `refund_coin_purchase()`, keep a refund that arrives
     first (§ 10.5), and check the signature. D26 chose the field the ledger keys on
     (`store_purchase_identifier` expected): confirm it on the first App Store purchase,
     before any other is made.
   - The active `coin_packs` rows (read-only SQL). RevenueCat's configuration is read from
     what the app loads (step 4), because the server key can't read the project's
     configuration (D27 found it); never widen that key for this.
   - `drama_coins.sql` and `entitlements_rls.sql` pass, each run with
     `npx supabase db query --linked -f supabase/verify/<file>`.
2. **The ratios** (§ 11.12). From the owner's US prices (said in chat, never written to a
   file unless the owner asks), `coin_packs`, `app_config` and a typical series' locked
   episodes × its `coins_per_episode`: first top-up value (3–5×), pack bonuses (+10–15%),
   weekly against the coin cost of one series (½–⅔), yearly against weeks of weekly (about
   8), the daily reward against one episode a day, the rest-of-series discount (10–20%).
   The owner changes prices or rows; the agent changes nothing.
3. **The keys,** by a scratch script outside the repo that reads `.env.local` in-process and
   prints only true or false: the iOS key is set and starts with `appl_`. Never a prefix.
4. **What the iPhone loaded,** with no purchase: over Metro, the offerings the app received
   (package ids, product ids, the store's price strings, the intro phase). They must be App
   Store products, not the Test Store's.
5. **The refund control** (the sixth call above), if approved: iOS only, `__DEV__` and the
   owner's account only (the health probe's guards); it finds the last coin pack bought and
   calls the SDK inside `src/lib/revenuecat.ts`, as every SDK call does. Apple's sandbox
   sheet approves any reason, and declines when "Other" says DECLINE; Apple's forums report
   it failing with "Cannot Connect": then record it and keep Play's refund proof.
6. **Run the iOS sandbox checklist.** For each line: the phone's result; the server's rows
   (read-only SQL from the dashboard repo, counts and ids only: `coin_lots`,
   `coin_transactions`, `coin_accounts.debt` and `first_top_up_at`, `episode_unlocks`,
   `entitlements`); and RevenueCat's webhook deliveries (all 200, read by the owner).

### Part B — the Google Play side (after Part A)

1. **EAS's `production` environment, for Play's first upload,** created by the owner in
   their own terminal, one at a time, with
   `npx eas-cli env:create --environment production --visibility plaintext`:
   `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`,
   `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` (the development instance's until D34's cutover),
   `EXPO_PUBLIC_POSTHOG_KEY`, `EXPO_PUBLIC_POSTHOG_HOST`, `EXPO_PUBLIC_REVENUECAT_IOS_KEY`
   (`appl_`) and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (`goog_`). Never
   `EXPO_PUBLIC_DEVELOPER_EMAIL`, `EXPO_PUBLIC_POSTHOG_DEBUG`, a `test_` key or
   `eas env:push`. The agent checks the names, and the keys' prefixes as true or false, in a
   script that never prints a value; D34 completes and audits this environment. Then the
   build, run by the owner or with their yes:
   `$env:EAS_NO_VCS=1; npx eas-cli build --profile production --platform android`
   (AGENTS.md § Standing lessons, EAS on this PC). Report the build id and versionCode; Owner
   task 11 uploads it. **Never install the Play build over the development build:** Play
   signs it with Google's key, and Android refuses it as an update.
2. **The keys and what the Android phone loaded,** as Part A's steps 3 and 4: the Android
   key starts with `goog_`; on D32a's development build, signed in to the Play Store as a
   license tester, the offerings hold Play's products and prices.
3. **Run the Android sandbox checklist,** with the same evidence as Part A's step 6.

### Part C — across the stores

1. A plan bought in one store shows on the other phone as managed there, with no Subscribe
   (`boughtElsewhere()`, if D27 kept it). Coins bought on one phone are on the other after
   sign-in (§ 11.3: they belong to the account, and nothing needs restoring).
2. Prices: the owner reads each console's price table for the United States, Nigeria, the
   Philippines and Brazil; the phones show the store's own string in a lowered storefront
   (the Nigerian sandbox tester; Play Billing Lab's country), and the app does no maths on
   money (§ 11.11).
3. **Fix only what fails.** App code behind store checks, with Android's words pinned by
   their tests; a function in the dashboard repo only with the owner's yes, redeployed, with
   D26's HTTP proofs run again. Then `npm run typecheck`, `npm run lint`, `npm test`, and the
   iOS and Android bundle exports, one at a time, so both keep building.

## iOS sandbox checklist (the development build, the sandbox Apple Account)

- Get coins lists every active pack with the App Store's price, the first top-up first with
  its pill, "Best value" from the database, "About N episodes".
- **Buy coins** on Get coins: the balance updates within about 3 seconds (§ 5.3); one
  `coin_lots` row for the transaction; the webhook later adds nothing.
- **Buy at a lock:** "Buy 550 coins and unlock episode 13" credits, unlocks and plays it from
  its start. After the first top-up, that pack never shows again (`first_top_up_at` set).
- **Unlock** with coins; the rest of the series (its price, the full price and the saving);
  auto-unlock and its note ("Episode 13 unlocked. 20 coins used, 100 left.").
- **Subscribe** to Weekly: D27's intro line for a new sandbox tester, and none for one who
  had the plan (App Store Connect → Sandbox → the tester → clear the purchase history to
  repeat); `entitlements` holds the account with `store` `app_store` and the sandbox
  environment; every episode opens; no unlock sheet. **Change plan** through Manage
  subscription (the store's page): to Yearly at once, back to Weekly at the renewal, and
  never two plans at the same time.
- **Restore** after deleting and reinstalling the app: the plan returns. On another
  throwaway account with the same sandbox Apple Account: no coins arrive twice.
- **Refund** a pack (the refund control): the webhook's CANCELLATION, then a `refund`
  transaction; unspent coins removed, spent coins become `debt`, unlocked episodes stay
  unlocked, and the next purchase repays the debt.
- **Lapse:** cancel the plan (or let the sandbox's renewals run out): Profile reads "Free
  plan", the episode on screen finishes, the next locked episode checks access (§ 4.5), and
  the `entitlements` row goes.
- A cancelled purchase sheet shows nothing; a failure shows the App Store's words
  (`failureMessage()`). Delete account, as a throwaway with coins: the confirmation says the
  coins are lost and the plan isn't cancelled by it.

## Android sandbox checklist (D32a's development build, a license tester)

- The same lines as the iPhone's, in Google Play's words, with `store` `play_store`.
- Play's test cards: "Test card, always approves"; "always declines" (the failure words,
  nothing credited); "Slow test card, approves after a few minutes" (the coins arrive when
  it completes).
- Manage subscription opens Play's page: report whether Play offers a change of plan there,
  and what Play does if a member is shown the other plan anywhere (D27 shows a member none).
- **Refund** a pack from RevenueCat's customer page (Refund), or from Play Console's order
  management: the same ledger results as on the iPhone.
- **Lapse:** cancel in the Play Store app (Payments & subscriptions → Subscriptions); a test
  week renews every 5 minutes, at most six times. Play Billing Lab can move a test plan to
  grace or hold, and repeat the intro offer for the same account.

## Record it

A Decisions entry in AGENTS.md, "D33 as built": the product ids, base plans, offer ids,
package identifiers and offerings; RevenueCat's settings (restore behaviour, the webhook's
filters, the signature); each checklist line with what was seen and what wasn't, per store;
prices only if the owner asks. In the dashboard's AGENTS.md, any function changed. The report
ends with § Owner reminders' open items, one line each; an item is removed only when the owner
says it is done.

Do not:
- type, invent or change a price, a plan name or a discount, or price a product in one
  country only.
- put a `.p8` key, an Issuer ID, a service-account JSON, a webhook secret, the RevenueCat
  secret key or a public key's value in a prompt, AGENTS.md, a commit or the chat, or print a
  key or its prefix.
- put a `test_` key or `EXPO_PUBLIC_DEVELOPER_EMAIL` in EAS's `production` environment.
- buy with real money, a real Apple Account or a card that isn't Play's test card.
- install the Play build over the development build.
- rename `unlimited`, `default`, `coins` or their packages, or detach the Test Store
  products.
- turn Family Sharing on without the owner.
- submit anything for review, or attach products to a version (D34).
- describe the stores' refund policies anywhere in the app (design § 11.2).

Sources: architecture § 4.3–§ 4.5, § 5.3, § 10.4, § 10.5, § 10.10, § 11, § 17, § 18.2,
§ 20; design § 10.6–§ 10.8, § 11, § 12; prompt 22 (Part C) and prompt 28g. Read 2026-12-02,
under https://www.revenuecat.com/docs/ : `test-and-launch/sandbox/test-store`,
`…/sandbox/apple-app-store`, `…/sandbox/google-play-store`,
`service-credentials/creating-play-service-credentials`,
`platform-resources/server-notifications/apple-server-notifications` and
`…/google-server-notifications`, `integrations/webhooks` and its event types; Google,
https://developer.android.com/google/play/billing/test ; Apple, "Testing refund requests",
https://developer.apple.com/documentation/storekit/testing-refund-requests , and the App
Review Guidelines (3.1.1, 3.1.2), https://developer.apple.com/app-store/review/guidelines/ .
