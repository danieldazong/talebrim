import type { VideoPlayer } from "expo-video";
import { useIsFocused } from "expo-router";
import { useEffect } from "react";

import { setPlaying, type PoolOwner } from "@/lib/video/pool";

/**
 * The pool's `setPlaying()` follows "the screen is focused and it wants to
 * play" (architecture § 7.6; D19's Part B, step 3; D20 extended it for the
 * pool's owner, never a second one). It pauses on another tab and under a
 * modal or a sheet (sign-in, the Episodes sheet, the series player over
 * Watch), and plays on from the same second on return. Leaving the app pauses
 * unless picture-in-picture carries on (`expo-video`), and the pool plays on
 * when the app comes back while the screen still wants it (D18).
 *
 * `owner` is the screen's name in the pool: a call from a screen that doesn't
 * own the pool is ignored there (D20, Part B). `wantsToPlay` is the screen's
 * own part: not paused by the viewer, not at the episode's end, online, with
 * something to play. `player` is the pool's player on screen as the screen
 * sees it: new players (the pool opened again after a sign-out released it,
 * or given back by the screen over it, `usePlayerPool()`) start paused and are
 * told again. Unmounting stops it. Returns whether the screen is focused.
 */
export function usePlayWhenFocused(owner: PoolOwner, wantsToPlay: boolean, player: VideoPlayer | null): boolean {
  const focused = useIsFocused();

  useEffect(() => {
    if (player === null) return;
    setPlaying(owner, focused && wantsToPlay);
  }, [owner, focused, wantsToPlay, player]);

  useEffect(() => () => setPlaying(owner, false), [owner]);

  return focused;
}
