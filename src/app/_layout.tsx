import "../global.css";

import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { useQuery } from "@tanstack/react-query";
import * as Application from "expo-application";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { memo, useEffect } from "react";
import { Platform } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthGate } from "@/components/auth-gate";
import { AuthedQueryProvider } from "@/components/providers";
import { UpdateRequired } from "@/components/update-required";
import { useAlertTaps, useAlertsSync } from "@/hooks/use-alerts";
import { useAppFonts } from "@/hooks/use-app-fonts";
import { useCatalogSync } from "@/hooks/use-catalog-sync";
import { useOnboardingSync } from "@/hooks/use-onboarding";
import { useReduceMotionEnabled } from "@/hooks/use-reduce-motion-enabled";
import { useScreenTracking } from "@/hooks/use-screen-tracking";
import { isBelowMinimum } from "@/lib/app-version";
import { readerConfigOptions } from "@/lib/queries/config";
// Imported here, at the root, so its hydration registration runs before
// `AuthGate` first checks: the gate below reads `ageCheckPassed` only once the
// phone's answer is known, and a returning viewer never sees the check flash.
import { useDeviceStore } from "@/store/device-store";
// The same for the viewer's playback choices (D18): the first player already
// uses the saved ones.
import "@/store/player-settings-store";
import { colors, fonts } from "@/theme";

// The fallback for a screen that throws while it renders (prompt 26 step 6):
// Expo Router looks for an `ErrorBoundary` export on the root layout.
export { ErrorFallback as ErrorBoundary } from "@/components/error-fallback";

// Module scope, not inside the component: calling this during render races
// the first paint and the splash can hide before the fonts are ready.
SplashScreen.preventAutoHideAsync();

const screenOptions = {
  // M3 and M5 draw their own top bars and opt back in.
  headerShown: false,
  // These take no className — AGENTS.md § Style Exception Rules is exactly
  // why src/theme/ exists. contentStyle prevents a white flash between
  // screens on a nocturnal app.
  contentStyle: { backgroundColor: colors.bg },
  headerStyle: { backgroundColor: colors.raised },
  headerTintColor: colors.body,
  // Headline, in Inter: no serif anywhere (design § 4).
  headerTitleStyle: {
    fontFamily: fonts.uiSemibold,
    color: colors.champagne,
  },
} as const;

/**
 * The routing gate (D17; architecture § 4.1, § 15.3), declared with
 * `Stack.Protected`, never an imperative `router.replace` in an effect: when a
 * guard flips, Expo Router itself drops the screens it closes and lands on
 * the first screen still open.
 *
 *   age check not passed  → the age check, and nothing else
 *   passed                → the tabs (Watch first), Search, Your genres and
 *                           sign-in, signed in or not
 *     and signed in       → also M10, Updates, Help, the alerts sheet and
 *                           the owner's player lab; a guest's link to one of
 *                           them goes nowhere
 *
 * Sign-in and verify sit behind no `!isSignedIn` guard: a guard that flips at
 * sign-in sends the app to its first screen, which would close a series
 * player (D20) open under the sign-in. They close themselves instead
 * (`routeAfterAuth()`, `lib/auth-routing.ts`).
 *
 * This runs INSIDE `AuthGate`, so Clerk has loaded and every persisted store
 * has rehydrated here: `ageCheckPassed` is never read before it settles.
 *
 * Below the minimum supported version, the update screen stands in place of
 * every screen (`isBelowMinimum()`, which fails open).
 */
