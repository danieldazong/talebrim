import { useAuth, useUser } from "@clerk/expo";
import { useQuery } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { useEntitlement } from "@/hooks/use-entitlement";
import { track } from "@/lib/analytics";
import { DISCOVER_TAB } from "@/lib/discover-tabs";
import { appSettingsOptions } from "@/lib/queries/app-settings";
import { catalogByTabOptions } from "@/lib/queries/catalog";
import { libraryItemsByUserOptions } from "@/lib/queries/library-items";
import { unlocksByUserOptions } from "@/lib/queries/unlocks";
import { updatesOptions } from "@/lib/queries/updates";
import { waitFor, type WaitStatus } from "@/lib/query-status";
import {
  buildNewStories,
  buildUpdates,
  latestSeen,
  mergeInbox,
  newestUpdateAt,
  seenAtFromAccount,
  unreadCount,
  type InboxItem,
  type UnreadCounts,
} from "@/lib/updates";
import { useUpdatesStore } from "@/store/updates-store";
import type { ChapterLockInputs } from "@/types/states";

// The Updates inbox behind Discover's bell (2026-09-30): new chapters of the
// books on My List, and since 2026-10-06 new stories the reader doesn't follow
// yet. `lib/updates.ts` holds the rules.

/** The phone's "seen" has rehydrated: until then nothing counts as new or seen. */
function useUpdatesHydrated(): boolean {
  return useSyncExternalStore(
    (listener) => useUpdatesStore.persist.onFinishHydration(listener),
    () => useUpdatesStore.persist.hasHydrated(),
  );
}

/** The lists (My List, its chapters, the newest stories) and "seen", as both the bell and the screen read them. */
function useUpdatesData() {
  const { userId } = useAuth();
  const { user } = useUser();
  const myList = useQuery({ ...libraryItemsByUserOptions(userId ?? ""), enabled: Boolean(userId) });
  const bookIds = useMemo(() => myList.data?.map((item) => item.book_id) ?? [], [myList.data]);
  const updates = useQuery({
    ...updatesOptions(userId ?? "", bookIds),
    enabled: Boolean(userId) && myList.data !== undefined,
  });
  // The newest stories: Discover's own list, under its own key, so there is no
  // request of its own once Discover has loaded, and catalog sync keeps it live.
  const stories = useQuery({
    ...catalogByTabOptions(DISCOVER_TAB.id, DISCOVER_TAB.genre),
    enabled: Boolean(userId),
  });
  // A story that was already there when the account joined is not news to it.
  const joinedAt = user?.createdAt?.getTime() ?? null;
  const onPhone = useUpdatesStore((state) => (userId && state.userId === userId ? state.seenAt : null));
  const onAccount = seenAtFromAccount(user?.unsafeMetadata);
  const seenAt = latestSeen(onPhone, onAccount);
  const hydrated = useUpdatesHydrated();

  /**
   * Moves "seen" to `newest` (a server time): at once on this phone, and on
   * the account when it is behind. Offline, the account catches up the next
   * time Updates opens.
   */
  const markSeen = useCallback(
    (newest: number) => {
      if (!userId) return;
      useUpdatesStore.getState().markSeen(userId, newest);
      if (!user || (onAccount !== null && onAccount >= newest)) return;
      // Deep-merged: nothing else in `unsafeMetadata` changes.
      user
        .updateMetadata({ unsafeMetadata: { updates: { seenAt: new Date(newest).toISOString() } } })
        .catch((error: unknown) => {
          if (__DEV__) console.warn("[updates] couldn't save to the account", error);
        });
    },
    [userId, user, onAccount],
  );

  return { userId, myList, updates, stories, seenAt, joinedAt, hydrated, markSeen };
}

const NONE_UNREAD: UnreadCounts = { chapters: 0, stories: 0 };

/**
 * What is new, by kind: the dot on Discover's bell. Each count is 0 until its
 * own list loads, and the stories wait for My List too, which they leave out.
 */
