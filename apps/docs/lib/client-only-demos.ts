/**
 * Demos that must render on the client, not in the prerendered shell.
 *
 * A `Calendar` on screen (react-day-picker) reads the current date during
 * render to mark "today". Under Cache Components, Next fails the build when
 * a Client Component reads `new Date()` while being server-rendered into a
 * static shell, because the SSR value could never match the browser's.
 * Rendering these demos behind a Suspense boundary keeps the shell static
 * and lets the calendar show the real today once hydrated.
 *
 * Only a demo with a calendar on screen from the start belongs here. A date
 * picker keeps its calendar in a closed popover and a date input has none,
 * so they render on the server like any other demo; listing them only made
 * each one paint a placeholder that the real demo then replaced at a
 * different height. tests/demo-boundaries.built.test.ts checks the build
 * output both ways: nothing but a listed demo may be left to the client, and
 * a listed demo the server could have rendered shows up as a boundary the
 * server finished.
 *
 * Each entry is the box the demo paints once hydrated, as `--demo-h` and
 * `--demo-w` on the demo's slot (see components/demo-render.tsx). The slot
 * keeps at least that height and the placeholder takes exactly that box, so
 * nothing under the demo moves when it renders. A calendar showing the
 * current month is four to six weeks tall depending on the month, so its box
 * is a six-week month and the slot never shrinks; the others show a fixed
 * month. e2e/layout-shift.spec.ts compares placeholder and demo.
 */
export const CLIENT_ONLY_DEMO_BOXES: Readonly<Record<string, string>> = {
  "calendar-booked-dates": "[--demo-h:288px] [--demo-w:234px]",
  "calendar-date-time": "[--demo-h:484px] [--demo-w:234px]",
  "calendar-default": "[--demo-h:326px] [--demo-w:234px]",
  "calendar-month-year": "[--demo-h:335px] [--demo-w:244px]",
  "calendar-presets": "[--demo-h:454px] [--demo-w:290px]",
  // Two months: stacked on a phone, side by side from `md` up, as Calendar
  // lays them out.
  "calendar-range":
    "[--demo-h:530px] [--demo-w:234px] md:[--demo-h:288px] md:[--demo-w:460px]",
  "calendar-week-numbers": "[--demo-h:288px] [--demo-w:264px]",
};

export function isClientOnlyDemo(name: string): boolean {
  return Object.hasOwn(CLIENT_ONLY_DEMO_BOXES, name);
}

/** The classes that set a client-only demo's box, or undefined. */
export function clientOnlyDemoBox(name: string): string | undefined {
  return CLIENT_ONLY_DEMO_BOXES[name];
}
