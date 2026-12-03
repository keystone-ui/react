import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import Checkpoint01 from "../../docs/demos/blocks/checkpoint-01";
import Context01 from "../../docs/demos/blocks/context-01";
import FileTree01 from "../../docs/demos/blocks/file-tree-01";
import InlineCitation01 from "../../docs/demos/blocks/inline-citation-01";
import ModelSelector01 from "../../docs/demos/blocks/model-selector-01";
import Sources01 from "../../docs/demos/blocks/sources-01";

/**
 * The context and sources AI blocks (sources-01, inline-citation-01,
 * context-01, checkpoint-01, file-tree-01, model-selector-01). They are
 * blocks, not keystone components, so these stories exist to host their
 * interaction tests: expand and collapse, a hover card opened by keyboard
 * focus, the checkpoint's confirm path and the file tree's keyboard.
 */
const meta = {
  title: "Blocks/AiContextBlocks",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type RealUser = typeof import("vitest/browser").userEvent;

/** Vitest's real (Playwright) input; absent when Storybook runs the play. */
const realUser = () =>
  (globalThis as { __realUserEvent?: RealUser }).__realUserEvent;

/** A role query option, kept out of story-name scans. */
const named = (accessibleName: string | RegExp) => ({ name: accessibleName });

const hoverCard = () =>
  document.querySelector<HTMLElement>('[data-slot="hover-card-content"]');

/**
 * Tabs with real input until `target` has the focus, so the browser's own
 * tab order (and `:focus-visible`, which Base UI waits for) is exercised.
 */
async function tabTo(user: RealUser, target: HTMLElement, most = 8) {
  for (let step = 0; step < most && document.activeElement !== target; step++) {
    // biome-ignore lint/performance/noAwaitInLoops: one key press at a time
    await user.tab();
  }
  await expect(target).toHaveFocus();
}

/** The count collapses the list; opening it shows one link per page. */
export const Sources: Story = {
  render: () => <Sources01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", named("Used 4 sources"));
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByRole("link")).toBeNull();

    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const links = await canvas.findAllByRole("link");
    // Five sources with one page cited twice: four links.
    await expect(links).toHaveLength(4);
    await expect(links.map((link) => link.getAttribute("target"))).toEqual([
      "_blank",
      "_blank",
      "_blank",
      "_blank",
    ]);
    await expect(
      links.every((link) =>
        link.textContent?.trimEnd().endsWith("(opens in a new tab)")
      )
    ).toBe(true);
    // A source with no title falls back to its domain, without `www.`.
    await expect(links[3]).toHaveAccessibleName(/^example\.com/);

    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  },
};

/** Every href inside `root`, on any element, link or not. */
const allHrefs = (root: ParentNode) =>
  [...root.querySelectorAll("[href]")].map((element) =>
    element.getAttribute("href")
  );

/**
 * Source URLs come from model output: only an http or https URL becomes a
 * link. A `data:` or `javascript:` source is listed as text. React rewrites
 * only `javascript:` hrefs, so every href is checked, not one bad value.
 */
