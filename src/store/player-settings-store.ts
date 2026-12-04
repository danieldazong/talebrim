import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { markStoreHydrated, registerHydratingStore } from "@/store/hydration";

const STORE_NAME = "player-settings";
export const PLAYER_SETTINGS_STORAGE_KEY = "talebrim.store.player-settings";

/** The caption sizes: 18, 20, 24 and 28 pt (design § 4.2, § 8). */
export const CAPTION_SIZES = ["small", "medium", "large", "extra_large"] as const;
export type CaptionSize = (typeof CAPTION_SIZES)[number];

/**
 * The viewer's playback choices on this phone (architecture § 8.4; D18). A
 * phone-level setting, so sign-out never clears them (§ 8.8). D29 adds the
 * Settings screen and its rows; the feed and the series player read them from
 * the start.
 */
export type PlayerSettings = {
  /** The next episode plays when one ends (§ 7.5). */
  autoplayNext: boolean;
  /** Shorter buffers, and from D29 a lower quality (§ 6.10). */
  dataSaver: boolean;
  /** Captions over the picture (§ 7.7). */
  captionsOn: boolean;
  captionSize: CaptionSize;
  /** Leaving the app while an episode plays carries on in a floating window (§ 7.6). */
  pictureInPicture: boolean;
};

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  autoplayNext: true,
  dataSaver: false,
  captionsOn: true,
  captionSize: "medium",
  pictureInPicture: true,
};

interface PlayerSettingsState extends PlayerSettings {
  /** Changes the settings given, keeping the rest. */
  update: (changes: Partial<PlayerSettings>) => void;
}

function isCaptionSize(value: unknown): value is CaptionSize {
  return (CAPTION_SIZES as readonly unknown[]).includes(value);
}

/**
 * Saved settings read as untrusted: each one missing or of the wrong kind
 * takes its default. The store's `migrate` and `merge` both read through it,
 * so a setting the phone kept is used only when it is one.
 */
export function readPlayerSettings(saved: unknown): PlayerSettings {
  const fields = typeof saved === "object" && saved !== null ? (saved as Record<string, unknown>) : {};
  const flag = (key: Exclude<keyof PlayerSettings, "captionSize">): boolean => {
    const value = fields[key];
    return typeof value === "boolean" ? value : DEFAULT_PLAYER_SETTINGS[key];
  };
  return {
    autoplayNext: flag("autoplayNext"),
    dataSaver: flag("dataSaver"),
    captionsOn: flag("captionsOn"),
    captionSize: isCaptionSize(fields.captionSize) ? fields.captionSize : DEFAULT_PLAYER_SETTINGS.captionSize,
    pictureInPicture: flag("pictureInPicture"),
  };
}

// Registered before the store exists, so `AuthGate` holds the splash until it
// is read and the first player already uses the saved choices.
// `app/_layout.tsx` imports this module for that.
registerHydratingStore(STORE_NAME);

export const usePlayerSettingsStore = create<PlayerSettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_PLAYER_SETTINGS,
      update: (changes) => set(changes),
    }),
    {
      name: PLAYER_SETTINGS_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state): PlayerSettings => readPlayerSettings(state),
      version: 1,
      migrate: (persisted) => readPlayerSettings(persisted),
      merge: (persisted, current) => ({ ...current, ...readPlayerSettings(persisted) }),
      onRehydrateStorage: () => () => {
        markStoreHydrated(STORE_NAME);
      },
    },
  ),
);
