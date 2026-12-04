/**
 * The arithmetic of a bet slip, kept out of the UI so it can be tested.
 * Money is held in integer minor units (cents) so totals never pick up
 * floating-point drift; odds are decimal.
 */

export interface Selection {
  /** The odds the punter last accepted. Differs from `odds` after a move. */
  acceptedOdds: number;
  event: string;
  id: string;
  market: string;
  odds: number;
  pick: string;
}

export type SlipMode = "accumulator" | "singles";

/** Spaces (a pasted "1 000" or a no-break space) and the currency sign. */
const STAKE_NOISE = /[\s€]/g;
/** Digits and separators only, with at least one digit. */
const STAKE_CHARS = /^[\d.,]*\d[\d.,]*$/;
/** Thousands in groups of three, one separator throughout: "1,000,000". */
const GROUPED = /^\d{1,3}(?:([.,])\d{3})(?:\1\d{3})*$/;
const SEPARATORS = /[.,]/g;
/** Nothing, or a lone zero, before the separator: "0.105", ".5". */
const NO_WHOLE_PART = /^0?$/;

/**
 * Split a stake into its whole part and its decimal digits, or `null` when
 * the reading depends on the punter's locale.
 */
function splitDecimal(text: string): [string, string] | null {
  const last = Math.max(text.lastIndexOf("."), text.lastIndexOf(","));
  if (last === -1) {
    return [text, ""];
  }
  const separator = text[last];
  const whole = text.slice(0, last);
  const fraction = text.slice(last + 1);
  // A separator that appears twice groups thousands: "1,000,000".
  if (whole.includes(separator)) {
    return [text, ""];
  }
  // Both kinds: the last is the decimal one, "1,000.50" or "1.000,50".
  if (whole.includes(separator === "." ? "," : ".")) {
    return [whole, fraction];
  }
  // Not three digits after it, or nothing before it: only a decimal.
  if (fraction.length !== 3 || NO_WHOLE_PART.test(whole)) {
    return [whole, fraction];
  }
  // "1,000": a thousand, the way the slip itself prints it.
  if (separator === ",") {
    return [text, ""];
  }
  // "1.000": one euro in Ireland, a thousand in Germany.
  return null;
}

/**
 * Parse a stake typed by the punter into cents; anything invalid is 0, which
 * the slip shows as "Enter a stake".
 *
 * Read the way the slip prints money (en-IE, "€1,000.00"), so a figure the
 * slip shows can be typed back: "," groups thousands, "." is the decimal
 * point. A decimal comma is accepted where it cannot be a thousands
 * separator ("2,5", "1.000,50"). A stake whose meaning depends on the
 * punter's locale is refused rather than read as the smaller amount: "1.000"
 * parses to 0.
 */
export function parseStake(input: string): number {
  const text = input.replace(STAKE_NOISE, "");
  const split = STAKE_CHARS.test(text) ? splitDecimal(text) : null;
  if (!split) {
    return 0;
  }
  const [whole, fraction] = split;
  const digits = whole.replace(SEPARATORS, "");
  if (whole !== digits && !GROUPED.test(whole)) {
    return 0;
  }
  const value = Number(`${digits || "0"}.${fraction || "0"}`);
  if (!Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.round(value * 100);
}

/** Combined decimal odds of an accumulator: the product of every leg. */
export function accumulatorOdds(selections: readonly Selection[]): number {
  return selections.reduce((product, s) => product * s.odds, 1);
}

/** Total staked and total potential return, both in cents. */
export function slipTotals(
  selections: readonly Selection[],
  stakes: Readonly<Record<string, number>>,
  mode: SlipMode,
  accumulatorStake: number
): { stake: number; potentialReturn: number } {
  if (mode === "accumulator") {
    if (selections.length < 2) {
      return { potentialReturn: 0, stake: 0 };
    }
    return {
      potentialReturn: Math.floor(
        accumulatorStake * accumulatorOdds(selections)
      ),
      stake: accumulatorStake,
    };
  }
  let stake = 0;
  let potentialReturn = 0;
  for (const s of selections) {
    const cents = stakes[s.id] ?? 0;
    stake += cents;
    potentialReturn += Math.floor(cents * s.odds);
  }
  return { potentialReturn, stake };
}

/** Selections whose price moved since the punter last accepted it. */
export function changedSelections(
  selections: readonly Selection[]
): Selection[] {
  return selections.filter((s) => s.odds !== s.acceptedOdds);
}

export type BlockReason = "empty" | "odds-changed" | "over-limit" | "no-stake";

/**
 * Why the slip cannot be placed, if it cannot. Order matters: the first
 * reason is the one the button explains.
 */
export function blockReason(
  selections: readonly Selection[],
  totalStake: number,
  remainingLimit: number
): BlockReason | null {
  if (selections.length === 0) {
    return "empty";
  }
  if (totalStake === 0) {
    return "no-stake";
  }
  if (totalStake > remainingLimit) {
    return "over-limit";
  }
  if (changedSelections(selections).length > 0) {
    return "odds-changed";
  }
  return null;
}

export function formatMoney(cents: number, currency = "EUR"): string {
  return new Intl.NumberFormat("en-IE", {
    currency,
    style: "currency",
  }).format(cents / 100);
}

const ODDS = new Intl.NumberFormat("en-IE", {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

/** Decimal odds to two places, grouped: a ten-leg accumulator is 59,049.00. */
export function formatOdds(odds: number): string {
  return ODDS.format(odds);
}
