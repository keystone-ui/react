/**
 * tickets-01 pads ticket numbers to three digits (`#-007`), so a queue that
 * passes 999 holds `#-1000`, which a plain string comparison sorts before
 * `#-999`. Sorting by the ID column compares the digits as numbers.
 */

import { describe, expect, it } from "vitest";

import type { Ticket } from "@/demos/blocks/tickets-01/mock-tickets";
import { applyColumnSort } from "@/demos/blocks/tickets-01/tickets-page";

const ticket = (ticketNumber: string): Ticket => ({
  category: "other",
  channel: "email",
  health: "on-track",
  id: ticketNumber,
  priority: "medium",
  status: "open",
  subject: "Subject",
  ticketNumber,
});

const numbers = (tickets: Ticket[]) => tickets.map((t) => t.ticketNumber);

describe("tickets-01 ID column sort", () => {
  const queue = ["#-1000", "#-999", "#-010", "#-1284", "#-002"].map(ticket);

  it("sorts four-digit numbers after three-digit ones", () => {
    expect(
      numbers(
        applyColumnSort(queue, { columnId: "ticketNumber", direction: "asc" })
      )
    ).toEqual(["#-002", "#-010", "#-999", "#-1000", "#-1284"]);
  });

  it("reverses the same order when descending", () => {
    expect(
      numbers(
        applyColumnSort(queue, { columnId: "ticketNumber", direction: "desc" })
      )
    ).toEqual(["#-1284", "#-1000", "#-999", "#-010", "#-002"]);
  });
});
