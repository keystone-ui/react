import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import {
  SelectionBar,
  SelectionBarButton,
  SelectionBarClose,
  SelectionBarGroup,
  SelectionBarLabel,
  SelectionBarSeparator,
} from "./selection-bar";

afterEach(() => {
  vi.useRealTimers();
});

/** A list with row checkboxes and a bar, the way a table page wires one. */
function Harness({
  onArchive,
  initial = ["a", "b"],
}: {
  onArchive?: () => void;
  initial?: string[];
}) {
  const [selected, setSelected] = useState<string[]>(initial);
  const clear = () => setSelected([]);
  return (
    <>
      <input aria-label="Search" type="text" />
      {["a", "b", "c"].map((id) => (
        <input
          aria-label={`Row ${id}`}
          checked={selected.includes(id)}
          key={id}
          onChange={(e) =>
            setSelected((s) =>
              e.target.checked ? [...s, id] : s.filter((x) => x !== id)
            )
          }
          type="checkbox"
        />
      ))}
      <SelectionBar onClear={clear} open={selected.length > 0}>
        <SelectionBarGroup>
          <SelectionBarLabel>{selected.length} selected</SelectionBarLabel>
        </SelectionBarGroup>
        <SelectionBarButton
          onClick={() => {
            onArchive?.();
            clear();
          }}
          shortcut="E"
        >
          Archive
        </SelectionBarButton>
        <SelectionBarButton doneLabel="Copied">Copy</SelectionBarButton>
        <SelectionBarSeparator />
        <SelectionBarButton confirmLabel="Delete 2?" onClick={clear}>
          Delete
        </SelectionBarButton>
        <SelectionBarClose />
      </SelectionBar>
    </>
  );
}

/**
 * Watches the bar's live region. A screen reader reads the region when its
 * content changes, so `changed()` answers "was anything read since the last
 * call", whatever form the change takes.
 */
function watchRegion() {
  const status = screen.getByRole("status");
  // Records reach the callback at the next microtask checkpoint (an awaited
  // act), and `takeRecords()` has the ones still queued: count both.
  let changes = 0;
  const observer = new MutationObserver((records) => {
    changes += records.length;
  });
  observer.observe(status, {
    characterData: true,
    childList: true,
    subtree: true,
  });
  return {
    changed: () => {
      const changed = changes + observer.takeRecords().length > 0;
      changes = 0;
      return changed;
    },
    status,
    stop: () => observer.disconnect(),
  };
}

