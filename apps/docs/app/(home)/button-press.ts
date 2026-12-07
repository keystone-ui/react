/**
 * The library Button's press, for the links the home page draws as buttons:
 * the scale while held, on Button's timing, with taps that fire at once.
 * Each link pairs its `hover:` color with the same `active:` color, so a
 * phone, which never hovers, still shows the press.
 *
 * Copied from `buttonVariants` rather than imported. It lives in a client
 * module, so the server page cannot call it, and a client wrapper would ship
 * Button's module to a page whose links need two class strings.
 * `tests/home-button-press.test.ts` fails when Button's press changes and
 * this copy does not.
 */
export const BUTTON_PRESS =
  "touch-manipulation transition-[scale,background-color,color,border-color,box-shadow,outline-color] duration-(--duration-fast) ease-(--ease-ks-out) active:scale-[0.98]";
