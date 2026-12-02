Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D13 — Dashboard: money, app settings and viewer support

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 9.2, § 9.4, § 9.8, § 9.10, § 11, § 12.2,
> § 14.2, § 14.4, § 14.5) and the dashboard's code and AGENTS.md as they stood that
> day. Review it against the code and AGENTS.md before building ("Review prompt D13
> against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new build work,** in the dashboard repository only: three screens, their reads
> and their server actions. No migration, no Edge Function, nothing in the app.
>
> **Why here.** D03 to D08 made the money and reward rules live, with their numbers in
> `app_config`, `coin_packs` and `reward_tasks`, and until now only SQL can change
> them. The owner sets those numbers (architecture § 11.12), and support needs to see one
> viewer's coins and correct them without touching the database by hand (§ 14.2). It
> comes before the app's money screens (D26 to D28), so they read the owner's real
> values.
>
> **The calls the owner may flip:**
> - **A coin pack is never deleted, only turned off, and its product id never changes
>   once saved.** Both stores know a pack by its id, and late purchases and refunds
>   find it by that id (`credit_coin_purchase()`, `refund_coin_purchase()`, § 11.4).
>   *(Flip: allow deleting a pack nobody has bought.)*
> - **New packs are saved turned off** until their store products exist (D33) or D26
>   needs them for its tests. *(Flip: save them on.)*
> - **A reward task is kept like a pack:** never deleted, only turned off, and its slug
>   never changes, because `task_claims` points at it (§ 9.4). Its rule is chosen from
>   the rule types D06's functions check, with that type's numbers as fields, never typed
>   as JSON: a type the server doesn't check could never be claimed. *(Flip: allow
>   deleting a task nobody has claimed; or a raw rule box for new types.)*
> - **The v2 ad caps aren't shown** until rewarded ads exist; they stay 0. This is the
>   dashboard's own rule from its Team card: bring a control back "when there is
>   behaviour behind them, not before". *(Flip: show them read-only.)*
> - **Viewer support finds a viewer by Clerk id only** (§ 14.2): the id the support
>   email carries in its Account row. It asks Clerk only whether the account exists, and
>   shows no email, name or photo. *(Flip: also find by email through Clerk's Backend
>   API.)*
> - **A new poster address is tested before it saves:** one live poster must load
>   through it, or nothing changes, because a typo there breaks every poster in the app.
>   *(Flip: save without the test.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D12 is done,** and with it D03 to D08: `app_config`, `coin_packs`, `reward_tasks`,
   `admin_viewer_summary()` and `admin_adjust_coins()` are live, and
   `src/types/database.ts` is regenerated. Where a name on this page differs from the
   migrations, the migrations win: use theirs and say so in the report.
2. **D11's menu is in place:** `src/components/shell/sidebar-nav.tsx` holds the new
   items and the Legacy group.
3. **The dashboard is on `dev`,** and `npm run typecheck`, `npm run lint` and
   `npm run build` pass before you start.
4. **The owner says yes** to a throwaway admin and a throwaway viewer on Clerk's
   development instance for the walkthrough (step 12), both deleted at its end.

If any is false, say which and stop.

**Owner tasks for this prompt** (they don't block the build; the walkthrough types the
answers in, and the agent never chooses these numbers: AGENTS.md, never invent product
decisions):
1. **The first coin packs:** for each, a product id, the coins, any bonus, which pack is
   the first top-up pack and which carries "Best value". Architecture § 11.3 and § 11.12
   give the ratios (a first top-up worth 3 to 5 times the normal value; +10% to +15% on
   bigger packs). Prices are set later, in the stores (D33).
2. **The money values:** the 7-day ladder (§ 11.8: about one episode's coins a day; its
   numbers are only an example), the streak saver per week, free after a wait (on or
   off, and the hours), the days before earned coins expire (§ 11.3 suggests 30), the
   rest-of-series discount (§ 11.12: 10–20%), and the defaults for a new series
   (§ 11.12: the first 10–12 episodes free).
3. **The reward tasks:** which are on, and each one's label, coins and cadence. No task
   may reward allowing notifications or tracking (Apple 5.1.2(i), design § 10.9).

## Steps

1. **Read what D03 to D08 built** before writing code, and put the answers in the
   report:
   - every column of `app_config` (the types file), with its check and default (the
     migration);
   - what `admin_viewer_summary()` returns: § 14.2 needs coins by bucket, debt, lots,
     history, unlocks and the plan mirror. What `admin_adjust_coins()` takes and answers,
     and whether it writes `activity_log` itself, as § 9.8 says;
   - whether `credit_coin_purchase()` still credits a pack that is turned off (a
     purchase made just before must still credit);
   - how `coin_lots.expires_at` is set, and how `wait_unlock_status()` uses
     `wait_unlock_hours`: does a change reach coins and waits already running?
   - how `claim_task()` and `task_status()` read `reward_tasks`: the rule types they
     check and each type's numbers, what a change of cadence or rule does to claims
     already made, and which tasks D06 created.
   The helper lines below state these facts. A missing piece (for example no plan in
   the summary) is D05's to add: report it, and write no SQL here.
2. **Where each `app_config` key goes:**

   | Screen | Keys |
   | --- | --- |
   | Money | `daily_reward_ladder`, `streak_saver_per_week`, `wait_unlock_enabled`, `wait_unlock_hours`, `earned_coin_expiry_days`, `rest_of_series_discount_pct` |
   | App settings | `default_free_episodes`, `default_coins_per_episode`, `poster_cdn_domain`, `min_supported_app_version`, `social_proof` |
   | D14 adds them | `comments_enabled`, `comment_auto_hide_reports`, the two comment limits and the word list (named by D08) |
   | Not shown | `ad_unlocks_per_day`, `ad_coin_reward`, `ad_coin_views_per_day` (v2), `updated_at` |

   A column this table doesn't name (D04 to D07 may have added one) goes on App
   settings under "Other", with its migration's comment as the helper line, and into
   the report. A key D11 already edits (its "pricing defaults") stays there, and this
   page leaves it out.
3. **Reads,** beside D11's and D12's (today `src/lib/queries.ts`, with `QueryResult` and
   `withRetry`): the config row, the coin packs, the tasks and one viewer's summary
   (*proposed:* `getAppConfig()`, `getCoinPacks()`, `getRewardTasks()`,
   `getViewerSummary()`). All run as the signed-in admin through `serverSupabase()`
   (`src/lib/server-supabase.ts`), never through `createSupabaseAdminClient()`. A
   viewer's rows come only through `admin_viewer_summary()`: admins have no policy on
   per-viewer tables, on purpose (architecture § 9.10).
4. **Server actions.** Each one calls `requireAdmin()` first; validates with a zod
   schema marked `.strict()`, so an unknown field (a price, say) is refused; returns an
   `ActionResult` (`src/app/actions/types.ts`); translates errors with
   `describeDbError`; calls `revalidatePath` for its screen; and, after the write
   succeeds, `logActivity()` (`src/app/actions/activity.ts`), past tense and specific
   ("Coin pack talebrim_coins_550 added", "Money settings updated").
   - `src/app/actions/money.ts` (new; § 14.4): *proposed* `saveCoinPack`,
     `setCoinPackActive`, `updateMoneySettings`, `saveRewardTask`,
     `setRewardTaskActive`.
   - `src/app/actions/app-config.ts` (new, *proposed*: § 14.4 names no file for App
     settings): `updateAppConfig`.
   - `src/app/actions/viewers.ts` (new; § 14.4): `adjustViewerCoins` calls
     `admin_adjust_coins()` and nothing else. If the function logs itself (step 1), the
     action doesn't: one adjustment, one activity row.

   The schemas repeat the database's checks, so an error shows beside its field; the
   database stays the boundary. Product ids take lowercase letters, digits and
   underscores, starting with a letter (`talebrim_coins_550`, § 11.3): a string both
   stores accept. D33 checks each id in both consoles. Task slugs follow the same rule
   (`follow_three`, § 9.2).
5. **Money** (new; *proposed* route `/money`, `src/app/(dashboard)/money/page.tsx`):
   cards in one column, 720px at most, as on today's Settings.
   - **Coin packs:** a table (the product id in mono, coins, bonus, "First top-up" and
     "Best value" as labelled pills, order, an "On" or "Off" pill, Edit) and an outlined
     "Add coin pack". Under the heading: "Prices are set in Google Play and the App
     Store, never here." The dialog has no price field, and the product id is read-only
     once saved. Changing a saved pack's coins asks first: "The next purchase credits the
     new number. Change the store product's name to match." A second first top-up pack
     turned on is refused by the database's partial unique index: say "Only one first
     top-up pack can be on at a time."
   - **Daily reward:** Day 1 to Day 7 as seven whole-number fields in one row, and the
     streak saver per week. Helper: the week's total, added up from the fields and never
     stored (for example "135 coins a week").
   - **Free after a wait:** a switch and the hours.
   - **Coins:** the days before earned coins expire, and the rest-of-series discount in
     percent (0 to 50, § 9.2).
   - **Reward tasks** (§ 14.2; D06 creates the table): a table (label, coins, cadence,
     the rule's type and numbers, order, an "On" or "Off" pill, Edit) and an outlined
     "Add task". The dialog edits the label and its description, the coins, the cadence
     (`once` or `daily`), the rule, the order and on or off; the slug is set once, as a
     pack's id is (the third call). The rule is a select of the types step 1 found,
     then that type's numbers as fields. A change to the cadence or the rule of a task
     viewers have already claimed asks first, saying what happens to those claims (step
     1). Under the heading: "No task may reward allowing notifications or tracking."

   The settings cards are one form with the ember "Save changes", the screen's one
   ember button, as on today's Settings (`src/components/settings/settings-form.tsx`).
   Packs and tasks save through their own dialogs. Each helper line says when a change
   takes effect, from step 1's facts: the server uses a new value at once, and the app
   shows it at its next refresh.
6. **App settings** (new; *proposed* route `/app-settings`,
   `src/app/(dashboard)/app-settings/page.tsx`): one form with the ember "Save changes".
   - **Defaults for new series:** free episodes and coins per episode. Helper: "Used when
     a series is created. Existing series keep their own."
   - **Posters:** `poster_cdn_domain`, a full `https://` address. When it changes, the
     action first fetches one published series' poster through the new address, built
     the way D11 builds poster addresses, and saves only on a 200 ("Couldn't load a
     poster from this address, so nothing was saved.").
     With no poster live yet, it saves and says the address couldn't be tested.
   - **The app:** `min_supported_app_version`, written `1.2.3`. Raising it asks first:
     "Every Talebrim app older than {version} will ask its viewer to update. Raise it
     only once {version} is live in both stores."
   - **Social proof:** one number field per key that D03 put in `social_proof`, each
     helper line its meaning in § 12.2, with "(v1.1)" on the "Rising" and "Top 10"
     thresholds. The action writes the object back merged, so a key added later is never
     lost. Never a raw JSON box.
   - **Other:** step 2's unplaced keys, if any.

   D14 adds a Comments card to this same form.
7. **Viewer support** (new; *proposed* routes `/viewers` and `/viewers/[userId]`, under
   `src/app/(dashboard)/viewers/`):
   - `/viewers`: one field, "Clerk user id", checked against `^user_[A-Za-z0-9]+$` (the
     shape `entitlements` and `delete-account` check), and the ember "Look up".
   - `/viewers/[userId]`: first ask Clerk whether the account exists (`users.getUser`, as
     `src/app/actions/team.ts` reads users; a 404 shows "No Talebrim account has this
     id."). Then the summary, as § 14.2 lists it: **Coins** (bought, earned, debt, and
     the next earned coins to expire, with the date), **Lots**, **History** (newest
     first: date, kind, amount with its sign, balance after, episode, note), **Unlocks**
     (series, episode, source, coins spent, date) and **Plan** (the mirror row as stored,
     or "No plan"; the entitlement id shown as stored, because D27 renames it).
   - "Adjust coins", outlined (this screen has no ember: it is for reading). A dialog:
     Add or Remove, the amount, Bought or Earned ("Bought coins never expire." "Earned
     coins expire after {days} days."), and a required reason, whose helper says: "Saved
     in the viewer's coin history. Write it as a sentence the viewer could read." Then a
     confirm that names it all ("Add 100 bought coins to user_2ab…?"). A refusal shows
     the function's answer; a success shows the new balance from the answer.
8. **Menu and states.** Add "Money", "App settings" and "Viewer support" to D11's menu,
   above the Legacy group (*proposed* icons from the installed `lucide-react`: `Coins`,
   `SlidersHorizontal`, `LifeBuoy`). Each route gets a `loading.tsx` with skeletons
   shaped like its cards and an `error.tsx` like the existing ones. Empty states name the
   next step ("No coin packs yet. Add the first one."). A failed read shows
   `QueryErrorCard` with a retry, never an empty table (the dashboard's playbook "A
   failed read must not become a confident lie"). A failed save keeps the form filled
   and shows the message above the button.
9. **Copy for the owner:** list every new user-facing string in the report.

## Checks

10. `npm run typecheck`, `npm run lint` (0 errors; its known warnings) and
    `npm run build`. The dashboard has no unit-test runner, and adding one needs the
    owner's yes.
11. **No price anywhere:** `git grep -n -i "price"` over the new files finds only the
    note under Coin packs.
12. **The throwaways:** two `+clerk_test` addresses with a random suffix, made through
    Clerk's Backend API; the admin gets `public_metadata.role` set to `admin`. Both sign
    in to the dashboard with the code `424242` (Clerk sends no email to `+clerk_test`
    addresses on a development instance). For calls over HTTP, the viewer's session
    tokens are minted through the Backend API, as earlier proofs did; they live 60
    seconds.
13. **Admins only:** the throwaway viewer lands on `/not-authorised` at `/money`,
    `/app-settings` and `/viewers`, and `admin_viewer_summary()` called over HTTP with
    its token is refused.
14. **The walkthrough,** in a browser on `npm run dev`, signed in as the throwaway admin.
    The agent reads every result on screen and in the database (read-only
    `npx supabase db query --linked`):
    - **Money:** the owner's packs and values typed in, each save visible in `coin_packs`
      or `app_config` and as one `activity_log` row. Refused, with nothing saved: six
      ladder values, 0 expiry days, a 60% discount, a product id with a capital letter,
      a second first top-up pack turned on.
    - **Reward tasks:** the owner's coins and cadences saved, a task turned off and on
      again, each change one `activity_log` row; only the rule types step 1 found can be
      chosen; the slug is read-only once saved. A new task is added only if the owner
      wants one, since tasks are never deleted.
    - **App settings:** a default changed and saved; a wrong poster address refused with
      nothing saved; the version confirm shown, then cancelled.
    - **Viewer support,** on the throwaway viewer: the empty summary; then +100 bought,
      +50 earned (its lot expires today plus the expiry days), and −30; a removal larger
      than the balance gets the function's refusal and changes nothing; an unlock made
      with the viewer's token (`unlock_episode()` on a locked live episode of D12's test
      series) shows under Unlocks; an id with no account says so.
    - **Each screen's four states:** loading, empty, a failed read (the Supabase URL
      broken for one load and restored, as the dashboard's prompt 19 did) and a failed
      save.
15. **Clean up:** the throwaway viewer deleted through `delete-account` (its coin rows go
    too: D08's extension, § 10.7), then its summary is empty and Clerk answers 404. The
    throwaway admin is deleted in Clerk (404 afterwards). Only the owner's packs stay in
    `coin_packs`, `reward_tasks` holds the owner's tasks, and `app_config` the owner's
    values.

## Record it

- **AGENTS.md:** a Decisions entry, "D13 as built": the routes, the actions, step 1's
  answers, the coin pack ids the owner created (D33 makes store products with exactly
  these ids), the values and tasks set, and the copy for review.
- **The dashboard's AGENTS.md:** the three screens in its Screen Inventory, their place
  in the menu, and the rule for packs and tasks (never deleted; the id or slug never
  changes).
- Commit only if the owner asks. End the report with § Owner reminders' open items, one
  line each.

Do not:
- store, show or accept a price: no column, field or figure, only the note.
- read or write anything here with the service-role key or `createSupabaseAdminClient()`.
- write `coin_lots`, `coin_transactions`, `coin_accounts` or `episode_unlocks` directly:
  coins change only through `admin_adjust_coins()`, and an adjustment is logged once.
- show a viewer's email, name or photo, or ask for a reason that names another person.
- invent a coin amount, a ladder value or a threshold: the owner types them.
- hard-code the entitlement id (`ad_free` until D27 renames it `unlimited`).
- build the comment settings (D14), series pricing (D11) or any SQL.
- delete a coin pack or a reward task, or change a saved product id or slug.
- offer a rule type D06's functions don't check, or a task that rewards allowing
  notifications or tracking (Apple 5.1.2(i)).
- leave the throwaway admin alive after the walkthrough: anyone who guessed its address
  could sign in with the fixed code.

Sources: architecture § 9.2, § 9.4, § 9.8, § 9.10, § 11.3, § 11.4, § 11.6–§ 11.9,
§ 11.12, § 12.2, § 14.2, § 14.4, § 14.5; the dashboard's AGENTS.md (A5 Settings; Debugging
Playbooks, "A failed read must not become a confident lie"; "Team management, deployment
and the rename"); its code: `src/app/actions/settings.ts`, `activity.ts`, `team.ts`,
`types.ts`, `src/lib/queries.ts`, `src/lib/server-supabase.ts`, `src/lib/auth.ts`,
`src/components/settings/`; design § 10.9; Apple App Review Guidelines 3.1.1 and
5.1.2(i), https://developer.apple.com/app-store/review/guidelines/ .
