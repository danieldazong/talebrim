import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { CountdownRing } from "@/components/series/countdown-ring";
import { Button } from "@/components/ui/button";
import { Cover } from "@/components/ui/cover";
import { GlassControl, GlassSurface } from "@/components/ui/glass";
import { OVER_VIDEO_MAX_FONT_SCALE } from "@/constants/accessibility";
import { useIsForeground } from "@/hooks/use-is-foreground";
import { useIsOnline } from "@/hooks/use-is-online";
import { usePressed } from "@/hooks/use-pressed";
import { useReduceMotionEnabled } from "@/hooks/use-reduce-motion-enabled";
import { useScreenReaderEnabled } from "@/hooks/use-screen-reader-enabled";
import { NO_SIGNALS, reasonText } from "@/lib/feed/rank";
import { titleCase } from "@/lib/format";
import { posterUrl } from "@/lib/posters";
import { readerConfigOptions } from "@/lib/queries/config";
import { seriesListOptions } from "@/lib/queries/series";
import { afterEpisode, COUNTDOWN_MS, countdownAt, endCardPicks, type Countdown } from "@/lib/video/rules";
import { colors, controlGlass } from "@/theme";
import type { EpisodeRow, SeriesRow } from "@/types/series";

// The chapter card (architecture § 7.5; design § 6.1, § 10.4; the [Chapter
// card] board; D20's Part E): what follows an episode's last frame, in the
// series player and on Watch. The frame dims to 72% `bg`; a column names the
// series and the next episode, with the countdown ring, "Next episode in 2"
// and "Stay here"; or Replay and Next; or the lock before a locked episode;
// or, at the series' end, the end card with two picks.

/** The last frame dims to `bg` at 72% (the board), over `fade` (design § 6). */
const DIM = `${colors.bg}B8`;
const FADE_MS = 250;
/** The column: 24 from each side, its top at 300 of 852 (*proposed*). */
const GUTTER = 24;
const TOP_FRACTION = 300 / 852;
/** The waiting state's capsules: 44 tall, 12 apart (*proposed*). */
const CAPSULE = 44;
const CAPSULE_GAP = 12;
/** The end card's picks: 2:3 posters 120 wide, 16 apart (*proposed*). */
const PICK_WIDTH = 120;
const PICK_GAP = 16;
/** The countdown's first number. */
const COUNTDOWN_START = COUNTDOWN_MS / 1000;

const NO_SERIES: SeriesRow[] = [];

export type ChapterCardProps = {
  series: SeriesRow;
  /** The next live episode, or null at the series' end. */
  next: EpisodeRow | null;
  /** The next episode isn't open to this viewer. */
  nextLocked: boolean;
  /** The "Autoplay next" setting. */
  autoplay: boolean;
  /** Replay and Next in the ring's place: after "Stay here", or Watch after an auto-advance. */
  waiting: boolean;
  /** The card's screen is focused (its own focus hook). */
  focused: boolean;
  /** The card's room: its column starts 300 of 852 of it down. */
  height: number;
  /** In the player the end card has "Back to Watch"; Watch's leaves it out. */
  inPlayer: boolean;
  /** The series is on My List: the end card's My List control isn't drawn. */
  saved: boolean;
  /** The ring: at 0, or tapped. The caller plays the next episode and sends `autoplay_next`. */
  onPlayNext: () => void;
  /** The waiting state's "Play episode 8". */
  onNext: () => void;
  /** "Stay here": the caller sends `autoplay_next { cancelled }` and sets `waiting`. */
  onStay: () => void;
  onReplay: () => void;
  /** The lock moment, before a locked episode: once as the card appears, and at a tap on the lock. */
  onLock: () => void;
  /** A pick on the end card: the series player at its episode 1, `from: "end_card"`. */
  onPick: (series: SeriesRow) => void;
  onMyList: () => void;
  onBackToWatch?: () => void;
};

