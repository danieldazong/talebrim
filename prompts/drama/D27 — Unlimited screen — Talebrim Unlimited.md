Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D27 — App: Talebrim Unlimited

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 1.1, § 4.5, § 11.1, § 11.2, § 11.13, § 13.2,
> § 16, § 17 stage 5), `docs/MICRO-DRAMA-DESIGN.md` (§ 9, § 10.5, § 10.6, § 10.7,
> § 10.12, § 11, § 12 items 21, 32 and 33, § 13), the code on the `ios` branch that day
> (`src/app/subscription.tsx`, `src/components/subscription/`, `src/hooks/use-plans.ts`,
> `use-entitlement.ts`, `use-purchase.ts`, `src/lib/billing.ts`, `revenuecat.ts`,
> `src/lib/queries/billing.ts`, `src/components/providers.tsx`) and the dashboard's
> entitlement mirror (migration `20261002120000`, `supabase/functions/_shared/entitlements.ts`,
> `supabase/verify/`). Testing order as the owner set it on 2026-12-02: the iPhone first,
> Android in D32a. Review it against the code and AGENTS.md before building ("Review
> prompt D27 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: adapted, plus a rename.** M10 (`/subscription`) becomes the Unlimited screen
> (`/unlimited`), and the entitlement `ad_free` becomes `unlimited` in RevenueCat, on the
> server and in the app, with the owner's yes (§ 11.2).
>
> **Why here.** The unlock sheet and Get coins (D26) and Profile (D25) point at Unlimited
> with `TODO(unlimited)`. The rename has to come before any real store product exists, and
> D33 then makes the real products against `unlimited`.
>
> **The calls the owner may flip:**
> - **The rename is a new entitlement.** RevenueCat's documentation (read 2026-12-02)
>   doesn't say an entitlement's identifier can be changed, so `unlimited` is created, the
>   plan products are attached to it, and `ad_free` is detached and deleted once the
>   proofs pass. Its internal id changes too (`REVENUECAT_ENTITLEMENT_ID`). *(Flip: keep
>   `ad_free` and skip the rename.)*
> - **Weekly and yearly only** (§ 11.2): the Test Store's monthly product leaves the
>   `default` offering; yearly is selected first, as today's "Best value" was.
>   *(Flip: keep monthly, or weekly first.)*
> - **No in-app plan switch:** a member sees the plan, the renewal date and "Manage
>   subscription", which opens the store's page (design § 10.7). Today's "Switch plan" and
>   `productToReplace()` retire. *(Flip: keep today's switch.)*
> - **The introductory price shows only when the store says this viewer may have it:**
>   on the App Store, RevenueCat's eligibility check, with "unknown" counted as no (as
>   RevenueCat advises); on Google Play, the default offer's intro phase. *(Flip: none
>   recommended: an intro price shown to someone who would pay the full price is a false
>   offer.)*
> - **"View as a free reader" retires** (owner-only, development builds): locks are now
>   the server's, so the phone can't show a member what a viewer without the plan sees.
>   Test with a second account. *(Flip: keep it, saying it changes only what is drawn.)*
> - **`unlimited_viewed` replaces `subscription_viewed`** (§ 13.2); `plan_selected`,
>   `restore_tapped` and `restore_completed` stay, as D30 keeps them. *(Flip: § 13.2
>   exactly, D30's own flip, and those three go.)*
> - **Every verify script that seeds a subscriber with `ad_free` changes that one value to
>   `unlimited`,** and all of them run again after the rename (the coordinator's
>   correction of 2026-12-02). They would fail otherwise, though § 9.13 says existing
>   scripts pass "unchanged". *(Flip: none: the rename needs it.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D26 is built:** `sync-purchases`, `syncPurchases()` in `src/lib/server-plan.ts`, the
   `purchase_*` events in § 13.2's shape, and the `TODO(unlimited)` markers on the unlock
   sheet and Get coins; D25's on Profile; D16's in `components/providers.tsx` (the lapse)
   and its `src/lib/plans.ts` (`openPlans()`, `SUBSCRIPTION_FROM`, `isSubscriptionFrom()`);
   D17's `isSignedIn` guard holding `subscription`; D18's `clearPlaybackCache()`; D20's
   member rule (`tileState()`, `episodesLine()`).
2. **The owner's yes** to the rename (call 1), the migration, the deploys and the secret.
3. **No real store product exists** (D33 hasn't run). If one does, stop: the rename then
   needs the store products attached and a plan for real subscribers.
4. **The owner's iPhone runs the app** with the Test Store key (Expo Go or the iOS
   development build).

If any is false, say which and stop.

**Owner tasks for this prompt, one dashboard at a time:**

**1 · RevenueCat** (app.revenuecat.com → the `talebrim` project) — *blocks Part A;
minutes.*
1. Product catalog → Entitlements → new: identifier `unlimited`, description "Talebrim
   Unlimited". Attach the Test Store plan products (`ad_free_weekly_v2`, `ad_free_yearly`,
   and `ad_free_monthly_v2` while any test plan on it still runs). RevenueCat grants an
   entitlement at once to everyone who bought a product attached to it, so nobody loses
   access meanwhile.
2. Copy the new entitlement's internal id from its page, with the copy button, into the
   dashboard's `.env` as the new `REVENUECAT_ENTITLEMENT_ID` (the server key can't read
   the project's configuration). If the page doesn't show it, a fresh test purchase's
   active entitlements do, as on 2026-10-02.
3. Offerings → `default`: keep `$rc_weekly` and `$rc_annual`, remove `$rc_monthly`
   (call 2). If the Test Store can give the weekly product an introductory price, add one
   to see the line; otherwise it is seen at D33.
4. **After Part A's proofs,** and not before: detach the products from `ad_free`, then
   delete `ad_free` (and, if the owner wants, the setup wizard's unused `talebrim_pro`).

## Part A — The rename (the dashboard repository, then the app)

1. **List every live `ad_free`** in both repositories (code, SQL, verify scripts,
   comments). On 2026-12-01: `ENTITLEMENT` in `_shared/entitlements.ts`, which § 11.2's
   list leaves out; `has_active_plan()`; the plan check inside D05's `playback_grants()`,
   which tests a named viewer rather than the caller and so carries its own `'ad_free'`
   (rename it there too, or better, have it call one shared helper); the `entitlements`
   rows; the verify scripts that
   seed a subscriber: `entitlements_rls.sql` (7 uses on 2026-12-01),
   `audio_read_policy.sql` (2) and `locked_text_rls.sql` (2), D05's
   `drama_playback_grants.sql` and `drama_coins.sql` if they seed one, any later script
   that does, and the archived `v2/wait_unlock_rls.sql`; `ENTITLEMENT_ID` in
   `src/lib/revenuecat.ts`; comments in `src/lib/billing.ts`, `src/lib/queries/billing.ts`
   and `src/hooks/use-entitlement.ts`; `PlanState`'s `"ad_free"` in `src/lib/profile.ts`.
2. **The migration** (owner's yes): `has_active_plan()` checks `'unlimited'` (only its
   body changes, as on 2026-09-30); in the same transaction `update public.entitlements
   set entitlement = 'unlimited' where entitlement = 'ad_free'`, so a running plan keeps
   opening episodes; the table's and the function's comments follow. Run it first inside a
   transaction that rolls back, with every verify script, then push. Regenerated types
   should show no change.
3. **The verify scripts** (call 7): in each one step 1 found, only the seeded value
   changes; each keeps its check count (list them, before and after);
   `entitlements_rls.sql` gains one check that an `ad_free` row no longer counts
   (*proposed*). After the migration and the deploys, run **every** verify script in
   `supabase/verify/` (not `v2/`, which fails against v1 by design) and record each count.
4. **The functions:** `ENTITLEMENT = "unlimited"` in `_shared/entitlements.ts`;
   `REVENUECAT_ENTITLEMENT_ID` set from the `.env` through a temporary env file, deleted
   afterwards and confirmed by its stored digest, never printed. Deploy, straight after the
   migration, every function that imports the module: `sync-purchases`,
   `revenuecat-webhook`, `delete-account` and the legacy `sync-entitlement`. A minute
   between them touches test accounts only: there are no real viewers. The legacy reader
   app (`ENTITLEMENT_ID = "ad_free"`) stops seeing a plan once step 4 of owner task 1 is
   done; it only has to stay recoverable (§ 17).
5. **The app:** `ENTITLEMENT_ID = "unlimited"`; `PlanState`'s `"ad_free"` becomes
   `"member"` (*proposed*); comments follow; tests follow.
6. **Proven over HTTP,** with a fresh throwaway viewer for each promotional grant (a grant
   made again after a revoke never shows active: reader Decisions 2026-10-02, "Subscriber
   access on the server as built"), made through Clerk's Backend API and deleted afterwards
   through `delete-account`: a promotional `unlimited` granted through RevenueCat's API,
   then `sync-purchases` answers `active: true`; under that viewer's token
   `has_active_plan()` is true, `can_watch_episode()` answers `member` for a locked
   episode, and `playback` (D09) signs it; revoked and synced, `active: false`, `locked`
   and refused. RevenueCat's test event to the webhook answers 200. After owner task 1.4,
   the owner's running Test Store plan, if any, still opens a locked episode.

## Part B — The Unlimited screen

7. **The route:** `git mv src/app/subscription.tsx src/app/unlimited.tsx` (`/unlimited`,
   § 8.2, pushed), with its entry in D17's `isSignedIn` guard renamed, and
   `src/components/subscription/` to `src/components/unlimited/` (*proposed*). In D16's
   `src/lib/plans.ts`, *proposed* `openUnlimited(from, episodeId?)` replaces `openPlans()`,
   and `UNLIMITED_FROM` with its guard replaces `SUBSCRIPTION_FROM` and
   `isSubscriptionFrom()` (*proposed* values `unlock_sheet`, `coins`, `profile`).
8. **The plan lines** (design § 10.7; `plansFrom()` in `src/lib/billing.ts`, adapted and
   tested). The billed amount is always the largest line (Title 2):
   - **Weekly with an introductory price this viewer may have:** "{intro price} a week for
     the first 3 weeks" (the design's words, with the store's count), then "Then {price} a
     week. Renews automatically until you cancel." at full strength, never faded.
   - **Weekly without one:** "{price} a week", then "Renews automatically until you
     cancel." (*proposed*).
   - **Yearly:** "{price} a year", then "About {price} a week", smaller and in `muted`:
     the store's own `pricePerWeekString`, never worked out in the app.
   - **Other intro shapes,** with *proposed* words: a single payment ("{intro price} for
     the first 3 weeks"), and a free trial, which § 11.2 rules out but which would be
     stated if a store ever had one, never hidden.
   - *Proposed* `introOffer(product, eligibility, store)`, pure: `product.introPrice` with
     `checkTrialOrIntroductoryPriceEligibility()` (iOS only; anything but eligible counts
     as no) on the App Store, and `product.defaultOption.introPhase` on Google Play
     (`react-native-purchases` 10.10.2's types: `PricingPhase`'s `price.formatted`,
     `billingPeriod` and `billingCycleCount`). Tests for both shapes, each payment mode,
     eligible, ineligible and unknown.
   - The "Save N%" and "Best value" plan badges retire: design § 10.7 draws none, and
     "Best value" is a coin pack's pill now.
9. **The rest of the screen** (design § 10.7): the large title "Talebrim Unlimited"; "Every
   episode of every series, for as long as you're a member."; the two plan cards on
   `surface` (the selected one with a 2pt `ember` border and an ember check), one radio
   each for screen readers, saying the card's lines; three lines with `teal` checks
   (*proposed*: "Every episode of every series, with no coins", "New episodes the moment
   they go live", "No waiting for free episodes"); the ember "Subscribe", which opens the
   store's own confirmation sheet; "Restore purchases", "Terms of Use" and "Privacy
   Policy" as links; then the small print in the store's words, through `storeWords()`:
   "Payment is charged to your Apple Account when you confirm. Cancel anytime in your
   Apple Account settings." (the design's), and on Android "Payment is charged to your
   Google account when you confirm. Cancel anytime in Google Play." (*proposed*).
10. **A member's screen** (design § 10.7): the plan (`PlanStatusCard`, the store's title),
    the renewal date and, on its own line, the price (today's `renewalLine()` joins them
    with a middle dot, which design § 11.2 forbids), "Billed through the App Store",
    "Manage subscription" (the `managementURL`, else `subscriptionsUrl()`: one tap, § 1.1),
    "Restore purchases", Terms of Use and Privacy Policy. No plan cards and no upsell
    (Apple: no upsell to a subscriber). A plan bought through the other store keeps
    today's line: "Your plan is managed in {store}. Change or cancel it there."
11. **After a purchase or restore that ends active:** `syncPurchasesWithin(5_000)` (D26),
    then, opened from the unlock sheet with an episode, back to that episode, which plays
    from its start (the return path D16 removed with the chapters, now for episodes);
    otherwise the member's screen. "Your Talebrim Unlimited plan is active." is announced
    (today).
12. **Every `TODO(unlimited)` is replaced:** the unlock sheet's row (D26) →
    `openUnlimited("unlock_sheet", episodeId)`; Get coins' link → `openUnlimited("coins")`,
    hidden for a member; Profile (D25): the upsell card's "See plans" →
    `openUnlimited("profile")` for a viewer without the plan, and for a member the status
    row, "Talebrim Unlimited" over "Renews 3 January" (*proposed*), opening `/unlimited`;
    D16's in `components/providers.tsx`, by step 14.

## Part C — The member state across the app

13. **One input, read everywhere the app draws a lock** (§ 11.2; design § 10.5, § 10.6,
    § 10.12): `useEntitlement()`'s `active`, through the display rule D20 built. Audit
    each place: the Episodes sheet's header ("66 episodes. All open with Talebrim
    Unlimited."), its tiles (a member never meets a lock), the chapter card (no lock
    moment), the unlock sheet (never shown: it closes and plays), Profile's pill and
    Unlimited row, Get coins' link. The server still decides what plays.
14. **The lapse and start watchers** (`src/lib/queries/billing.ts`,
    `components/providers.tsx`, where D16 left `TODO(unlimited)`; § 4.5, § 11.2): on a
    lapse, the episode on screen plays to its end, while D18's `clearPlaybackCache()`
    empties the prefetched URLs and the quotes are dropped, so the next episode asks
    `playback` again. On a start, `syncPurchases()` (today's start watcher) and the quotes
    are dropped (D18 never caches a `locked` answer), so the next episode plays. Adapt
    `entitlement-lapse.test.ts` and `entitlement-start.test.ts`.
15. **Retire,** leaving nothing dead: `productToReplace()` and the switch, the plan badges,
    `currentPlan()` if nothing reads it, today's "Cancel subscription" link (Manage opens
    the page where cancelling is), and the free-reader preview (call 5:
    `src/lib/dev-preview.ts` and its test, `useFreeReaderPreview()`, its calls in
    `use-purchase.ts` and `lib/session.ts`, and its switch on Profile; the owner's health
    probe link stays).
16. **States:** where billing can't run, today's `Unavailable`; the entitlement not known
    yet: the status card's and the plan cards' shapes; plans failed: one line and Try
    again; offline: "The plans load when you're back online." (*proposed*); an offering
    without both plans: failed, never empty cards.
17. **Analytics** (§ 13.2; call 6): `unlimited_viewed` (`from`) once per open, in place of
    `subscription_viewed`; the `purchase_*` events with `product_kind` `plan`;
    `plan_selected` (`package_id`), and `restore_tapped` and `restore_completed`, whose
    `from` becomes `unlimited` (*proposed*, for today's `subscription`). Never a price.

## Checks

- **Tests:** `billing.test.ts` (`introOffer()`, each plan line, the payment terms in both
  stores' words, singular and plural weeks), `profile.test.ts` (`member`), the two watcher
  tests. Control runs: an intro line shown with eligibility unknown, the full price faded,
  a per-week figure worked out in the app; each fails a test.
- `npm run typecheck`, `npm run lint`, `npm test`; export the iOS bundle, then the Android
  one, so Android keeps building; `grep -rn "ad_free" src` finds no live use, and
  `grep -rn "TODO(unlimited)" src` finds nothing.
- **The dashboard:** the migration's rolled-back run and its push; every verify script
  passes, with the counts listed; `deno check`; `typecheck`, `lint` and `build`; Part A's
  HTTP proofs.
- **Apple's subscription rules** (design § 12 items 21, 32 and 33): the billed amount is
  the most prominent price; the renewal price is plain; Restore, Terms and Privacy are
  reachable; no upsell to a member; cancelling is one tap away.
- **The originality check** (design § 13, "Membership" and "The lock"): no tab, no gold,
  no countdown, no struck-through price.

## iOS checklist (must pass; the owner's iPhone, Expo Go or the development build)

- Unlimited opens from Profile's upsell, from the unlock sheet's row and from Get coins:
  both plans with the Test Store's prices; the billed amount is the largest line on each
  card; the yearly per-week line is smaller and `muted`; the small print is Apple's words.
- Subscribe in the Test Store: the member state everywhere (Profile's "Unlimited" and its
  status row, the Episodes sheet's header, a locked episode playing with no sheet, Get
  coins without the link). Opened from the unlock sheet: back to that episode, playing
  from its start.
- The member's screen: the plan, the renewal date, Manage subscription (the Test Store has
  no management page: RevenueCat gives no URL for it), Restore.
- The lapse: Test Store plans end after their last renewal (reader Decisions 2026-10-01,
  "Dashboard locks, seen by a subscriber"). The episode playing finishes, and the next
  locked one opens the unlock sheet. In Expo Go, whose browser mode sends no customer-info
  events, the lapse shows at the next refetch (returning to the app); expected.
- **[D33]** The introductory line, once App Store Connect has a weekly product with an
  introductory offer and a sandbox tester: not checkable here unless the Test Store can
  model one (owner task 1.3).
- The largest text size: the billed amount stays the largest line; VoiceOver reads each
  card as one radio with its lines.
- **The agent reads over Metro:** the offering's packages, the eligibility answer, each
  card's lines, and `unlimited_viewed`.

## Android checklist (run in D32a, the Android pass)

- The screen in Google Play's words; a Test Store purchase on the Android development
  build; the member state; the lapse.

## Record it

In the dashboard's AGENTS.md: the rename (the new entitlement's identifier and internal
id, as the 2026-10-02 entry recorded `ad_free`'s; the secret by name only), the migration,
the verify scripts and their counts, the proofs. In this AGENTS.md: "D27 as built", the
calls taken, every *proposed* name and what it became, what was seen on the iPhone and
what wasn't. The report ends with § Owner reminders' open items, one line each.

Do not:
- change anything for the rename before the owner's yes, or delete `ad_free` before the
  proofs pass.
- show an introductory price to a viewer the store hasn't said may have it, or fade,
  shrink or strike through the price that follows it.
- work out, convert or format any price.
- sell a plan anywhere but `/unlimited`, or show an upsell to a member.
- change `entitlements` beyond the value and its comment, or any function but
  `has_active_plan()`.
- put RevenueCat's secret key or any secret in the app or `.env.local`.

Sources: architecture § 1.1, § 4.5, § 9.5, § 9.13, § 10.4, § 11.2, § 11.13, § 13.2, § 16,
§ 17; design § 9, § 10.5, § 10.6, § 10.7, § 10.12, § 11, § 12, § 13; prompt 22a; the
reader app's Decisions (D02 moves them to `docs/AGENTS-READER-V1.md`) 2026-10-01
("RevenueCat's Test Store until Google Play", "Dashboard locks, seen by a subscriber",
"View as a free reader"), 2026-10-02 ("Subscriber access on the server as built") and
2026-10-06 ("iOS billing as built", "Test Store purchases in Expo Go"); the dashboard's
AGENTS.md (the entitlement mirror); `react-native-purchases` 10.10.2's types
(`introPrice`, `defaultOption`, `checkTrialOrIntroductoryPriceEligibility`); RevenueCat,
read 2026-12-02: https://www.revenuecat.com/docs/getting-started/entitlements and
https://www.revenuecat.com/docs/subscription-guidance/subscription-offers ; Apple,
https://developer.apple.com/app-store/subscriptions/ .
