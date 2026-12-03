import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { CONTENT_MAX_FONT_SCALE } from "@/constants/accessibility";
import type { IconName } from "@/constants/icons";
import { useIncreaseContrast } from "@/hooks/use-increase-contrast";
import { colors } from "@/theme";

type StateScreenProps = {
  /** The state's symbol, from `ICONS`. */
  icon: IconName;
  /** One Headline: what happened, or what the screen is. */
  title: string;
  /** One Subheadline line: why, or what to do. */
  line: string;
  /** At most one action, a secondary button by default. */
  action?: { label: string; onPress: () => void; variant?: "primary" | "secondary" | "outlined" };
};

/**
 * A screen's empty, error or offline state (design § 9): a 34pt symbol in
 * `muted`, a Headline title, one Subheadline line and at most one action,
 * centred in the space it is given. The text follows the system text size to
 * 200% (design § 4.3). With Increase Contrast on, the line is `body` at 80%
 * rather than `muted` (design § 3.3).
 *
 * A polite live region, so TalkBack says a state that replaces the content.
 * It is Android's only (AGENTS.md § Accessibility); VoiceOver hears it on focus.
 */
export function StateScreen({ icon, title, line, action }: StateScreenProps) {
  const contrast = useIncreaseContrast();

  return (
    <View className="flex-1 items-center justify-center px-8" accessibilityLiveRegion="polite">
      <Icon name={icon} size={34} color={colors.muted} />
      <Text
        className="type-headline font-ui-semibold text-body mt-4 text-center"
        maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
      >
        {title}
      </Text>
      <Text
        className={`type-subheadline font-ui mt-1 text-center ${contrast ? "text-body/80" : "text-muted"}`}
        maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
      >
        {line}
      </Text>
      {action ? (
        <Button
          label={action.label}
          variant={action.variant ?? "secondary"}
          onPress={action.onPress}
          className="mt-6"
        />
      ) : null}
    </View>
  );
}
