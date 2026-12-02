Read AGENTS.md first and follow it strictly. Do only what is on this page.

# 28g — iOS: billing through the App Store (store setup and sandbox tests)

> **Written 2026-10-08** by prompt 28 (the audit), from `src/lib/revenuecat.ts`,
> `src/lib/billing.ts`, the M10, M11 and delete-account code and AGENTS.md (Decisions —
> 2026-10-06, "iOS billing as built", "Test Store purchases in Expo Go"; 2026-10-02,
> "Subscriber access on the server as built"; 2026-10-08, "Prompt 28 as built"), and
> Apple's, RevenueCat's and Expo's pages as read that day. Review it against the code
> and AGENTS.md again before building ("Review prompt 28g against the code and AGENTS.md,
> and revise it."), then stop.
>
> **Kind: finish and verify on a build, and the store setup.** The code is done: M10,
> M11 and delete account speak the App Store; a plan bought in the other store shows
> "managed in {store}"; the server mirrors an App Store plan as `app_store`. Test Store
> purchases are proven in a scratch test but not seen on the phone. What has never
> existed is **Apple's side**: an app record, a subscription group, three products, a
> RevenueCat App Store app, the `appl_…` key, a sandbox tester. This is AGENTS.md § Owner
> reminders 4, and it is mostly the owner's.
>
> **The longest lead time after Apple's enrolment** is the Paid Applications Agreement
> and the bank and tax details: Apple takes days to approve them, and the sandbox
> loads no products without them.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **28a is done**: the App ID `com.talebrim.app` exists (EAS made it at the first build)
   and a development build runs on the iPhone.
2. **The Paid Applications Agreement is accepted** and the bank and tax details are
   approved (Owner task 1). Without them App Store Connect shows the products and the
   sandbox cannot sell them.
3. The owner has chosen the **prices**: this project invents none (AGENTS.md § Decision
   Making & Clarifications). The agent never types a price.
4. **28c is recommended first** (a reader who buys should be able to sign in with Apple),
   not required.

## Owner tasks for this prompt, one dashboard at a time

**1 · App Store Connect: the agreement** (appstoreconnect.apple.com → **Business**; Apple
renamed "Agreements, Tax, and Banking") — *blocks everything below; days.* Only the
Account Holder can accept. Paid Applications Agreement → request/accept; add the **bank
account** and the **tax forms** (a US company: its W-9 and the entity's details); wait for
the status to read Active. Start this the day the Apple account opens.

**2 · App Store Connect: the app record** — *blocks the products and 28h.*
Apps → **+** → New App: platform iOS; **Name** (unique on the App Store; "Talebrim" if
free); primary language English (U.S.); **Bundle ID** `com.talebrim.app` (it appears in
the list because EAS registered it); **SKU** any unique string you will remember;
User Access: Full. Record the App's numeric **Apple ID** (App Information): `eas submit`
wants it as `ascAppId` (28h).

**3 · App Store Connect: the subscription group and three products** — *blocks the
sandbox.* App → Monetization → **Subscriptions** → Create group:
1. **Group reference name** "Talebrim Unlimited"; localization (English U.S.): the group's
   display name "Talebrim Unlimited" (it names the subscription on the reader's
   Subscriptions screen).
2. In that one group create three auto-renewable subscriptions. **All three in one
   group**, or a switch buys a second subscription (guideline 3.1.2(b)).
   | | Duration | Recommended product ID (permanent once created) |
   | --- | --- | --- |
   | Weekly | 1 Week | `talebrim_unlimited_weekly` |
   | Monthly | 1 Month | `talebrim_unlimited_monthly` |
   | Yearly | 1 Year | `talebrim_unlimited_yearly` |
   Reference names "Talebrim Unlimited Weekly" and so on; the product IDs differ from the
   Test Store's (`ad_free_weekly_v2`, …) on purpose: the plan is **Talebrim Unlimited**
   (Decisions — 2026-10-01, "The paywall for a first visit") and RevenueCat maps each store's
   product to the same package. Guideline 3.1.2(a): a subscription period of at least seven
   days (a week is).
3. For each: the **price** (the owner's), availability in the storefronts the owner wants,
   and a localization: display name "Talebrim Unlimited", description "Every chapter of
   every story". Use the **same display name on all three** (RevenueCat's advice).
4. **Ranking** in the group: Apple orders a group from the highest service level down, and
   an upgrade (to a higher level) takes effect at once, a downgrade at the next renewal.
   All three give the same access, so choose the order deliberately; a common order is
   Yearly, Monthly, Weekly. Re-read Apple's "Subscription groups" help page that day before
   fixing it, because it also fixes what happens on a switch.
5. **Review information**: one screenshot of M10 (the plan screen) per product and a short
   note ("Profile → See plans"); take it from the running app (28h's note on screenshot sizes).
   A product reads **Missing Metadata** until its localization and screenshot are in, then
   **Ready to Submit**. The first subscriptions are reviewed **with the first app version**: they
   are attached to it on its version page (28h).

**4 · App Store Connect: the In-App Purchase key** — *RevenueCat needs it.* Users and
Access → **Integrations** → **In-App Purchase** → generate a key; download the `.p8`
**once** (Apple shows it once), and note the **Key ID** and the **Issuer ID**. Keep the file
outside the repo and never paste it into a chat. Optionally also an **App Store Connect API key**
(Team Keys, access "App Manager") which RevenueCat can use to import products and check their
metadata; that same key type is 28h's `eas submit` key, but make a separate one for each use.

**5 · RevenueCat** (the existing project "talebrim", which holds the Test Store):
1. Project → **Apps** (or "Apps & providers") → **+ New** → **App Store**: the app name,
   **Bundle ID** `com.talebrim.app`, the **In-App Purchase key** (the `.p8`, Key ID, Issuer ID).
2. **Products**: add `talebrim_unlimited_weekly`, `_monthly` and `_yearly` for the App Store
   app (import them if the optional API key is connected). They show "Missing metadata" until
   the products are complete in App Store Connect.
3. **Entitlements** → `ad_free` → attach the three App Store products (it already holds
   the Test Store's; **keep those**: Android still runs on them until Play is live).
4. **Offerings** → `default` → attach each App Store product to the **same package** as its
   Test Store twin (`$rc_weekly`, `$rc_monthly`, `$rc_annual`). **Do not** make a new
   offering or rename the packages: the Android app reads them.
5. Project settings → **API keys** → the App Store app's **public** key, `appl_…`.
   Put it in `.env.local` as `EXPO_PUBLIC_REVENUECAT_IOS_KEY`, replacing the Test Store copy
   that sits there now (keep the old line commented if the owner wants to test Test Store
   purchases on the iPhone later: a Test Store key works only in a development build). Restart
   Metro with `npx expo start -c`. The agent checks it **by name and by a true/false test in a
   scratch script, never by printing the key or its prefix**. The same key goes into EAS's
   `production` environment in 28h, and **never a `test_…` key** (`billingKeyUsable()` makes a
   store build refuse one).

**6 · App Store Connect: a Sandbox Apple Account** — *blocks the purchase checks.* Users and
Access → **Sandbox** → Testers → **+**: a name, a **real email you can read and have never used
as an Apple Account**, a password you keep, a storefront. On the iPhone, Settings → Developer →
**Sandbox Apple Account** → sign in with it (RevenueCat's page: the entry appears after a first
sandbox purchase attempt in a development build, and Developer Mode must be on). The phone's
own Apple Account is not changed.

## What the sources say

- **Two keys, two worlds.** `lib/revenuecat.ts` reads `EXPO_PUBLIC_REVENUECAT_IOS_KEY` on iOS
  and the Android key on Android, never the other's. `billingAvailable()` is true in the
  Talebrim app on iOS and in Expo Go with a Test Store key (browser mode, simulated); a
  `test_…` key works in a development build only (`billingKeyUsable(key, __DEV__)`).
- **The words and the rules** are per store (`storeWords()`, `plansFrom()`,
  `failureMessage()`, `nothingToRestore()`, `subscriptionsUrl()` in `lib/billing.ts`).
  `productToReplace()` is Google Play's only: on iOS a switch is another purchase in the group,
  and Apple moves the reader (an upgrade at once, a downgrade at the next renewal), so M10
  shows the plan in effect until a downgrade renews.
- **The server needs nothing.** `entitlements.store` is free text; the webhook and
  `sync-entitlement` read the plan from RevenueCat's REST API; an App Store plan mirrors as
  `app_store`, and sandbox plans count as in the app (Decisions — 2026-10-02).
- **Apple's rules for the paywall** (guideline 3.1.2, read 2026-10-08): (a) a subscription must
  give ongoing value and last at least seven days; (b) a reader must not be able to subscribe to
  several variations by accident; (c) before asking to subscribe, say clearly what the reader
  gets for the price, and meet **Schedule 2 of the Apple Developer Program License Agreement**
  (re-read it that day: it lists what the screen must show, including the subscription's name,
  length, price, and working links to the Terms and the Privacy Policy). RevenueCat's notes on
  rejections, kept in Decisions — 2026-10-06, "iOS billing as built": the **billed price is the
  most prominent amount** with per-week figures smaller, Terms and Privacy reachable in the
  app (M10 has both as links), Restore working.
- **Sandbox pace** (RevenueCat's page, 2026-10-08): renewals run fast (a one-month plan renews
  every 5 minutes, a one-year plan hourly) and are capped per day ("a maximum of 12 times per
  day"), so a plan lapses on its own after a while; prices shown in the sandbox can be off, so
  trust App Store Connect's.

## Steps

1. **Re-audit.** Read `lib/revenuecat.ts`, `lib/billing.ts`, `lib/queries/billing.ts`,
   `hooks/use-plans.ts`, `hooks/use-purchase.ts`, `app/subscription.tsx`,
   `components/subscription/`, `lib/paywall.ts`, the delete-account words in `lib/profile.ts`,
   and `lib/__tests__/revenuecat.test.ts`, `billing.test.ts`. Then **review M10 and M5a against
   guideline 3.1.2 and Schedule 2** as read that day, listing every gap (the price's prominence,
   the auto-renew statement, the cancel instruction in "your Apple Account settings", the links).
   Fix only what Apple's text requires, and keep Android's wording byte-for-byte (the tests pin it).
2. **The key and the offering.** With the owner's key in place, run a scratch script (kept outside
   the repo) that configures the SDK with it as a throwaway user and prints only the plan titles and
   the store's own price strings, then deletes the customer through RevenueCat's API. **No
   purchase.** The three plans must show App Store prices and titles, not the Test Store's.
3. **Run the sandbox checks** on the development build (the iOS checklist).
4. **Fix only what fails, on iOS only,** behind `Platform`/store checks; M10's strings for Google
   Play stay as they are.
5. **Tests, bundles.** `npm run typecheck`, `npm run lint`, `npm test` (the billing suites pin
   Android's strings); export each platform, one at a time.
6. **Record it** in AGENTS.md: the product IDs (not the prices unless the owner wants them),
   what was seen and what wasn't, the gaps found against Apple's text, and the owner's decisions.
   Update § Owner reminders 4 to what is still open, and only what the owner confirms done.

## iOS checklist (on the development build, with the sandbox account)

- M10 lists Weekly, Monthly and Yearly with **App Store** prices, "Best value" and the savings
  badge computed from them; the billed price is the largest amount on each card; it says "Cancel
  anytime in your Apple Account settings." and "Renews automatically until you cancel in your Apple
  Account settings."; Terms and Privacy open in the browser; the layout fits at the largest text size.
- **Buy Weekly** (the sandbox sheet asks for the sandbox password): the chapter you came from
  opens; M11 reads "Unlimited"; the status card names "Talebrim Unlimited" and the renewal date.
- The server agrees (count and fields only): the account has an `entitlements` row with `store`
  `app_store` and the sandbox environment, within seconds of the purchase (the webhook, then
  `sync-entitlement`).
- A **locked chapter's text, narration and download** open for the subscriber (the 22a checks).
- **Switch** Weekly → Yearly and back: no second subscription appears in Settings →
  Subscriptions; M10 shows the plan in effect; a downgrade waits for the renewal.
- **Restore**: delete the app, install it, sign in as the same reader, tap Restore (M10 and M11):
  the plan returns. A reader with no purchase sees "No active subscription was found for this
  Apple Account."
- **Cancel** in Settings → Subscriptions: the plan runs to its end, then lapses; a locked chapter
  that is playing stops (Part D of prompt 22), and a download of a locked chapter is deleted at the next
  online check.
- **Delete account** while subscribed: the confirmation names "your Apple Account settings".
- A plan bought **elsewhere**: with the Test Store plan the owner already holds on Android, M10
  switches it here (no store page); with a real Play plan (after Play is live) M10 reads "Your plan
  is managed in Google Play. Change or cancel it there." with no Subscribe.
- Declined, cancelled and interrupted purchases show their messages (`failureMessage()`).

## Android checklist (prove Android unchanged)

- `npm run typecheck`, `npm run lint` and `npm test` pass, and the Android bundle exports
  (`npx expo export --platform android --no-minify --no-bytecode --output-dir <a folder outside
  the repo>`; one platform at a time, since two at once ran out of memory).
- **After the App Store products are attached to the shared offering:** on the owner's Android
  development build M10 still lists Weekly, Monthly and Yearly with the **Test Store** prices; a
  Test Store purchase works; M10, M11 and delete account still speak Google Play; a plan bought on
  iOS shows on Android and switches there if it is a Test Store plan.
- On the same build: a real new-chapter alert pops up; a download lands in `downloads/` and carries
  on after leaving the app; a chapter starts within a few seconds, shows its lock-screen controls,
  pauses on unplug and when YouTube starts, and autoplays into the next chapter with the screen off;
  the tab bar draws with no `expo-blur` error.

**How Android is protected:** the Android key, products, offering packages and every Google Play
string are untouched; the App Store products are added beside the Test Store's in the same
packages, never instead; any change to M10 or `lib/billing.ts` is behind a store check and the
Android strings stay pinned by their tests.

**Build rules** (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"): work on the `ios`
branch and commit only when the owner asks; Android stays exactly as at its baseline, with iOS
differences behind `Platform` checks or `.ios.tsx` files; no new library without the owner's
approval; a native change needs a new development build, so say so; prove it on the owner's
iPhone over Metro where you can, with a control run that fails without the fix, and say plainly
what was seen and what wasn't; `npm run typecheck`, `npm run lint` and `npm test` pass before you
finish; record the build in AGENTS.md and end the report with § Owner reminders' open items, one
line each.

Do not:
- invent, type or change a price, a plan name or a discount (they come from App Store Connect and
  RevenueCat).
- put a `.p8` key, an Issuer ID, a RevenueCat secret key or the `appl_` key in a prompt, AGENTS.md,
  a commit or the chat, or print it or its prefix; and never ship a `test_…` key in a store build.
- make a purchase with a real Apple Account, or share the sandbox password.
- rename `ad_free`, the `default` offering or its packages, or detach the Test Store products.
- change Android's products, keys, strings or the Play plan of work (prompt 22's Part C).

Sources read on 2026-10-08, to re-read: https://developer.apple.com/app-store/review/guidelines/
(3.1.2) ; Apple's "Auto-renewable subscriptions" and "Subscription groups" help pages ;
https://www.revenuecat.com/docs/getting-started/entitlements/ios-products ;
https://www.revenuecat.com/docs/test-and-launch/sandbox/apple-app-store ;
AGENTS.md § Decisions — 2026-10-06, "iOS billing as built" (its "For App Review" note).
