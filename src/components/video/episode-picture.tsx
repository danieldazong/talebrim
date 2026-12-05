import { Image } from "expo-image";
import { VideoView, type VideoPlayer } from "expo-video";
import { useState, type ReactNode } from "react";
import { StyleSheet, View, type AccessibilityActionEvent } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { DoubleTapHeart, type HeartBurst } from "@/components/video/double-tap-heart";
import { firstFrameRendered } from "@/lib/video/pool";
import { colors } from "@/theme";

/** A tap waits this long for a second one before it counts (design § 10.2: "about a quarter of a second"). */
const TAP_MS = 250;
/** Press and hold: 2× from here (*proposed*), and a finger that drifts this far is a swipe, not a hold. */
const HOLD_MS = 300;
const HOLD_DRIFT = 10;

export type EpisodePictureActions = {
  /** A single tap on the picture. */
  onTap: () => void;
  /** A screen reader's "Play" or "Pause". */
  onPlayPause: () => void;
  onDoubleTap: (x: number, y: number) => void;
  onHoldStart: () => void;
  onHoldEnd: () => void;
  onLike: () => void;
  onNext: () => void;
  onPrevious: () => void;
};

type EpisodePictureProps = {
  /** This episode's player while the pool holds it, else null. */
  player: VideoPlayer | null;
  /** The signed thumbnail, kept in memory only (rule 7), and the series' public poster before it. */
  thumbnailUri: string | null;
  posterUri: string | null;
  isActive: boolean;
  playing: boolean;
  liked: boolean;
  pictureInPicture: boolean;
  burst: HeartBurst | null;
  /** What a screen reader hears for the whole picture: the series and its episode. */
  accessibilityLabel: string;
  /** "Next story" and "Previous story" on Watch; "Next episode" and "Previous episode" in the player. */
  nextLabel: string;
  previousLabel: string;
  actions: EpisodePictureActions;
  /** Drawn over the picture, inside the gesture view: the dim of a locked page. */
  children?: ReactNode;
};

/**
 * An episode's picture with its gestures (design § 10.2, § 10.3; D19's Part B
 * and D, shared with D20's series player): the `VideoView` edge to edge, the
 * poster and thumbnail until this view draws its first frame, the double-tap
 * heart, and a tap, a double-tap and press and hold on the picture's own view.
 *
 * Every control is a sibling of this view, never inside it: on iOS a sibling's
 * recognisers never see a touch on a control, and on Android gesture-handler
 * stops its search at the first view with a background, so a tap on a control
 * is never a tap on the picture as well.
 *
 * To a screen reader the picture is one element, with the custom actions next,
 * previous, "Play" or "Pause", and "Like" or "Unlike" (architecture § 7.4).
 */
export function EpisodePicture({
  player,
  thumbnailUri,
  posterUri,
  isActive,
  playing,
  liked,
  pictureInPicture,
  burst,
  accessibilityLabel,
  nextLabel,
  previousLabel,
  actions,
  children,
}: EpisodePictureProps) {
  // The picture stays until this view draws a frame (Part B, step 2). A new
  // player starts over, reset during the render that brings it (React's
  // "adjusting state when a prop changes"), never in an effect.
  const [frame, setFrame] = useState<{ player: VideoPlayer | null; drawn: boolean }>({ player, drawn: false });
  let firstFrame = frame.drawn;
  if (frame.player !== player) {
    firstFrame = false;
    setFrame({ player, drawn: false });
  }

  // A double-tap first; a tap waits for it to fail; a hold waits for both (Part D, step 1).
  const doubleTap = Gesture.Tap()
    .enabled(isActive)
    .numberOfTaps(2)
    .maxDelay(TAP_MS)
    .maxDuration(TAP_MS)
    .runOnJS(true)
    .onEnd((event, success) => {
      if (success) actions.onDoubleTap(event.x, event.y);
    });
  const tap = Gesture.Tap()
    .enabled(isActive)
    .maxDuration(TAP_MS)
    .runOnJS(true)
    .onEnd((_event, success) => {
      if (success) actions.onTap();
    });
  const hold = Gesture.LongPress()
    .enabled(isActive)
    .minDuration(HOLD_MS)
    .maxDistance(HOLD_DRIFT)
    .runOnJS(true)
    .onStart(() => actions.onHoldStart())
    // `onEnd` follows an active hold only: a tap, which this gesture merely begins, never ends one.
    .onEnd(() => actions.onHoldEnd());
  const gesture = Gesture.Exclusive(doubleTap, tap, hold);

  function onAccessibilityAction(event: AccessibilityActionEvent) {
    switch (event.nativeEvent.actionName) {
      case "next":
        actions.onNext();
        return;
      case "previous":
        actions.onPrevious();
        return;
      case "toggle":
        actions.onPlayPause();
        return;
      case "like":
        actions.onLike();
        return;
    }
  }

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.picture}
        collapsable={false}
        accessible
        accessibilityLabel={accessibilityLabel}
        accessibilityActions={[
          { name: "next", label: nextLabel },
          { name: "previous", label: previousLabel },
          { name: "toggle", label: playing ? "Pause" : "Play" },
          { name: "like", label: liked ? "Unlike" : "Like" },
        ]}
        onAccessibilityAction={onAccessibilityAction}
      >
        {player !== null ? (
          <VideoView
            style={styles.picture}
            player={player}
            nativeControls={false}
            contentFit="cover"
            // Android only (§ 7.2); iOS ignores it.
            surfaceType="textureView"
            allowsPictureInPicture={isActive && pictureInPicture}
            startsPictureInPictureAutomatically={isActive && pictureInPicture}
            onFirstFrameRender={() => {
              setFrame({ player, drawn: true });
              firstFrameRendered(player);
            }}
          />
        ) : null}
        {player === null || !firstFrame ? <Picture thumbnailUri={thumbnailUri} posterUri={posterUri} /> : null}
        {children}
        <DoubleTapHeart burst={burst} />
      </View>
    </GestureDetector>
  );
}

/**
 * What shows until the first frame: the series' public poster (cached as
 * `Cover` caches it), and over it the signed thumbnail once it has loaded,
 * cached in memory only (rule 7). A flat `surface` box with neither.
 */
export function Picture({ thumbnailUri, posterUri }: { thumbnailUri: string | null; posterUri: string | null }) {
  return (
    <View style={styles.picture} pointerEvents="none">
      <View style={[styles.picture, { backgroundColor: colors.surface }]} />
      {posterUri !== null ? (
        <Image
          source={{ uri: posterUri }}
          style={styles.picture}
          contentFit="cover"
          // Poster art puts its title lettering at the top (AGENTS.md § Image Rule).
          contentPosition="top"
          cachePolicy="memory-disk"
          priority="high"
          accessible={false}
        />
      ) : null}
      {thumbnailUri !== null ? (
        <Image source={{ uri: thumbnailUri }} style={styles.picture} contentFit="cover" cachePolicy="memory" accessible={false} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  picture: StyleSheet.absoluteFill,
});
