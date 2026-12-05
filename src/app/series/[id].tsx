import { useAuth } from "@clerk/expo";
import type { MenuAction } from "@expo/ui/community/menu";
import { useQuery } from "@tanstack/react-query";
import { requireOptionalNativeModule } from "expo";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import type { VideoPlayer } from "expo-video";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Share,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ChapterCard } from "@/components/series/chapter-card";
import { GlassControl } from "@/components/ui/glass";
import { Icon } from "@/components/ui/icon";
import { StateScreen } from "@/components/ui/state-screen";
import { ActionRail } from "@/components/video/action-rail";
import type { HeartBurst } from "@/components/video/double-tap-heart";
import { EpisodePicture, Picture } from "@/components/video/episode-picture";
import { PlayerTopRow } from "@/components/video/player-top-row";
import { ProgressScrubber, SCRUBBER_EXPANDED_HEIGHT } from "@/components/video/progress-scrubber";
import { CONTENT_MAX_FONT_SCALE, OVER_VIDEO_MAX_FONT_SCALE } from "@/constants/accessibility";
import { useEntitlement } from "@/hooks/use-entitlement";
import { useEpisodeEvents } from "@/hooks/use-episode-events";
import { useEpisodeLike, useLikedEpisodesBySeries, type LikedEpisodes } from "@/hooks/use-episode-like";
import { useIncreaseContrast } from "@/hooks/use-increase-contrast";
import { useIsOnline } from "@/hooks/use-is-online";
import { useLockMoment } from "@/hooks/use-lock-moment";
import { usePlayWhenFocused } from "@/hooks/use-play-when-focused";
import { usePlayerPool, type PoolView } from "@/hooks/use-player-pool";
import { useReduceMotionEnabled } from "@/hooks/use-reduce-motion-enabled";
import { useScreenReaderEnabled } from "@/hooks/use-screen-reader-enabled";
import { track, type EpisodeFrom, type EpisodesSheetFrom } from "@/lib/analytics";
import type { FeedEpisode } from "@/lib/feed/cards";
import { poolItemFor } from "@/lib/feed/playback";
import { formatSpeed, titleCase } from "@/lib/format";
import { lightTick } from "@/lib/haptics";
import { posterUrl } from "@/lib/posters";
import { readerConfigOptions } from "@/lib/queries/config";
import { unlocksBySeriesOptions } from "@/lib/queries/episode-unlocks";
import { episodesBySeriesOptions, seriesDetailOptions } from "@/lib/queries/series";
import { takeHandOver } from "@/lib/series/hand-over";
import { refreshCurrent, replayCurrent, seekCurrent, setPlaybackRate, showItems } from "@/lib/video/pool";
import { forNewViewer, isOpen, needsFreshUrl, nextEpisode, PLAYER_SPEEDS } from "@/lib/video/rules";
import { getPlayback, peekPlayback, prefetchPlayback, type Playback } from "@/lib/video/tokens";
import { usePlayerSettingsStore } from "@/store/player-settings-store";
import { colors, videoScrimBottom, videoScrimTop } from "@/theme";
import type { ReaderConfig, SeriesRow } from "@/types/series";

// The series player (architecture § 3.2, § 7.5; design § 10.3; the [Series
// player] board; D20's Part D): a full-screen modal over the tabs, one page
// per live episode, a swipe up the next one. It holds the pool as `series`
// while it is up; Watch's cards draw their posters meanwhile. Each page is
// D19's picture with its gestures, the rail, a title block and the scrubber,
// with the top row over all of them; the chapter card follows the last frame.

/** `playback`'s answer for an episode, or the call's failure: the one-page failure state. */
type PlaybackEntry = Playback | "failed";

