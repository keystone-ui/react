"use client";

import { Alert, AlertDescription, AlertTitle } from "@keystoneui/react/alert";
import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@keystoneui/react/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@keystoneui/react/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@keystoneui/react/input-group";
import { Tabs, TabsList, TabsTrigger } from "@keystoneui/react/tabs";
import {
  ArrowDown as ArrowDownIcon,
  ArrowUp as ArrowUpIcon,
  ShieldAlert as ShieldAlertIcon,
  X as XIcon,
} from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import {
  accumulatorOdds,
  type BlockReason,
  blockReason,
  changedSelections,
  formatMoney,
  formatOdds,
  parseStake,
  type Selection,
  type SlipMode,
  slipTotals,
} from "./bet-slip-math";
import {
  DAILY_LIMIT,
  INITIAL_SELECTIONS,
  STAKED_TODAY,
} from "./mock-selections";
import { useOddsFeed } from "./use-odds-feed";

/** A full-width button whose label wraps instead of running past it. */
const WRAPPING_BUTTON =
  "wrap-anywhere h-auto min-h-(--ks-control-md,2.5rem) w-full whitespace-normal px-2 text-center";

const BUTTON_LABEL: Record<BlockReason, string> = {
  empty: "Add a selection",
  "no-stake": "Enter a stake",
  "odds-changed": "Accept odds changes",
  "over-limit": "Over your daily limit",
};

/**
 * The arrow beside a price that moved. Its slot is there whether or not the
 * price moved, so an arrow arriving with a new price does not push the price
 * row around.
 */
function OddsMovement({ selection }: { selection: Selection }) {
  if (selection.odds === selection.acceptedOdds) {
    return <span aria-hidden className="size-3.5" />;
  }
  const up = selection.odds > selection.acceptedOdds;
  const Icon = up ? ArrowUpIcon : ArrowDownIcon;
  return (
    <span
      className={
        up ? "text-(--success-text,var(--success))" : "text-destructive"
      }
      data-slot="odds-movement"
    >
      <Icon aria-hidden className="size-3.5" />
      <span className="sr-only">
        {up ? "Odds lengthened" : "Odds shortened"} from{" "}
        {formatOdds(selection.acceptedOdds)}
      </span>
    </span>
  );
}

function StakeInput({
  label,
  onChange,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    // At least 8rem beside what follows it; with less room (large text, a
    // narrow card) that wraps below and the input takes the row.
    <InputGroup className="flex-[1_1_8rem]" size="sm">
      <InputGroupAddon>
        <InputGroupText>€</InputGroupText>
      </InputGroupAddon>
      <InputGroupInput
        aria-label={label}
        inputMode="decimal"
        onChange={(event) => onChange(event.target.value)}
        placeholder="0.00"
        value={value}
      />
    </InputGroup>
  );
}

