Read AGENTS.md first and follow it strictly. Do only what is on this page.

# D25 — App: the sign-in sheet, tastes and Profile

> **Written 2026-12-01** by step 3 of the micro-drama pivot, from
> `docs/MICRO-DRAMA-ARCHITECTURE.md` (§ 3.2, § 4.1, § 4.10, § 4.11, § 8.4, § 8.6, § 8.8,
> § 10.7, § 13.2, § 15.1, § 15.2), `docs/MICRO-DRAMA-DESIGN.md` (§ 9, § 10.2, § 10.12,
> § 10.13, § 11, § 12, § 13, § 15), prompt 28c (Sign in with Apple) and the code on the
> `ios` branch that day: `src/app/(auth)/sign-in.tsx`, `verify.tsx`,
> `src/app/sso-callback.tsx`, `src/lib/auth-routing.ts`, `src/app/your-genres.tsx`,
> `src/store/onboarding-store.ts`, `src/lib/onboarding.ts`, `src/app/(tabs)/profile.tsx`,
> `src/components/profile/`, `src/lib/profile.ts`, `src/hooks/use-sign-out.ts` and
> `use-delete-account.ts`. Testing order as the owner set it on 2026-12-02: the iPhone
> first, Android in D32a. Review it against the code and AGENTS.md before building
> ("Review prompt D25 against the code and AGENTS.md, and revise it."), then stop.
>
> **Kind: adapted, with one new card.** Today's sign-in screen becomes the designed sheet,
> with Apple's own button on iPhones; the genre picker becomes Your tastes on the
> database's tags, plus a taste card in the feed; M11 becomes the new Profile.
>
> **Why here.** Since D17, every account feature calls `requireAccount(reason)`, which
> opens `/sign-in` as a plain route. Profile's money and reward rows come next: D25 draws
> them with markers that D26, D27 and D28 replace (README, "Who builds what").
>
> **The calls the owner may flip:**
> - **Native Sign in with Apple on iPhones, Clerk's browser flow on Android and the web,**
>   as prompt 28c designed it, if the owner said yes to D01's question 5. *(Flip: the
>   browser flow everywhere, with the iPhone's button drawn to Apple's rules.)*
> - **Deleting an Apple account follows Apple's TN3194 "no tokens" route** (28c step 4):
>   the data is deleted and the confirmation says how to stop using Sign in with Apple for
>   Talebrim in Settings. *(Flip: revoke at Apple from `delete-account`, which needs the
>   authorization code kept, a stored refresh token and a key held as a function secret.)*
> - **After signing in, the sheet closes and the viewer is back where they were; the tap
>   that asked isn't repeated** (callers of `requireAccount()` don't change). *(Flip:
>   replay it, for example add the series to My List.)*
> - **Tastes at sign-in: the account's own tags win when it has any;** otherwise the
>   phone's picks are written to the account. *(Flip: merge both.)*
> - **The taste card comes once, after the viewer has started 3 episodes on this phone**
>   (*proposed*). Swiping past it counts as Skip. *(Flip: another number, or it comes back
>   later.)*
> - **The account card says how the viewer signs in** ("Signed in with Apple", as the
>   board draws), not their email. *(Flip: keep today's email line.)*
> - **A guest's Help opens talebrim.com/help,** which names the support address; the
>   in-app form needs an account. *(Flip: the sign-in sheet first.)*
> - **The Playback and Captions rows open Settings,** which D29 builds; drawn here with
>   `TODO(settings)` (*proposed* marker: the README's table doesn't list one). *(Flip: D29
>   draws those two rows itself.)*

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **D16 to D24 are built and recorded in AGENTS.md,** in particular D17's
   `useRequireAccount()` (`src/hooks/use-require-account.ts`), `SignInReason` and
   `isSignInReason()` (`src/lib/auth-routing.ts`), `sign-in.tsx` and `verify.tsx` moved to
   `src/app/` as modals, the guest's Profile and the `tastes` query root; D20's form-sheet
   registration and the sheet close button in `src/components/ui/`; D21's guest progress
   and its merge; D22's alerts sheet; D23's Comment name, Blocked accounts and Community
   guidelines rows on Profile.
2. **Live on the server:** D04's `viewer_profiles` (own row: read, insert, update), D05's
   `coin_summary()`, and D08's extended `delete-account`.
3. **D01's question 5 is answered** (2026-12-02: native, Apple's own button on iOS). If
   native: `expo-apple-authentication` is in the iOS
   development build D18 made, and Clerk knows the iOS app (D18, from 28a: Native
   applications → iOS, with the Team ID and bundle ID; Apple on under SSO connections), on
   the development instance (rule 5).
