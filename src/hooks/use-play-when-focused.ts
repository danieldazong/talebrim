import type { VideoPlayer } from "expo-video";
import { useIsFocused } from "expo-router";
import { useEffect } from "react";

import { setPlaying } from "@/lib/video/pool";

/**
 * The pool's `setPlaying()` follows "the screen is focused and it wants to
 * play" (architecture § 7.6; D19's Part B, step 3; D20 extends it, never a
 * second one). It pauses on another tab and under a modal (sign-in, later the
 * sheets), and plays on from the same second on return. Leaving the app
 * pauses unless picture-in-picture carries on (`expo-video`), and the pool
 * plays on when the app comes back while the screen still wants it (D18).
 *
 * `wantsToPlay` is the screen's own part: not paused by the viewer, not at
 * the episode's end, online, with something to play. `player` is the pool's
 * player on screen: new players (the pool opened again after a sign-out
 * released it, `usePlayerPool()`) start paused and are told again.
 * Unmounting stops it. Returns whether the screen is focused.
 */
export function usePlayWhenFocused(wantsToPlay: boolean, player: VideoPlayer | null): boolean {
  const focused = useIsFocused();

  useEffect(() => {
    if (player === null) return;
    setPlaying(focused && wantsToPlay);
  }, [focused, wantsToPlay, player]);

  useEffect(() => () => setPlaying(false), []);

  return focused;
}
