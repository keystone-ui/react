import { Button } from "@keystoneui/react/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  SelectionBar,
  SelectionBarBullet,
  SelectionBarButton,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
  SelectionBarLink,
  SelectionBarSeparator,
} from "@keystoneui/react/selection-bar";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Copy as CopyIcon,
  FileSpreadsheet as FileSpreadsheetIcon,
  Link as LinkIcon,
  Trash as TrashIcon,
} from "lucide-react";
import { useRef, useState } from "react";
import { expect, userEvent, within } from "storybook/test";

const meta = {
  title: "Components/SelectionBar",
  component: SelectionBar,
  parameters: {
    docs: {
      description: {
        component: `
A floating action bar that appears when items are selected in a list or table. Composes a count label, optional "select all" link, and bulk-action buttons in a single dark pill anchored to the bottom of the viewport.

\`\`\`tsx
import {
  SelectionBar,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
  SelectionBarBullet,
  SelectionBarLink,
  SelectionBarButton,
  SelectionBarSeparator,
} from "@keystoneui/react/selection-bar";

<SelectionBar open={selectedCount > 0}>
  <SelectionBarClose onClick={clearSelection} />
  <SelectionBarGroup>
    <SelectionBarLabel>{selectedCount} selected</SelectionBarLabel>
    <SelectionBarBullet />
    <SelectionBarLink onClick={selectAll}>Select all</SelectionBarLink>
  </SelectionBarGroup>
  <SelectionBarButton>Assign</SelectionBarButton>
  <SelectionBarSeparator />
  <SelectionBarButton tone="destructive">Delete</SelectionBarButton>
</SelectionBar>
\`\`\`
`,
      },
    },
  },
  argTypes: {
    open: {
      control: "boolean",
      description:
        "Whether the bar is visible. Drives the enter/exit animation.",
    },
    position: {
      control: "select",
      options: ["fixed", "sticky", "inline"],
      description:
        "`fixed` (default) anchors to the viewport bottom; `sticky` sticks to the bottom of its column; `inline` renders in flow.",
    },
  },
} satisfies Meta<typeof SelectionBar>;

export default meta;
type Story = StoryObj<typeof SelectionBar>;

export const Default: Story = {
  args: {
    open: true,
    position: "inline",
  },
  render: (args) => (
    <div className="flex min-h-[200px] items-end justify-center pb-4">
      <SelectionBar {...args}>
        <SelectionBarClose />
        <SelectionBarGroup>
          <SelectionBarLabel>3 items selected</SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton>Move</SelectionBarButton>
        <SelectionBarButton>Tag</SelectionBarButton>
        <SelectionBarSeparator />
        <SelectionBarButton tone="destructive">
          <TrashIcon />
          Delete
        </SelectionBarButton>
      </SelectionBar>
    </div>
  ),
};

export const WithBulkActions: Story = {
  args: { open: true, position: "inline" },
  render: () => {
    const TOTAL = 20;
    const [count, setCount] = useState(1);

    return (
      <div className="flex min-h-[260px] flex-col items-center justify-end gap-4 pb-4">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-muted/30 px-4 py-3 text-sm">
          <span className="text-muted-foreground">Selected:</span>
          <span className="font-medium tabular-nums">{count}</span>
          <Button onClick={() => setCount(0)} size="xs" variant="outline">
            Clear
          </Button>
          <Button onClick={() => setCount(1)} size="xs" variant="outline">
            Select 1
          </Button>
          <Button onClick={() => setCount(TOTAL)} size="xs" variant="outline">
            Select all
          </Button>
        </div>

        <SelectionBar open={count > 0} position="inline">
          <SelectionBarClose onClick={() => setCount(0)} />
          <SelectionBarGroup>
            <SelectionBarLabel>
              {count} {count === 1 ? "ticket" : "tickets"} selected
            </SelectionBarLabel>
            {count > 0 && count < TOTAL ? (
              <>
                <SelectionBarBullet />
                <SelectionBarLink onClick={() => setCount(TOTAL)}>
                  Select all {TOTAL}
                </SelectionBarLink>
              </>
            ) : null}
          </SelectionBarGroup>

          <DropdownMenu>
            <DropdownMenuTrigger render={<SelectionBarButton />}>
              Change status
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top">
              <DropdownMenuGroup>
                <DropdownMenuItem>Open</DropdownMenuItem>
                <DropdownMenuItem>Pending</DropdownMenuItem>
                <DropdownMenuItem>Resolved</DropdownMenuItem>
                <DropdownMenuItem>Closed</DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <SelectionBarButton>Assign</SelectionBarButton>
          <SelectionBarButton>Priority</SelectionBarButton>
          <SelectionBarSeparator />
          <SelectionBarButton tone="success">
            <FileSpreadsheetIcon />
            Export CSV
          </SelectionBarButton>
          <SelectionBarButton tone="destructive">
            <TrashIcon />
            Delete
          </SelectionBarButton>
        </SelectionBar>
      </div>
    );
  },
};