4. **The owner's iPhone has the iOS development build** for the native Apple steps. Expo
   Go runs everything else here; its Google sign-in returns to the
   `exp://<the PC's address>:8081/--/sso-callback` address, which Clerk's allowlist must
   hold (reader Decisions 2026-10-06, "iOS starts: the development build").

If any is false, say which and stop.

**Owner tasks for this prompt, one dashboard at a time:**

**1 · Google's "G"** (developers.google.com/identity/branding-guidelines) — *blocks step
5; minutes.* Download the sign-in asset bundle (`signin-assets.zip`) and give the agent
the standard full-colour "G" PNG, or tell the agent to fetch it from that page. It goes to
`assets/Image/google-g.png` (*proposed* name) and through `constants/images.ts`.

**2 · Apple Developer, private email relay** (28c's owner task 1), if not done yet —
*blocks only the "Hide My Email" reply check.* Certificates, Identifiers & Profiles → More
→ Sign in with Apple for Email Communication → Configure: `nouvrix.com` and
`support@nouvrix.com`, with SPF and DKIM passing for that domain.

## Part A — The sign-in sheet

1. **Read first** what D17 left: `src/app/sign-in.tsx` and `verify.tsx` as modals,
   `sso-callback.tsx`, how `/sign-in` reads its reason, and `routeAfterAuth()`, which
   already sends `signin_completed` and closes the sign-in screens, as
   `useRequireAccount()` already sends `signin_prompt_shown`: keep both, and send neither
   event again. Read 28c's "What the sources say" and its pages again: they may have moved
   since 2026-10-08 (`@clerk/expo` 4.6.8 still sends Clerk only Apple's identity token:
   `useSignInWithApple.ios.js`, read 2026-12-02).
2. **A native form sheet** (design § 15 change 3; HIG Sheets): `/sign-in`, registered in
   `src/app/_layout.tsx` as D20 registers the Episodes sheet (`presentation:
   "formSheet"`, `sheetGrabberVisible`, `contentStyle` `raised` and never transparent, the
   system's own corner radius; on Android, D20's drawn handle), with
   `sheetAllowedDetents: "fitToContents"` (react-native-screens 4.26.2 has it), over the
   dimmed episode. It has "Not now", so no close button (design § 9). One sheet at a time:
   a sheet that opened it closes first.
3. **Contents** (design § 10.13): "Sign in to Talebrim" (Title 2); the reason line; three
   buttons of one size, 50 tall (Apple, Google, "Continue with email", outlined); "Not
   now"; then "By continuing you agree to the Terms of Use and Privacy Policy." with both
   names as links (`LEGAL_URLS`, in `teal` as today's `LegalLink`).
   - **The reasons** are § 13.2's six (D17's `SignInReason`), each with design § 10.13's
     line. `profile` has none in the docs: *proposed* "Sign in to keep your progress, My
     List and coins on every phone." An unknown or missing reason shows the `profile`
     line, never an empty one.
   - *Proposed* `signInReasonLine(reason)`, pure, beside `isSignInReason()` in
     `src/lib/auth-routing.ts`, with D17's tests.
4. **Apple's button** (28c step 3; design § 10.13):
   `src/components/auth/apple-button.ios.tsx` uses `useSignInWithApple()` from
   `@clerk/expo/apple` and `AppleAuthenticationButton` with `buttonType` CONTINUE,
   `buttonStyle` WHITE (the design asks for the white style on dark; 28c drew the white
   outline), `cornerRadius` 25 and `style` `{ width: "100%", height: 50 }`, never a
   `backgroundColor` or `borderRadius`. A cancelled sheet shows nothing;
   `isSessionExists()` forwards; any other error is `toInlineMessage()`; with
   `isAvailableAsync()` false it falls back to the browser flow.
   `src/components/auth/apple-button.tsx` (Android and the web) keeps today's browser flow
   (`startSSOFlow`, `oauth_apple`) and outlined glyph button, at 50. It never imports
   `expo-apple-authentication`. With D01's answer "browser flow only", the `.ios.tsx` file
   isn't made (call 1).
5. **Google's button** (design § 10.13; Google's branding page, read 2026-12-02),
   *proposed* `src/components/auth/google-button.tsx`: the dark theme (fill #131314, a 1pt
   #8E918F stroke inside the edge, text #E3E3E3), kept in `src/theme/colors.ts` as
   *proposed* `googleButton`, beside `tabGlass`, and never as `@theme` tokens, so nothing
   else can use them; the standard "G" from owner task 1, never redrawn, recoloured or
   stretched; padding 16, 12, 16 on iOS (12, 10, 12 on Android); "Continue with Google";
   the pressed state through `usePressed()`. **The font:** Google asks for Google Sans
   Medium 14/20. Check its licence allows bundling in an app, and bundle it only with its
   licence file; otherwise Inter Medium at 14/20, recorded as a deviation. Behaviour is
   today's `onSSO("google")`, the web redirect included.
6. **Email:** "Continue with email" swaps the three buttons for the email field, a
   "Continue" and "Back" in the same sheet (*proposed*). Today's `onContinueWithEmail()`
   stays word for word: one email only, the sign-up fall-through, the 20-second safety
   timeout, no account enumeration. `<View nativeID="clerk-captcha" />` stays in the tree.
   `/verify` then replaces `/sign-in` as the next form sheet, its code logic unchanged.
7. **After signing in,** by any route, D17's `routeAfterAuth()` closes the sheets and the
   viewer is back where they were (call 3); check it closes `/verify`'s sheet too, and
   that `sso-callback.tsx` reaches it once. The reason travels to `/verify` as a route
   parameter, so `signin_completed` carries it.
8. **What signing in carries** (§ 4.10): D21's progress merge, the tastes (step 12), and
   today's analytics `identify` and RevenueCat `logIn` (`components/providers.tsx`,
   unchanged). Check each runs once.

