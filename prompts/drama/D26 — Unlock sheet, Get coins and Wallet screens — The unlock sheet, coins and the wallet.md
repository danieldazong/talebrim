Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D26 — App: the unlock sheet, coins and the wallet

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 4.3, § 4.4, § 5.3, § 8.5, § 9.4, § 9.8, § 10.4,
> § 10.5, § 11.1–§ 11.7, § 11.11–§ 11.13, § 13.2, § 20), `docs/MICRO-DRAMA-DESIGN.md`
> (§ 6.1, § 7, § 9, § 10.6, § 10.8, § 11–§ 13), the code on the `ios` branch that day
> (`src/lib/revenuecat.ts`, `billing.ts`, `server-plan.ts`, `queries/billing.ts`,
> `src/hooks/use-purchase.ts`), the dashboard's `supabase/functions/` and RevenueCat's
> pages, read 2026-12-02 (Sources). Testing order as the owner set it on 2026-12-02: the
> iPhone first, Android in D32a. Review it against the code and AGENTS.md before building
> ("Review prompt D26 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work, app and server.** The unlock sheet, Get coins and Wallet;
> `sync-purchases` (new) and the webhook's coin events in the dashboard repository.
>
> **Why here.** The lock is where viewers meet money (§ 4.3). D20 left `TODO(unlock)` on
> the locked tiles and the chapter card, D25 `TODO(wallet)` on Profile; D27 (Unlimited)
> and D28 (the wait, rewards) build on this sheet.
>
> **The calls the owner may flip:**
> - **Coins are credited only from what RevenueCat's API lists:** `sync-purchases` and
>   every webhook event read the customer's purchases, credit the coin packs not yet
>   credited and refund those marked `refunded`. An event's own `transaction_id` and
>   `price` are never trusted, as today's plan sync trusts no event and as RevenueCat
>   recommends. *(Flip: credit from the event's fields, as § 10.5's table reads.)*
> - **Reading purchases gets its own 3-second throttle** (*proposed*); the plan keeps
>   today's 10 seconds. § 5.3 wants the balance within 3 seconds of the store's
>   confirmation, so the call right after a purchase must reach RevenueCat. *(Flip: one
>   10-second throttle, leaving a pack bought soon after a check to the webhook.)*
> - **Profile's Coins row opens Wallet** (the balance, the history, auto-unlock, "Get
>   coins"); Get coins holds the packs. *(Flip: the row opens Get coins.)*
> - **The webhook checks RevenueCat's optional signature** when its secret is set, after
>   today's Authorization header (§ 10.5). *(Flip: the header alone.)*
> - **Sandbox and Test Store coin purchases credit coins,** as sandbox plans count today.
>   *(Flip: production only, after launch.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D05 is live and `drama_coins.sql` passes:** `coin_packs`, the ledger, `unlock_quote()`,
   `unlock_episode()`, `unlock_rest_of_series()`, `set_auto_unlock()`, `coin_summary()`,
   `coin_history()`, `credit_coin_purchase()`, `refund_coin_purchase()`. This page names
   them as § 9.8 does: read their arguments and answers in D05's migration and the types.
2. **D17, D18, D20 and D25 are built:** D17's `coins` and `unlockQuote` query roots
   (never persisted) and its `isSignedIn` guard; D18's `lib/video/tokens.ts` with
   `refreshPlayback()`; D20's `useLockMoment()` with `TODO(unlock)`, the Episodes sheet
   route and its close button, `unlocksBySeriesOptions()` and the chapter card; D25's
   sign-in sheet and Profile with `TODO(wallet)`.
3. **An active `coin_packs` row** (the dashboard's Money section, D13) whose `product_id`
   is the store product's id.
4. **`REVENUECAT_SECRET_KEY` can read purchases** (`customer_information:purchases:read`;
   the key `talebrim-server` has "Customer information: read & write"): one read of a test
   customer's purchases answers 200, with nothing printed.
5. **The owner's yes** before any function is deployed or secret set.
6. **The owner's iPhone runs the app** with the Test Store key: the iOS development build,
   or Expo Go, whose RevenueCat browser mode sells simulated purchases (reader Decisions
   2026-10-06, "Test Store purchases in Expo Go").

If any is false, say which and stop.

**Owner tasks for this prompt, one dashboard at a time:**

**1 · RevenueCat** (app.revenuecat.com → `talebrim`) — *blocks the Test Store coin
checks only; minutes.*
1. Product catalog → Test Store → new product: can a one-time (consumable) product be
   made? Its page (read 2026-12-02) names subscriptions only (architecture risk 4). If not,
   say so: coin purchases are then proven at D33 in the stores' sandboxes, and the rest of
   this page goes ahead.
2. If so: one product per pack, each with its `coin_packs` row's id (for example
   `talebrim_coins_550`, § 11.3), at the owner's price. Saved products can't be edited:
   check the id first.
3. Offerings → new offering `coins`, each pack a package with a custom identifier
   (*proposed*: its product id). `default`, the plans, stays current.
4. Attach no pack to any entitlement: RevenueCat says a consumable attached to one unlocks
   it forever.
5. Optional (call 4): Integrations → Webhooks → "Talebrim server" → turn on signing; copy
   the secret with the copy button into the dashboard's `.env` as
   `REVENUECAT_WEBHOOK_SIGNING_SECRET` (*proposed* name). It is shown once.

## Part A — The server (the dashboard repository)

1. **Read first:** the dashboard's AGENTS.md (the entitlement mirror),
   `_shared/entitlements.ts`, `revenuecat-webhook/index.ts`, `sync-entitlement/index.ts`,
   `supabase/config.toml`, D05's migration, and RevenueCat's pages again. On 2026-12-02:
   - `GET /v2/projects/{project_id}/customers/{customer_id}/purchases` takes `limit` (to
     100), `starting_after` and an optional `environment`; a purchase has `id`,
     `product_id`, `store_purchase_identifier`, `status` (`owned`, `refunded`),
     `quantity`, `store` (`test_store` among them), `environment` and `purchased_at`.
   - `NON_RENEWING_PURCHASE` is "a purchase that won't auto-renew"; `CANCELLATION` covers
     "a subscription or non-renewing purchase was canceled or refunded" (`price` negative
     for a refund); a retry repeats the event's `id`; 5 retries over about 80 minutes; a
     60-second timeout; the optional `X-RevenueCat-Webhook-Signature`
     (`t=<unix time>,v1=<hex>`, HMAC-SHA256 of the time, a full stop and the raw body).
   - The ledger keys a purchase by the store's transaction id (§ 9.4, `source_ref`):
     `store_purchase_identifier` is expected. Confirm it on the first real purchase,
     before anything is credited, and record it.
2. **`_shared/purchases.ts`** (*proposed*): `syncPurchases(db, api, userId)`, for a
   Clerk-shaped id only (`isClerkUserId()`), reads every page of the customer's purchases
   (404: no customer, nothing to do). For a product with a `coin_packs` row (active or
   not: a pack retired after a sale still credits) it calls `credit_coin_purchase()` when
   `owned` and `refund_coin_purchase()` when `refunded`, as D05 takes them. Both are
   idempotent by the transaction id, and a refund met before its credit is D05's
   `coin_pending_refunds`. Other products are skipped; a `quantity` other than 1 goes to
   D05's function if it takes one, else is credited once and reported. It throws on a
   RevenueCat or database failure (`RevenueCatError`, `describeFailure()`) and logs no id.
3. **`sync-purchases`** (new; `supabase/functions/sync-purchases/index.ts`; § 10.4): a
   `POST` with the viewer's Clerk token, verified as `sync-entitlement` does (move
   `verifiedClaims()` to *proposed* `_shared/clerk.ts` and share it), CORS for the web
   preview, `verify_jwt = false` in `config.toml`. It syncs the plan exactly as
   `sync-entitlement` (its throttle unchanged), then `syncPurchases()` unless this instance
   read this viewer's purchases in the last 3 seconds (call 2), and answers `{ active,
   expires_at, balance }`. The balance is D05's figure (`credit_coin_purchase()`'s answer,
   or `coin_summary()` called as the viewer with the verified token, as D05's grants
   allow), never worked out here. RevenueCat failing: 502; the database: 500.
   `sync-entitlement` stays, unchanged, for the legacy app (§ 10.8).
4. **`revenuecat-webhook`** (§ 10.5): for every event but `TEST`, each Clerk id it names
   (today's `customerIds()`) gets `syncCustomer()` and `syncPurchases()`, whatever the type
   (call 1). With `REVENUECAT_WEBHOOK_SIGNING_SECRET` set, the signature is checked on the
   raw body before parsing, in constant time, the time within 5 minutes; else 401. The
   Authorization check stays first. The log names the type and counts only.
5. **Secrets and deploys,** with the owner's yes: the signing secret, if turned on, from
   the `.env` through a temporary env file deleted afterwards, confirmed by its stored
   digest, never printed; `npx supabase functions deploy <name> --no-verify-jwt --use-api
   --project-ref fwjrdzzdtshbqrfkgivd` for both functions.
6. **Proven over HTTP,** with throwaway viewers made through Clerk's Backend API
   (`+clerk_test`) and deleted afterwards through `delete-account`:
   - `sync-purchases`: CORS 200, `GET` 405, no or a garbage token 401, a new viewer 200
     with `active: false` and `balance: 0`.
   - The webhook: no or a wrong header 401; with signing on, a wrong signature or an old
     time 401; `TEST` 200; a made-up `NON_RENEWING_PURCHASE` naming a throwaway viewer and
     a real pack's product answers 200 and credits nothing (RevenueCat lists no such
     purchase): the event isn't trusted.
   - If the Test Store sells packs: one test purchase is credited exactly once (one
     `coin_lots` row, one credit in `coin_transactions`, read with read-only queries);
     another sync and RevenueCat's own delivery add nothing. RevenueCat's pages show no
     Test Store refund (its refund endpoint is Web Billing's): refunds wait for D33.
   - `deno check` on every changed file; the dashboard's `typecheck`, `lint` and `build`;
     every verify script still passes (no database object changes here).

## Part B — The app's plumbing

7. **The billing client** (`src/lib/revenuecat.ts`): *proposed* `getCoinOffering(userId)`
   (`getOfferings().all["coins"]`, null when missing) and `buyCoins(userId, pkg)`
   (`purchasePackage()`, returning the product id and `transaction.transactionIdentifier`
   of the SDK's `MakePurchaseResult`). Coins are never restored (§ 11.3).
8. **`src/lib/server-plan.ts` calls `sync-purchases`:** *proposed* renames
   `syncServerPlan()` → `syncPurchases()` and `syncServerPlanWithin()` →
   `syncPurchasesWithin()`, answering `{ active, expiresAt, balance }`, read as untrusted.
   Today's triggers stay, and a fourth joins (§ 10.4): once per session for every
   signed-in viewer, which catches a missed coin webhook (`components/providers.tsx`).
9. **The one purchase path** (`src/hooks/use-purchase.ts`) gains coin packs: after a
   completed purchase, `syncPurchasesWithin(5_000)` as for plans, then the balance key is
   invalidated. `failureMessage()` loses "chapters" (*proposed* for a pending pack: "…Your
   coins arrive as soon as it's done."). The `purchase_*` events take § 13.2's shape for
   both kinds (`product_kind` `coins` or `plan`, `product_id`, `from`, `episode_id`),
   replacing today's `package_id` and story properties in `src/lib/analytics.ts`.
10. **Queries** (*proposed* `src/lib/queries/coins.ts`): `unlockQuoteOptions(userId,
    episodeId)` under D17's `unlockQuote` root; `coinSummaryOptions(userId)` (refetched on
    focus), `coinHistoryOptions(userId)` (paged by `p_before`) and `coinPacksOptions()`
    (active rows, readable by viewers: § 9.10) under its `coins` root; and
    `coinOfferingOptions(userId)` under `billing`. All three roots are never persisted
    (§ 8.5), as D17's `query-client.test.ts` pins.
11. **`src/lib/coins/rules.ts`** (new, pure, tested; § 8.3) reads each server answer as
    untrusted data: `unlock_quote()` into the sheet's state (`enough_coins`, `need_coins`,
    open, member, unavailable) with `auto_unlock`, first top-up eligibility, the rest of
    the series and the wait fields kept for D28; `unlock_episode()`'s `unlocked`,
    `already_open`, `insufficient`, `price_changed`, `unavailable`. Pack rows:
    *proposed* `coinPacksFrom()` joins a store package to its `coin_packs` row by product
    id, shown only when both exist; the price is the store's `priceString`, never computed
    (§ 11.11); the first top-up pack first while eligible ("First top-up" pill, `teal`
    fill), then by `sort`; the row's `badge` as "Best value" (`blush` fill). Its words,
    design § 11.3's unless marked:
    - "Episode 13 is locked", "You have 120 coins", "Unlock episode 13 for 20 coins";
    - "You have 5 coins. Episode 13 costs 20." (§ 11.5's "This episode: 20 coins · Your
      balance: 5" has a middle dot, which design § 11.2 forbids);
    - "Buy 550 coins and unlock episode 13" (spoken: "Buy 550 coins for {price} and unlock
      episode 13");
    - "Episode 13 unlocked. 20 coins used, 100 left." (§ 4.3's "· −20 coins" breaks the
      same rule);
    - "About 27 episodes": whole episodes, rounded down, at the series' price on the sheet
      and at `reader_config()`'s default on Get coins (check D03 returns it);
    - "53 episodes for 901 coins, not 1,060" and "Unlocks the 40 episodes out now. New
      episodes unlock one at a time." (§ 11.6): words, never a struck-through number;
    - singulars ("1 coin"); coin counts grouped ("1,060") by *proposed* `formatCoins()` in
      `src/lib/format.ts`, in tabular figures.
12. **Parts:** the coin (design § 7: a `champagne` disc, an inner ring and a dot in `ink`
    at 35%, drawn in code) as *proposed* `src/components/coins/coin.tsx`, unless an earlier
    prompt made one; `pack-row.tsx` and `history-row.tsx` beside it (*proposed*).

## Part C — The screens

13. **The unlock sheet** (`src/app/unlock/[episodeId].tsx`, § 8.2; design § 10.6),
    registered inside D17's `isSignedIn` guard as D20 registers the Episodes sheet (a form
    sheet, `raised`, never transparent), with a grabber and D20's close button back to the
    episode that was playing. **It opens over what is already on screen:** the chapter
    card's dimmed last frame, or the series poster dimmed (D20's locked page) when it comes
    from the Episodes sheet or a swipe. Never the locked episode's own frame: `playback`
    returns nothing for a locked episode but its status, because a signed token for its
    thumbnail would open its stream too (the coordinator's correction of 2026-12-02;
    architecture § 4.3, § 11.5 and design § 10.6 are being changed to match).
    - **Guards:** a guest gets `requireAccount("unlock")` first (D17); a member, or an
      episode the quote says is open, closes the sheet and plays.
    - **Top:** the series title (Title 3), "Episode 13 is locked", the coin and the balance.
    - **Enough coins:** the ember "Unlock episode 13 for 20 coins"; the auto-unlock switch
      ("Unlock next episodes automatically", "20 coins each. We'll show a note.",
      `set_auto_unlock()`); "Unlock the rest" when offered, asking once through *proposed*
      `confirmAction()` (beside `confirmDestructive()` in `src/lib/confirm.ts`, web-safe
      like it), then `unlock_rest_of_series()`.
    - **Not enough:** the header line, then the pack rows; the row is the button (the coins
      in Headline 700, the bonus and "About N episodes" in Footnote, the price in an
      outlined capsule).
    - **Then:** "Talebrim Unlimited", "Every episode of every series",
      `// TODO(unlimited): D27` (a marker the README's table lists only for Profile); the
      wait row's place, `// TODO(wait): D28` (the README's marker: D28 draws "Free in 6 h
      12 min" and "Watch free now" there; nothing is drawn until then); "Coins have no cash
      value." with Terms of Use and Privacy Policy.
    - **Unlock** (`unlock_episode()` at the quote's price): `unlocked` closes the sheet,
      announces the result (`useAnnounce()`) and plays from the start; `price_changed`
      refreshes with nothing charged (§ 11.5); `insufficient` refreshes; `already_open`
      plays; `unavailable`: "This episode isn't available right now." (*proposed*).
    - **A pack:** the store's sheet, `usePurchase()`, the sync, `unlock_episode()`, then
      close and play (§ 4.4). Coins not arrived yet: the sheet stays with "Your coins are on
      their way. They'll show here in a moment." (*proposed*) and refreshes with the balance.
    - **After any unlock,** D18's `refreshPlayback(episodeId)` and D20's
      `unlocksBySeriesOptions()` are refetched, so `playback` signs the episode and its
      tile shows the open lock.
    - **It opens from** D20's `useLockMoment()`, whose `TODO(unlock)` this replaces: the
      chapter card before a locked episode, a swipe onto a locked page, and a locked tile,
      whose Episodes sheet it replaces (one sheet at a time, § 11.5).
14. **Auto-unlock** (§ 4.3, § 11.7): D20's chapter card shows a lock before a locked
    episode and calls the lock moment. With auto-unlock on and the quote (fetched when the
    card appears) saying the balance covers it, the card instead counts down as before an
    open episode, then `unlock_episode()` and play, with the result line as a small note.
    Target: 1.5 seconds (§ 5.3).
15. **Get coins** (`src/app/coins.tsx`, inside D17's `isSignedIn` guard, as is
    `wallet.tsx`; design § 10.8): the balance in Title 2 tabular figures beside the coin;
    "30 earned coins expire on 31 December" from
    `coin_summary()`, when any do; the pack rows ("Buy 550 coins", *proposed*); the terms
    "Coins have no cash value. Bought coins never expire. Earned coins expire on the date
    shown." and, from § 11.3, "Coins are lost if you delete your account." (*proposed*
    wording), never a word on the stores' refunds; Terms and Privacy; the Unlimited link
    (`// TODO(unlimited): D27`, hidden for a member). A purchase updates the balance and
    announces "550 coins added." (*proposed*).
