import { useCallback } from "react";

import { useEntitlement } from "@/hooks/use-entitlement";
import { useRequireAccount } from "@/hooks/use-require-account";

/** The locked episode a lock moment is about. */
export type LockedEpisode = {
  episodeId: string;
  seriesId: string;
  number: number;
};

/**
 * The lock moment (D20, Part D, step 16; architecture § 11.5): what happens
 * when a viewer reaches a locked episode. A guest is asked to sign in
 * (`requireAccount("unlock")`); a member never reaches a lock; anyone else
 * reaches the unlock sheet, which D26 builds. Its callers are the Episodes
 * sheet's hand-over of a locked tile, the chapter card before a locked
 * episode, and settling on a locked page. It runs in the series player or on
 * Watch, never in a sheet, so the sign-in sheet returns to the screen that
 * asked.
 */
export function useLockMoment(): (episode: LockedEpisode) => void {
  const requireAccount = useRequireAccount();
  const member = useEntitlement().data?.active === true;
  return useCallback(
    (_episode: LockedEpisode) => {
      if (!requireAccount("unlock")) return;
      if (member) return;
      // TODO(unlock): D26 opens `/unlock/[episodeId]` here (architecture § 11.5).
    },
    [requireAccount, member],
  );
}
