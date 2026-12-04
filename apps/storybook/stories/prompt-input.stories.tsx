import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Kbd } from "@keystoneui/react/kbd";
import { Message, MessageContent } from "@keystoneui/react/message";
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  PromptInputButton,
  type PromptInputStatus,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "@keystoneui/react/prompt-input";
import { Suggestion, Suggestions } from "@keystoneui/react/suggestions";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Globe } from "lucide-react";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";

const meta = {
  title: "Components/PromptInput",
  component: PromptInput,
  parameters: {
    docs: {
      description: {
        component:
          "The field a person types into to message an agent: attachments, an auto-growing textarea and a toolbar with send and stop.",
      },
    },
  },
} satisfies Meta<typeof PromptInput>;

export default meta;
type Story = StoryObj<typeof meta>;

const onSubmit = fn();

export const Default: Story = {
  args: { children: null },
  render: () => (
    <PromptInput className="max-w-lg" onSubmit={onSubmit}>
      <PromptInputAttachments />
      <PromptInputTextarea placeholder="Ask about an order" />
      <PromptInputToolbar>
        <PromptInputTools>
          <PromptInputAttachButton />
        </PromptInputTools>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onSubmit.mockClear();
    const textbox = canvas.getByRole("textbox", { name: /^Message$/ });
    const send = canvas.getByRole("button", { name: /^Send$/ });
    await expect(send).toBeDisabled();

    // Shift+Enter adds a line and does not send.
    await userEvent.click(textbox);
    await userEvent.keyboard("Line one{Shift>}{Enter}{/Shift}line two");
    await expect(textbox).toHaveValue("Line one\nline two");
    await expect(onSubmit).not.toHaveBeenCalled();
    await expect(send).toBeEnabled();

    // Enter sends and clears.
    await userEvent.keyboard("{Enter}");
    await expect(onSubmit).toHaveBeenCalledWith({
      text: "Line one\nline two",
      files: [],
    });
    await expect(textbox).toHaveValue("");
  },
};

function sampleFiles() {
  return [
    new File([new Uint8Array(218_000)], "invoice-4821.pdf", {
      type: "application/pdf",
    }),
    new File([new Uint8Array(18_400)], "orders.csv", { type: "text/csv" }),
  ];
}

const onAttachSubmit = fn();

export const Attachments: Story = {
  args: { children: null },
  render: () => (
    <PromptInput
      className="max-w-lg"
      defaultFiles={sampleFiles()}
      onSubmit={onAttachSubmit}
    >
      <PromptInputAttachments />
      <PromptInputTextarea placeholder="Describe the problem" />
      <PromptInputToolbar>
        <PromptInputTools>
          <PromptInputAttachButton />
        </PromptInputTools>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onAttachSubmit.mockClear();
    await userEvent.click(
      canvas.getByRole("button", { name: /^Remove orders\.csv$/ })
    );
    await expect(canvas.queryByTitle("orders.csv")).not.toBeInTheDocument();
    // Focus lands in the textarea, not on the body.
    await expect(
      canvas.getByRole("textbox", { name: /^Message$/ })
    ).toHaveFocus();
    // A file alone can be sent.
    await userEvent.click(canvas.getByRole("button", { name: /^Send$/ }));
    await expect(onAttachSubmit).toHaveBeenCalledTimes(1);
    const [message] = onAttachSubmit.mock.calls[0] as [
      { files: File[]; text: string },
    ];
    await expect(message.files.map((f) => f.name)).toEqual([
      "invoice-4821.pdf",
    ]);
    await expect(
      canvas.queryByTitle("invoice-4821.pdf")
    ).not.toBeInTheDocument();
  },
};

const onStop = fn();

function StreamingPrompt() {
  const [status, setStatus] = useState<PromptInputStatus>("ready");
  return (
    <PromptInput
      className="max-w-lg"
      onStop={() => {
        onStop();
        setStatus("ready");
      }}
      onSubmit={() => setStatus("streaming")}
      status={status}
    >
      <PromptInputTextarea placeholder="Send a message, then stop the reply" />
      <PromptInputToolbar>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

export const Streaming: Story = {
  args: { children: null },
  render: () => <StreamingPrompt />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onStop.mockClear();
    const textbox = canvas.getByRole("textbox", { name: /^Message$/ });
    await userEvent.click(textbox);
    await userEvent.keyboard("Refund it{Enter}");

    const stop = await canvas.findByRole("button", { name: /^Stop$/ });
    await expect(canvas.queryByRole("button", { name: /^Send$/ })).toBeNull();

    // While streaming, Enter does not send; the draft stays editable.
    await userEvent.click(textbox);
    await userEvent.keyboard("Next{Enter}");
    await expect(textbox).toHaveValue("Next");
    await expect(canvas.getByRole("button", { name: /^Stop$/ })).toBe(stop);

    await userEvent.click(stop);
    await expect(onStop).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: /^Send$/ })).toBeEnabled()
    );
  },
};

export const Tools: Story = {
  args: { children: null },
  render: () => (
    <PromptInput className="max-w-lg" onSubmit={() => undefined}>
      <PromptInputTextarea placeholder="Ask anything" />
      <PromptInputToolbar>
        <PromptInputTools>
          <PromptInputAttachButton />
          <PromptInputButton>
            <Globe />
            Search
          </PromptInputButton>
        </PromptInputTools>
        <span className="ms-auto flex items-center gap-1 text-muted-foreground text-xs">
          <Kbd>Shift</Kbd>
          <Kbd>Enter</Kbd>
          new line
        </span>
        <PromptInputSubmit className="ms-2" />
      </PromptInputToolbar>
    </PromptInput>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    // Toolbar buttons sit on the 32px rung, not the 24px multi-button chip.
    const heights = ["Attach files", "Search", "Send"].map(
      (name) =>
        canvas.getByRole("button", { name }).getBoundingClientRect().height
    );
    await expect(heights).toEqual([32, 32, 32]);
  },
};

function ConversationPrompt() {
  const [turns, setTurns] = useState<string[]>([]);
  return (
    <div className="flex w-full max-w-lg flex-col gap-3">
      {turns.map((text) => (
        <Message align="end" key={text}>
          <MessageContent>
            <Bubble variant="default">
              <BubbleContent>{text}</BubbleContent>
            </Bubble>
          </MessageContent>
        </Message>
      ))}
      <Suggestions onSelect={(text) => setTurns((all) => [...all, text])}>
        <Suggestion suggestion="Where is my order?" />
        <Suggestion suggestion="Talk to a person" />
      </Suggestions>
      <PromptInput onSubmit={({ text }) => setTurns((all) => [...all, text])}>
        <PromptInputTextarea />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}

export const Conversation: Story = {
  args: { children: null },
  render: () => <ConversationPrompt />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^Where is my order\?$/ })
    );
    await expect(
      canvasElement.querySelector('[data-slot="bubble-content"]')
    ).toHaveTextContent("Where is my order?");
  },
};