describe("SelectionBar", () => {
  it("is a toolbar named by its label", () => {
    render(<Harness />);
    expect(screen.getByRole("toolbar", { name: "2 selected" })).toBeTruthy();
  });

  it("falls back to a generic name without a label", () => {
    render(
      <SelectionBar open>
        <SelectionBarButton>Go</SelectionBarButton>
      </SelectionBar>
    );
    expect(screen.getByRole("toolbar", { name: "Bulk actions" })).toBeTruthy();
  });

  // Actions past the end of a narrow bar were hidden with no cue. The
  // worst-case SelectionBar story measures the fade while it scrolls.
  it("scrolls its actions inside the bar, fading the edge with more", () => {
    render(<Harness />);
    const toolbar = screen.getByRole("toolbar");
    const viewport = toolbar.querySelector(
      '[data-slot="selection-bar-viewport"]'
    );
    expect(viewport?.parentElement).toBe(toolbar);
    expect(viewport).toHaveClass("ks-scroll-fade-x", "overflow-x-auto");
    expect(toolbar).not.toHaveClass("overflow-x-auto");
  });

  // Held sideways, a phone's notch sits over the screen's edge. The insets
  // are 0 unless the page sets `viewport-fit=cover`.
  it("keeps the fixed bar's ends clear of the safe area", () => {
    render(
      <SelectionBar open>
        <SelectionBarButton>Go</SelectionBarButton>
      </SelectionBar>
    );
    const bar = document.querySelector('[data-slot="selection-bar"]');
    expect(bar).toHaveClass(
      "px-[max(0.25rem,env(safe-area-inset-left),env(safe-area-inset-right))]",
      "sm:px-[max(0.5rem,env(safe-area-inset-left),env(safe-area-inset-right))]"
    );
  });

  // The sticky bar is absolute against its row's padding box, so the row's
  // padding alone never reached it.
  it("repeats the gutters as insets on the sticky bar", () => {
    render(
      <SelectionBar open position="sticky">
        <SelectionBarButton>Go</SelectionBarButton>
      </SelectionBar>
    );
    expect(screen.getByRole("toolbar")).toHaveClass(
      "inset-x-[max(0.25rem,env(safe-area-inset-left),env(safe-area-inset-right))]",
      "sm:inset-x-[max(0.5rem,env(safe-area-inset-left),env(safe-area-inset-right))]"
    );
    expect(screen.getByRole("toolbar")).not.toHaveClass("inset-x-0");
  });

  it("moves between actions with the arrow keys, one tab stop", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const archive = screen.getByRole("button", { name: "Archive" });
    const copy = screen.getByRole("button", { name: "Copy" });
    expect(archive.tabIndex).toBe(0);
    expect(copy.tabIndex).toBe(-1);
    act(() => archive.focus());
    await user.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(copy);
  });

  it("keeps the last label while it slides out, not 0", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Archive" }));
    const bar = document.querySelector('[data-slot="selection-bar"]');
    expect(bar?.getAttribute("data-state")).toBe("closed");
    expect(bar?.textContent).toContain("2 selected");
    expect(bar?.textContent).not.toContain("0 selected");
  });

  it("is inert while it slides out", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Archive" }));
    const bar = document.querySelector('[data-slot="selection-bar"]');
    expect(bar?.hasAttribute("inert")).toBe(true);
  });

  it("unmounts after the exit and keeps the live region", () => {
    vi.useFakeTimers();
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Archive" }));
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(document.querySelector('[data-slot="selection-bar"]')).toBeNull();
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("announces the count through a live region that outlives the bar", () => {
    const { rerender } = render(
      <SelectionBar open={false}>
        <SelectionBarLabel>0 selected</SelectionBarLabel>
      </SelectionBar>
    );
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    rerender(
      <SelectionBar open>
        <SelectionBarLabel>3 selected</SelectionBarLabel>
      </SelectionBar>
    );
    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe("3 selected");
  });

  // The label mirrors itself into the region on every render of the page,
  // and only a new count is news: a re-render with the same selection must
  // not read the count again.
  it("does not say the count again when the page re-renders with the same selection", () => {
    const { rerender } = render(<Harness />);
    const region = watchRegion();
    expect(region.status.textContent).toBe("2 selected");
    rerender(<Harness />);
    rerender(<Harness />);
    expect(region.changed()).toBe(false);
    fireEvent.click(screen.getByRole("checkbox", { name: "Row c" }));
    expect(region.changed()).toBe(true);
    expect(region.status.textContent).toBe("3 selected");
    region.stop();
  });

  it("clears on Escape", () => {
    render(<Harness />);
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(
      document
        .querySelector('[data-slot="selection-bar"]')
        ?.getAttribute("data-state")
    ).toBe("closed");
  });

  it("leaves Escape to a text field", () => {
    render(<Harness />);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Search" }), {
      key: "Escape",
    });
    expect(
      document
        .querySelector('[data-slot="selection-bar"]')
        ?.getAttribute("data-state")
    ).toBe("open");
  });

  it("clears on Escape from a row checkbox", () => {
    render(<Harness />);
    fireEvent.keyDown(screen.getByRole("checkbox", { name: "Row a" }), {
      key: "Escape",
    });
    expect(
      document
        .querySelector('[data-slot="selection-bar"]')
        ?.getAttribute("data-state")
    ).toBe("closed");
  });

  it("does not listen for Escape without onClear", () => {
    const onKey = vi.fn();
    render(
      <SelectionBar open>
        <SelectionBarClose onClick={onKey} />
      </SelectionBar>
    );
    fireEvent.keyDown(document.body, { key: "Escape" });
    expect(onKey).not.toHaveBeenCalled();
  });

  it("SelectionBarClose calls onClear and advertises Escape", () => {
    render(<Harness />);
    const close = screen.getByRole("button", { name: "Clear selection" });
    expect(close.getAttribute("aria-keyshortcuts")).toBe("Escape");
    expect(close.getAttribute("data-slot")).toBe("selection-bar-close");
    fireEvent.click(close);
    expect(
      document
        .querySelector('[data-slot="selection-bar"]')
        ?.getAttribute("data-state")
    ).toBe("closed");
  });

  it("returns focus to where it came from when an action closes the bar", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const row = screen.getByRole("checkbox", { name: "Row c" });
    act(() => row.focus());
    await user.tab();
    expect(document.activeElement?.textContent).toContain("Archive");
    await user.keyboard("{Enter}");
    expect(document.activeElement).toBe(row);
  });

  it("returns focus when a menu item from the bar closes it", async () => {
    const user = userEvent.setup();
    function MenuHarness() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <input aria-label="Row" type="checkbox" />
          <SelectionBar open={open}>
            <DropdownMenu>
              <DropdownMenuTrigger render={<SelectionBarButton />}>
                Status
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top">
                <DropdownMenuItem onClick={() => setOpen(false)}>
                  Done
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SelectionBar>
        </>
      );
    }
    render(<MenuHarness />);
    const row = screen.getByRole("checkbox", { name: "Row" });
    act(() => row.focus());
    await user.tab();
    await user.keyboard("{Enter}");
    const item = await screen.findByRole("menuitem", { name: "Done" });
    await user.click(item);
    expect(document.activeElement).toBe(row);
  });
});

