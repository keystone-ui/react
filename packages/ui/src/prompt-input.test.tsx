import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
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

  it("attaches picked files, sends them and removes one by name", async () => {
    const onSubmit = vi.fn();
    const { container } = render(<Prompt onSubmit={onSubmit} />);
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error("no file input");
    }
    await userEvent.upload(input, [file("a.txt"), file("b.pdf")]);
    expect(screen.getByText("a.txt")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Remove a.txt" }));
    expect(screen.queryByText("a.txt")).toBeNull();
    expect(textbox()).toHaveFocus();
    // Files alone can be sent.
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(onSubmit).toHaveBeenCalledWith({
      text: "",
      files: [expect.objectContaining({ name: "b.pdf" })],
    });
    expect(screen.queryByText("b.pdf")).toBeNull();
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
    expect(screen.getByText("shot.png")).toBeInTheDocument();
  });

  it("turns everything off when disabled", () => {
    render(<Prompt defaultValue="Hi" disabled />);
    expect(textbox()).toBeDisabled();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Attach files" })).toBeDisabled();
  });
});
