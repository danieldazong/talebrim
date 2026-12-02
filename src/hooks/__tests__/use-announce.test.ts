/// <reference types="jest" />

import { act, createElement, type ReactElement } from "react";
import { AccessibilityInfo } from "react-native";

import { useAnnounce, useAnnounceDownloadsDone } from "@/hooks/use-announce";

// What a screen reader is told when a line appears on its own (prompt 27 step
// 8). Rendered with `react-test-renderer`, which ships with jest-expo: it has
// no types here, and these two hooks are the only thing that uses it.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- untyped, and loaded once, for this test only
const { create } = require("react-test-renderer") as {
  create: (element: ReactElement) => { update: (element: ReactElement) => void; unmount: () => void };
};

// Which screen is in front, as `useIsFocused()` reports it.
let mockFocused = true;
jest.mock("expo-router", () => ({ useIsFocused: () => mockFocused }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});

function Message({ message }: { message: string | null }) {
  useAnnounce(message);
  return null;
}

function Run({ kind }: { kind: string }) {
  useAnnounceDownloadsDone(kind);
  return null;
}

const mounted: ReturnType<typeof create>[] = [];

/** Renders, then re-renders with each next element, inside `act` as React asks. */
function render(...elements: ReactElement[]) {
  let renderer!: ReturnType<typeof create>;
  act(() => {
    renderer = create(elements[0]);
  });
  mounted.push(renderer);
  for (const element of elements.slice(1)) act(() => renderer.update(element));
  return renderer;
}

beforeEach(() => {
  announce.mockClear();
  mockFocused = true;
});

afterEach(() => {
  for (const renderer of mounted.splice(0)) act(() => renderer.unmount());
});

describe("useAnnounce", () => {
  it("says a line when it appears, and again only when it changes", () => {
    render(
      createElement(Message, { message: null }),
      createElement(Message, { message: "Couldn't send your message." }),
      createElement(Message, { message: "Couldn't send your message." }),
      createElement(Message, { message: "You're offline." }),
    );
    expect(announce.mock.calls).toEqual([["Couldn't send your message."], ["You're offline."]]);
  });

  it("says nothing for no line, and says the same words again once the line was cleared", () => {
    render(
      createElement(Message, { message: null }),
      createElement(Message, { message: "" }),
      createElement(Message, { message: "That code isn't right." }),
      createElement(Message, { message: null }),
      createElement(Message, { message: "That code isn't right." }),
    );
    expect(announce.mock.calls).toEqual([["That code isn't right."], ["That code isn't right."]]);
  });

  it("says a line that is there when the screen opens", () => {
    render(createElement(Message, { message: "You're offline. Your message stays here until you send it." }));
    expect(announce).toHaveBeenCalledTimes(1);
  });
});

describe("useAnnounceDownloadsDone", () => {
  it("says it once when a run turns done", () => {
    render(
      createElement(Run, { kind: "ready" }),
      createElement(Run, { kind: "running" }),
      createElement(Run, { kind: "running" }),
      createElement(Run, { kind: "done" }),
      createElement(Run, { kind: "done" }),
    );
    expect(announce.mock.calls).toEqual([["All chapters downloaded."]]);
  });

  it("is silent for progress, and for a book that was already downloaded when the screen opened", () => {
    render(createElement(Run, { kind: "done" }));
    render(createElement(Run, { kind: "ready" }), createElement(Run, { kind: "running" }), createElement(Run, { kind: "ready" }));
    expect(announce).not.toHaveBeenCalled();
  });

  it("is silent while another screen is in front, and does not say it later on coming back", () => {
    const renderer = render(createElement(Run, { kind: "running" }));
    mockFocused = false;
    act(() => renderer.update(createElement(Run, { kind: "done" })));
    mockFocused = true;
    act(() => renderer.update(createElement(Run, { kind: "done" })));
    expect(announce).not.toHaveBeenCalled();
  });

  it("is said by the screen in front only, when two are mounted", () => {
    // M4 stays mounted beneath M9: its own button must not say it as well.
    const beneath = render(createElement(Run, { kind: "running" }));
    mockFocused = false;
    act(() => beneath.update(createElement(Run, { kind: "done" })));
    mockFocused = true;
    render(createElement(Run, { kind: "running" }), createElement(Run, { kind: "done" }));
    expect(announce.mock.calls).toEqual([["All chapters downloaded."]]);
  });
});
