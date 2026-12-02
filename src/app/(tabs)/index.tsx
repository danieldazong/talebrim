import { keepPreviousData, useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useBottomTabBarHeight } from "expo-router/tabs";
import { router, useScrollToTop } from "expo-router";
import { useRef } from "react";
import { ScrollView } from "react-native";

import { Screen } from "@/components/ui";
import { CarouselSection } from "@/components/discover/carousel-section";
import { DiscoverHeader } from "@/components/discover/discover-header";
import {
  DiscoverEmptyScreen,
  DiscoverError,
  DiscoverOffline,
  DiscoverSkeleton,
} from "@/components/discover/discover-states";
import { GenreTabStrip } from "@/components/discover/genre-tab-strip";
import { HeroCarousel } from "@/components/discover/hero-carousel";
import { TasteInvite } from "@/components/discover/taste-invite";
import { ContinueSection } from "@/components/library/continue-card";
import { openResumeTarget, useContinue, type ContinueView } from "@/hooks/use-continue";
import { useDiscoverTabs } from "@/hooks/use-discover-tabs";
import { useDownloadEntries } from "@/hooks/use-downloads";
import { useHeroBooks } from "@/hooks/use-hero-carousel";
import { usePickedForYou, type PickedForYouView } from "@/hooks/use-picked-for-you";
import { DISCOVER_TAB } from "@/lib/discover-tabs";
import { booksBeyondHero } from "@/lib/hero";
import { appSettingsOptions } from "@/lib/queries/app-settings";
import { catalogByTabOptions, newAudioReleasesOptions } from "@/lib/queries/catalog";
import type { CarouselBookRow } from "@/types/catalog";

// M3 Discover — AGENTS.md prompt 11. Reads `books_catalog` through the
// fetchers in `lib/queries/catalog.ts`; `data/seed-catalog.ts` (prompt 09) is
// no longer imported here, per that file's own header ("import this ONLY
// from a screen's explicit mock path... once wired to real data, remove the
// import").

export default function Discover() {
  const tabBarHeight = useBottomTabBarHeight();
  // One genre tab per genre a published story carries (`lib/discover-tabs.ts`).
  const { tabs, tab, setTab } = useDiscoverTabs();

  const appSettings = useQuery(appSettingsOptions());
  const tabQuery = useQuery({
    ...catalogByTabOptions(tab.id, tab.genre),
    placeholderData: keepPreviousData,
  });
  const pickedForYou = usePickedForYou();
  const newAudioReleases = useQuery(newAudioReleasesOptions());

  const isPending = tabQuery.isPending;
  const isError = tabQuery.isError;
  // Offline with nothing cached: the query is paused, not loading (prompt 24).
  const isOffline = isPending && tabQuery.fetchStatus === "paused";
  const hasDownloads = useDownloadEntries().length > 0;
  const books = tabQuery.data ?? [];
  // The hero's five, held while Discover is on screen. Null while the list is
  // still the previous tab's placeholder, so a new tab's set waits for its own.
  const heroBooks = useHeroBooks(books, tabQuery.isPlaceholderData ? null : tab.id);
  // A genre tab's stories past the hero's five, so every story is found under
  // its genre. Not while the list is still the previous tab's placeholder.
  const moreBooks = tab.genre !== null && !tabQuery.isPlaceholderData ? booksBeyondHero(books, heroBooks) : [];
  // Where the reader left off, first on the Discover tab: a returning reader
  // resumes without going to Library. Genre tabs don't show it.
  const continueView = useContinue("books").view;

  function openBook(id: string) {
    router.push({ pathname: "/book/[id]", params: { id } });
  }

  function retry() {
    tabQuery.refetch();
    pickedForYou.retry();
    newAudioReleases.refetch();
  }

  return (
    // `edges=["top"]` only — the tab bar already carries its own bottom
    // safe-area inset (prompt 08), so keeping Screen's bottom edge here
    // would double-pad the bottom (prompt 09 step 1).
    <Screen edges={["top"]}>
      <DiscoverHeader onPressSearch={() => router.push("/search")} />
      <GenreTabStrip tabs={tabs} value={tab.id} onChange={setTab} />

      {isOffline ? (
        <DiscoverOffline onOpenDownloads={hasDownloads ? () => router.push("/downloads") : null} />
      ) : isPending ? (
        <DiscoverSkeleton />
      ) : isError ? (
        <DiscoverError onRetry={retry} />
      ) : books.length === 0 ? (
        <DiscoverEmptyScreen onRetry={retry} />
      ) : (
        <DiscoverContent
          heroBooks={heroBooks}
          more={moreBooks.length > 0 ? { title: `More in ${tab.label}`, books: moreBooks } : null}
          continueView={tab.id === DISCOVER_TAB.id ? continueView : { status: "hidden" }}
          pickedForYou={pickedForYou.view}
          onRetryPickedForYou={pickedForYou.retry}
          newAudioReleases={newAudioReleases}
          publicCdnDomain={appSettings.data?.public_cdn_domain ?? null}
          onOpenBook={openBook}
          bottomPadding={tabBarHeight}
        />
      )}
    </Screen>
  );
}

