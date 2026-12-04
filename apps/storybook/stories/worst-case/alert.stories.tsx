import {
  Alert,
  AlertAction,
  AlertDescription,
  AlertTitle,
} from "@keystoneui/react/alert";
import { Button } from "@keystoneui/react/button";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CircleAlertIcon, InfoIcon } from "lucide-react";
import { expect } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { FILE_NAMES, LABELS, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoots } from "./frame";
import { expectNoOverlap } from "./geometry";

/**
 * Alert under worst-case data, at 320px, in a 280px sidebar, in RTL and at
 * 200% text.
 *
 * What Alert renders, and where it comes from:
 *
 * | Value       | Source                     | Limit      |
 * | ----------- | -------------------------- | ---------- |
 * | icon        | a direct `svg` child       | 16px       |
 * | title       | `AlertTitle` children      | none found |
 * | description | `AlertDescription`         | none found |
 * | action      | `AlertAction` (a button)   | none found |
 *
 * Errors name what failed: a file, a URL, a path. Actions get translated.
 */
const meta = {
  title: "Testing/Worst case/Alert",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * `retry` is the error alert's action label. At 200% text, "Réessayer
 * maintenant" is a 293px Button in a 254px alert: Button never wraps its
 * label (P1), so LargeText uses the shorter "Réessayer".
 */
function Alerts({
  worst,
  retry = "Réessayer maintenant",
}: {
  retry?: string;
  worst: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <Alert variant="error">
        <CircleAlertIcon />
        <AlertTitle>
          {worst ? `Upload failed: ${FILE_NAMES.camera}` : "Upload failed"}
        </AlertTitle>
        <AlertDescription>
          {worst
            ? `The webhook at ${URLS.long} returned 502.`
            : "The webhook returned 502. Try again in a minute."}
        </AlertDescription>
        <AlertAction>
          <Button size="xs" variant="outline">
            {worst ? retry : "Retry"}
          </Button>
        </AlertAction>
      </Alert>
      <Alert>
        <AlertTitle>
          {worst ? LABELS.frenchExpansion : "Privacy & security"}
        </AlertTitle>
        <AlertDescription>
          {worst
            ? "Les paramètres de votre espace de travail ont été mis à jour par un administrateur."
            : "Your workspace settings were updated."}
        </AlertDescription>
        <AlertAction>
          <Button size="xs" variant="outline">
            {worst ? "En savoir plus" : "Learn more"}
          </Button>
        </AlertAction>
      </Alert>
      <Alert variant="info">
        <InfoIcon />
        <AlertTitle>
          {worst ? LABELS.germanCompound : "Notification settings"}
        </AlertTitle>
      </Alert>
    </div>
  );
}

/** No spill, and no title or description text under the action. */
async function expectAlertsHold(canvasElement: HTMLElement) {
  await layoutSettled();
  for (const root of worstCaseRoots(canvasElement)) {
    expectNoOverflow(root);
    for (const alert of root.querySelectorAll('[data-slot="alert"]')) {
      const action = alert.querySelector('[data-slot="alert-action"]');
      if (!action) {
        continue;
      }
      const box = alert.getBoundingClientRect();
      const actionBox = action.getBoundingClientRect();
      // biome-ignore lint/performance/noAwaitInLoops: one alert at a time
      await expect(actionBox.left).toBeGreaterThanOrEqual(box.left);
      await expect(actionBox.right).toBeLessThanOrEqual(box.right);
      for (const slot of ["alert-title", "alert-description"]) {
        const part = alert.querySelector(`[data-slot="${slot}"]`);
        if (part) {
          expectNoOverlap(part, action);
        }
      }
    }
  }
}

export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <Alerts worst={false} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectAlertsHold(canvasElement);
    // Kind data: the action sits at the top end of the alert, level with the
    // title, as it did when it was absolutely positioned.
    const [root] = worstCaseRoots(canvasElement);
    const alert = root.querySelector('[data-slot="alert"]') as Element;
    const action = alert.querySelector('[data-slot="alert-action"]') as Element;
    const alertBox = alert.getBoundingClientRect();
    const actionBox = action.getBoundingClientRect();
    await expect(alertBox.right - actionBox.right).toBeLessThanOrEqual(16);
    await expect(actionBox.top - alertBox.top).toBeLessThanOrEqual(14);
  },
};

export const WorstCase: Story = {
  render: () => (
    <div className="flex flex-wrap items-start">
      <WorstCaseFrame>
        <Alerts worst />
      </WorstCaseFrame>
      <WorstCaseFrame width="sidebar">
        <Alerts worst />
      </WorstCaseFrame>
      <WorstCaseFrame dir="rtl">
        <Alerts worst />
      </WorstCaseFrame>
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expectAlertsHold(canvasElement);
    // In RTL the action sits at the inline end, which is the left.
    const rtl = worstCaseRoots(canvasElement)[2];
    const alert = rtl.querySelector('[data-slot="alert"]') as Element;
    const action = alert.querySelector('[data-slot="alert-action"]') as Element;
    await expect(
      action.getBoundingClientRect().left - alert.getBoundingClientRect().left
    ).toBeLessThanOrEqual(16);
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Alerts retry="Réessayer" worst />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectAlertsHold(canvasElement);
  },
};
