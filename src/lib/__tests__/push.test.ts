/// <reference types="jest" />

// New-chapter alerts' push client, on Android and iOS. The fake below behaves
// as `expo-notifications` 57.0.21 does on both: every fetch of the device token
// also reports it to the token listeners, through Firebase on Android and
// through APNs on iOS (`PushTokenModule.swift` resolves the fetch, then sends
// the same token as an event). Before the fix of 2026-10-01 that report set off
// the sync again, and offline it never stopped: 33,794 attempts in 12 minutes
// on the owner's phone. iOS is Decisions — 2026-10-06, "iOS alerts as built".

type System = "android" | "ios";
type DeviceToken = { type: string; data: string };
type TokenListener = (token: DeviceToken) => void;
type Permission = { granted: boolean; canAskAgain: boolean };
type TapResponse = { actionIdentifier: string; notification: { request: { identifier: string; content: { data: unknown } } } };
type TapListener = (response: TapResponse) => void;

const MOCK_DEFAULT_ACTION = "expo.modules.notifications.actions.DEFAULT";

const mockListeners = new Set<TokenListener>();
const mockTapListeners = new Set<TapListener>();
const mockPhone = {
  /** The platform the build runs on; "web" stands for anywhere push can't run. */
  os: "android" as System | "web",
  expoGo: false,
  online: false,
  device: "device-token-1",
  /** The report arrives before the fetch's own answer, rather than after. */
  reportFirst: false,
  /** What the system says before the app asks, and after the reader answers the prompt. */
  permission: { granted: false, canAskAgain: true } as Permission,
  afterPrompt: { granted: true, canAskAgain: false } as Permission,
  /** The tap that launched the app, waiting for it (a cold start). */
  launchTap: null as TapResponse | null,
};

/** The reader taps an alert: the system hands the response to every listener. */
function mockTap(response: TapResponse) {
  for (const listener of [...mockTapListeners]) listener(response);
}

function mockReport(token: DeviceToken) {
  for (const listener of [...mockListeners]) listener(token);
}

/** As the native module does: answer, then report the same token. */
async function mockFetchDeviceToken(): Promise<DeviceToken> {
  const token: DeviceToken = { type: mockPhone.os, data: mockPhone.device };
  if (mockPhone.reportFirst) mockReport(token);
  else setTimeout(() => mockReport(token), 0);
  return token;
}

const mockNotifications = {
  setNotificationHandler: jest.fn(),
  addPushTokenListener: jest.fn((listener: TokenListener) => {
    mockListeners.add(listener);
    return { remove: () => mockListeners.delete(listener) };
  }),
  getDevicePushTokenAsync: jest.fn(mockFetchDeviceToken),
  // Fetches the device token itself unless it is handed one, as 57.0.21 does.
  getExpoPushTokenAsync: jest.fn(async (options?: { devicePushToken?: DeviceToken }) => {
    const device = options?.devicePushToken ?? (await mockFetchDeviceToken());
    if (!mockPhone.online) throw new Error('Unable to resolve host "exp.host"');
    return { type: "expo", data: `ExponentPushToken[${device.data}]` };
  }),
  getPermissionsAsync: jest.fn(async () => mockPhone.permission),
  requestPermissionsAsync: jest.fn(async (_request?: unknown) => mockPhone.afterPrompt),
  setNotificationChannelAsync: jest.fn(async () => null),
  deleteNotificationChannelAsync: jest.fn(async () => undefined),
  DEFAULT_ACTION_IDENTIFIER: MOCK_DEFAULT_ACTION,
  addNotificationResponseReceivedListener: jest.fn((listener: TapListener) => {
    mockTapListeners.add(listener);
    return { remove: () => mockTapListeners.delete(listener) };
  }),
  getLastNotificationResponse: jest.fn(() => mockPhone.launchTap),
  clearLastNotificationResponse: jest.fn(() => {
    mockPhone.launchTap = null;
  }),
  AndroidImportance: { HIGH: 4 },
  AndroidNotificationVisibility: { PRIVATE: 0 },
};

const mockLogBox = { ignoreLogs: jest.fn() };

jest.mock("expo-notifications", () => mockNotifications);
jest.mock("expo", () => ({ isRunningInExpoGo: () => mockPhone.expoGo }));
// Only `Platform.OS` changes, per case, and `LogBox` is watched; the rest of
// React Native stays real for the modules that need it.
jest.mock("react-native", () => {
  const actual = jest.requireActual<Record<string, unknown>>("react-native");
  const platform = new Proxy(actual.Platform as object, {
    get: (target, key) => (key === "OS" ? mockPhone.os : Reflect.get(target, key)),
  });
  return new Proxy(actual, {
    get: (target, key) => (key === "Platform" ? platform : key === "LogBox" ? mockLogBox : target[key as string]),
  });
});
jest.mock("expo-constants", () => ({ __esModule: true, default: { easConfig: { projectId: "test-project" } } }));

