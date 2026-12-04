/**
 * bet-slip-01's arithmetic. Money is cents throughout, so a slip of many
 * singles never shows a total like €30.000000004.
 */

import { describe, expect, it } from "vitest";

import {
  accumulatorOdds,
  blockReason,
  changedSelections,
  formatMoney,
  formatOdds,
  parseStake,
  type Selection,
  slipTotals,
} from "@/demos/blocks/bet-slip-01/bet-slip-math";

const sel = (id: string, odds: number, acceptedOdds = odds): Selection => ({
  acceptedOdds,
  event: "A v B",
  id,
  market: "Match result",
  odds,
  pick: id,
});

describe("parseStake", () => {
  it.each([
    ["10", 1000],
    ["2.5", 250],
    ["2,5", 250],
    ["0.105", 11],
    ["", 0],
    ["-3", 0],
    ["abc", 0],
  ])("%j -> %d cents", (input, cents) => {
    expect(parseStake(input)).toBe(cents);
  });

  // The slip prints en-IE money, so "," groups thousands: "1,000" read as a
  // decimal comma used to stake €1.00 instead of €1,000.
  it.each([
    ["1,000", 100_000],
    ["12,345", 1_234_500],
    ["1,000,000", 100_000_000],
    ["1,000.50", 100_050],
    ["1.000,50", 100_050],
    ["1.000.000", 100_000_000],
    ["€1,000.00", 100_000],
    ["1 000", 100_000],
    ["0,5", 50],
    [".5", 50],
  ])("reads %j as %d cents", (input, cents) => {
    expect(parseStake(input)).toBe(cents);
  });

  it.each(["1.000", "12.500", "1,00,000", "1,000.000,5", "1.2.3", "1,0,0"])(
    "refuses %j rather than guess",
    (input) => {
      expect(parseStake(input)).toBe(0);
    }
  );

  it("parses every amount the slip prints back to the same cents", () => {
    for (const cents of [1, 50, 99, 100, 250, 99_999, 100_000, 123_456_789]) {
      expect(parseStake(formatMoney(cents))).toBe(cents);
    }
  });

  it("never reads a stake smaller than either locale would", () => {
    // Each input with its en-IE and its continental reading, in cents.
    const readings: [string, number, number][] = [
      ["1,000", 100_000, 100],
      ["1.000", 100, 100_000],
      ["2,505", 250_500, 251],
      ["2.505", 251, 250_500],
    ];
    for (const [input, irish, continental] of readings) {
      const cents = parseStake(input);
      expect([0, Math.max(irish, continental)]).toContain(cents);
    }
  });
});

describe("formatOdds", () => {
  it("groups thousands and keeps two places", () => {
    expect(formatOdds(2.1)).toBe("2.10");
    expect(formatOdds(4 ** 5)).toBe("1,024.00");
    expect(formatOdds(3 ** 10)).toBe("59,049.00");
  });
});

describe("slipTotals", () => {
  const slip = [sel("a", 2.1), sel("b", 1.85)];

  it("sums singles, rounding each return down to the cent", () => {
    expect(slipTotals(slip, { a: 1000, b: 333 }, "singles", 0)).toEqual({
      potentialReturn: 2100 + 616,
      stake: 1333,
    });
  });

  it("multiplies an accumulator's legs", () => {
    expect(accumulatorOdds(slip)).toBeCloseTo(3.885);
    expect(slipTotals(slip, {}, "accumulator", 1000)).toEqual({
      potentialReturn: 3885,
      stake: 1000,
    });
  });

  it("does not price an accumulator of one", () => {
    expect(slipTotals([sel("a", 2)], {}, "accumulator", 1000)).toEqual({
      potentialReturn: 0,
      stake: 0,
    });
  });
});

describe("blockReason", () => {
  it("explains the first thing stopping the bet", () => {
    expect(blockReason([], 0, 5000)).toBe("empty");
    expect(blockReason([sel("a", 2)], 0, 5000)).toBe("no-stake");
    expect(blockReason([sel("a", 2)], 6000, 5000)).toBe("over-limit");
    expect(blockReason([sel("a", 2.2, 2)], 1000, 5000)).toBe("odds-changed");
    expect(blockReason([sel("a", 2)], 1000, 5000)).toBeNull();
  });

  it("puts the limit before a price change", () => {
    // Accepting new odds must not be the way past a responsible-gambling limit.
    expect(blockReason([sel("a", 2.2, 2)], 6000, 5000)).toBe("over-limit");
  });

  it("allows staking exactly the remaining limit", () => {
    expect(blockReason([sel("a", 2)], 5000, 5000)).toBeNull();
  });
});

describe("changedSelections", () => {
  it("finds prices that moved since they were accepted", () => {
    expect(
      changedSelections([sel("a", 2), sel("b", 1.9, 1.85)]).map((s) => s.id)
    ).toEqual(["b"]);
  });
});

describe("formatMoney", () => {
  it("formats cents as euros", () => {
    expect(formatMoney(1050)).toBe("€10.50");
  });
});