16. **Wallet** (`src/app/wallet.tsx`): the balance split into bought and earned, with
    expiry dates; the ember "Get coins"; the auto-unlock switch; `coin_history()`, newest
    first and paged, with *proposed* rows "Bought 550 coins", "Earned coins", "Unlocked
    episode 13 of {series}" (from the cached catalogue; "a series" when absent), "Earned
    coins expired", "Refund" and "Changed by support", each with its signed amount and
    date; a debt (§ 11.4): "You owe 40 coins from a refunded purchase. They come out of
    your next top-up." (*proposed*).
17. **Profile's `TODO(wallet)`:** the Coins row shows the balance and opens Wallet.
18. **States:** the sheet loads as its title and three line shapes over what was on
    screen, never a spinner on a blank sheet; failed: one line and Try again; offline: "Unlocking needs a
    connection." (*proposed*). Get coins and Wallet have all four. No coin offering, or no
    pack in `coin_packs`: "Coins aren't available right now." (*proposed*), never empty
    rows. Where billing can't run: today's `billingUnavailableLine()`.
19. **Analytics** (§ 13.2): `unlock_sheet_shown` (`series_id`, `episode_id`, `state`,
    `wait_available`, `first_top_up_eligible`) once per open; `unlock_completed`
    (`episode_id`, `method` `coins`, `rest_of_series` or `auto`, `coins`);
    `unlock_failed` (`reason`: *proposed* `insufficient`, `price_changed`, `unavailable`,
    `network`); `coins_viewed` (`from`: *proposed* `wallet`); step 9's `purchase_*`.
    Never a price.

