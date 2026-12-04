"use client";

import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@keystoneui/react/field";
import { Input } from "@keystoneui/react/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
} from "@keystoneui/react/item";
import {
  Modal,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
} from "@keystoneui/react/modal";
import { RadioGroup, RadioGroupItem } from "@keystoneui/react/radio-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";
import { ToggleGroup, ToggleGroupItem } from "@keystoneui/react/toggle-group";
import { cn } from "@keystoneui/react/utils";
import { Ellipsis as EllipsisIcon, Plus as PlusIcon } from "lucide-react";
import { Fragment, useState } from "react";

import {
  type BillingCycle,
  forecastLimitAt,
  formatMoney,
  PLANS,
  type PlanId,
  perSeatPerMonth,
  planById,
  planChangeError,
  planCost,
  planDirection,
  yearlySavingPercent,
} from "./billing-model";
import {
  BILLING_PERIOD,
  type BillingSettings,
  type CardBrand,
  DEMO_NOW_MS,
  type Invoice,
  type InvoiceStatus,
  type PaymentCard,
  USAGE,
} from "./mock-settings";
import {
  formatCount,
  SettingsPageHeader,
  SettingsRow,
  SettingsSection,
  settingsRowId,
} from "./settings-parts";
import { UsageMeter } from "./usage-meter";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STATUS: Record<
  InvoiceStatus,
  { label: string; variant: "success" | "warning" | "error" }
> = {
  due: { label: "Due", variant: "warning" },
  failed: { label: "Failed", variant: "error" },
  paid: { label: "Paid", variant: "success" },
};

/**
 * A card brand as a small coloured tile with its name: enough to tell three
 * cards apart at a glance. The block ships no brand artwork.
 */
const BRANDS: Record<
  CardBrand,
  { className: string; label: string; short: string }
> = {
  amex: { className: "bg-sky-600 text-white", label: "Amex", short: "AMEX" },
  mastercard: {
    className: "bg-orange-600 text-white",
    label: "Mastercard",
    short: "MC",
  },
  visa: { className: "bg-blue-700 text-white", label: "Visa", short: "VISA" },
};

/** Dates on a bill read the same everywhere, so they use UTC. */
const billDate = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  }).format(ms);

