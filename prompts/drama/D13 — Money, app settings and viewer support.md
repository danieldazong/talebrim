Read AGENTS.md first and follow it strictly. Do only what is on this page. Read the
dashboard's AGENTS.md too (`C:\Users\PC\Desktop\story-app-dashboad\AGENTS.md`): it
owns the schema, and its rules apply to everything in that repository.

# D13 — Dashboard: money, app settings and viewer support

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 9.2, § 9.4, § 9.8, § 9.10, § 11, § 12.2,
> § 14.2, § 14.4, § 14.5) and the dashboard's code and AGENTS.md as they stood that
> day.
> **Reviewed 2026-12-03**, after D11's build, with D09, D10 and D12 not built, against both
> repositories (`micro-drama`, `dev`), the live project, D03 to D08 and D11 as built, the
> pages that read this one (D14, D17, D26, D28, D33) and AGENTS.md ("Review prompt D13
> against the code and AGENTS.md, and revise it"). Checked then: none of this page's
> routes, actions or files exists; the newest migration is
> `20261202204141_drama_comment_log_wording.sql`; `app_config`'s row holds the owner's
> values (Part A), and `coin_packs`, `reward_tasks` and `series` hold no row; admins hold
> select, insert, update and delete on `coin_packs` and `reward_tasks`, and select and
> update on `app_config`; `Coins`, `SlidersHorizontal` and `LifeBuoy` are in the installed
> lucide-react 1.46.0, and `components/ui/` has `switch.tsx`, `select.tsx`, `dialog.tsx`
> and `table.tsx`; `drama_coins.sql` and `drama_rewards.sql` count only their own
> `rlstest` rows (the first turns a real first top-up pack off inside its rollback), so
> real packs and tasks don't break them. Findings that changed the page:
> - **The money values are already set.** The owner gave them at D03, D05 and D06, and they
>   are live; the page asked for them again. They change here only if the owner wants.
> - **No task exists.** D06 seeds none, so the owner writes every task here (owner task 2)
>   and the Reward tasks card starts empty.
> - **There are no ad columns.** The page hid three `app_config` keys that were never made,
>   with a call about them; both are gone.
> - **D11 edits no `app_config` key** (it copies the two defaults into a new series), so
>   App settings owns both defaults.
> - **A daily "follow" task would pay every day for the same follows:** `follows` counts the
>   follows a viewer has now, whatever the cadence. It is offered as `once` only (a call).
> - **Two daily watching tasks would each pay up to the cap** (D06's note for D13): one is
>   on at a time (a call).
> - **A changed cadence reopens a task to everyone who claimed it,** because its period key
>   changes; a changed rule, count or coins reaches later claims only. The confirm says so
>   (step 9).
> - **The wait needs an upper bound** (D06's note for D13): above 596,523 hours its seconds
>   don't fit an integer, and the claim and every quote of a running wait raise (a call).
> - **A new poster host would break the dashboard's own posters,** since `next.config.ts`
>   allows images from the project's host only (D11's note for D13), and § 14.2 doesn't
>   list the address among App settings. It is shown, not edited (a call).
> - **Step 1's questions are answered** (Part A), from D05's and D06's records and the
>   migrations: the agent checks they still hold rather than working them out again.
> - **`admin_adjust_coins()` logs itself,** so `adjustViewerCoins` logs nothing; added
>   bought coins pay off debt first; a reason is 1 to 500 characters (step 12).
> - **The summary carries ids, not names:** History and Unlocks look up series titles and
>   episode numbers by id. It generates as `Json`, so it is parsed as untrusted (step 3).
> - **An update that reaches no row isn't a save:** each update asks for its row back, as
>   D11's do. An update RLS filters out answers 200 with nothing (step 4).
> - **The throwaway admin signs in as D11's did:** an unguessable `example.com` address and
>   a sign-in ticket, never a `+clerk_test` address with the fixed code, because the live
>   dashboard runs on the same Clerk instance (Checks).
> - **The unlock check needs a live locked episode,** which D12 won't have made yet: a
>   scripted test series gives one, as D05's proofs did, and goes after the viewer is
>   deleted, because an unlock refuses its episode's delete (Checks).
> - **Publishing was never said.** D17, D26 and D28 send the owner to these screens on
>   talebrim.com, so the page gains D11's publishing part (Part G).
> - Smaller: the reads go in their own file, beside D11's `series-queries.ts`; App settings
>   says where the team and account went, because the menu also has Settings; a Clerk
>   failure on Viewer support isn't "no account"; expired lots the hourly job hasn't zeroed
>   yet read as expired; the product id and slug rules narrow the database's, as its
>   comment expects; counts are at most nine digits, so none overflows an integer; the
>   walkthrough's own rows use the prefix `d13test_`, and its activity entries go.
> - **For D28's review:** its owner task 2 says D06 put rows in `reward_tasks` and no
>   screen edits tasks; D06 seeded none, and Money edits them. § 12.3 puts the daily
>   reminder's time "in `app_config`"; there is no such column.
>
> Next: "Implement prompt D13."
>
> **Kind: new build work,** in the dashboard repository only: three screens, their reads
> and their server actions. No migration, no Edge Function, nothing in the app.
>
> **Why here.** D03 to D08 made the money and reward rules live, with their numbers in
> `app_config`, `coin_packs` and `reward_tasks`, and until now only SQL can change them.
> The owner sets those numbers (§ 11.12), and support needs to see one viewer's coins and
> correct them without touching the database by hand (§ 14.2). It comes before the app's
> money screens (D26 to D28), so they read the owner's real values.
>
> **The calls the owner may flip:**
> - **D13 can go before D09, D10 and D12.** Nothing here plays or uploads video, and the
>   walkthrough makes its own test series. *(Flip: wait for D12, as the README's order
>   says.)*
> - **A coin pack is never deleted, only turned off, and its product id never changes once
>   saved.** Both stores know a pack by its id, Apple never lets an id be used again, and
>   late purchases and refunds find the pack by it (`credit_coin_purchase()`,
>   `refund_coin_purchase()`, § 11.4). *(Flip: allow deleting a pack nobody has bought.)*
> - **New packs are saved turned off** until their store products exist (D33) or D26 needs
>   one for its tests. *(Flip: save them on.)*
> - **A reward task is kept like a pack:** never deleted, only turned off, and its slug
>   never changes, because `task_claims` points at it (§ 9.4). Its rule is chosen from the
>   two types D06's functions check, with the count as a field, never typed as JSON.
>   *(Flip: allow deleting a task nobody has claimed.)*
> - **A "follow" task is once only.** A daily one would pay each day for follows the viewer
>   already has. *(Flip: offer it daily too.)*
> - **One daily watching task is on at a time,** since each pays up to the cap. *(Flip:
>   allow several.)*
> - **The wait takes 1 to 168 hours** (*proposed*: a week). *(Flip: another bound.)*
> - **The poster address is shown, not edited.** A wrong one breaks every poster in the
>   app, and a new host also needs `next.config.ts` changed and deployed, so it is a
>   developer's change. *(Flip: editable, saved only after one live poster loads through
>   the new address.)*
> - **Viewer support finds a viewer by Clerk id only** (§ 14.2): the id a support email
>   carries in its Account row. It asks Clerk only whether the account exists, and shows
>   no email, name or photo. *(Flip: also find by email through Clerk's Backend API.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D11 is done** (built and committed on 2026-12-03). D09, D10 and D12 aren't needed (the
   first call); if the owner keeps the README's order, D12 is done too.
2. **D03 to D08 are as built** (AGENTS.md, their "as built" entries). If a migration after
   `20261202204141_drama_comment_log_wording.sql` touches `app_config`, `coin_packs`,
   `reward_tasks`, `task_claims` or the two admin functions, read it: the migrations win
   over this page, and the report says where.
3. **The dashboard** is on `dev` with a clean tree; `npm run typecheck`, `npm run lint` and
   `npm run build` pass; port 3000 is free. Another session may be building there: agree
   on the shared files (`sidebar-nav.tsx`, the dashboard's AGENTS.md) before editing them.
4. **The owner says yes** to the walkthrough's throwaway admin and viewer on Clerk's
   development instance, and to its scripted test series, published for a few minutes
   (Checks).

If any is false, say which and stop.

**Owner tasks for this prompt** (none blocks the build; the agent never chooses these
numbers or words: AGENTS.md, never invent product decisions):
1. **The coin packs** — before D26's tests (one active pack) and D33 (all of them). For
   each: a product id, the coins, any bonus, which pack is the first top-up and which
   carries "Best value", and the order. § 11.3 and § 11.12 give the ratios (a first
   top-up worth 3 to 5 times the normal value; +10% to +15% on bigger packs). Prices are
   set later, in the stores (D33).
2. **The reward tasks** — before D28. For each: a slug, the label and description viewers
   read, the coins, the cadence, the rule (follow N series, or finish N episodes) and
   whether it is on. No task may reward allowing notifications or tracking, a rating, or
   anything outside the app (Apple 5.1.2(i) and 5.6.1; design § 10.9).
3. **The money values are set already** (Part A). Change them here only if you want to.
4. **Publishing** (Part G) — *optional, after your walkthrough:* say whether these screens
   go to talebrim.com now.

## Part A — what D03 to D08 built (check it still holds)

1. Confirm each fact against the migrations and `src/types/database.ts`. A difference that
   changes a step stops the build and goes in the report; write no SQL here.
   - **`app_config`**, one row (`id = 1`):

     | Column | Database check | Live on 2026-12-03 | Where |
     | --- | --- | --- | --- |
     | `default_free_episodes` | ≥ 0 | 10 | App settings |
     | `default_coins_per_episode` | > 0 | 20 | App settings |
     | `poster_cdn_domain` | not null | the project's own address | App settings, shown only |
     | `min_supported_app_version` | null or `^\d+\.\d+\.\d+$` | null | App settings |
     | `social_proof` | an object | `like_count_min` 1, `comment_count_min` 1, `new_label_days` 14, `rising_top_percent` 10, `rising_min_viewers_24h` 200, `top_in_tag_min_series` 20 | App settings |
     | `daily_reward_ladder` | 7 values, none null or below 0 | 10, 15, 15, 20, 20, 25, 35 | Money |
     | `streak_saver_per_week` | ≥ 0 | 1 | Money |
     | `wait_unlock_enabled` | | on | Money |
     | `wait_unlock_hours` | > 0 | 24 | Money |
     | `earned_coin_expiry_days` | > 0 | 30 | Money |
     | `rest_of_series_discount_pct` | 0 to 50 | 15 | Money |
     | `comments_enabled`, `comment_auto_hide_reports`, `comment_limit_per_minute`, `comment_limit_per_day`, `comment_blocked_words` | D08's | | D14's Comments card |
     | `id`, `updated_at` | | | not shown |

     A column this table doesn't name is reported and left out.
   - **When a change takes effect:** the ladder and the streak saver, at the next claim;
     the wait's switch and hours, at once, waits already running included (the wait is
     worked out when it is read); the expiry, for earned coins credited from then on (a lot
     keeps its date); the discount, at the next quote (an open unlock sheet gets
     `price_changed`); the two defaults, for series created from then on (D11 copies them
     in); the version and the social proof, when the app next reads `reader_config()`.
   - **`coin_packs`:** `product_id` key (`^[a-z0-9][a-z0-9_.]{0,99}$`), `coins` > 0,
     `bonus_coins` ≥ 0 (default 0), `is_first_top_up` (false), `badge` (null or
     `best_value`), `sort` (0), `is_active` (**true** by default, so the form sends it),
     `created_at`, `updated_at`. `coin_packs_one_active_first_top_up_idx` refuses a second
     active first top-up pack (23505). A first top-up pack is offered only to a viewer who
     never bought coins. No price column.
   - **`reward_tasks`:** `slug` key (`^[a-z0-9_]{2,40}$`), `label`, `description` (default
     `''`), `coins` > 0, `cadence` (`once`, `daily`), `rule`, `sort` (0), `is_active`
     (false); no time columns. `rule` is exactly `{"type", "count"}`: `follows` or
     `episodes_finished`, and a whole number from 1 of at most nine digits; anything else
     is 23514. `task_claims` points at the slug, restricting delete and update (23503).
   - **What a rule counts** (`task_status()`): `follows`, the viewer's follows of live
     series now, for either cadence; `episodes_finished`, their finished episodes they can
     open, ever (`once`) or today in their zone (`daily`). An `episodes_finished` task
     pays at most `floor(sum of the ladder ÷ 14)` (10 today), whatever its coins say, per
     task. The period key is `once` or the local date, so a changed cadence reopens a task
     to everyone who claimed it; a changed rule, count or coins reaches later claims only.
   - **`admin_viewer_summary(p_user_id)`** (admins; 42501 otherwise; generates as `Json`):
     `status` `ok`, `user_id`, `account` (`auto_unlock`, `debt`, `first_top_up_at`, or
     null), `balance` (`available`, `purchased`, `earned`, `debt`; earned counts unexpired
     lots only), `lots` (newest 200: `id`, `bucket`, `original_amount`, `remaining`,
     `expires_at`, `source`, `source_ref`, `created_at`), `transactions` (newest 100: `id`,
     `kind`, `amount`, `balance_after`, `episode_id`, `series_id`, `lot_id`, `note`,
     `created_at`), `unlocks` (newest 200: `series_id`, `episode_id`, `source`,
     `coins_spent`, `created_at`) and `plan` (the `entitlements` row without `user_id`:
     `entitlement`, `store`, `product_id`, `expires_at`, `environment`, `synced_at`; or
     null). No name or email. The next coins to expire come from `lots`.
   - **`admin_adjust_coins(p_user_id, p_amount, p_bucket, p_reason)`** (admins; 42501
     otherwise): the amount signed and not 0, the bucket `purchased` or `earned`, the
     reason trimmed and 1 to 500 characters. Answers `invalid`, `insufficient` (with the
     bucket's `coins`) or `adjusted` (with `balance`). Under the viewer's lock. Added
     earned coins expire after `earned_coin_expiry_days`; added bought coins pay off any
     debt first; a removal takes earned coins soonest-expiring first and bought coins
     oldest first. It writes the `adjust` transaction (its `note` is the reason) **and one
     `activity_log` row itself**: "`<Clerk id>` — coins adjusted: +50 earned. Reason: …".
   - **A pack turned off still credits** a purchase made just before
     (`credit_coin_purchase()`).

## Part B — reads and actions

2. **Reads** in `src/lib/money-queries.ts` (*proposed*), beside D11's `series-queries.ts`,
   with `withRetry()`, `fail()` and `QueryResult` from `lib/queries.ts`: *proposed*
   `getAppConfig()`, `getCoinPacks()`, `getRewardTasks()` and `getViewerSummary(userId)`.
   All run as the signed-in admin through `serverSupabase()` (`lib/server-supabase.ts`),
   never `createSupabaseAdminClient()`. A viewer's rows come only through
   `admin_viewer_summary()`: admins have no policy on per-viewer tables, on purpose
   (§ 9.10).
3. **The summary is untrusted data:** a zod schema parses it, and a shape it doesn't
   expect is a failed read, never an empty viewer. History's and Unlocks' ids are then
   named from `series` (`id`, `title`) and `episodes` (`id`, `number`, `series_id`), which
   admins read, in chunks of 100 ids; an id with no row reads "Deleted series" or "Deleted
   episode" (a transaction keeps its ids after a delete).
4. **Server actions.** Each calls `requireAdmin()` first; validates with a zod schema marked
   `.strict()`, so an unknown field (a price, say) is refused, with `fieldErrorsFrom()`
   (`lib/field-errors.ts`) for the fields; returns an `ActionResult`
   (`app/actions/types.ts`); translates errors with `describeDbError`; **asks for the
   written row back** (`.select(…).maybeSingle()`, as D11's actions do) and treats no row
   as a failure ("Nothing was saved. Reload the page and try again."); calls
   `revalidatePath` for its own screen; and, after the write succeeds, `logActivity()`
   (`app/actions/activity.ts`), past tense and specific (*proposed*: "Coin pack
   talebrim_coins_550 added", "… updated", "… turned off", "Money settings updated",
   "Reward task follow_three added", "App settings updated").
   - `src/app/actions/money.ts` (§ 14.4): *proposed* `saveCoinPack`, `setCoinPackActive`,
     `updateMoneySettings`, `saveRewardTask`, `setRewardTaskActive`.
   - `src/app/actions/app-config.ts` (*proposed*; D14 adds to it): `updateAppConfig`.
   - `src/app/actions/viewers.ts` (§ 14.4): `adjustViewerCoins` calls
     `admin_adjust_coins()` and nothing else, and logs nothing (Part A).
5. **The checks the schemas make** repeat the database's, so an error shows beside its
   field; the database stays the boundary. Counts are whole numbers of at most nine digits.
   Two narrow the database's, as its comment on `coin_packs` expects: a product id is
   `^[a-z][a-z0-9_]{0,99}$` (`talebrim_coins_550`, § 11.3), a string both stores accept,
   which D33 checks in both consoles; a task slug is `^[a-z][a-z0-9_]{1,39}$`
   (`follow_three`, § 9.2).

## Part C — Money

6. **The screen** (*proposed* route `/money`, `src/app/(dashboard)/money/page.tsx`): cards
   in one column, 720px at most, as on today's Settings. The three settings cards are one
   form with the ember "Save changes" in the header, the screen's one ember button, built
   as Settings is (`components/settings/settings-screen.tsx`: one `react-hook-form`,
   `resetDefaultValues()` after a save). Packs and tasks save through their own dialogs.
   Each helper line says when a change takes effect (Part A).
7. **Coin packs:** a table (the product id in mono, coins, bonus, "First top-up" and "Best
   value" as labelled pills, order, an "On" or "Off" pill, Edit) and an outlined "Add coin
   pack". Under the heading: "Prices are set in Google Play and the App Store, never here."
   The dialog has no price field; the product id is read-only once saved; a new pack is
   saved off (a call). Confirms (*proposed* copy):
   - a saved pack's coins changed: "The next purchase credits the new number. Change the
     store product's name to match.";
   - turned off: "Viewers stop seeing this pack at once. A purchase made just before still
     credits.";
   - a second active first top-up pack (23505): "Only one first top-up pack can be on at a
     time."; a product id already used (23505): "Another pack already uses this product
     id."
8. **Daily reward, Free after a wait, Coins** (the form):
   - **Daily reward:** Day 1 to Day 7 as seven whole-number fields in one row, and the
     streak saver per week. Helpers, worked out from the fields and never stored: the
     week's total ("140 coins a week") and the watching cap ("A watching task pays at most
     10 coins.").
   - **Free after a wait:** a switch and the hours, 1 to 168 (a call). Helper: "A change
     reaches waits already running."
   - **Coins:** the days before earned coins expire (from 1; "Earned coins already given
     keep their date.") and the rest-of-series discount in percent (0 to 50).
9. **Reward tasks** (§ 14.2): a table (label, coins, cadence, the rule in words, order, an
   "On" or "Off" pill, Edit) and an outlined "Add task". Under the heading: "No task may
   reward allowing notifications or tracking." The dialog edits the label and description,
   the coins, the cadence (`once` or `daily`), the rule (a select of "Follow series" and
   "Finish episodes", then the count), the order and on or off. The slug is set once, as a
   pack's id is.
   - "Follow series" offers `once` only (a call). A daily "Finish episodes" task can't be
     turned on while another one is ("Only one daily watching task can be on at a time.",
     checked by the action; a call). A "Finish episodes" task's coins show the cap: "Pays at
     most {cap} coins, whatever is set here."
   - Changing the cadence of a saved task asks first: "Everyone who has claimed this task
     can claim it again." A change of rule, count or coins says: "Claims already made keep
     what they paid."

## Part D — App settings

10. **The screen** (*proposed* route `/app-settings`,
    `src/app/(dashboard)/app-settings/page.tsx`): one form with the ember "Save changes",
    built as Money's. Under the title: "What the Talebrim app reads. Your team and account
    are in Settings." D14 adds a Comments card to this form and to `updateAppConfig`.
    - **Defaults for new series:** free episodes and coins per episode. Helper: "Copied into
      a series when it's created. Existing series keep their own."
    - **Posters:** `poster_cdn_domain` in mono, read-only (a call). Helper: "Every poster
      address starts with this. Changing it needs a developer."
    - **The app:** `min_supported_app_version`, written `1.2.3`, or empty for none.
      Raising it (a pure `compareVersions()`, *proposed* `lib/app-version.ts`) asks first:
      "Every Talebrim app older than {version} will ask its viewer to update. Raise it only
      once {version} is live in both stores."
    - **Social proof:** one number field per key of `social_proof`, each with its meaning
      in § 12.2 as the helper, and "(v1.1)" on the two "Rising" thresholds and on "Top 10
      in a tag". Whole numbers from 1, the percent at most 100. The action reads the
      stored object and writes it back with the six keys over it, so a key added later is
      never lost. Never a raw JSON box.

## Part E — Viewer support

11. **The screens** (*proposed* routes `/viewers` and `/viewers/[userId]`, under
    `src/app/(dashboard)/viewers/`):
    - `/viewers`: one field, "Clerk user id" (mono, trimmed), checked against
      `^user_[A-Za-z0-9]+$` (the shape `admin_adjust_coins()` and `delete-account` check),
      helper "The id in the Account row of a support email.", and the ember "Look up".
    - `/viewers/[userId]`: an id of the wrong shape says so, with a link back. Otherwise
      two reads at once: Clerk's `users.getUser(id)` (through `clerkClient()`, as
      `app/actions/team.ts` uses it) and the summary.
      - Clerk 404 and no rows: "No Talebrim account has this id." Clerk 404 with rows: the
        summary, under "Clerk has no account with this id, but these rows remain.", with
        no Adjust. Any other Clerk failure: the summary, under "Couldn't check the account
        with Clerk.", with no Adjust. A failed summary read is `QueryErrorCard`.
      - **Coins:** available, bought, earned and debt; auto-unlock and the first top-up
        date; the next five earned lots to expire, with their dates.
      - **Lots** (bucket, original, remaining, expires or "Never", source, reference in
        mono, date), with "Expired" on a lot past its date that the hourly job hasn't
        zeroed yet; **History** (newest first: date, kind, amount with its sign, balance
        after, series and episode, note); **Unlocks** (series, episode, source, coins
        spent, date); **Plan** (the mirror row as stored, or "No plan"; the entitlement
        shown as stored, never hard-coded, because D27 renames it).
      - A list at its limit says so ("The newest 100.").
12. **"Adjust coins,"** outlined (this screen has no ember: it is for reading). A dialog:
    Add or Remove, the amount, Bought or Earned ("Bought coins never expire, and pay off
    any debt first." "Earned coins expire after {days} days."), and a required reason of
    at most 500 characters, whose helper says: "Saved in the viewer's coin history. Write
    it as a sentence the viewer could read." Then a confirm that names it all ("Add 100
    bought coins to user_2ab…?"). `insufficient` reads "This viewer has only {coins}
    {bucket} coins."; `invalid`, "Check the amount and the reason."; `adjusted` shows the
    new balance from the answer.

## Part F — menu, states and copy

13. **The menu:** Dashboard, Series, Tags, Money, Viewer support, App settings, Settings,
    then the Legacy group (`sidebar-nav.tsx`; icons `Coins`, `LifeBuoy`,
    `SlidersHorizontal`). D14 adds Moderation after Viewer support.
14. **States.** Each route gets a `loading.tsx` with skeletons shaped like its cards and an
    `error.tsx` like Series'. Empty states name the next step (*proposed*: "No coin packs
    yet. Add the first one.", "No reward tasks yet. Add the first one."). A failed read
    shows `QueryErrorCard` with a retry, never an empty table (the dashboard's playbook "A
    failed read must not become a confident lie"). A failed save keeps the form filled and
    shows the message above the button.
15. **Copy for the owner:** every new user-facing string goes in the report.

## Part G — publishing (only when the owner asks)

talebrim.com runs `main`, and Vercel publishes a push to it in about a minute. After the
owner's walkthrough and their yes: commit, push `dev`, fast-forward `main` to `dev` and push
it (a fast-forward only: if `main` has moved, stop and ask). `main` then gains every earlier
dashboard prompt not yet published (D11's screens, at least): list them for the owner with
`git diff --stat origin/main...dev -- src` before asking. Then, live: `/money`,
`/app-settings` and `/viewers` signed out redirect to the sign-in (307), the four public
pages answer 200, and the owner opens the three screens signed in. Without the yes, `main`
doesn't move, and D17's, D26's and D28's owner tasks use `http://localhost:3000`.

## Checks

- The dashboard's `typecheck`, `lint` (0 errors, its known warnings) and `build`. The
  dashboard has no unit-test runner, and adding one needs the owner's yes.
- **Nothing here changes the schema:** both type generators still match the committed
  `src/types/database.ts` files, and `drama_coins` (339) and `drama_rewards` (385) still
  pass live, before and after.
- **No price anywhere:** `git grep -n -i "price"` over the new files finds only the note
  under Coin packs and code comments saying prices live in the stores.
- **The throwaways,** as D11's walkthrough made its admin: Clerk's Backend API on the
  development instance (check it is that one); unguessable `example.com` addresses, written
  down nowhere; the admin with `public_metadata.role` `admin`, the viewer with none; each
  signed in through a short-lived sign-in token with Clerk's `ticket` strategy, its link
  never printed (the dev server's log goes to a file, with `__clerk_ticket` filtered out
  before reading it). Calls over HTTP use session tokens minted through the Backend API.
- **The scripted test series** (the project's secret key, read in-process in a scratch
  script outside both repositories, never printed; as D05's proofs did): a published
  series with a free episode 1 and a locked episode 2, each with a `ready` test video row
  and `publish_at` now.
- **Admins only:** the throwaway viewer lands on `/not-authorised` at `/money`,
  `/app-settings` and `/viewers`, and its token is refused `admin_viewer_summary()` and
  `admin_adjust_coins()` over HTTP (42501 in the body).
- **The walkthrough,** in headless Edge at 1440 × 1024 on `npm run dev`, driven through
  DevTools by a scratch script, signed in as the throwaway admin. The agent reads every
  screenshot, the page text, and the database (read-only, `npx supabase db query
  --linked`). It first saves `app_config`'s row, and uses only test rows named `d13test_…`:
  - **Money:** a test pack added (saved off), edited (the coins confirm), turned on and off;
    the product id read-only once saved; refused, with nothing saved: six ladder values, 0
    expiry days, a 60% discount, 169 hours, a product id with a capital letter, a second
    active first top-up pack. Each save is visible in `coin_packs` or `app_config` and as
    one `activity_log` row.
  - **Reward tasks:** a "Follow series" task (once only offered) and a daily "Finish
    episodes" task with coins above the cap (the cap shown); a second daily watching task
    refused when turned on; the cadence confirm; the slug read-only once saved.
  - **App settings:** a default changed and saved; the poster address read-only; the
    version confirm shown, then cancelled; a social-proof value saved, with the other keys
    of `social_proof` unchanged.
  - **Viewer support,** on the throwaway viewer: the empty summary; +100 bought, +50 earned
    (its lot expires the expiry's days from now), −30 bought; a removal larger than the
    bucket refused with nothing changed; an unlock of the test series' episode 2 with the
    viewer's token (`unlock_episode()`), shown under Unlocks and History; an id with no
    account; an id of the wrong shape. Each adjustment is one `activity_log` row, the
    function's.
  - **Each screen's states:** loading, empty, a failed read (the dev server started once
    with an unreachable Supabase address, then restarted as it was) and a failed save.
  - **The rest still works:** Series, Tags, Settings and Stories open as before.
- **Clean up, in this order:** the throwaway viewer through `delete-account` (its coin,
  unlock and claim rows go with it: D08), then its summary is empty and Clerk answers 404;
  the test series, its episodes and videos; the `d13test_` packs and tasks; `app_config`'s
  row restored to the saved one and compared; the activity entries the throwaway admin
  wrote, by its id, with the project's secret key (admins can't delete them); the admin in
  Clerk (404 afterwards). Then nothing of the walkthrough remains.
- **The owner's walkthrough,** at `http://localhost:3000`, signed in as themselves: their
  coin packs and tasks if they have them (owner tasks 1 and 2), and any money value they
  want changed.

## Record it

- **The app's AGENTS.md:** a Decisions entry, "D13 as built": the routes, the actions, the
  calls as the owner left them, anything in Part A that differed, the copy for review, what
  the walkthrough saw, the coin pack ids and tasks the owner saved (D33 makes store
  products with exactly these ids), and whether it was published.
- **The dashboard's AGENTS.md:** Screen Inventory entries for Money, App settings and
  Viewer support (after D11's A8 to A10 and D12's); Layout's sidebar line updated to the
  new order; the rule for packs and tasks (never deleted; the id or slug never changes); a
  bullet in "The micro-drama conversion", as D11's.
- **The report** ends with § Owner reminders' open items, one line each. Commit only if
  the owner asks, with Conventional Commits subjects (the owner's standing request,
  2026-12-02).

Do not:
- store, show or accept a price: no column, field or figure, only the note.
- read or write anything in the dashboard's code with the service-role key or
  `createSupabaseAdminClient()`; the secret key is for the walkthrough's scratch scripts
  only.
- write `coin_lots`, `coin_transactions`, `coin_accounts` or `episode_unlocks` directly:
  coins change only through `admin_adjust_coins()`, and an adjustment is logged once, by
  it.
- show a viewer's email, name or photo, or ask for a reason that names another person.
- invent a coin amount, a ladder value, a threshold or a task's words: the owner types
  them.
- hard-code the entitlement id (`ad_free` until D27 renames it `unlimited`).
- build the comment settings (D14), series pricing (D11), the episodes screen (D12) or any
  SQL; change a table, view, policy or function (they are D03 to D08's: a missing grant
  goes back to them).
- delete a coin pack or a reward task, or change a saved product id or slug, through the
  dashboard.
- offer a rule type D06's functions don't check, or a task that rewards allowing
  notifications or tracking (Apple 5.1.2(i)).
- give a throwaway a `+clerk_test` address, print a sign-in ticket, or leave a throwaway,
  test row or activity entry behind.
- push `main` without the owner's yes (Part G).

Sources: architecture § 9.2, § 9.4, § 9.8, § 9.10, § 11.3, § 11.4, § 11.6–§ 11.9,
§ 11.12, § 12.2, § 12.3, § 14.2, § 14.4, § 14.5; AGENTS.md, Decisions, "D05 as built",
"D06 as built", "D08 as built" and "D11 as built"; the dashboard's migrations
`20261202080331_drama_catalog_tables.sql`, `20261202120324_drama_money_tables.sql`,
`20261202120332_drama_money_functions.sql`, `20261202155214_drama_rewards.sql` and
`20261202194354_drama_comments.sql`; the dashboard's AGENTS.md (A5 Settings; Layout; "The
micro-drama conversion"; Debugging Playbooks, "A failed read must not become a confident
lie"); its code: `src/app/actions/settings.ts`, `series.ts`, `activity.ts`, `team.ts`,
`types.ts`, `src/lib/queries.ts`, `series-queries.ts`, `catalog-mappers.ts`,
`field-errors.ts`, `server-supabase.ts`, `auth.ts`, `src/components/settings/`,
`src/components/shell/sidebar-nav.tsx`, `next.config.ts`; design § 10.9; Apple App Review
Guidelines 3.1.1, 5.1.2(i) and 5.6.1,
https://developer.apple.com/app-store/review/guidelines/ .
