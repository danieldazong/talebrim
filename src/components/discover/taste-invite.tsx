import { Text, View } from "react-native";

import { Button } from "@/components/ui";

/**
 * Where "Picked for You" would be, for a reader we know nothing about yet (no
 * genres picked, nothing saved or started): it asks instead of guessing, and
 * never calls a list of the newest stories "picked for you". Gone as soon as
 * there is anything to go on. No frame draws it: for design review. A `surface`
 * card with a teal outlined button, so the hero's `Read or Listen` stays the
 * screen's one ember action.
 */
export function TasteInvite({ onChoose }: { onChoose: () => void }) {
  return (
    <View className="mx-4 gap-3 rounded-card bg-surface p-4">
      <View>
        <Text accessibilityRole="header" className="text-heading text-lg leading-7" maxFontSizeMultiplier={1.3}>
          Tell us what you like
        </Text>
        <Text className="font-ui text-muted text-sm leading-5" maxFontSizeMultiplier={1.5}>
          Pick your favourite genres and we&apos;ll choose stories for you.
        </Text>
      </View>
      <Button
        label="Choose genres"
        variant="accent"
        className="self-start"
        accessibilityLabel="Choose genres. Opens your genres."
        onPress={onChoose}
      />
    </View>
  );
}
