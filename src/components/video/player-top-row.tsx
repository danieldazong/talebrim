import { MenuView, type MenuAction, type NativeActionEvent } from "@expo/ui/community/menu";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { GlassControl, GlassSurface } from "@/components/ui/glass";
import { Icon } from "@/components/ui/icon";
import { OVER_VIDEO_MAX_FONT_SCALE } from "@/constants/accessibility";
import { usePressed } from "@/hooks/use-pressed";
import { colors, controlGlass } from "@/theme";

/** The capsule (the [Series player] board): 36 tall, 44 to touch, radius 18, 14 inside on the left and 10 on the right. */
const CAPSULE_HEIGHT = 36;
const CAPSULE_SLOP = (44 - CAPSULE_HEIGHT) / 2;
const CAPSULE_LEFT = 14;
const CAPSULE_RIGHT = 10;
const CHEVRON = 16;
const CHEVRON_GAP = 4;
/** The side cells are as wide as the right pair (44 + 8 + 44), so the capsule is centred. */
const SIDE = 44 + 8 + 44;

export type PlayerTopRowProps = {
  /** "Episode 7 of 66". */
  episodeLabel: string;
  onClose: () => void;
  /** The capsule: opens the Episodes sheet (`from: "title"`). */
  onEpisodes: () => void;
  captionsOn: boolean;
  onCaptions: () => void;
  /** More's actions, or null to draw no More (the menu's native module missing). */
  menu: MenuAction[] | null;
  onMenuAction: (id: string) => void;
  onMenuOpen: () => void;
  onMenuClose: () => void;
  /** The chapter card is up: the close button alone stays (D20, Part E, step 20). */
  closeOnly: boolean;
};

/**
 * The series player's top row (design § 10.3; D20's Part D, step 14): the
 * close button, the "Episode 7 of 66" capsule that opens the Episodes sheet,
 * the captions toggle (`teal` when on) and More, a native menu
 * (`@expo/ui`'s `MenuView`: speed, data saver, report a problem). Every word
 * sits on glass and stops at 1.5×.
 */
export function PlayerTopRow({
  episodeLabel,
  onClose,
  onEpisodes,
  captionsOn,
  onCaptions,
  menu,
  onMenuAction,
  onMenuOpen,
  onMenuClose,
  closeOnly,
}: PlayerTopRowProps) {
  return (
    <View style={styles.row} pointerEvents="box-none">
      <View style={styles.side} pointerEvents="box-none">
        <GlassControl icon="closeModal" label="Close" onPress={onClose} />
      </View>
      {closeOnly ? null : (
        <>
          <View style={styles.middle} pointerEvents="box-none">
            <Capsule label={episodeLabel} onPress={onEpisodes} />
          </View>
          <View style={[styles.side, styles.right]} pointerEvents="box-none">
            <GlassControl
              icon={captionsOn ? "captionsOn" : "captions"}
              iconColor={captionsOn ? colors.teal : colors.body}
              label="Captions"
              accessibilityState={{ selected: captionsOn }}
              onPress={onCaptions}
            />
            {menu !== null ? (
              <MenuView
                actions={menu}
                onPressAction={(event: NativeActionEvent) => onMenuAction(event.nativeEvent.event)}
                onOpenMenu={onMenuOpen}
                onCloseMenu={onMenuClose}
              >
                {/* The menu takes the tap; the control is its trigger and its label. */}
                <GlassControl icon="more" label="More" onPress={onMenuOpen} />
              </MenuView>
            ) : null}
          </View>
        </>
      )}
    </View>
  );
}

/** The glass capsule: the episode's place in the series, and the way to the episode list. */
function Capsule({ label, onPress }: { label: string; onPress: () => void }) {
  const { pressed, handlers } = usePressed();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. Opens the episode list`}
      hitSlop={{ top: CAPSULE_SLOP, bottom: CAPSULE_SLOP }}
      onPress={onPress}
      {...handlers}
      style={[styles.capsule, { opacity: pressed ? 0.85 : 1 }]}
    >
      <GlassSurface glass={controlGlass} radius={CAPSULE_HEIGHT / 2} blur clear />
      <Text
        className="type-subheadline font-ui-semibold text-body tabular-nums"
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
        style={styles.capsuleText}
      >
        {label}
      </Text>
      <Icon name="openEpisodes" size={CHEVRON} color={colors.body} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", height: 44 },
  side: { width: SIDE, flexDirection: "row", alignItems: "center", gap: 8 },
  right: { justifyContent: "flex-end" },
  middle: { flex: 1, alignItems: "center" },
  capsule: {
    maxWidth: "100%",
    height: CAPSULE_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: CAPSULE_LEFT,
    paddingRight: CAPSULE_RIGHT,
    gap: CHEVRON_GAP,
  },
  capsuleText: { flexShrink: 1 },
});
