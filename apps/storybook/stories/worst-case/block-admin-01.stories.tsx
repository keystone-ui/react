import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor } from "storybook/test";

import {
  DEFAULT_KEYS,
  DEFAULT_PAGE_SIZE,
  DEFAULT_SORT,
  EMPTY_FILTERS,
  type FilterKey,
  filterDef,
  matchesUserFilters,
  sortUsers,
  type UserFilters,
  type UserSortKey,
} from "../../../docs/demos/blocks/admin-01/admin-filters";
import { AdminOverview } from "../../../docs/demos/blocks/admin-01/admin-overview";
import { AdminTopbar } from "../../../docs/demos/blocks/admin-01/admin-topbar";
import { AdminUserDetail } from "../../../docs/demos/blocks/admin-01/admin-user-detail";
import { AdminUsersTable } from "../../../docs/demos/blocks/admin-01/admin-users-table";
import {
  AppliedRow,
  GROUP,
} from "../../../docs/demos/blocks/admin-01/drawer-parts";
import {
  type AdminMetric,
  signupsByMonth,
} from "../../../docs/demos/blocks/admin-01/mock-admin";
import type { Payment } from "../../../docs/demos/blocks/admin-01/mock-payments";
import type { User } from "../../../docs/demos/blocks/admin-01/mock-users";
import { PaymentDetailDrawer } from "../../../docs/demos/blocks/admin-01/payment-detail-drawer";
import { ResultSummary } from "../../../docs/demos/blocks/admin-01/result-summary";
import {
  SidebarInset,
  SidebarProvider,
} from "../../../docs/demos/blocks/admin-01/sidebar";
import { useDataTable } from "../../../docs/demos/blocks/admin-01/use-data-table";
import { useMountOnlyAnimation } from "../../../docs/demos/blocks/admin-01/use-reduced-motion";
import type { UserColumnId } from "../../../docs/demos/blocks/admin-01/use-users-table";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, IDS, INITIALS, LABELS, NAMES, NUMBERS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { animationsFinished, atViewport } from "./geometry";

/**
 * admin-01 and users-01 (which renders admin-01's `UsersView`) under
 * worst-case data. The block's pages read their mock files, so these
 * stories render the parts that take data: an applied filter row in the
 * phone filter drawer, the user record, the payment record, the users table,
 * the result summary and the top bar's breadcrumb.
 *
 * What the block renders, and where it comes from:
 *
 * | Value                   | Source                           | Limit      |
 * | ----------------------- | -------------------------------- | ---------- |
 * | user name, email, id    | `mock-users.ts`                  | none found |
 * | record initials         | `user.name`                      | none found |
 * | payment id, player      | `mock-payments.ts`               | none found |
 * | applied filter value    | typed Player text, Created range | none found |
 * | result and selection    | the table's row counts           | none found |
 * | breadcrumb record name  | the open user's name             | none found |
 *
 * The worst case: a name with a suffix, one that starts with an emoji, an
 * all-lowercase one and one with particles; a 64-character email; a UUID
 * payment id; a Player filter holding that email beside "contains"; and a
 * table of 1,284 users.
 */
