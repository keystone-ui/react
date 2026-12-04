import type { Decorator } from "@storybook/react-vite";
import { type ReactNode, useLayoutEffect } from "react";

/**
 * Test chrome for the worst-case stories: a fixed-width box that the play
 * test measures, with a plain caption naming the conditions. It is not part
 * of any design under test, so it is styled inline and kept obviously plain.
 */

/** Frame widths in CSS pixels. Inline `px`, so 200% text cannot widen them. */
export const FRAME_WIDTHS = {
  /** The narrowest phone layout. */
  phone: 320,
  /** A component reused in a sidebar column. */
  sidebar: 280,
  /** A desktop content area. */
  wide: 1280,
} as const;

export type FrameWidth = keyof typeof FRAME_WIDTHS;

/** The measured element's attribute (its value is the width name). */
const ROOT_ATTRIBUTE = "data-worst-case-root";

/**
 * Spread into a story for the dark theme: `{ ...DARK, play… }`. It selects
 * the toolbar theme, as button, table and filter-chips stories do, so the
 * `dark` class lands on `<html>` and portaled popups follow it.
 */
export const DARK = { globals: { theme: "dark" } } as const;

export interface WorstCaseFrameProps {
  children?: ReactNode;
  /**
   * Text direction of the measured box. Only the `dir` attribute: components
   * that read a direction from context need their own provider.
   */
  dir?: "ltr" | "rtl";
  /**
   * Root font size multiplier: `2` is the 200% text setting. Text and every
   * `rem` box grow; the frame and any `px` box do not.
   * @default 1
   */
  textScale?: 1 | 2;
  /** @default "phone" */
  width?: FrameWidth;
}

// Root font size is global to the page, and every story in a file shares one
// page, so it is counted: the first scaled frame saves the root's own value
// and the last one to unmount puts it back.
let scaledFrames = 0;
let savedRootFontSize = "";

function useRootTextScale(scale: number) {
  useLayoutEffect(() => {
    if (scale === 1) {
      return;
    }
    const root = document.documentElement;
    if (scaledFrames === 0) {
      savedRootFontSize = root.style.fontSize;
    }
    scaledFrames += 1;
    root.style.fontSize = `${scale * 100}%`;
    return () => {
      scaledFrames -= 1;
      if (scaledFrames === 0) {
        root.style.fontSize = savedRootFontSize;
      }
    };
  }, [scale]);
}

/**
 * A fixed-width box for a worst-case story. Measure it with
 * `expectNoOverflow(worstCaseRoot(canvasElement))`.
 *
 * The frame is not the viewport: media queries and `useIsMobile` still see
 * the page width. For a layout that switches on the viewport, also resize
 * the tester page in the play (`__realPage.viewport(320, 800)`, as the
 * admin-sidebar and chat-01 stories do).
 */
export function WorstCaseFrame({
  children,
  width = "phone",
  dir,
  textScale = 1,
}: WorstCaseFrameProps) {
  useRootTextScale(textScale);
  const px = FRAME_WIDTHS[width];
  const conditions = [
    `${width} ${px}px`,
    dir === "rtl" ? "RTL" : null,
    textScale === 2 ? "200% text" : null,
  ].filter(Boolean);

  return (
    <figure style={{ margin: 16 }}>
      <figcaption
        style={{
          font: "11px/16px ui-monospace, monospace",
          color: "GrayText",
          marginBottom: 4,
        }}
      >
        Worst case · {conditions.join(" · ")}
      </figcaption>
      <div
        data-worst-case-root={width}
        dir={dir}
        style={{ width: px, outline: "1px dashed GrayText" }}
      >
        {children}
      </div>
    </figure>
  );
}

/** The frame as a decorator, for a file whose stories share one frame. */
export function withWorstCaseFrame(
  props: Omit<WorstCaseFrameProps, "children"> = {}
): Decorator {
  return (Story) => (
    <WorstCaseFrame {...props}>
      <Story />
    </WorstCaseFrame>
  );
}

/** Every frame's measured box in the story, in document order. */
export function worstCaseRoots(canvasElement: HTMLElement): HTMLElement[] {
  return [
    ...canvasElement.querySelectorAll<HTMLElement>(`[${ROOT_ATTRIBUTE}]`),
  ];
}

/** The story's one frame's measured box; throws unless there is exactly one. */
export function worstCaseRoot(canvasElement: HTMLElement): HTMLElement {
  const roots = worstCaseRoots(canvasElement);
  if (roots.length !== 1) {
    throw new Error(
      `worstCaseRoot: expected one WorstCaseFrame, found ${roots.length}; use worstCaseRoots()`
    );
  }
  return roots[0];
}