/** The top row's controls sit this far under the status area (the board: 53 under a 47 status area). */
const TOP_ROW_TOP = 6;
const GUTTER = 16;
const RAIL_RIGHT = 14;
/** The title block keeps this clear of the rail (the board: 290 wide on 393). */
const RAIL_CLEARANCE = 87;
/** The rail's last tag ends 18 above the scrubber; the title block's foot 16 above it. */
const RAIL_ABOVE_SCRUBBER = 18;
const TITLE_ABOVE_SCRUBBER = 16;
/** The centred play button while paused. */
const PLAY_BUTTON = 72;
/** URLs are asked for this many episodes past the one on screen, once it has started (§ 7.3). */
const PREFETCH_EPISODES = 3;
/** The speed while a finger holds the picture. */
const HOLD_RATE = 2;
/** The controls hide this long after playback goes on (design § 10.3). */
const CONTROLS_HIDE_MS = 3000;
/** The controls' fade (design § 6, `fade`). */
const FADE_MS = 250;
/** A locked page: the poster under `bg` at 72%. */
const LOCKED_DIM = `${colors.bg}B8`;
/** A state screen over the picture sits on `bg` at 92% (`contrast.test.ts`). */
const STATE_BACKING = `${colors.bg}EB`;
/** The speed a visit starts at. */
const NORMAL_SPEED = 1;
/** `@expo/ui`'s native module; without it More isn't drawn (checked on the phone at the build). */
const MENU_AVAILABLE = requireOptionalNativeModule("ExpoUI") !== null;

/** The answers kept, less the failures. */
function withoutFailures(previous: Record<string, PlaybackEntry>): Record<string, PlaybackEntry> {
  const kept = Object.entries(previous).filter(([, entry]) => entry !== "failed");
  return kept.length === Object.keys(previous).length ? previous : Object.fromEntries(kept);
}