## Part B — Tastes

The taste card in the feed replaces D19's `TODO(tastes)`.

9. **The `tastes` store** (§ 8.4), from `src/store/onboarding-store.ts` with `git mv` to
   `src/store/tastes-store.ts`, unless D17 already moved it: the picked tags and
   *proposed* `answered` (the taste card was saved or skipped). A new `version` with a
   `migrate` that keeps a saved genre slug wherever a tag has that slug, and drops
   `hasCompletedOnboarding`. Cleared at sign-out with the other per-viewer stores (§ 8.8).
10. **Your tastes** (`/tastes`, from `src/app/your-genres.tsx` with `git mv`; its entry in
    D17's gate in `src/app/_layout.tsx` follows): the tags the live series carry, read
    with D17's `seriesListOptions()` and `parseSeriesTags()` (the `tags` table isn't
    readable by viewers, § 9.10), under "Genres" then "Tropes" (*proposed* headings, from
    each tag's `kind`); chips (design § 9); the intro line *proposed* "Pick what you love.
    Talebrim uses it, and what you watch and save, to choose series for you."; the ember
    "Save", off until something changes. Save writes the store and, signed in, the
    viewer's own `viewer_profiles` row (an upsert of `taste_tag_ids`, the only row the app
    writes here; its query under D17's `tastes` root). Offline, the phone keeps the picks
    and the account is written at the next save or start.
    - **Ids or slugs:** `viewer_profiles.taste_tag_ids` holds tag ids (§ 9.3), but
      `series_catalog`'s tags carry slug, label and kind (§ 9.7). Use what D03 and D04
      built (an `id` in the view's tag objects, or slugs in the column) and report which.
11. **The taste card** (design § 10.2, § 15 change 1): a card in D19's feed, with no
    player, inserted once as the next card after the viewer has started 3 episodes on
    this phone (call 5), never at launch, and never once `answered` or once the account
    has tastes. A *proposed* title "What do you like to watch?" (a header), the tags as
    chips, the ember "Save" and a text "Skip". D19's feed gains a `taste` item kind
    (*proposed*).
12. **At sign-in** (call 4): read the account's `viewer_profiles` row once; tags there
    replace the phone's, otherwise the phone's picks are written to it.
13. **`tastes_saved`** (§ 13.2): `tags` (slugs) and `from` `feed` or `profile`
    (*proposed* values); today's `genres_saved` goes. **Retire** once nothing imports them
    (§ 16): `src/data/genres.ts`, `src/lib/labels.ts`, `src/lib/onboarding.ts` and its
    test, the Clerk `unsafeMetadata.onboarding` sync (`useOnboardingSync()`), and
    `(auth)/genres.tsx` if D17 left it.

## Part C — Profile

14. **The screen** (`src/app/(tabs)/profile.tsx`; design § 10.12): one `ScrollView` under
    the large title "Profile", its end clearing the tab bar by its height plus 16. Parts
    stay in `src/components/profile/`: `AccountCard` (today's `Avatar`, now 56pt),
    `SettingsRow` and `SettingsGroup` (52pt rows, design § 9 List row; the whole style from
    a `style` function, as today), `UpsellCard`.
    - **Signed in:** the account card: the photo or initials, the name (the email when
      there is no name), how they sign in ("Signed in with Apple" from the design;
      *proposed* "Signed in with Google" and "Signed in with email", from Clerk's
      `externalAccounts`), and the plan pill ("Free plan" or "Unlimited", today's
      `planLabel()`).
    - **A guest:** D17's card, "Sign in to save series, unlock episodes and keep your
      coins" and the ember "Sign in" (`requireAccount("profile")`), restyled: the guest's
      one ember action.
    - **The Unlimited place** (signed in only): the upsell card (`raised`, "Talebrim
      Unlimited" over "Every episode of every series", the ember "See plans") for a viewer
      without the plan, a status row for a member; both targets are
      `// TODO(unlimited): D27`.
15. **The rows,** in design § 10.12's groups and order:

    | Row | Signed in | A guest |
    | --- | --- | --- |
    | Coins (the balance, a chevron) | `// TODO(wallet): D26` | the sign-in sheet (`profile`) |
    | Daily reward ("Day 3") | `// TODO(rewards): D28` | the sign-in sheet (`reward`) |
    | Playback, Captions | `// TODO(settings): D29` | the same |
    | Notifications | D22's alerts sheet, its state as the second line (`alertsStatusWords()`) | hidden |
    | Your tastes | `/tastes`; "Werewolf, Romance and 2 more" or "None picked" (today's `genresLine()`, on tag labels) | the same |
    | Comment name, Blocked accounts | as D23 built them | hidden |
    | Usage analytics (switch) | today's, on the phone | the same |
    | Help | `/support` | talebrim.com/help (call 7; D17 hid it) |
    | Community guidelines (D23's link), Terms of Use, Privacy Policy | from `src/constants/legal.ts` | the same |
    | Sign out, Delete account (`destructive`) | steps 16 and 17 | hidden |
    | The version (Footnote), the owner's development link | today's | the same |

    Removed with what they served: the Reading group (the reader's sheet, Font and Theme),
    Downloads (v1.1), Restore purchase and Manage subscription (they live on Unlimited,
    D27). Design § 10.12's word is "Terms of Use", not today's "Terms of Service".
16. **Sign out:** today's flow (`confirmDestructive()`, `track("signed_out")`, then
    `useSignOut()` as D16 to D22 adapted it to § 8.8's order). Its message, *proposed*:
    "You can sign back in at any time. Your coins, My List and progress stay with your
    account." (v1 has no downloads.)
17. **Delete account** (§ 4.11, § 10.7): `useDeleteAccount()` as D16 to D21 adapted it
    (offline, nothing starts). Before the confirmation, read `coin_summary()` fresh.
    `deleteAccountMessage()` (`src/lib/profile.ts`) takes the plan's renewal and store, the
    coins and whether the account signs in with Apple (*proposed* words):
    - "Your account, watch history, My List, likes, comments and unlocked episodes are
      deleted. This can't be undone.";
    - "Your {N} coins are lost." when N > 0, or "Any coins in your account are lost." when
      the balance couldn't be read;
    - today's renewing-plan line in the store's words (`storeWords().cancelIn`);
    - for an Apple account (`hasAppleAccount()`, 28c), how to stop using Sign in with Apple
      for Talebrim, copied from https://support.apple.com/en-us/102571 as it words it that
      day.

## Checks

- **Tests:** `src/lib/__tests__/profile.test.ts` (the sign-in method line, the pill, the
  guest rows, the sign-out message, the deletion message with 0, 1 and many coins, an
  unread balance, a renewing plan and an Apple account), D17's `auth-routing` tests
  (every reason's line; an unknown reason), the `tastes` store's migrate, and the taste
  card's rule (after 3 starts; never again once answered). Each with a control run that
  fails.
- `npm run typecheck`, `npm run lint`, `npm test`; export the iOS bundle, then the Android
  one, so Android keeps building: `ExpoAppleAuthentication` and
  `AppleAuthenticationButton` are in the iOS bundle and in neither the Android nor the web
  one (28c step 7).
- `grep -rn "TODO(wallet)\|TODO(rewards)\|TODO(unlimited)\|TODO(settings)" src` lists
  exactly the markers this page leaves, each naming its prompt.
- **The originality check** (design § 13, "Membership"): no membership tab, no gold, a
  status row and an upsell card only.

## iOS checklist (must pass; the owner's iPhone)

- **[Development build]** Continue with Apple, first time: Apple's sheet, then an account
  with the name Apple supplied on Profile; again after signing out: the same account, no
  name sheet. Cancelling shows nothing.
- Google (the browser sheet) and the email code, in Expo Go or the build.
- Each reason line from where it starts: My List, Like, a comment, a locked episode as a
  guest, Profile's Sign in. After signing in, the viewer is back where they were; their
  guest progress is on the account (D21).
- The taste card after 3 episodes; Save shows the picks on Your tastes; signed in, the
  agent reads the `viewer_profiles` row with a read-only query.
- Profile signed in and as a guest: the rows of step 15; the marker rows do nothing yet.
- **[Development build]** Delete account on a throwaway Apple sign-in: the coins line and
  the Apple paragraph; the account is deleted and the app is back on Watch as a guest.
  Then delete the app and install it again: signed in or not (28c step 6's Keychain
  check), recorded.
- **[Development build, owner task 2]** "Hide My Email": a Help message, a reply from
  `support@nouvrix.com` reaching the Apple Account.
- The largest text size; VoiceOver reads Apple's button as "Continue with Apple", button,
  and the sheet closes with the two-finger escape.
- **The agent reads over Metro:** the reason the sheet opened with, `signin_completed`,
  and the `tastes` store before and after signing in.

## Android checklist (run in D32a, the Android pass)

- The sheet; Apple through the browser flow, Google, and the email code.
- Profile signed in and as a guest; deleting a Google account shows no Apple paragraph.

## Record it

"D25 as built" in AGENTS.md: the calls taken, every *proposed* name and what it became,
the Google font licence finding, the Keychain result, the ids-or-slugs answer (step 10),
what was seen on the iPhone and what wasn't. The report ends with § Owner reminders' open
items, one line each.

Do not:
- create a second Clerk application or use another instance (rule 5).
- put an Apple key, a token or an Apple ID in the app, AGENTS.md or either repository.
- import `expo-apple-authentication` from a file Android or the web loads, or style
  Apple's button with `backgroundColor` or `borderRadius`.
- redraw, recolour or stretch Google's "G", or bundle a font without its licence.
- replay the tapped action after signing in, or ask for tastes at launch.
- write any row but the viewer's own `viewer_profiles` row; read or show `metadata.role`.
- build Apple token revocation, or a sign-out on a revoked Apple credential, without the
  owner's yes.

Sources: architecture § 3.2, § 4.1, § 4.10, § 4.11, § 8.2, § 8.4, § 8.6, § 8.8, § 9.3,
§ 9.7, § 9.10, § 10.7, § 13.2, § 15.2; design § 9, § 10.2, § 10.12, § 10.13, § 11, § 13,
§ 15; prompt 28c; the reader app's Decisions (D02 moves them to
`docs/AGENTS-READER-V1.md`) 2026-10-01 ("M11 as built", "M11's avatar is the account's
photo"), 2026-10-08 ("Picked for You as built", "Prompt 28 as built"); read 2026-12-02:
https://developers.google.com/identity/branding-guidelines ; to re-read, from 28c:
https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple ,
https://clerk.com/docs/expo/guides/configure/auth-strategies/sign-in-with-apple ,
https://docs.expo.dev/versions/latest/sdk/apple-authentication/ and
https://support.apple.com/en-us/102571 .
