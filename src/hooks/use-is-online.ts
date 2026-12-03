import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

/** TanStack's view of the connection, which NetInfo feeds (`lib/query-client.ts`). */
export function useIsOnline(): boolean {
  return useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline(),
  );
}