export default function SeriesPlayer() {
  const params = useLocalSearchParams<{ id: string; episode?: string; from?: string }>();
  const seriesId = params.id ?? "";
  const requested = Number(params.episode);
  // D21, D22 and D24 add theirs (§ 13.2).
  const openedFrom: EpisodeFrom = params.from === "end_card" ? "end_card" : "feed";
  const insets = useSafeAreaInsets();
  const isOnline = useIsOnline();
  const reduceMotion = useReduceMotionEnabled();
  const screenReader = useScreenReaderEnabled();
  const { userId } = useAuth();
  const lockMoment = useLockMoment();

  const series = useQuery(seriesDetailOptions(seriesId));
  const episodes = useQuery(episodesBySeriesOptions(seriesId));
  const unlocks = useQuery({ ...unlocksBySeriesOptions(userId ?? "", seriesId), enabled: Boolean(userId) });
  const member = useEntitlement().data?.active === true;
  const config = useQuery(readerConfigOptions()).data ?? null;
  const likes = useLikedEpisodesBySeries(seriesId);
  const autoplay = usePlayerSettingsStore((state) => state.autoplayNext);
  const dataSaver = usePlayerSettingsStore((state) => state.dataSaver);
  const captionsOn = usePlayerSettingsStore((state) => state.captionsOn);
  const pictureInPicture = usePlayerSettingsStore((state) => state.pictureInPicture);
  const updateSettings = usePlayerSettingsStore((state) => state.update);

  const snapshot = usePlayerPool("series");
  // The pool's player on screen, whichever item it holds: a new one means the
  // pool opened again, and the items and the wish to play are told to it again.
  const poolPlayer = snapshot.players.current;

  const [height, setHeight] = useState(0);
  // Null until the viewer moves: the page is the episode asked for.
  const [moved, setMoved] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  /** "Stay here" was tapped: Replay and Next in the ring's place. */
  const [stayed, setStayed] = useState(false);
  const [speed, setSpeed] = useState<number>(NORMAL_SPEED);
  const [playback, setPlayback] = useState<Record<string, PlaybackEntry>>({});
  /** The first `episode_started` of the visit carries where it opened from; the rest `series` (Part G). */
  const [from, setFrom] = useState<EpisodeFrom>(openedFrom);
  const listRef = useRef<FlatList<FeedEpisode>>(null);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  // The rows all belong to this series: the view's nullable `series_id` is this one.
  const rows = useMemo<FeedEpisode[]>(
    () => (episodes.data ?? []).map((episode) => ({ ...episode, series_id: seriesId })),
    [episodes.data, seriesId],
  );
  // TODO(progress): D21 opens at the resume point when no episode is asked for.
  const requestedIndex = Math.max(
    0,
    rows.findIndex((episode) => episode.number === requested),
  );
  const active = Math.min(moved ?? requestedIndex, Math.max(0, rows.length - 1));

  const unlockedIds = useMemo(() => new Set(unlocks.data ?? []), [unlocks.data]);

  // What is known of each episode's playback (as Watch keeps it).
  const known = useMemo(() => {
    const map: Record<string, PlaybackEntry> = {};
    for (const episode of rows) {
      const entry = playback[episode.id] ?? peekPlayback(episode.id);
      if (entry !== undefined && entry !== null) map[episode.id] = entry;
    }
    return map;
  }, [rows, playback]);

  /** The display rule before the answer, the answer once it is there (step 13). */
  const lockedOf = useCallback(
    (episode: FeedEpisode): boolean => {
      const entry = known[episode.id];
      if (entry !== undefined && entry !== "failed") return entry.status === "locked";
      return !isOpen(episode, { unlockedIds, member });
    },
    [known, unlockedIds, member],
  );

  const items = useMemo(
    () =>
      rows.map((episode) => {
        const entry = known[episode.id];
        return entry === undefined || entry === "failed" ? null : poolItemFor(entry);
      }),
    [rows, known],
  );

  useEffect(() => {
    showItems("series", items, active);
  }, [items, active, poolPlayer]);
  // The visit's speed, kept by the pool's hold (Part B); told again to a pool that opened again.
  useEffect(() => {
    setPlaybackRate("series", speed);
  }, [speed, poolPlayer]);

  // The page on screen and its neighbours are asked for once each, and again
  // when their URL nears its expiry; a failed call marks its pages.
  useEffect(() => {
    const now = Date.now();
    const wanted = [active - 1, active, active + 1]
      .map((index) => rows[index]?.id)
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
  }, [active, rows, playback]);

  // The connection's return clears the failures (adjusted during the render, never in an effect).
  const [wasOnline, setWasOnline] = useState(isOnline);
  if (wasOnline !== isOnline) {
    setWasOnline(isOnline);
    if (isOnline) setPlayback(withoutFailures);
  }
  // A viewer change (a guest signing in at a lock, step 16) keeps the free
  // episodes' answers only: the closed pages are asked for again, and the one
  // the sign-in was about may now open (found on the iPhone, D20).
  const viewer = userId ?? null;
  const [answersViewer, setAnswersViewer] = useState(viewer);
  if (answersViewer !== viewer) {
    setAnswersViewer(viewer);
    setPlayback(forNewViewer);
  }

  const activeRow = rows[active] ?? null;
  const activeEntry = activeRow === null ? undefined : known[activeRow.id];
  const activeAnswer =
    activeEntry === undefined || activeEntry === "failed" || activeEntry.urls === null ? null : activeEntry;
  const activeLocked = activeRow !== null && lockedOf(activeRow);
  const currentPlayer =
    activeRow !== null && snapshot.keys.current === activeRow.id ? snapshot.players.current : null;
  const next = activeRow === null || activeRow.number === null ? null : nextEpisode(rows, activeRow.number);

  const onStarted = useCallback(() => {
    setFrom("series");
    prefetchPlayback(rows.slice(active + 1, active + 1 + PREFETCH_EPISODES).map((episode) => episode.id));
  }, [rows, active]);
  const onPlayToEnd = useCallback(() => setEnded(true), []);
  const watched = useMemo(
    () => (activeRow === null ? null : { series: { id: seriesId }, episode: activeRow }),
    [activeRow, seriesId],
  );
  useEpisodeEvents(currentPlayer, watched, activeAnswer?.status ?? null, { onStarted, onPlayToEnd }, from);

  const wantsToPlay = !paused && !ended && isOnline && activeAnswer !== null && !activeLocked;
  const focused = usePlayWhenFocused("series", wantsToPlay, poolPlayer);

  // Settling on a locked page runs the lock moment (step 13), once per page.
  const latest = useRef({ lockMoment });
  useEffect(() => {
    latest.current = { lockMoment };
  });
  const activeId = activeRow?.id ?? null;
  const activeNumber = activeRow?.number ?? null;
  useEffect(() => {
    if (activeId === null || activeNumber === null || !activeLocked) return;
    latest.current.lockMoment({ episodeId: activeId, seriesId, number: activeNumber });
  }, [activeId, activeNumber, activeLocked, seriesId]);

  // The controls (step 15): shown at a tap, hidden 3 s into playback; never
  // hidden while paused, scrubbing, with the menu up, or with a screen reader.
  const [controlsShown, setControlsShown] = useState(true);
  const [reveal, setReveal] = useState(0);
  const [scrubbing, setScrubbing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const show = useCallback(() => {
    setControlsShown(true);
    setReveal((count) => count + 1);
  }, []);
  const mayHide = wantsToPlay && focused && currentPlayer !== null && !screenReader && !scrubbing && !menuOpen;
  // Hidden controls come back as soon as hiding stops being allowed (adjusted during the render).
  if (!mayHide && !controlsShown) setControlsShown(true);
  useEffect(() => {
    if (!controlsShown || !mayHide) return;
    const timer = setTimeout(() => setControlsShown(false), CONTROLS_HIDE_MS);
    return () => clearTimeout(timer);
  }, [controlsShown, mayHide, reveal]);
  const controlsOpacity = useSharedValue(1);
  useEffect(() => {
    const to = controlsShown ? 1 : 0;
    controlsOpacity.set(reduceMotion ? to : withTiming(to, { duration: FADE_MS }));
  }, [controlsShown, reduceMotion, controlsOpacity]);
  const controlsStyle = useAnimatedStyle(() => ({ opacity: controlsOpacity.get() }));

  const goTo = useCallback(
    (index: number) => {
      if (index < 0 || index >= rows.length || index === active) return;
      listRef.current?.scrollToIndex({ index, animated: !reduceMotion });
      setMoved(index);
      setPaused(false);
      setEnded(false);
      setStayed(false);
      show();
    },
    [rows.length, active, reduceMotion, show],
  );

  /** The swipe has settled: the page it landed on is the one on screen. */
  const settle = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>, exactOnly: boolean) => {
      if (height <= 0) return;
      const offset = event.nativeEvent.contentOffset.y;
      const index = Math.round(offset / height);
      if (exactOnly && Math.abs(offset - index * height) > 1) return;
      const landed = Math.max(0, Math.min(rows.length - 1, index));
      if (landed === active) return;
      setMoved(landed);
      setPaused(false);
      setEnded(false);
      setStayed(false);
      show();
    },
    [height, rows.length, active, show],
  );

  // The Episodes sheet (Part C): nothing while a sheet is up (the player isn't focused then).
  const openEpisodes = useCallback(
    (sheetFrom: EpisodesSheetFrom) => {
      if (!focused || activeRow === null) return;
      router.push({
        pathname: "/episodes/[seriesId]",
        params: { seriesId, playing: String(activeRow.number ?? 1), from: sheetFrom },
      });
    },
    [focused, activeRow, seriesId],
  );
  // The sheet's pick, taken as focus returns: a jump to that page, or the lock moment.
  useFocusEffect(
    useCallback(() => {
      const pick = takeHandOver(seriesId);
      if (pick === null) return;
      if (pick.kind === "lock") {
        latest.current.lockMoment(pick);
        return;
      }
      const index = rows.findIndex((episode) => episode.id === pick.episodeId);
      if (index === -1) return;
      // TODO(progress): D21 plays from where the viewer left it.
      if (index === active) {
        setPaused(false);
        setEnded(false);
        setStayed(false);
        seekCurrent("series", 0);
        return;
      }
      listRef.current?.scrollToIndex({ index, animated: false });
      setMoved(index);
      setPaused(false);
      setEnded(false);
      setStayed(false);
      show();
    }, [seriesId, rows, active, show]),
  );

  const onPlayPause = useCallback(() => {
    // A tap on the picture means the native More menu is gone: iOS reports no close, so the tap says so.
    setMenuOpen(false);
    show();
    setPaused((value) => !value);
  }, [show]);
  const onHoldStart = useCallback(() => {
    setPlaybackRate("series", HOLD_RATE);
    lightTick();
  }, []);
  const onHoldEnd = useCallback(() => setPlaybackRate("series", speed), [speed]);
  const onRetry = useCallback(
    (episodeId: string, isActivePage: boolean) => {
      if (isActivePage && snapshot.failed) refreshCurrent("series");
      setPlayback((previous) => {
        if (!(episodeId in previous)) return previous;
        const { [episodeId]: _dropped, ...rest } = previous;
        return rest;
      });
    },
    [snapshot.failed],
  );
  const seriesTitle = series.data?.title ?? "";
  const onShare = useCallback(() => {
    track("share_tapped", { series_id: seriesId });
    // TODO(store-link): D34 adds the listing's link once the stores have one.
    Share.share({ message: `${titleCase(seriesTitle)} on Talebrim` }).catch(() => undefined);
  }, [seriesId, seriesTitle]);

  // The chapter card's ways on (Part E).
  const nextIndex = next === null ? -1 : rows.findIndex((episode) => episode.id === next.id);
  const onPlayNext = useCallback(() => {
    track("autoplay_next", { result: "played" });
    goTo(nextIndex);
  }, [goTo, nextIndex]);
  const onNext = useCallback(() => goTo(nextIndex), [goTo, nextIndex]);
  const onStay = useCallback(() => {
    track("autoplay_next", { result: "cancelled" });
    setStayed(true);
  }, []);
  const onReplay = useCallback(() => {
    setEnded(false);
    setStayed(false);
    replayCurrent("series");
    show();
  }, [show]);
  const onLockNext = useCallback(() => {
    if (next === null || next.number === null) return;
    lockMoment({ episodeId: next.id, seriesId, number: next.number });
  }, [next, seriesId, lockMoment]);
  const onPick = useCallback((pick: SeriesRow) => {
    // In the player, never a second player: this one becomes the pick's.
    router.replace({ pathname: "/series/[id]", params: { id: pick.id, episode: "1", from: "end_card" } });
  }, []);
  const close = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, []);

  // More (step 17): speed, data saver and, signed in, Report a problem.
  const menu = useMemo<MenuAction[] | null>(() => {
    if (!MENU_AVAILABLE) return null;
    const actions: MenuAction[] = [
      {
        id: "speed",
        title: "Speed",
        subactions: PLAYER_SPEEDS.map((value) => ({
          id: `speed:${value}`,
          title: `${formatSpeed(value)}×`,
          state: value === speed ? "on" : "off",
        })),
      },
      { id: "data-saver", title: "Data saver", state: dataSaver ? "on" : "off" },
    ];
    if (userId) actions.push({ id: "report", title: "Report a problem" });
    return actions;
  }, [speed, dataSaver, userId]);
  const onMenuAction = useCallback(
    (id: string) => {
      setMenuOpen(false);
      show();
      if (id.startsWith("speed:")) {
        const value = Number(id.slice("speed:".length));
        if (PLAYER_SPEEDS.some((candidate) => candidate === value)) setSpeed(value);
        return;
      }
      if (id === "data-saver") {
        updateSettings({ dataSaver: !dataSaver });
        return;
      }
      if (id === "report" && activeRow !== null) {
        router.push({
          pathname: "/support",
          params: { topic: "watching", seriesId, episode: String(activeRow.number ?? 1) },
        });
      }
    },
    [show, dataSaver, updateSettings, activeRow, seriesId],
  );
  const onMenuOpen = useCallback(() => {
    setMenuOpen(true);
    show();
  }, [show]);
  const onMenuClose = useCallback(() => setMenuOpen(false), []);
  // TODO(captions): D29 draws the caption layer; the toggle flips the setting it reads.
  const onCaptions = useCallback(() => {
    updateSettings({ captionsOn: !captionsOn });
    show();
  }, [updateSettings, captionsOn, show]);

  const shared: Shared = {
    series: series.data ?? null,
    active,
    height,
    bottomInset: insets.bottom,
    snapshot,
    known,
    config,
    likes,
    paused,
    ended,
    stayed,
    autoplay,
    focused,
    saved: false,
    pictureInPicture,
    controlsShown,
    next,
    nextLocked: next !== null && lockedOf(next),
    lockedOf,
    onPlayPause,
    onHoldStart,
    onHoldEnd,
    onRetry,
    onShare,
    onEpisodes: () => openEpisodes("rail"),
    onSeek: (seconds) => {
      seekCurrent("series", seconds);
      show();
    },
    onScrubbing: setScrubbing,
    onNext: () => goTo(active + 1),
    onPrevious: () => goTo(active - 1),
    onPlayNext,
    onNextEpisode: onNext,
    onStay,
    onReplay,
    onLockNext,
    onPick,
    onBackToWatch: close,
  };

  const count = series.data?.episode_count ?? null;
  const number = activeRow?.number ?? null;
  const episodeLabel =
    number === null ? "" : count !== null && count >= 1 ? `Episode ${number} of ${count}` : `Episode ${number}`;

  // Whole-screen states (the page's "The states").
  const gone = series.data === null;
  const listState: "loading" | "failed" | "empty" | null =
    rows.length > 0
      ? null
      : episodes.data !== undefined
        ? "empty"
        : episodes.fetchStatus === "fetching"
          ? "loading"
          : "failed";
  const posterUri = posterUrl(config?.poster_cdn_domain ?? null, series.data?.poster_path ?? null);

  return (
    <View style={styles.screen} onLayout={(event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height)}>
      {height > 0 && rows.length > 0 && !gone ? (
        <FlatList
          ref={listRef}
          data={rows}
          extraData={shared}
          keyExtractor={(episode) => episode.id}
          renderItem={({ item, index }) => <EpisodePage episode={item} index={index} shared={shared} />}
          getItemLayout={(_data, index) => ({ length: height, offset: height * index, index })}
          initialScrollIndex={active}
          // A tap on iOS's status bar scrolls a list to its top; a paged list must never change its episode that way.
          scrollsToTop={false}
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
      ) : listState === "loading" && !gone ? (
        // Loading: the poster under the picture's own look, never a spinner on black.
        <Picture thumbnailUri={null} posterUri={posterUri} />
      ) : null}

      {gone ? (
        <View style={[styles.state, styles.stateOnBg]}>
          <StateScreen
            icon="watch"
            title="This series isn't available"
            line="It isn't in Talebrim any more."
            action={{ label: "Back to Watch", onPress: close }}
          />
        </View>
      ) : listState === "empty" ? (
        <View style={[styles.state, styles.stateOnBg]}>
          <StateScreen icon="watch" title="No episodes yet" line="New episodes are on their way." />
        </View>
      ) : listState === "failed" ? (
        <View style={[styles.state, styles.stateOnBg]}>
          <StateScreen
            icon="watch"
            title="Couldn't load the episodes."
            line="Check your connection and try again."
            action={{ label: "Try again", onPress: () => void episodes.refetch() }}
          />
        </View>
      ) : !isOnline ? (
        <View style={[styles.state, styles.stateOverPicture]}>
          <StateScreen
            icon="watch"
            title="You're offline"
            line="Talebrim plays again when you're back online. Your list is still here."
          />
        </View>
      ) : null}

      {/* The top scrim and the top row draw over the pages and over every state, so Close is always reachable. */}
      <LinearGradient
        colors={videoScrimTop.colors}
        locations={videoScrimTop.locations}
        style={[styles.scrimTop, { height: videoScrimTop.height }]}
        pointerEvents="none"
      />
      <Animated.View
        style={[styles.topRow, { top: insets.top + TOP_ROW_TOP }, ended ? null : controlsStyle]}
        pointerEvents={controlsShown || ended ? "box-none" : "none"}
        accessibilityElementsHidden={!controlsShown && !ended}
        importantForAccessibility={controlsShown || ended ? "auto" : "no-hide-descendants"}
      >
        <PlayerTopRow
          episodeLabel={episodeLabel}
          onClose={close}
          onEpisodes={() => openEpisodes("title")}
          captionsOn={captionsOn}
          onCaptions={onCaptions}
          menu={menu}
          onMenuAction={onMenuAction}
          onMenuOpen={onMenuOpen}
          onMenuClose={onMenuClose}
          closeOnly={ended || gone || listState !== null}
        />
      </Animated.View>
    </View>
  );
}