export const SourcesUntrustedUrls: Story = {
  render: () => (
    <Sources01
      sources={[
        {
          title: "Dialog (modal) pattern",
          url: "https://docs.example.com/patterns/dialog-modal",
        },
        { title: "Injected page", url: "data:text/html,x" },
        { title: "Script link", url: "javascript:alert(1)" },
        { url: "data:text/html,y" },
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", named("Used 4 sources")));
    await expect(await canvas.findByText("Injected page")).toBeVisible();
    await expect(canvas.getByText("Script link")).toBeVisible();
    // An untitled source with no host shows its URL as text.
    await expect(canvas.getByText("data:text/html,y")).toBeVisible();

    const links = canvas.getAllByRole("link");
    await expect(links).toHaveLength(1);
    await expect(links[0]).toHaveAccessibleName(/^Dialog \(modal\) pattern/);
    await expect(allHrefs(canvasElement)).toEqual([
      "https://docs.example.com/patterns/dialog-modal",
    ]);
  },
};

/**
 * A chip sits inside the reply's paragraph as a link to its source.
 * Keyboard focus opens its card, Escape closes it, and Tab moves on to the
 * next chip.
 */
export const InlineCitation: Story = {
  render: () => <InlineCitation01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const chips = canvas.getAllByRole("link");
    await expect(chips).toHaveLength(3);
    const [first, second] = chips as [HTMLElement, HTMLElement];
    await expect(first).toHaveAccessibleName(
      "Source 1: font-display (opens in a new tab)"
    );
    await expect(first.parentElement?.tagName).toBe("P");
    await expect(first).toHaveAttribute(
      "href",
      "https://reference.example.net/css/font-display"
    );
    await expect(hoverCard()).toBeNull();

    const user = realUser();
    if (!user) {
      // Synthetic focus is not :focus-visible, which Base UI waits for.
      return;
    }
    await tabTo(user, first);
    await waitFor(() => expect(hoverCard()).toBeVisible(), { timeout: 2000 });
    const card = hoverCard() as HTMLElement;
    await expect(card).toHaveTextContent("font-display");
    await expect(card).toHaveTextContent(/paints the fallback font first/);
    await expect(
      within(card).getByRole("link", named(/^Open source/))
    ).toHaveAttribute("href", "https://reference.example.net/css/font-display");
    await expect(first).toHaveAttribute("data-popup-open");

    await user.keyboard("{Escape}");
    await waitFor(() => expect(hoverCard()).toBeNull(), { timeout: 2000 });

    await user.tab();
    await expect(second).toHaveFocus();
    await waitFor(() => expect(hoverCard()).toBeVisible(), { timeout: 2000 });
    await expect(hoverCard()).toHaveTextContent("Cumulative Layout Shift");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(hoverCard()).toBeNull(), { timeout: 2000 });
  },
};

/**
 * A citation whose URL is not http or https gets no link: its chip is a
 * button that still opens the card on focus, and the card has no "Open
 * source" link. The https citation beside it stays a link.
 */
export const InlineCitationUntrustedUrls: Story = {
  render: () => (
    <InlineCitation01
      citations={[
        {
          snippet: "A page served from a data URL.",
          title: "Injected page",
          url: "data:text/html,x",
        },
        {
          snippet: "A script URL.",
          title: "Script link",
          url: "javascript:alert(1)",
        },
        {
          snippet: "Scale a local fallback font with size-adjust.",
          title: "Match fallback font metrics with size-adjust",
          url: "https://blog.example.org/fallback-font-metrics",
        },
      ]}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const links = canvas.getAllByRole("link");
    await expect(links).toHaveLength(1);
    await expect(allHrefs(canvasElement)).toEqual([
      "https://blog.example.org/fallback-font-metrics",
    ]);
    const chip = canvas.getByRole("button", named("Source 1: Injected page"));
    await expect(chip.parentElement?.tagName).toBe("P");
    await expect(
      canvas.getByRole("button", named("Source 2: Script link"))
    ).toBeInTheDocument();

    const user = realUser();
    if (!user) {
      // Synthetic focus is not :focus-visible, which Base UI waits for.
      return;
    }
    await tabTo(user, chip);
    await waitFor(() => expect(hoverCard()).toBeVisible(), { timeout: 2000 });
    const card = hoverCard() as HTMLElement;
    await expect(card).toHaveTextContent("Injected page");
    await expect(within(card).queryByRole("link")).toBeNull();
    await expect(allHrefs(card)).toEqual([]);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(hoverCard()).toBeNull(), { timeout: 2000 });
  },
};

/**
 * The trigger's name carries the numbers; keyboard focus opens the card
 * with the bar and the breakdown, and the critical level adds a word to the
 * color.
 */