const mockRpc = jest.fn(async (..._args: unknown[]) => ({ error: null }));
jest.mock("@/lib/supabase", () => ({ supabase: { rpc: (...args: unknown[]) => mockRpc(...args) } }));

type Push = typeof import("@/lib/push");

/**
 * A fresh `lib/push.ts` for the platform in `mockPhone`, with the sync wired as
 * `useAlertsSync()` wires it for a reader with alerts on.
 */
function loadPush(): Push {
  let push: Push | null = null;
  jest.isolateModules(() => {
    push = jest.requireActual<Push>("@/lib/push");
  });
  if (push === null) throw new Error("push didn't load");
  const loaded: Push = push;
  loaded.onPushTokenChange(() => {
    loaded.syncAlerts(true).catch(() => undefined);
  });
  return loaded;
}

/** Lets every report, retry and queued call run. A loop would keep going through all of them. */
async function settle() {
  for (let i = 0; i < 50; i++) await new Promise((resolve) => setTimeout(resolve, 0));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockListeners.clear();
  mockTapListeners.clear();
  Object.assign(mockPhone, {
    os: "android",
    expoGo: false,
    online: false,
    device: "device-token-1",
    reportFirst: false,
    permission: { granted: false, canAskAgain: true },
    afterPrompt: { granted: true, canAskAgain: false },
    launchTap: null,
  });
});

