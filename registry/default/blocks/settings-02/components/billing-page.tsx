"use client";

import { CreditCardIcon } from "lucide-react";
import { useState } from "react";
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
} from "@/components/billing-model";
import {
  BILLING_PERIOD,
  type BillingSettings,
  DEMO_NOW_MS,
  type Invoice,
  type InvoiceStatus,
  PAYMENT_CARD,
  USAGE,
} from "@/components/mock-settings";
import {
  SettingsPageHeader,
  SettingsRow,
  SettingsSection,
  settingsLabelId,
} from "@/components/settings-parts";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { UsageMeter } from "@/components/usage-meter";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const STATUS: Record<
  InvoiceStatus,
  { label: string; variant: "success" | "warning" | "error" }
> = {
  due: { label: "Due", variant: "warning" },
  failed: { label: "Failed", variant: "error" },
  paid: { label: "Paid", variant: "success" },
};

/** Dates on a bill read the same everywhere, so they use UTC. */
const billDate = (ms: number) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  }).format(ms);

export function BillingPage({
  currency,
  description,
  invoices,
  onChange,
  onInvoicesChange,
  seats,
  settings,
}: {
  currency: string;
  description: string;
  invoices: readonly Invoice[];
  onChange: (settings: BillingSettings) => void;
  onInvoicesChange: (invoices: Invoice[]) => void;
  /** People in the workspace, each a paid seat. */
  seats: number;
  settings: BillingSettings;
}) {
  const current = planById(settings.plan);
  const money = (minor: number) => formatMoney(minor, currency);
  const apiForecast = forecastLimitAt(
    USAGE.apiCalls.used,
    USAGE.apiCalls.limit,
    BILLING_PERIOD.start,
    BILLING_PERIOD.end,
    DEMO_NOW_MS
  );

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Billing" />

      <PlanSection
        current={settings}
        money={money}
        onChange={(plan, cycle) => onChange({ ...settings, cycle, plan })}
        seats={seats}
      />

      <SettingsSection
        description={`This billing period runs ${billDate(BILLING_PERIOD.start)} to ${billDate(BILLING_PERIOD.end - 1)}.`}
        settingId="billing-usage"
        title="Usage"
      >
        <div className="flex flex-col gap-5">
          {current.maxSeats === null ? (
            <p className="text-sm">
              <span className="font-medium">Seats</span>{" "}
              <span className="text-muted-foreground tabular-nums">
                {seats} on a plan with no limit
              </span>
            </p>
          ) : (
            <UsageMeter
              hint={`Each person in the workspace is a seat at ${money(perSeatPerMonth(current, settings.cycle))} a month.`}
              label="Seats"
              limit={current.maxSeats}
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

      <SettingsSection title="Payment">
        <SettingsRow
          description="Charged on the 1st of each month."
          id="billing-payment"
          label="Payment method"
        >
          <div className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm">
            <CreditCardIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">
              {PAYMENT_CARD.brand} ending in{" "}
              <span className="tabular-nums">{PAYMENT_CARD.last4}</span>
            </span>
            <span className="text-muted-foreground text-xs tabular-nums">
              {PAYMENT_CARD.expires}
            </span>
          </div>
        </SettingsRow>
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
 * Plans as radio cards with a Monthly / Yearly switch. Picking a different
 * plan or cycle is a draft: the footer says what it costs, and nothing
 * changes until you confirm.
 */
function PlanSection({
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
  const [plan, setPlan] = useState<PlanId>(current.plan);
  const [cycle, setCycle] = useState<BillingCycle>(current.cycle);
  const [open, setOpen] = useState(false);

  const from = planById(current.plan);
  const to = planById(plan);
  const changed = plan !== current.plan || cycle !== current.cycle;
  const error = planChangeError(to, seats);
  const direction = planDirection(from, to);
  const bill = money(planCost(to, cycle, seats));
  const per = cycle === "yearly" ? "a year" : "a month";
  const action =
    direction === "same"
      ? `Switch to ${cycle} billing`
      : `${direction === "upgrade" ? "Upgrade" : "Downgrade"} to ${to.name}`;

  return (
    <SettingsSection
      description={`You're on ${from.name}, billed ${current.cycle}, for ${seats} ${seats === 1 ? "seat" : "seats"}.`}
      footer={
        changed ? (
          <>
            <p className="me-auto text-muted-foreground text-sm">
              {error ? null : (
                <>
                  New bill:{" "}
                  <span className="font-medium text-foreground tabular-nums">
                    {bill}
                  </span>{" "}
                  {per}
                </>
              )}
            </p>
            <Button
              onClick={() => {
                setPlan(current.plan);
                setCycle(current.cycle);
              }}
              size="sm"
              variant="ghost"
            >
              Cancel
            </Button>
            <AlertDialog onOpenChange={setOpen} open={open}>
              <AlertDialogTrigger
                disabled={Boolean(error)}
                render={<Button size="sm" />}
              >
                {action}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{action}?</AlertDialogTitle>
                  <AlertDialogDescription>
                    From your next bill you pay {bill} {per} for {seats}{" "}
                    {seats === 1 ? "seat" : "seats"}.{" "}
                    {direction === "downgrade"
                      ? `Features outside ${to.name} stop working at the end of this billing period.`
                      : "You get the new features straight away."}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      onChange(plan, cycle);
                      setOpen(false);
                    }}
                  >
                    {action}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </>
        ) : null
      }
      settingId="billing-plan"
      title="Plan"
    >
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
        <span className="sr-only" id={settingsLabelId("billing-plan")}>
          Plan
        </span>
        <RadioGroup
          aria-labelledby={settingsLabelId("billing-plan")}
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
    </SettingsSection>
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
