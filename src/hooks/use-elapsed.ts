import { useEffect, useState } from "react";

/**
 * True once `active` has held for `ms` milliseconds, and true from then on
 * (latched, as the screens latch their other answers, so a later change never
 * sends an open chapter back to its skeleton). Its timer goes with the
 * unmount. For screens that wait on the network but must not wait on it
 * forever.
 */
export function useElapsed(ms: number, active: boolean): boolean {
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    if (!active || elapsed) return;
    const timer = setTimeout(() => setElapsed(true), ms);
    return () => clearTimeout(timer);
  }, [active, elapsed, ms]);
  return elapsed;
}
