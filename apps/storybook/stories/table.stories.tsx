import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import {
  Card as CardSurface,
  CardContent as CardSurfaceContent,
} from "@keystoneui/react/card";
import { Checkbox } from "@keystoneui/react/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@keystoneui/react/empty";
import { Modal, ModalContent, ModalTitle } from "@keystoneui/react/modal";
import {
  Pagination,
  PaginationContent,
  PaginationFirst,
  PaginationItem,
  PaginationLast,
  PaginationNext,
  PaginationPrevious,
} from "@keystoneui/react/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@keystoneui/react/select";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableColumnResizer,
  TableEmpty,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  TableSortButton,
  useTableColumnWidths,
} from "@keystoneui/react/table";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ArrowDownLeft as ArrowDownLeftIcon,
  ArrowUpRight as ArrowUpRightIcon,
  Check as CheckIcon,
  Copy as CopyIcon,
  Eye as EyeIcon,
  Inbox as InboxIcon,
  Minus as MinusIcon,
  Ellipsis as MoreHorizontalIcon,
  RotateCcw as RotateCcwIcon,
  ShieldAlert as ShieldAlertIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { expect, waitFor } from "storybook/test";

const meta = {
  title: "Components/Table",
  component: Table,
  parameters: {
    docs: {
      description: {
        component: `
A semantic table component for displaying structured data in rows and columns.

\`\`\`tsx
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@keystoneui/react/table";

<Table>
  <TableCaption>A list of your recent invoices.</TableCaption>
  <TableHeader>
    <TableRow>
      <TableHead>Invoice</TableHead>
      <TableHead>Status</TableHead>
      <TableHead>Method</TableHead>
      <TableHead className="text-right">Amount</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell className="font-medium">INV001</TableCell>
      <TableCell>Paid</TableCell>
      <TableCell>Credit Card</TableCell>
      <TableCell className="text-right">$250.00</TableCell>
    </TableRow>
  </TableBody>
</Table>
\`\`\`

## Features

- Compound component API with semantic sub-components
- Responsive horizontal scrolling via overflow container
- Hover and selected row states
- Footer section with muted background
- Caption support for accessibility
- Size variants: \`default\` and \`sm\` for compact/dense layouts
- Visual variants: \`default\` (bordered rows) and \`card\` (spaced rows with rounded corners)
- Opt-in row hover highlight via \`hoverable\` prop (disabled by default)
- Composable with Badge, DropdownMenu, and other components
`,
      },
    },
  },
  argTypes: {
    size: {
      control: "select",
      options: ["default", "sm"],
      description: "The size variant of the table",
    },
    variant: {
      control: "select",
      options: ["default", "card"],
      description: "The visual variant of the table",
    },
    hoverable: {
      control: "boolean",
      description: "Whether rows show a hover highlight",
    },
  },
  subcomponents: {
    TableHeader,
    TableBody,
    TableFooter,
    TableHead,
    TableRow,
    TableCell,
    TableCaption,
  },
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof Table>;

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const invoices = [
  {
    invoice: "INV001",
    paymentStatus: "Paid",
    totalAmount: "$250.00",
    paymentMethod: "Credit Card",
  },
  {
    invoice: "INV002",
    paymentStatus: "Pending",
    totalAmount: "$150.00",
    paymentMethod: "PayPal",
  },
  {
    invoice: "INV003",
    paymentStatus: "Unpaid",
    totalAmount: "$350.00",
    paymentMethod: "Bank Transfer",
  },
  {
    invoice: "INV004",
    paymentStatus: "Paid",
    totalAmount: "$450.00",
    paymentMethod: "Credit Card",
  },
  {
    invoice: "INV005",
    paymentStatus: "Paid",
    totalAmount: "$550.00",
    paymentMethod: "PayPal",
  },
  {
    invoice: "INV006",
    paymentStatus: "Pending",
    totalAmount: "$200.00",
    paymentMethod: "Bank Transfer",
  },
  {
    invoice: "INV007",
    paymentStatus: "Unpaid",
    totalAmount: "$300.00",
    paymentMethod: "Credit Card",
  },
];

// ---------------------------------------------------------------------------
// Default
// ---------------------------------------------------------------------------

export const Default: Story = {
  render: () => (
    <Table>
      <TableCaption>A list of your recent invoices.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[100px]">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.slice(0, 5).map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>{invoice.paymentStatus}</TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-right">{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

export const Footer: Story = {
  render: () => (
    <Table>
      <TableCaption>A list of your recent invoices.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[100px]">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.slice(0, 3).map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>{invoice.paymentStatus}</TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-right">{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell className="text-right">$2,500.00</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// WithBadges
// ---------------------------------------------------------------------------

const statusBadgeVariant = (status: string) => {
  switch (status) {
    case "Paid":
      return "secondary" as const;
    case "Pending":
      return "outline" as const;
    case "Unpaid":
      return "error" as const;
    default:
      return "secondary" as const;
  }
};

export const WithBadges: Story = {
  render: () => (
    <Table>
      <TableCaption>Invoice statuses displayed with badges.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[100px]">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>
              <Badge variant={statusBadgeVariant(invoice.paymentStatus)}>
                {invoice.paymentStatus}
              </Badge>
            </TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-right">{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

const products = [
  { name: "Wireless Mouse", price: "$29.99" },
  { name: "Mechanical Keyboard", price: "$129.99" },
  { name: "USB-C Hub", price: "$49.99" },
];

export const Actions: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Price</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {products.map((product) => (
          <TableRow key={product.name}>
            <TableCell className="font-medium">{product.name}</TableCell>
            <TableCell>{product.price}</TableCell>
            <TableCell className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button size="icon-sm" variant="ghost">
                      <MoreHorizontalIcon />
                      <span className="sr-only">Open menu</span>
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>Edit</DropdownMenuItem>
                  <DropdownMenuItem>Duplicate</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive">
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// CryptoTransactions
// ---------------------------------------------------------------------------

type TransactionType = "Deposit" | "Withdrawal";
type TransactionStatus = "Completed" | "Pending" | "Failed";

interface Transaction {
  active: boolean;
  amount: string;
  asset: string;
  date: string;
  id: string;
  p95: number | null;
  status: TransactionStatus;
  type: TransactionType;
  wallet: string;
}

const transactions: Transaction[] = [
  {
    id: "TX-8A3F1D",
    type: "Deposit",
    asset: "BTC",
    amount: "0.4281 BTC",
    status: "Completed",
    p95: 140,
    active: true,
    date: "Feb 14, 2026 09:23",
    wallet: "bc1q...7kpw",
  },
  {
    id: "TX-2E9B4C",
    type: "Withdrawal",
    asset: "ETH",
    amount: "12.500 ETH",
    status: "Pending",
    p95: 203,
    active: true,
    date: "Feb 13, 2026 15:22",
    wallet: "0x71C...9eF2",
  },
  {
    id: "TX-6F1D8A",
    type: "Deposit",
    asset: "USDT",
    amount: "25,000.00 USDT",
    status: "Completed",
    p95: 1252,
    active: true,
    date: "Feb 14, 2026 01:12",
    wallet: "TJx4...Wq8R",
  },
  {
    id: "TX-3C7E2F",
    type: "Withdrawal",
    asset: "BTC",
    amount: "1.0000 BTC",
    status: "Failed",
    p95: 659,
    active: true,
    date: "Feb 13, 2026 01:22",
    wallet: "bc1q...m3xp",
  },
  {
    id: "TX-9D4A6B",
    type: "Deposit",
    asset: "ETH",
    amount: "50.000 ETH",
    status: "Completed",
    p95: 1301,
    active: true,
    date: "Feb 13, 2026 12:22",
    wallet: "0xA3F...1bC7",
  },
  {
    id: "TX-1B5F8E",
    type: "Withdrawal",
    asset: "USDT",
    amount: "8,750.00 USDT",
    status: "Pending",
    p95: 2420,
    active: true,
    date: "Feb 10, 2026 01:22",
    wallet: "TKz9...Lp2V",
  },
  {
    id: "TX-7E2C9D",
    type: "Deposit",
    asset: "BTC",
    amount: "0.1500 BTC",
    status: "Completed",
    p95: null,
    active: false,
    date: "Feb 04, 2026 01:22",
    wallet: "bc1q...f4dn",
  },
  {
    id: "TX-4A8D1F",
    type: "Withdrawal",
    asset: "ETH",
    amount: "3.250 ETH",
    status: "Failed",
    p95: 967,
    active: true,
    date: "Feb 12, 2026 21:22",
    wallet: "0xD8E...4aC2",
  },
];

const txTypeBadgeVariant = (type: TransactionType) =>
  type === "Deposit" ? ("secondary" as const) : ("outline" as const);

const txStatusBadgeVariant = (status: TransactionStatus) => {
  switch (status) {
    case "Completed":
      return "secondary" as const;
    case "Pending":
      return "outline" as const;
    case "Failed":
      return "error" as const;
  }
};

function ActiveIndicator({ active }: { active: boolean }) {
  return active ? (
    <CheckIcon className="size-4" />
  ) : (
    <MinusIcon className="size-4 text-muted-foreground/50" />
  );
}

export const CryptoTransactions: Story = {
  render: () => (
    <Table>
      <TableCaption>Recent transactions — Exchange Admin Panel</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[120px]">TX ID</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Asset</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>P95</TableHead>
          <TableHead>Active</TableHead>
          <TableHead>Wallet</TableHead>
          <TableHead>Date</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {transactions.map((tx) => (
          <TableRow key={tx.id}>
            <TableCell className="font-medium font-mono text-xs">
              {tx.id}
            </TableCell>
            <TableCell>
              <Badge variant={txTypeBadgeVariant(tx.type)}>
                {tx.type === "Deposit" ? (
                  <ArrowDownLeftIcon className="size-3" />
                ) : (
                  <ArrowUpRightIcon className="size-3" />
                )}
                {tx.type}
              </Badge>
            </TableCell>
            <TableCell className="font-medium">{tx.asset}</TableCell>
            <TableCell className="font-mono text-xs">{tx.amount}</TableCell>
            <TableCell>
              <Badge variant={txStatusBadgeVariant(tx.status)}>
                {tx.status}
              </Badge>
            </TableCell>
            <TableCell className="font-mono text-xs">
              {tx.p95 === null ? (
                <MinusIcon className="size-4 text-muted-foreground/50" />
              ) : (
                `${tx.p95} ms`
              )}
            </TableCell>
            <TableCell>
              <ActiveIndicator active={tx.active} />
            </TableCell>
            <TableCell className="font-mono text-muted-foreground text-xs">
              {tx.wallet}
            </TableCell>
            <TableCell className="text-muted-foreground">{tx.date}</TableCell>
            <TableCell className="text-right">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button size="icon-sm" variant="ghost">
                      <MoreHorizontalIcon />
                      <span className="sr-only">Transaction actions</span>
                    </Button>
                  }
                />
                <DropdownMenuContent align="end">
                  <DropdownMenuItem>
                    <EyeIcon />
                    View Details
                  </DropdownMenuItem>
                  <DropdownMenuItem>
                    <CopyIcon />
                    Copy TX ID
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>
                    <RotateCcwIcon />
                    Refund
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive">
                    <ShieldAlertIcon />
                    Flag & Block
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={9}>{transactions.length} transactions</TableCell>
          <TableCell className="text-right">
            <span className="text-muted-foreground text-xs">Page 1 of 24</span>
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// Compact
// ---------------------------------------------------------------------------

export const Compact: Story = {
  render: () => (
    <Table size="sm">
      <TableCaption>Compact table: 32px rows, same 14px text.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[100px]">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>
              <Badge
                size="sm"
                variant={statusBadgeVariant(invoice.paymentStatus)}
              >
                {invoice.paymentStatus}
              </Badge>
            </TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-right">{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>Total</TableCell>
          <TableCell className="text-right">$2,250.00</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// EmptyState
// ---------------------------------------------------------------------------

export const EmptyState: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[100px]">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4}>
            <Empty className="py-10">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <InboxIcon />
                </EmptyMedia>
                <EmptyTitle>No invoices found</EmptyTitle>
                <EmptyDescription>
                  There are no invoices matching your filters. Try adjusting
                  your search criteria.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// SelectedRows
// ---------------------------------------------------------------------------

function SelectedRowsExample() {
  const [selected, setSelected] = useState<Set<string>>(
    new Set(["INV001", "INV004"])
  );

  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === invoices.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(invoices.map((i) => i.invoice)));
    }
  };

  const allSelected = selected.size === invoices.length;

  return (
    <Table>
      <TableCaption>
        {selected.size} of {invoices.length} row(s) selected.
      </TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              aria-label="Select all"
              checked={allSelected}
              indeterminate={selected.size > 0 && !allSelected}
              onCheckedChange={toggleAll}
            />
          </TableHead>
          <TableHead className="w-[100px]">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow
            data-state={selected.has(invoice.invoice) ? "selected" : undefined}
            key={invoice.invoice}
          >
            <TableCell>
              <Checkbox
                aria-label={`Select ${invoice.invoice}`}
                checked={selected.has(invoice.invoice)}
                onCheckedChange={() => toggleRow(invoice.invoice)}
              />
            </TableCell>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>
              <Badge variant={statusBadgeVariant(invoice.paymentStatus)}>
                {invoice.paymentStatus}
              </Badge>
            </TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-right">{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export const SelectedRows: Story = {
  render: () => <SelectedRowsExample />,
};

// ---------------------------------------------------------------------------
// StripedRows
// ---------------------------------------------------------------------------

export const StripedRows: Story = {
  render: () => (
    <Table>
      <TableCaption>Alternating row backgrounds via className.</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead className="w-[100px]">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow className="even:bg-muted/30" key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>{invoice.paymentStatus}</TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-right">{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// HighlightedHeader
// ---------------------------------------------------------------------------

export const HighlightedHeader: Story = {
  render: () => (
    <Table>
      <TableHeader className="bg-muted/50">
        <TableRow>
          <TableHead className="w-[100px]">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.slice(0, 5).map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>{invoice.paymentStatus}</TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-right">{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// Hoverable
// ---------------------------------------------------------------------------

export const Hoverable: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      <div>
        <p className="mb-3 font-medium text-muted-foreground text-sm">
          Default variant with hover
        </p>
        <Table hoverable>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Invoice</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.slice(0, 5).map((invoice) => (
              <TableRow key={invoice.invoice}>
                <TableCell className="font-medium">{invoice.invoice}</TableCell>
                <TableCell>{invoice.paymentStatus}</TableCell>
                <TableCell>{invoice.paymentMethod}</TableCell>
                <TableCell className="text-right">
                  {invoice.totalAmount}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div>
        <p className="mb-3 font-medium text-muted-foreground text-sm">
          Card variant with hover
        </p>
        <Table hoverable variant="card">
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">Invoice</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.slice(0, 5).map((invoice) => (
              <TableRow key={invoice.invoice}>
                <TableCell className="font-medium">{invoice.invoice}</TableCell>
                <TableCell>{invoice.paymentStatus}</TableCell>
                <TableCell>{invoice.paymentMethod}</TableCell>
                <TableCell className="text-right">
                  {invoice.totalAmount}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  ),
};

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------

const leaderboard = [
  { rank: 1, name: "Alex Dumitru", role: "UI/UX", company: "Hashgraph" },
  {
    rank: 2,
    name: "Diana Sima",
    role: "Graphic Designer/Illustrator",
    company: "Hashgraph",
  },
  {
    rank: 3,
    name: "Otilia Bejenaru",
    role: "Graphic Designer/Illustrator",
    company: "Hashgraph",
  },
  {
    rank: 4,
    name: "Mihai Radu",
    role: "Frontend Engineer",
    company: "Hashgraph",
  },
  {
    rank: 5,
    name: "Elena Voicu",
    role: "Product Manager",
    company: "Hashgraph",
  },
];

export const Card: Story = {
  render: () => (
    <Table variant="card">
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">#</TableHead>
          <TableHead>Product & User</TableHead>
          <TableHead>Function</TableHead>
          <TableHead className="text-right">Company</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {leaderboard.map((entry) => (
          <TableRow key={entry.rank}>
            <TableCell>{entry.rank}</TableCell>
            <TableCell className="font-medium">{entry.name}</TableCell>
            <TableCell>{entry.role}</TableCell>
            <TableCell className="text-right">{entry.company}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// CardWithBadges
// ---------------------------------------------------------------------------

export const CardWithBadges: Story = {
  render: () => (
    <Table variant="card">
      <TableHeader>
        <TableRow>
          <TableHead className="w-[100px]">Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Method</TableHead>
          <TableHead className="text-right">Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell className="font-medium">{invoice.invoice}</TableCell>
            <TableCell>
              <Badge variant={statusBadgeVariant(invoice.paymentStatus)}>
                {invoice.paymentStatus}
              </Badge>
            </TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
            <TableCell className="text-right">{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// CardCompact
// ---------------------------------------------------------------------------

export const CardCompact: Story = {
  render: () => (
    <Table size="sm" variant="card">
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">#</TableHead>
          <TableHead>Product & User</TableHead>
          <TableHead>Function</TableHead>
          <TableHead className="text-right">Company</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {leaderboard.map((entry) => (
          <TableRow key={entry.rank}>
            <TableCell>{entry.rank}</TableCell>
            <TableCell className="font-medium">{entry.name}</TableCell>
            <TableCell>{entry.role}</TableCell>
            <TableCell className="text-right">{entry.company}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

// ---------------------------------------------------------------------------
// CardExchangePlayers
// ---------------------------------------------------------------------------

type PlayerTier = "VIP" | "Basic" | "Pro";
type PlayerStatus = "Active" | "Pending" | "Suspended";

interface Player {
  balance: string;
  email: string;
  id: string;
  joined: string;
  note: string;
  status: PlayerStatus;
  tags: PlayerTier[];
  walletId: string;
}

const players: Player[] = [
  {
    id: "USR-001",
    email: "leola.wolf@gmail.com",
    tags: ["VIP", "Pro"],
    joined: "2 minutes ago",
    walletId: "2123875971",
    balance: "12.482 BTC",
    status: "Pending",
    note: "Check comments",
  },
  {
    id: "USR-002",
    email: "marco.chen@proton.me",
    tags: ["Basic"],
    joined: "14 minutes ago",
    walletId: "2123875842",
    balance: "0.871 ETH",
    status: "Active",
    note: "",
  },
  {
    id: "USR-003",
    email: "sophia.tanaka@outlook.com",
    tags: ["VIP"],
    joined: "1 hour ago",
    walletId: "2123874519",
    balance: "48,250.00 USDT",
    status: "Active",
    note: "",
  },
  {
    id: "USR-004",
    email: "ahmed.hassan@mail.com",
    tags: ["Basic", "Pro"],
    joined: "3 hours ago",
    walletId: "2123873206",
    balance: "1.205 BTC",
    status: "Suspended",
    note: "Flagged for review",
  },
  {
    id: "USR-005",
    email: "elena.popescu@yahoo.com",
    tags: ["VIP", "Pro"],
    joined: "5 hours ago",
    walletId: "2123871887",
    balance: "320.00 ETH",
    status: "Pending",
    note: "KYC incomplete",
  },
];

const tierBadgeVariant = (tier: PlayerTier) => {
  switch (tier) {
    case "VIP":
      return "default" as const;
    case "Pro":
      return "secondary" as const;
    case "Basic":
      return "outline" as const;
  }
};

const playerStatusBadgeVariant = (status: PlayerStatus) => {
  switch (status) {
    case "Active":
      return "secondary" as const;
    case "Pending":
      return "outline" as const;
    case "Suspended":
      return "error" as const;
  }
};

function ExchangePlayersTable({
  variant,
  hoverable,
}: {
  variant?: "default" | "card";
  hoverable?: boolean;
}) {
  return (
    <Table hoverable={hoverable} variant={variant}>
      <TableHeader>
        <TableRow>
          <TableHead>Joined</TableHead>
          <TableHead>Player</TableHead>
          <TableHead>Wallet ID</TableHead>
          <TableHead>Balance</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Note</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {players.map((player) => (
          <TableRow key={player.id}>
            <TableCell className="text-muted-foreground text-xs">
              {player.joined}
            </TableCell>
            <TableCell>
              <div className="flex flex-col gap-1">
                <span className="font-medium">{player.email}</span>
                <div className="flex gap-1">
                  {player.tags.map((tag) => (
                    <Badge key={tag} size="sm" variant={tierBadgeVariant(tag)}>
                      {tag}
                    </Badge>
                  ))}
                  {player.note && (
                    <Badge
                      className="text-muted-foreground"
                      size="sm"
                      variant="outline"
                    >
                      {player.note}
                    </Badge>
                  )}
                </div>
              </div>
            </TableCell>
            <TableCell className="font-mono text-xs">
              {player.walletId}
            </TableCell>
            <TableCell className="font-medium font-mono text-xs">
              {player.balance}
            </TableCell>
            <TableCell>
              <Badge variant={playerStatusBadgeVariant(player.status)}>
                {player.status}
              </Badge>
            </TableCell>
            <TableCell className="max-w-[200px] truncate text-muted-foreground text-xs">
              {player.note || "—"}
            </TableCell>
            <TableCell className="text-right">
              <Button size="xs" variant="outline">
                Details
                <ArrowUpRightIcon className="size-3" />
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export const ExchangePlayers: Story = {
  render: () => (
    <div className="flex flex-col gap-10">
      <div>
        <p className="mb-3 font-medium text-muted-foreground text-sm">
          Default variant
        </p>
        <ExchangePlayersTable />
      </div>
      <div>
        <p className="mb-3 font-medium text-muted-foreground text-sm">
          Card variant
        </p>
        <ExchangePlayersTable variant="card" />
      </div>
    </div>
  ),
};

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

const allInvoices = Array.from({ length: 28 }, (_, i) => ({
  invoice: `INV${String(i + 1).padStart(3, "0")}`,
  paymentStatus: (["Paid", "Pending", "Unpaid"] as const)[i % 3],
  totalAmount: `$${((i + 1) * 75).toFixed(2)}`,
  paymentMethod: (["Credit Card", "PayPal", "Bank Transfer"] as const)[i % 3],
}));

function PaginatedTableExample() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);

  const pageCount = useMemo(
    () => Math.ceil(allInvoices.length / pageSize),
    [pageSize]
  );

  const rows = useMemo(
    () => allInvoices.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize),
    [pageIndex, pageSize]
  );

  const canPreviousPage = pageIndex > 0;
  const canNextPage = pageIndex < pageCount - 1;

  return (
    <div className="flex flex-col gap-4">
      <Table hoverable>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[100px]">Invoice</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Method</TableHead>
            <TableHead className="text-right">Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((invoice) => (
            <TableRow key={invoice.invoice}>
              <TableCell className="font-medium">{invoice.invoice}</TableCell>
              <TableCell>
                <Badge variant={statusBadgeVariant(invoice.paymentStatus)}>
                  {invoice.paymentStatus}
                </Badge>
              </TableCell>
              <TableCell>{invoice.paymentMethod}</TableCell>
              <TableCell className="text-right">
                {invoice.totalAmount}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Pagination controls */}
      <div className="flex items-center justify-end gap-4 md:gap-6 lg:gap-8">
        <div className="flex items-center gap-2">
          <p className="font-medium text-sm">Rows per page</p>
          <Select
            onValueChange={(value) => {
              setPageSize(Number(value));
              setPageIndex(0);
            }}
            value={`${pageSize}`}
          >
            <SelectTrigger className="w-[70px]" size="sm">
              <SelectValue placeholder={`${pageSize}`} />
            </SelectTrigger>
            <SelectContent side="top">
              {[5, 10, 20].map((size) => (
                <SelectItem key={size} value={`${size}`}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <p className="font-medium text-sm">
          Page {pageIndex + 1} of {pageCount}
        </p>

        <Pagination className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <PaginationFirst
                aria-disabled={!canPreviousPage}
                className={
                  canPreviousPage ? "" : "pointer-events-none opacity-50"
                }
                onClick={(e) => {
                  e.preventDefault();
                  setPageIndex(0);
                }}
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationPrevious
                aria-disabled={!canPreviousPage}
                className={
                  canPreviousPage ? "" : "pointer-events-none opacity-50"
                }
                onClick={(e) => {
                  e.preventDefault();
                  setPageIndex((p) => p - 1);
                }}
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                aria-disabled={!canNextPage}
                className={canNextPage ? "" : "pointer-events-none opacity-50"}
                onClick={(e) => {
                  e.preventDefault();
                  setPageIndex((p) => p + 1);
                }}
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationLast
                aria-disabled={!canNextPage}
                className={canNextPage ? "" : "pointer-events-none opacity-50"}
                onClick={(e) => {
                  e.preventDefault();
                  setPageIndex(pageCount - 1);
                }}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  );
}

export const WithPagination: Story = {
  render: () => <PaginatedTableExample />,
};

const sortableRows = [
  { deploys: 42, leadTime: "1h 12m", squad: "Platform" },
  { deploys: 31, leadTime: "2h 04m", squad: "Payments" },
  { deploys: 18, leadTime: "3h 47m", squad: "Growth" },
];

export const Sortable: Story = {
  parameters: {
    docs: {
      description: {
        story:
          '`aria-sort` lives on `TableHead` (per ARIA) and `TableSortButton` is only the affordance. The three-way `sortDirection` matters: omitted means the column is not sortable and emits no attribute, `null` means sortable but inactive (`aria-sort="none"`), and `"asc"`/`"desc"` mark the active column. The inactive marker stays visible so the sortable columns are distinguishable from the ones that are not — `revealOnHover` opts into hiding it. `TableSortButton` is polymorphic, so `render={<a href="?sort=deploys" />}` serves a server-rendered table whose sort state lives in the URL.',
      },
    },
  },
  render: () => (
    <Table className="mx-auto max-w-lg">
      <TableHeader>
        <TableRow>
          <TableHead sortDirection={null}>
            <TableSortButton>Squad</TableSortButton>
          </TableHead>
          <TableHead numeric sortDirection="desc">
            <TableSortButton direction="desc">Deploys</TableSortButton>
          </TableHead>
          <TableHead numeric sortDirection={null}>
            <TableSortButton>Lead time p50</TableSortButton>
          </TableHead>
          <TableHead>Owner</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {sortableRows.map((row) => (
          <TableRow key={row.squad}>
            <TableCell className="font-medium">{row.squad}</TableCell>
            <TableCell numeric>{row.deploys}</TableCell>
            <TableCell numeric>{row.leadTime}</TableCell>
            <TableCell className="text-muted-foreground">—</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
};

export const StickyHeader: Story = {
  name: "Sticky Header",
  parameters: {
    docs: {
      description: {
        story:
          'The scroll container pins `overflow-y` to `hidden` by default — letting it be promoted to `auto` renders a permanent vertical gutter inside every table on macOS with "Show scrollbars: Always". A scrolling viewport is therefore opt-in via `containerClassName`, and it needs a height cap: `position: sticky` resolves against the nearest scrollport, so without one there is nothing for the header to stick within.',
      },
    },
  },
  render: () => (
    <Table
      className="mx-auto max-w-lg"
      containerClassName="max-h-64 overflow-y-auto"
      hoverable
      stickyHeader
    >
      <SquadRows />
    </Table>
  ),
  play: async ({ canvasElement }) => {
    await expectStuckHeaderWithDivider(canvasElement);
  },
};

// ---------------------------------------------------------------------------
// Regression fixtures: real-browser geometry that jsdom cannot measure
// ---------------------------------------------------------------------------

function SquadRows() {
  return (
    <>
      <TableHeader>
        <TableRow>
          <TableHead>Squad</TableHead>
          <TableHead numeric>Deploys</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: 24 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static fixture rows
          <TableRow key={index}>
            <TableCell className="font-medium">
              Squad {String(index + 1).padStart(2, "0")}
            </TableCell>
            <TableCell numeric>{60 - index * 2}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </>
  );
}

/**
 * Scroll the container and check the header is pinned to its top AND still
 * draws its bottom divider. The divider used to sit on the header's `tr`,
 * which in the collapsed border model stays behind when the header sticks.
 */
async function expectStuckHeaderWithDivider(canvasElement: HTMLElement) {
  const container = canvasElement.querySelector<HTMLElement>(
    "[data-slot=table-container]"
  );
  const head = canvasElement.querySelector<HTMLElement>("th");
  if (!(container && head)) {
    throw new Error("table fixture did not render");
  }
  container.scrollTop = 120;
  await waitFor(() => expect(container.scrollTop).toBe(120));
  const top =
    head.getBoundingClientRect().top - container.getBoundingClientRect().top;
  await expect(Math.round(top)).toBe(0);
  await expect(getComputedStyle(head).borderBottomWidth).toBe("1px");
  await expect(getComputedStyle(head).borderBottomStyle).toBe("solid");
}

export const StickyHeaderClassRecipe: Story = {
  name: "Sticky Header Class Recipe",
  parameters: {
    docs: {
      description: {
        story:
          "The recipe the docs taught before `stickyHeader` existed. Apps that copied it must keep the header divider too.",
      },
    },
  },
  render: () => (
    <Table
      className="mx-auto max-w-lg"
      containerClassName="max-h-64 overflow-y-auto"
    >
      <SquadRowsWithClassHeader />
    </Table>
  ),
  play: async ({ canvasElement }) => {
    await expectStuckHeaderWithDivider(canvasElement);
  },
};

function SquadRowsWithClassHeader() {
  return (
    <>
      <TableHeader className="sticky top-0 z-[var(--z-sticky)] bg-background print:static">
        <TableRow>
          <TableHead>Squad</TableHead>
          <TableHead numeric>Deploys</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: 24 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static fixture rows
          <TableRow key={index}>
            <TableCell>Squad {index + 1}</TableCell>
            <TableCell numeric>{60 - index * 2}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </>
  );
}

export const StickyHeaderInCard: Story = {
  name: "Sticky Header In Card",
  parameters: {
    docs: {
      description: {
        story:
          "Inside a filled Card the pinned header paints the card's fill, not the page's, so it does not show as a band in dark mode.",
      },
    },
  },
  render: () => (
    <CardSurface className="mx-auto max-w-lg">
      <CardSurfaceContent>
        <Table containerClassName="max-h-64 overflow-y-auto" stickyHeader>
          <SquadRows />
        </Table>
      </CardSurfaceContent>
    </CardSurface>
  ),
  // Dark, because that is the only theme where --card and --background
  // differ; in light both are white and this check would measure nothing.
  globals: { theme: "dark" },
  play: async ({ canvasElement }) => {
    const card = canvasElement.querySelector<HTMLElement>("[data-slot=card]");
    const head = canvasElement.querySelector<HTMLElement>("thead");
    if (!(card && head)) {
      throw new Error("card fixture did not render");
    }
    const page = getComputedStyle(document.body).backgroundColor;
    const cardFill = getComputedStyle(card).backgroundColor;
    // Guard the guard: if the two surfaces matched, painting the page colour
    // would pass too.
    await expect(cardFill).not.toBe(page);
    await expect(getComputedStyle(head).backgroundColor).toBe(cardFill);
  },
};

const RowHeightFixture = ({ size }: { size: "sm" | "default" | "lg" }) => (
  <Table data-testid={`table-${size}`} size={size}>
    <TableHeader>
      <TableRow>
        <TableHead>Name</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="w-12">
          <span className="sr-only">Actions</span>
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow>
        <TableCell>Text only</TableCell>
        <TableCell>Paid</TableCell>
        <TableCell />
      </TableRow>
      <TableRow>
        <TableCell>With a badge</TableCell>
        <TableCell>
          <Badge appearance="soft" variant="success">
            Paid
          </Badge>
        </TableCell>
        <TableCell />
      </TableRow>
      <TableRow>
        <TableCell>With the row-actions trigger</TableCell>
        <TableCell>Pending</TableCell>
        <TableCell>
          <Button
            aria-label="Row actions"
            size={size === "sm" ? "icon-xs" : "icon-sm"}
            variant="ghost"
          >
            <MoreHorizontalIcon />
          </Button>
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
);

export const RowHeights: Story = {
  name: "Row Heights",
  parameters: {
    docs: {
      description: {
        story:
          "Header and body rows share one rung of the control ladder per size: 32, 40 and 48px. A badge or the tier's row-actions trigger does not make a row taller.",
      },
    },
  },
  render: () => (
    <div className="flex flex-col gap-8">
      <RowHeightFixture size="sm" />
      <RowHeightFixture size="default" />
      <RowHeightFixture size="lg" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const expected = { default: 40, lg: 48, sm: 32 } as const;
    const measured: Record<string, number[]> = {};
    const wanted: Record<string, number[]> = {};
    for (const [size, height] of Object.entries(expected)) {
      const table = canvasElement.querySelector<HTMLElement>(
        `[data-testid=table-${size}]`
      );
      if (!table) {
        throw new Error(`missing ${size} table`);
      }
      const rows = [...table.querySelectorAll("tr")];
      measured[size] = rows.map((row) => row.getBoundingClientRect().height);
      wanted[size] = rows.map(() => height);
    }
    // Exact pixels per row, header included: the collapsed border model used
    // to put rows on half pixels (36.5px), which this catches too.
    await expect(measured).toEqual(wanted);
  },
};

const SectionSizeFixture = ({ size }: { size: "sm" | "lg" }) => (
  <Table data-testid={`sections-${size}`} size={size}>
    <TableHeader size="default">
      <TableRow>
        <TableHead>Name</TableHead>
        <TableHead>Amount</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow>
        <TableCell>Ada Okonkwo</TableCell>
        <TableCell>$1,200</TableCell>
      </TableRow>
      <TableRow>
        <TableCell>Bruno Silva</TableCell>
        <TableCell>$860</TableCell>
      </TableRow>
      <TableRow data-testid={`override-${size}`}>
        <TableCell className="h-14">A taller row by className</TableCell>
        <TableCell>$40</TableCell>
      </TableRow>
    </TableBody>
    <TableFooter size="default">
      <TableRow>
        <TableCell>Total</TableCell>
        <TableCell>$2,100</TableCell>
      </TableRow>
    </TableFooter>
  </Table>
);

/**
 * A row-height setting changes the rows; the header and the footer keep the
 * 40px rung with `size="default"` on their sections. Columns keep the
 * table's horizontal padding, so header labels stay over their cells.
 */
export const SectionSizes: Story = {
  name: "Section Sizes",
  render: () => (
    <div className="flex flex-col gap-8">
      <SectionSizeFixture size="sm" />
      <SectionSizeFixture size="lg" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    const heights = (size: string) => {
      const table = canvasElement.querySelector<HTMLElement>(
        `[data-testid=sections-${size}]`
      );
      if (!table) {
        throw new Error(`missing ${size} table`);
      }
      return [...table.querySelectorAll("tr")].map(
        (row) => row.getBoundingClientRect().height
      );
    };
    // Header, two rows, the className override, footer.
    await expect(heights("sm")).toEqual([40, 32, 32, 56, 40]);
    await expect(heights("lg")).toEqual([40, 48, 48, 56, 40]);

    const padding = ["sm", "lg"].map((size) => {
      const table = canvasElement.querySelector(
        `[data-testid=sections-${size}]`
      ) as HTMLElement;
      const head = getComputedStyle(table.querySelector("th") as HTMLElement);
      const cell = getComputedStyle(table.querySelector("td") as HTMLElement);
      return {
        cellInline: cell.paddingInlineStart,
        headInline: head.paddingInlineStart,
        headTop: head.paddingTop,
      };
    });
    // Columns line up: the header keeps the table's inline padding (8px at
    // sm, 12px at lg), and the 40px header carries no block padding.
    await expect(padding).toEqual([
      { cellInline: "8px", headInline: "8px", headTop: "0px" },
      { cellInline: "12px", headInline: "12px", headTop: "0px" },
    ]);
  },
};

export const Truncate: Story = {
  render: () => (
    <Table className="mx-auto max-w-lg" layout="fixed">
      <TableHeader>
        <TableRow>
          <TableHead className="w-40">Company</TableHead>
          <TableHead>Billing email</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell title="Halcyon Research Partners International" truncate>
            Halcyon Research Partners International
          </TableCell>
          <TableCell
            title="procurement.team@halcyon-research-partners.example.com"
            truncate
          >
            procurement.team@halcyon-research-partners.example.com
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
  play: async ({ canvasElement }) => {
    const container = canvasElement.querySelector<HTMLElement>(
      "[data-slot=table-container]"
    );
    const cells = [...canvasElement.querySelectorAll<HTMLElement>("td")];
    if (!container) {
      throw new Error("table fixture did not render");
    }
    // The table did not widen past its box...
    await expect(container.scrollWidth).toBe(container.clientWidth);
    // ...because both cells cut their text instead.
    await expect(
      cells.map((cell) => ({
        clipped: cell.scrollWidth > cell.clientWidth,
        overflow: getComputedStyle(cell).textOverflow,
      }))
    ).toEqual(cells.map(() => ({ clipped: true, overflow: "ellipsis" })));
  },
};

export const Grid: Story = {
  render: () => (
    // Narrower than the columns need, so auto layout squeezes every column
    // to its minimum: the case where a selection column used to lose its
    // end padding.
    <Table containerClassName="mx-auto max-w-56" dividers="grid">
      <TableHeader>
        <TableRow>
          <TableHead>
            <Checkbox aria-label="Select all invoices" />
          </TableHead>
          <TableHead>Invoice</TableHead>
          <TableHead>Status</TableHead>
          <TableHead numeric>Amount</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.slice(0, 3).map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell>
              <Checkbox aria-label={`Select ${invoice.invoice}`} />
            </TableCell>
            <TableCell>{invoice.invoice}</TableCell>
            <TableCell>{invoice.paymentStatus}</TableCell>
            <TableCell numeric>{invoice.totalAmount}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  ),
  play: async ({ canvasElement }) => {
    // Every row: a column line after each cell but the last, so the outer
    // edge is left to the container. Header included.
    const rows = [...canvasElement.querySelectorAll("tr")];
    const lines = rows.map((row) =>
      [...row.children].map(
        (cell) => getComputedStyle(cell).borderInlineEndWidth
      )
    );
    await expect(lines).toEqual(rows.map(() => ["1px", "1px", "1px", "0px"]));
    // A selection column sizes to its checkbox in auto layout. It used to
    // drop its end padding (shadcn's `pr-0` on checkbox cells), which put the
    // checkbox 1px from the column line, so it looked cut off.
    const gaps = [
      ...canvasElement.querySelectorAll<HTMLElement>("[role=checkbox]"),
    ].map((box) => {
      const cell = box.closest("th, td");
      const b = box.getBoundingClientRect();
      const c = cell?.getBoundingClientRect();
      return c
        ? Math.round(c.right - b.right) - Math.round(b.left - c.left)
        : Number.NaN;
    });
    // End gap (which includes the 1px line) minus start gap: just the line.
    await expect(gaps).toEqual(gaps.map(() => 1));
    // A grid table's header is muted and regular weight like any other.
    const head = canvasElement.querySelector("th");
    if (!head) {
      throw new Error("grid fixture did not render");
    }
    await expect(getComputedStyle(head).fontWeight).toBe("400");
  },
};

const NOTES = [
  { id: "n1", note: "Renewal call booked", owner: "Ada Okonkwo" },
  {
    id: "n2",
    note: "Asked for a revised quote with annual billing and a separate seat count for the contractors who join in the spring",
    owner: "Chen Wei",
  },
];

export const Wrap: Story = {
  render: () => (
    <div className="mx-auto flex max-w-md flex-col gap-8">
      {(["sm", "default", "lg"] as const).map((size) => (
        <Table data-testid={`wrap-${size}`} key={size} size={size}>
          <TableHeader>
            <TableRow>
              <TableHead className="w-32">Owner</TableHead>
              <TableHead>Note</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {NOTES.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.owner}</TableCell>
                <TableCell wrap>{row.note}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    const rung = { default: 40, lg: 48, sm: 32 } as const;
    const pad = { default: "8px", lg: "12px", sm: "4px" } as const;
    const seen: Record<string, unknown> = {};
    const want: Record<string, unknown> = {};
    for (const size of ["sm", "default", "lg"] as const) {
      const table = canvasElement.querySelector(`[data-testid=wrap-${size}]`);
      const rows = table ? [...table.querySelectorAll("tbody tr")] : [];
      const [short, long] = rows.map((row) => row.getBoundingClientRect());
      const cell = table?.querySelector<HTMLElement>("td[data-wrap]");
      if (!(short && long && cell)) {
        throw new Error(`missing ${size} wrap fixture`);
      }
      seen[size] = {
        // A wrapping cell that fits one line keeps the row on its rung...
        oneLine: short.height,
        padding: getComputedStyle(cell).paddingTop,
        // ...and one that wraps grows the row by whole lines, with the
        // padding above and below: rung-free, never touching the dividers.
        wrapped: long.height > rung[size],
      };
      want[size] = { oneLine: rung[size], padding: pad[size], wrapped: true };
    }
    await expect(seen).toEqual(want);
  },
};

export const StickyHeaderInModal: Story = {
  name: "Sticky Header In Modal",
  globals: { theme: "dark" },
  render: () => (
    <Modal open>
      <ModalContent>
        <ModalTitle>Squads</ModalTitle>
        <Table containerClassName="max-h-48 overflow-y-auto" stickyHeader>
          <SquadRows />
        </Table>
      </ModalContent>
    </Modal>
  ),
  play: async () => {
    // The modal portals out of the canvas.
    const dialog = await waitFor(() => {
      const node = document.querySelector<HTMLElement>("[role=dialog]");
      if (!node) {
        throw new Error("modal not open yet");
      }
      return node;
    });
    const head = dialog.querySelector<HTMLElement>("thead");
    if (!head) {
      throw new Error("modal fixture did not render");
    }
    const surface = getComputedStyle(dialog).backgroundColor;
    // Guard the guard: in dark mode the popover sits a step above the page.
    await expect(surface).not.toBe(
      getComputedStyle(document.body).backgroundColor
    );
    await expect(getComputedStyle(head).backgroundColor).toBe(surface);
  },
};

const RESIZABLE_COLUMNS = [
  { id: "invoice", label: "Invoice", width: 160 },
  { id: "status", label: "Status", width: 140 },
  { id: "method", label: "Method", width: 200 },
] as const;

function ResizableFixture() {
  const { reset, setWidth, total, widths } = useTableColumnWidths(
    { invoice: 160, method: 200, status: 140 },
    { minWidth: 80 }
  );
  return (
    <Table layout="fixed" style={{ width: total }}>
      <TableHeader>
        <TableRow>
          {RESIZABLE_COLUMNS.map((column) => (
            <TableHead key={column.id} style={{ width: widths[column.id] }}>
              {column.label}
              <TableColumnResizer
                aria-label={`Resize ${column.label} column`}
                minWidth={80}
                onReset={() => reset(column.id)}
                onWidthChange={(width) => setWidth(column.id, width)}
                width={widths[column.id]}
              />
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.slice(0, 3).map((invoice) => (
          <TableRow key={invoice.invoice}>
            <TableCell>{invoice.invoice}</TableCell>
            <TableCell>{invoice.paymentStatus}</TableCell>
            <TableCell>{invoice.paymentMethod}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

export const Resizable: Story = {
  render: () => <ResizableFixture />,
  play: async ({ canvasElement }) => {
    const head = canvasElement.querySelector<HTMLElement>("th");
    const handle = canvasElement.querySelector<HTMLElement>(
      "[data-slot=table-column-resizer]"
    );
    if (!(head && handle)) {
      throw new Error("resizable fixture did not render");
    }
    const width = () => Math.round(head.getBoundingClientRect().width);
    await expect(width()).toBe(160);

    // Drag the end edge 60px outward. Synthetic pointer events, so the moves
    // are dispatched on the handle itself (capture is refused for them).
    const box = handle.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    const fire = (type: string, clientX: number) =>
      handle.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          button: 0,
          clientX,
          clientY: y,
          pointerId: 1,
        })
      );
    fire("pointerdown", x);
    fire("pointermove", x + 30);
    fire("pointermove", x + 60);
    fire("pointerup", x + 60);
    await waitFor(() => expect(width()).toBe(220));
    // The handle stays on the head's end edge, so it moved with it.
    await expect(handle.getAttribute("aria-valuenow")).toBe("220");

    // Double-click puts it back.
    handle.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await waitFor(() => expect(width()).toBe(160));

    // Below the minimum it stops at the minimum.
    fire("pointerdown", x);
    fire("pointermove", x - 200);
    fire("pointerup", x - 200);
    await waitFor(() => expect(width()).toBe(80));
  },
};

const PINNED_ROWS = [
  { company: "Northwind Freight", plan: "Scale", value: "$89,280" },
  { company: "Copperleaf Dental", plan: "Growth", value: "$12,480" },
];

const PinnedFixture = ({ dir }: { dir: "ltr" | "rtl" }) => (
  <div data-testid={`pinned-${dir}`} dir={dir}>
    <Table
      containerClassName="max-w-[420px]"
      hoverable
      style={{ minWidth: 900 }}
    >
      <TableHeader>
        <TableRow>
          <TableHead className="w-40 min-w-40" pinned>
            Company
          </TableHead>
          <TableHead
            className="w-24 min-w-24"
            pinned
            style={{ "--ks-pin-offset": "160px" } as React.CSSProperties}
          >
            Plan
          </TableHead>
          <TableHead>Owner</TableHead>
          <TableHead>Source</TableHead>
          <TableHead numeric>Value</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {PINNED_ROWS.map((row) => (
          <TableRow key={row.company}>
            <TableCell pinned>{row.company}</TableCell>
            <TableCell
              pinned
              style={{ "--ks-pin-offset": "160px" } as React.CSSProperties}
            >
              {row.plan}
            </TableCell>
            <TableCell>Ada Okonkwo</TableCell>
            <TableCell>Referral</TableCell>
            <TableCell numeric>{row.value}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </div>
);

/**
 * Two pinned columns stay at the inline start while the rest scrolls under
 * them, opaque on a hovered row, and the last one draws its edge only once
 * the table has scrolled, without changing any width.
 */
export const PinnedColumns: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      <PinnedFixture dir="ltr" />
      <PinnedFixture dir="rtl" />
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const dir of ["ltr", "rtl"] as const) {
      const rtl = dir === "rtl";
      const host = canvasElement.querySelector(
        `[data-testid="pinned-${dir}"]`
      ) as HTMLElement;
      const scroller = host.querySelector(
        '[data-slot="table-container"]'
      ) as HTMLElement;
      const cells = (text: string) =>
        [...host.querySelectorAll("td, th")].find(
          (cell) => cell.textContent === text
        ) as HTMLElement;
      const company = cells("Northwind Freight");
      const plan = cells("Scale");
      const owner = host.querySelectorAll("tbody td")[2] as HTMLElement;
      const edge = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        return rtl ? r.right : r.left;
      };
      const start = edge(scroller);
      const before = {
        company: edge(company),
        plan: edge(plan),
        owner: edge(owner),
        width: plan.getBoundingClientRect().width,
        line: getComputedStyle(plan).borderInlineEndColor,
      };
      // biome-ignore lint/performance/noAwaitInLoops: one direction at a time
      await expect(Math.round(before.company - start)).toBe(0);
      await expect(Math.round(Math.abs(before.plan - start))).toBe(160);
      // The edge is reserved but invisible until the table scrolls.
      await expect(before.line).toBe("rgba(0, 0, 0, 0)");

      scroller.scrollLeft = rtl ? -200 : 200;
      scroller.dispatchEvent(new Event("scroll"));
      await waitFor(() => expect(scroller).toHaveAttribute("data-scrolled"));
      // Pinned columns stay; the rest moved by the scroll.
      await expect(Math.round(edge(company) - start)).toBe(0);
      await expect(Math.round(Math.abs(edge(plan) - start))).toBe(160);
      await expect(Math.round(Math.abs(edge(owner) - before.owner))).toBe(200);
      await expect(plan.getBoundingClientRect().width).toBe(before.width);
      await expect(getComputedStyle(plan).borderInlineEndColor).not.toBe(
        "rgba(0, 0, 0, 0)"
      );
      // Not a line on the first pinned column, only the last.
      await expect(getComputedStyle(company).borderInlineEndWidth).toBe("0px");
      // A pinned cell paints its row's background opaquely.
      const bg = getComputedStyle(company).backgroundColor;
      await expect(bg).not.toBe("rgba(0, 0, 0, 0)");
      await expect(bg.includes("/ 0.") || bg.startsWith("rgba")).toBe(false);
      scroller.scrollLeft = 0;
      scroller.dispatchEvent(new Event("scroll"));
    }
  },
};

/**
 * A pinned cell paints its row's fill opaquely, so it has to match the fill
 * around it: the muted footer band, and the muted rows of `variant="card"`.
 * Both used to paint the page color, an opaque block in a muted band.
 */
export const PinnedInFooterAndCard: Story = {
  render: () => (
    <div className="flex w-80 flex-col gap-6">
      <Table data-testid="plain">
        <TableBody>
          <TableRow>
            <TableCell pinned>Body</TableCell>
            <TableCell>Value</TableCell>
          </TableRow>
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell pinned>Footer</TableCell>
            <TableCell>Total</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
      <Table variant="card">
        <TableBody>
          <TableRow>
            <TableCell pinned>Card</TableCell>
            <TableCell>Value</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const fill = (text: string) => {
      const cell = [...canvasElement.querySelectorAll("td")].find(
        (td) => td.textContent === text
      ) as HTMLElement;
      return getComputedStyle(cell).backgroundColor;
    };
    const body = fill("Body");
    await expect(fill("Footer")).not.toBe(body);
    await expect(fill("Card")).not.toBe(body);
    for (const color of [fill("Footer"), fill("Card")]) {
      // Opaque, so the cells scrolling under it never show through.
      // biome-ignore lint/performance/noAwaitInLoops: two cells
      await expect(color.includes("/ 0.") || color.startsWith("rgba")).toBe(
        false
      );
    }
  },
};
