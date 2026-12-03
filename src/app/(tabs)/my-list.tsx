import { useBottomTabBarHeight } from "expo-router/tabs";
import { View } from "react-native";

import { Screen, StateScreen } from "@/components/ui";

// TODO(my-list): D22 builds Saved here, the series on My List (design § 10.11).
// TODO(progress): D21 builds History, the series watched.
export default function MyList() {
  const tabBarHeight = useBottomTabBarHeight();
  return (
    // `edges=["top"]` only: the tab bar carries its own bottom inset.
    <Screen edges={["top"]}>
      <View style={{ flex: 1, paddingBottom: tabBarHeight }}>
        <StateScreen icon="myList" title="My List" line="Not built yet." />
      </View>
    </Screen>
  );
}
