/// <reference types="jest" />

import { act, createElement, type ReactElement } from "react";
import { AccessibilityInfo } from "react-native";

import { useAnnounce } from "@/hooks/use-announce";

// What a screen reader is told when a line appears on its own (prompt 27 step
// 8). Rendered with `react-test-renderer`, which ships with jest-expo: it has
// no types here, and this hook is the only thing that uses it.
// eslint-disable-next-line @typescript-eslint/no-require-imports -- untyped, and loaded once, for this test only
const { create } = require("react-test-renderer") as {
  create: (element: ReactElement) => { update: (element: ReactElement) => void; unmount: () => void };
};

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility").mockImplementation(() => {});

function Message({ message }: { message: string | null }) {
  useAnnounce(message);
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
