import { router, type ErrorBoundaryProps } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";

import { Body, Button, Heading, Screen } from "@/components/ui";
import { TRY_AGAIN_LABEL } from "@/constants/copy";
import { useDeviceStore } from "@/store/device-store";

/**
 * What a reader sees when a screen throws while it renders (prompt 26 step 6),
 * in place of a white React error screen. Exported as `ErrorBoundary` from
 * `app/_layout.tsx`, which is how Expo Router finds it.
 *
 * It replaces the whole layout, the providers and navigators with it, so it
 * uses none of them: `Screen` is the native safe-area view, and the status bar
 * is set again here, since the layout's own is gone. It shows no message, code
 * or stack: the console has them.
 *
 * "Try again" is the screen's one ember action. "Go to Discover" can navigate
 * only once the layout is back, so it asks for that first. Discover is
 * `/discover`: `/` is Watch since D16. Before the age check is passed, the
 * gate allows only the age check, so it goes there (the `device` store needs
 * no provider).
 */
export function ErrorFallback({ retry }: ErrorBoundaryProps) {
  return (
    <Screen>
      <StatusBar style="light" />
      <View className="flex-1 items-center justify-center px-8">
        <Heading className="text-center">Something went wrong</Heading>
        <Body className="mt-3 text-center">Talebrim couldn&apos;t show this screen.</Body>
        <Button label={TRY_AGAIN_LABEL} className="mt-8 self-stretch" onPress={() => void retry()} />
        <Button
          label="Go to Discover"
          variant="outlined"
          className="mt-3 self-stretch"
          onPress={() =>
            void retry().then(() =>
              router.replace(useDeviceStore.getState().ageCheckPassed ? "/discover" : "/age-check"),
            )
          }
        />
      </View>
    </Screen>
  );
}
