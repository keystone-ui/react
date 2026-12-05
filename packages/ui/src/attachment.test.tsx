import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  FileCode,
  File as FileIcon,
  FileImage,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentProgress,
  AttachmentRemove,
  AttachmentTitle,
  formatFileSize,
  getFileIcon,
} from "./attachment";
import { Marker, MarkerContent, MarkerIcon } from "./marker";
import { Suggestion, Suggestions } from "./suggestions";

describe("formatFileSize", () => {
  it("uses decimal units", () => {
    expect(formatFileSize(0, "en")).toBe("0 B");
    expect(formatFileSize(999, "en")).toBe("999 B");
    expect(formatFileSize(1000, "en")).toBe("1 KB");
    expect(formatFileSize(1_234_567, "en")).toBe("1.2 MB");
  });
  it("clamps a negative size to zero", () => {
    expect(formatFileSize(-5, "en")).toBe("0 B");
  });
});

describe("getFileIcon", () => {
  it("prefers the MIME type, then the extension", () => {
    expect(getFileIcon({ name: "x.bin", type: "image/png" })).toBe(FileImage);
    expect(getFileIcon({ name: "report.pdf", type: "application/pdf" })).toBe(
      FileText
    );
    expect(getFileIcon({ name: "data.csv" })).toBe(FileSpreadsheet);
    expect(getFileIcon({ name: "app.tsx" })).toBe(FileCode);
    expect(getFileIcon({ name: "mystery" })).toBe(FileIcon);
  });
});

describe("Attachment", () => {
  it("names the remove button after the file", async () => {
    const onClick = vi.fn();
    render(
      <Attachment state="error">
        <AttachmentContent>
          <AttachmentTitle>report.pdf</AttachmentTitle>
        </AttachmentContent>
        <AttachmentRemove name="report.pdf" onClick={onClick} />
      </Attachment>
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Remove report.pdf" })
    );
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(
      screen.getByTitle("report.pdf").closest("[data-slot=attachment]")
    ).toHaveAttribute("data-state", "error");
  });

  it("clamps progress and reports it", () => {
    render(<AttachmentProgress aria-label="Uploading" value={140} />);
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100"
    );
  });

  it("is indeterminate without a value", () => {
    render(<AttachmentProgress aria-label="Uploading" />);
    const bar = screen.getByRole("progressbar");
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar).toHaveAttribute("data-indeterminate");
  });

  it.each([
    ["NaN (loaded / total while total is 0)", 0 / 0],
    ["Infinity", Number.POSITIVE_INFINITY],
    ["-Infinity", Number.NEGATIVE_INFINITY],
  ])("is indeterminate, not full, for %s", (_, value) => {
    render(<AttachmentProgress aria-label="Uploading" value={value} />);
    const bar = screen.getByRole("progressbar");
    expect(bar).not.toHaveAttribute("aria-valuenow");
    expect(bar).toHaveAttribute("data-indeterminate");
    expect(
      bar.querySelector("[data-slot=attachment-progress-indicator]")
    ).not.toHaveAttribute("style");
  });
});

describe("AttachmentTitle", () => {
  it("cuts a file name before its extension and keeps the full name as the title", () => {
    const name = "IMG_20250914_183022_HDR_portrait_edited.HEIC";
    render(<AttachmentTitle data-testid="title">{name}</AttachmentTitle>);
    const title = screen.getByTestId("title");
    expect(title).toHaveAttribute("title", name);
    expect(title).toHaveTextContent(name);
    // Cut in the middle: the start gives way, the last 8 graphemes of the
    // base and the extension stay whole.
    const head = screen.getByText("IMG_20250914_183022_HDR_portrai");
    expect(head).toHaveClass(
      "min-w-[min(1em,100%)]",
      "text-ellipsis",
      "whitespace-pre"
    );
    expect(screen.getByText("t_edited")).toHaveClass(
      "shrink-0",
      "max-w-[max(0px,calc(100%-1em))]"
    );
    expect(screen.getByText(".HEIC")).toHaveClass("shrink-0");
    // The name keeps its own direction inside an RTL message.
    expect(head.parentElement?.parentElement).toHaveAttribute("dir", "auto");
  });

  it("keeps a short base in one run", () => {
    render(<AttachmentTitle>{"IMG_1234.HEIC"}</AttachmentTitle>);
    expect(screen.getByText("IMG_1234")).toHaveClass("truncate");
  });

  it.each([
    ["no dot", "README"],
    ["a dotfile", ".env"],
    ["a trailing dot", "draft."],
    ["a dot too far from the end", "Q3 v2.final review"],
  ])("does not split %s", (_, name) => {
    render(<AttachmentTitle data-testid="title">{name}</AttachmentTitle>);
    const title = screen.getByTestId("title");
    expect(title).toHaveClass("truncate");
    expect(title.children).toHaveLength(0);
    expect(title).toHaveAttribute("title", name);
  });

  it("titles mixed children without splitting them", () => {
    render(
      <AttachmentTitle data-testid="title">
        Report {2026}.pdf <span aria-hidden="true">✓</span>
      </AttachmentTitle>
    );
    const title = screen.getByTestId("title");
    expect(title).toHaveAttribute("title", "Report 2026.pdf");
    expect(title).toHaveClass("truncate");
  });

  it("lets a passed title win, and an empty one turn it off", () => {
    const { rerender } = render(
      <AttachmentTitle data-testid="title" title="Shared by Ana">
        notes.md
      </AttachmentTitle>
    );
    expect(screen.getByTestId("title")).toHaveAttribute(
      "title",
      "Shared by Ana"
    );
    rerender(
      <AttachmentTitle data-testid="title" title="">
        notes.md
      </AttachmentTitle>
    );
    expect(screen.getByTestId("title")).toHaveAttribute("title", "");
  });
});

