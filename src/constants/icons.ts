import type { AndroidSymbol, SFSymbol } from "expo-symbols";

/**
 * One meaning, drawn on both phones: an SF Symbol on iOS, a Material Symbol on
 * Android (design § 7; Expo's rule: "never SF-only iconography").
 */
export type SymbolPair = {
  ios: SFSymbol;
  android: AndroidSymbol;
  /** Drawn mirrored on Android, where Material has no curved arrow pointing right. */
  mirrorOnAndroid?: true;
};

/**
 * Every symbol the app draws, by meaning: design § 7's rows. Screens name a
 * key here and never write a symbol name inline (`Icon`). Outline when idle,
 * filled when selected or on; `…Selected` and `…On` are the filled ones.
 *
 * The SF Symbol names are checked against SF Symbols 4.2, the app's iOS 16.4
 * floor (`types/sf-symbols.d.ts`); every one here dates from 1.0 or 2.0.
 * Android's static Material Symbols font has one glyph per icon, outlined:
 * `favorite` draws the same as `favorite_border`, and `bookmark` as
 * `bookmark_border` (checked in the font file, D16).
 */
export const ICONS = {
  // The tabs.
  watch: { ios: "play.rectangle", android: "smart_display" },
  watchSelected: { ios: "play.rectangle.fill", android: "smart_display" },
  discover: { ios: "square.grid.2x2", android: "grid_view" },
  discoverSelected: { ios: "square.grid.2x2.fill", android: "grid_view" },
  myList: { ios: "bookmark", android: "bookmark_border" },
  myListSelected: { ios: "bookmark.fill", android: "bookmark" },
  profile: { ios: "person.crop.circle", android: "account_circle" },
  profileSelected: { ios: "person.crop.circle.fill", android: "account_circle" },

  // The rail, its sheets and the player.
  addToMyList: { ios: "plus", android: "add" },
  inMyList: { ios: "checkmark", android: "check" },
  comments: { ios: "text.bubble", android: "comment" },
  like: { ios: "heart", android: "favorite_border" },
  liked: { ios: "heart.fill", android: "favorite" },
  postComment: { ios: "arrow.up", android: "arrow_upward" },
  report: { ios: "flag", android: "flag" },
  block: { ios: "nosign", android: "block" },
  copy: { ios: "doc.on.doc", android: "content_copy" },
  closeSheet: { ios: "xmark", android: "close" },
  episodes: { ios: "square.grid.3x3", android: "apps" },
  /** The Episodes sheet's watched tile (D20): the same glyph as `inMyList`, another meaning. */
  watched: { ios: "checkmark", android: "check" },
  /** The series player's "Episode 7 of 66" capsule, which opens the Episodes sheet (D20). */
  openEpisodes: { ios: "chevron.down", android: "expand_more" },
  share: { ios: "arrowshape.turn.up.right", android: "reply", mirrorOnAndroid: true },
  more: { ios: "ellipsis", android: "more_horiz" },
  captions: { ios: "captions.bubble", android: "closed_caption" },
  captionsOn: { ios: "captions.bubble.fill", android: "closed_caption" },
  search: { ios: "magnifyingglass", android: "search" },
  updates: { ios: "bell", android: "notifications" },
  locked: { ios: "lock.fill", android: "lock" },
  unlocked: { ios: "lock.open.fill", android: "lock_open" },
  play: { ios: "play.fill", android: "play_arrow" },
  pause: { ios: "pause.fill", android: "pause" },
  /** A modal's close: down on iOS, Android's back arrow. */
  closeModal: { ios: "chevron.down", android: "arrow_back" },
} as const satisfies Record<string, SymbolPair>;

export type IconName = keyof typeof ICONS;
