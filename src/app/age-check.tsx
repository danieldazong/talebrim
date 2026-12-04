import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CoverCollage } from "@/components/onboarding/cover-collage";
import { Body, Button, Heading, Screen } from "@/components/ui";
import { CONTENT_MAX_FONT_SCALE } from "@/constants/accessibility";
import { images } from "@/constants/images";
import { LEGAL_URLS } from "@/constants/legal";
import { useAnnounce } from "@/hooks/use-announce";
import { track } from "@/lib/analytics";
import { prepareFirstCard, releaseHeadStart } from "@/lib/feed/head-start";
import { useDeviceStore } from "@/store/device-store";

// The age check (D17; architecture § 15.3; design § 10.1, the [First launch]
// board): the first screen on a phone that hasn't passed it, in front of all
// content, and the one place the brand mark appears. One tap, never a date of
// birth. "I'm 18 or older" is kept on the phone (`device` store), and the
// gate in `app/_layout.tsx` then shows the tabs, on Watch. "I'm under 18" is
// never kept: the calm exit has no way in, and reopening the app asks again,
// so an adult who mis-tapped isn't locked out.

const COLLAGE_HEIGHT = 400;

/** The footnote's links: talebrim.com's pages (`LEGAL_URLS`), in `body`. Plain words while a URL is unset. */
function LegalLink({ label, url }: { label: string; url: string | null }) {
  if (url === null) return label;
  return (
    <Text accessibilityRole="link" className="text-body" onPress={() => Linking.openURL(url).catch(() => {})}>
      {label}
    </Text>
  );
}

export default function AgeCheck() {
  const [under18, setUnder18] = useState(false);
  if (under18) return <UnderAge />;
  return <Question onUnder18={() => setUnder18(true)} />;
}

function Question({ onUnder18 }: { onUnder18: () => void }) {
  const insets = useSafeAreaInsets();

  // A head start on the first card (D19; architecture § 4.1; design § 10.1):
  // episode 1 of the first series buffers while the check shows, so Watch
  // opens on a frame. Watch lets the hold go once it holds the pool itself.
  useEffect(() => {
    void prepareFirstCard();
  }, []);

  function pass() {
    track("age_check_passed", {});
    useDeviceStore.getState().passAgeCheck();
  }

  function fail() {
    track("age_check_failed", {});
    // Nothing plays behind the exit: the head start's hold goes.
    releaseHeadStart();
    onUnder18();
  }

  return (
    // The content grows to the screen: on a tall phone the buttons sit at the
    // bottom, and on a short one, or at a large text size, it scrolls rather
    // than losing a button.
    <ScrollView
      className="flex-1 bg-bg"
      contentContainerStyle={styles.content}
      bounces={false}
      showsVerticalScrollIndicator={false}
    >
      <CoverCollage height={COLLAGE_HEIGHT} logo={false} />

      <View className="flex-1 px-6 pt-1" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <Image source={images.logo} contentFit="contain" accessible={false} style={styles.mark} />

        <Text
          accessibilityRole="header"
          className="type-large-title font-ui-extrabold text-champagne mt-5"
          maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
        >
          Stories worth staying up for
        </Text>
        <Text className="type-body font-ui text-body/85 mt-3" maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}>
          Talebrim&apos;s series are made for adults. Are you 18 or older?
        </Text>

        <View className="min-h-8 flex-1" />

        <Button label="I'm 18 or older" onPress={pass} className="w-full" />
        <Button label="I'm under 18" variant="text" onPress={fail} className="mt-2 w-full" />

        <Text
          className="type-footnote font-ui text-muted mt-2.5 text-center"
          maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
        >
          By continuing you agree to the <LegalLink label="Terms of Use" url={LEGAL_URLS.terms} /> and{" "}
          <LegalLink label="Privacy Policy" url={LEGAL_URLS.privacy} />. Talebrim collects anonymous usage data to
          improve the app, which you can turn off in Profile.
        </Text>
      </View>
    </ScrollView>
  );
}

const UNDER_AGE_TITLE = "Talebrim is for adults";
const UNDER_AGE_LINE = "Talebrim's series are made for people 18 and older.";

/** "I'm under 18": a calm exit, with no button into the content. */
function UnderAge() {
  // The question is gone from under the focus: say what replaced it.
  useAnnounce(`${UNDER_AGE_TITLE}. ${UNDER_AGE_LINE}`);
  return (
    <Screen>
      <View className="flex-1 items-center justify-center px-8">
        <Heading className="text-center">{UNDER_AGE_TITLE}</Heading>
        <Body className="mt-3 text-center">{UNDER_AGE_LINE}</Body>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1 },
  // The board's mark: about 40 wide, decorative (192 × 172).
  mark: { width: 40, height: 36 },
});
