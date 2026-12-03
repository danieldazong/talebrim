import { useAuth } from "@clerk/expo";
import { router } from "expo-router";
import { View } from "react-native";

import { Body, Button, Heading, Screen } from "@/components/ui";
import { useOnboardingComplete } from "@/hooks/use-onboarding";
import { routeAfterAuth } from "@/lib/auth-routing";
import { useSplashStore } from "@/store/splash-store";

// A link that matches no route (a hand-typed or out-of-date deep link), in
// place of Expo Router's own "Unmatched Route" (prompt 26 step 6). On `bg`,
// with one ember action.
//
// This route sits outside every gate, so it can be seen signed in or out. Where
// "Go to Discover" goes depends on who is looking: `router.replace` to a route
// a gate blocks is dropped without a word (seen in the web preview on
// 2026-10-07: "/" for a signed-out reader did nothing). Signed in, it is
// Discover (`/discover`; `/` is Watch since D16), or M2 before onboarding is
// done (`routeAfterAuth()`). Signed out, it is the front door the gate allows:
// the welcome screen, or sign-in once that has been seen. D17 rebuilds the gate.
export default function NotFound() {
  const { isSignedIn } = useAuth();
  const hasCompletedOnboarding = useOnboardingComplete();
  const hasSeenSplash = useSplashStore((state) => state.hasSeenSplash);

  function goHome() {
    if (!isSignedIn) router.replace(hasSeenSplash ? "/(auth)/sign-in" : "/(auth)/onboarding");
    else if (hasCompletedOnboarding) router.replace("/discover");
    else routeAfterAuth();
  }

  return (
    <Screen>
      <View className="flex-1 items-center justify-center px-8">
        <Heading className="text-center">This page isn&apos;t available</Heading>
        <Body className="mt-3 text-center">The link may be out of date.</Body>
        <Button label="Go to Discover" className="mt-8 self-stretch" onPress={goHome} />
      </View>
    </Screen>
  );
}