export function useUnreadUpdates(): UnreadCounts {
  const { myList, updates, stories, seenAt, joinedAt, hydrated } = useUpdatesData();
  return useMemo(() => {
    if (!hydrated || !myList.data) return NONE_UNREAD;
    return {
      chapters: updates.data ? unreadCount(buildUpdates(updates.data, myList.data, seenAt)) : 0,
      stories: stories.data ? unreadCount(buildNewStories(stories.data, myList.data, { joinedAt, seenAt })) : 0,
    };
  }, [hydrated, myList.data, updates.data, stories.data, seenAt, joinedAt]);
}

export type UpdatesView =
  | { status: WaitStatus }
  /** Nothing on My List, and no new story: nothing to follow. */
  | { status: "no-list" }
  /** Nothing new in 30 days. */
  | { status: "empty" }
  | { status: "ready"; items: InboxItem[] };

/**
 * The Updates screen. "New" is measured against "seen" as it was when the
 * screen opened, so the markers stay for this visit while the bell's dot
 * clears at once. Chapters and stories that arrive while it is open are
 * marked seen too.
 */
export function useUpdatesScreen() {
  const { userId, myList, updates, stories, seenAt, joinedAt, hydrated, markSeen } = useUpdatesData();
  const settings = useQuery(appSettingsOptions());
  const unlocks = useQuery({ ...unlocksByUserOptions(userId ?? ""), enabled: Boolean(userId) });
  const entitlement = useEntitlement();

  // "Seen" as it was when the screen first had both lists: undefined until then.
  const [seenAtOpen, setSeenAtOpen] = useState<{ value: number | null } | undefined>(undefined);
  if (seenAtOpen === undefined && hydrated && myList.data && updates.data) setSeenAtOpen({ value: seenAt });

  // Chapters and new stories, as one list. The stories don't hold the screen up:
  // they are Discover's list, usually there already, and join when they arrive.
  const items = useMemo(() => {
    if (!myList.data || !updates.data || !seenAtOpen) return null;
    const chapters = buildUpdates(updates.data, myList.data, seenAtOpen.value);
    const newStories = stories.data
      ? buildNewStories(stories.data, myList.data, { joinedAt, seenAt: seenAtOpen.value })
      : [];
    return mergeInbox(chapters, newStories);
  }, [myList.data, updates.data, stories.data, seenAtOpen, joinedAt]);
  const newest = items === null ? null : newestUpdateAt(items);

  // Only while the screen is in front: a chapter arriving then has been seen.
  useFocusEffect(
    useCallback(() => {
      if (newest !== null) markSeen(newest);
    }, [newest, markSeen]),
  );

  // Once per visit, with how many were new.
  const tracked = useRef(false);
  useEffect(() => {
    if (tracked.current || items === null) return;
    tracked.current = true;
    track("updates_opened", {
      new_chapters: unreadCount(items.filter((item) => item.kind === "chapter")),
      new_stories: unreadCount(items.filter((item) => item.kind === "story")),
    });
  }, [items]);

  const lockInputs: ChapterLockInputs | null =
    unlocks.data && entitlement.data
      ? {
          unlockedChapterIds: new Set(unlocks.data.map((unlock) => unlock.chapter_id)),
          isSubscribed: entitlement.data.active,
        }
      : null;

  let view: UpdatesView;
  let waitingOn: { refetch: () => Promise<unknown> }[] = [];
  if (myList.data === undefined) {
    ({ view, waitingOn } = waitFor([myList]));
  } else if (items === null) {
    ({ view, waitingOn } = waitFor([updates]));
  } else if (items.length === 0) {
    // With nothing on My List there is nothing to follow; otherwise nothing is new.
    view = myList.data.length === 0 ? { status: "no-list" } : { status: "empty" };
  } else {
    view = { status: "ready", items };
  }

  function retry() {
    for (const query of waitingOn) void query.refetch();
  }

  return { view, retry, lockInputs, publicCdnDomain: settings.data?.public_cdn_domain ?? null };
}
