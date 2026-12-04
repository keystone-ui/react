/**
 * Demos whose rendering reads the clock cannot be part of a prerendered
 * shell: react-day-picker computes "today" during render, and under Cache
 * Components Next fails the build on `new Date()` in a server-rendered
 * Client Component. Those demos render behind a Suspense boundary instead,
 * so a placeholder prerenders and the real UI appears on hydration.
 *
 * Only a calendar on screen from the start reads the clock: a date picker's
 * calendar waits in a closed popover. This test checks the list against the
 * demo sources; tests/demo-boundaries.built.test.ts checks it against what
 * the build actually rendered.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { demoFiles } from "../demos/files";
import {
  CLIENT_ONLY_DEMO_BOXES,
  clientOnlyDemoBox,
  isClientOnlyDemo,
} from "../lib/client-only-demos";

const DEMOS_DIR = join(import.meta.dirname, "..", "demos");
const CALENDAR_ON_SCREEN = /<Calendar\b/;
const IN_A_POPUP = /<PopoverContent\b/;
const BOX = /\[--demo-h:\d+px\] \[--demo-w:\d+px\]/;

describe("isClientOnlyDemo", () => {
  const sources = Object.entries(demoFiles).map(
    ([key, file]) =>
      [key, readFileSync(join(DEMOS_DIR, file), "utf-8")] as const
  );

  it("covers every demo that shows a calendar outside a popup", () => {
    const onScreen = sources
      .filter(
        ([, source]) =>
          CALENDAR_ON_SCREEN.test(source) && !IN_A_POPUP.test(source)
      )
      .map(([key]) => key);
    expect(onScreen.length).toBeGreaterThan(5);
    expect(onScreen.filter((key) => !isClientOnlyDemo(key))).toEqual([]);
  });

  it("gives every listed demo, all of them real, a box", () => {
    for (const key of Object.keys(CLIENT_ONLY_DEMO_BOXES)) {
      expect(Object.hasOwn(demoFiles, key), key).toBe(true);
      expect(clientOnlyDemoBox(key), key).toMatch(BOX);
    }
  });

  it("leaves date pickers, date inputs and ordinary demos server-rendered", () => {
    expect(isClientOnlyDemo("date-picker-default")).toBe(false);
    expect(isClientOnlyDemo("date-input-default")).toBe(false);
    expect(isClientOnlyDemo("button-default")).toBe(false);
    expect(isClientOnlyDemo("block-signin-01")).toBe(false);
  });
});
