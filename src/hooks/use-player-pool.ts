import { useEffect, useSyncExternalStore } from "react";

import { getPoolSnapshot, holdPool, subscribePool, type PoolSnapshot } from "@/lib/video/pool";

/**
 * Holds the three-player pool while the screen is mounted, and its players by
 * role (`lib/video/pool.ts`). The pool is released when no screen holds it,
 * and first at a sign-out (architecture § 8.8). A tab screen stays mounted
 * through a sign-out, so when the pool is released from under it, it holds
 * again at once: the screen then has players, and shows them its items
 * again (seen on the iPhone, D19: after a sign-out, Watch drew its cards with
 * no player, and nothing played until the app restarted).
 */
export function usePlayerPool(): PoolSnapshot {
  useEffect(() => {
    let release = holdPool();
    const unsubscribe = subscribePool(() => {
      // Released from under this screen: the hold just taken replaces the dead one.
      if (getPoolSnapshot().players.current === null) release = holdPool();
    });
    return () => {
      unsubscribe();
      release();
    };
  }, []);
  return useSyncExternalStore(subscribePool, getPoolSnapshot);
}