## Checks

- **Tests:** `src/lib/coins/__tests__/rules.test.ts` (every quote state and answer, a
  garbled answer, every string and its singular, "About N episodes" at its edges, the pack
  join and its order), `billing.test.ts`, `query-client.test.ts`, `server-plan.test.ts`.
  Control runs (a persisted quote, a price formatted in the app, a pack shown without its
  row) each fail a test.
- `npm run typecheck`, `npm run lint`, `npm test`; the iOS bundle, then the Android one,
  exported, so Android keeps building; `grep -rn "TODO(unlock)\|TODO(wallet)" src` finds
  nothing.
- **Apple and the honesty rules:** nothing says bought coins expire (3.1.1); no plan is
  sold on the sheet (3.1.2, design § 15 change 5); no countdown on an offer, no
  struck-through price (§ 11.13). **The originality check** (design § 13, "The lock"): no
  coin grid, no timers, Unlimited on its own screen.

## iOS checklist (must pass; the owner's iPhone, Expo Go or the development build)

- As a guest, the countdown into a locked episode opens the sign-in sheet (`unlock`).
- Signed in, with 100 coins added through the dashboard's Viewer support (D13): Unlock
  plays from the start with the note; Wallet's history shows it.
- Auto-unlock on: the next locked episode unlocks at the end of the countdown, within 1.5
  seconds, with the note.
