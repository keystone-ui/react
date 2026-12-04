import { act, render, renderHook, screen } from "@testing-library/react";
import type * as React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useTableColumnWidths,
} from "./table";

// =============================================================================
// Table
// =============================================================================
describe("Table", () => {
  it("renders a table element", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("has data-slot attribute", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("table")).toHaveAttribute("data-slot", "table");
  });

  it("applies custom className", () => {
    render(
      <Table className="custom-class">
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("table")).toHaveClass("custom-class");
  });

  it("wraps table in a container div", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    const container = screen.getByRole("table").parentElement;
    expect(container).toHaveAttribute("data-slot", "table-container");
  });

  // overflow-x: auto + default overflow-y: visible computes to overflow-y: auto
  // (CSS Overflow L3), which paints a phantom vertical scrollbar on macOS
  // "Always show scrollbars". Pin both axes so the promotion can't recur.
  it("pins both overflow axes on the container", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    const container = screen.getByRole("table").parentElement;
    expect(container).toHaveClass("overflow-x-auto", "overflow-y-hidden");
  });

  it("sets data-size attribute", () => {
    render(
      <Table size="sm">
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("table")).toHaveAttribute("data-size", "sm");
  });

  it("sets data-variant attribute", () => {
    render(
      <Table variant="card">
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("table")).toHaveAttribute("data-variant", "card");
  });

  it("sets data-hoverable when hoverable is true", () => {
    render(
      <Table hoverable>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("table")).toHaveAttribute("data-hoverable", "true");
  });

  it("does not set data-hoverable when hoverable is false", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("table")).not.toHaveAttribute("data-hoverable");
  });

  it("forwards ref", () => {
    const ref = vi.fn();
    render(
      <Table ref={ref}>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(ref).toHaveBeenCalled();
    expect(ref.mock.calls[0][0]).toBeInstanceOf(HTMLTableElement);
  });
});

// =============================================================================
// TableHeader
// =============================================================================
describe("TableHeader", () => {
  it("renders a thead element", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    expect(screen.getByRole("rowgroup")).toBeInTheDocument();
  });

  it("has data-slot attribute", () => {
    render(
      <Table>
        <TableHeader data-testid="thead">
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    expect(screen.getByTestId("thead")).toHaveAttribute(
      "data-slot",
      "table-header"
    );
  });

  it("applies custom className", () => {
    render(
      <Table>
        <TableHeader className="custom-class" data-testid="thead">
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    expect(screen.getByTestId("thead")).toHaveClass("custom-class");
  });
});

// =============================================================================
// TableBody
// =============================================================================
describe("TableBody", () => {
  it("renders a tbody element", () => {
    render(
      <Table>
        <TableBody data-testid="tbody">
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByTestId("tbody").tagName).toBe("TBODY");
  });

  it("has data-slot attribute", () => {
    render(
      <Table>
        <TableBody data-testid="tbody">
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByTestId("tbody")).toHaveAttribute(
      "data-slot",
      "table-body"
    );
  });

  it("applies custom className", () => {
    render(
      <Table>
        <TableBody className="custom-class" data-testid="tbody">
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByTestId("tbody")).toHaveClass("custom-class");
  });
});

// =============================================================================
// TableFooter
// =============================================================================
describe("TableFooter", () => {
  it("renders a tfoot element", () => {
    render(
      <Table>
        <TableFooter data-testid="tfoot">
          <TableRow>
            <TableCell>Footer</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    );
    expect(screen.getByTestId("tfoot").tagName).toBe("TFOOT");
  });

  it("has data-slot attribute", () => {
    render(
      <Table>
        <TableFooter data-testid="tfoot">
          <TableRow>
            <TableCell>Footer</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    );
    expect(screen.getByTestId("tfoot")).toHaveAttribute(
      "data-slot",
      "table-footer"
    );
  });

  it("applies custom className", () => {
    render(
      <Table>
        <TableFooter className="custom-class" data-testid="tfoot">
          <TableRow>
            <TableCell>Footer</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    );
    expect(screen.getByTestId("tfoot")).toHaveClass("custom-class");
  });
});

// =============================================================================
// TableRow
// =============================================================================
describe("TableRow", () => {
  it("renders a tr element", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("row")).toBeInTheDocument();
  });

  it("has data-slot attribute", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("row")).toHaveAttribute("data-slot", "table-row");
  });

  it("applies custom className", () => {
    render(
      <Table>
        <TableBody>
          <TableRow className="custom-class">
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("row")).toHaveClass("custom-class");
  });
});

