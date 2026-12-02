import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useReducedMotion } from "./use-reduced-motion";

const REDUCE = "(prefers-reduced-motion: reduce)";

type ChangeListener = (event: MediaQueryListEvent) => void;

/** A media query list the test can flip, which the jsdom polyfill cannot. */
function installMatchMedia(matches: boolean) {
  const listeners = new Set<ChangeListener>();
  let current = matches;
  const list = {
    media: REDUCE,
    get matches() {
      return current;
    },
    addEventListener: (_type: "change", listener: ChangeListener) =>
      listeners.add(listener),
    removeEventListener: (_type: "change", listener: ChangeListener) =>
      listeners.delete(listener),
  };
  const matchMedia = vi.fn(() => list);
  vi.stubGlobal("matchMedia", matchMedia);
  return {
    listeners,
    matchMedia,
    emit(next: boolean) {
      current = next;
      for (const listener of listeners) {
        listener({ matches: next } as MediaQueryListEvent);
      }
    },
  };
}

function renderProbe() {
  const renders: boolean[] = [];
  function Probe() {
    renders.push(useReducedMotion());
    return null;
  }
  const view = render(<Probe />);
  return { renders, unmount: view.unmount };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useReducedMotion", () => {
  it("asks for the reduced-motion preference", () => {
    const media = installMatchMedia(false);
    renderProbe();
    expect(media.matchMedia).toHaveBeenCalledWith(REDUCE);
  });

  it("is true on the first render when the viewer asked for less motion", () => {
    installMatchMedia(true);
    const { renders } = renderProbe();
    expect(renders[0]).toBe(true);
  });

  it("is false when the viewer did not ask", () => {
    installMatchMedia(false);
    const { renders } = renderProbe();
    expect(renders.at(-1)).toBe(false);
  });

  it("follows the preference when it changes", () => {
    const media = installMatchMedia(false);
    const { renders } = renderProbe();
    act(() => media.emit(true));
    expect(renders.at(-1)).toBe(true);
  });

  it("stops listening on unmount", () => {
    const media = installMatchMedia(false);
    const { unmount } = renderProbe();
    expect(media.listeners.size).toBe(1);
    unmount();
    expect(media.listeners.size).toBe(0);
  });
});
