/// <reference types="jest" />

// Where billing runs (Decisions — 2026-10-06, "iOS billing as built"): inside
// the Talebrim app on Android or iOS, with that platform's own key, and
// nowhere else. Android's conditions are the ones it has always had: they are
// pinned here so adding iOS can't move them.

type Billing = typeof import("@/lib/revenuecat");

type Where = {
  os: "android" | "ios" | "web";
  expoGo?: boolean;
  androidKey?: string;
  iosKey?: string;
  /** `__DEV__`: a development build. A Test Store key works only there. */
  development?: boolean;
};

/** A fresh `lib/revenuecat.ts`, as it loads on the given platform with the given keys. */
function loadBilling({ os, expoGo = false, androidKey = "", iosKey = "", development = false }: Where): Billing {
  const globals = globalThis as { __DEV__?: boolean };
  const was = {
    android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY,
    ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY,
    development: globals.__DEV__,
  };
  process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY = androidKey;
  process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY = iosKey;
  globals.__DEV__ = development;

  let loaded: Billing | null = null;
  try {
    jest.isolateModules(() => {
      jest.doMock("expo", () => ({ isRunningInExpoGo: () => expoGo }));
      // Only `Platform.OS` changes; the rest of React Native stays real.
      jest.doMock("react-native", () => {
        const actual = jest.requireActual<Record<string, unknown>>("react-native");
        const platform = { ...(actual.Platform as object), OS: os };
        return new Proxy(actual, { get: (target, key) => (key === "Platform" ? platform : target[key as string]) });
      });
      loaded = jest.requireActual<Billing>("@/lib/revenuecat");
    });
  } finally {
    if (was.android === undefined) delete process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
    else process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY = was.android;
    if (was.ios === undefined) delete process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY;
    else process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY = was.ios;
    globals.__DEV__ = was.development;
  }
  if (loaded === null) throw new Error("lib/revenuecat didn't load");
  return loaded;
}

describe("billing on Android (as it has always run)", () => {
  it("runs in the Android app with a Google Play key, in any build", () => {
    for (const development of [false, true]) {
      const billing = loadBilling({ os: "android", androidKey: "goog_example", development });
      expect(billing.billingAvailable()).toBe(true);
      expect(billing.billingStore()).toBe("play");
      expect(billing.inStoreApp()).toBe(true);
    }
  });

  it("is 'coming soon' without a key, and with a Test Store key in a store build", () => {
    for (const where of [
      { os: "android", androidKey: "" },
      { os: "android", androidKey: "test_example", development: false },
    ] as const) {
      const billing = loadBilling(where);
      expect(billing.billingAvailable()).toBe(false);
      expect(billing.inStoreApp()).toBe(true);
      expect(billing.billingUnavailableLine()).toBe("Talebrim Unlimited is coming soon.");
    }
  });

  it("takes the Test Store key in a development build", () => {
    expect(loadBilling({ os: "android", androidKey: "test_example", development: true }).billingAvailable()).toBe(true);
  });

  it("never borrows the iOS key", () => {
    const billing = loadBilling({ os: "android", androidKey: "", iosKey: "appl_example" });
    expect(billing.billingAvailable()).toBe(false);
  });
});

describe("billing on iOS", () => {
  it("runs in the iPhone app with an App Store key, in any build, through the App Store", () => {
    for (const development of [false, true]) {
      const billing = loadBilling({ os: "ios", iosKey: "appl_example", development });
      expect(billing.billingAvailable()).toBe(true);
      expect(billing.billingStore()).toBe("app");
      expect(billing.inStoreApp()).toBe(true);
    }
  });

  it("takes the Test Store key in a development build only", () => {
    expect(loadBilling({ os: "ios", iosKey: "test_example", development: true }).billingAvailable()).toBe(true);
    expect(loadBilling({ os: "ios", iosKey: "test_example", development: false }).billingAvailable()).toBe(false);
  });

  it("is 'coming soon' without a key, and never borrows the Android key", () => {
    const billing = loadBilling({ os: "ios", androidKey: "goog_example", iosKey: "" });
    expect(billing.billingAvailable()).toBe(false);
    expect(billing.inStoreApp()).toBe(true);
    expect(billing.billingUnavailableLine()).toBe("Talebrim Unlimited is coming soon.");
  });
});

describe("billing in Expo Go", () => {
  // The SDK's browser mode: no StoreKit, no Play Billing. It sells the Test
  // Store's simulated purchases, and throws for any other key.
  it("sells simulated Test Store purchases on either platform, worded as the phone's own store", () => {
    for (const os of ["android", "ios"] as const) {
      const billing = loadBilling({ os, expoGo: true, androidKey: "test_example", iosKey: "test_example", development: true });
      expect(billing.billingAvailable()).toBe(true);
      expect(billing.billingStore()).toBe(os === "ios" ? "app" : "play");
      expect(billing.inStoreApp()).toBe(true);
    }
  });

  it("is off for a store's own key, which the SDK's browser mode refuses", () => {
    for (const os of ["android", "ios"] as const) {
      const billing = loadBilling({ os, expoGo: true, androidKey: "goog_example", iosKey: "appl_example", development: true });
      expect(billing.billingAvailable()).toBe(false);
      expect(billing.billingStore()).toBeNull();
      expect(billing.inStoreApp()).toBe(false);
      expect(billing.billingUnavailableLine()).toBe("Subscriptions are available in the Talebrim mobile app.");
    }
  });

  it("is off with no key, and never borrows the other platform's", () => {
    for (const where of [
      { os: "ios", androidKey: "test_example", iosKey: "" },
      { os: "android", androidKey: "", iosKey: "test_example" },
    ] as const) {
      const billing = loadBilling({ ...where, expoGo: true, development: true });
      expect(billing.billingAvailable()).toBe(false);
      expect(billing.billingStore()).toBeNull();
    }
  });

  it("keeps the Test Store key to a development bundle, as everywhere", () => {
    const billing = loadBilling({ os: "ios", expoGo: true, iosKey: "test_example", development: false });
    expect(billing.billingAvailable()).toBe(false);
  });
});

describe("billing where it can't run", () => {
  it("is off on the web", () => {
    const billing = loadBilling({ os: "web", androidKey: "goog_example", iosKey: "appl_example", development: true });
    expect(billing.billingAvailable()).toBe(false);
    expect(billing.billingStore()).toBeNull();
    expect(billing.inStoreApp()).toBe(false);
  });
});
