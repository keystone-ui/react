import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "./command";

describe("CommandDialog", () => {
  // base.css keys the palette's no-motion rule on this attribute, so it has
  // to land on the element that carries data-slot="modal-content".
  it("marks its modal content with data-command", () => {
    render(
      <CommandDialog open>
        <p>Palette body</p>
      </CommandDialog>
    );

    const content = document.querySelector('[data-slot="modal-content"]');
    expect(content).not.toBeNull();
    expect(content).toHaveAttribute("data-command");
  });

  it("leaves the overlay unmarked, so it keeps its fade", () => {
    render(
      <CommandDialog open>
        <p>Palette body</p>
      </CommandDialog>
    );

    const overlay = document.querySelector('[data-slot="modal-overlay"]');
    expect(overlay).not.toBeNull();
    expect(overlay).not.toHaveAttribute("data-command");
  });
});

describe("CommandInput", () => {
  it("sits on the default control rung unless told otherwise", () => {
    const { container } = render(
      <Command>
        <CommandInput placeholder="Search" />
      </Command>
    );
    const group = container.querySelector('[data-slot="input-group"]');
    expect(group).toHaveAttribute("data-size", "default");
  });

  it("takes the 32px rung with size sm, for a compact popup", () => {
    const { container } = render(
      <Command>
        <CommandInput placeholder="Search" size="sm" />
      </Command>
    );
    const group = container.querySelector('[data-slot="input-group"]');
    expect(group).toHaveAttribute("data-size", "sm");
    // The input fills the group, so the group alone sets the height.
    expect(
      container.querySelector('[data-slot="input-group-control"]')
    ).toHaveClass("h-full");
  });
});

describe("CommandList without an input", () => {
  // cmdk scrolls the highlighted item into view; jsdom has no layout.
  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => undefined;
  });

  // With no CommandInput, nothing in the Command could take focus, so the
  // arrow keys had nowhere to work: cmdk renders the list with tabIndex -1.
  function People({ onSelect }: { onSelect: (value: string) => void }) {
    return (
      <>
        <button type="button">Before</button>
        <Command>
          <CommandList label="People">
            <CommandGroup>
              {["Ada", "Bruno", "Chen"].map((name) => (
                <CommandItem key={name} onSelect={onSelect} value={name}>
                  {name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </>
    );
  }

  it("is reached with Tab, moves with the arrow keys and picks with Enter", async () => {
    const user = userEvent.setup();
    const picked: string[] = [];
    const pick = (value: string) => {
      picked.push(value);
    };
    render(<People onSelect={pick} />);

    await user.tab();
    await user.tab();
    const list = screen.getByRole("listbox", { name: "People" });
    expect(list).toHaveFocus();

    await user.keyboard("{ArrowDown}");
    const active = list.getAttribute("aria-activedescendant");
    expect(active && document.getElementById(active)).toHaveTextContent(
      "Bruno"
    );

    await user.keyboard("{Enter}");
    expect(picked).toEqual(["Bruno"]);
  });

  it("stays out of the tab order when the Command has an input", async () => {
    const user = userEvent.setup();
    render(
      <Command>
        <CommandInput placeholder="Search" />
        <CommandList label="Results">
          <CommandItem value="Ada">Ada</CommandItem>
        </CommandList>
      </Command>
    );

    await user.tab();
    expect(screen.getByPlaceholderText("Search")).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("listbox", { name: "Results" })).not.toHaveFocus();
  });

  it("follows a CommandInput that comes or goes after it mounts", async () => {
    function Toggle({ search }: { search: boolean }) {
      return (
        <Command>
          {search ? <CommandInput placeholder="Search" /> : null}
          <CommandList label="Results">
            <CommandItem value="Ada">Ada</CommandItem>
          </CommandList>
        </Command>
      );
    }
    const { rerender } = render(<Toggle search={false} />);
    const list = screen.getByRole("listbox", { name: "Results" });
    expect(list.tabIndex).toBe(0);

    rerender(<Toggle search />);
    await waitFor(() => expect(list.tabIndex).toBe(-1));

    rerender(<Toggle search={false} />);
    await waitFor(() => expect(list.tabIndex).toBe(0));
  });
});
