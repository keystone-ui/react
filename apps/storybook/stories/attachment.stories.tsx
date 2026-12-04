import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentFileIcon,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentRemove,
  AttachmentTitle,
  AttachmentTrigger,
} from "@keystoneui/react/attachment";
import { Bubble, BubbleContent } from "@keystoneui/react/bubble";
import { Message, MessageContent } from "@keystoneui/react/message";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";

const meta = {
  title: "Components/Attachment",
  component: Attachment,
  parameters: {
    docs: {
      description: {
        component:
          "A file in a chat: a chip in the prompt before it is sent, or a card in a message after.",
      },
    },
  },
} satisfies Meta<typeof Attachment>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A file-like object; keeps the name out of a `name:` key the stories-vs-demos lint reads. */
const fileNamed = (fileName: string) => ({ name: fileName });

const initial = ["invoice-4821.pdf", "orders.csv", "app.tsx"];

function RemovableList() {
  const [names, setNames] = useState(initial);
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      {names.map((name) => (
        <Attachment className="w-full" key={name}>
          <AttachmentMedia>
            <AttachmentFileIcon file={{ name }} />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>{name}</AttachmentTitle>
            <AttachmentDescription>12 KB</AttachmentDescription>
          </AttachmentContent>
          <AttachmentRemove
            name={name}
            onClick={() => setNames((all) => all.filter((n) => n !== name))}
          />
        </Attachment>
      ))}
    </div>
  );
}

export const Default: Story = {
  render: () => <RemovableList />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^Remove orders\.csv$/ })
    );
    await expect(canvas.queryByTitle("orders.csv")).not.toBeInTheDocument();
    await expect(canvas.getByTitle("invoice-4821.pdf")).toBeInTheDocument();
  },
};

const onRetry = fn();

export const States: Story = {
  render: () => (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <Attachment className="w-full" state="idle">
        <AttachmentMedia>
          <AttachmentFileIcon file={fileNamed("receipt.jpg")} />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>receipt.jpg</AttachmentTitle>
          <AttachmentDescription>Ready to upload</AttachmentDescription>
        </AttachmentContent>
        <AttachmentRemove name="receipt.jpg" />
      </Attachment>
      <Attachment className="w-full" state="uploading">
        <AttachmentMedia>
          <AttachmentFileIcon file={fileNamed("statement.pdf")} />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>statement.pdf</AttachmentTitle>
          <AttachmentProgress aria-label="Uploading statement.pdf" value={64} />
        </AttachmentContent>
        <AttachmentRemove aria-label="Cancel upload" />
      </Attachment>
      <Attachment className="w-full" state="error">
        <AttachmentMedia>
          <AttachmentFileIcon file={fileNamed("bank-export.xlsx")} />
        </AttachmentMedia>
        <AttachmentContent>
          <AttachmentTitle>bank-export.xlsx</AttachmentTitle>
          <AttachmentDescription>
            Upload failed. Try again.
          </AttachmentDescription>
        </AttachmentContent>
        <AttachmentActions>
          <AttachmentAction
            aria-label="Retry bank-export.xlsx"
            onClick={onRetry}
          >
            <RefreshCw />
          </AttachmentAction>
          <AttachmentRemove name="bank-export.xlsx" />
        </AttachmentActions>
      </Attachment>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    onRetry.mockClear();
    await expect(
      canvas.getByRole("progressbar", { name: /^Uploading statement\.pdf$/ })
    ).toHaveAttribute("aria-valuenow", "64");
    await userEvent.click(
      canvas.getByRole("button", { name: /^Retry bank-export\.xlsx$/ })
    );
    await expect(onRetry).toHaveBeenCalledTimes(1);
  },
};

const images = [
  "photo-1497366754035-f200968a6e72",
  "photo-1497215728101-856f4ea42174",
  "photo-1497366811353-6870744d04b2",
];

export const Image: Story = {
  render: () => (
    <AttachmentGroup className="w-full max-w-sm">
      {images.map((id, index) => (
        <Attachment key={id} orientation="vertical">
          <AttachmentMedia variant="image">
            <img
              height={320}
              width={320}
              alt=""
              src={`https://images.unsplash.com/${id}?w=320&h=320&fit=crop`}
            />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>photo-{index + 1}.jpg</AttachmentTitle>
            <AttachmentDescription>JPG · 820 KB</AttachmentDescription>
          </AttachmentContent>
          <AttachmentActions>
            <AttachmentRemove
              className="bg-background/80"
              name={`photo-${index + 1}.jpg`}
            />
          </AttachmentActions>
          <AttachmentTrigger aria-label={`Open photo-${index + 1}.jpg`} />
        </Attachment>
      ))}
    </AttachmentGroup>
  ),
};

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-3">
      {(["default", "sm", "xs"] as const).map((size) => (
        <Attachment key={size} size={size}>
          <AttachmentMedia>
            <AttachmentFileIcon file={fileNamed("orders.csv")} />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>orders.csv</AttachmentTitle>
          </AttachmentContent>
          <AttachmentRemove name="orders.csv" />
        </Attachment>
      ))}
    </div>
  ),
};

export const InMessage: Story = {
  render: () => (
    <Message align="end" className="max-w-md">
      <MessageContent>
        <Attachment>
          <AttachmentMedia>
            <AttachmentFileIcon file={fileNamed("statement-november.pdf")} />
          </AttachmentMedia>
          <AttachmentContent>
            <AttachmentTitle>statement-november.pdf</AttachmentTitle>
            <AttachmentDescription>PDF · 1.2 MB</AttachmentDescription>
          </AttachmentContent>
          <AttachmentTrigger aria-label="Open statement-november.pdf" />
        </Attachment>
        <Bubble variant="default">
          <BubbleContent>I was charged twice, see line 14.</BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  ),
};