describe("SelectionBarButton", () => {
  // A tap on a phone shows `:active` only. The bar's buttons replaced
  // Button's hover colours with tints drawn for the dark bar, but not its
  // press, so a tap flashed the page's light accent on the dark bar.
  it("presses with the bar's own tints, not Button's page accent", () => {
    render(
      <SelectionBar open>
        <SelectionBarButton>Move</SelectionBarButton>
        <SelectionBarButton tone="destructive">Delete</SelectionBarButton>
        <SelectionBarClose />
      </SelectionBar>
    );
    const move = screen.getByRole("button", { name: "Move" });
    expect(move).toHaveClass(
      "active:bg-(color:--ks-selection-bar-ink)/10",
      "active:text-inherit"
    );
    expect(screen.getByRole("button", { name: "Delete" })).toHaveClass(
      "active:bg-destructive/15"
    );
    for (const button of screen.getAllByRole("button")) {
      expect(button).not.toHaveClass("active:bg-accent");
      expect(button).not.toHaveClass("active:text-foreground");
    }
  });

  it("shows a shortcut and sets aria-keyshortcuts", () => {
    render(<Harness />);
    const archive = screen.getByRole("button", { name: "Archive" });
    expect(archive.getAttribute("aria-keyshortcuts")).toBe("E");
    expect(archive.querySelector('[data-slot="kbd"]')?.textContent).toBe("E");
  });

  it("asks for a second click when confirmLabel is set", () => {
    const onClick = vi.fn();
    render(
      <SelectionBar open>
        <SelectionBarButton confirmLabel="Delete 3?" onClick={onClick}>
          Delete
        </SelectionBarButton>
      </SelectionBar>
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onClick).not.toHaveBeenCalled();
    const confirm = screen.getByRole("button", { name: "Delete 3?" });
    expect(confirm.hasAttribute("data-confirming")).toBe(true);
    expect(screen.getByRole("status").textContent).toBe("Delete 3?");
    fireEvent.click(confirm);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("names an icon-only confirm by its prompt", () => {
    render(
      <SelectionBar open>
        <SelectionBarButton
          aria-label="Delete"
          confirmLabel="Delete 3?"
          shape="icon"
        >
          <span aria-hidden="true">x</span>
        </SelectionBarButton>
      </SelectionBar>
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("button", { name: "Delete 3?" })).toBeTruthy();
  });

  it("cancels the confirm step on Escape without clearing the selection", () => {
    const onClear = vi.fn();
    render(
      <SelectionBar onClear={onClear} open>
        <SelectionBarButton confirmLabel="Delete 3?">Delete</SelectionBarButton>
      </SelectionBar>
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    fireEvent.keyDown(screen.getByRole("button", { name: "Delete 3?" }), {
      key: "Escape",
    });
    expect(screen.getByRole("button", { name: "Delete" })).toBeTruthy();
    expect(onClear).not.toHaveBeenCalled();
  });

  it("announces the confirm prompt again when it asks again", () => {
    // Cancelled and asked again, the prompt is the text the region already
    // held, and a region whose text does not change is not read.
    render(
      <SelectionBar open>
        <SelectionBarButton confirmLabel="Delete 3?">Delete</SelectionBarButton>
      </SelectionBar>
    );
    const region = watchRegion();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(region.changed()).toBe(true);
    fireEvent.keyDown(screen.getByRole("button", { name: "Delete 3?" }), {
      key: "Escape",
    });
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(region.changed()).toBe(true);
    expect(region.status.textContent?.trim()).toBe("Delete 3?");
    region.stop();
  });

  it("keeps the confirm prompt until the person acts, not on a timer", () => {
    // Reverting by itself changed the button's width with nobody touching
    // it, so the centred bar shifted under a pointer on its way to confirm.
    vi.useFakeTimers();
    render(
      <SelectionBar open>
        <SelectionBarButton confirmLabel="Delete 3?">Delete</SelectionBarButton>
      </SelectionBar>
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getByRole("button", { name: "Delete 3?" })).toBeTruthy();
  });

  it("cancels the confirm step on a press outside the button", () => {
    render(
      <>
        <p>Outside</p>
        <SelectionBar open>
          <SelectionBarButton confirmLabel="Delete 3?">
            Delete
          </SelectionBarButton>
        </SelectionBar>
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    const confirm = screen.getByRole("button", { name: "Delete 3?" });
    // A press on the prompt itself is the confirm, not a cancel.
    fireEvent.pointerDown(confirm);
    expect(screen.getByRole("button", { name: "Delete 3?" })).toBeTruthy();
    fireEvent.pointerDown(screen.getByText("Outside"));
    expect(screen.getByRole("button", { name: "Delete" })).toBeTruthy();
  });

  it("cancels the confirm step when the prompt changes", () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <SelectionBar open>
        <SelectionBarButton confirmLabel="Delete 3?" onClick={onClick}>
          Delete
        </SelectionBarButton>
      </SelectionBar>
    );
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(screen.getByRole("button", { name: "Delete 3?" })).toBeTruthy();
    rerender(
      <SelectionBar open>
        <SelectionBarButton confirmLabel="Delete 4?" onClick={onClick}>
          Delete
        </SelectionBarButton>
      </SelectionBar>
    );
    // The selection changed under the prompt: the next click asks again.
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Delete 4?" })).toBeTruthy();
  });

  it("shows and announces doneLabel, then reverts", () => {
    vi.useFakeTimers();
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Copied");
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
  });

  it("skips doneLabel when the handler prevents default", () => {
    render(
      <SelectionBar open>
        <SelectionBarButton
          doneLabel="Copied"
          onClick={(e) => e.preventDefault()}
        >
          Copy
        </SelectionBarButton>
      </SelectionBar>
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
  });

  it("waits for an async handler before showing doneLabel", async () => {
    let finish: () => void = () => undefined;
    const copying = new Promise<void>((resolve) => {
      finish = resolve;
    });
    render(
      <SelectionBar open>
        <SelectionBarButton doneLabel="Copied" onClick={() => copying}>
          Copy
        </SelectionBarButton>
      </SelectionBar>
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
    await act(async () => {
      finish();
      await copying;
    });
    expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
  });

  it("never shows doneLabel when an async handler fails, and adds no unhandled rejection", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      // The handler reports its own failure and rethrows, so the bar does
      // not say "Copied". The bar takes the rejection as its answer: the
      // page should not also log it as unhandled.
      const report = vi.fn();
      const onClick = (() =>
        Promise.reject(new Error("Clipboard denied")).catch((error) => {
          report(error);
          throw error;
        })) as unknown as () => undefined;
      render(
        <SelectionBar open>
          <SelectionBarButton doneLabel="Copied" onClick={onClick}>
            Copy
          </SelectionBarButton>
        </SelectionBar>
      );
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(report).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
      // Without a failedLabel, a rejection shows and announces nothing.
      const copy = screen.getByRole("button", { name: "Copy" });
      expect(copy.hasAttribute("data-failed")).toBe(false);
      expect(copy.textContent).toBe("CopyCopied");
      expect(screen.getByRole("status").textContent).toBe("");
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });

  /** Lets a settled promise's handlers run, and React commit what they set. */
  async function settle() {
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
  }

  function CopyBar({
    onClick,
    shape,
  }: {
    onClick: () => Promise<void>;
    shape?: "icon";
  }) {
    return (
      <SelectionBar open>
        <SelectionBarButton
          doneLabel="Copied"
          failedLabel="Copy failed"
          onClick={onClick}
          shape={shape}
        >
          {shape === "icon" ? <svg aria-hidden="true" /> : "Copy"}
          {shape === "icon" ? <span className="sr-only">Copy</span> : null}
        </SelectionBarButton>
      </SelectionBar>
    );
  }

  it("shows doneLabel, not failedLabel, when the handler's promise fulfils", async () => {
    render(<CopyBar onClick={() => Promise.resolve()} />);
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    const button = screen.getByRole("button", { name: "Copied" });
    expect(button.hasAttribute("data-done")).toBe(true);
    expect(button.hasAttribute("data-failed")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("Copied");
  });

  it("shows and announces failedLabel when the handler's promise rejects, then reverts", async () => {
    vi.useFakeTimers();
    render(
      <CopyBar onClick={() => Promise.reject(new Error("Clipboard denied"))} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    const button = screen.getByRole("button", { name: "Copy failed" });
    expect(button.hasAttribute("data-failed")).toBe(true);
    expect(button.hasAttribute("data-done")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe("Copy failed");
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByRole("button", { name: "Copy" })).toBe(button);
    expect(button.hasAttribute("data-failed")).toBe(false);
  });

  it("adds no unhandled rejection when it shows failedLabel", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      render(
        <CopyBar
          onClick={() => Promise.reject(new Error("Clipboard denied"))}
        />
      );
      fireEvent.click(screen.getByRole("button", { name: "Copy" }));
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
      expect(screen.getByRole("button", { name: "Copy failed" })).toBeTruthy();
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });

  it("announces a second failure after the first one's label has gone", async () => {
    // The live region keeps its text, and a region whose text does not change
    // is not read again: a person who tries again and is refused again heard
    // nothing the second time.
    vi.useFakeTimers();
    render(
      <CopyBar onClick={() => Promise.reject(new Error("Clipboard denied"))} />
    );
    const status = screen.getByRole("status");
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    expect(status.textContent).toBe("Copy failed");
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(status.textContent).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    expect(status.textContent).toBe("Copy failed");
  });

  it("announces a second failure while the first one's label still shows", async () => {
    // A refusal inside the 1.5 seconds the first label shows put the same
    // text in the region again, which changed nothing, so the person who
    // tried again heard nothing.
    vi.useFakeTimers();
    render(
      <CopyBar onClick={() => Promise.reject(new Error("Clipboard denied"))} />
    );
    const region = watchRegion();
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    expect(region.changed()).toBe(true);
    expect(region.status.textContent).toBe("Copy failed");
    act(() => {
      vi.advanceTimersByTime(500);
    });

    fireEvent.click(screen.getByRole("button", { name: "Copy failed" }));
    await settle();
    expect(region.changed(), "second refusal").toBe(true);
    expect(region.status.textContent?.trim()).toBe("Copy failed");

    // Every repeat, not only the first.
    fireEvent.click(screen.getByRole("button", { name: "Copy failed" }));
    await settle();
    expect(region.changed(), "third refusal").toBe(true);
    expect(region.status.textContent?.trim()).toBe("Copy failed");

    // The region still empties when the label goes back, timed from the last.
    act(() => {
      vi.advanceTimersByTime(1499);
    });
    expect(screen.getByRole("button", { name: "Copy failed" })).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
    expect(region.status.textContent).toBe("");
    region.stop();
  });

  it("announces Copied again on a second copy while the first still shows", () => {
    vi.useFakeTimers();
    render(<Harness />);
    const region = watchRegion();
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    expect(region.changed()).toBe(true);
    expect(region.status.textContent).toBe("Copied");
    act(() => {
      vi.advanceTimersByTime(500);
    });
    fireEvent.click(screen.getByRole("button", { name: "Copied" }));
    expect(region.changed()).toBe(true);
    expect(region.status.textContent?.trim()).toBe("Copied");
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(region.status.textContent).toBe("");
    region.stop();
  });

  it("reserves the failed label's width on a text button", () => {
    render(<CopyBar onClick={() => Promise.resolve()} />);
    const button = screen.getByRole("button", { name: "Copy" });
    // Every label sits in one grid cell; the inactive ones are hidden but
    // keep their width, so the button is as wide as the longest.
    const failed = [...button.querySelectorAll('[aria-hidden="true"]')].find(
      (layer) => layer.textContent === "Copy failed"
    );
    expect(failed?.className).toContain("invisible");
    expect(failed?.parentElement?.className).toBe("grid");
  });

  it("shows the alert icon alone on an icon button, with the label for a screen reader", async () => {
    render(
      <CopyBar
        onClick={() => Promise.reject(new Error("Clipboard denied"))}
        shape="icon"
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    const button = screen.getByRole("button", { name: "Copy failed" });
    expect(button.querySelector(".sr-only")?.textContent).toBe("Copy failed");
    const icon = button.querySelector("svg");
    expect(icon?.getAttribute("class")).toContain("lucide-circle-alert");
    // A failure tone drawn from the destructive token, mixed for the
    // dark bar as the destructive tone is.
    expect(icon?.getAttribute("class")).toContain(
      "text-[color-mix(in_oklab,var(--destructive)_70%,var(--ks-selection-bar-ink))]"
    );
  });

  it("shows failedLabel without a doneLabel, and nothing when the promise fulfils", async () => {
    const outcomes = [Promise.resolve(), Promise.reject(new Error("No"))];
    outcomes[1].catch(() => undefined);
    let attempt = 0;
    render(
      <SelectionBar open>
        <SelectionBarButton
          failedLabel="Copy failed"
          onClick={() => outcomes[attempt++]}
        >
          Copy
        </SelectionBarButton>
      </SelectionBar>
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    expect(screen.getByRole("button", { name: "Copy" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("");
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    expect(screen.getByRole("button", { name: "Copy failed" })).toBeTruthy();
  });

  it("skips failedLabel when the handler prevents default", async () => {
    render(
      <SelectionBar open>
        <SelectionBarButton
          failedLabel="Copy failed"
          onClick={(event) => {
            event.preventDefault();
            return Promise.reject(new Error("No")).catch(() => undefined);
          }}
        >
          Copy
        </SelectionBarButton>
      </SelectionBar>
    );
    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await settle();
    expect(screen.queryByRole("button", { name: "Copy failed" })).toBeNull();
  });

  it("keeps a disabled button focusable and describes why", () => {
    const onClick = vi.fn();
    render(
      <SelectionBar open>
        <SelectionBarButton
          disabled
          disabledReason="Select one customer"
          onClick={onClick}
        >
          New contract
        </SelectionBarButton>
      </SelectionBar>
    );
    const button = screen.getByRole("button", { name: "New contract" });
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.hasAttribute("data-disabled")).toBe(true);
    const describedBy = button.getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(describedBy)?.textContent).toBe(
      "Select one customer"
    );
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("wraps the text beside an icon so a narrow bar can hide it", () => {
    render(
      <SelectionBar open>
        <SelectionBarButton>
          <svg aria-hidden="true" />
          Export
        </SelectionBarButton>
        <SelectionBarButton>Assign</SelectionBarButton>
        <SelectionBarButton collapseLabel={false}>
          <svg aria-hidden="true" />
          Delete
        </SelectionBarButton>
      </SelectionBar>
    );
    const exportButton = screen.getByRole("button", { name: "Export" });
    const label = exportButton.querySelector(
      '[data-slot="selection-bar-button-label"]'
    );
    expect(label?.textContent).toBe("Export");
    expect(label?.className).toContain("@max-2xl/selection-bar:sr-only");
    // Text alone has nothing to fall back to; opting out keeps the text.
    for (const name of ["Assign", "Delete"]) {
      expect(
        screen
          .getByRole("button", { name })
          .querySelector('[data-slot="selection-bar-button-label"]')
      ).toBeNull();
    }
    expect(
      document
        .querySelector('[data-slot="selection-bar"]')
        ?.className.includes("@container/selection-bar")
    ).toBe(true);
  });

  it("works as a DropdownMenu trigger", async () => {
    const user = userEvent.setup();
    render(
      <SelectionBar open>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SelectionBarButton />}>
            Status
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>Open</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SelectionBar>
    );
    const trigger = screen.getByRole("button", { name: "Status" });
    // The trigger keeps its own slot, as before; it is still a toolbar item.
    expect(trigger.getAttribute("data-slot")).toBe("dropdown-menu-trigger");
    expect(trigger.tabIndex).toBe(0);
    await user.click(trigger);
    expect(await screen.findByRole("menuitem", { name: "Open" })).toBeTruthy();
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
  });
});
