import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "./trace";

describe("Trace", () => {
  it("puts the status on data-status, and none for done work", () => {
    render(
      <Trace>
        <TraceLine data-testid="done">
          <TraceTitle>Ran pnpm install</TraceTitle>
        </TraceLine>
        <TraceLine data-testid="running" status="running">
          <TraceTitle>Running pnpm build</TraceTitle>
        </TraceLine>
      </Trace>
    );
    expect(screen.getByTestId("done")).not.toHaveAttribute("data-status");
    expect(screen.getByTestId("running")).toHaveAttribute(
      "data-status",
      "running"
    );
  });

  it("hides icons from assistive tech, so the title names the row", () => {
    render(
      <TraceLine>
        <TraceIcon data-testid="icon">
          <svg />
        </TraceIcon>
        <TraceTitle>Read package.json</TraceTitle>
      </TraceLine>
    );
    expect(screen.getByTestId("icon")).toHaveAttribute("aria-hidden", "true");
  });

  it("makes the trigger a button with aria-expanded, a hidden chevron, and keeps closed detail mounted", () => {
    render(
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceTitle>Ran node --version</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>v24.18.0</TraceCollapsibleContent>
      </TraceCollapsible>
    );
    const trigger = screen.getByRole("button", { name: "Ran node --version" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(
      trigger.querySelector('[data-slot="trace-collapsible-chevron"]')
    ).toHaveAttribute("aria-hidden", "true");
    // Mounted while closed, so nested rows keep their state.
    expect(screen.getByText("v24.18.0")).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
  });

  it("puts a string className on the inner detail column", () => {
    render(
      <TraceCollapsible defaultOpen>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceTitle>Row</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="font-mono">
          Detail
        </TraceCollapsibleContent>
      </TraceCollapsible>
    );
    const inner = screen.getByText("Detail");
    expect(inner).toHaveAttribute(
      "data-slot",
      "trace-collapsible-content-inner"
    );
    expect(inner).toHaveClass("font-mono", "border-s");
  });
});