export function BetSlip({ liveOdds = true }: { liveOdds?: boolean }) {
  const [selections, setSelections] = useState(INITIAL_SELECTIONS);
  const [mode, setMode] = useState<SlipMode>("singles");
  const [stakeInputs, setStakeInputs] = useState<Record<string, string>>({
    "sel-1": "10",
  });
  const [accumulatorInput, setAccumulatorInput] = useState("");
  const [placed, setPlaced] = useState(false);

  const stableSetSelections = useCallback(
    (update: (prev: Selection[]) => Selection[]) => setSelections(update),
    []
  );
  useOddsFeed(stableSetSelections, { enabled: liveOdds && !placed });

  const stakes = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(stakeInputs).map(([id, input]) => [
          id,
          parseStake(input),
        ])
      ),
    [stakeInputs]
  );
  // An accumulator needs two legs. Below that the tab is disabled, and a
  // slip left on it would have no stake input at all.
  const activeMode: SlipMode = selections.length < 2 ? "singles" : mode;
  const totals = slipTotals(
    selections,
    stakes,
    activeMode,
    parseStake(accumulatorInput)
  );
  const remaining = DAILY_LIMIT - STAKED_TODAY;
  const reason = blockReason(selections, totals.stake, remaining);
  const changed = changedSelections(selections);

  const acceptChanges = () =>
    setSelections((prev) => prev.map((s) => ({ ...s, acceptedOdds: s.odds })));
  const remove = (id: string) =>
    setSelections((prev) => prev.filter((s) => s.id !== id));

  if (placed) {
    return (
      <Card className="w-full max-w-sm">
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Bet placed</EmptyTitle>
              <EmptyDescription>
                {formatMoney(totals.stake)} staked to return up to{" "}
                {formatMoney(totals.potentialReturn)}.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </CardContent>
        <CardFooter>
          <Button
            className="w-full"
            onClick={() => {
              setPlaced(false);
              setSelections(INITIAL_SELECTIONS);
            }}
            variant="secondary"
          >
            New slip
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-sm" data-slot="bet-slip">
      <CardHeader>
        {/* The count wraps below the title rather than squeeze it. */}
        <CardTitle className="flex flex-wrap items-center gap-2">
          Bet slip
          <Badge variant="secondary">{selections.length}</Badge>
        </CardTitle>
        {selections.length > 0 && (
          <CardAction>
            <Button onClick={() => setSelections([])} size="sm" variant="ghost">
              Clear
            </Button>
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <Tabs
          onValueChange={(value) => setMode(value as SlipMode)}
          value={activeMode}
        >
          {/* Fills the row; scrolls when large text makes it wider. */}
          <TabsList className="min-w-full" scrollable>
            <TabsTrigger value="singles">Singles</TabsTrigger>
            <TabsTrigger disabled={selections.length < 2} value="accumulator">
              Accumulator
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {selections.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Your slip is empty</EmptyTitle>
              <EmptyDescription>
                Pick a price to add a selection.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col divide-y divide-border">
            {selections.map((s) => (
              <li className="flex flex-col gap-2 py-3 first:pt-0" key={s.id}>
                {/* The pick keeps 8rem beside its odds; with less room the
                    odds and the remove button wrap below it, at the end. */}
                <div className="flex flex-wrap items-start gap-x-2 gap-y-1">
                  <div className="wrap-break-word min-w-0 flex-[1_1_8rem]">
                    <p className="font-medium text-sm">{s.pick}</p>
                    <p className="text-muted-foreground text-xs">
                      {s.market} · {s.event}
                    </p>
                  </div>
                  <span className="ms-auto flex items-center gap-1 font-semibold text-sm tabular-nums">
                    <OddsMovement selection={s} />
                    {formatOdds(s.odds)}
                  </span>
                  {/* 24px to look at, 40px to hit: the pseudo-element
                      widens the press target 8px on every side, into the
                      row's own gaps. */}
                  <Button
                    aria-label={`Remove ${s.pick}`}
                    className="overflow-visible before:absolute before:-inset-2 before:content-['']"
                    onClick={() => remove(s.id)}
                    size="icon-xs"
                    variant="ghost"
                  >
                    <XIcon />
                  </Button>
                </div>
                {activeMode === "singles" && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <StakeInput
                      label={`Stake on ${s.pick}`}
                      onChange={(value) =>
                        setStakeInputs((prev) => ({ ...prev, [s.id]: value }))
                      }
                      value={stakeInputs[s.id] ?? ""}
                    />
                    {/* At least as wide as a return in the hundreds, so the
                        figure changing with the price does not resize the
                        stake input beside it. */}
                    <span className="min-w-28 shrink-0 text-end text-muted-foreground text-xs tabular-nums">
                      Returns{" "}
                      {formatMoney(Math.floor((stakes[s.id] ?? 0) * s.odds))}
                    </span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {activeMode === "accumulator" && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <StakeInput
              label="Accumulator stake"
              onChange={setAccumulatorInput}
              value={accumulatorInput}
            />
            <span className="min-w-28 shrink-0 text-end text-muted-foreground text-xs tabular-nums">
              {selections.length}-fold @{" "}
              {formatOdds(accumulatorOdds(selections))}
            </span>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-col gap-3">
        {/* Each amount sits at the end of its label's line, or wraps to
            the end of the next one when both do not fit. */}
        <dl className="flex w-full flex-col gap-1 text-sm">
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-muted-foreground">Total stake</dt>
            <dd className="ms-auto tabular-nums">
              {formatMoney(totals.stake)}
            </dd>
          </div>
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt className="text-muted-foreground">Potential return</dt>
            <dd className="ms-auto font-semibold tabular-nums">
              {formatMoney(totals.potentialReturn)}
            </dd>
          </div>
        </dl>
        {/* The label wraps rather than leave the button at large text. */}
        {reason === "odds-changed" ? (
          <Button className={WRAPPING_BUTTON} onClick={acceptChanges}>
            Accept odds changes
          </Button>
        ) : (
          <Button
            className={WRAPPING_BUTTON}
            disabled={reason !== null}
            onClick={() => setPlaced(true)}
          >
            {reason
              ? BUTTON_LABEL[reason]
              : `Place bet · ${formatMoney(totals.stake)}`}
          </Button>
        )}
        <p className="text-center text-muted-foreground text-xs">
          Daily limit {formatMoney(DAILY_LIMIT)} · {formatMoney(remaining)} left
          today
        </p>
        {/* The alerts come last. A price can move at any moment and a stake
            can go over the limit as it is typed; above the totals, either
            alert pushed the button down just as the reader reached for it.
            Here they push nothing, and the button's own label already says
            what to do. */}
        {changed.length > 0 && (
          <Alert className="w-full" variant="warning">
            <AlertTitle>Odds have changed</AlertTitle>
            <AlertDescription>
              {changed.length === 1
                ? `${changed[0].pick} moved from ${formatOdds(changed[0].acceptedOdds)} to ${formatOdds(changed[0].odds)}.`
                : `${changed.length} prices moved since you added them.`}
            </AlertDescription>
          </Alert>
        )}
        {reason === "over-limit" && (
          <Alert className="w-full" variant="error">
            <ShieldAlertIcon />
            <AlertTitle>Over your daily limit</AlertTitle>
            <AlertDescription>
              You can stake {formatMoney(remaining)} more today. Lower your
              stake, or review your limits in Responsible Gambling.
            </AlertDescription>
          </Alert>
        )}
      </CardFooter>
    </Card>
  );
}
