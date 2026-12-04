import { Toaster, toast } from "@keystoneui/react/toast";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, FILE_NAMES } from "./fixtures";
import { WorstCaseFrame } from "./frame";
import { animationsFinished, atViewport, textRects } from "./geometry";

/**
 * Toast under worst-case data, at a 320px viewport (the toast spans it less
 * a 0.5rem gutter), in RTL and at 200% text. Toasts are portaled and share
 * one global manager, so each play opens its toast with an infinite
 * duration, measures it at rest and dismisses it.
 *
 * What Toast renders, and where it comes from:
 *
 * | Value       | Source                      | Limit                      |
 * | ----------- | --------------------------- | -------------------------- |
 * | icon        | `type`                      | 16px                       |
 * | title       | `title`                     | none found                 |
 * | description | `description`               | none found                 |
 * | action      | `action.label`              | none found                 |
 * | cancel      | `cancel.label`              | none found                 |
 * | close       | `closeButton`               | 28px                       |
 *
 * An upload toast names the file; a share toast names the person.
 */
const meta = {
  title: "Testing/Worst case/Toast",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Case {
  action?: string;
  cancel?: string;
  description: string;
  title: string;
}

const DEMO: Case = {
  title: "Upload complete",
  description: "Q3 report.pdf is ready to share.",
  action: "Undo",
};

const WORST: Case = {
  title: `Uploaded ${FILE_NAMES.camera}`,
  description: `Shared with ${EMAILS.long} and 1,283 other people in Northwind Industries Holdings.`,
  action: "Annuler",
  cancel: "Fermer",
};

async function openToast(item: Case) {
  toast.success({
    title: item.title,
    description: item.description,
    duration: Number.POSITIVE_INFINITY,
    action: item.action
      ? { label: item.action, onClick: () => undefined }
      : undefined,
    cancel: item.cancel
      ? { label: item.cancel, onClick: () => undefined }
      : undefined,
  });
  const element = await waitFor(() => {
    const el = document.querySelector<HTMLElement>('[data-slot="toast"]');
    expect(el).not.toBeNull();
    return el as HTMLElement;
  });
  await animationsFinished(element);
  await layoutSettled();
  return element;
}

/**
 * No spill, and the icon and close button sit on the first line of text, not
 * adrift in the middle of a long description.
 */
async function expectToastHolds(item: Case) {
  try {
    const element = await openToast(item);
    expectNoOverflow(element);
    const text = element.querySelector('[data-slot="toast-text"]') as Element;
    const [first] = textRects(text).sort((a, b) => a.top - b.top);
    const firstCenter = first.top + first.height / 2;
    for (const slot of ["toast-icon", "toast-close"]) {
      const part = element.querySelector(`[data-slot="${slot}"]`);
      if (part) {
        const box = part.getBoundingClientRect();
        // biome-ignore lint/performance/noAwaitInLoops: one part at a time
        await expect(
          Math.abs(box.top + box.height / 2 - firstCenter)
        ).toBeLessThanOrEqual(4);
      }
    }
  } finally {
    toast.dismiss();
    await waitFor(() =>
      expect(document.querySelector('[data-slot="toast"]')).toBeNull()
    );
  }
}

export const Demo: Story = {
  render: () => <Toaster />,
  play: async () => {
    await atViewport(320, 640, () => expectToastHolds(DEMO));
  },
};

export const WorstCase: Story = {
  render: () => <Toaster />,
  play: async () => {
    await atViewport(320, 640, () => expectToastHolds(WORST));
    await atViewport(640, 640, () => expectToastHolds(WORST));
  },
};

/** The page in RTL, as an app sets it on `<html>`; put back afterwards. */
export const RightToLeft: Story = {
  render: () => <Toaster />,
  play: async () => {
    const root = document.documentElement;
    const saved = root.dir;
    root.dir = "rtl";
    try {
      await atViewport(320, 640, () => expectToastHolds(WORST));
    } finally {
      root.dir = saved;
    }
  },
};

export const LargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <Toaster />
    </WorstCaseFrame>
  ),
  play: async () => {
    await atViewport(320, 640, () =>
      expectToastHolds({ ...WORST, cancel: undefined })
    );
  },
};
