import type * as AuthRouting from "@/lib/auth-routing";

// Sign-in for a guest (D17): the six reasons of architecture § 13.2, and the
// way back once signed in, which acts once for each new session.

const mockRouter = {
  dismissTo: jest.fn(),
  dismissAll: jest.fn(),
  replace: jest.fn(),
  canDismiss: jest.fn(() => true),
};
const mockTrack = jest.fn();

jest.mock("expo-router", () => ({ router: mockRouter }));
jest.mock("@/lib/analytics", () => ({ track: (...args: unknown[]) => mockTrack(...args) }));

/** A fresh module each time: the prompt and the last session are module state. */
function load(): typeof AuthRouting {
  let loaded: typeof AuthRouting | undefined;
  jest.isolateModules(() => {
    loaded = jest.requireActual<typeof AuthRouting>("@/lib/auth-routing");
  });
  if (loaded === undefined) throw new Error("not loaded");
  return loaded;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRouter.canDismiss.mockReturnValue(true);
});

describe("isSignInReason", () => {
  it("knows the six reasons, and nothing else", () => {
    const { isSignInReason, SIGN_IN_REASONS } = load();
    expect([...SIGN_IN_REASONS]).toEqual(["follow", "like", "comment", "unlock", "reward", "profile"]);
    for (const reason of SIGN_IN_REASONS) expect(isSignInReason(reason)).toBe(true);
    for (const value of [undefined, null, "", "purchase", "wallet", "Profile", ["profile"], 1]) {
      expect(isSignInReason(value)).toBe(false);
    }
  });
});

describe("openerHref", () => {
  it("is the path alone when the screen has no search params", () => {
    const { openerHref } = load();
    expect(openerHref("/", {}, ["(tabs)"])).toBe("/");
    expect(openerHref("/profile", {}, ["(tabs)", "profile"])).toBe("/profile");
  });

  it("carries the search params and leaves the path params to the path", () => {
    const { openerHref } = load();
    expect(openerHref("/series/abc", { id: "abc", episode: "5", from: "feed" }, ["series", "[id]"])).toBe(
      "/series/abc?episode=5&from=feed",
    );
    expect(openerHref("/a/b/c", { rest: ["b", "c"], q: "x" }, ["a", "[...rest]"])).toBe("/a/b/c?q=x");
  });

  it("encodes each value and repeats a key for a list", () => {
    const { openerHref } = load();
    expect(openerHref("/search", { q: "a b&c" }, ["search"])).toBe("/search?q=a%20b%26c");
    expect(openerHref("/discover", { tag: ["x", "y"] }, ["(tabs)", "discover"])).toBe("/discover?tag=x&tag=y");
  });
});

describe("routeAfterAuth", () => {
  it("sends signin_completed with the prompt's reason and closes back to the screen that asked", () => {
    const { rememberSignInPrompt, routeAfterAuth } = load();
    rememberSignInPrompt("profile", "/profile");
    routeAfterAuth("sess_1");
    expect(mockTrack).toHaveBeenCalledWith("signin_completed", { reason: "profile" });
    expect(mockRouter.dismissTo).toHaveBeenCalledWith("/profile");
  });

  it("forgets the prompt once used: a later sign-in reports no reason", () => {
    const { rememberSignInPrompt, routeAfterAuth } = load();
    rememberSignInPrompt("like", "/");
    routeAfterAuth("sess_1");
    mockTrack.mockClear();
    routeAfterAuth("sess_2");
    expect(mockTrack).not.toHaveBeenCalled();
    expect(mockRouter.dismissAll).toHaveBeenCalledTimes(1);
  });

  it("acts once for a session, so sso-callback and the sign-in screen never both move", () => {
    const { rememberSignInPrompt, routeAfterAuth } = load();
    rememberSignInPrompt("profile", "/profile");
    routeAfterAuth("sess_1");
    routeAfterAuth("sess_1");
    expect(mockTrack).toHaveBeenCalledTimes(1);
    expect(mockRouter.dismissTo).toHaveBeenCalledTimes(1);
    expect(mockRouter.dismissAll).not.toHaveBeenCalled();
    expect(mockRouter.replace).not.toHaveBeenCalled();
  });

  it("with no prompt, closes every screen above the first, or opens Watch when sign-in was the first", () => {
    const { routeAfterAuth } = load();
    routeAfterAuth("sess_1");
    expect(mockTrack).not.toHaveBeenCalled();
    expect(mockRouter.dismissAll).toHaveBeenCalledTimes(1);

    mockRouter.canDismiss.mockReturnValue(false);
    routeAfterAuth("sess_2");
    expect(mockRouter.replace).toHaveBeenCalledWith("/");
  });

  it("still closes when Clerk said a session was already active (no new id)", () => {
    const { rememberSignInPrompt, routeAfterAuth } = load();
    rememberSignInPrompt("unlock", "/series/abc");
    routeAfterAuth(null);
    expect(mockTrack).toHaveBeenCalledWith("signin_completed", { reason: "unlock" });
    expect(mockRouter.dismissTo).toHaveBeenCalledWith("/series/abc");
  });

  it("closes to the screen's full address, search params included, so the series player keeps its episode (D20)", () => {
    // `dismissTo` runs `popTo`, which replaces the screen's params with the href's: the
    // bare path would leave the player on episode 1 with its end card still up.
    const { rememberSignInPrompt, routeAfterAuth } = load();
    rememberSignInPrompt("unlock", "/series/abc?episode=5&from=feed");
    routeAfterAuth("sess_1");
    expect(mockRouter.dismissTo).toHaveBeenCalledWith("/series/abc?episode=5&from=feed");
    expect(mockRouter.dismissAll).not.toHaveBeenCalled();
  });
});
