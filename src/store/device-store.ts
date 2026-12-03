import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { markStoreHydrated, registerHydratingStore } from "@/store/hydration";

const STORE_NAME = "device";
const DEVICE_STORAGE_KEY = "talebrim.store.device";

interface DeviceState {
  /**
   * This phone passed the age check (architecture § 15.3): asked once per
   * phone, before any content. A phone-level setting, so sign-out never
   * clears it (§ 8.8). "I'm under 18" is never stored, so reopening the app
   * asks again.
   */
  ageCheckPassed: boolean;
  passAgeCheck: () => void;
  /** The owner's probe only (`app/health.tsx`): "Ask the age check again". */
  askAgeCheckAgain: () => void;
}

// Registered before the store exists, so `AuthGate` holds the splash until it
// is read: a returning viewer never sees the age check flash. `app/_layout.tsx`
// imports this module, so the registration runs before the gate's first check.
registerHydratingStore(STORE_NAME);

export const useDeviceStore = create<DeviceState>()(
  persist(
    (set) => ({
      ageCheckPassed: false,
      passAgeCheck: () => set({ ageCheckPassed: true }),
      askAgeCheckAgain: () => set({ ageCheckPassed: false }),
    }),
    {
      name: DEVICE_STORAGE_KEY,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ ageCheckPassed: state.ageCheckPassed }),
      version: 1,
      migrate: (persisted) => persisted as Pick<DeviceState, "ageCheckPassed">,
      onRehydrateStorage: () => () => {
        markStoreHydrated(STORE_NAME);
      },
    },
  ),
);
