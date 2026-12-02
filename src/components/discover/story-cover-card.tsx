import { Pressable, Text, View } from "react-native";

import { Badge, Cover, MarqueeText } from "@/components/ui";
import { titleCase } from "@/lib/format";
import type { CarouselBookRow } from "@/types/catalog";

export const STORY_COVER_CARD_WIDTH = 128;

type StoryCoverCardProps = {
  book: CarouselBookRow;
  /** Resolved via `resolveCoverUrl()` against the live `public_cdn_domain` — never built inline here. */
  coverUrl: string | null;
  onPress: (id: string) => void;
  /** The title in Title Case, on one line that slides sideways when it doesn't fit ("New Audio Releases"). */
  scrollingTitle?: boolean;
  /** Why this story is here, under the title ("Picked for You": "Because you like Romance"). */
  caption?: string;
};

/**
 * Cover card used in every M3 carousel — AGENTS.md prompt 09 step 6.
 * 12dp cover radius, Inter title, teal headphone `Badge` when the book has
 * audio (`audio_count > 0`).
 */
export function StoryCoverCard({ book, coverUrl, onPress, scrollingTitle = false, caption }: StoryCoverCardProps) {
  const hasAudio = (book.audio_count ?? 0) > 0;
  const title = scrollingTitle ? titleCase(book.title ?? "Untitled") : (book.title ?? "Untitled");

  return (
    <Pressable
      accessibilityRole="button"
      // The teal headphone badge is part of this one element, so what it says
      // goes in the label: a listener has no other way to tell a narrated story.
      accessibilityLabel={`Open ${book.title ? title : "story"}${hasAudio ? ". Audio available" : ""}${caption ? `. ${caption}` : ""}`}
      onPress={() => book.id && onPress(book.id)}
      style={{ width: STORY_COVER_CARD_WIDTH }}
      className="gap-2"
    >
      <View>
        <Cover
          source={coverUrl === null ? null : { uri: coverUrl }}
          recyclingKey={book.id ?? undefined}
          width={STORY_COVER_CARD_WIDTH}
        />
        {hasAudio ? (
          <View style={{ position: "absolute", right: 6, bottom: 6 }}>
            <Badge icon="headset" />
          </View>
        ) : null}
      </View>
      {scrollingTitle ? (
        <MarqueeText className="font-ui-medium text-body text-sm" maxFontSizeMultiplier={1.3}>
          {title}
        </MarqueeText>
      ) : (
        <Text
          className="font-ui-medium text-body text-sm"
          numberOfLines={2}
          maxFontSizeMultiplier={1.3}
        >
          {title}
        </Text>
      )}
      {caption ? (
        // 13px: the app's size for a line this small (M11's footer). Two lines
        // at most, so a long story title in "Because you saved …" can't stretch the row.
        <Text
          className="font-ui text-muted -mt-1 text-[13px] leading-[18px]"
          numberOfLines={2}
          maxFontSizeMultiplier={1.3}
        >
          {caption}
        </Text>
      ) : null}
    </Pressable>
  );
}