describe.each(["android", "ios"] as const)("the phone's push token on %s", (os) => {
  beforeEach(() => {
    mockPhone.os = os;
    mockPhone.device = `${os}-token-1`;
  });

  it("offline, tries once and stops: the token's own report is no change", async () => {
    const push = loadPush();
    await push.syncAlerts(true).catch(() => undefined);
    await settle();

    expect(mockNotifications.getExpoPushTokenAsync).toHaveBeenCalledTimes(1);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("offline, stops after one more try when the report lands before the fetch answers", async () => {
    mockPhone.reportFirst = true;
    const push = loadPush();
    await push.syncAlerts(true).catch(() => undefined);
    await settle();

    expect(mockNotifications.getExpoPushTokenAsync.mock.calls.length).toBeLessThanOrEqual(2);
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("online, registers once, with the Expo token made from the device token it fetched", async () => {
    mockPhone.online = true;
    const push = loadPush();
    await push.syncAlerts(true);
    await settle();

    expect(mockNotifications.getDevicePushTokenAsync).toHaveBeenCalledTimes(1);
    expect(mockNotifications.getExpoPushTokenAsync).toHaveBeenCalledWith({
      projectId: "test-project",
      devicePushToken: { type: os, data: `${os}-token-1` },
    });
    expect(mockRpc).toHaveBeenCalledTimes(1);
    expect(mockRpc).toHaveBeenCalledWith("set_push_token", {
      p_token: `ExponentPushToken[${os}-token-1]`,
      p_enabled: true,
      p_platform: os,
    });
  });

  it("registers again when the system rotates the token, once", async () => {
    mockPhone.online = true;
    const push = loadPush();
    await push.syncAlerts(true);
    await settle();

    mockPhone.device = `${os}-token-2`;
    mockReport({ type: os, data: `${os}-token-2` });
    await settle();

    expect(mockRpc).toHaveBeenCalledTimes(2);
    expect(mockRpc).toHaveBeenLastCalledWith("set_push_token", {
      p_token: `ExponentPushToken[${os}-token-2]`,
      p_enabled: true,
      p_platform: os,
    });
  });
});

describe("where push runs", () => {
  it.each(["android", "ios"] as const)("runs in the %s app, in the system's own words", (os) => {
    mockPhone.os = os;
    const push = loadPush();

    expect(push.pushAvailable()).toBe(true);
    expect(push.alertsSystem()).toBe(os);
  });

  // Decisions — 2026-10-06, "Alerts in Expo Go on the iPhone".
  it("is off in Expo Go on Android, which has no remote push: every call is a no-op", async () => {
    mockPhone.os = "android";
    mockPhone.expoGo = true;
    mockPhone.online = true;
    const push = loadPush();

    expect(push.pushAvailable()).toBe(false);
    await push.syncAlerts(true);
    expect(await push.requestAlerts()).toBe("can_ask");
    await push.turnOffAlerts();
    await push.releaseAlertsWithin(50);

    expect(mockNotifications.getDevicePushTokenAsync).not.toHaveBeenCalled();
    expect(mockNotifications.requestPermissionsAsync).not.toHaveBeenCalled();
    expect(mockRpc).not.toHaveBeenCalled();
  });

  it("runs in Expo Go on the iPhone, with Expo Go's own token", async () => {
    mockPhone.os = "ios";
    mockPhone.expoGo = true;
    mockPhone.online = true;
    mockPhone.device = "expo-go-apns-token";
    const push = loadPush();

    expect(push.pushAvailable()).toBe(true);
    expect(push.alertsSystem()).toBe("ios");
    expect(await push.requestAlerts()).toBe("granted");
    await settle();

    expect(mockNotifications.getExpoPushTokenAsync).toHaveBeenCalledWith({
      projectId: "test-project",
      devicePushToken: { type: "ios", data: "expo-go-apns-token" },
    });
    expect(mockRpc).toHaveBeenCalledWith("set_push_token", {
      p_token: "ExponentPushToken[expo-go-apns-token]",
      p_enabled: true,
      p_platform: "ios",
    });
  });

  it("keeps the SDK's two Expo Go warnings out of LogBox, and only in Expo Go", async () => {
    mockPhone.os = "ios";
    mockPhone.expoGo = true;
    await loadPush().getAlertsPermission();
    expect(mockLogBox.ignoreLogs).toHaveBeenCalledWith([
      "functionality is not fully supported in Expo Go",
      "Android Push notifications (remote notifications)",
    ]);

    mockLogBox.ignoreLogs.mockClear();
    mockPhone.expoGo = false;
    await loadPush().getAlertsPermission();
    expect(mockLogBox.ignoreLogs).not.toHaveBeenCalled();
  });

  it("is off on the web", async () => {
    mockPhone.os = "web";
    mockPhone.online = true;
    const push = loadPush();

    expect(push.pushAvailable()).toBe(false);
    await push.syncAlerts(true);
    expect(mockNotifications.getDevicePushTokenAsync).not.toHaveBeenCalled();
    expect(mockRpc).not.toHaveBeenCalled();
  });
});

describe("asking for alerts", () => {
  /** What iOS is asked for. Android passes the same object and reads none of it. */
  const ASKED = { ios: { allowAlert: true, allowBadge: false, allowSound: true } };

  it("on Android: makes the channel, drops the first one, asks, and registers", async () => {
    mockPhone.os = "android";
    mockPhone.online = true;
    const push = loadPush();

    expect(await push.requestAlerts()).toBe("granted");
    await settle();

    expect(mockNotifications.setNotificationChannelAsync).toHaveBeenCalledWith(
      "chapter-alerts",
      expect.objectContaining({ importance: 4 }),
    );
    expect(mockNotifications.deleteNotificationChannelAsync).toHaveBeenCalledWith("new-chapters");
    expect(mockNotifications.requestPermissionsAsync).toHaveBeenCalledWith(ASKED);
    expect(mockRpc).toHaveBeenCalledWith("set_push_token", {
      p_token: "ExponentPushToken[device-token-1]",
      p_enabled: true,
      p_platform: "android",
    });
  });

  it("on iOS: makes no channel, asks for the alert and its sound but never a badge, and registers", async () => {
    mockPhone.os = "ios";
    mockPhone.online = true;
    const push = loadPush();

    expect(await push.requestAlerts()).toBe("granted");
    await settle();

    expect(mockNotifications.setNotificationChannelAsync).not.toHaveBeenCalled();
    expect(mockNotifications.deleteNotificationChannelAsync).not.toHaveBeenCalled();
    expect(mockNotifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(mockNotifications.requestPermissionsAsync).toHaveBeenCalledWith(ASKED);
    expect(mockRpc).toHaveBeenCalledWith("set_push_token", {
      p_token: "ExponentPushToken[device-token-1]",
      p_enabled: true,
      p_platform: "ios",
    });
  });

  it.each(["android", "ios"] as const)(
    "a refusal at the prompt on %s is blocked, and registers nothing",
    async (os) => {
      mockPhone.os = os;
      mockPhone.online = true;
      mockPhone.afterPrompt = { granted: false, canAskAgain: false };
      const push = loadPush();

      expect(await push.requestAlerts()).toBe("blocked");
      await settle();

      expect(mockNotifications.getDevicePushTokenAsync).not.toHaveBeenCalled();
      expect(mockRpc).not.toHaveBeenCalled();
    },
  );

  it.each(["android", "ios"] as const)("on %s never shows the prompt again once the system has answered", async (os) => {
    mockPhone.os = os;
    mockPhone.online = true;
    const push = loadPush();

    // Allowed already: registers, with no prompt.
    mockPhone.permission = { granted: true, canAskAgain: true };
    expect(await push.requestAlerts()).toBe("granted");
    await settle();
    expect(mockRpc).toHaveBeenCalledTimes(1);

    // Refused before (iOS shows its prompt once): blocked, with no prompt and no registration.
    mockPhone.permission = { granted: false, canAskAgain: false };
    expect(await push.requestAlerts()).toBe("blocked");
    await settle();
    expect(mockRpc).toHaveBeenCalledTimes(1);

    expect(mockNotifications.requestPermissionsAsync).not.toHaveBeenCalled();
  });
});

describe("releasing the phone's token", () => {
  it.each(["android", "ios"] as const)(
    "a sign-in with alerts off releases it on %s without ever prompting",
    async (os) => {
      mockPhone.os = os;
      mockPhone.online = true;
      const push = loadPush();

      await push.syncAlerts(false);

      expect(mockNotifications.requestPermissionsAsync).not.toHaveBeenCalled();
      expect(mockRpc).toHaveBeenCalledWith("set_push_token", {
        p_token: "ExponentPushToken[device-token-1]",
        p_enabled: false,
        p_platform: os,
      });
    },
  );

  it.each(["android", "ios"] as const)("signing out releases it on %s", async (os) => {
    mockPhone.os = os;
    mockPhone.online = true;
    const push = loadPush();

    await push.releaseAlertsWithin(50);

    expect(mockRpc).toHaveBeenCalledWith("set_push_token", {
      p_token: "ExponentPushToken[device-token-1]",
      p_enabled: false,
      p_platform: os,
    });
  });
});

// A tap on an alert opens the story it names (`useAlertTaps()`), on the phone
// and in Expo Go on the iPhone, where it was seen to open the story after the
// app reconnected (Decisions — 2026-10-06, "Alerts in Expo Go on the iPhone").
describe("tapping an alert", () => {
  const BOOK = "0b6f3c1e-6a4f-4f0e-9d7a-2c1b5e8f9a01";
  const tap = (id: string, data: unknown, actionIdentifier = MOCK_DEFAULT_ACTION): TapResponse => ({
    actionIdentifier,
    notification: { request: { identifier: id, content: { data } } },
  });

  it.each([
    ["android", false],
    ["ios", false],
    ["ios", true],
  ] as const)("on %s (Expo Go: %s) opens the book the alert names, once for each alert", (os, expoGo) => {
    mockPhone.os = os;
    mockPhone.expoGo = expoGo;
    const push = loadPush();
    const opened: string[] = [];
    const stop = push.onAlertOpened((bookId) => opened.push(bookId));

    mockTap(tap("alert-1", { book_id: BOOK }));
    mockTap(tap("alert-1", { book_id: BOOK }));
    expect(opened).toEqual([BOOK]);

    mockTap(tap("alert-2", { book_id: BOOK }));
    expect(opened).toEqual([BOOK, BOOK]);

    stop();
    mockTap(tap("alert-3", { book_id: BOOK }));
    expect(opened).toHaveLength(2);
  });

  it("opens nothing for any other action, or for a book that isn't an id", () => {
    mockPhone.os = "ios";
    const push = loadPush();
    const opened: string[] = [];
    push.onAlertOpened((bookId) => opened.push(bookId));

    mockTap(tap("a", { book_id: BOOK }, "expo.modules.notifications.actions.DISMISS"));
    mockTap(tap("b", { book_id: "../../subscription" }));
    mockTap(tap("c", {}));
    mockTap(tap("d", null));
    expect(opened).toEqual([]);
  });

  it("opens the alert that launched the app, once, and lets it go", () => {
    mockPhone.os = "ios";
    mockPhone.expoGo = true;
    mockPhone.launchTap = tap("cold-start", { book_id: BOOK });
    const push = loadPush();
    const opened: string[] = [];

    push.onAlertOpened((bookId) => opened.push(bookId));
    expect(opened).toEqual([BOOK]);
    expect(mockNotifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);

    // The app starts listening again (a screen remounts): the same alert is not opened twice.
    push.onAlertOpened((bookId) => opened.push(bookId));
    expect(opened).toEqual([BOOK]);
  });

  it("listens to nothing where push can't run", () => {
    mockPhone.os = "android";
    mockPhone.expoGo = true;
    const push = loadPush();
    const opened: string[] = [];

    push.onAlertOpened((bookId) => opened.push(bookId))();
    expect(mockNotifications.addNotificationResponseReceivedListener).not.toHaveBeenCalled();
    expect(opened).toEqual([]);
  });
});
