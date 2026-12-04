import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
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

describe("TraceTitle and TraceDescription title", () => {
  const command = "pnpm --filter @keystoneui/react exec vitest run";

  it("holds the full text of a plain string, so a cut title stays readable", () => {
    render(
      <TraceLine>
        <TraceTitle>
          Read packages/ui/src/data-table-column-header.tsx
        </TraceTitle>
        <TraceDescription>PrismaClientKnownRequestError</TraceDescription>
      </TraceLine>
    );
    expect(
      screen.getByText("Read packages/ui/src/data-table-column-header.tsx")
    ).toHaveAttribute(
      "title",
      "Read packages/ui/src/data-table-column-header.tsx"
    );
    expect(screen.getByText("PrismaClientKnownRequestError")).toHaveAttribute(
      "title",
      "PrismaClientKnownRequestError"
    );
  });

  it("joins strings and numbers the way JSX renders them", () => {
    const verb = "Ran";
    const count = 3;
    render(
      <TraceLine>
        <TraceTitle data-testid="title">
          {verb} {command}
        </TraceTitle>
        <TraceDescription data-testid="description">
          {count} of {1284} files
        </TraceDescription>
      </TraceLine>
    );
    expect(screen.getByTestId("title")).toHaveAttribute(
      "title",
      `Ran ${command}`
    );
    expect(screen.getByTestId("description")).toHaveAttribute(
      "title",
      "3 of 1284 files"
    );
  });

  it("collapses whitespace runs and newlines as the one-line row shows them", () => {
    render(
      <TraceTitle data-testid="title">{"  Ran\n  pnpm   build  "}</TraceTitle>
    );
    expect(screen.getByTestId("title")).toHaveAttribute(
      "title",
      "Ran pnpm build"
    );
  });

  it("leaves element children out, so screen-reader text is not in the tooltip", () => {
    render(
      <TraceTitle data-testid="title">
        Continuous integration | pnpm.io
        <span className="sr-only"> (opens in a new tab)</span>
      </TraceTitle>
    );
    expect(screen.getByTestId("title")).toHaveAttribute(
      "title",
      "Continuous integration | pnpm.io"
    );
  });

  it("skips null, false and undefined children", () => {
    const seconds: number | undefined = undefined;
    render(
      <TraceTitle data-testid="title">
        Thought{false}
        {null}
        {seconds}
      </TraceTitle>
    );
    expect(screen.getByTestId("title")).toHaveAttribute("title", "Thought");
  });

  it("sets no title when there is no text", () => {
    render(
      <TraceLine>
        <TraceTitle data-testid="empty">{""}</TraceTitle>
        <TraceTitle data-testid="blank">{"   "}</TraceTitle>
        <TraceTitle data-testid="element">
          <code>build</code>
        </TraceTitle>
        <TraceDescription data-testid="none" />
      </TraceLine>
    );
    for (const id of ["empty", "blank", "element", "none"]) {
      expect(screen.getByTestId(id)).not.toHaveAttribute("title");
    }
  });

  it("lets a title you pass win, and an empty one turn the tooltip off", () => {
    render(
      <TraceLine>
        <TraceTitle data-testid="given" title={`Ran ${command} (exit 1)`}>
          Ran {command}
        </TraceTitle>
        <TraceTitle data-testid="off" title="">
          Ran {command}
        </TraceTitle>
      </TraceLine>
    );
    expect(screen.getByTestId("given")).toHaveAttribute(
      "title",
      `Ran ${command} (exit 1)`
    );
    expect(screen.getByTestId("off")).toHaveAttribute("title", "");
  });

  it("keeps the row's accessible name the visible text, not the tooltip", () => {
    render(
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceTitle>Ran {command}</TraceTitle>
            <TraceDescription>2m 14s</TraceDescription>
          </TraceLine>
        </TraceCollapsibleTrigger>
      </TraceCollapsible>
    );
    // The name comes from the content (jsdom joins the two spans with no
    // space); the title would add the command a second time.
    const trigger = screen.getByRole("button");
    expect(trigger).toHaveAccessibleName(trigger.textContent ?? "");
    expect(trigger.textContent).toBe(`Ran ${command}2m 14s`);
  });
});