function RootNavigator() {
  const { isSignedIn } = useAuth();
  const ageCheckPassed = useDeviceStore((state) => state.ageCheckPassed);
  // `react-native-screens` has no Reduce Motion handling of its own. With it
  // on, every screen change is a cross-fade.
  const reduceMotion = useReduceMotionEnabled();
  // Your genres, kept with the account as well as on the phone (until D25).
  useOnboardingSync();

  // Dashboard edits reach every screen live: a private channel while signed
  // in, a catch-up at each return to the app for a guest.
  useCatalogSync(Boolean(isSignedIn));
  // New-episode alerts: the server learns at each sign-in whether this phone
  // alerts this account. A tap on an alert opens nothing until D22
  // (`useAlertTaps`).
  useAlertsSync();
  useAlertTaps(Boolean(isSignedIn));

  // The installed binary's version, as Profile's version line shows it. The
  // web preview reports none, and nothing blocks. Selected, so the navigator
  // renders again only when the minimum itself changes.
  const minimum = useQuery({
    ...readerConfigOptions(),
    select: (config) => config?.min_supported_app_version ?? null,
  }).data;
  if (isBelowMinimum(Application.nativeApplicationVersion, minimum)) return <UpdateRequired />;

  return (
    <>
      <ScreenTracker />
      <Stack screenOptions={reduceMotion ? { ...screenOptions, animation: "fade" } : screenOptions}>
        {/* First, so a phone that hasn't passed opens on it. Passing it closes
            it, and the first screen left open is the tabs. */}
        <Stack.Protected guard={!ageCheckPassed}>
          <Stack.Screen name="age-check" />
        </Stack.Protected>

        <Stack.Protected guard={ageCheckPassed}>
          {/* The tab shell — Watch, Discover, My List and Profile (D16). */}
          <Stack.Screen name="(tabs)" />

          {/* Non-tab routes: pushed on top of the tab shell and therefore
              cover the bar, per prompt 08 step 10. */}
          <Stack.Screen name="search" />
          {/* The genres behind "Picked for You": Profile's "Your genres". Per
              phone for a guest (architecture § 8.4). */}
          <Stack.Screen name="your-genres" />
          {/* Sign-in, a modal over whatever opened it (`requireAccount()`). */}
          <Stack.Screen name="sign-in" options={{ presentation: "modal" }} />
          <Stack.Screen name="verify" options={{ presentation: "modal" }} />
          {/* The Episodes sheet (D20): a native form sheet over Watch or the
              series player, at 70% of the screen, then full height. A guest
              browses it. Never a transparent background: on iOS 26 that makes
              the sheet Liquid Glass, which design § 5.3 keeps off sheet
              content. The corner radius stays the system's (design § 5.2). */}
          <Stack.Screen
            name="episodes/[seriesId]"
            options={{
              presentation: "formSheet",
              sheetAllowedDetents: [0.7, 1],
              sheetInitialDetentIndex: 0,
              sheetGrabberVisible: true,
              contentStyle: { backgroundColor: colors.raised },
            }}
          />
          {/* The series player (D20): a full-screen modal over the tabs, up
              from the bottom (a fade under Reduce Motion: a screen's own
              animation wins over the root's). A downward swipe is the previous
              episode, never a dismiss. A guest watches the free episodes. */}
          <Stack.Screen
            name="series/[id]"
            options={{
              presentation: "fullScreenModal",
              animation: reduceMotion ? "fade" : "slide_from_bottom",
              gestureEnabled: false,
            }}
          />

          <Stack.Protected guard={Boolean(isSignedIn)}>
            <Stack.Screen name="subscription" />
            {/* Discover's bell: new chapters of the stories on My List. */}
            <Stack.Screen name="updates" />
            {/* M11's Help: a message to support@nouvrix.com. */}
            <Stack.Screen name="support" />
            {/* New-chapter alerts: a sheet like M5a's. */}
            <Stack.Screen
              name="alerts"
              options={{
                presentation: "transparentModal",
                animation: "fade",
                contentStyle: { backgroundColor: "transparent" },
              }}
            />
            {/* The owner's player lab (D18), linked from `health`. It plays
                video, so it sits behind the age check and a sign-in; the
                screen itself sends anyone but the owner home. */}
            <Stack.Screen name="player-lab" />
          </Stack.Protected>
        </Stack.Protected>

        {/* Reachable regardless of gate state: the OAuth callback (mid-flight
            by definition — `isSignedIn` may not have flipped yet when it
            mounts, and gating it on that would unmount it out from under
            `setActive` before `routeAfterAuth()` can run), and `health`, a
            wiring probe (plus the __DEV__ clear-storage button, prompt 07 step
            9) that stays reachable by direct navigation without being any
            gate's landing screen (prompt 08 step 11). `app/index.tsx`, the
            former dev scaffolding root, was deleted: it collided with
            `(tabs)/index.tsx` for the bare `/` URL, and Watch owns `/`.
            Being outside every gate, `health` decides for itself who sees it:
            the owner's account in a development build, nobody else
            (`app/health.tsx`, `lib/developer.ts`). */}
        <Stack.Screen name="sso-callback" />
        {/* Only screen that opts back into the default header — it's reached
            by a dev-only button (no swipe-back gesture on Android without a
            header) with no other way out otherwise. */}
        <Stack.Screen name="health" options={{ headerShown: true, title: "" }} />
      </Stack>
    </>
  );
}

/**
 * One screen event per route change, named by route, ids only (prompt 21a).
 * A component of its own: the route hooks render it on every navigation, and
 * inside `RootNavigator` they rendered the whole root stack again on every
 * tab switch.
 */
function ScreenTracker() {
  useScreenTracking();
  return null;
}

export default function RootLayout() {
  const { ready, error } = useAppFonts();

  useEffect(() => {
    if (error) {
      console.warn("[fonts] failed to load, falling back to system", error);
    }
  }, [error]);

  // Splash stays up until fonts are ready here, then AuthGate holds it
  // further until Clerk AND store hydration both resolve.
  if (!ready) return null;

  return <App />;
}

/**
 * Everything under the root layout, memoized. Expo Router renders the root
 * layout again on every navigation, a tab switch included, because its route
 * carries the nested navigation state. Without this, every provider and the
 * sync hooks in `RootNavigator` rendered again with it, before the next screen
 * could show. The navigators below still update: they read their state from
 * context, which a memo doesn't stop.
 */
const App = memo(function App() {
  return (
    // Gesture-handler needs one root view above every gesture; M6's scrubber
    // is the first. A plain flex-1 view otherwise.
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* SecureStore-backed cache from Clerk — never AsyncStorage for a
          session token, and never a hand-rolled cache. AGENTS.md § Clerk Rules. */}
      {/* `touchSession` off on the web: in a browser, Clerk "touches" the
          session each time the tab regains focus, and when that request
          fails (the network dropped while the tab was away) clerk-js leaves
          the error uncaught, which Expo's development overlay shows as a red
          "ClerkJS: Network error ... Failed to fetch". Only the web preview
          sends it: a phone has no browser focus event. */}
      <ClerkProvider
        publishableKey={process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!}
        tokenCache={tokenCache}
        touchSession={Platform.OS !== "web"}
      >
        <AuthedQueryProvider>
          <SafeAreaProvider>
            {/* Dark app: light status-bar content. AGENTS.md § UI Quality Bar. */}
            <StatusBar style="light" />
            <AuthGate>
              <RootNavigator />
            </AuthGate>
          </SafeAreaProvider>
        </AuthedQueryProvider>
      </ClerkProvider>
    </GestureHandlerRootView>
  );
});
