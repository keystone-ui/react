import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Marker, MarkerContent, MarkerIcon } from "./marker";

describe("Marker", () => {
  it("keeps the icon beside the first line of a label that wraps", () => {
    const { container } = render(
      <Marker>
        <MarkerIcon>
          <svg />
        </MarkerIcon>
        <MarkerContent>
          Searched the knowledge base for the refund policy on annual plans
        </MarkerContent>
      </Marker>
    );
    const icon = container.querySelector("[data-slot='marker-icon']");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    // One line tall at the top of the row, not centred on the whole label.
    expect(icon).toHaveClass("h-lh", "self-start", "w-4");
    expect(icon).not.toHaveClass("size-4");
    expect(container.querySelector("[data-slot='marker-content']")).toHaveClass(
      "min-w-0",
      "wrap-break-word"
    );
  });

  it("lets a className resize the icon", () => {
    const { container } = render(<MarkerIcon className="size-5" />);
    const icon = container.querySelector("[data-slot='marker-icon']");
    expect(icon).toHaveClass("size-5");
    expect(icon).not.toHaveClass("h-lh");
    expect(icon).not.toHaveClass("w-4");
  });
});