/** What every page reads from the screen. */
type Shared = {
  series: SeriesRow | null;
  active: number;
  height: number;
  bottomInset: number;
  snapshot: PoolView;
  known: Record<string, PlaybackEntry>;
  config: ReaderConfig | null;
  likes: LikedEpisodes;
  paused: boolean;
  ended: boolean;
  stayed: boolean;
  autoplay: boolean;
  focused: boolean;
  saved: boolean;
  pictureInPicture: boolean;
  controlsShown: boolean;
  next: FeedEpisode | null;
  nextLocked: boolean;
  lockedOf: (episode: FeedEpisode) => boolean;
  onPlayPause: () => void;
  onHoldStart: () => void;
  onHoldEnd: () => void;
  onRetry: (episodeId: string, isActivePage: boolean) => void;
  onShare: () => void;
  onEpisodes: () => void;
  onSeek: (seconds: number) => void;
  onScrubbing: (dragging: boolean) => void;
  onNext: () => void;
  onPrevious: () => void;
  onPlayNext: () => void;
  onNextEpisode: () => void;
  onStay: () => void;
  onReplay: () => void;
  onLockNext: () => void;
  onPick: (series: SeriesRow) => void;
  onBackToWatch: () => void;
};

/**
 * One page: the episode's picture with its gestures, the bottom scrim, the
 * rail, the title block and the scrubber; the chapter card at its end; or the
 * locked page. The like is its own (one mutation scope per episode).
 */
