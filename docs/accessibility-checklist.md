# Screen reader check — one journey, both phones

For the owner to run with VoiceOver (iPhone) and TalkBack (Android, the itel).
An agent can't operate a screen reader, so this is the part of prompt 27's
step 10 that only a person can do. Paste what you find, per platform, under
**Findings** at the end: "OK", or what you heard instead.

What each line expects is read from the app's labels, not from a device: a
phrase here is what the code asks the screen reader to say. Wording the system
adds around it ("button", "selected", "heading", "double tap to activate") is
the platform's and may differ a little between iOS and Android versions.

## Before you start

- **Account:** sign in as reader B, `talebrim.reader.b+clerk_test@example.com`,
  code `424242`. It has no plan, so locked chapters stay locked. **Don't sign out
  of your own account** on the iPhone: signing out deletes its downloads. Use a
  throwaway reader, or reader B on the Android phone.
- **iPhone:** Expo Go over Metro (`npx expo start --go`). Background audio and the
  lock screen need a development build, so skip them here.
- **Android:** the development build over USB (`docs`: AGENTS.md § Running the
  development build). Turn TalkBack on in Settings → Accessibility.
- Turn **Remove animations** (Android) / **Reduce Motion** (iPhone) on for the
  last section only.

| | VoiceOver (iPhone) | TalkBack (Android) |
| --- | --- | --- |
| Next / previous item | swipe right / left | swipe right / left |
| Press | double-tap | double-tap |
| Scroll | three fingers | two fingers |
| Close a sheet | two-finger scrub (the "Z") | Back |
| Move a slider (a control called *adjustable*) | swipe up / down | swipe up / down, or Actions menu |
| Jump between headings | rotor → Headings, swipe up / down | swipe up / down on *Headings*, or the TalkBack menu |

## The journey

Each row: **do** this, **expect** to hear this.

| # | Screen | Do | Expect |
| --- | --- | --- | --- |
| 1 | Welcome | open the app signed out; swipe through it | "Read it. Or hear it." as **one** heading. "Reading progress example: chapter 14, 65 percent, synced in real time" as one item. "Start reading". "Sign in". The 18+ line. |
| 2 | Sign in | "Start reading". Press "Continue with email" with the field empty. | "Email address", text field. Then **"Enter a valid email address."** said by itself, without you moving. |
| 3 | Code | type the reader B email, press Continue | "Check your email" (heading). **"6 digit verification code", text field, reachable by swiping** (TalkBack couldn't find it before). Paste or type `424242`. A wrong code says **"That code isn't right. Check it and try again."** by itself. |
| 4 | Genres (a new account only) | swipe through the chips; press one | "Romance, button" → "Romance, selected, button". "Start Reading". "Skip". |
| 5 | Discover | swipe from the top | "Search". "Updates, N new stories" (or chapters). Tabs: "Discover, selected" (TalkBack says *tab*, VoiceOver says *button*). "Newest stories", adjustable, "1 of 5": swipe up → "2 of 5". "Read or listen to {title}". Headings "Picked for You", "Trending Now", "New Audio Releases". Cards: "Open {title}. Audio available". The three bottom tabs, the current one "selected". |
| 6 | Story | open a story | Android: the top bar (Back, My List, Download, Share) comes **after** the page, a known gap, tell me if it bothers you. "My List. Add {title} to My List" → press → **VoiceOver:** does it say anything? (if silent, tell me). "Read chapter 1", "Listen to chapter 1". Chapter rows: "Chapter 4: {title}. Text only. Locked". |
| 7 | Reader | Read chapter 1; swipe through | "Back". "ETERNAL ECLIPSE, Chapter 1" as a heading, then the chapter title as a heading, then **one paragraph per swipe**. Scroll while the screen reader is on: **the toolbar stays** (Listen, theme, settings, position). |
| 8 | Reading settings | "Reading settings" (top right or in the toolbar) | Heading "Reading settings". "Decrease text size", "Text size 18", "Increase text size". "Theme", radio group: "Light, selected". "Atkinson Hyperlegible font. Designed for low-vision readers", **switch, off** → press once → **on**, and the body text changes face. Close with the system gesture; the page behind must **not** be reachable while it is open. |
| 9 | Hand off | "Listen to this chapter" | The player: "Close player", "Audio sync active" (heading), the title (heading), the chapter. "Playback position", adjustable, "0:00 of 10:12": swipe up → +15 s. "Skip back 15 seconds" … "Play" → "Pause". "Playback speed, 1.0 times" → a sheet with "Done", options "1.5 times"… Close it. "Read instead" → the reader says **"Near where you were listening"**. |
| 10 | Locked | back to the story; press a locked chapter | A sheet. Nothing of the story behind it can be reached (TalkBack: swipe all the way round to check). First stop **"Dismiss"** (the dimmed area). "Keep reading {story}" (heading), "Chapter 4, {title}, is locked." "See plans. Opens the Talebrim Unlimited plans." "Not now". Close with the system gesture. |
| 11 | Plans | "See plans" (development build, or Expo Go with the Test Store key) | "Choose a plan". Each plan: "{Weekly}, {price} every week, …", **radio, selected / not selected**. "Subscribe". After the test purchase: **"Your Talebrim Unlimited plan is active."** said by itself, then the chapter opens. |
| 12 | My List | Library tab | "My Library" (heading). "Books (1)", "Audiobooks (1)", radio group "My List". Cover cards: "{title} by {author}. Audiobook. Chapter 1 of 9." |
| 13 | Download | story → chapter list → "Download all" (a development build; Expo Go on iPhone works too) | "Download all, N chapters". Confirm. While it runs: "Downloading, 1 of N chapters". At the end, **"All chapters downloaded."** said once, from the screen you are on. |
| 14 | Updates | the bell on Discover | "Updates" (heading). "New chapter alerts, {state}. Opens the alert settings." Rows: "New story. {title}. 20 chapters. New. Yesterday. Opens the story". |
| 15 | Profile | the Profile tab | "Profile" (heading), the account as one item, then the groups "Reading", "Account", "Support" as headings. "Usage analytics", **switch**. "Sign out" and "Delete account" (don't confirm). |
| 16 | Help | Profile → Help | "Contact support" (heading). Topics as buttons, "selected" once pressed. "Your message", text field. **"Send message" is dimmed until you type.** (Don't send.) |

## Reduce Motion (last, ~2 minutes)

Turn it on and: switch tabs (the circle jumps, no stretch, no sink under a
finger); open the player (**fades** in, doesn't slide up); open a sheet
(appears, doesn't slide); swipe the Discover hero (settles at once).

## Largest text (~3 minutes)

iPhone: Settings → Accessibility → Display & Text Size → Larger Text → all the
way up. Android: Settings → Display → Font size → largest (and Display size).
Walk Discover, a story, the reader, the player, the plans and a locked chapter.
Tell me anything that is cut off, overlaps, or can't be pressed. **Chrome stops
growing at 1.3×, and state screens at 1.5×, by design.** Put the setting back
afterwards.

## Findings

Paste under each platform what differed from "Expect", with the row number.

**VoiceOver (iPhone, iOS 18.7, Expo Go):**

**TalkBack (itel A662LM, Android 12, development build):**
