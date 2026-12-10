import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { ChatScreen } from "../../docs/demos/blocks/chat-01/chat-screen";

/**
 * chat-01 is a block, not a component: it lives in the docs demos and
 * installs as a copy. These stories host its browser play tests: sending
 * with Enter, stopping a streaming reply, the jump-to-latest button, loading
 * earlier messages, a new chat started from a suggestion, and the `@` and
 * `/` menus over the prompt.
 */
const meta = {
  title: "Blocks/Chat01",
  parameters: { layout: "fullscreen" },
  render: () => (
    <div className="h-[600px]">
      <ChatScreen />
    </div>
  ),
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

type Canvas = ReturnType<typeof within>;

// Accessible names go through these helpers rather than `name:` object
// literals, which lint:stories-demos would read as story names.
function button(canvas: Canvas, label: string | RegExp) {
  return canvas.getByRole("button", { name: label });
}

function queryButton(canvas: Canvas, label: string | RegExp) {
  return canvas.queryByRole("button", { name: label });
}

const SUGGESTIONS = "Suggestions";

function suggestionRow(canvas: Canvas) {
  return canvas.queryByRole("group", { name: SUGGESTIONS });
}

function viewportOf(canvasElement: HTMLElement) {
  const viewport = canvasElement.querySelector<HTMLElement>(
    '[data-slot="message-scroller-viewport"]'
  );
  if (!viewport) {
    throw new Error("viewport not rendered");
  }
  return viewport;
}

function distanceFromBottom(viewport: HTMLElement) {
  return viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
}

/** The text of the last bubble in the thread. */
function lastBubbleText(canvasElement: HTMLElement) {
  const bubbles = canvasElement.querySelectorAll(
    '[data-slot="bubble-content"]'
  );
  return Array.from(bubbles).at(-1)?.textContent ?? "";
}

/** Typing indicator, then the streamed words: a few seconds in all. */
const REPLY_TIMEOUT = { timeout: 15_000 };

/**
 * Enter sends the draft: it lands at the end of the thread, the assistant
 * types, and the reply streams in until Send comes back.
 */
export const SendWithEnter: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole("textbox", { name: /message/i });

    await userEvent.click(field);
    await userEvent.keyboard("Is VAT on the invoice?{Enter}");

    await expect(field).toHaveValue("");
    await waitFor(() =>
      expect(lastBubbleText(canvasElement)).toBe("Is VAT on the invoice?")
    );
    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveAccessibleName("Atlas is typing")
    );
    await expect(button(canvas, "Stop")).toBeVisible();

    // The reply finishes and the prompt is ready again.
    await waitFor(
      () => expect(button(canvas, "Send")).toBeInTheDocument(),
      REPLY_TIMEOUT
    );
    await expect(lastBubbleText(canvasElement)).toMatch(/^I can help with/);
    await expect(button(canvas, "Retry")).toBeVisible();
  },
};

/** Stop ends the reply where it is: the words so far stay, marked Stopped. */
export const StopStreaming: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole("textbox", { name: /message/i });

    await userEvent.click(field);
    await userEvent.keyboard("Tell me about my plan{Enter}");

    // Wait for the first words, then stop part way.
    await waitFor(
      () => expect(lastBubbleText(canvasElement)).toMatch(/^I can/),
      REPLY_TIMEOUT
    );
    await userEvent.click(button(canvas, "Stop"));

    await expect(button(canvas, "Send")).toBeInTheDocument();
    await expect(queryButton(canvas, "Stop")).toBeNull();
    await expect(canvas.getByText("Stopped")).toBeVisible();
    const partial = lastBubbleText(canvasElement);
    await expect(partial.length).toBeGreaterThan(0);

    // Nothing more arrives after the stop.
    await new Promise((resolve) => setTimeout(resolve, 400));
    await expect(lastBubbleText(canvasElement)).toBe(partial);
  },
};

/**
 * Scrolled up, the jump button appears; it takes you back to the latest
 * message and hides again.
 */
export const JumpToLatest: Story = {
  play: async ({ canvasElement }) => {
    const viewport = viewportOf(canvasElement);
    const jump = canvasElement.querySelector<HTMLButtonElement>(
      '[data-slot="message-scroller-button"]'
    );
    if (!jump) {
      throw new Error("jump button not rendered");
    }

    // Opens at the latest message.
    await waitFor(() => expect(distanceFromBottom(viewport)).toBeLessThan(2));
    await expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight);
    await expect(jump).toHaveAttribute("data-active", "false");

    // A wheel first, so the follow-the-reply mode reads it as your scroll.
    viewport.dispatchEvent(
      new WheelEvent("wheel", { bubbles: true, deltaY: -400 })
    );
    viewport.scrollTop = 0;
    viewport.dispatchEvent(new Event("scroll"));
    await waitFor(() => expect(jump).toHaveAttribute("data-active", "true"));
    await expect(jump).toHaveAccessibleName("Scroll to latest message");

    await userEvent.click(jump);
    await waitFor(() => expect(distanceFromBottom(viewport)).toBeLessThan(2), {
      timeout: 3000,
    });
    await waitFor(() => expect(jump).toHaveAttribute("data-active", "false"));
  },
};