// =============================================================================
// TableHead
// =============================================================================
describe("TableHead", () => {
  it("renders a th element", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    expect(screen.getByRole("columnheader")).toBeInTheDocument();
  });

  it("has data-slot attribute", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    expect(screen.getByRole("columnheader")).toHaveAttribute(
      "data-slot",
      "table-head"
    );
  });

  it("applies custom className", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="custom-class">Header</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    expect(screen.getByRole("columnheader")).toHaveClass("custom-class");
  });

  it("renders text content", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    expect(screen.getByText("Name")).toBeInTheDocument();
  });
});

// =============================================================================
// TableCell
// =============================================================================
describe("TableCell", () => {
  it("renders a td element", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("cell")).toBeInTheDocument();
  });

  it("has data-slot attribute", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("cell")).toHaveAttribute("data-slot", "table-cell");
  });

  it("applies custom className", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell className="custom-class">Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("cell")).toHaveClass("custom-class");
  });

  it("renders text content", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>John Doe</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByText("John Doe")).toBeInTheDocument();
  });
});

// =============================================================================
// TableCaption
// =============================================================================
describe("TableCaption", () => {
  it("renders a caption element", () => {
    render(
      <Table>
        <TableCaption>A list of users</TableCaption>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByText("A list of users")).toBeInTheDocument();
    expect(screen.getByText("A list of users").tagName).toBe("CAPTION");
  });

  it("has data-slot attribute", () => {
    render(
      <Table>
        <TableCaption>Caption</TableCaption>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByText("Caption")).toHaveAttribute(
      "data-slot",
      "table-caption"
    );
  });

  it("applies custom className", () => {
    render(
      <Table>
        <TableCaption className="custom-class">Caption</TableCaption>
        <TableBody>
          <TableRow>
            <TableCell>Cell</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByText("Caption")).toHaveClass("custom-class");
  });
});

// =============================================================================
// Full Table composition
// =============================================================================
describe("Table composition", () => {
  it("renders a complete table with all parts", () => {
    render(
      <Table>
        <TableCaption>User list</TableCaption>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Email</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>John</TableCell>
            <TableCell>john@example.com</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2}>Total: 1</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    );

    expect(screen.getByText("User list")).toBeInTheDocument();
    expect(screen.getByText("Name")).toBeInTheDocument();
    expect(screen.getByText("Email")).toBeInTheDocument();
    expect(screen.getByText("John")).toBeInTheDocument();
    expect(screen.getByText("john@example.com")).toBeInTheDocument();
    expect(screen.getByText("Total: 1")).toBeInTheDocument();
  });
});

const NAME_LABEL_RE = /name/i;

// =============================================================================
// Sorting
// =============================================================================
describe("TableHead sorting", () => {
  // The three-way distinction is the whole point. `aria-sort="none"` on a
  // column that cannot be sorted tells a screen-reader user that it can be.
  it("emits no aria-sort when the prop is omitted", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    expect(screen.getByRole("columnheader")).not.toHaveAttribute("aria-sort");
  });

  it.each([
    [null, "none"],
    ["asc", "ascending"],
    ["desc", "descending"],
  ] as const)("sortDirection=%s gives aria-sort=%s", (direction, expected) => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead sortDirection={direction}>Name</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    expect(screen.getByRole("columnheader")).toHaveAttribute(
      "aria-sort",
      expected
    );
  });
});

