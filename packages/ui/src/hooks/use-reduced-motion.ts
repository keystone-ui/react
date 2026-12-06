import { useMediaQuery } from "./use-media-query";

const REDUCE = "(prefers-reduced-motion: reduce)";

/**
 * Whether the viewer has asked for reduced motion.
 *
 * Under this preference `base.css` calms transitions and keyframe animations
 * declared in a stylesheet or a class: movement stops, and the library's
 * popups and dialogs keep a short fade. It cannot reach motion outside the
 * cascade, so check the preference with this hook for:
 * - animation run from script: the Web Animations API, `motion`, or a chart
 *   library such as recharts that animates SVG attributes;
 * - a transition written as an inline style (dnd-kit's `transition`, for
 *   one), which outranks every stylesheet rule.
 *
 * False on the server, like every media query: the preference cannot be read
 * without a browser, so one frame of motion is the trade for no hydration
 * mismatch. The client value is there from the first client render.
 */
export function useReducedMotion(): boolean {
  return useMediaQuery(REDUCE);
}
