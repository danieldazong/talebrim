import { router } from "expo-router";
import { View } from "react-native";

import { Body, Button, Heading, Screen } from "@/components/ui";
import { useDeviceStore } from "@/store/device-store";

// A link that matches no route (a hand-typed or out-of-date deep link), in
// place of Expo Router's own "Unmatched Route" (prompt 26 step 6). On `bg`,
// with one ember action.
//
// This route sits outside every gate, so it can show before the age check.
// `router.replace` to a route a gate blocks is dropped without a word, so
// "Go to Discover" goes to the screen the gate allows: the age check before
// it is passed, Discover after (`/discover`; `/` is Watch), guests included.
export default function NotFound() {
  const ageCheckPassed = useDeviceStore((state) => state.ageCheckPassed);

  return (
    <Screen>
      <View className="flex-1 items-center justify-center px-8">
        <Heading className="text-center">This page isn&apos;t available</Heading>
        <Body className="mt-3 text-center">The link may be out of date.</Body>
        <Button
          label="Go to Discover"
          className="mt-8 self-stretch"
          onPress={() => router.replace(ageCheckPassed ? "/discover" : "/age-check")}
        />
      </View>
    </Screen>
  );
}
