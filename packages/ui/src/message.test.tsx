import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MessageFooter } from "./message";

describe("MessageFooter", () => {
  it("puts a run of text in one span that can be cut, with the run as its title", () => {
    const reader = "Christopher Alexander Montgomery III";
    render(
      <MessageFooter data-testid="footer">
        Delivered · Read by {reader} and {3} others
      </MessageFooter>
    );
    const footer = screen.getByTestId("footer");
    const spans = footer.querySelectorAll(":scope > span");
    expect(spans).toHaveLength(1);
    expect(spans[0]).toHaveClass("min-w-0", "truncate");
    expect(spans[0]).toHaveAttribute(
      "title",
      `Delivered · Read by ${reader} and 3 others`
    );
  });

  it("passes elements and whitespace between them through untouched", () => {
    render(
      <MessageFooter data-testid="footer">
        <button type="button">Copy</button> <button type="button">Retry</button>
      </MessageFooter>
    );
    const footer = screen.getByTestId("footer");
    expect(footer.querySelectorAll("span")).toHaveLength(0);
    expect(footer.querySelectorAll(":scope > button")).toHaveLength(2);
  });

  it("keeps text and actions in order, one span per text run", () => {
    render(
      <MessageFooter data-testid="footer">
        Read 09:40
        <button type="button">Copy</button>
        Edited
      </MessageFooter>
    );
    const children = [...screen.getByTestId("footer").children];
    expect(children.map((child) => child.tagName)).toEqual([
      "SPAN",
      "BUTTON",
      "SPAN",
    ]);
    expect(children[0]).toHaveAttribute("title", "Read 09:40");
    expect(children[2]).toHaveAttribute("title", "Edited");
  });
});