export const Tones: Story = {
  args: { open: true, position: "inline" },
  render: () => (
    <div className="flex min-h-[220px] flex-col items-center justify-end gap-4 pb-4">
      <SelectionBar open position="inline">
        <SelectionBarClose />
        <SelectionBarGroup>
          <SelectionBarLabel>5 selected</SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton>Approve</SelectionBarButton>
        <SelectionBarButton tone="success">
          <FileSpreadsheetIcon />
          Export
        </SelectionBarButton>
        <SelectionBarButton tone="destructive">
          <TrashIcon />
          Delete
        </SelectionBarButton>
      </SelectionBar>
    </div>
  ),
};

function ShortcutsDemo() {
  const [count, setCount] = useState(3);
  const clear = () => setCount(0);
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-end gap-4 pb-4">
      <input aria-label="Search" className="rounded border px-2" type="text" />
      <SelectionBar onClear={clear} open={count > 0} position="inline">
        <SelectionBarGroup>
          <SelectionBarLabel>{count} selected</SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton onClick={clear} shortcut="E">
          Archive
        </SelectionBarButton>
        <SelectionBarButton onClick={clear} shortcut="U">
          Mark read
        </SelectionBarButton>
        <SelectionBarClose />
      </SelectionBar>
    </div>
  );
}

/** Kbd hints, arrow-key movement, and Escape to clear. */
export const KeyboardShortcuts: Story = {
  args: { open: true, position: "inline" },
  render: () => <ShortcutsDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toolbar = canvas.getByRole("toolbar", { name: /^3 selected$/ });
    const archive = within(toolbar).getByRole("button", { name: /^Archive$/ });
    await expect(archive).toHaveAttribute("aria-keyshortcuts", "E");
    archive.focus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(
      within(toolbar).getByRole("button", { name: /^Mark read$/ })
    ).toHaveFocus();
    // Escape in a text field belongs to the field.
    await userEvent.click(canvas.getByRole("textbox", { name: /^Search$/ }));
    await userEvent.keyboard("{Escape}");
    await expect(toolbar).toBeInTheDocument();
    await expect(
      canvasElement.querySelector('[data-slot="selection-bar"]')
    ).toHaveAttribute("data-state", "open");
  },
};

function ConfirmDemo() {
  const [count, setCount] = useState(2);
  const clear = () => setCount(0);
  return (
    <div className="flex min-h-[220px] items-end justify-center pb-4">
      <SelectionBar onClear={clear} open={count > 0} position="inline">
        <SelectionBarGroup>
          <SelectionBarLabel>{count} selected</SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton
          disabled={count !== 1}
          disabledReason="Select one customer"
        >
          New contract
        </SelectionBarButton>
        <SelectionBarButton doneLabel="Copied">
          <CopyIcon />
          Copy
        </SelectionBarButton>
        <SelectionBarSeparator />
        <SelectionBarButton
          aria-label="Delete"
          confirmLabel={`Delete ${count}?`}
          onClick={clear}
          shape="icon"
          tone="destructive"
        >
          <TrashIcon />
        </SelectionBarButton>
      </SelectionBar>
    </div>
  );
}