describe("TableSortButton", () => {
  const renderIn = (node: React.ReactNode) =>
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead sortDirection={null}>{node}</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );

  it("renders a real button by default", () => {
    renderIn(<TableSortButton>Name</TableSortButton>);
    const button = screen.getByRole("button", { name: NAME_LABEL_RE });
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveAttribute("type", "button");
  });

  // The dual-mode proof: the same component serves a URL-driven server table
  // and a client-state one.
  it("becomes an anchor via render, keeping data-slot", () => {
    renderIn(
      // biome-ignore lint/a11y/useValidAnchor: exercising polymorphism
      <TableSortButton render={<a href="?sort=name" />}>Name</TableSortButton>
    );
    const link = screen.getByRole("link", { name: NAME_LABEL_RE });
    expect(link).toHaveAttribute("href", "?sort=name");
    expect(link).toHaveAttribute("data-slot", "table-sort-button");
  });

  it("fires onClick", () => {
    const onClick = vi.fn();
    renderIn(<TableSortButton onClick={onClick}>Name</TableSortButton>);
    screen.getByRole("button", { name: NAME_LABEL_RE }).click();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it.each([
    [null, "lucide-arrow-up-down"],
    ["asc", "lucide-arrow-up"],
    ["desc", "lucide-arrow-down"],
  ] as const)("direction=%s renders %s", (direction, icon) => {
    const { container } = renderIn(
      <TableSortButton direction={direction}>Name</TableSortButton>
    );
    expect(container.querySelector("svg")).toHaveClass(icon);
  });

  // A permanently visible marker is what distinguishes the sortable columns
  // from the ones that are not, so hiding it is opt-in.
  it("keeps the inactive marker visible by default", () => {
    const { container } = renderIn(<TableSortButton>Name</TableSortButton>);
    expect(container.querySelector("svg")).toHaveClass("opacity-40");
  });

  it("hides the inactive marker when revealOnHover is set", () => {
    const { container } = renderIn(
      <TableSortButton revealOnHover>Name</TableSortButton>
    );
    expect(container.querySelector("svg")).toHaveClass("opacity-0");
  });
});

// =============================================================================
// Numeric columns
// =============================================================================
describe("numeric", () => {
  it("right-aligns a head with tabular figures", () => {
    render(
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead numeric>Deploys</TableHead>
          </TableRow>
        </TableHeader>
      </Table>
    );
    const head = screen.getByRole("columnheader");
    expect(head).toHaveAttribute("data-numeric", "true");
    // `text-end`, not `text-right` — the column has to flip in RTL.
    expect(head).toHaveClass("data-numeric:text-end");
  });

  it("right-aligns a cell with tabular figures", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell numeric>42</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("cell")).toHaveAttribute("data-numeric", "true");
  });

  it("sets no data-numeric by default", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell>Platform</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("cell")).not.toHaveAttribute("data-numeric");
  });
});

// =============================================================================
// TableEmpty
// =============================================================================
describe("TableEmpty", () => {
  it("renders a spanning cell and suppresses the row hover", () => {
    render(
      <Table>
        <TableBody>
          <TableEmpty colSpan={4}>No results.</TableEmpty>
        </TableBody>
      </Table>
    );
    const cell = screen.getByRole("cell");
    expect(cell).toHaveAttribute("colspan", "4");
    expect(cell).toHaveAttribute("data-slot", "table-empty");
    expect(cell.closest("tr")).toHaveAttribute("data-slot", "table-empty-row");
    expect(cell.closest("tr")).toHaveClass("hover:bg-transparent");
  });

  it("renders composed children", () => {
    render(
      <Table>
        <TableBody>
          <TableEmpty colSpan={2}>
            <div>Nothing here yet</div>
          </TableEmpty>
        </TableBody>
      </Table>
    );
    expect(screen.getByText("Nothing here yet")).toBeInTheDocument();
  });
});

// =============================================================================
// Scroll container
// =============================================================================
describe("table container", () => {
  it("forwards containerClassName", () => {
    const { container } = render(<Table containerClassName="max-h-96" />);
    expect(
      container.querySelector('[data-slot="table-container"]')
    ).toHaveClass("max-h-96");
  });

  // overflow-y is pinned to hidden by default (an implicit promotion to auto
  // renders a permanent vertical gutter on macOS), so a scrolling viewport --
  // and therefore a sticky header -- has to be reachable from outside.
  it("lets containerClassName override overflow-y", () => {
    const { container } = render(
      <Table containerClassName="overflow-y-auto" />
    );
    const scroller = container.querySelector('[data-slot="table-container"]');
    expect(scroller).toHaveClass("overflow-y-auto");
    expect(scroller).not.toHaveClass("overflow-y-hidden");
  });

  it("forwards containerProps", () => {
    const { container } = render(
      <Table containerProps={{ "aria-label": "Scrollable", id: "scroller" }} />
    );
    const scroller = container.querySelector('[data-slot="table-container"]');
    expect(scroller).toHaveAttribute("id", "scroller");
    expect(scroller).toHaveAttribute("aria-label", "Scrollable");
  });
});

