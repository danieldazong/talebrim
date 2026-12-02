import { FlatList, Pressable, Text, View } from "react-native";

import { StoryCoverCard, STORY_COVER_CARD_WIDTH } from "@/components/discover/story-cover-card";
import { OFFLINE_TITLE, TRY_AGAIN_LABEL } from "@/constants/copy";
import { resolveCoverUrl } from "@/lib/covers";
import { layout } from "@/theme";
import type { CarouselBookRow } from "@/types/catalog";

const CARD_GAP = 12;
const ITEM_LENGTH = STORY_COVER_CARD_WIDTH + CARD_GAP;

type CarouselSectionProps = {
  title: string;
  books: CarouselBookRow[];
  /** This carousel's own query is still in flight — renders row skeletons, never a blank/empty state (a pending query is not the same as a genuinely empty result). */
  isLoading?: boolean;
  /** This carousel's own query failed — renders an inline retry, distinct from a genuinely empty result. */
  isError?: boolean;
  /** No connection and nothing cached for this carousel: a paused query, not a failed one and not a loading one. */
  isOffline?: boolean;
  onRetry?: () => void;
  /** Live `app_settings.public_cdn_domain` — `null` while app settings are still loading defers cover resolution to the placeholder box. */
  publicCdnDomain: string | null;
  onPressBook: (id: string) => void;
  onPressSeeAll?: () => void;
  emptyLabel: string;
  /** Each card's title in Title Case, sliding sideways when it doesn't fit (see `StoryCoverCard`). */
  scrollingTitles?: boolean;
  /** A line under a card's title, by book id: why the story is on the rail ("Picked for You"). */
  captions?: ReadonlyMap<string, string>;
};

/**
 * One M3 carousel — "Picked for You" / "New Audio Releases" ("Trending Now"
 * when it has a metric to rank by: prompt 09 step 5). Virtualised with
 * `FlatList horizontal` per step 9; fixed card width means `getItemLayout` can
 * be exact instead of measured. Generic over any real ordering its caller
 * passes in.
 */
export function CarouselSection({
  title,
  books,
  isLoading = false,
  isError = false,
  isOffline = false,
  onRetry,
  publicCdnDomain,
  onPressBook,
  onPressSeeAll,
  emptyLabel,
  scrollingTitles = false,
  captions,
}: CarouselSectionProps) {
  return (
    <View className="gap-3">
      <View className="flex-row items-center justify-between px-4">
        <Text accessibilityRole="header" className="text-heading text-xl" maxFontSizeMultiplier={1.3}>
          {title}
        </Text>
        {onPressSeeAll ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`See all ${title}`}
            hitSlop={8}
            onPress={onPressSeeAll}
            style={{ minHeight: layout.minTouchTarget, justifyContent: "center" }}
          >
            {/* Teal, as the design draws it: a secondary accent (AGENTS.md
                § Design System). The owner lifted prompt 09's "no teal
                elsewhere" on 2026-09-25. */}
            <Text className="font-ui-medium text-teal text-sm" maxFontSizeMultiplier={1.3}>
              See all
            </Text>
          </Pressable>
        ) : null}
      </View>

      {isOffline ? (
        <View className="px-4" accessibilityLiveRegion="polite">
          <Text className="font-ui text-muted text-sm" maxFontSizeMultiplier={1.5}>
            {`${OFFLINE_TITLE} This section loads when you reconnect.`}
          </Text>
        </View>
      ) : isLoading ? (
        <View className="flex-row gap-3 px-4">
          {[0, 1, 2].map((key) => (
            <View
              key={key}
              className="aspect-[2/3] rounded-cover bg-surface"
              style={{ width: STORY_COVER_CARD_WIDTH }}
            />
          ))}
        </View>
      ) : isError ? (
        <View className="gap-3 px-4">
          <Text className="font-ui text-muted text-sm" maxFontSizeMultiplier={1.5}>
            We couldn&apos;t load this section.
          </Text>
          {onRetry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${TRY_AGAIN_LABEL} to load ${title}`}
              // The words are 20dp tall: 12dp each side makes the 44dp target.
              hitSlop={12}
              onPress={onRetry}
            >
              <Text className="font-ui-medium text-body text-sm" maxFontSizeMultiplier={1.3}>
                {TRY_AGAIN_LABEL}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : books.length === 0 ? (
        <View className="px-4">
          <Text className="font-ui text-muted text-sm" maxFontSizeMultiplier={1.5}>
            {emptyLabel}
          </Text>
        </View>
      ) : (
        <FlatList
          horizontal
          className="no-scrollbar"
          data={books}
          keyExtractor={(item, index) => item.id ?? `${title}-${index}`}
          renderItem={({ item }) => (
            <StoryCoverCard
              book={item}
              coverUrl={publicCdnDomain === null ? null : resolveCoverUrl(publicCdnDomain, item.cover_path)}
              onPress={onPressBook}
              scrollingTitle={scrollingTitles}
              caption={item.id ? captions?.get(item.id) : undefined}
            />
          )}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: CARD_GAP, paddingHorizontal: 16 }}
          initialNumToRender={4}
          getItemLayout={(_, index) => ({
            length: ITEM_LENGTH,
            offset: ITEM_LENGTH * index,
            index,
          })}
        />
      )}
    </View>
  );
}
