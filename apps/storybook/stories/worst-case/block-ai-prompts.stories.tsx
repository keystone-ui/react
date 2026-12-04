import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import ModelSelector01 from "../../../docs/demos/blocks/model-selector-01";
import PromptInputToolsDemo from "../../../docs/demos/prompt-input/tools";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { LABELS } from "./fixtures";
import { type FrameWidth, WorstCaseFrame, worstCaseRoot } from "./frame";
import { atViewport } from "./geometry";
import { closePopup, openPopup } from "./popups";
import { expectReadableEllipsis, isCut } from "./readable";

/**
 * The prompt toolbars under worst-case data: model-selector-01 (a model
 * menu and an effort menu beside Attach) and the PromptInput tools demo
 * (Attach, a Search toggle, a microphone and a keyboard hint), at 320px,
 * in RTL and at 200% text.
 *
 * What the toolbars render, and where it comes from:
 *
 * | Value             | Source                          | Limit        |
 * | ----------------- | ------------------------------- | ------------ |
 * | model name        | `groups[].models[].name`        | none found   |
 * | model description | `groups[].models[].description` | none found   |
 * | group label       | `groups[].label`                | none found   |
 * | effort            | fixed: Low, Medium, High        | fixed set    |
 * | tool labels       | the demo's own copy             | fixed        |
 *
 * The worst case: a model named by its provider's full id, which has no
 * space to break at, a description in French, and a group label from a
 * self-hosted deployment.
 */
const meta = {
  title: "Testing/Worst case/Blocks/AI prompts",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const WORST_GROUPS = [
  {
    label: "Self-hosted in your VPC (eu-central-1, dedicated capacity)",
    models: [
      {
        description: LABELS.frenchExpansion,
        id: "llama",
        name: "meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo",
      },
      {
        description:
          "Best for long documents and code review across a whole repository",
        id: "long-context",
        name: "Long context reasoning model (preview, 2M tokens)",
      },
    ],
  },
  { label: "Cloud", models: [{ description: "", id: "s", name: "S" }] },
];

/** Whether two boxes overlap by more than a pixel. */
function overlaps(a: DOMRect, b: DOMRect) {
  return (
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
  );
}

/** No tool sits under Send, Send stays inside the root, labels read in full. */
async function expectToolbarHolds(root: HTMLElement) {
  await layoutSettled();
  const send = root.querySelector('[data-slot="prompt-input-submit"]');
  if (!send) {
    throw new Error("no send button");
  }
  const sendBox = send.getBoundingClientRect();
  const rootBox = root.getBoundingClientRect();
  await expect({
    left: sendBox.left >= rootBox.left - 1,
    right: sendBox.right <= rootBox.right + 1,
  }).toEqual({ left: true, right: true });
  await expect(
    [...root.querySelectorAll('[data-slot="prompt-input-tools"] > *')]
      .filter((tool) => overlaps(tool.getBoundingClientRect(), sendBox))
      .map((tool) => tool.textContent || tool.getAttribute("aria-label"))
  ).toEqual([]);
  expectReadableEllipsis(root);
  expectNoOverflow(root);
}

function modelSelector(width: FrameWidth, dir?: "rtl", textScale?: 1 | 2) {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale} width={width}>
      <ModelSelector01 defaultModel="llama" groups={WORST_GROUPS} />
    </WorstCaseFrame>
  );
}

export const ModelSelectorDemo: Story = {
  render: () => (
    <WorstCaseFrame>
      <ModelSelector01 />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await expectToolbarHolds(worstCaseRoot(canvasElement));
  },
};

/**
 * A model named by its full provider id, at 320px. The model menu lists a
 * French description and a long group label; each item reads in full.
 */
export const ModelSelectorWorstCase: Story = {
  render: modelSelector("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await expectToolbarHolds(root);
    const trigger = within(root).getByRole("button", { name: /Model:/ });
    const popup = await openPopup(trigger, "dropdown-menu-content");
    await layoutSettled();
    // Picking a model means reading its name and what it is for: neither is
    // cut, on a touch screen a title cannot be read.
    await expect(
      [...popup.querySelectorAll('[role="menuitemradio"] *')]
        .filter((element) => isCut(element))
        .map((element) => element.textContent)
    ).toEqual([]);
    expectReadableEllipsis(popup);
    // The separator between groups sits inside the radio group, and bleeds
    // into the menu's padding as every menu separator does.
    expectNoOverflow(popup, {
      ignore: '[data-slot="dropdown-menu-separator"]',
    });
    await closePopup("dropdown-menu-content");
  },
};

export const ModelSelectorWorstCaseRtl: Story = {
  render: modelSelector("phone", "rtl"),
  play: async ({ canvasElement }) => {
    await expectToolbarHolds(worstCaseRoot(canvasElement));
  },
};

export const ModelSelectorWorstCaseLargeText: Story = {
  render: modelSelector("phone", undefined, 2),
  play: async ({ canvasElement }) => {
    await expectToolbarHolds(worstCaseRoot(canvasElement));
  },
};

/** Sending reports the model by name, and a pasted URL wraps. */
export const ModelSelectorSent: Story = {
  render: modelSelector("phone"),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await userEvent.type(
      within(root).getByRole("textbox"),
      "https://example.com/workspaces/acme/projects/q3-launch/docs/9f8e7d6c5b4a{Enter}"
    );
    await layoutSettled();
    await expect(within(root).getByRole("status")).toHaveTextContent(
      "meta-llama/Meta-Llama-3.1-405B-Instruct-Turbo"
    );
    expectNoOverflow(root);
  },
};

/**
 * The PromptInput tools demo on a 320px phone: the keyboard hint is hidden
 * below `sm`, so it is measured at a phone viewport, not only in the frame.
 */
function toolsDemo(textScale?: 1 | 2, dir?: "rtl") {
  return () => (
    <WorstCaseFrame dir={dir} textScale={textScale}>
      <PromptInputToolsDemo />
    </WorstCaseFrame>
  );
}

export const ToolsDemo: Story = {
  render: toolsDemo(),
  play: async ({ canvasElement }) => {
    await atViewport(320, 800, async () => {
      await expectToolbarHolds(worstCaseRoot(canvasElement));
    });
  },
};

export const ToolsDemoLargeText: Story = {
  render: toolsDemo(2),
  play: async ({ canvasElement }) => {
    await atViewport(320, 800, async () => {
      await expectToolbarHolds(worstCaseRoot(canvasElement));
    });
  },
};

export const ToolsDemoRtl: Story = {
  render: toolsDemo(1, "rtl"),
  play: async ({ canvasElement }) => {
    await atViewport(320, 800, async () => {
      await expectToolbarHolds(worstCaseRoot(canvasElement));
    });
  },
};

/**
 * A 320px chat panel on a wide screen: the keyboard hint follows the
 * viewport, so it shows beside Send even though the panel is narrow.
 */
export const ToolsDemoNarrowPanel: Story = {
  render: toolsDemo(),
  play: async ({ canvasElement }) => {
    await atViewport(700, 800, async () => {
      await expectToolbarHolds(worstCaseRoot(canvasElement));
    });
  },
};
