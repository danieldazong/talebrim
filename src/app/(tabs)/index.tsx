import { useQuery } from "@tanstack/react-query";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useBottomTabBarHeight } from "expo-router/tabs";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Share,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassControl } from "@/components/ui/glass";
import { StateScreen } from "@/components/ui/state-screen";
import type { HeartBurst } from "@/components/video/double-tap-heart";
import { FeedCardView, type FeedCardActions } from "@/components/video/feed-card";
import { useEpisodeEvents } from "@/hooks/use-episode-events";
import { useEpisodeLike, useLikedEpisodes, type LikedEpisodes } from "@/hooks/use-episode-like";
import { useFeed } from "@/hooks/use-feed";
import { useIsOnline } from "@/hooks/use-is-online";
import { usePlayWhenFocused } from "@/hooks/use-play-when-focused";
import { usePlayerPool } from "@/hooks/use-player-pool";
import { track } from "@/lib/analytics";
import type { FeedCard } from "@/lib/feed/cards";
import { releaseHeadStart } from "@/lib/feed/head-start";
import { poolItemFor } from "@/lib/feed/playback";
import { reasonWord } from "@/lib/feed/rank";
import { titleCase } from "@/lib/format";
import { lightTick } from "@/lib/haptics";
import { posterUrl } from "@/lib/posters";
import { readerConfigOptions } from "@/lib/queries/config";
import { refreshCurrent, replayCurrent, seekCurrent, setPlaybackRate, showItems, type PoolSnapshot } from "@/lib/video/pool";
import { needsFreshUrl } from "@/lib/video/rules";
import { getPlayback, peekPlayback, prefetchPlayback, type Playback } from "@/lib/video/tokens";
import { usePlayerSettingsStore } from "@/store/player-settings-store";
import { colors, videoScrimTop } from "@/theme";
import { parseSeriesTags, type ReaderConfig } from "@/types/series";

// The Watch feed (architecture § 3.1, § 7.2, § 7.3, § 12.1; design § 10.2;
// D19): the first tab, and the one the app opens on. One series per card,
// its episode 1 playing edge to edge; a swipe up is the next series. The
// pool's three players follow the card on screen and its neighbours.

/** `playback`'s answer for an episode, or the call's failure: the one-card failure state. */
type PlaybackEntry = Playback | "failed";

/** The header's controls sit this far under the status area (the board: Search at 53 under a 47 status area). */
const HEADER_TOP = 6;
/** URLs are asked for this many cards past the one on screen, once it has started (§ 7.3). */
const PREFETCH_CARDS = 5;
/** The viewer's own choice, past the pool's: the speed while a finger holds the picture. */
const HOLD_RATE = 2;

/** The answers kept, less the failures. */
function withoutFailures(previous: Record<string, PlaybackEntry>): Record<string, PlaybackEntry> {
  const kept = Object.entries(previous).filter(([, entry]) => entry !== "failed");
  return kept.length === Object.keys(previous).length ? previous : Object.fromEntries(kept);
}

