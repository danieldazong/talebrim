import { useBottomTabBarHeight } from "expo-router/tabs";
import { View } from "react-native";

import { Screen, StateScreen } from "@/components/ui";

// TODO(watch): D19 builds the Watch feed here (design § 10.2). Watch is the
// first tab and the one the app opens on (architecture § 3.1).
export default function Watch() {
  const tabBarHeight = useBottomTabBarHeight();
  return (
    // `edges=["top"]` only: the tab bar carries its own bottom inset.
    <Screen edges={["top"]}>
      <View style={{ flex: 1, paddingBottom: tabBarHeight }}>
        <StateScreen icon="watch" title="Watch" line="Not built yet." />
      </View>
    </Screen>
  );
}