/** Sections that are a heading over a list, rather than a card of rows. */
function ListSection({
  action,
  children,
  id,
  title,
}: {
  action?: React.ReactNode;
  children: React.ReactNode;
  id: string;
  title: string;
}) {
  return (
    <section
      aria-label={title}
      className="flex scroll-mt-6 flex-col gap-3 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
      id={settingsRowId(id)}
    >
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-3">
        <h2 className="font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function BillingPage({
  cards,
  currency,
  description,
  invoices,
  onCardsChange,
  onChange,
  onInvoicesChange,
  seats,
  settings,
}: {
  cards: readonly PaymentCard[];
  currency: string;
  description: string;
  invoices: readonly Invoice[];
  onCardsChange: (cards: PaymentCard[]) => void;
  onChange: (settings: BillingSettings) => void;
  onInvoicesChange: (invoices: Invoice[]) => void;
  /** People in the workspace, each a paid seat. */
  seats: number;
  settings: BillingSettings;
}) {
  const plan = planById(settings.plan);
  const money = (minor: number) => formatMoney(minor, currency);
  const yearly = settings.cycle === "yearly";
  const bill = planCost(plan, settings.cycle, seats);
  const defaultCard = cards.find((c) => c.default);
  const nextBillAt = yearly
    ? Date.UTC(new Date(BILLING_PERIOD.start).getUTCFullYear() + 1, 10, 1)
    : BILLING_PERIOD.end;
  const apiForecast = forecastLimitAt(
    USAGE.apiCalls.used,
    USAGE.apiCalls.limit,
    BILLING_PERIOD.start,
    BILLING_PERIOD.end,
    DEMO_NOW_MS
  );

  return (
    <div className="flex flex-col gap-8">
      <SettingsPageHeader description={description} title="Billing" />

      <ListSection
        action={
          <PlanModal
            current={settings}
            money={money}
            onChange={(next, cycle) =>
              onChange({ ...settings, cycle, plan: next })
            }
            seats={seats}
          />
        }
        id="billing-plan"
        title="Current subscription"
      >
        <ItemGroup className="rounded-xl border-border-muted bg-card">
          <Item role="listitem">
            <ItemMedia className="flex size-10 items-center justify-center rounded-lg bg-primary font-semibold text-primary-foreground">
              {plan.name[0]}
            </ItemMedia>
            <ItemContent>
              <ItemTitle>{plan.name}</ItemTitle>
              <ItemDescription>
                {yearly ? "Yearly" : "Monthly"} · {formatCount(seats)}{" "}
                {seats === 1 ? "seat" : "seats"} ·{" "}
                {yearly && plan.perSeatMonthly > 0 ? (
                  <>
                    <s className="text-muted-foreground/70">
                      {money(plan.perSeatMonthly)}
                    </s>{" "}
                  </>
                ) : null}
                {money(perSeatPerMonth(plan, settings.cycle))} per seat a month
              </ItemDescription>
            </ItemContent>
            <ItemActions className="text-muted-foreground text-sm tabular-nums">
              {money(bill)} / {yearly ? "yr" : "mo"}
            </ItemActions>
          </Item>
        </ItemGroup>
      </ListSection>

      <SettingsSection
        description={
          defaultCard
            ? `${billDate(nextBillAt)}, charged to ${BRANDS[defaultCard.brand].label} ending ${defaultCard.last4}.`
            : `${billDate(nextBillAt)}. Add a card so it can be paid.`
        }
        settingId="billing-upcoming"
        title="Upcoming bill"
      >
        <dl className="flex flex-col text-sm">
          <div className="flex items-baseline justify-between gap-4 pb-3">
            <dt className="text-muted-foreground">
              {plan.name} plan · {formatCount(seats)} ×{" "}
              {money(yearly ? plan.perSeatYearly : plan.perSeatMonthly)}
            </dt>
            <dd className="tabular-nums">{money(bill)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t pt-3 font-medium">
            <dt>Total</dt>
            <dd className="text-base tabular-nums">{money(bill)}</dd>
          </div>
        </dl>
      </SettingsSection>

      <SettingsSection
        description={`This billing period runs ${billDate(BILLING_PERIOD.start)} to ${billDate(BILLING_PERIOD.end - 1)}.`}
        settingId="billing-usage"
        title="Usage"
      >
        <div className="flex flex-col gap-5">
          {plan.maxSeats === null ? (
            <p className="text-sm">
              <span className="font-medium">Seats</span>{" "}
              <span className="text-muted-foreground tabular-nums">
                {formatCount(seats)} on a plan with no limit
              </span>
            </p>
          ) : (
            <UsageMeter
              hint={`Each person in the workspace is a seat at ${money(perSeatPerMonth(plan, settings.cycle))} a month.`}
              label="Seats"
              limit={plan.maxSeats}
              used={seats}
            />
          )}
          <UsageMeter
            format={(n) => `${n.toLocaleString("en-GB")} GB`}
            label="Storage"
            limit={USAGE.storageGb.limit}
            used={USAGE.storageGb.used}
          />
          <UsageMeter
            hint={
              apiForecast === null
                ? "Resets at the start of each billing period."
                : `At this pace you reach the limit on ${billDate(apiForecast)}. Requests over it are refused until the period resets.`
            }
            label="API requests"
            limit={USAGE.apiCalls.limit}
            used={USAGE.apiCalls.used}
          />
        </div>
      </SettingsSection>

      <ListSection
        action={<AddCardModal />}
        id="billing-payment"
        title="Payment methods"
      >
        <ItemGroup className="rounded-xl border-border-muted bg-card">
          {cards.map((card, index) => (
            <Fragment key={card.id}>
              {index > 0 ? <ItemSeparator /> : null}
              <Item role="listitem">
                <ItemMedia
                  className={cn(
                    "flex h-6 w-9 items-center justify-center rounded-[5px] font-bold text-[9px] italic tracking-wide",
                    BRANDS[card.brand].className
                  )}
                >
                  {BRANDS[card.brand].short}
                </ItemMedia>
                <ItemContent>
                  <ItemTitle>
                    {BRANDS[card.brand].label}{" "}
                    <span className="text-muted-foreground tabular-nums">
                      ···· {card.last4}
                    </span>
                    {card.default ? (
                      <Badge variant="info">Default</Badge>
                    ) : null}
                  </ItemTitle>
                </ItemContent>
                <ItemActions>
                  <span className="text-muted-foreground text-sm tabular-nums">
                    Expires {card.expires}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          aria-label={`More actions for ${BRANDS[card.brand].label} ending ${card.last4}`}
                          size="icon-sm"
                          variant="ghost"
                        />
                      }
                    >
                      <EllipsisIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        disabled={card.default}
                        onClick={() =>
                          onCardsChange(
                            cards.map((c) => ({
                              ...c,
                              default: c.id === card.id,
                            }))
                          )
                        }
                      >
                        Make default
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={card.default}
                        onClick={() =>
                          onCardsChange(cards.filter((c) => c.id !== card.id))
                        }
                        variant="destructive"
                      >
                        Remove card
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </ItemActions>
              </Item>
            </Fragment>
          ))}
        </ItemGroup>
        <p className="text-muted-foreground text-xs">
          The default card pays every bill. Make another card the default before
          removing this one.
        </p>
      </ListSection>

      <SettingsSection title="Receipts">
        <BillingEmailRow
          onSave={(billingEmail) => onChange({ ...settings, billingEmail })}
          saved={settings.billingEmail}
        />
      </SettingsSection>

      <SettingsSection
        description="Every bill for this workspace."
        settingId="billing-invoices"
        title="Invoices"
      >
        <Table size="lg">
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead className="hidden sm:table-cell">Invoice</TableHead>
              <TableHead className="text-end">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-0">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => (
              <TableRow key={invoice.number}>
                <TableCell className="tabular-nums">
                  {billDate(invoice.issuedAt)}
                </TableCell>
                <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                  {invoice.number}
                </TableCell>
                <TableCell className="text-end tabular-nums">
                  {money(invoice.amount)}
                </TableCell>
                <TableCell>
                  <Badge variant={STATUS[invoice.status].variant}>
                    {STATUS[invoice.status].label}
                  </Badge>
                </TableCell>
                <TableCell className="text-end">
                  {invoice.status === "failed" ? (
                    <Button
                      aria-label={`Retry payment for ${invoice.number}`}
                      onClick={() =>
                        onInvoicesChange(
                          invoices.map((i) =>
                            i.number === invoice.number
                              ? { ...i, status: "paid" }
                              : i
                          )
                        )
                      }
                      size="sm"
                      variant="outline"
                    >
                      Retry
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SettingsSection>
    </div>
  );
}

/**
 * Plans as radio cards with a Monthly / Yearly switch, in a dialog. Picking
 * a plan is a draft until you confirm, and a plan smaller than the workspace
 * says how many people to remove first.
 */
function PlanModal({
  current,
  money,
  onChange,
  seats,
}: {
  current: BillingSettings;
  money: (minor: number) => string;
  onChange: (plan: PlanId, cycle: BillingCycle) => void;
  seats: number;
}) {
  const [open, setOpen] = useState(false);
  const [plan, setPlan] = useState<PlanId>(current.plan);
  const [cycle, setCycle] = useState<BillingCycle>(current.cycle);

  const from = planById(current.plan);
  const to = planById(plan);
  const changed = plan !== current.plan || cycle !== current.cycle;
  const error = planChangeError(to, seats);
  const direction = planDirection(from, to);
  const bill = money(planCost(to, cycle, seats));
  const per = cycle === "yearly" ? "a year" : "a month";
  let action = `Switch to ${cycle} billing`;
  if (direction === "upgrade") {
    action = `Upgrade to ${to.name}`;
  } else if (direction === "downgrade") {
    action = `Downgrade to ${to.name}`;
  }

  return (
    <Modal
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setPlan(current.plan);
          setCycle(current.cycle);
        }
      }}
      open={open}
    >
      <Button onClick={() => setOpen(true)} size="sm" variant="outline">
        Change plan
      </Button>
      <ModalContent className="sm:max-w-2xl">
        <ModalHeader>
          <ModalTitle>Change plan</ModalTitle>
          <ModalDescription>
            You're on {from.name}, billed {current.cycle}, for{" "}
            {formatCount(seats)} {seats === 1 ? "seat" : "seats"}.
          </ModalDescription>
        </ModalHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <ToggleGroup
              aria-label="Billing cycle"
              onValueChange={(value) => {
                if (value[0]) {
                  setCycle(value[0] as BillingCycle);
                }
              }}
              size="sm"
              value={[cycle]}
              variant="outline"
            >
              <ToggleGroupItem value="monthly">Monthly</ToggleGroupItem>
              <ToggleGroupItem value="yearly">Yearly</ToggleGroupItem>
            </ToggleGroup>
            <span className="text-muted-foreground text-sm">
              Yearly saves {yearlySavingPercent(planById("team"))}%.
            </span>
          </div>
          <RadioGroup
            aria-label="Plan"
            className="grid-cols-1 sm:grid-cols-3"
            onValueChange={(value) => setPlan(value as PlanId)}
            value={plan}
          >
            {PLANS.map((p) => (
              <FieldLabel
                className="cursor-pointer"
                htmlFor={`billing-plan-${p.id}`}
                key={p.id}
              >
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldTitle>
                      {p.name}
                      {p.id === current.plan ? (
                        <Badge variant="secondary">Current</Badge>
                      ) : null}
                    </FieldTitle>
                    <p className="font-semibold text-lg tabular-nums">
                      {money(perSeatPerMonth(p, cycle))}
                      <span className="font-normal text-muted-foreground text-xs">
                        {" "}
                        per seat a month
                      </span>
                    </p>
                    <FieldDescription>{p.description}</FieldDescription>
                  </FieldContent>
                  <RadioGroupItem id={`billing-plan-${p.id}`} value={p.id} />
                </Field>
              </FieldLabel>
            ))}
          </RadioGroup>
          {error && plan !== current.plan ? (
            <FieldError>{error}</FieldError>
          ) : null}
        </div>
        <ModalFooter className="sm:items-center">
          {changed && !error ? (
            <p className="text-muted-foreground text-sm sm:me-auto">
              New bill:{" "}
              <span className="font-medium text-foreground tabular-nums">
                {bill}
              </span>{" "}
              {per}
            </p>
          ) : null}
          <ModalClose render={<Button variant="outline" />}>Cancel</ModalClose>
          <Button
            disabled={!changed || Boolean(error)}
            onClick={() => {
              onChange(plan, cycle);
              setOpen(false);
            }}
          >
            {changed ? action : "Keep this plan"}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

/**
 * Card details belong to your payment provider's own form, never to a form
 * the app draws: the dialog marks the place for it.
 */
function AddCardModal() {
  const [open, setOpen] = useState(false);
  return (
    <Modal onOpenChange={setOpen} open={open}>
      <Button onClick={() => setOpen(true)} size="sm" variant="outline">
        <PlusIcon />
        Add card
      </Button>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>Add a card</ModalTitle>
          <ModalDescription>
            Your payment provider's secure card form goes here, such as Stripe
            Elements. Card numbers never touch your own servers or this page's
            state.
          </ModalDescription>
        </ModalHeader>
        <div className="flex h-28 items-center justify-center rounded-lg border border-dashed text-muted-foreground text-sm">
          Payment provider form
        </div>
        <ModalFooter>
          <ModalClose render={<Button variant="outline" />}>Close</ModalClose>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

function BillingEmailRow({
  onSave,
  saved,
}: {
  onSave: (email: string) => void;
  saved: string;
}) {
  const [draft, setDraft] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const dirty = draft.trim() !== saved;

  return (
    <SettingsRow
      description="Receipts and payment problems go here, as well as to the owner."
      error={error ?? undefined}
      htmlFor="billing-email-input"
      id="billing-email"
      label="Billing email"
    >
      <form
        className="flex gap-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          if (!EMAIL_RE.test(draft.trim())) {
            setError("Enter an email address like name@example.com.");
            return;
          }
          onSave(draft.trim());
          setDraft(draft.trim());
          setError(null);
        }}
      >
        <Input
          aria-invalid={error ? true : undefined}
          autoComplete="email"
          id="billing-email-input"
          onChange={(event) => {
            setDraft(event.target.value);
            setError(null);
          }}
          size="sm"
          type="email"
          value={draft}
        />
        {dirty ? (
          <Button size="sm" type="submit">
            Save
          </Button>
        ) : null}
      </form>
    </SettingsRow>
  );
}