const meta = {
  title: "Testing/Worst case/Blocks/Admin01",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

function user(index: number, patch: Partial<User>): User {
  return {
    createdAt: "2026-08-01",
    email: "ada@northwind.io",
    id: `usr_wc${index}`,
    invitedBy: null,
    lastActive: "2 hours ago",
    lastSignIn: "2026-09-11 08:12",
    name: "Ada Okonkwo",
    role: "Member",
    seats: 1,
    status: "active",
    twoFactor: true,
    ...patch,
  };
}

const WORST_CASE_USERS: User[] = [
  user(1, { email: EMAILS.long, id: IDS.uuid, name: NAMES.withSuffix }),
  user(2, { email: EMAILS.plusAddressed, name: NAMES.emojiFirst }),
  user(3, { email: EMAILS.shortest, name: NAMES.lowercase }),
  user(4, { email: EMAILS.manySubdomains, name: NAMES.particles }),
  user(5, { name: NAMES.cjk }),
];

/** What each worst-case user's avatar should read. */
const EXPECTED_INITIALS = [
  INITIALS.withSuffix,
  INITIALS.emojiFirst,
  "D",
  "MF",
  INITIALS.cjk,
];

const noop = () => undefined;

/** A box's right and left edges sit inside `outer`'s. */
function expectInside(inner: Element, outer: Element, what: string) {
  const a = inner.getBoundingClientRect();
  const b = outer.getBoundingClientRect();
  if (a.left < b.left - 0.5 || a.right > b.right + 0.5) {
    throw new Error(
      `${what}: [${Math.round(a.left)}, ${Math.round(a.right)}] is outside [${Math.round(b.left)}, ${Math.round(b.right)}]`
    );
  }
}

/** The element shows all of its text: no ellipsis, nothing clipped. */
function expectShownInFull(element: HTMLElement, what: string) {
  if (element.scrollWidth > element.clientWidth + 1) {
    throw new Error(
      `${what}: ${element.scrollWidth}px of text in a ${element.clientWidth}px box`
    );
  }
}

/**
 * The phone filter drawer's applied rows: a Player filter holding a long
 * email beside its "contains" badge, and a Created range beside "is between".
 * The remove ✕ is the row's last control; the group box clips, so a value
 * that cannot shrink pushes it out of reach.
 */
export const AppliedRowsPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className={GROUP} data-testid="group">
        <AppliedRow
          label="Player"
          onEdit={noop}
          onRemove={noop}
          operator={{ label: "contains", onOpen: noop }}
          value={EMAILS.long}
        />
        <AppliedRow
          label="Created"
          onEdit={noop}
          onRemove={noop}
          operator={{ label: "is between", onOpen: noop }}
          value="2026-08-01 – 2026-08-28"
        />
        <AppliedRow
          label="Created"
          onEdit={noop}
          onRemove={noop}
          operator={{ label: "is relative to today", onOpen: noop }}
          value="In the last 999 months"
        />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await layoutSettled();
    const group = canvasElement.querySelector('[data-testid="group"]');
    if (!group) {
      throw new Error("no group");
    }
    const removes = group.querySelectorAll('button[aria-label^="Remove "]');
    await expect(removes).toHaveLength(3);
    for (const remove of removes) {
      expectInside(remove, group, remove.getAttribute("aria-label") ?? "");
    }
    // Cut short, so the full value is a hover away.
    await expect(group.querySelector(`[title="${EMAILS.long}"]`)).not.toBe(
      null
    );
  },
};

/**
 * The user record on a 320px phone, one per worst-case user. The record is
 * where an id or email is shown in full (the table cuts both), so they wrap
 * rather than ellipsize.
 */
export const UserRecordPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <div className="flex flex-col gap-10">
        {WORST_CASE_USERS.map((row) => (
          <AdminUserDetail
            inviter={WORST_CASE_USERS[0]}
            key={row.id}
            onBack={noop}
            onOpenUser={noop}
            user={row}
          />
        ))}
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 900, async () => {
      await layoutSettled();
      const initials = [
        ...canvasElement.querySelectorAll('[data-slot="avatar-fallback"]'),
      ].map((element) => element.textContent);
      await expect(initials).toEqual(EXPECTED_INITIALS);
      expectNoOverflow(worstCaseRoot(canvasElement));
      for (const value of canvasElement.querySelectorAll<HTMLElement>(
        "[data-slot=description-list-details] .font-mono"
      )) {
        expectShownInFull(value, value.textContent ?? "");
      }
    });
  },
};

const WORST_CASE_PAYMENT: Payment = {
  amount: String(NUMBERS.currency),
  createdAt: "2026-09-11 08:12",
  currency: "USDT",
  finishedAt: null,
  id: `pay_${IDS.uuid}`,
  playerEmail: EMAILS.long,
  provider: "Coinspaid",
  status: "in-progress",
  type: "cashout",
};

/** The payment panel on a phone: a long player email and a UUID id. */
export const PaymentRecordPhone: Story = {
  render: () => (
    <PaymentDetailDrawer onClose={noop} payment={WORST_CASE_PAYMENT} />
  ),
  play: async () => {
    await atViewport(375, 812, async () => {
      const panel = await waitFor(() => {
        const element = document.querySelector<HTMLElement>(
          '[data-slot="drawer-content"]'
        );
        if (!element) {
          throw new Error("drawer not open");
        }
        return element;
      });
      await animationsFinished(panel);
      await layoutSettled();
      expectNoOverflow(panel);
      for (const value of panel.querySelectorAll<HTMLElement>(
        "[data-slot=description-list-details] .font-mono"
      )) {
        expectShownInFull(value, value.textContent ?? "");
      }
    });
  },
};

function WorstCaseUsersTable({ rows }: { rows: User[] }) {
  const table = useDataTable<
    User,
    UserFilters,
    FilterKey,
    UserSortKey,
    UserColumnId
  >({
    clearFor: (key) => filterDef(key).clear,
    defaultKeys: DEFAULT_KEYS,
    defaultPageSize: DEFAULT_PAGE_SIZE,
    defaultSort: DEFAULT_SORT,
    emptyFilters: EMPTY_FILTERS,
    latency: 0,
    matches: matchesUserFilters,
    rows,
    sortRows: sortUsers,
  });
  return <AdminUsersTable onOpenUser={noop} table={table} users={rows} />;
}

/**
 * The users table at 1280px. The User column is one line, name then email;
 * a long email ends in an ellipsis at a fixed cap instead of widening the
 * column and pushing Role, Status and the row menu out of view.
 */