function EpisodePage({ episode, index, shared }: { episode: FeedEpisode; index: number; shared: Shared }) {
  const contrast = useIncreaseContrast();
  const isActive = index === shared.active;
  const episodeId = episode.id;
  const { keys, players } = shared.snapshot;
  const player: VideoPlayer | null =
    keys.current === episodeId
      ? players.current
      : keys.next === episodeId
        ? players.next
        : keys.previous === episodeId
          ? players.previous
          : null;
  const entry = shared.known[episodeId];
  const answer = entry === undefined || entry === "failed" || entry.urls === null ? null : entry;
  const locked = shared.lockedOf(episode);
  const failed =
    !locked &&
    (entry === "failed" || (entry !== undefined && entry.urls === null) || (isActive && shared.snapshot.failed));

  const liked = shared.likes.liked.has(episodeId);
  const like = useEpisodeLike(episode, shared.likes.queryKey, liked);
  const [burst, setBurst] = useState<HeartBurst | null>(null);

  const series = shared.series;
  const title = titleCase(series?.title ?? "");
  const number = episode.number ?? 1;
  const count = series?.episode_count ?? null;
  const label = count !== null && count >= 1 ? `${title}, episode ${number} of ${count}` : `${title}, episode ${number}`;
  const posterUri = posterUrl(shared.config?.poster_cdn_domain ?? null, series?.poster_path ?? null);
  const paused = isActive && shared.paused;
  const ended = isActive && shared.ended;

  if (locked) {
    return (
      <View
        style={{ height: shared.height }}
        accessibilityElementsHidden={!isActive}
        importantForAccessibility={isActive ? "auto" : "no-hide-descendants"}
      >
        <Picture thumbnailUri={null} posterUri={posterUri} />
        <View style={styles.lockedDim} accessible accessibilityRole="text" accessibilityLabel={`Episode ${number} is locked`}>
          <Icon name="locked" size={34} color={colors.body} />
          <Text
            className="type-title-3 font-ui-semibold text-champagne mt-4 text-center"
            maxFontSizeMultiplier={CONTENT_MAX_FONT_SCALE}
          >
            {`Episode ${number} is locked`}
          </Text>
        </View>
      </View>
    );
  }

  const scrubberBottom = shared.bottomInset;
  const railBottom = scrubberBottom + SCRUBBER_EXPANDED_HEIGHT + RAIL_ABOVE_SCRUBBER;

  return (
    <View
      style={{ height: shared.height }}
      accessibilityElementsHidden={!isActive}
      importantForAccessibility={isActive ? "auto" : "no-hide-descendants"}
    >
      <EpisodePicture
        player={player}
        thumbnailUri={answer?.urls.thumbnailUrl ?? null}
        posterUri={posterUri}
        isActive={isActive}
        playing={!paused && !ended}
        liked={liked}
        pictureInPicture={shared.pictureInPicture}
        burst={burst}
        accessibilityLabel={label}
        nextLabel="Next episode"
        previousLabel="Previous episode"
        actions={{
          onTap: shared.onPlayPause,
          onPlayPause: shared.onPlayPause,
          onDoubleTap: (x, y) => {
            if (like.likeByDoubleTap()) setBurst({ x, y, id: Date.now() });
          },
          onHoldStart: shared.onHoldStart,
          onHoldEnd: shared.onHoldEnd,
          onLike: like.toggle,
          onNext: shared.onNext,
          onPrevious: shared.onPrevious,
        }}
      />

      <LinearGradient
        colors={contrast ? videoScrimBottom.contrastColors : videoScrimBottom.colors}
        locations={videoScrimBottom.locations}
        style={[styles.scrim, { height: videoScrimBottom.playerHeight }]}
        pointerEvents="none"
      />

      {ended && series !== null ? (
        <ChapterCard
          series={series}
          next={shared.next}
          nextLocked={shared.nextLocked}
          autoplay={shared.autoplay}
          waiting={shared.stayed}
          focused={shared.focused}
          height={shared.height}
          inPlayer
          saved={shared.saved}
          onPlayNext={shared.onPlayNext}
          onNext={shared.onNextEpisode}
          onStay={shared.onStay}
          onReplay={shared.onReplay}
          onLock={shared.onLockNext}
          onPick={shared.onPick}
          onMyList={() => {
            // TODO(my-list): D22 adds the series to My List from the end card.
          }}
          onBackToWatch={shared.onBackToWatch}
        />
      ) : (
        <>
          <View style={[styles.rail, { bottom: railBottom }]} pointerEvents="box-none">
            <ActionRail
              episodeNumber={number}
              title={series?.title ?? ""}
              like={{ liked, count: episode.like_count ?? 0, onPress: like.toggle }}
              onShare={shared.onShare}
              comments={
                shared.config?.comments_enabled === true
                  ? {
                      count: episode.comment_count ?? 0,
                      onPress: () => {
                        // TODO(comments): D23 opens the Comments sheet for the episode on screen.
                      },
                    }
                  : null
              }
              episodes={{ total: count, onPress: shared.onEpisodes }}
              myList={{
                saved: shared.saved,
                onPress: () => {
                  // TODO(my-list): D22 adds the series to My List, and fills the disc teal.
                },
              }}
            />
          </View>

          <View style={[styles.foot, { bottom: scrubberBottom }]} pointerEvents="box-none">
            <View style={styles.titleBlock} pointerEvents="none">
              <Text
                className="type-title-1 font-title-bold text-champagne"
                numberOfLines={1}
                maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
              >
                {title}
              </Text>
              {series?.logline ? (
                <Text
                  className="type-subheadline font-ui text-body/85 mt-1"
                  numberOfLines={1}
                  maxFontSizeMultiplier={OVER_VIDEO_MAX_FONT_SCALE}
                >
                  {series.logline}
                </Text>
              ) : null}
            </View>
            <View style={styles.titleGap} />
            <ProgressScrubber
              player={isActive ? player : null}
              durationSeconds={episode.duration_seconds}
              onSeek={shared.onSeek}
              expanded={isActive && shared.controlsShown}
              onScrubbing={shared.onScrubbing}
            />
          </View>

          {isActive && !failed && paused ? (
            <View style={styles.centre} pointerEvents="box-none">
              <GlassControl icon="play" label="Play" size={PLAY_BUTTON} onPress={shared.onPlayPause} />
            </View>
          ) : null}
        </>
      )}

      {failed ? (
        <View style={[styles.state, styles.stateOverPicture]}>
          <StateScreen
            icon="watch"
            title="Couldn't load this episode."
            line="Check your connection and try again."
            action={{ label: "Try again", onPress: () => shared.onRetry(episodeId, isActive) }}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scrimTop: { position: "absolute", top: 0, left: 0, right: 0 },
  scrim: { position: "absolute", left: 0, right: 0, bottom: 0 },
  topRow: { position: "absolute", left: GUTTER, right: GUTTER },
  rail: { position: "absolute", right: RAIL_RIGHT },
  foot: { position: "absolute", left: GUTTER, right: GUTTER },
  titleBlock: { marginRight: RAIL_CLEARANCE - GUTTER },
  titleGap: { height: TITLE_ABOVE_SCRUBBER },
  centre: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  lockedDim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: LOCKED_DIM,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  state: StyleSheet.absoluteFill,
  stateOverPicture: { backgroundColor: STATE_BACKING },
  stateOnBg: { backgroundColor: colors.bg },
});
