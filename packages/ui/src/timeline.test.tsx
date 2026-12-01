import { render, screen, within } from "@testing-library/react";
import type * as React from "react";
import { describe, expect, it } from "vitest";

import {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineGroup,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
} from "./timeline";

// Class wiring and semantics only: jsdom has no layout. The row heights and
// the connector geometry are asserted in real Chromium by the Timeline
// stories' play() functions.
function Event({ who = "Priya Silva" }: { who?: string }) {
  return (
    <TimelineItem>
      <TimelineMarker />
      <TimelineContent>
        {who} <TimelineAction>replied to</TimelineAction>{" "}
        <a href="#thread">Quarterly check-in</a>
      </TimelineContent>
      <TimelineTime dateTime="2026-11-14">2 weeks ago</TimelineTime>
    </TimelineItem>
  );
}

describe("Timeline", () => {
  it("is an ordered list of events", () => {
    render(
      <Timeline aria-label="Activity">
        <Event />
        <Event who="Jane Moore" />
      </Timeline>
    );
    const list = screen.getByRole("list", { name: "Activity" });
    expect(list.tagName).toBe("OL");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(list).toHaveAttribute("data-slot", "timeline");
    expect(list).toHaveAttribute("data-size", "default");
  });

  it("passes size through for the rows to read", () => {
    render(
      <Timeline aria-label="Activity" size="sm">
        <Event />
      </Timeline>
    );
    expect(screen.getByRole("list")).toHaveAttribute("data-size", "sm");
  });

  it("labels each group's list with its heading", () => {
    render(
      <Timeline aria-label="Activity">
        <TimelineGroup label="September">
          <Event />
          <Event />
        </TimelineGroup>
      </Timeline>
    );
    const group = screen.getByRole("list", { name: "September" });
    expect(within(group).getAllByRole("listitem")).toHaveLength(2);
  });

  it("keeps the marker and connector out of the accessibility tree", () => {
    const { container } = render(
      <Timeline aria-label="Activity">
        <Event />
      </Timeline>
    );
    const marker = container.querySelector("[data-slot=timeline-marker]");
    const connector = container.querySelector("[data-slot=timeline-connector]");
    expect(marker).toHaveAttribute("aria-hidden", "true");
    expect(connector).toHaveAttribute("aria-hidden", "true");
    // The last item of a list draws no line down.
    expect(connector).toHaveClass("group-last/timeline-item:hidden");
  });

  it("renders the time as a <time> with its exact value", () => {
    render(
      <Timeline aria-label="Activity">
        <Event />
      </Timeline>
    );
    const time = screen.getByText("2 weeks ago");
    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", "2026-11-14");
  });

  it("mutes the verb and keeps the sentence readable as one string", () => {
    render(
      <Timeline aria-label="Activity">
        <Event />
      </Timeline>
    );
    expect(screen.getByText("replied to")).toHaveClass("text-muted-foreground");
    expect(screen.getByRole("listitem")).toHaveTextContent(
      "Priya Silva replied to Quarterly check-in2 weeks ago"
    );
  });

  it("places content and time in their own columns even without a marker", () => {
    render(
      <Timeline aria-label="Activity">
        <TimelineItem>
          <TimelineContent>No marker</TimelineContent>
          <TimelineTime>Now</TimelineTime>
        </TimelineItem>
      </Timeline>
    );
    expect(screen.getByText("No marker")).toHaveClass("col-start-2");
    expect(screen.getByText("Now")).toHaveClass("col-start-3");
  });

  it("renders the time as another element, such as a RelativeTime, keeping its column", () => {
    function Stamp(props: React.ComponentProps<"time">) {
      return <time data-testid="stamp" dateTime="2026-11-14" {...props} />;
    }
    render(
      <Timeline aria-label="Activity">
        <TimelineItem>
          <TimelineContent>Event</TimelineContent>
          <TimelineTime className="custom-time" render={<Stamp />}>
            2 weeks ago
          </TimelineTime>
        </TimelineItem>
      </Timeline>
    );
    const stamp = screen.getByTestId("stamp");
    expect(stamp.tagName).toBe("TIME");
    expect(stamp).toHaveAttribute("dateTime", "2026-11-14");
    expect(stamp).toHaveClass("col-start-3", "text-xs/5", "custom-time");
    expect(stamp).toHaveTextContent("2 weeks ago");
    expect(document.querySelectorAll("time")).toHaveLength(1);
  });

  it("sets the time a step below the event, on the event's 20px line", () => {
    render(
      <Timeline aria-label="Activity">
        <TimelineItem>
          <TimelineContent>Event</TimelineContent>
          <TimelineTime>Now</TimelineTime>
        </TimelineItem>
      </Timeline>
    );
    expect(screen.getByText("Now")).toHaveClass("text-xs/5");
  });

  it("merges a consumer className on every part", () => {
    render(
      <Timeline aria-label="Activity" className="custom-root">
        <TimelineItem className="custom-item">
          <TimelineMarker className="custom-marker" />
          <TimelineContent className="custom-content">
            Text <TimelineAction className="custom-action">did</TimelineAction>
          </TimelineContent>
          <TimelineTime className="custom-time">Now</TimelineTime>
        </TimelineItem>
      </Timeline>
    );
    for (const name of [
      "custom-root",
      "custom-item",
      "custom-marker",
      "custom-content",
      "custom-action",
      "custom-time",
    ]) {
      expect(document.querySelector(`.${name}`)).not.toBeNull();
    }
  });
});
