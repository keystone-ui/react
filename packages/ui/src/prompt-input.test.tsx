import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  PromptInputButton,
  type PromptInputProps,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from "./prompt-input";

function Prompt(props: Partial<PromptInputProps>) {
  return (
    <PromptInput {...props}>
      <PromptInputAttachments />
      <PromptInputTextarea />
      <PromptInputToolbar>
        <PromptInputTools>
          <PromptInputAttachButton />
        </PromptInputTools>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}

const REMOVE_NOTES = /remove notes\.txt/i;
const textbox = () => screen.getByRole("textbox", { name: "Message" });
const file = (name: string, type = "text/plain") =>
  new File(["hello"], name, { type });

describe("PromptInput", () => {
  it("sends the trimmed text on Enter and clears", async () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} />);
    await userEvent.type(textbox(), "  Where is my order?  {Enter}");
    expect(onSubmit).toHaveBeenCalledWith({
      text: "Where is my order?",
      files: [],
    });
    expect(textbox()).toHaveValue("");
  });

  it("adds a line on Shift+Enter instead of sending", async () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} />);
    await userEvent.type(textbox(), "one{Shift>}{Enter}{/Shift}two");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(textbox()).toHaveValue("one\ntwo");
  });

  it("ignores the Enter that confirms an IME composition", () => {
    const onSubmit = vi.fn();
    render(<Prompt defaultValue="にほん" onSubmit={onSubmit} />);
    fireEvent.keyDown(textbox(), { key: "Enter", isComposing: true });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("ignores Safari's post-composition Enter (keyCode 229)", () => {
    const onSubmit = vi.fn();
    render(<Prompt defaultValue="にほん" onSubmit={onSubmit} />);
    fireEvent.keyDown(textbox(), { key: "Enter", keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.keyDown(textbox(), { key: "Enter", keyCode: 13 });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("does not send empty or whitespace-only text", async () => {
    const onSubmit = vi.fn();
    render(<Prompt onSubmit={onSubmit} />);
    await userEvent.type(textbox(), "   {Enter}");
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });

  it("blocks sending while streaming and shows a stop button", async () => {
    const onSubmit = vi.fn();
    const onStop = vi.fn();
    render(
      <Prompt
        defaultValue="Next question"
        onStop={onStop}
        onSubmit={onSubmit}
        status="streaming"
      />
    );
    fireEvent.keyDown(textbox(), { key: "Enter" });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Send" })).toBeNull();
    const stop = screen.getByRole("button", { name: "Stop" });
    expect(stop).toHaveAttribute("type", "button");
    await userEvent.click(stop);
    expect(onStop).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    // The draft survives and stays editable.
    expect(textbox()).toHaveValue("Next question");
    expect(textbox()).toBeEnabled();
  });

  it("keeps a loading send button when busy without onStop", () => {
    render(<Prompt defaultValue="Hi" status="submitted" />);
    const send = screen.getByRole("button", { name: "Send" });
    expect(send).toHaveAttribute("data-loading");
  });

  it("works controlled", async () => {
    const onSubmit = vi.fn();
    function Controlled() {
      const [value, setValue] = useState("");
      return (
        <>
          <Prompt onSubmit={onSubmit} onValueChange={setValue} value={value} />
          <output data-testid="mirror">{value}</output>
        </>
      );
    }
    render(<Controlled />);
    await userEvent.type(textbox(), "abc");
    expect(screen.getByTestId("mirror")).toHaveTextContent("abc");
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledWith({ text: "abc", files: [] });
    expect(screen.getByTestId("mirror")).toHaveTextContent("");
  });

  it("keeps the message when an async onSubmit rejects", async () => {
    const failure = new Error("offline");
    const onSubmit = vi.fn(() => Promise.reject(failure));
    const unhandled = vi.fn();
    const handler = (reason: unknown) => unhandled(reason);
    process.on("unhandledRejection", handler);
    render(<Prompt onSubmit={onSubmit} />);
    await userEvent.type(textbox(), "retry me{Enter}");
    await waitFor(() => expect(unhandled).toHaveBeenCalledWith(failure));
    process.off("unhandledRejection", handler);
    expect(textbox()).toHaveValue("retry me");
  });

  it("clears after an async onSubmit resolves", async () => {
    let resolve!: () => void;
    const onSubmit = vi.fn(
      () =>
        new Promise<void>((r) => {
          resolve = r;
        })
    );
    render(<Prompt onSubmit={onSubmit} />);
    await userEvent.type(textbox(), "hold on{Enter}");
    expect(textbox()).toHaveValue("hold on");
    expect(screen.getByRole("button", { name: "Send" })).toHaveAttribute(
      "data-loading"
    );
    resolve();
    await waitFor(() => expect(textbox()).toHaveValue(""));
  });

  it("keeps focus on the message when a ref is passed to the textarea", async () => {
    const ref = { current: null as HTMLTextAreaElement | null };
    render(
      <PromptInput defaultFiles={[file("notes.txt")]}>
        <PromptInputAttachments />
        <PromptInputTextarea ref={ref} />
      </PromptInput>
    );
    expect(ref.current).toBe(textbox());
    await userEvent.click(screen.getByRole("button", { name: REMOVE_NOTES }));
    expect(textbox()).toHaveFocus();
  });

  it("attaches picked files, sends them and removes one by name", async () => {
    const onSubmit = vi.fn();
    const { container } = render(<Prompt onSubmit={onSubmit} />);
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error("no file input");
    }
    await userEvent.upload(input, [file("a.txt"), file("b.pdf")]);
    expect(screen.getByTitle("a.txt")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove a.txt" }));
    expect(screen.queryByTitle("a.txt")).toBeNull();
    expect(textbox()).toHaveFocus();
    // Files alone can be sent.
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledWith({
      text: "",
      files: [expect.objectContaining({ name: "b.pdf" })],
    });
    expect(screen.queryByTitle("b.pdf")).toBeNull();
  });

  it("caps files at maxFiles and turns the attach button off", async () => {
    const { container } = render(<Prompt maxFiles={1} />);
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error("no file input");
    }
    await userEvent.upload(input, [file("a.txt")]);
    expect(screen.getByRole("button", { name: "Attach files" })).toBeDisabled();
  });

  it("attaches a pasted file", () => {
    render(<Prompt />);
    const pasted = file("shot.png", "image/png");
    fireEvent.paste(textbox(), {
      clipboardData: { files: [pasted], getData: () => "" },
    });
    expect(screen.getByTitle("shot.png")).toBeInTheDocument();
  });

  it("turns everything off when disabled", () => {
    render(<Prompt defaultValue="Hi" disabled />);
    expect(textbox()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Attach files" })).toBeDisabled();
  });

  it("falls back to the file icon when an image cannot be shown", () => {
    const create = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:photo");
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockReturnValue();
    try {
      const { container } = render(
        <Prompt defaultFiles={[file("IMG_0042.HEIC", "image/heic")]} />
      );
      const media = container.querySelector(
        "[data-slot=attachment-media]"
      ) as HTMLElement;
      const img = media.querySelector("img");
      expect(img).toHaveAttribute("src", "blob:photo");
      fireEvent.error(img as HTMLImageElement);
      expect(media.querySelector("img")).toBeNull();
      expect(
        media.querySelector("[data-slot=attachment-file-icon]")
      ).toBeInTheDocument();
    } finally {
      create.mockRestore();
      revoke.mockRestore();
    }
  });

  it("scrolls a pile of files instead of growing without end", () => {
    const { container } = render(
      <Prompt defaultFiles={[file("a.txt"), file("b.txt")]} />
    );
    expect(
      container.querySelector("[data-slot=prompt-input-attachments]")
    ).toHaveClass("max-h-36", "overflow-y-auto");
  });
});

describe("PromptInputButton", () => {
  it("puts its label in a span that can be cut, with the label as its title", () => {
    render(
      <PromptInput>
        <PromptInputToolbar>
          <PromptInputTools>
            <PromptInputButton>
              <svg data-testid="icon" />
              Claude Sonnet 4.5
            </PromptInputButton>
          </PromptInputTools>
        </PromptInputToolbar>
      </PromptInput>
    );
    const button = screen.getByRole("button", { name: "Claude Sonnet 4.5" });
    expect(button).toHaveClass("min-w-0", "shrink");
    const label = screen.getByText("Claude Sonnet 4.5");
    expect(label.tagName).toBe("SPAN");
    expect(label).toHaveClass("truncate");
    expect(label).toHaveAttribute("title", "Claude Sonnet 4.5");
    // The icon stays a direct child, so a consumer's class still lands on it.
    expect(screen.getByTestId("icon").parentElement).toBe(button);
  });

  it("leaves an icon-only tool alone", () => {
    render(
      <PromptInput>
        <PromptInputButton aria-label="Dictate" size="icon-sm">
          <svg data-testid="icon" />
        </PromptInputButton>
      </PromptInput>
    );
    const button = screen.getByRole("button", { name: "Dictate" });
    expect(button.querySelector("span")).toBeNull();
  });
});