export const UsersTableDesktop: Story = {
  render: () => (
    <WorstCaseFrame width="wide">
      <WorstCaseUsersTable rows={WORST_CASE_USERS} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(1280, 900, async () => {
      const email = await waitFor(() => {
        const element = canvasElement.querySelector<HTMLElement>(
          `[title="${EMAILS.long}"]`
        );
        if (!element) {
          throw new Error("email cell not rendered with a title");
        }
        return element;
      });
      await layoutSettled();
      // The name and email share one line, capped at 28rem.
      const line = email.parentElement;
      await expect(line?.getBoundingClientRect().width).toBeLessThanOrEqual(
        28 * 16 + 0.5
      );
      expectShownInFull(email.parentElement as HTMLElement, "User cell");
    });
  },
};

/** "Showing 1–10 of 1,284 users", grouped. */
export const Counts: Story = {
  render: () => (
    <WorstCaseFrame>
      <p data-testid="summary">
        <ResultSummary
          noun={["user", "users"]}
          pageIndex={127}
          pageSize={10}
          rowCount={4}
          totalCount={NUMBERS.thousands}
        />
      </p>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const summary = canvasElement.querySelector('[data-testid="summary"]');
    await expect(summary?.textContent).toBe(
      "Showing 1,271–1,274 of 1,284 users"
    );
  },
};

/**
 * The top bar with a record open, on a 320px phone: the record's name ends
 * in an ellipsis on the bar's one line instead of wrapping under the
 * section's link inside the fixed 56px header.
 */
export const TopbarPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <SidebarProvider>
        <SidebarInset className="min-w-0">
          <AdminTopbar
            detail={`${NAMES.withSuffix} ${NAMES.longCompound}`}
            section="users"
          />
        </SidebarInset>
      </SidebarProvider>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 900, async () => {
      await layoutSettled();
      const list = canvasElement.querySelector<HTMLElement>(
        '[data-slot="breadcrumb-list"]'
      );
      const page = canvasElement.querySelector<HTMLElement>(
        '[data-slot="breadcrumb-page"]'
      );
      if (!(list && page)) {
        throw new Error("no breadcrumb");
      }
      // One line: the list is no taller than one of its items.
      await expect(list.getBoundingClientRect().height).toBeLessThanOrEqual(
        page.getBoundingClientRect().height + 1
      );
      await expect(page.title).toBe(
        `${NAMES.withSuffix} ${NAMES.longCompound}`
      );
      expectNoOverflow(worstCaseRoot(canvasElement));
    });
  },
};

const WORST_CASE_METRICS: AdminMetric[] = [
  {
    delta: 142.5,
    deltaLabel: "vs last month",
    direction: "up-is-good",
    label: LABELS.frenchExpansion,
    sublabel: "Across every workspace, including the archived ones",
    value: "$1,284,567,890.12",
  },
  {
    delta: -3,
    deltaLabel: "vs last month",
    direction: "down-is-good",
    label: "Refund rate",
    sublabel: "Last 30 days",
    value: "0.03%",
  },
  {
    delta: null,
    deltaLabel: null,
    direction: "neutral",
    label: "Active users",
    sublabel: "Last 30 days",
    value: "1,000,000",
  },
  {
    delta: 0,
    deltaLabel: null,
    direction: "neutral",
    label: LABELS.germanCompound,
    sublabel: "",
    value: "12,840",
  },
];

/** The overview with its chart drawn still, as under reduced motion. */
function StillOverview({ metrics }: { metrics: readonly AdminMetric[] }) {
  const animation = useMountOnlyAnimation(true);
  return (
    <AdminOverview
      animation={animation}
      hidden={new Set()}
      metrics={metrics}
      onToggle={noop}
      signups={signupsByMonth}
    />
  );
}

/**
 * The overview's four KPI tiles four up at 1280px, in the 1,024px the
 * sidebar leaves: a ten-figure amount with its delta, a German compound
 * label and a tile with no sublabel. Rooted in `StatValue`, which wraps the
 * delta under the figure since the surfaces pass.
 */
export const OverviewKpis: Story = {
  render: () => (
    <WorstCaseFrame width="wide">
      <div className="w-[1024px] max-w-full">
        <StillOverview metrics={WORST_CASE_METRICS} />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(1280, 900, async () => {
      await layoutSettled();
      // The tiles' row only: recharts sizes its own wrapper to 0px wide and
      // draws past it, which the harness reads as a spill.
      const tiles = canvasElement.querySelector<HTMLElement>("section");
      if (!tiles) {
        throw new Error("no KPI row");
      }
      expectNoOverflow(tiles);
      for (const value of tiles.querySelectorAll<HTMLElement>(
        '[data-slot="stat-value"]'
      )) {
        expectShownInFull(value, value.textContent ?? "");
      }
    });
  },
};