- Not enough coins: the pack rows with the Test Store's prices; if the Test Store sells
  packs, one purchase credits once and the episode plays. Record whether Expo Go's browser
  mode sells a pack, and whether the development build does.
- The price changed in the dashboard while the sheet is open: it refreshes, no charge.
- A locked tile in the Episodes sheet: the unlock sheet takes its place, over the dimmed
  poster; from the chapter card, over its dimmed last frame. No frame of the locked
  episode ever shows.
- Get coins and Wallet; airplane mode on each; the largest text size; VoiceOver hears "Buy
  550 coins for {price} and unlock episode 13".
- **The agent reads over Metro:** each quote's state, each call and its answer, and the
  analytics captures, with no price in any.

## Android checklist (run in D32a, the Android pass)

- The sheet from the countdown and from a locked tile; Unlock; auto-unlock.
- A Test Store pack on the Android development build, if the Test Store sells one; Google
  Play's words in a failure line.

## Record it

The dashboard's AGENTS.md: `sync-purchases`, the webhook's change, the secret by name, the
purchase field the ledger keys on, the proofs. This AGENTS.md: "D26 as built", the calls
taken, every *proposed* name and what it became, whether the Test Store sells packs, and
what was seen on the iPhone and what wasn't. The report ends with § Owner reminders' open
items, one line each.