export const Context: Story = {
  render: () => <Context01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", named(/of context used/));
    await expect(trigger).toHaveAccessibleName(
      "42% of context used, 53.8K of 128K tokens"
    );
    await expect(trigger).toHaveClass("text-muted-foreground");

    const user = realUser();
    if (user) {
      await tabTo(user, trigger);
      await waitFor(() => expect(hoverCard()).toBeVisible(), {
        timeout: 2000,
      });
      const card = hoverCard() as HTMLElement;
      await expect(card).toHaveTextContent("53.8K / 128K tokens");
      await expect(within(card).getByRole("progressbar")).toHaveAttribute(
        "aria-valuenow",
        "42"
      );
      const terms = within(card)
        .getAllByRole("term")
        .map((term) => term.textContent);
      await expect(terms).toEqual(["Input", "Output", "Cached"]);
      await expect(card).not.toHaveTextContent(/Filling up|Almost full/);
      await user.keyboard("{Escape}");
      await waitFor(() => expect(hoverCard()).toBeNull(), { timeout: 2000 });
    }

    await userEvent.click(canvas.getByRole("button", named("Near the limit")));
    await expect(trigger).toHaveAccessibleName(
      "94% of context used, 120.6K of 128K tokens. Almost full"
    );
    await expect(trigger).toHaveClass("text-destructive");

    await userEvent.click(canvas.getByRole("button", named("Long")));
    await expect(trigger).toHaveAccessibleName(/^81% .*\. Filling up$/);
    await expect(trigger.className).toContain("--warning-text");
  },
};

/**
 * Restore asks first. Cancel keeps every message and returns the focus to
 * the button; Restore drops the later messages and moves the focus to
 * Undo, which brings them back.
 */
export const Checkpoint: Story = {
  render: () => <Checkpoint01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const later = "Update the docs to match.";
    // Only the first checkpoint has messages after it to restore.
    const restore = canvas.getByRole("button", named("Restore checkpoint"));
    await expect(
      canvas.getAllByRole("button", named("Restore checkpoint"))
    ).toHaveLength(1);
    await expect(restore).toHaveAccessibleDescription(
      "Checkpoint: Button renamed"
    );

    // Cancel: nothing changes.
    await userEvent.click(restore);
    let dialog = await body.findByRole(
      "alertdialog",
      named("Restore this checkpoint?")
    );
    await expect(dialog).toHaveTextContent(
      "The 2 messages after it are removed."
    );
    await userEvent.click(within(dialog).getByRole("button", named("Cancel")));
    await waitFor(() => expect(body.queryByRole("alertdialog")).toBeNull());
    await expect(canvas.getByText(later)).toBeInTheDocument();
    await waitFor(() => expect(restore).toHaveFocus());

    // Restore: the later turns go and the focus lands on Undo.
    await userEvent.click(restore);
    dialog = await body.findByRole(
      "alertdialog",
      named("Restore this checkpoint?")
    );
    await userEvent.click(within(dialog).getByRole("button", named("Restore")));
    await waitFor(() => expect(body.queryByRole("alertdialog")).toBeNull());
    await expect(canvas.queryByText(later)).toBeNull();
    await expect(canvas.getByText("Restored to Button renamed")).toBeVisible();
    const undo = canvas.getByRole("button", named("Undo"));
    await waitFor(() => expect(undo).toHaveFocus());
    await expect(
      canvas.queryByRole("button", named("Restore checkpoint"))
    ).toBeNull();

    // Undo: the turns come back and the focus returns to Restore.
    await userEvent.click(undo);
    await expect(canvas.getByText(later)).toBeInTheDocument();
    const again = canvas.getByRole("button", named("Restore checkpoint"));
    await waitFor(() => expect(again).toHaveFocus());
  },
};

/**
 * One tab stop; the arrow keys, Home and End move through the visible rows
 * and open and close folders; Enter selects a file.
 */