describe("AttachmentDescription", () => {
  it("keeps its text as the title", () => {
    render(
      <AttachmentDescription data-testid="description">
        Upload failed: file exceeds the {25} MB workspace limit
      </AttachmentDescription>
    );
    expect(screen.getByTestId("description")).toHaveAttribute(
      "title",
      "Upload failed: file exceeds the 25 MB workspace limit"
    );
  });

  it("wraps an error reason between words, not at any letter", () => {
    // On a 320px phone at 200% text the reason's column is a few letters
    // wide; `wrap-anywhere` cut "Upload" into "Upl" / "oad".
    render(
      <AttachmentDescription data-testid="description">
        Upload failed
      </AttachmentDescription>
    );
    const description = screen.getByTestId("description");
    expect(description).toHaveClass(
      "group-data-[state=error]/attachment:wrap-break-word",
      "group-data-[state=error]/attachment:hyphens-auto"
    );
    expect(description.className).not.toContain("wrap-anywhere");
  });
});

describe("Marker", () => {
  it("has no role by default and hides its icon", () => {
    render(
      <Marker data-testid="marker" variant="separator">
        <MarkerIcon data-testid="icon">•</MarkerIcon>
        <MarkerContent>Today</MarkerContent>
      </Marker>
    );
    const marker = screen.getByTestId("marker");
    expect(marker).not.toHaveAttribute("role");
    expect(marker).toHaveAttribute("data-slot", "marker");
    expect(screen.getByTestId("icon")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Suggestions", () => {
  it("calls the suggestion's and the row's onSelect with the text", async () => {
    const rowSelect = vi.fn();
    const ownSelect = vi.fn();
    render(
      <Suggestions onSelect={rowSelect}>
        <Suggestion onSelect={ownSelect} suggestion="Track my order" />
        <Suggestion suggestion="Talk to a person" />
      </Suggestions>
    );
    expect(screen.getByRole("group", { name: "Suggestions" })).toBeVisible();
    await userEvent.click(
      screen.getByRole("button", { name: "Track my order" })
    );
    expect(ownSelect).toHaveBeenCalledWith("Track my order");
    expect(rowSelect).toHaveBeenCalledWith("Track my order");
  });

  it("caps a suggestion to the row and keeps its full text readable", () => {
    const prompt =
      "Summarize the last three incidents and draft a status page update";
    render(
      <Suggestions>
        <Suggestion suggestion={prompt} />
        <Suggestion suggestion="Hi">
          <svg data-testid="icon" />
          Say hi
        </Suggestion>
      </Suggestions>
    );
    const button = screen.getByRole("button", { name: prompt });
    expect(button).toHaveClass("max-w-[80cqi]");
    const label = screen.getByText(prompt);
    expect(label.tagName).toBe("SPAN");
    expect(label).toHaveClass("min-w-0", "truncate");
    expect(label).toHaveAttribute("title", prompt);
    // Children: the text is wrapped, the icon stays a direct child.
    expect(screen.getByText("Say hi")).toHaveAttribute("title", "Say hi");
    expect(screen.getByTestId("icon").parentElement).toHaveAttribute(
      "data-slot",
      "suggestion"
    );
    expect(
      screen
        .getByRole("group", { name: "Suggestions" })
        .closest("[data-slot=reel]")
    ).toHaveClass("@container/suggestions");
  });
});
