import { useMediaQuery } from "./use-media-query";

const REDUCE = "(prefers-reduced-motion: reduce)";

/**
 * Whether the viewer has asked for reduced motion.
 *
 * `base.css` already stops CSS transitions and animations under this
 * preference. Reach for the hook only for motion that CSS cannot reach:
 * JavaScript-driven animation such as the Web Animations API, or a chart
 * library that animates SVG attributes from script.
 *
 * False on the server, like every media query: the preference cannot be read
 * without a browser, so one frame of motion is the trade for no hydration
 * mismatch. The client value is there from the first client render.
 */
export function useReducedMotion(): boolean {
  return useMediaQuery(REDUCE);
}