type DiscoverContentProps = {
  /** The tab's newest stories for the hero carousel (`useHeroBooks()`). */
  heroBooks: CarouselBookRow[];
  /** A genre tab's stories past the hero's five, under their own heading; null when there are none. */
  more: { title: string; books: CarouselBookRow[] } | null;
  continueView: ContinueView;
  /** "Picked for You" resolves its own state (the rail, the invitation, or nothing), not the parent tab query's: a sibling section still loading must render its own skeleton, not an empty state. */
  pickedForYou: PickedForYouView;
  onRetryPickedForYou: () => void;
  /** Passed as the live query result, not just `.data`, for the same reason. */
  newAudioReleases: UseQueryResult<CarouselBookRow[]>;
  publicCdnDomain: string | null;
  onOpenBook: (id: string) => void;
  bottomPadding: number;
};

function DiscoverContent({
  heroBooks,
  more,
  continueView,
  pickedForYou,
  onRetryPickedForYou,
  newAudioReleases,
  publicCdnDomain,
  onOpenBook,
  bottomPadding,
}: DiscoverContentProps) {
  const continueHeading =
    continueView.status === "ready" && continueView.card.mode === "audio" ? "Continue Listening" : "Continue Reading";
  // A tap on Discover's tab while Discover is on screen scrolls back to the top.
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);

  return (
    // paddingTop 8: the tab strip already ends 8dp below its underline, so the
    // first section starts 16dp under it, as in material/3.png.
    <ScrollView
      ref={scrollRef}
      className="no-scrollbar"
      contentContainerStyle={{ gap: 24, paddingTop: 8, paddingBottom: bottomPadding + 16 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Its resume button is `secondary`: the hero's "Read or Listen" is
          this screen's one ember action. */}
      <ContinueSection
        view={continueView}
        heading={continueHeading}
        onOpenBook={onOpenBook}
        onResume={(target) => openResumeTarget(target, "discover")}
        resumeVariant="secondary"
      />

      {heroBooks.length > 0 ? (
        // Keyed by its stories, so a new set starts again at the first.
        <HeroCarousel
          key={heroBooks.map((book) => book.id).join()}
          books={heroBooks}
          publicCdnDomain={publicCdnDomain}
          onPressBook={onOpenBook}
        />
      ) : null}

      {more ? (
        <CarouselSection
          title={more.title}
          books={more.books}
          publicCdnDomain={publicCdnDomain}
          onPressBook={onOpenBook}
          emptyLabel="No more stories in this genre yet."
        />
      ) : null}

      {/* Ranked on the phone from the reader's picks and habits (`lib/recommend.ts`).
          A reader we know nothing about gets an invitation, never a list of the
          newest stories under this heading; picks that match no story yet get
          no rail. No "See all": every pick is already on the rail. */}
      {pickedForYou.status === "invite" ? (
        <TasteInvite onChoose={() => router.push({ pathname: "/your-genres", params: { from: "discover" } })} />
      ) : pickedForYou.status === "hidden" ? null : (
        <CarouselSection
          title="Picked for You"
          books={pickedForYou.status === "ranked" ? pickedForYou.books : []}
          captions={pickedForYou.status === "ranked" ? pickedForYou.captions : undefined}
          isLoading={pickedForYou.status === "loading"}
          isOffline={pickedForYou.status === "offline"}
          isError={pickedForYou.status === "failed"}
          onRetry={onRetryPickedForYou}
          publicCdnDomain={publicCdnDomain}
          onPressBook={onOpenBook}
          emptyLabel="Nothing to pick for you yet."
        />
      )}

      {/* "Trending Now" is not drawn: there is no view-counts or reads table to
          rank it by (NO BACKING METRIC, AGENTS.md Data Contract), and an empty
          rail says nothing. It comes back with the metric (Decisions —
          2026-10-08, "Picked for You as built"). */}

      <CarouselSection
        title="New Audio Releases"
        books={newAudioReleases.data ?? []}
        isLoading={newAudioReleases.isPending}
        isOffline={newAudioReleases.isPending && newAudioReleases.fetchStatus === "paused"}
        isError={newAudioReleases.isError}
        onRetry={() => newAudioReleases.refetch()}
        publicCdnDomain={publicCdnDomain}
        onPressBook={onOpenBook}
        emptyLabel="No audio releases yet."
        scrollingTitles
      />
    </ScrollView>
  );
}