/** Earlier messages load above without moving the message you were reading. */
export const LoadEarlierKeepsPlace: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const viewport = viewportOf(canvasElement);
    await waitFor(() => expect(distanceFromBottom(viewport)).toBeLessThan(2));

    const offsetOf = (id: string) => {
      const item = canvasElement.querySelector(`[data-message-id="${id}"]`);
      return (
        (item?.getBoundingClientRect().top ?? 0) -
        viewport.getBoundingClientRect().top
      );
    };
    // Let the opening scroll settle so the scroller has captured the row
    // you are on.
    await new Promise((resolve) => setTimeout(resolve, 250));
    const before = offsetOf("m12");

    await userEvent.click(button(canvas, "Load earlier messages"));
    await waitFor(() =>
      expect(canvas.getByTitle("invoice-2026-11.pdf")).toBeInTheDocument()
    );
    await expect(queryButton(canvas, "Load earlier messages")).toBeNull();
    await waitFor(() =>
      expect(Math.abs(offsetOf("m12") - before)).toBeLessThan(2)
    );
  },
};

/** A new chat is empty, offers suggestions, and a suggestion sends itself. */
export const NewChatSuggestion: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(button(canvas, "New chat"));

    await expect(
      canvas.getByText("How can I help with billing?")
    ).toBeVisible();
    await expect(button(canvas, "New chat")).toBeDisabled();
    const suggestions = suggestionRow(canvas);
    if (!suggestions) {
      throw new Error("suggestions not rendered");
    }
    await userEvent.click(button(within(suggestions), /charged twice/));

    await waitFor(() =>
      expect(lastBubbleText(canvasElement)).toBe("Why was I charged twice?")
    );
    await expect(suggestionRow(canvas)).toBeNull();
    await waitFor(
      () => expect(button(canvas, "Send")).toBeInTheDocument(),
      REPLY_TIMEOUT
    );
    await expect(lastBubbleText(canvasElement)).toMatch(
      /pending authorization/
    );
  },
};

/** The menu's options, read from the page: the menu opens in a portal. */
function optionTexts() {
  return within(document.body)
    .queryAllByRole("option")
    .map((option) => option.textContent);
}

function menuIsOpen() {
  return within(document.body).queryByRole("listbox") !== null;
}

/**
 * `@` opens the people a message can mention, above the prompt. Enter
 * picks one into the text without sending; with the menu closed Enter
 * sends, and the prompt is empty again.
 */
export const MentionWithAt: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole("textbox", { name: /message/i });

    await userEvent.click(field);
    await userEvent.keyboard("Loop in @an");
    await waitFor(() =>
      expect(optionTexts()).toEqual(["ARAna RuizFinance lead"])
    );
    // Enter with the menu open picks, and sends nothing.
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(field).toHaveValue("Loop in @ana "));
    await expect(menuIsOpen()).toBe(false);
    await expect(lastBubbleText(canvasElement)).not.toMatch(/Loop in/);

    // Typing on after the mention keeps the menu closed; Enter sends.
    await userEvent.keyboard("on this{Enter}");
    await waitFor(() =>
      expect(lastBubbleText(canvasElement)).toBe("Loop in @ana on this")
    );
    await expect(field).toHaveValue("");
    await waitFor(
      () => expect(button(canvas, "Send")).toBeDisabled(),
      REPLY_TIMEOUT
    );
  },
};

/**
 * `/` as the first character opens the commands; the word after it narrows
 * them, Tab picks, and a command that starts a message leaves it for you to
 * finish. A `/` anywhere else (and/or) is only text, and Escape closes the
 * menu and keeps what you typed.
 */
export const CommandsWithSlash: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole("textbox", { name: /message/i });

    await userEvent.click(field);
    await userEvent.keyboard("/");
    await waitFor(() => expect(optionTexts()).toHaveLength(5));
    await userEvent.keyboard("inv");
    await waitFor(() =>
      expect(optionTexts()).toEqual([
        "Find an invoiceBy month or invoice number",
      ])
    );
    await userEvent.tab();
    await waitFor(() => expect(field).toHaveValue("Find my invoice for "));
    await expect(field).toHaveFocus();

    await userEvent.keyboard("March and/or April");
    await expect(menuIsOpen()).toBe(false);

    await userEvent.clear(field);
    await userEvent.keyboard("/plan");
    await waitFor(() => expect(optionTexts()).toHaveLength(1));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(menuIsOpen()).toBe(false));
    await expect(field).toHaveValue("/plan");
  },
};

/** /new runs at once: the thread empties as New chat in the header does. */
export const NewChatCommand: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole("textbox", { name: /message/i });

    await userEvent.click(field);
    await userEvent.keyboard("/new");
    await waitFor(() =>
      expect(optionTexts()).toEqual(["New chatStart over with an empty thread"])
    );
    await userEvent.keyboard("{Enter}");
    await waitFor(() =>
      expect(canvas.getByText("How can I help with billing?")).toBeVisible()
    );
    await expect(canvas.getByRole("textbox", { name: /message/i })).toHaveValue(
      ""
    );
  },
};

/** Vitest's tester page; absent when Storybook runs the play. */
interface RealPage {
  viewport: (width: number, height: number) => Promise<void>;
}
const realPage = () => (globalThis as { __realPage?: RealPage }).__realPage;

/** At 360px nothing is wider than the screen, and the prompt still fits. */
export const PhoneWidth: Story = {
  play: async ({ canvasElement }) => {
    const page = realPage();
    if (!page) {
      return;
    }
    // Restore the tester frame's own size afterwards, whatever it was.
    const before = { height: window.innerHeight, width: window.innerWidth };
    try {
      await page.viewport(360, 740);
      await waitFor(() =>
        expect(document.documentElement.clientWidth).toBe(360)
      );
      const overflowing = Array.from(
        canvasElement.querySelectorAll<HTMLElement>("*")
      ).filter((el) => el.getBoundingClientRect().right > 360.5);
      await expect(
        overflowing.map((el) => el.dataset.slot ?? el.tagName)
      ).toEqual([]);
      await expect(button(within(canvasElement), "Send")).toBeVisible();
    } finally {
      await page.viewport(before.width, before.height);
    }
  },
};