/** A confirm step, a done label, and a disabled action that says why. */
export const ConfirmAndFeedback: Story = {
  args: { open: true, position: "inline" },
  render: () => <ConfirmDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /^Copy$/ }));
    await expect(
      canvas.getByRole("button", { name: /^Copied$/ })
    ).toBeInTheDocument();
    await expect(
      canvas.getByRole("button", { name: /^New contract$/ })
    ).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(canvas.getByRole("button", { name: /^Delete$/ }));
    const confirm = canvas.getByRole("button", { name: /^Delete 2\?$/ });
    await expect(confirm).toHaveAttribute("data-confirming");
    await userEvent.click(confirm);
    await expect(
      canvasElement.querySelector('[data-slot="selection-bar"]')
    ).toHaveAttribute("data-state", "closed");
    // The label holds its last count while the bar slides out.
    await expect(
      canvasElement.querySelector('[data-slot="selection-bar"]')
    ).toHaveTextContent("2 selected");
  },
};

const TEST_ONLY: Story["tags"] = ["!dev", "!autodocs"];

const COPY = /^Copy$/;
const COPIED = /^Copied$/;
const COPY_FAILED = /^Copy failed$/;
const COPY_LINK = /^Copy link$/;
const DELETE = /^Delete$/;
const DELETE_PROMPT = /^Delete 2 customers\?$/;

/**
 * A copy that works, then is refused, then works: a browser refuses a
 * clipboard write from a page without focus.
 */
function useAlternatingCopy() {
  const attempts = useRef(0);
  return () => {
    attempts.current += 1;
    return attempts.current % 2 === 1
      ? Promise.resolve()
      : Promise.reject(new Error("Clipboard blocked"));
  };
}

function TransientLabelsBar({ width }: { width: number }) {
  const copy = useAlternatingCopy();
  const copyLink = useAlternatingCopy();
  return (
    <div data-testid={`bar-${width}`} style={{ width }}>
      <SelectionBar open position="inline">
        <SelectionBarGroup>
          <SelectionBarLabel>2 selected</SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton
          doneLabel="Copied"
          failedLabel="Copy failed"
          onClick={copy}
          shortcut="C"
        >
          <CopyIcon />
          Copy
        </SelectionBarButton>
        <SelectionBarButton
          aria-label="Copy link"
          doneLabel="Link copied"
          failedLabel="Couldn't copy the link"
          onClick={copyLink}
          shape="icon"
        >
          <LinkIcon />
        </SelectionBarButton>
        <SelectionBarButton
          confirmLabel="Delete 2 customers?"
          tone="destructive"
        >
          <TrashIcon />
          Delete
        </SelectionBarButton>
      </SelectionBar>
    </div>
  );
}

/**
 * "Copied" and "Copy failed" go back on a timer, with nobody clicking: if the
 * button changed width for them, the centred bar would shrink and every
 * action in it would slide under the pointer. A text button's confirm prompt
 * keeps the width too. Checked wide, and below 42rem where a text button
 * collapses to its icon. A failure is also named, announced and drawn with an
 * alert in the failure tone.
 */
export const TransientLabelsKeepTheBarStill: Story = {
  args: { open: true, position: "inline" },
  tags: TEST_ONLY,
  render: () => (
    <div className="flex flex-col gap-6">
      <TransientLabelsBar width={720} />
      <TransientLabelsBar width={360} />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expectStillBar(canvas.getByTestId("bar-720"), 720);
    await expectStillBar(canvas.getByTestId("bar-360"), 360);
  },
};

const SELECT_ONE_MORE = "Select one more";
const MOVE = "Move";