/**
 * The chapter card. The countdown runs only while its screen is focused, the
 * app is in front, no screen reader is on and the app is online; a sheet
 * opening or the app leaving stops it, and focus returning starts it again
 * from 3. Under Reduce Motion the arc doesn't move and the number counts down
 * alone. With a screen reader on the card waits: the ring and "Stay here",
 * with no "Next episode in" line.
 */
export function ChapterCard({
  series,
  next,
  nextLocked,
  autoplay,
  waiting,
  focused,
  height,
  inPlayer,
  saved,
  onPlayNext,
  onNext,
  onStay,
  onReplay,
  onLock,
  onPick,
  onMyList,
  onBackToWatch,
}: ChapterCardProps) {
  const reduceMotion = useReduceMotionEnabled();
  const screenReader = useScreenReaderEnabled();
  const foreground = useIsForeground();
  const online = useIsOnline();
  const title = titleCase(series.title ?? "");
  const mode = afterEpisode({ next, nextLocked, autoplay, releaseStatus: series.release_status });

  // The latest callbacks for the timers below, which outlive a render.
  const latest = useRef({ onPlayNext, onLock });
  useEffect(() => {
    latest.current = { onPlayNext, onLock };
  });

  // The dim, faded in once (at once under Reduce Motion).
  const dim = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    dim.set(reduceMotion ? 1 : withTiming(1, { duration: FADE_MS }));
  }, [dim, reduceMotion]);
  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.get() }));

  // The countdown: one timer per second, from `countdownAt()`'s reading, never a timer per frame.
  const counting = mode === "countdown" && !waiting && focused && foreground && !screenReader && online;
  const [countdown, setCountdown] = useState<Countdown | null>(null);
  // Stopped: the number starts over at 3 next time (adjusted during the render, never in an effect).
  if (!counting && countdown !== null) setCountdown(null);
  useEffect(() => {
    if (!counting) return;
    const started = Date.now();
    let timer: ReturnType<typeof setTimeout> | null = null;
    const tick = () => {
      const reading = countdownAt(started, Date.now());
      setCountdown(reading);
      if (reading.number === 0) {
        latest.current.onPlayNext();
        return;
      }
      if (reading.changesAt !== null) timer = setTimeout(tick, Math.max(0, reading.changesAt - Date.now()));
    };
    const first = countdownAt(started, started);
    timer = setTimeout(tick, first.changesAt === null ? 0 : Math.max(0, first.changesAt - started));
    return () => {
      if (timer !== null) clearTimeout(timer);
    };
  }, [counting]);

  // Before a locked episode, the lock moment runs as the card appears (step 23).
  useEffect(() => {
    if (mode === "locked") latest.current.onLock();
  }, [mode]);

  // The end card's picks: the published series ranked with this one finished (`endCardPicks()` reads the clock).
  const atEnd = mode === "end_complete" || mode === "end_ongoing";
  const list = useQuery(seriesListOptions()).data ?? NO_SERIES;
  const config = useQuery(readerConfigOptions()).data ?? null;
  const picks = useMemo(() => (atEnd ? endCardPicks(list, NO_SIGNALS, series.id) : []), [atEnd, list, series.id]);

  const number = next?.number ?? null;
  const top = Math.round(height * TOP_FRACTION);

  return (
    <View style={styles.card}>
      <Animated.View style={[styles.dim, dimStyle]} />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.column, { paddingTop: top }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {atEnd ? (
          <>
            <Text
              className="type-title-1 font-title-bold text-champagne text-center"
              maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
            >
              {`You've finished ${title}`}
            </Text>
            {mode === "end_ongoing" ? (
              <>
                <Text className="type-subheadline font-ui text-body mt-2 text-center" maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
                  New episodes are coming
                </Text>
                {!saved ? (
                  <View style={styles.myList}>
                    {/* TODO(my-list): D22 adds the series to My List here, and fills the disc teal. */}
                    <GlassControl icon="addToMyList" label={`Add ${title} to My List`} size={52} onPress={onMyList} />
                  </View>
                ) : null}
              </>
            ) : null}
            {picks.length > 0 ? (
              <View style={styles.picks}>
                {picks.map(({ series: pick, reason }) => (
                  <Pick
                    key={pick.id}
                    title={titleCase(pick.title ?? "")}
                    reason={reason === null ? null : reasonText(reason)}
                    posterUri={posterUrl(config?.poster_cdn_domain ?? null, pick.poster_path)}
                    onPress={() => onPick(pick)}
                  />
                ))}
              </View>
            ) : null}
            {inPlayer && onBackToWatch ? (
              <Button label="Back to Watch" variant="outlined" onPress={onBackToWatch} className="mt-8" />
            ) : null}
          </>
        ) : (
          <>
            <Text className="type-subheadline font-ui text-body/85 text-center" maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
              {title}
            </Text>
            <Text
              className="type-display font-ui-extrabold text-champagne tabular-nums mt-1.5 text-center"
              maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
            >
              {`Episode ${number}`}
            </Text>
            <View style={styles.ring}>
              {mode === "locked" ? (
                <CountdownRing running={false} label={`Unlock episode ${number}`} icon="locked" onPress={onLock} />
              ) : mode === "waiting" || waiting ? (
                <View style={styles.capsules}>
                  <GlassCapsule label="Replay" onPress={onReplay} />
                  <GlassCapsule label={`Play episode ${number}`} onPress={onNext} />
                </View>
              ) : (
                <CountdownRing running={counting} label={`Play episode ${number} now`} icon="play" onPress={onPlayNext} />
              )}
            </View>
            {mode === "countdown" && !waiting ? (
              <>
                {!screenReader ? (
                  <Text
                    className="type-subheadline font-ui text-body tabular-nums mt-3.5 text-center"
                    maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
                  >
                    {`Next episode in ${countdown?.number ?? COUNTDOWN_START}`}
                  </Text>
                ) : null}
                <Button label="Stay here" variant="text" onPress={onStay} className="mt-5" />
              </>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** A glass capsule button, 44 tall: the waiting state's "Replay" and "Play episode 8" (*proposed*). */
function GlassCapsule({ label, onPress }: { label: string; onPress: () => void }) {
  const { pressed, handlers } = usePressed();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      {...handlers}
      style={[styles.capsule, { opacity: pressed ? 0.85 : 1 }]}
    >
      <GlassSurface glass={controlGlass} radius={CAPSULE / 2} blur clear />
      <Text className="type-headline font-ui-semibold text-body" maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
        {label}
      </Text>
    </Pressable>
  );
}

/** One of the end card's two Picked for You posters, with its title and reason. */
function Pick({
  title,
  reason,
  posterUri,
  onPress,
}: {
  title: string;
  reason: string | null;
  posterUri: string | null;
  onPress: () => void;
}) {
  const { pressed, handlers } = usePressed();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Watch ${title}`}
      accessibilityHint={reason ?? undefined}
      onPress={onPress}
      {...handlers}
      style={[styles.pick, { opacity: pressed ? 0.85 : 1 }]}
    >
      <Cover source={posterUri === null ? null : { uri: posterUri }} width={PICK_WIDTH} />
      <Text className="type-footnote font-ui-medium text-body mt-2" numberOfLines={2} maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
        {title}
      </Text>
      {reason !== null ? (
        <Text className="type-caption font-ui text-body/85 mt-0.5" numberOfLines={2} maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}>
          {reason}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: StyleSheet.absoluteFill,
  dim: { ...StyleSheet.absoluteFill, backgroundColor: DIM },
  scroll: { flex: 1 },
  column: { paddingHorizontal: GUTTER, paddingBottom: GUTTER, alignItems: "center" },
  ring: { marginTop: 40, alignItems: "center" },
  capsules: { flexDirection: "row", gap: CAPSULE_GAP },
  capsule: { height: CAPSULE, paddingHorizontal: 20, alignItems: "center", justifyContent: "center" },
  myList: { marginTop: 16 },
  picks: { marginTop: 32, flexDirection: "row", gap: PICK_GAP, justifyContent: "center" },
  pick: { width: PICK_WIDTH },
});
