import { useBottomTabBarHeight } from "expo-router/tabs";
import { View } from "react-native";

import { Screen, StateScreen } from "@/components/ui";

// TODO(discover): D24 builds Discover here (design § 10.10).
export default function Discover() {
  const tabBarHeight = useBottomTabBarHeight();
  return (
    // `edges=["top"]` only: the tab bar carries its own bottom inset.
    <Screen edges={["top"]}>
      <View style={{ flex: 1, paddingBottom: tabBarHeight }}>
        <StateScreen icon="discover" title="Discover" line="Not built yet." />
      </View>
    </Screen>
  );
}