export default function Watch() {
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const [active, setActive] = useState(0);
  const feed = useFeed(active);
  const { cards } = feed;
  const snapshot = usePlayerPool();
  // The pool's player on screen, whichever item it holds: a new one means the
  // pool opened again (a sign-out released it from under this tab), and the
  // items and the wish to play are told to it again.
  const poolPlayer = snapshot.players.current;
  // After `usePlayerPool()` has taken its hold: the head start's hold can go (Part B, step 4).
  useEffect(() => {
    releaseHeadStart();
  }, []);
  const isOnline = useIsOnline();
  const config = useQuery(readerConfigOptions()).data ?? null;
  const pictureInPicture = usePlayerSettingsStore((state) => state.pictureInPicture);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [playback, setPlayback] = useState<Record<string, PlaybackEntry>>({});
  const listRef = useRef<FlatList<FeedCard>>(null);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  const episodeIds = useMemo(() => cards.map((card) => card.episode.id), [cards]);
  const likes = useLikedEpisodes(episodeIds);

  // What is known of each card's playback: the answers asked for here, and
  // those already in memory (the head start's, an earlier visit's), read as
  // the cards arrive so the pool never unloads a card while a call resolves.
  const known = useMemo(() => {
    const map: Record<string, PlaybackEntry> = {};
    for (const id of episodeIds) {
      const entry = playback[id] ?? peekPlayback(id);
      if (entry !== undefined && entry !== null) map[id] = entry;
    }
    return map;
  }, [episodeIds, playback]);

  const items = useMemo(
    () =>
      cards.map((card) => {
        const entry = known[card.episode.id];
        return entry === undefined || entry === "failed" ? null : poolItemFor(entry);
      }),
    [cards, known],
  );

  useEffect(() => {
    showItems(items, active);
  }, [items, active, poolPlayer]);

  // The card on screen and its neighbours (the pool's three) are asked for
  // once each (an answer already in memory comes back at once, with no
  // request), and again when their URL nears its expiry; a call that fails
  // marks its cards, until Try again or the connection's return.
  useEffect(() => {
    const now = Date.now();
    const wanted = [active - 1, active, active + 1]
      .map((index) => cards[index]?.episode.id)
      .filter((id): id is string => {
        if (id === undefined) return false;
        const entry = playback[id];
        if (entry === undefined) return true;
        if (entry === "failed" || entry.urls === null) return false;
        return needsFreshUrl(entry.urls.expiresAt, now);
      });
    if (wanted.length === 0) return;
    getPlayback(wanted).then(
      (answers) => {
        if (!mounted.current) return;
        setPlayback((previous) => {
          const next = { ...previous };
          for (const answer of answers) next[answer.episodeId] = answer;
          return next;
        });
      },
      () => {
        if (!mounted.current) return;
        setPlayback((previous) => {
          const next = { ...previous };
          for (const id of wanted) next[id] ??= "failed";
          return next;
        });
      },
    );
  }, [active, cards, playback]);

  // The connection's return clears the failures, so the cards ask again. These
  // two adjustments happen during the render that brings the change (React's
  // "adjusting state when a prop changes"), never in an effect.
  const [wasOnline, setWasOnline] = useState(isOnline);
  if (wasOnline !== isOnline) {
    setWasOnline(isOnline);
    if (isOnline) setPlayback(withoutFailures);
  }
  // A series that left the catalogue can shorten the list under the viewer.
  if (active > 0 && active >= cards.length) setActive(Math.max(0, cards.length - 1));

  const activeCard = cards[active] ?? null;
  const activeEntry = activeCard === null ? undefined : known[activeCard.episode.id];
  const activeAnswer =
    activeEntry === undefined || activeEntry === "failed" || activeEntry.urls === null ? null : activeEntry;
  const currentPlayer =
    activeCard !== null && snapshot.keys.current === activeCard.episode.id ? snapshot.players.current : null;
  // TODO(auto-advance): D20 plays on to the next episode here when "Autoplay
  // next" is on; the feed stops on the last frame, and a tap replays (§ 7.7).
  const onPlayToEnd = useCallback(() => setEnded(true), []);
  // Once the card on screen has started, the URLs of the next five are fetched ahead (§ 7.3).
  const onStarted = useCallback(() => {
    prefetchPlayback(cards.slice(active + 1, active + 1 + PREFETCH_CARDS).map((card) => card.episode.id));
  }, [cards, active]);
  useEpisodeEvents(currentPlayer, activeCard, activeAnswer?.status ?? null, { onStarted, onPlayToEnd });

  const wantsToPlay = !paused && !ended && isOnline && activeAnswer !== null;
  const focused = usePlayWhenFocused(wantsToPlay, poolPlayer);

  // `feed_card_viewed`, once per card per visit (Part F).
  const viewed = useRef(new Set<string>());
  useEffect(() => {
    if (!focused) {
      viewed.current.clear();
      return;
    }
    if (activeCard === null || viewed.current.has(activeCard.series.id)) return;
    viewed.current.add(activeCard.series.id);
    track("feed_card_viewed", {
      series_id: activeCard.series.id,
      position: active,
      reason: reasonWord(activeCard.reason),
    });
  }, [active, activeCard, focused]);

  const goTo = useCallback(
    (index: number) => {
      if (index < 0 || index >= cards.length || index === active) return;
      listRef.current?.scrollToIndex({ index, animated: true });
      setActive(index);
      setPaused(false);
      setEnded(false);
    },
    [cards.length, active],
  );

  /** The swipe has settled: the card it landed on is the one on screen. */
  const settle = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>, exactOnly: boolean) => {
      if (height <= 0) return;
      const offset = event.nativeEvent.contentOffset.y;
      const index = Math.round(offset / height);
      // A drag that ends between two cards snaps on, and its momentum end reports the landing.
      if (exactOnly && Math.abs(offset - index * height) > 1) return;
      const next = Math.max(0, Math.min(cards.length - 1, index));
      if (next === active) return;
      setActive(next);
      setPaused(false);
      setEnded(false);
    },
    [height, cards.length, active],
  );

  const onPlayPause = useCallback(() => {
    if (ended) {
      setEnded(false);
      setPaused(false);
      replayCurrent();
      return;
    }
    setPaused((value) => !value);
  }, [ended]);

  const onHoldStart = useCallback(() => {
    setPlaybackRate(HOLD_RATE);
    lightTick();
  }, []);
  const onHoldEnd = useCallback(() => setPlaybackRate(1), []);

  const onRetry = useCallback(
    (episodeId: string, isActiveCard: boolean) => {
      if (isActiveCard && snapshot.failed) refreshCurrent();
      setPlayback((previous) => {
        if (!(episodeId in previous)) return previous;
        const { [episodeId]: _dropped, ...rest } = previous;
        return rest;
      });
    },
    [snapshot.failed],
  );

  const onShare = useCallback((card: FeedCard) => {
    track("share_tapped", { series_id: card.series.id });
    // TODO(store-link): D34 adds the listing's link once the stores have one (Part E, step 5).
    Share.share({ message: `${titleCase(card.series.title ?? "")} on Talebrim` }).catch(() => undefined);
  }, []);

  const shared: Shared = {
    active,
    height,
    tabBarHeight,
    snapshot,
    known,
    config,
    likes,
    paused,
    ended,
    pictureInPicture,
    onPlayPause,
    onHoldStart,
    onHoldEnd,
    onRetry,
    onShare,
    onNext: () => goTo(active + 1),
    onPrevious: () => goTo(active - 1),
  };

  const state = !isOnline ? "offline" : feed.status === "error" ? "failed" : feed.status === "empty" ? "empty" : null;

  return (
    <View style={styles.screen} onLayout={(event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height)}>
      {height > 0 && cards.length > 0 ? (
        <FlatList
          ref={listRef}
          data={cards}
          extraData={shared}
          keyExtractor={(card) => card.series.id}
          renderItem={({ item, index }) => <Card card={item} index={index} shared={shared} />}
          getItemLayout={(_data, index) => ({ length: height, offset: height * index, index })}
          pagingEnabled
          disableIntervalMomentum
          decelerationRate="fast"
          bounces={false}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
          windowSize={3}
          maxToRenderPerBatch={1}
          initialNumToRender={1}
          onMomentumScrollEnd={(event) => settle(event, false)}
          onScrollEndDrag={(event) => settle(event, true)}
          style={{ height }}
        />
      ) : state === null ? (
        // Loading, with no card yet: the flat `surface` a card's picture starts as, never a spinner.
        <View style={styles.skeleton} />
      ) : null}

      {state !== null ? (
        <View style={[styles.state, cards.length > 0 ? styles.stateOverPicture : styles.stateOnBg]}>
          {state === "offline" ? (
            <StateScreen
              icon="watch"
              title="You're offline"
              line="Talebrim plays again when you're back online. Your list is still here."
            />
          ) : state === "empty" ? (
            <StateScreen
              icon="watch"
              title="Nothing to watch yet"
              line="New series are on their way."
              action={{ label: "Try again", onPress: feed.retry }}
            />
          ) : (
            <StateScreen
              icon="watch"
              title="Couldn't load Talebrim."
              line="Check your connection and try again."
              action={{ label: "Try again", onPress: feed.retry }}
            />
          )}
        </View>
      ) : null}

      {/* The top scrim and the header draw over the cards and over every state, so Search is always reachable. */}
      <LinearGradient
        colors={videoScrimTop.colors}
        locations={videoScrimTop.locations}
        style={[styles.scrimTop, { height: videoScrimTop.height }]}
        pointerEvents="none"
      />
      <View style={[styles.header, { top: insets.top + HEADER_TOP }]} pointerEvents="box-none">
        {/* TODO(rewards): D28 puts the streak chip here for a signed-in viewer (the board: a 36-tall glass capsule). */}
        <View />
        <GlassControl icon="search" label="Search" onPress={() => router.push("/search")} />
      </View>
    </View>
  );
}

