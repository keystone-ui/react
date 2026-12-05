/**
 * The theme-color the docs site gives the browser is its `--background`,
 * as painted, in each mode. A token change that leaves lib/theme-color.ts
 * behind would put a white toolbar over a tinted page, or the reverse.
 */
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { THEME_COLOR } from "@/lib/theme-color";

import { renderedRgb } from "./color-math";
import { MODES, tokenSource } from "./css-tokens";

const GLOBAL_CSS = join(import.meta.dirname, "../app/global.css");

function hex(color: string): string {
  const { r, g, b } = renderedRgb(color);
  return `#${[r, g, b]
    .map((channel) =>
      Math.round(channel * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
}

describe("theme-color", () => {
  const tokens = tokenSource(GLOBAL_CSS);

  for (const mode of MODES) {
    it(`is the ${mode} --background as the browser paints it`, () => {
      expect(THEME_COLOR[mode]).toBe(hex(tokens[mode].background));
    });
  }
});
