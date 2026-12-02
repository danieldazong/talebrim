import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { Button, Chip, Screen } from "@/components/ui";
import { GENRES, type Genre } from "@/data/genres";
import { track } from "@/lib/analytics";
import { sameGenres } from "@/lib/onboarding";
import { useOnboardingStore } from "@/store/onboarding-store";
import { colors, layout } from "@/theme";

// Your genres — the genres behind "Picked for You", changed after M2 (the
// owner's recommendation, 2026-10-08). M2 is write-once and never shows again,
// so a reader who skipped it, or whose taste moved, had no way to say so. No
// frame: built from Support's header and M2's chips, for design review. A
// pushed route over the tab shell (no tab bar, no mini player), opened from
// Profile's "Your genres" row and Discover's invitation. "Save" is the
// screen's one ember action.
//
// The picks go to the `onboarding` slice, as M2's do; `useOnboardingSync()`
// then copies them to the account, so they follow the reader to a new phone.

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/");
}

export default function YourGenresRoute() {
  const params = useLocalSearchParams<{ from?: string }>();
  const from = params.from === "discover" ? "discover" : "profile";
  const [saved] = useState<readonly Genre[]>(() => useOnboardingStore.getState().selectedGenres);
  const [selected, setSelected] = useState<ReadonlySet<Genre>>(() => new Set(saved));

  function toggle(value: Genre) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(value)) next.delete(value);
      else next.add(value);
      return next;
    });
  }

  // In the dashboard's order, whatever order they were tapped in.
  const chosen = GENRES.map((genre) => genre.value).filter((value) => selected.has(value));
  const changed = !sameGenres(saved, chosen);

  function save() {
    useOnboardingStore.getState().completeOnboarding(chosen);
    track("genres_saved", { genres: chosen, from });
    goBack();
  }

  return (
    <Screen>
      <View className="flex-row items-center pb-2 pl-1.5 pr-4 pt-2">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={goBack}
          // No className beside a `style` function (AGENTS.md § Style Exception Rules).
          style={({ pressed }) => [styles.back, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.body} />
        </Pressable>
        <Text accessibilityRole="header" className="text-heading ml-1 text-2xl leading-8" maxFontSizeMultiplier={1.3}>
          Your genres
        </Text>
      </View>

      <ScrollView className="no-scrollbar" contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text className="font-ui text-muted text-[15px] leading-[22px]" maxFontSizeMultiplier={1.5}>
          Pick the genres you love. Talebrim uses them, and what you read and save, to choose stories for you.
        </Text>

        <View accessibilityLabel="Genre selection" className="mt-6 flex-row flex-wrap gap-x-3">
          {GENRES.map((genre) => (
            // 44dp to tap, around the 36dp chip, as on M2.
            <View key={genre.value} className="min-h-11 justify-center">
              <Chip label={genre.label} selected={selected.has(genre.value)} onPress={() => toggle(genre.value)} />
            </View>
          ))}
        </View>

        <Button
          label="Save"
          disabled={!changed}
          accessibilityHint={changed ? undefined : "Pick or remove a genre first."}
          onPress={save}
          className="mt-8 h-12"
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  back: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: 8,
    paddingBottom: 32,
  },
});