/** What every card reads from the screen. */
type Shared = {
  active: number;
  height: number;
  tabBarHeight: number;
  snapshot: PoolSnapshot;
  known: Record<string, PlaybackEntry>;
  config: ReaderConfig | null;
  likes: LikedEpisodes;
  paused: boolean;
  ended: boolean;
  pictureInPicture: boolean;
  onPlayPause: () => void;
  onHoldStart: () => void;
  onHoldEnd: () => void;
  onRetry: (episodeId: string, isActiveCard: boolean) => void;
  onShare: (card: FeedCard) => void;
  onNext: () => void;
  onPrevious: () => void;
};

/**
 * One card, with what is its own: its like (one mutation scope per episode),
 * the double-tap heart and the opened synopsis. The screen keeps the rest.
 */
function Card({ card, index, shared }: { card: FeedCard; index: number; shared: Shared }) {
  const isActive = index === shared.active;
  const episodeId = card.episode.id;
  const { keys, players } = shared.snapshot;
  const player =
    keys.current === episodeId
      ? players.current
      : keys.next === episodeId
        ? players.next
        : keys.previous === episodeId
          ? players.previous
          : null;
  const entry = shared.known[episodeId];
  const answer = entry === undefined || entry === "failed" || entry.urls === null ? null : entry;
  const failed = entry === "failed" || (entry !== undefined && entry.urls === null) || (isActive && shared.snapshot.failed);

  const liked = shared.likes.liked.has(episodeId);
  const like = useEpisodeLike(card.episode, shared.likes.queryKey, liked);
  const [burst, setBurst] = useState<HeartBurst | null>(null);
  // The synopsis folds when the card leaves the screen, during that render, never in an effect.
  const [opened, setExpanded] = useState(false);
  if (opened && !isActive) setExpanded(false);
  const expanded = opened && isActive;

  const tags = useMemo(() => parseSeriesTags(card.series.tags), [card.series.tags]);
  const { onPlayPause, onShare, onRetry } = shared;

  const actions: FeedCardActions = {
    onTap: () => {
      if (expanded) setExpanded(false);
      else onPlayPause();
    },
    onPlayPause,
    onDoubleTap: (x, y) => {
      if (like.likeByDoubleTap()) setBurst({ x, y, id: Date.now() });
    },
    onHoldStart: shared.onHoldStart,
    onHoldEnd: shared.onHoldEnd,
    onRetry: () => onRetry(episodeId, isActive),
    onLike: like.toggle,
    onShare: () => onShare(card),
    onComments: () => {
      // TODO(comments): D23 opens the Comments sheet for the episode on screen.
    },
    onEpisodes: () => {
      // TODO(episodes): D20 opens the Episodes sheet.
    },
    onMyList: () => {
      // TODO(my-list): D22 adds the series to My List, and fills the disc teal.
    },
    onSeek: isActive ? seekCurrent : () => undefined,
    onTitlePress: () => {
      // TODO(episodes): D20 opens the Episodes sheet from the title too.
    },
    onTagPress: () => {
      // TODO(discover): D24 opens Discover on the tag.
    },
    onToggleExpanded: () => setExpanded((value) => !value),
    onNext: shared.onNext,
    onPrevious: shared.onPrevious,
  };

  return (
    <FeedCardView
      card={card}
      tags={tags}
      height={shared.height}
      bottomInset={shared.tabBarHeight}
      isActive={isActive}
      player={player}
      thumbnailUri={answer?.urls.thumbnailUrl ?? null}
      posterUri={posterUrl(shared.config?.poster_cdn_domain ?? null, card.series.poster_path)}
      paused={isActive && shared.paused}
      ended={isActive && shared.ended}
      failed={failed}
      liked={liked}
      likeCount={card.episode.like_count ?? 0}
      commentCount={shared.config?.comments_enabled === true ? (card.episode.comment_count ?? 0) : null}
      // TODO(my-list): D22 reads whether the series is on My List.
      saved={false}
      pictureInPicture={shared.pictureInPicture}
      burst={burst}
      expanded={expanded}
      actions={actions}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scrimTop: { position: "absolute", top: 0, left: 0, right: 0 },
  header: {
    position: "absolute",
    left: 16,
    right: 16,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  skeleton: { ...StyleSheet.absoluteFill, backgroundColor: colors.surface },
  state: StyleSheet.absoluteFill,
  // Over a card's picture: `bg` at 92%, where `muted` text passes AA on a white frame.
  stateOverPicture: { backgroundColor: `${colors.bg}EB` },
  stateOnBg: { backgroundColor: colors.bg },
});
