import { useEffect, useMemo, useSyncExternalStore } from "react";

import { getPoolSnapshot, holdPool, subscribePool, type PoolOwner, type PoolSnapshot } from "@/lib/video/pool";

/** The pool as one screen sees it: its players while it owns the pool, else none, and whether it owns. */
export type PoolView = PoolSnapshot & { owns: boolean };

const NO_PLAYERS = { previous: null, current: null, next: null } as const;

/**
 * Holds the three-player pool while the screen is mounted, as `owner`, and
 * gives it the players by role while it owns the pool (`lib/video/pool.ts`;
 * D20's Part B: the newest hold owns, so the series player takes the pool
 * from Watch while it is up, and Watch gets it back when it closes). A screen
 * that doesn't own the pool sees no player: its `VideoView`s render with
 * `player={null}` and its posters stand in, and its calls to the pool are
 * ignored there.
 *
 * The pool is released when no screen holds it, and first at a sign-out
 * (architecture § 8.8). A tab screen stays mounted through a sign-out, so when
 * the pool is released from under it, it holds again at once: the screen then
 * has players, and shows them its items again (seen on the iPhone, D19: after
 * a sign-out, Watch drew its cards with no player, and nothing played until
 * the app restarted).
 */
export function usePlayerPool(owner: PoolOwner): PoolView {
  useEffect(() => {
    let release = holdPool(owner);
    const unsubscribe = subscribePool(() => {
      // Released from under this screen: the hold just taken replaces the dead one.
      if (getPoolSnapshot().players.current === null) release = holdPool(owner);
    });
    return () => {
      unsubscribe();
      release();
    };
  }, [owner]);
  const snapshot = useSyncExternalStore(subscribePool, getPoolSnapshot);
  return useMemo(() => {
    const owns = snapshot.owner === owner;
    if (owns) return { ...snapshot, owns };
    return { players: NO_PLAYERS, keys: NO_PLAYERS, failed: false, owner: snapshot.owner, owns };
  }, [snapshot, owner]);
}