export const FileTree: Story = {
  render: () => <FileTree01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tree = canvas.getByRole("tree", named("Changed files"));
    const item = (accessibleName: string | RegExp) =>
      within(tree).getByRole("treeitem", named(accessibleName));
    const tabStops = () =>
      within(tree)
        .getAllByRole("treeitem")
        .filter((row) => row.tabIndex === 0);

    // The status is a word, not only a color.
    await expect(item("page.tsx added")).toBeInTheDocument();
    await expect(item("legacy-session.ts deleted")).toBeInTheDocument();
    // Levels and positions, and a folder named by its label alone.
    const settings = item("settings");
    await expect(settings).toHaveAttribute("aria-level", "2");
    await expect(settings).toHaveAttribute("aria-posinset", "1");
    await expect(settings).toHaveAttribute("aria-setsize", "2");
    await expect(settings).toHaveAttribute("aria-expanded", "true");
    await expect(tabStops()).toEqual([item("app")]);

    await userEvent.tab();
    await expect(item("app")).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(settings).toHaveFocus();
    await userEvent.keyboard("{ArrowDown}");
    await expect(item("page.tsx added")).toHaveFocus();
    await expect(tabStops()).toEqual([item("page.tsx added")]);

    // Left moves to the folder, then closes it.
    await userEvent.keyboard("{ArrowLeft}");
    await expect(settings).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(settings).toHaveAttribute("aria-expanded", "false");
    await waitFor(() =>
      expect(
        within(tree).queryByRole("treeitem", named("page.tsx added"))
      ).toBeNull()
    );
    // Down skips the closed folder's files.
    await userEvent.keyboard("{ArrowDown}");
    await expect(item("layout.tsx modified")).toHaveFocus();

    // Right on a closed folder opens it; again moves to its first child.
    await userEvent.keyboard("{ArrowUp}");
    await userEvent.keyboard("{ArrowRight}");
    await expect(settings).toHaveAttribute("aria-expanded", "true");
    await expect(settings).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}");
    await expect(item("page.tsx added")).toHaveFocus();

    await userEvent.keyboard("{End}");
    await expect(item("package.json modified")).toHaveFocus();
    await userEvent.keyboard("{Home}");
    await expect(item("app")).toHaveFocus();

    // Enter selects a file, and only that file.
    await userEvent.keyboard("{End}");
    await userEvent.keyboard("{ArrowUp}");
    await expect(item("legacy-session.ts deleted")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(item("legacy-session.ts deleted")).toHaveAttribute(
      "aria-selected",
      "true"
    );
    await expect(item("package.json modified")).toHaveAttribute(
      "aria-selected",
      "false"
    );

    // Closing a folder with the mouse over the focused row moves the tab
    // stop to that folder.
    await userEvent.click(item("lib"));
    await expect(item("lib")).toHaveAttribute("aria-expanded", "false");
    await expect(tabStops()).toEqual([item("lib")]);
  },
};

/** Each menu is a radio group; the picks go out with the message. */
export const ModelSelector: Story = {
  render: () => <ModelSelector01 />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    const model = canvas.getByRole("button", named("Model: Standard"));
    const effort = canvas.getByRole("button", named("Medium effort"));

    await userEvent.click(model);
    const large = await body.findByRole("menuitemradio", named(/^Large/));
    await expect(
      body.getByRole("menuitemradio", named(/^Standard/))
    ).toHaveAttribute("aria-checked", "true");
    await userEvent.click(large);
    await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    await expect(model).toHaveAccessibleName("Model: Large");

    await userEvent.click(effort);
    await userEvent.click(
      await body.findByRole("menuitemradio", named(/^High/))
    );
    await waitFor(() => expect(body.queryByRole("menu")).toBeNull());
    await expect(effort).toHaveAccessibleName("High effort");

    await userEvent.type(canvas.getByRole("textbox"), "Add a dark mode");
    await userEvent.click(canvas.getByRole("button", named("Send")));
    await expect(await canvas.findByRole("status")).toHaveTextContent(
      "Sent “Add a dark mode” to large at high effort."
    );
  },
};
