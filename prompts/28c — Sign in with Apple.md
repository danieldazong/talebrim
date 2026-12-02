Read AGENTS.md first and follow it strictly. Do only what is on this page.

# 28c — iOS: Sign in with Apple (native), account deletion and private email

> **Written 2026-10-08** by prompt 28 (the audit), from `src/app/(auth)/sign-in.tsx`,
> `@clerk/expo` 4.6.8's own source and Apple's, Clerk's, Expo's and Resend's pages as
> read that day (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"). Review it
> against the code and AGENTS.md again before building ("Review prompt 28c against the
> code and AGENTS.md, and revise it."), then stop.
>
> **Kind: new feature, small, plus a compliance decision.** M1's "Continue with Apple"
> exists, but it is Clerk's browser flow (`startSSOFlow` with `oauth_apple`), drawn
> with a generic glyph. This prompt gives iPhones Apple's own sheet and button, and
> settles what account deletion owes Apple.
>
> **Why it matters.** Guideline 4.8: an app that offers a third-party login (M1 offers
> Google) must also offer an equivalent one that limits data to name and email, lets
> the user keep their email private and doesn't collect interactions for advertising
> without consent. Sign in with Apple is that service. M1's frame (`material/1.png`,
> a 393 × 852dp Android frame) draws the button as an outlined pill; Apple's Human
> Interface Guidelines say how it must look.

**BEFORE THIS PROMPT — STOP until all of these are true:**
1. **28a is done.** If the owner chose the native route (Q2) and approved the library,
   `expo-apple-authentication` is already in the development build 28a made. If it
   isn't, this prompt installs it and **the owner needs a second development build**:
   say so before starting.
2. **Clerk knows the iOS app** (28a Owner task 4): Native applications → iOS (Team ID
   and bundle ID), and Apple enabled under SSO connections, on the **development
   instance** (rule 5).
3. **Q2 is answered.** If the owner chose "the browser flow alone", this prompt shrinks to
   steps 5 to 8 and the button stays as it is. (App Review's view of the browser flow
   isn't documented; that is the owner's risk to take.)

## Owner tasks for this prompt, one dashboard at a time

**1 · Apple Developer: private email relay** (developer.apple.com/account) —
*blocks the "Hide My Email" check and the support replies; no lead time beyond the
DNS below.* A reader who picks **Hide My Email** gets a `…@privaterelay.appleid.com`
address. Apple forwards mail to it only from senders the team has registered, with
SPF or DKIM passing, so a reply to such a reader from `support@nouvrix.com` bounces
until it is registered.
1. Certificates, Identifiers & Profiles → **More** → **Sign in with Apple for Email
   Communication** → **Configure**.
2. Add the domain **`nouvrix.com`** and the address **`support@nouvrix.com`** (the
   mailbox that answers support). Only if the app ever emails readers itself through
   Resend, also add `talebrim.com`, `send.talebrim.com` (Resend's return path) and the
   sending address (Resend's page, read 2026-10-08).
3. Apple needs **SPF and DKIM passing** for that domain. For `nouvrix.com` on Google
   Workspace: Google Admin console → Apps → Google Workspace → Gmail → **Authenticate
   email**, generate the DKIM key, publish the TXT record in Cloudflare, and start
   authentication; check that the domain's SPF record includes Google's.
4. Apple notifies the account owner if relayed mail fails (the same Configure page).
   The agent's check is the test in the iOS checklist.

**2 · Clerk** — nothing new here: 28a's entries are all it needs on the development
instance. A **production** instance would also need an Apple **Services ID** and key
(Clerk's page: for production instances), only if the browser flow stays in use on
Android or the web there; not now.

**3 · Optional: Clerk support.** The question for them, if the owner wants Clerk's
answer in writing: "With `useSignInWithApple()` in `@clerk/expo` 4.6.8, the app sends
Clerk only the identity token (`oauth_token_apple`). Does Clerk ever hold a Sign in
with Apple refresh token for such a user, and does deleting the user revoke it at
Apple?" The agent's own reading of the source is below; this only confirms it.

## What the sources say

1. **The native flow, from `@clerk/expo` 4.6.8** (`dist/hooks/useSignInWithApple.ios.js`):
   it imports `expo-apple-authentication` and `expo-crypto` at the first press, calls
   `signInAsync({ requestedScopes: [FULL_NAME, EMAIL], nonce })`, and sends Clerk **only
   the identity token and the name** (`signUp.create({ strategy: "oauth_token_apple",
   token: identityToken, firstName, lastName })`, transferring to a sign-in for an
   existing account). **The authorization code never leaves the phone.** A user who
   cancels gets `createdSessionId: null`, not an error. On Android and the web the same
   import path resolves to a stub that **throws**, so the hook must be called on iOS only.
2. **Apple's account-deletion rule** (guideline 5.1.1(v); TN3194, 2025-10-03): apps that
   create accounts must offer deletion in the app (M11 does). To revoke a user's Sign in
   with Apple tokens, a server needs a refresh or access token (made from the
   authorization code at `/auth/token`) and calls `/auth/revoke` with a client secret
   signed with the team's key. **"If you don't have the user's refresh token, access
   token, or authorization code, you must still fulfill the user's account deletion
   request": delete the user's data, direct the user to revoke access themselves in
   Settings, and respond to the credential-revoked notification.** Apple's forum
   (since 2022-06-30) records App Review's expectation that apps revoke when they can.
3. **Apple's button.** `expo-apple-authentication`'s `AppleAuthenticationButton` is
   Apple's own, localized and accessible: `buttonType` (`SIGN_IN`, `CONTINUE`,
   `SIGN_UP`), `buttonStyle` (`BLACK`, `WHITE`, `WHITE_OUTLINE`), `cornerRadius`, and a
   `style` that must carry a width and a height and **no `backgroundColor` or
   `borderRadius`**. Clerk's page says Apple authentication isn't supported in Expo Go;
   Expo's says the library itself runs there. Either way this prompt tests on the
   development build.

## Steps

1. **Re-audit.** Read `src/app/(auth)/sign-in.tsx` (`onSSO`, the Apple `Button`),
   `src/components/ui/button.tsx`, `src/lib/auth-errors.ts`, `src/hooks/use-delete-account.ts`,
   `src/lib/profile.ts` (`deleteAccountMessage`) and `useSignInWithApple.ios.js`. Confirm
   the source facts above for the installed versions.
2. **The library, if 28a didn't install it.** The owner has approved it (Q2). `npx expo
   install expo-apple-authentication`, add `"expo-apple-authentication"` to `plugins`,
   rewrite the lock (`npx npm@11.12.1 install --package-lock-only`), and tell the owner a
   new development build is needed. `expo-crypto` is already a dependency.
3. **The button, as two files** (AGENTS.md § Styling Rules: `.ios.tsx` for the
   difference):
   - `src/components/auth/apple-button.tsx` (Android and the web): exactly today's
     outlined `Button` with the AntDesign glyph, taking the same props below. **It must
     not import `expo-apple-authentication`.**
   - `src/components/auth/apple-button.ios.tsx`: `useSignInWithApple()` from
     `@clerk/expo/apple`; renders `AppleAuthenticationButton` with `buttonType` CONTINUE,
     `buttonStyle` WHITE_OUTLINE, `cornerRadius` 28 and `style` `{ width: "100%", height:
     56 }`, the Google button's size (`h-14`, 56dp) as a pill. While another sign-in is
     pending, or Clerk isn't loaded, wrap it in a `View` with `pointerEvents="none"` and
     opacity 0.5 (the system button has no disabled state). On press:
     `startAppleAuthenticationFlow()`, then `setActive({ session })` and
     `routeAfterAuth()`; a `null` session (cancelled) shows nothing; `isSessionExists()`
     forwards as `sign-in.tsx` does; any other error is `toInlineMessage()`. If
     `isAvailableAsync()` is false (it should be true on every iOS version this app
     supports), fall back to the browser flow.
   - Props: `{ disabled: boolean; pending: boolean; onBrowserFlow: () => void;
     onSignedIn: () => void; onError: (message: string) => void }`. `sign-in.tsx` passes
     them and keeps owning `oauthPending`. **Design deviation, to record:** the frame
     draws a generic outlined pill; Apple's button replaces it on iOS because the
     Human Interface Guidelines require the system button (guideline 4.8 review). Its
     label ("Continue with Apple") is Apple's, localized.
4. **Account deletion, TN3194's route.** Clerk holds no Apple token for these users
   (fact 1) and neither does the app, so the compliant route is the "no tokens" one:
   - `lib/profile.ts`: a pure `hasAppleAccount(externalAccounts)` (verify the provider
     string in the installed `@clerk/types`: `apple`) and a third argument on
     `deleteAccountMessage(subscriptionRenews, store, appleAccount)` that appends one
     paragraph for such an account: the steps to stop using Sign in with Apple for
     Talebrim in Settings. **Read https://support.apple.com/en-us/102571 and copy the
     steps as it words them that day** (it is Settings → your name → Sign-In & Security
     → Sign in with Apple → Talebrim → Stop Using Apple Account on iOS 18). Flag the copy
     for the owner. `use-delete-account.ts` passes it from `useUser()`.
   - Tests in `lib/__tests__/profile.test.ts`: the paragraph appears for an Apple
     account, not for a Google or email one, and composes with the subscriber's line.
   - **For the owner, a decision with a recommendation:** the fuller route is to revoke
     at Apple. It means the app keeps the authorization code itself (its own `signInAsync`
     in place of the hook, sending Clerk what the hook sends), the server exchanges and
     stores a refresh token, and `delete-account` revokes with a key held as a function
     secret. A lighter variant asks the reader to sign in with Apple again at deletion to
     get a fresh code. **Recommended: ship TN3194's route above now and build revocation
     only if App Review asks,** because it adds a table or metadata for Apple tokens, a
     secret and a second Apple sheet to a flow few readers use.
   - **Credential revoked in Settings** (TN3194 asks apps to sign the user out): not built
     here. Recommended to leave for version 1 and record the choice; it is a small
     follow-up (`getCredentialStateAsync` on foreground) if App Review raises it.
5. **Private email.** Nothing changes in the app: M11 shows whatever address Clerk holds
   (a relay address for Hide My Email readers), and `contact-support` uses it as the
   Reply-To. Run the iOS checklist's relay test with the owner.
6. **Keychain.** Clerk's token cache is `expo-secure-store`, and iOS keeps Keychain items
   when an app is deleted and installed again (general knowledge: verify it here). Test:
   sign in, delete the app, install it again from the same build: is the reader still
   signed in? Android's reinstall isn't (backups are off). Record it. **Recommended:
   accept it** (the downloads and the AsyncStorage copy are gone with the app and the
   account's own copies restore what matters). If the owner wants a clean install to sign
   out, add a first-launch flag in AsyncStorage (which an uninstall wipes) that signs out
   a session found without it.
7. **Tests and bundles.** Unit tests for the pure parts only (no component test library
   is installed). Export each platform, one at a time, and search the bundles:
   `AppleAuthenticationButton` / `ExpoAppleAuthentication` appear in the iOS bundle and in
   **neither** Android's nor the web's. `npm run typecheck`, `npm run lint`, `npm test`.
8. **Record it** in AGENTS.md: what was seen on the iPhone and what wasn't, the design
   deviation, the revocation decision, the Keychain result, and whether a new development
   build was needed. Owner reminders: the relay registration is done when the owner says so.

## iOS checklist (on the development build; the owner presses, the agent reads over Metro)

- **First time:** tap Continue with Apple, "Share My Email", Continue. An account is
  made; the name Apple supplied shows on Profile; onboarding follows (M2 once).
- **Again:** sign out, then Continue with Apple: no name sheet, the same account.
- **Hide My Email** (a second Apple Account, or revoke Talebrim in Settings first): the
  account's email is a `privaterelay.appleid.com` address; send a Help message from the
  app, **reply from `support@nouvrix.com`**, and confirm it arrives on the Apple Account.
- Cancel the sheet: nothing is shown. Airplane mode: an inline message, no crash.
- **Delete account** (a throwaway Apple sign-in): the confirmation includes the Apple
  paragraph; the account is deleted (200, the Clerk user gone); the app lands on M1. Then
  revoke in Settings as the paragraph says, sign in with Apple again: the first-time
  sheet is back.
- Google (browser sheet) and the email code still work.
- The button is a white-outline pill, 56dp, the Google button's width, labelled
  "Continue with Apple"; VoiceOver reads it as a button (28d reads the whole screen).
- A delete-and-reinstall: signed in or out (step 6).

## Android checklist (prove Android unchanged)

- `npm run typecheck`, `npm run lint` and `npm test` pass, and the Android bundle exports
  (`npx expo export --platform android --no-minify --no-bytecode --output-dir <a folder
  outside the repo>`; one platform at a time, since two at once ran out of memory), with
  no `expo-apple-authentication` code in it.
- On the owner's Android development build: M1 looks as before, the Apple button is the
  outlined glyph button and runs the browser flow; Google and email sign-in work; delete
  account's confirmation is unchanged (it adds a paragraph only for an Apple account);
  M10, M11 and delete account still speak Google Play, and a Test Store purchase works; a
  real new-chapter alert pops up; a download lands in `downloads/` and carries on after
  leaving the app; a chapter starts within a few seconds, shows its lock-screen controls,
  pauses on unplug and when YouTube starts, and autoplays into the next chapter with the
  screen off; the tab bar draws with no `expo-blur` error.
- The web preview's M1 renders the browser-flow Apple button.

**How Android is protected:** the iOS button lives only in `apple-button.ios.tsx`; the
shared files import the platform-resolved `apple-button` and nothing from
`expo-apple-authentication`; the deletion paragraph is conditional on an Apple account.

**Build rules** (AGENTS.md § Decisions — 2026-10-08, "Prompt 28 as built"): work on the
`ios` branch and commit only when the owner asks; Android stays exactly as at its
baseline, with iOS differences behind `Platform` checks or `.ios.tsx` files; no new
library without the owner's approval (the Q2 library is the approved one); a native
change needs a new development build, so say so; prove it on the owner's iPhone over
Metro where you can, with a control run that fails without the fix, and say plainly what
was seen and what wasn't; `npm run typecheck`, `npm run lint` and `npm test` pass before
you finish; record the build in AGENTS.md and end the report with § Owner reminders' open
items, one line each.

Do not:
- create a second Clerk application, or use another instance (rule 5).
- put an Apple key, a Services ID secret, a token or an Apple ID in the app, a prompt,
  AGENTS.md or the repo (both repos are public). A future revocation key is a function
  secret only (rule 1).
- import `expo-apple-authentication` from a file Android or the web loads.
- draw a custom Apple button on iOS, or style the system button with `backgroundColor` or
  `borderRadius`.
- change the Google or email flows, or Android's Apple button.
- store or log an identity token or an authorization code.
- build revocation, or the credential-revoked sign-out, without the owner's yes.

Sources read on 2026-10-08, to re-read:
https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple ,
https://developer.apple.com/forums/thread/707364 and https://developer.apple.com/forums/thread/708415 ,
https://developer.apple.com/app-store/review/guidelines/ (4.8, 5.1.1),
https://clerk.com/docs/expo/guides/configure/auth-strategies/sign-in-with-apple ,
https://docs.expo.dev/versions/latest/sdk/apple-authentication/ ,
https://resend.com/docs/knowledge-base/sending-apple-private-relay and
https://support.apple.com/en-us/102571 .
