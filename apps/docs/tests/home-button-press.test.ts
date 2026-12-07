/**
 * The home page draws its calls to action as links with the library
 * Button's press (`app/(home)/button-press.ts`). The press is copied, not
 * imported: `buttonVariants` lives in a client module, which the server page
 * cannot call. This fails when Button's press changes and the copy does not.
 *
 * Button writes its tokens with inline fallbacks for apps that install its
 * source without base.css; the docs site always loads base.css and writes
 * them bare, so the comparison drops the fallbacks.
 */

import { buttonVariants } from "@keystoneui/react/button";
import { describe, expect, it } from "vitest";

import { BUTTON_PRESS } from "@/app/(home)/button-press";

/** The classes that make the press: timing, scale and touch handling. */
const PRESS =
  /^(?:touch-manipulation|transition-\S+|duration-\S+|ease-\S+|active:scale-\S+)$/;
/** `duration-(--duration-fast,125ms)` → `duration-(--duration-fast)` */
const FALLBACK = /^((?:duration|ease)-\(--[a-z-]+),.*\)$/;

const pressOf = (classes: string) =>
  classes
    .split(" ")
    .filter((name) => PRESS.test(name))
    .map((name) => name.replace(FALLBACK, "$1)"))
    .sort();

describe("the home page's button press", () => {
  it("reads Button's press", () => {
    expect(pressOf(buttonVariants())).toContain("active:scale-[0.98]");
    expect(pressOf(buttonVariants())).toContain("duration-(--duration-fast)");
  });

  it("is Button's press, class for class", () => {
    expect(pressOf(BUTTON_PRESS)).toEqual(pressOf(buttonVariants()));
    expect(BUTTON_PRESS.split(" ").sort()).toEqual(pressOf(BUTTON_PRESS));
  });
});
