import { Linking, Platform, View } from "react-native";

import { Body, Button, Heading, Screen } from "@/components/ui";

/**
 * Where "Update" leads. Google Play's page needs only the package name. The
 * App Store's needs the app's id, which exists once D34 makes the app record,
 * so on iOS the button waits for it.
 */
// TODO(store-link): D34 adds the App Store link (https://apps.apple.com/app/id<the app's id>).
const STORE_URL: string | null = Platform.OS === "android" ? "https://play.google.com/store/apps/details?id=com.talebrim.app" : null;

/**
 * A build below `reader_config()`'s minimum supported version (D17;
 * architecture § 9.2). `RootNavigator` draws it in place of every screen; it
 * goes when the minimum does. The check fails open (`isBelowMinimum()`), so
 * no setting, offline or an unreadable value never shows it.
 */
export function UpdateRequired() {
  return (
    <Screen>
      <View className="flex-1 items-center justify-center px-8">
        <Heading className="text-center">Update Talebrim</Heading>
        <Body className="mt-3 text-center">
          This version of Talebrim is no longer supported. Update the app to keep watching.
        </Body>
        {STORE_URL === null ? null : (
          <Button
            label="Update"
            className="mt-8 self-stretch"
            onPress={() => {
              Linking.openURL(STORE_URL).catch(() => {});
            }}
          />
        )}
      </View>
    </Screen>
  );
}