function CountingBar() {
  const [count, setCount] = useState(1);
  return (
    <div className="flex flex-col items-center gap-6">
      <Button onClick={() => setCount((n) => n + 1)} variant="outline">
        {SELECT_ONE_MORE}
      </Button>
      <SelectionBar open position="inline">
        <SelectionBarClose />
        <SelectionBarGroup>
          <SelectionBarLabel>{count} selected</SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton>{MOVE}</SelectionBarButton>
        <SelectionBarButton tone="destructive">Delete</SelectionBarButton>
      </SelectionBar>
    </div>
  );
}

/**
 * Selecting one more row changes the count. The centred bar must not shift
 * its actions under the pointer for that: within a number of digits, every
 * count takes the same width.
 */
export const CountChangesKeepTheBarStill: Story = {
  args: { open: true, position: "inline" },
  tags: TEST_ONLY,
  render: () => <CountingBar />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const more = canvas.getByRole("button", { name: SELECT_ONE_MORE });
    const actionLeft = () =>
      canvas.getByRole("button", { name: MOVE }).getBoundingClientRect().left;
    const rest = actionLeft();
    for (let count = 2; count <= 9; count++) {
      // biome-ignore lint/performance/noAwaitInLoops: one count at a time
      await userEvent.click(more);
      await expect(
        canvasElement.querySelector('[data-slot="selection-bar-label"]')
      ).toHaveTextContent(`${count} selected`);
      const now = actionLeft();
      await expect(
        Math.abs(now - rest),
        `"${count} selected" moved Move from ${rest} to ${now}`
      ).toBeLessThanOrEqual(0.25);
    }
  },
};

async function expectStillBar(root: HTMLElement, width: number) {
  const scope = within(root);
  const pill = () =>
    root.querySelector('[role="toolbar"]')?.getBoundingClientRect() ??
    new DOMRect();
  if (width < 672) {
    // Below 42rem the text is visually hidden and the icon stays.
    const label = root.querySelector(
      '[data-slot="selection-bar-button-label"]'
    );
    await expect(label && getComputedStyle(label).position).toBe("absolute");
  }
  const rest = pill();
  const still = (step: string) => {
    const now = pill();
    expect(
      Math.abs(now.width - rest.width) <= 1 &&
        Math.abs(now.left - rest.left) <= 1,
      `${width}px, ${step}: bar ${rest.left},${rest.width} -> ${now.left},${now.width}`
    ).toBe(true);
  };

  const copy = scope.getByRole("button", { name: COPY });
  await userEvent.click(copy);
  await scope.findByRole("button", { name: COPIED });
  still("Copied");

  // The second copy is refused.
  await userEvent.click(copy);
  await scope.findByRole("button", { name: COPY_FAILED });
  await expect(copy).toHaveAttribute("data-failed");
  await expect(copy).not.toHaveAttribute("data-done");
  still("Copy failed");
  await expect(
    root.querySelector('[data-slot="selection-bar-status"]')
  ).toHaveTextContent("Copy failed");
  // In the failure tone, not the bar's own ink.
  const alert = copy.querySelector("svg.lucide-circle-alert");
  await expect(alert).not.toBeNull();
  await expect(getComputedStyle(alert as Element).color).not.toBe(
    getComputedStyle(copy).color
  );

  const link = scope.getByRole("button", { name: COPY_LINK });
  await userEvent.click(link);
  await expect(link).toHaveAttribute("data-done");
  still("link copied");

  // An icon button shows the alert alone, and keeps its size.
  await userEvent.click(link);
  await expect(link).toHaveAttribute("data-failed");
  await expect(link.querySelector("svg.lucide-circle-alert")).not.toBeNull();
  still("link copy failed");

  if (width >= 672) {
    // Where it collapses to its icon, the prompt widens the button instead.
    await userEvent.click(scope.getByRole("button", { name: DELETE }));
    await scope.findByRole("button", { name: DELETE_PROMPT });
    still("confirm prompt");
    await userEvent.keyboard("{Escape}");
  }
}