// =============================================================================
// Row ladder, borders and layout
//
// Class wiring only: jsdom loads no CSS. The resolved heights, the sticky
// divider and the ellipsis are asserted in real Chromium by the play()
// functions of the Row Heights, Sticky Header and Truncate stories.
// =============================================================================
function OneRow(props: React.ComponentProps<typeof Table>) {
  return (
    <Table {...props}>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>Ada</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

describe("row ladder", () => {
  it("separates borders so dividers live on the cells", () => {
    render(<OneRow />);
    expect(screen.getByRole("table")).toHaveClass(
      "border-separate",
      "border-spacing-0"
    );
    expect(screen.getByRole("columnheader")).toHaveClass("border-b");
    expect(screen.getByRole("cell")).toHaveClass("border-b");
    expect(screen.getAllByRole("row")[0]).not.toHaveClass("border-b");
  });

  it("gives a header and a body cell the same rung at every size", () => {
    // The Table declares the rung as an inherited custom property; header
    // and body cells read the same one. Pixels are measured in the Row
    // Heights and Section Sizes stories.
    render(<OneRow size="lg" />);
    const rung = "h-(--ks-table-row-height,var(--ks-control-md,2.5rem))";
    expect(screen.getByRole("columnheader")).toHaveClass(rung);
    expect(screen.getByRole("cell")).toHaveClass(rung);
    const table = screen.getByRole("table");
    expect(table).toHaveAttribute("data-size", "lg");
    expect(table).toHaveClass(
      "data-[size=lg]:[--ks-table-row-height:var(--ks-control-lg,3rem)]"
    );
  });

  it("lets a consumer's height class replace the rung", () => {
    // The rung used to sit behind size variants, which beat a plain `h-14`
    // at sm and lg. It is one utility now, so tailwind-merge replaces it.
    render(
      <Table size="sm">
        <TableBody>
          <TableRow>
            <TableCell className="h-14">Tall</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    const cell = screen.getByRole("cell");
    expect(cell).toHaveClass("h-14");
    expect(cell.className).not.toContain("--ks-table-row-height");
  });

  it("keeps text-sm at every size", () => {
    render(<OneRow size="sm" />);
    const table = screen.getByRole("table");
    expect(table).toHaveClass("text-sm");
    expect(table.className).not.toContain("text-xs");
  });

  it("aligns headers to the start edge so RTL flips them", () => {
    render(<OneRow />);
    const head = screen.getByRole("columnheader");
    expect(head).toHaveClass("text-start");
    expect(head).not.toHaveClass("text-left");
  });
});

describe("stickyHeader", () => {
  it("is off by default", () => {
    render(<OneRow />);
    expect(screen.getByRole("table")).not.toHaveAttribute("data-sticky-header");
  });

  it("pins the header on the z scale, on the table surface, static in print", () => {
    render(<OneRow stickyHeader />);
    expect(screen.getByRole("table")).toHaveAttribute("data-sticky-header");
    const thead = screen.getAllByRole("rowgroup")[0];
    expect(thead).toHaveClass(
      "group-data-[sticky-header]/table:sticky",
      "group-data-[sticky-header]/table:top-0",
      "group-data-[sticky-header]/table:z-(--z-sticky,30)",
      "group-data-[sticky-header]/table:bg-(--ks-table-surface,var(--background))",
      "group-data-[sticky-header]/table:print:static"
    );
  });
});

describe("layout and truncate", () => {
  it("sets data-layout only for fixed", () => {
    const { rerender } = render(<OneRow />);
    expect(screen.getByRole("table")).not.toHaveAttribute("data-layout");
    rerender(<OneRow layout="fixed" />);
    expect(screen.getByRole("table")).toHaveAttribute("data-layout", "fixed");
    expect(screen.getByRole("table")).toHaveClass(
      "data-[layout=fixed]:table-fixed"
    );
  });

  it("marks a truncating cell and never leaks the prop to the DOM", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell truncate>Long</TableCell>
            <TableCell>Short</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    const [cut, plain] = screen.getAllByRole("cell");
    expect(cut).toHaveAttribute("data-truncate");
    expect(cut).not.toHaveAttribute("truncate");
    expect(plain).not.toHaveAttribute("data-truncate");
  });
});

describe("wrap", () => {
  it("lets a cell wrap with padding scaled to the size, off by default", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell wrap>A long note</TableCell>
            <TableCell>Owner</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    const [wrapping, plain] = screen.getAllByRole("cell");
    expect(wrapping).toHaveAttribute("data-wrap");
    expect(wrapping).not.toHaveAttribute("wrap");
    // The padding is the rung's wrap padding (4, 8 or 12px), declared with
    // the rung on the Table or a section; the Wrap story measures it.
    expect(wrapping).toHaveClass(
      "data-wrap:whitespace-normal",
      "data-wrap:py-(--ks-table-wrap-py,0.5rem)"
    );
    expect(plain).not.toHaveAttribute("data-wrap");
  });

  // A pasted link set the column's min-content and made the table scroll;
  // the worst-case Table story measures that it now wraps in the column.
  it("breaks a link anywhere, above a floor that keeps words whole", () => {
    render(
      <Table>
        <TableBody>
          <TableRow>
            <TableCell wrap>https://example.com/a/very/long/path</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    expect(screen.getByRole("cell")).toHaveClass(
      "data-wrap:wrap-anywhere",
      "data-wrap:min-w-(--ks-table-wrap-min-width,8rem)"
    );
  });
});

describe("fixed-layout heads", () => {
  // A label longer than its fixed column painted over the next head.
  it("cut a label longer than the column with an ellipsis", () => {
    render(<OneRow layout="fixed" />);
    expect(screen.getByRole("columnheader")).toHaveClass(
      "group-data-[layout=fixed]/table:overflow-hidden",
      "group-data-[layout=fixed]/table:text-ellipsis"
    );
  });
});

describe("header type", () => {
  it("is regular weight and muted, so the data carries the emphasis", () => {
    render(<OneRow />);
    const head = screen.getByRole("columnheader");
    expect(head).toHaveClass("font-normal", "text-muted-foreground");
    expect(head).not.toHaveClass("font-medium");
  });

  it("returns the actively sorted column to the foreground colour", () => {
    render(<OneRow />);
    expect(screen.getByRole("columnheader")).toHaveClass(
      "aria-[sort=ascending]:text-foreground",
      "aria-[sort=descending]:text-foreground"
    );
  });
});

describe("dividers", () => {
  it("draws row lines only by default", () => {
    render(<OneRow />);
    expect(screen.getByRole("table")).not.toHaveAttribute("data-dividers");
  });

  it("adds column lines on every cell but the last for grid", () => {
    render(<OneRow dividers="grid" />);
    expect(screen.getByRole("table")).toHaveAttribute("data-dividers", "grid");
    for (const cell of [
      screen.getByRole("columnheader"),
      screen.getByRole("cell"),
    ]) {
      expect(cell).toHaveClass(
        "group-data-[dividers=grid]/table:not-last:border-e"
      );
    }
  });

  it("is ignored by the card variant, which separates rows with space", () => {
    render(<OneRow dividers="grid" variant="card" />);
    expect(screen.getByRole("table")).not.toHaveAttribute("data-dividers");
  });
});

describe("selected rows", () => {
  it("highlights data-selected rows as well as data-state=selected", () => {
    render(<OneRow />);
    const row = screen.getAllByRole("row")[1];
    expect(row).toHaveClass(
      "data-[state=selected]:bg-muted",
      "data-selected:bg-muted"
    );
  });
});

describe("pinned columns", () => {
  const Pinned = () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead pinned>Name</TableHead>
          <TableHead
            pinned
            style={{ "--ks-pin-offset": "160px" } as React.CSSProperties}
          >
            Plan
          </TableHead>
          <TableHead>Value</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell pinned>Ada</TableCell>
          <TableCell pinned>Scale</TableCell>
          <TableCell>$1,200</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );

  it("sticks pinned heads and cells to the inline start, at their offset", () => {
    render(<Pinned />);
    for (const name of ["Name", "Ada", "Scale"]) {
      const cell = screen.getByText(name);
      expect(cell).toHaveAttribute("data-pinned");
      expect(cell).toHaveClass("sticky", "start-(--ks-pin-offset,0px)");
      expect(cell).toHaveClass("print:static");
    }
    expect(screen.getByText("$1,200")).not.toHaveAttribute("data-pinned");
    expect(screen.getByText("$1,200")).not.toHaveClass("sticky");
  });

  it("paints a pinned cell with its row's background, so it stays opaque", () => {
    render(<Pinned />);
    expect(screen.getByText("Ada")).toHaveClass(
      "bg-(--ks-row-bg,var(--ks-table-surface,var(--background)))"
    );
    expect(screen.getAllByRole("row")[1]).toHaveClass(
      "[--ks-row-bg:var(--ks-table-surface,var(--background))]",
      "data-selected:[--ks-row-bg:var(--muted)]"
    );
  });

  it("flags the container once it scrolls sideways, in either direction", () => {
    const { container } = render(<Pinned />);
    const scroller = container.querySelector(
      '[data-slot="table-container"]'
    ) as HTMLElement;
    expect(scroller).not.toHaveAttribute("data-scrolled");
    scroller.scrollLeft = 40;
    scroller.dispatchEvent(new Event("scroll"));
    expect(scroller).toHaveAttribute("data-scrolled");
    scroller.scrollLeft = -40;
    scroller.dispatchEvent(new Event("scroll"));
    expect(scroller).toHaveAttribute("data-scrolled");
    scroller.scrollLeft = 0;
    scroller.dispatchEvent(new Event("scroll"));
    expect(scroller).not.toHaveAttribute("data-scrolled");
  });

  it("still calls the container's own onScroll", () => {
    const onScroll = vi.fn();
    const { container } = render(
      <Table containerProps={{ onScroll }}>
        <TableBody>
          <TableRow>
            <TableCell pinned>Ada</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    );
    const scroller = container.querySelector(
      '[data-slot="table-container"]'
    ) as HTMLElement;
    scroller.dispatchEvent(new Event("scroll"));
    expect(onScroll).toHaveBeenCalledTimes(1);
  });
});

