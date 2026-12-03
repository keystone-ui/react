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
      screen.getByText("report.pdf").closest("[data-slot=attachment]")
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
});
