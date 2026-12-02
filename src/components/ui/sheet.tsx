import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type SheetProps = {
  /** Tapping the scrim, or VoiceOver's escape gesture. Android back closes the route itself. */
  onClose: () => void;
  /**
   * Lets the content scroll inside the sheet when it is taller than the
   * screen leaves room for (a small phone, large text), instead of running
   * off the top and cutting off the first thing on it. M5a, which holds a
   * cover, a headline, three benefits and four buttons, turns it on. Off by
   * default: the alerts sheet has room at every text size.
   */
  scrollable?: boolean;
  children: React.ReactNode;
};

/** Scrim kept above a tall sheet, so there is always something to tap to close it. */
const SCRIM_GAP = 24;

/**
 * A sheet route's frame: the scrim, and the `raised` sheet at the bottom,
 * above the home indicator. M5a's and the alerts sheet's, each a
 * `transparentModal` route over whatever opened it (`app/_layout.tsx`).
 *
 * The sheet is modal to VoiceOver (`accessibilityViewIsModal`), which also
 * lets the two-finger escape gesture close it. On Android,
 * `react-native-screens` hides the screens beneath a translucent one from
 * TalkBack (`ScreenStack.updateA11yForVisibleScreens`).
 */
export function Sheet({ onClose, scrollable = false, children }: SheetProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <View className="flex-1 justify-end">
      <Pressable
        accessibilityRole="button"
        // Not "Close": the alerts sheet's unavailable state has a button of that
        // name, and two controls of one name can't be told apart.
        accessibilityLabel="Dismiss"
        onPress={onClose}
        className="absolute bottom-0 left-0 right-0 top-0 bg-bg/70"
      />
      <View
        accessibilityViewIsModal
        onAccessibilityEscape={onClose}
        className="items-center rounded-t-card bg-raised px-6 pt-8"
        style={{
          paddingBottom: insets.bottom + 16,
          ...(scrollable ? { maxHeight: height - insets.top - SCRIM_GAP } : null),
        }}
      >
        {scrollable ? (
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {children}
          </ScrollView>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Shrinks to the sheet's own maximum height, and takes only the content's
  // when that fits.
  scroll: { alignSelf: "stretch", flexShrink: 1 },
  content: { alignItems: "center" },
});
