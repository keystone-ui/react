import {
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "@keystoneui/react/prompt-input";
import { Suggestion, Suggestions } from "@keystoneui/react/suggestions";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CreditCard, MapPin, Package } from "lucide-react";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

const meta = {
  title: "Components/Suggestions",
  component: Suggestions,
  parameters: {
    docs: {
      description: {
        component:
          "Prompts a person can send without typing, as a row of buttons that scrolls sideways in a Reel.",
      },
    },
  },
} satisfies Meta<typeof Suggestions>;

export default meta;
type Story = StoryObj<typeof meta>;

const onSelect = fn();

const suggestions = [
  "Where is my order?",
  "I was charged twice",
  "Change my delivery address",
  "Return an item",
  "Talk to a person",
];

export const Default: Story = {
  args: { children: null },
  render: () => (
    <Suggestions className="max-w-md" onSelect={onSelect}>
      {suggestions.map((text) => (
        <Suggestion key={text} suggestion={text} />
      ))}
    </Suggestions>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onSelect.mockClear();
    await expect(
      canvas.getByRole("group", { name: /^Suggestions$/ })
    ).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole("button", { name: /^I was charged twice$/ })
    );
    await expect(onSelect).toHaveBeenCalledWith("I was charged twice");
  },
};

function SuggestionsAndPrompt() {
  const [value, setValue] = useState("");
  return (
    <div className="flex w-full max-w-lg flex-col gap-2">
      <Suggestions onSelect={setValue}>
        <Suggestion suggestion="Summarise this thread" />
        <Suggestion suggestion="Draft a reply" />
      </Suggestions>
      <PromptInput
        onSubmit={() => undefined}
        onValueChange={setValue}
        value={value}
      >
        <PromptInputTextarea />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}

export const WithPromptInput: Story = {
  args: { children: null },
  render: () => <SuggestionsAndPrompt />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^Draft a reply$/ })
    );
    await expect(
      canvas.getByRole("textbox", { name: /^Message$/ })
    ).toHaveValue("Draft a reply");
  },
};

export const WithIcons: Story = {
  args: { children: null },
  render: () => (
    <Suggestions className="max-w-md">
      <Suggestion suggestion="Track my order">
        <Package aria-hidden="true" />
        Track my order
      </Suggestion>
      <Suggestion suggestion="Refund a payment">
        <CreditCard aria-hidden="true" />
        Refund a payment
      </Suggestion>
      <Suggestion suggestion="Change my address">
        <MapPin aria-hidden="true" />
        Change my address
      </Suggestion>
    </Suggestions>
  ),
};