Do not:
- compute, convert or format a price; show coins as money; describe the stores' refunds;
  say bought coins expire.
- attach a coin pack to an entitlement, or sell a plan on the sheet.
- ask for, or show, any frame or thumbnail of a locked episode.
- credit from the webhook's own fields (unless call 1 is flipped), or write a coin, an
  unlock or a ledger row from the app.
- put RevenueCat's secret key or the signing secret in the app or `.env.local`.
- persist a quote, a balance or the history; show a countdown on an offer or a
  struck-through number.
- change a database object: if D05's functions don't fit, report it.

Sources: architecture § 4.3, § 4.4, § 5.3, § 8.3, § 8.5, § 9.4, § 9.8, § 9.10, § 10.4,
§ 10.5, § 10.8, § 11, § 13.2, § 20; design § 6.1, § 7, § 9, § 10.6, § 10.8, § 11, § 12,
§ 13, § 15; prompt 22a; the reader app's Decisions (D02 moves them to
`docs/AGENTS-READER-V1.md`) 2026-10-02 ("Subscriber access on the server as built") and
2026-10-06 ("Test Store purchases in Expo Go"); `react-native-purchases` 10.10.2's types
(`MakePurchaseResult`, `PurchasesOfferings.all`); RevenueCat, read 2026-12-02:
https://www.revenuecat.com/docs/api-v2/customer/resources ,
https://www.revenuecat.com/docs/api-v2/purchase ,
https://www.revenuecat.com/docs/integrations/webhooks ,
https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields ,
https://www.revenuecat.com/docs/platform-resources/non-subscriptions ,
https://www.revenuecat.com/docs/getting-started/entitlements and
https://www.revenuecat.com/docs/test-and-launch/sandbox/test-store .