// =============================================================================
// useTableColumnWidths: saved widths
// =============================================================================
describe("useTableColumnWidths with a storageKey", () => {
  const KEY = "test:widths";
  const DEFAULTS = { company: 200, value: 120 };

  afterEach(() => {
    localStorage.clear();
    vi.useRealTimers();
  });

  it("restores the saved widths after mounting, clamped, ignoring the rest", () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({ company: 260, stray: 50, value: 9000 })
    );
    const { result } = renderHook(() =>
      useTableColumnWidths(DEFAULTS, { maxWidth: 400, storageKey: KEY })
    );
    expect(result.current.widths).toEqual({ company: 260, value: 400 });
  });

  it("saves a change once the drag settles", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() =>
      useTableColumnWidths(DEFAULTS, { storageKey: KEY })
    );
    act(() => result.current.setWidth("company", 240));
    expect(localStorage.getItem(KEY)).toBeNull();
    act(() => vi.runAllTimers());
    expect(JSON.parse(localStorage.getItem(KEY) ?? "{}")).toEqual({
      company: 240,
      value: 120,
    });
  });

  it("forgets the saved widths when everything is reset", () => {
    vi.useFakeTimers();
    localStorage.setItem(KEY, JSON.stringify({ company: 260 }));
    const { result } = renderHook(() =>
      useTableColumnWidths(DEFAULTS, { storageKey: KEY })
    );
    act(() => result.current.reset());
    act(() => vi.runAllTimers());
    expect(localStorage.getItem(KEY)).toBeNull();
    expect(result.current.widths).toEqual(DEFAULTS);
  });

  it("survives a storage that throws", () => {
    const get = vi
      .spyOn(Storage.prototype, "getItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    const { result } = renderHook(() =>
      useTableColumnWidths(DEFAULTS, { storageKey: KEY })
    );
    expect(result.current.widths).toEqual(DEFAULTS);
    get.mockRestore();
  });
});
