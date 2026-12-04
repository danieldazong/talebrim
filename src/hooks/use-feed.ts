import { useQuery } from "@tanstack/react-query";
import { useCallback, useMemo, useState } from "react";

import { buildCards, cardsAround, holdOrder, type FeedCard } from "@/lib/feed/cards";
import { NO_SIGNALS } from "@/lib/feed/rank";
import { firstEpisodesOptions, seriesListOptions } from "@/lib/queries/series";

export type FeedStatus = "loading" | "error" | "empty" | "ready";

export type Feed = {
  status: FeedStatus;
  /** The cards in their held order; empty until the first build. */
  cards: FeedCard[];
  /** A state's Try again: fetches again and builds the order anew. */
  retry: () => void;
};

/** The held order, with what it was built from. */
type Held = { fresh: FeedCard[] | null; build: number; cards: FeedCard[] | null };

const NO_CARDS: FeedCard[] = [];

/**
 * The Watch feed (architecture § 12.1; D19's Part A): the published series
 * and their first episodes (`seriesListOptions()`, `firstEpisodesOptions()`),
 * ranked once into cards (`buildCards()`). The order then holds still: a
 * catalogue refresh updates each card's rows in place, appends a series new
 * to the catalogue after the last card, and drops a series that left unless
 * it is on screen or next to it (`holdOrder()`); only a state's Try again
 * builds the order again. D21 relies on the held order.
 *
 * `active` says which card is on screen, so a refresh never drops it or its
 * neighbours from under the viewer.
 */
export function useFeed(active: number): Feed {
  const series = useQuery(seriesListOptions());
  const episodes = useQuery(firstEpisodesOptions());
  /** Bumped by `retry()`: the order is built anew. */
  const [build, setBuild] = useState(0);

  // TODO(tastes): D25 passes the viewer's tastes (`viewer_profiles.taste_tag_ids`).
  // TODO(my-list): D22 passes the series on My List.
  // TODO(progress): D21 passes the viewer's history, and adds the resume card.
  const fresh = useMemo(
    () =>
      series.data === undefined || episodes.data === undefined
        ? null
        : buildCards(series.data, episodes.data, NO_SIGNALS),
    [series.data, episodes.data],
  );

  // The held order is adjusted during the render that brings fresh cards
  // (React's "adjusting state when a prop changes"), never in an effect.
  const [held, setHeld] = useState<Held>({ fresh: null, build: 0, cards: null });
  let current = held;
  if (held.fresh !== fresh || held.build !== build) {
    let cards: FeedCard[] | null;
    if (held.build !== build || held.cards === null) {
      // Try again, or the first build: the fresh order as it stands.
      cards = fresh;
    } else if (fresh === null) {
      // The cache emptied (a sign-out clears it): the cards stay until it fills again.
      cards = held.cards;
    } else {
      cards = holdOrder(held.cards, fresh, cardsAround(held.cards, active));
    }
    current = { fresh, build, cards };
    setHeld(current);
  }

  const { refetch: refetchSeries } = series;
  const { refetch: refetchEpisodes } = episodes;
  const retry = useCallback(() => {
    setBuild((count) => count + 1);
    void refetchSeries();
    void refetchEpisodes();
  }, [refetchSeries, refetchEpisodes]);

  const { cards } = current;
  // A failed read shows once the retry has stopped fetching, so Try again shows the loading state meanwhile.
  const failed = (series.isError || episodes.isError) && !series.isFetching && !episodes.isFetching;
  const status: FeedStatus = cards !== null ? (cards.length === 0 ? "empty" : "ready") : failed ? "error" : "loading";

  return { status, cards: cards ?? NO_CARDS, retry };
}
