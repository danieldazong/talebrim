/// <reference types="jest" />

import AsyncStorage from "@react-native-async-storage/async-storage";

import {
  DEFAULT_PLAYER_SETTINGS,
  PLAYER_SETTINGS_STORAGE_KEY,
  readPlayerSettings,
  usePlayerSettingsStore,
} from "@/store/player-settings-store";

// The viewer's playback choices on this phone (D18; architecture § 8.4).

jest.mock("@react-native-async-storage/async-storage", () =>
  jest.requireActual("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

describe("the defaults", () => {
  it("autoplays, saves no data, shows captions at medium, and allows picture-in-picture", () => {
    expect(DEFAULT_PLAYER_SETTINGS).toEqual({
      autoplayNext: true,
      dataSaver: false,
      captionsOn: true,
      captionSize: "medium",
      pictureInPicture: true,
    });
    const { update: _update, ...state } = usePlayerSettingsStore.getState();
    expect(state).toEqual(DEFAULT_PLAYER_SETTINGS);
  });
});

describe("readPlayerSettings, the store's migrate", () => {
  it("keeps saved settings that are what they should be", () => {
    const saved = { autoplayNext: false, dataSaver: true, captionsOn: false, captionSize: "extra_large", pictureInPicture: false };
    expect(readPlayerSettings(saved)).toEqual(saved);
  });

  it("takes the default for each setting missing or of the wrong kind", () => {
    expect(readPlayerSettings({ dataSaver: true, captionSize: "huge", autoplayNext: "no", extra: 1 })).toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      dataSaver: true,
    });
    for (const saved of [undefined, null, "settings", 7, []]) expect(readPlayerSettings(saved)).toEqual(DEFAULT_PLAYER_SETTINGS);
  });

  it("knows the four caption sizes", () => {
    for (const captionSize of ["small", "medium", "large", "extra_large"]) {
      expect(readPlayerSettings({ captionSize }).captionSize).toBe(captionSize);
    }
  });

  it("reads whatever a phone kept under another version", async () => {
    const migrate = usePlayerSettingsStore.persist.getOptions().migrate;
    expect(usePlayerSettingsStore.persist.getOptions().version).toBe(1);
    await expect(Promise.resolve(migrate?.({ dataSaver: true, captionSize: 3 }, 0))).resolves.toEqual({
      ...DEFAULT_PLAYER_SETTINGS,
      dataSaver: true,
    });
  });
});

describe("persisted per phone", () => {
  it("writes the five settings, and nothing else, under its own key", async () => {
    usePlayerSettingsStore.getState().update({ dataSaver: true, captionSize: "large" });
    await new Promise((resolve) => setImmediate(resolve));
    const raw = await AsyncStorage.getItem(PLAYER_SETTINGS_STORAGE_KEY);
    expect(JSON.parse(raw ?? "null")).toEqual({
      state: { ...DEFAULT_PLAYER_SETTINGS, dataSaver: true, captionSize: "large" },
      version: 1,
    });
  });

  it("restores only what it can trust", async () => {
    await AsyncStorage.setItem(
      PLAYER_SETTINGS_STORAGE_KEY,
      JSON.stringify({ state: { captionsOn: false, captionSize: "giant", dataSaver: "yes" }, version: 1 }),
    );
    await usePlayerSettingsStore.persist.rehydrate();
    const { update: _update, ...state } = usePlayerSettingsStore.getState();
    expect(state).toEqual({ ...DEFAULT_PLAYER_SETTINGS, captionsOn: false });
  });
});
