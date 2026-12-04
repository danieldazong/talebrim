import { useEffect, useSyncExternalStore } from "react";

import { getPoolSnapshot, holdPool, subscribePool, type PoolSnapshot } from "@/lib/video/pool";

/**
 * Holds the three-player pool while the screen is mounted, and its players by
 * role (`lib/video/pool.ts`). The pool is released when no screen holds it.
 */
export function usePlayerPool(): PoolSnapshot {
  useEffect(() => holdPool(), []);
  return useSyncExternalStore(subscribePool, getPoolSnapshot);
}
