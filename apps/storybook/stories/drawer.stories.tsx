import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import { Checkbox } from "@keystoneui/react/checkbox";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@keystoneui/react/drawer";
import { useMediaQuery } from "@keystoneui/react/hooks";
import { Input } from "@keystoneui/react/input";
import { Label } from "@keystoneui/react/label";
import {
  Modal,
  ModalContent,
  ModalDescription,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
} from "@keystoneui/react/modal";
import { RadioGroup, RadioGroupItem } from "@keystoneui/react/radio-group";
import { Separator } from "@keystoneui/react/separator";
import {
  Stepper,
  StepperContent,
  StepperStep,
  useStepper,
} from "@keystoneui/react/stepper";
import { Switch } from "@keystoneui/react/switch";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  Funnel as FilterIcon,
  LayoutGrid,
  Search,
} from "lucide-react";
import * as React from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";

const meta = {
  title: "Components/Drawer",
  component: Drawer,
  parameters: {
    docs: {
      description: {
        component: `
A drawer component built on top of [Base UI Drawer](https://base-ui.com/react/components/drawer). Drawers slide in from any edge of the screen and are ideal for mobile-friendly interactions, forms, and supplementary content.

\`\`\`tsx
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@keystoneui/react/drawer";

<Drawer>
  <DrawerTrigger render={<Button variant="outline" />}>
    Open Drawer
  </DrawerTrigger>
  <DrawerContent>
    <DrawerHeader>
      <DrawerTitle>Title</DrawerTitle>
      <DrawerDescription>Description text.</DrawerDescription>
    </DrawerHeader>
    <DrawerFooter>
      <DrawerClose render={<Button variant="outline" />}>
        Cancel
      </DrawerClose>
      <Button>Submit</Button>
    </DrawerFooter>
  </DrawerContent>
</Drawer>
\`\`\`

## Features

- Slides in from bottom, top, left, or right
- Swipe-to-dismiss gesture support
- Accessible overlay with backdrop
- Composable header, footer, title, and description
- Mobile-friendly interaction patterns
- Snap point support for bottom sheets

## API Reference

See the [Base UI Drawer documentation](https://base-ui.com/react/components/drawer) for the full API reference.
`,
      },
    },
  },
  subcomponents: {
    DrawerTrigger,
    DrawerContent,
    DrawerHeader,
    DrawerFooter,
    DrawerTitle,
    DrawerDescription,
    DrawerClose,
  },
} satisfies Meta<typeof Drawer>;

export default meta;
type Story = StoryObj<typeof Drawer>;

// =============================================================================
// Default
// =============================================================================
export const Default: Story = {
  render: () => (
    <Drawer>
      <DrawerTrigger render={<Button variant="outline" />}>
        Open Drawer
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-sm">
          <DrawerHeader>
            <DrawerTitle>Are you absolutely sure?</DrawerTitle>
            <DrawerDescription>
              This action cannot be undone. This will permanently delete your
              account and remove your data from our servers.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <DrawerClose render={<Button variant="outline" />}>
              Cancel
            </DrawerClose>
            <Button>Submit</Button>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole("button", { name: /open drawer/i });

    await userEvent.click(trigger);
    await new Promise((r) => setTimeout(r, 500));

    await expect(
      document.querySelector("[data-slot='drawer-title']")
    ).toBeInTheDocument();
  },
};

// =============================================================================
// Scrollable Content
// =============================================================================
export const ScrollableContent: Story = {
  render: () => (
    <Drawer swipeDirection="right">
      <DrawerTrigger render={<Button variant="outline" />}>
        Scrollable Content
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Terms of Service</DrawerTitle>
          <DrawerDescription>
            Please review the following terms carefully.
          </DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          {Array.from({ length: 10 }).map((_, index) => (
            <p className="mb-4 leading-normal" key={index}>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
              eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut
              enim ad minim veniam, quis nostrud exercitation ullamco laboris
              nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in
              reprehenderit in voluptate velit esse cillum dolore eu fugiat
              nulla pariatur. Excepteur sint occaecat cupidatat non proident,
              sunt in culpa qui officia deserunt mollit anim id est laborum.
            </p>
          ))}
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline" />}>
            Decline
          </DrawerClose>
          <Button>Accept</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "A right-side drawer with scrollable content. `DrawerBody` scrolls while `DrawerHeader` and `DrawerFooter` stay pinned.",
      },
    },
  },
};

// =============================================================================
// Sides
// =============================================================================
const DRAWER_SIDES = [
  { swipeDirection: "up", label: "Top" },
  { swipeDirection: "right", label: "Right" },
  { swipeDirection: "down", label: "Bottom" },
  { swipeDirection: "left", label: "Left" },
] as const;

export const Sides: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {DRAWER_SIDES.map((side) => (
        <Drawer key={side.swipeDirection} swipeDirection={side.swipeDirection}>
          <DrawerTrigger render={<Button variant="outline" />}>
            {side.label}
          </DrawerTrigger>
          <DrawerContent className="data-[swipe-direction=down]:max-h-[50dvh] data-[swipe-direction=up]:max-h-[50dvh]">
            <DrawerHeader>
              <DrawerTitle>Drawer from {side.label.toLowerCase()}</DrawerTitle>
              <DrawerDescription>
                This drawer slides in from the {side.label.toLowerCase()} of the
                screen.
              </DrawerDescription>
            </DrawerHeader>
            <DrawerBody>
              {Array.from({ length: 6 }).map((_, index) => (
                <p className="mb-4 leading-normal" key={index}>
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed
                  do eiusmod tempor incididunt ut labore et dolore magna aliqua.
                  Ut enim ad minim veniam, quis nostrud exercitation ullamco
                  laboris nisi ut aliquip ex ea commodo consequat.
                </p>
              ))}
            </DrawerBody>
            <DrawerFooter>
              <DrawerClose render={<Button variant="outline" />}>
                Cancel
              </DrawerClose>
              <Button>Submit</Button>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ))}
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "Use the `swipeDirection` prop to control which side the drawer slides in from. Available options are `up` (top), `right`, `down` (bottom, default), and `left`.",
      },
    },
  },
};

// =============================================================================
// Nested
// =============================================================================
const SOUNDS = ["Chime", "Pulse", "Bamboo", "None"];

function NestedDrawerDemo() {
  const [sound, setSound] = React.useState("Chime");
  const [picking, setPicking] = React.useState(false);

  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="outline" />}>
        Notifications
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-sm">
          <DrawerHeader>
            <DrawerTitle>Notifications</DrawerTitle>
            <DrawerDescription>How new activity reaches you.</DrawerDescription>
          </DrawerHeader>
          <Drawer onOpenChange={setPicking} open={picking}>
            <DrawerTrigger className="flex h-12 w-full cursor-pointer items-center justify-between px-4 text-sm">
              <span className="font-medium">Sound</span>
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                {sound}
                <ChevronRight className="size-4" />
              </span>
            </DrawerTrigger>
            <DrawerContent>
              <div className="mx-auto w-full max-w-sm pb-4">
                <DrawerHeader>
                  <DrawerTitle>Sound</DrawerTitle>
                </DrawerHeader>
                <RadioGroup
                  className="gap-0"
                  onValueChange={(value) => {
                    setSound(value as string);
                    setPicking(false);
                  }}
                  value={sound}
                >
                  {SOUNDS.map((option) => (
                    // biome-ignore lint/a11y/noLabelWithoutControl: control is inside label
                    <label
                      className="flex h-12 cursor-pointer items-center gap-3 px-4 text-sm"
                      key={option}
                    >
                      <RadioGroupItem value={option} />
                      {option}
                    </label>
                  ))}
                </RadioGroup>
              </div>
            </DrawerContent>
          </Drawer>
          <DrawerFooter>
            <DrawerClose render={<Button />}>Done</DrawerClose>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export const Nested: Story = {
  render: () => <NestedDrawerDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "A drawer rendered inside another one nests. The drawer behind steps back — narrower, and peeking out above the front one at the front one's height — and swiping the front one down eases it back.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: /^Notifications$/ })
    );
    await new Promise((r) => setTimeout(r, 500));

    const sheets = () =>
      document.querySelectorAll<HTMLElement>("[data-slot='drawer-content']");
    const back = sheets()[0];
    await userEvent.click(within(back).getByRole("button", { name: /Sound/ }));
    await new Promise((r) => setTimeout(r, 700));

    // The one behind knows it is stacked, and has stepped back.
    await expect(back).toHaveAttribute("data-nested-drawer-open");
    const stacked = new DOMMatrix(getComputedStyle(back).transform);
    await expect(stacked.a).toBeLessThan(1);
    await expect(stacked.f).toBeLessThan(0);

    // Picking closes the front one; the back one returns to full size.
    const front = sheets()[1];
    await userEvent.click(within(front).getByText("Pulse"));
    await new Promise((r) => setTimeout(r, 900));
    await expect(back).not.toHaveAttribute("data-nested-drawer-open");
    await expect(new DOMMatrix(getComputedStyle(back).transform).a).toBe(1);
    await expect(
      within(back).getByRole("button", { name: /Sound/ })
    ).toHaveTextContent("Pulse");
  },
};

// =============================================================================
// Drill-Down Filter
// =============================================================================
const DATE_RANGES = [
  { label: "Today", value: "today" },
  { label: "Last 7 days", value: "7d" },
  { label: "Last 30 days", value: "30d" },
  { label: "Last 90 days", value: "90d" },
  { label: "All time", value: "all" },
];

const CURRENCIES = [
  { label: "Bitcoin", symbol: "BTC" },
  { label: "Ethereum", symbol: "ETH" },
  { label: "Solana", symbol: "SOL" },
  { label: "Tether", symbol: "USDT" },
  { label: "USD Coin", symbol: "USDC" },
  { label: "Ripple", symbol: "XRP" },
];

const TRANSACTION_TYPES = [
  { label: "All Transactions", value: "all" },
  { label: "Deposits", value: "deposits" },
  { label: "Withdrawals", value: "withdrawals" },
  { label: "Swaps", value: "swaps" },
];

const FILTER_CATEGORIES = [
  { label: "Date", step: 1 },
  { label: "Currency", step: 2 },
  { label: "Transaction Type", step: 3 },
];

function FilterMenu() {
  const { goTo } = useStepper();
  return (
    <div className="divide-y divide-border-muted">
      {FILTER_CATEGORIES.map((cat) => (
        <button
          className="flex h-12 w-full cursor-pointer items-center justify-between px-4 active:text-muted-foreground"
          key={cat.step}
          onClick={() => goTo(cat.step)}
        >
          <span className="font-medium text-sm">{cat.label}</span>
          <ChevronRight className="size-4 text-muted-foreground" />
        </button>
      ))}
    </div>
  );
}

function FilterSubHeader({ title }: { title: string }) {
  const { goTo } = useStepper();
  return (
    <DrawerHeader>
      <div className="flex items-center gap-2">
        <Button
          className="-ml-1"
          onClick={() => goTo(0)}
          size="icon-xs"
          variant="ghost"
        >
          <ArrowLeft className="size-4" />
          <span className="sr-only">Back</span>
        </Button>
        <DrawerTitle>{title}</DrawerTitle>
      </div>
    </DrawerHeader>
  );
}

function FilterDrawerDemo() {
  const [step, setStep] = React.useState(0);
  const [open, setOpen] = React.useState(false);

  // Filter state
  const [dateRange, setDateRange] = React.useState("7d");
  const [currencies, setCurrencies] = React.useState<string[]>(["BTC", "ETH"]);
  const [txType, setTxType] = React.useState("all");
  const [applied, setApplied] = React.useState(false);

  const toggleCurrency = (symbol: string) => {
    setCurrencies((prev) =>
      prev.includes(symbol)
        ? prev.filter((c) => c !== symbol)
        : [...prev, symbol]
    );
  };

  const handleApply = () => {
    setApplied(true);
    setOpen(false);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <Drawer
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) {
            setStep(0);
          }
        }}
        open={open}
      >
        <DrawerTrigger render={<Button variant="outline" />}>
          <FilterIcon className="size-4" />
          Filters
        </DrawerTrigger>
        <DrawerContent>
          <div className="mx-auto w-full max-w-sm">
            <Stepper onValueChange={setStep} value={step}>
              <StepperContent>
                {/* Step 0: Filter Menu */}
                <StepperStep>
                  <DrawerHeader>
                    <DrawerTitle className="text-center">Filter</DrawerTitle>
                  </DrawerHeader>
                  <FilterMenu />
                  <DrawerFooter>
                    <Button className="w-full" onClick={handleApply}>
                      Filter
                    </Button>
                  </DrawerFooter>
                </StepperStep>

                {/* Step 1: Date Range */}
                <StepperStep>
                  <FilterSubHeader title="Date" />
                  <div className="pb-4">
                    <RadioGroup
                      className="gap-0 divide-y divide-border-muted"
                      onValueChange={(value) => value && setDateRange(value)}
                      value={dateRange}
                    >
                      {DATE_RANGES.map((range) => (
                        <label
                          className="flex h-12 cursor-pointer items-center gap-3 px-4"
                          key={range.value}
                        >
                          <RadioGroupItem value={range.value} />
                          <span className="text-sm">{range.label}</span>
                        </label>
                      ))}
                    </RadioGroup>
                  </div>
                </StepperStep>

                {/* Step 2: Currency */}
                <StepperStep>
                  <FilterSubHeader title="Currency" />
                  <div className="pb-4">
                    <div className="mb-2 flex items-center justify-between px-4">
                      <span className="text-muted-foreground text-xs">
                        {currencies.length} selected
                      </span>
                    </div>
                    <div className="divide-y divide-border-muted">
                      {CURRENCIES.map((currency) => (
                        <label
                          className="flex h-12 cursor-pointer items-center gap-3 px-4"
                          key={currency.symbol}
                        >
                          <Checkbox
                            checked={currencies.includes(currency.symbol)}
                            onCheckedChange={() =>
                              toggleCurrency(currency.symbol)
                            }
                          />
                          <div className="flex items-center gap-2 text-sm">
                            <span className="w-10 font-mono text-muted-foreground text-xs">
                              {currency.symbol}
                            </span>
                            <span>{currency.label}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                </StepperStep>

                {/* Step 3: Transaction Type */}
                <StepperStep>
                  <FilterSubHeader title="Transaction Type" />
                  <div className="pb-4">
                    <RadioGroup
                      className="gap-0 divide-y divide-border-muted"
                      onValueChange={(value) => value && setTxType(value)}
                      value={txType}
                    >
                      {TRANSACTION_TYPES.map((type) => (
                        <label
                          className="flex h-12 cursor-pointer items-center gap-3 px-4"
                          key={type.value}
                        >
                          <RadioGroupItem value={type.value} />
                          <span className="text-sm">{type.label}</span>
                        </label>
                      ))}
                    </RadioGroup>
                  </div>
                </StepperStep>
              </StepperContent>
            </Stepper>
          </div>
        </DrawerContent>
      </Drawer>
      {applied && (
        <p className="text-muted-foreground text-sm">
          Applied: {dateRange} &middot; {currencies.join(", ")} &middot;{" "}
          {txType}
        </p>
      )}
    </div>
  );
}

export const DrillDownFilter: Story = {
  name: "Drill-Down Filter",
  render: () => <FilterDrawerDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "A drill-down filter drawer using the `Stepper` component for non-linear navigation. The main menu lists filter categories (Date, Currency, Transaction Type) — tap one to drill into its options, then use the back arrow to return. Uses `goTo()` from `useStepper()` for hub-and-spoke navigation instead of sequential steps.",
      },
    },
  },
};

// =============================================================================
// Sort By
// =============================================================================
const SORT_OPTIONS = [
  { label: "Newest", value: "newest" },
  { label: "Oldest", value: "oldest" },
  { label: "Price: High to Low", value: "price-desc" },
  { label: "Price: Low to High", value: "price-asc" },
];

function SortByDrawerDemo() {
  const [selected, setSelected] = React.useState("newest");

  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="outline" />}>
        <ArrowUpDown className="size-4" />
        Sort By
      </DrawerTrigger>
      <DrawerContent>
        <div className="mx-auto w-full max-w-sm">
          <DrawerHeader>
            <DrawerTitle className="text-center">Sort By</DrawerTitle>
          </DrawerHeader>
          <div className="divide-y divide-border-muted">
            {SORT_OPTIONS.map((option) => {
              const isSelected = selected === option.value;
              return (
                <button
                  className={`flex h-12 w-full cursor-pointer items-center justify-between px-4 active:text-muted-foreground ${
                    isSelected
                      ? "font-medium text-primary"
                      : "text-muted-foreground"
                  }`}
                  key={option.value}
                  onClick={() => setSelected(option.value)}
                >
                  <span className="text-sm">{option.label}</span>
                  {isSelected && <Check className="size-4 text-primary" />}
                </button>
              );
            })}
          </div>
          <div className="p-4" />
        </div>
      </DrawerContent>
    </Drawer>
  );
}

export const SortBy: Story = {
  name: "Sort By",
  render: () => <SortByDrawerDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "A simple single-level sort drawer. Tapping an option selects it immediately with a checkmark indicator. No stepper or sub-navigation needed — ideal for quick single-select lists.",
      },
    },
  },
};

// =============================================================================
// Complex Filter (Drill-Down with Icons)
// =============================================================================
const GAME_PROVIDERS = [
  "1spin4win",
  "Apparat Gaming",
  "BGaming",
  "Betsoft Gaming",
  "Booming Games",
  "Clawbuster",
  "Evolution",
  "Evoplay Entertainment",
  "Hacksaw Gaming",
  "NetEnt",
  "Nolimit City",
  "Pragmatic Play",
  "Push Gaming",
  "Red Tiger",
  "Relax Gaming",
];

const COMPLEX_SORT_OPTIONS = [
  { label: "A-Z", value: "az" },
  { label: "Novelty", value: "novelty" },
  { label: "Popularity", value: "popularity" },
];

function ComplexFilterSubHeader({ title }: { title: string }) {
  const { goTo } = useStepper();
  return (
    <DrawerHeader>
      <div className="flex items-center gap-2">
        <Button
          className="-ml-1"
          onClick={() => goTo(0)}
          size="icon-xs"
          variant="ghost"
        >
          <ArrowLeft className="size-4" />
          <span className="sr-only">Back</span>
        </Button>
        <DrawerTitle>{title}</DrawerTitle>
      </div>
    </DrawerHeader>
  );
}

function ComplexFilterMenu({
  sortValue,
  showBlocked,
  onToggleBlocked,
}: {
  sortValue: string;
  showBlocked: boolean;
  onToggleBlocked: () => void;
}) {
  const { goTo } = useStepper();
  const sortLabel =
    COMPLEX_SORT_OPTIONS.find((o) => o.value === sortValue)?.label ?? sortValue;

  return (
    <div className="divide-y divide-border-muted">
      <button
        className="flex h-12 w-full cursor-pointer items-center gap-3 px-4 active:text-muted-foreground"
        onClick={() => goTo(1)}
      >
        <LayoutGrid className="size-4 shrink-0 text-muted-foreground" />
        <span className="flex-1 text-left font-medium text-sm">Providers</span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </button>
      <button
        className="flex h-12 w-full cursor-pointer items-center gap-3 px-4 active:text-muted-foreground"
        onClick={() => goTo(2)}
      >
        <ArrowUpDown className="size-4 shrink-0 text-muted-foreground" />
        <span className="flex-1 text-left font-medium text-sm">Sort By</span>
        <span className="mr-1 text-muted-foreground text-xs">{sortLabel}</span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      </button>
      <div className="flex h-12 items-center gap-3 px-4">
        {showBlocked ? (
          <Eye className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          <EyeOff className="size-4 shrink-0 text-muted-foreground" />
        )}
        <span className="flex-1 font-medium text-sm">Show Blocked</span>
        <Switch checked={showBlocked} onCheckedChange={onToggleBlocked} />
      </div>
    </div>
  );
}

function ComplexFilterDrawerDemo() {
  const [step, setStep] = React.useState(0);
  const [open, setOpen] = React.useState(false);

  // State
  const [selectedProviders, setSelectedProviders] = React.useState<string[]>([
    "BGaming",
    "Evolution",
    "Pragmatic Play",
  ]);
  const [sortValue, setSortValue] = React.useState("novelty");
  const [showBlocked, setShowBlocked] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [applied, setApplied] = React.useState(false);

  const toggleProvider = (name: string) => {
    setSelectedProviders((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  };

  const filteredProviders = GAME_PROVIDERS.filter((p) =>
    p.toLowerCase().includes(search.toLowerCase())
  );

  const handleApply = () => {
    setApplied(true);
    setOpen(false);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <Drawer
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) {
            setStep(0);
            setSearch("");
          }
        }}
        open={open}
      >
        <DrawerTrigger render={<Button variant="outline" />}>
          <FilterIcon className="size-4" />
          Filters
        </DrawerTrigger>
        <DrawerContent>
          <div className="mx-auto w-full max-w-sm">
            <Stepper onValueChange={setStep} value={step}>
              <StepperContent>
                {/* Step 0: Menu */}
                <StepperStep>
                  <DrawerHeader>
                    <DrawerTitle className="text-center">Filters</DrawerTitle>
                  </DrawerHeader>
                  <ComplexFilterMenu
                    onToggleBlocked={() => setShowBlocked((prev) => !prev)}
                    showBlocked={showBlocked}
                    sortValue={sortValue}
                  />
                  <DrawerFooter>
                    <Button className="w-full" onClick={handleApply}>
                      Apply
                    </Button>
                  </DrawerFooter>
                </StepperStep>

                {/* Step 1: Providers */}
                <StepperStep>
                  <ComplexFilterSubHeader title="Providers" />
                  <div className="px-4 pb-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        className="pl-9"
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search..."
                        value={search}
                      />
                    </div>
                  </div>
                  <div className="no-scrollbar max-h-[50dvh] overflow-y-auto">
                    <div className="divide-y divide-border-muted">
                      {filteredProviders.map((provider) => (
                        <label
                          className="flex h-12 cursor-pointer items-center gap-3 px-4"
                          key={provider}
                        >
                          <Checkbox
                            checked={selectedProviders.includes(provider)}
                            onCheckedChange={() => toggleProvider(provider)}
                          />
                          <span className="text-sm">{provider}</span>
                        </label>
                      ))}
                      {filteredProviders.length === 0 && (
                        <div className="flex h-12 items-center px-4 text-muted-foreground text-sm">
                          No providers found.
                        </div>
                      )}
                    </div>
                  </div>
                  <DrawerFooter>
                    <Button className="w-full" onClick={handleApply}>
                      Apply
                    </Button>
                  </DrawerFooter>
                </StepperStep>

                {/* Step 2: Sort By */}
                <StepperStep>
                  <ComplexFilterSubHeader title="Sort By" />
                  <div className="divide-y divide-border-muted">
                    {COMPLEX_SORT_OPTIONS.map((option) => {
                      const isSelected = sortValue === option.value;
                      return (
                        <button
                          className={`flex h-12 w-full cursor-pointer items-center justify-between px-4 active:text-muted-foreground ${
                            isSelected
                              ? "font-medium text-primary"
                              : "text-muted-foreground"
                          }`}
                          key={option.value}
                          onClick={() => setSortValue(option.value)}
                        >
                          <span className="text-sm">{option.label}</span>
                          {isSelected && (
                            <Check className="size-4 text-primary" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <DrawerFooter>
                    <Button className="w-full" onClick={handleApply}>
                      Apply
                    </Button>
                  </DrawerFooter>
                </StepperStep>
              </StepperContent>
            </Stepper>
          </div>
        </DrawerContent>
      </Drawer>
      {applied && (
        <p className="text-muted-foreground text-sm">
          Applied: {selectedProviders.length} providers &middot; {sortValue}{" "}
          &middot; {showBlocked ? "showing blocked" : "hiding blocked"}
        </p>
      )}
    </div>
  );
}

export const ComplexFilter: Story = {
  name: "Complex Filter",
  render: () => <ComplexFilterDrawerDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "A realistic filter drawer combining multiple patterns: menu items with left icons, a searchable scrollable checkbox list (Providers), a checkmark-based single-select (Sort By), and an inline toggle (Show Blocked). Demonstrates icons, search filtering, overflow scrolling, and mixed control types within a single drill-down drawer.",
      },
    },
  },
};

// =============================================================================
// Providers (Scrollable with Search)
// =============================================================================
const ALL_PROVIDERS = [
  "1spin4win",
  "Apparat Gaming",
  "BGaming",
  "Betsoft Gaming",
  "Booming Games",
  "Clawbuster",
  "Evolution",
  "Evoplay Entertainment",
  "Hacksaw Gaming",
  "NetEnt",
  "Nolimit City",
  "Pragmatic Play",
  "Push Gaming",
  "Red Tiger",
  "Relax Gaming",
  "Spribe",
  "Thunderkick",
  "Wazdan",
  "Yggdrasil",
];

function ProvidersDrawerDemo() {
  const [open, setOpen] = React.useState(false);
  const [selected, setSelected] = React.useState<string[]>([
    "BGaming",
    "Evolution",
  ]);
  const [search, setSearch] = React.useState("");
  const [applied, setApplied] = React.useState(false);

  const toggleProvider = (name: string) => {
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((p) => p !== name) : [...prev, name]
    );
  };

  const filtered = ALL_PROVIDERS.filter((p) =>
    p.toLowerCase().includes(search.toLowerCase())
  );

  const handleApply = () => {
    setApplied(true);
    setOpen(false);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <Drawer
        onOpenChange={(isOpen) => {
          setOpen(isOpen);
          if (!isOpen) {
            setSearch("");
          }
        }}
        open={open}
      >
        <DrawerTrigger render={<Button variant="outline" />}>
          <LayoutGrid className="size-4" />
          Providers
        </DrawerTrigger>
        <DrawerContent>
          <div className="mx-auto w-full max-w-sm">
            <DrawerHeader>
              <DrawerTitle className="text-center">Providers</DrawerTitle>
            </DrawerHeader>
            <div className="px-4 pb-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  className="pl-9"
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search..."
                  value={search}
                />
              </div>
            </div>
            <div className="no-scrollbar max-h-[50dvh] overflow-y-auto">
              <div className="divide-y divide-border-muted">
                {filtered.map((provider) => (
                  <label
                    className="flex h-12 cursor-pointer items-center gap-3 px-4"
                    key={provider}
                  >
                    <Checkbox
                      checked={selected.includes(provider)}
                      onCheckedChange={() => toggleProvider(provider)}
                    />
                    <span className="text-sm">{provider}</span>
                  </label>
                ))}
                {filtered.length === 0 && (
                  <div className="flex h-12 items-center px-4 text-muted-foreground text-sm">
                    No providers found.
                  </div>
                )}
              </div>
            </div>
            <DrawerFooter>
              <Button className="w-full" onClick={handleApply}>
                Apply
              </Button>
            </DrawerFooter>
          </div>
        </DrawerContent>
      </Drawer>
      {applied && (
        <p className="text-muted-foreground text-sm">
          Selected: {selected.join(", ") || "None"}
        </p>
      )}
    </div>
  );
}

export const Providers: Story = {
  name: "Providers",
  render: () => <ProvidersDrawerDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "A single-level scrollable drawer with a search input and a long list of checkboxes. Demonstrates overflow handling, real-time search filtering, and multi-select within a drawer.",
      },
    },
  },
};

// =============================================================================
// Responsive Dialog (Modal on desktop, Drawer on mobile)
// =============================================================================
function ProfileForm({ className }: React.ComponentProps<"form">) {
  return (
    <form className={`grid items-start gap-4 ${className ?? ""}`}>
      <div className="grid gap-2">
        <Label htmlFor="responsive-email">Email</Label>
        <Input
          defaultValue="user@example.com"
          id="responsive-email"
          type="email"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="responsive-username">Username</Label>
        <Input defaultValue="@keystoneui" id="responsive-username" />
      </div>
      <Button type="submit">Save changes</Button>
    </form>
  );
}

function ResponsiveDialogDemo() {
  const [open, setOpen] = React.useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  if (isDesktop) {
    return (
      <Modal onOpenChange={setOpen} open={open}>
        <ModalTrigger render={<Button variant="outline" />}>
          Edit Profile
        </ModalTrigger>
        <ModalContent className="sm:max-w-[425px]">
          <ModalHeader>
            <ModalTitle>Edit profile</ModalTitle>
            <ModalDescription>
              Make changes to your profile here. Click save when you&apos;re
              done.
            </ModalDescription>
          </ModalHeader>
          <ProfileForm />
        </ModalContent>
      </Modal>
    );
  }

  return (
    <Drawer onOpenChange={setOpen} open={open}>
      <DrawerTrigger render={<Button variant="outline" />}>
        Edit Profile
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>Edit profile</DrawerTitle>
          <DrawerDescription>
            Make changes to your profile here. Click save when you&apos;re done.
          </DrawerDescription>
        </DrawerHeader>
        <ProfileForm className="px-4" />
        <DrawerFooter className="pt-2">
          <DrawerClose render={<Button variant="outline" />}>
            Cancel
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

export const ResponsiveDialog: Story = {
  name: "Responsive Dialog",
  render: () => <ResponsiveDialogDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "Combines Modal and Drawer to create a responsive dialog. On desktop (≥768px) it renders as a centered Modal; on mobile it renders as a bottom Drawer. Uses the `useMediaQuery` hook from `@keystoneui/react/hooks` to detect the viewport width.",
      },
    },
  },
};

// =============================================================================
// Floating (inspector / detail panel)
// =============================================================================
interface FloatingCustomer {
  company: string;
  email: string;
  id: string;
  initials: string;
  language: string;
  location: string;
  name: string;
  owner: string;
  phone: string;
  responseTime: string;
  source: string;
  status: "At risk" | "Healthy" | "Paused";
  summary: string;
}

const FLOATING_CUSTOMERS: FloatingCustomer[] = [
  {
    id: "marcus-lind",
    name: "Marcus Lind",
    company: "Polar Banking",
    email: "marcus@polarbanking.fi",
    initials: "ML",
    owner: "Devon Reed",
    status: "At risk",
    source: "Executive expansion motion",
    responseTime: "Slow response",
    phone: "(817) 517-2317",
    location: "Nordics",
    language: "English, Swedish",
    summary:
      "Stakeholders are hesitant to renew until audit exports and multilingual queue governance are stabilized.",
  },
  {
    id: "alia-hassan",
    name: "Alia Hassan",
    company: "Northwind Logistics",
    email: "alia@northwind.co",
    initials: "AH",
    owner: "Priya Patel",
    status: "Healthy",
    source: "Inbound trial",
    responseTime: "Within SLA",
    phone: "(206) 555-0114",
    location: "Pacific Northwest",
    language: "English",
    summary:
      "Recently expanded to a second region. CSAT trending up after the Q1 onboarding revamp.",
  },
  {
    id: "tomas-vega",
    name: "Tomas Vega",
    company: "Ferro Studio",
    email: "tomas@ferrostudio.es",
    initials: "TV",
    owner: "Jordan Liu",
    status: "Paused",
    source: "Reactivation",
    responseTime: "Within SLA",
    phone: "(34) 91 555 0102",
    location: "Iberia",
    language: "English, Spanish",
    summary:
      "Paused billing during a reorg. Champion confirmed expected restart next quarter.",
  },
];

const FLOATING_STATUS_VARIANT: Record<
  FloatingCustomer["status"],
  "error" | "default" | "secondary"
> = {
  "At risk": "error",
  Healthy: "default",
  Paused: "secondary",
};

function FloatingDrawerDemo() {
  const [active, setActive] = React.useState<FloatingCustomer | null>(null);

  return (
    <>
      <div className="flex w-full max-w-md flex-col gap-1 rounded-md border bg-background p-1">
        {FLOATING_CUSTOMERS.map((customer) => (
          <button
            className="flex items-center gap-3 rounded-sm px-2 py-2 text-left transition-colors duration-(--duration-fast) ease-(--ease-ks-out) hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
            key={customer.id}
            onClick={() => setActive(customer)}
            type="button"
          >
            <Avatar size="sm">
              <AvatarFallback>{customer.initials}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate font-medium text-sm">
                {customer.name}
              </span>
              <span className="truncate text-muted-foreground text-xs">
                {customer.company} · {customer.email}
              </span>
            </div>
            <Badge variant={FLOATING_STATUS_VARIANT[customer.status]}>
              {customer.status}
            </Badge>
          </button>
        ))}
      </div>

      <Drawer
        onOpenChange={(open) => {
          if (!open) {
            setActive(null);
          }
        }}
        open={active !== null}
        swipeDirection="right"
      >
        <DrawerContent variant="floating">
          {active && (
            <>
              <div className="flex items-center gap-3 border-b p-4">
                <Avatar size="lg">
                  <AvatarFallback>{active.initials}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <DrawerTitle className="truncate">{active.name}</DrawerTitle>
                  <span className="truncate text-muted-foreground text-xs">
                    {active.company} · {active.email}
                  </span>
                </div>
                <Button size="sm" variant="outline">
                  <ExternalLink className="size-3.5" />
                  Visit site
                </Button>
              </div>

              <DrawerBody className="flex flex-col gap-5 py-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">Owner · {active.owner}</Badge>
                  <Badge variant={FLOATING_STATUS_VARIANT[active.status]}>
                    {active.status}
                  </Badge>
                  <Badge variant="secondary">{active.responseTime}</Badge>
                </div>

                <p className="text-muted-foreground text-sm leading-relaxed">
                  {active.summary}
                </p>

                <Separator />

                <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground text-xs">Source</dt>
                    <dd>{active.source}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground text-xs">Phone</dt>
                    <dd>{active.phone}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground text-xs">Location</dt>
                    <dd>{active.location}</dd>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    <dt className="text-muted-foreground text-xs">Language</dt>
                    <dd>{active.language}</dd>
                  </div>
                </dl>
              </DrawerBody>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </>
  );
}

export const Floating: Story = {
  render: () => <FloatingDrawerDemo />,
  parameters: {
    docs: {
      description: {
        story:
          "The `floating` variant detaches the drawer from the viewport edge on `md+` breakpoints — small inset on the outer side + top + bottom, all four corners rounded, soft shadow, and a slightly wider default. Use it for inspector / detail panels where the user benefits from glancing back at the underlying list. Only applies to `left` and `right` directions; mobile and top/bottom drawers stay flush.",
      },
    },
  },
};

// =============================================================================
// Floating vs Flush (visual comparison)
// =============================================================================
function FlushVsFloatingTriggers() {
  return (
    <div className="flex flex-wrap gap-2">
      <Drawer swipeDirection="right">
        <DrawerTrigger render={<Button variant="outline" />}>
          Right · flush (default)
        </DrawerTrigger>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Flush drawer</DrawerTitle>
            <DrawerDescription>
              Slides to the viewport edge. Only the inner two corners are
              rounded; no shadow.
            </DrawerDescription>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>

      <Drawer swipeDirection="right">
        <DrawerTrigger render={<Button variant="outline" />}>
          Right · floating
        </DrawerTrigger>
        <DrawerContent variant="floating">
          <DrawerHeader>
            <DrawerTitle>Floating drawer</DrawerTitle>
            <DrawerDescription>
              Detached from the viewport edge with shadow, all four corners
              rounded, and a slightly wider default. Only at md+ — mobile stays
              flush.
            </DrawerDescription>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>

      <Drawer swipeDirection="left">
        <DrawerTrigger render={<Button variant="outline" />}>
          Left · floating
        </DrawerTrigger>
        <DrawerContent variant="floating">
          <DrawerHeader>
            <DrawerTitle>Floating left</DrawerTitle>
            <DrawerDescription>Mirrored on the left side.</DrawerDescription>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

export const FloatingVsFlush: Story = {
  name: "Floating vs Flush",
  render: () => <FlushVsFloatingTriggers />,
  parameters: {
    docs: {
      description: {
        story:
          "Side-by-side comparison of the `flush` (default) and `floating` variants. Useful for visual regression — open each and compare the corner treatment, inset, and shadow.",
      },
    },
  },
};

// =============================================================================
// Overlay (overlayClassName)
// =============================================================================
/** Alpha of a computed `background-color`, in either `rgba()` or `oklab()` form. */
function backgroundAlpha(el: Element) {
  const color = getComputedStyle(el).backgroundColor;
  const match = color.match(/[/,]\s*([\d.]+)\s*\)$/);
  return match ? Number(match[1]) : 1;
}

export const Overlay: Story = {
  render: () => (
    <div className="flex gap-2">
      <Drawer>
        <DrawerTrigger render={<Button variant="outline" />}>
          Lighter overlay
        </DrawerTrigger>
        <DrawerContent overlayClassName="bg-black/20">
          <DrawerHeader>
            <DrawerTitle>Lighter overlay</DrawerTitle>
            <DrawerDescription>
              The page behind stays visible through a 20% tint.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <DrawerClose render={<Button variant="outline" />}>
              Close
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
      <Drawer>
        <DrawerTrigger render={<Button variant="outline" />}>
          Hidden overlay
        </DrawerTrigger>
        <DrawerContent overlayClassName="hidden">
          <DrawerHeader>
            <DrawerTitle>Hidden overlay</DrawerTitle>
            <DrawerDescription>
              No tint, but the page behind is still inert until the drawer
              closes.
            </DrawerDescription>
          </DrawerHeader>
          <DrawerFooter>
            <DrawerClose render={<Button variant="outline" />}>
              Close
            </DrawerClose>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    // Open one instance and return its own portal and overlay, read only
    // once the enter animations have finished. Nothing in a `waitFor`
    // touches the DOM.
    const open = async (title: string) => {
      await userEvent.click(canvas.getByRole("button", { name: title }));
      const popup = await body.findByRole("dialog", { name: title });
      const portal = popup.closest<HTMLElement>("[data-slot='drawer-portal']");
      const overlay = portal?.querySelector<HTMLElement>(
        "[data-slot='drawer-overlay']"
      );
      if (!(portal && overlay)) {
        throw new Error(`no portal or overlay for "${title}"`);
      }
      await waitFor(() => {
        for (const el of [popup, overlay]) {
          expect(el).toHaveAttribute("data-open");
          expect(el).not.toHaveAttribute("data-starting-style");
        }
      });
      await Promise.all(
        [popup, overlay].flatMap((el) =>
          el.getAnimations().map((a) => a.finished)
        )
      );
      return { portal, overlay };
    };
    const dismiss = async () => {
      await userEvent.keyboard("{Escape}");
    };
    const unmounted = (portal: HTMLElement) =>
      waitFor(() => expect(portal.isConnected).toBe(false), {
        timeout: 5000,
      });

    const lighter = await open("Lighter overlay");
    await expect(getComputedStyle(lighter.overlay).display).toBe("block");
    await expect(backgroundAlpha(lighter.overlay)).toBeCloseTo(0.2, 2);
    await dismiss();
    await unmounted(lighter.portal);

    const hidden = await open("Hidden overlay");
    await expect(getComputedStyle(hidden.overlay).display).toBe("none");
    await dismiss();
    await unmounted(hidden.portal);
  },
  parameters: {
    docs: {
      description: {
        story:
          "`overlayClassName` styles the built-in overlay: `bg-black/20` lightens it, `hidden` removes it from view. Hiding it is visual only: the drawer still blocks the page behind it. The root's `modal` prop controls focus trapping and document scroll locking.",
      },
    },
  },
};

// ---------------------------------------------------------------------------
// Non-modal
// ---------------------------------------------------------------------------

const NonModalFixture = () => {
  const [count, setCount] = React.useState(0);
  return (
    <div className="flex items-center gap-2">
      <Button onClick={() => setCount((n) => n + 1)} variant="outline">
        Page button
      </Button>
      <span data-testid="page-count">{count}</span>
      <Drawer disablePointerDismissal modal={false} swipeDirection="right">
        <DrawerTrigger render={<Button variant="outline" />}>
          Open side panel
        </DrawerTrigger>
        <DrawerContent overlayClassName="hidden">
          <DrawerHeader>
            <DrawerTitle>Side panel</DrawerTitle>
            <DrawerDescription>
              The page stays usable beside it.
            </DrawerDescription>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>
      <Drawer swipeDirection="right">
        <DrawerTrigger render={<Button variant="outline" />}>
          Open modal panel
        </DrawerTrigger>
        <DrawerContent overlayClassName="hidden">
          <DrawerHeader>
            <DrawerTitle>Modal panel</DrawerTitle>
            <DrawerDescription>The page waits behind it.</DrawerDescription>
          </DrawerHeader>
        </DrawerContent>
      </Drawer>
    </div>
  );
};

/**
 * `modal={false}` with the overlay hidden: the page beside the drawer takes
 * clicks, and with `disablePointerDismissal` the drawer stays open.
 */
export const NonModal: Story = {
  render: () => <NonModalFixture />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(canvasElement.ownerDocument.body);
    await userEvent.click(canvas.getByText("Open side panel"));
    const popup = (await body.findByText("Side panel")).closest<HTMLElement>(
      "[role=dialog]"
    ) as HTMLElement;
    await waitFor(() =>
      expect(popup).not.toHaveAttribute("data-starting-style")
    );
    await Promise.all(popup.getAnimations().map((a) => a.finished));

    const pageButton = canvas.getByText("Page button");
    const box = pageButton.getBoundingClientRect();
    const hit = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2
    );
    // Nothing of the drawer sits over the page.
    await expect(pageButton.contains(hit)).toBe(true);
    await userEvent.click(pageButton);
    await expect(canvas.getByTestId("page-count")).toHaveTextContent("1");
    await expect(popup).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(popup.isConnected).toBe(false), {
      timeout: 5000,
    });

    // A modal drawer with the overlay hidden still blocks the page.
    await userEvent.click(canvas.getByText("Open modal panel"));
    const modal = (await body.findByText("Modal panel")).closest<HTMLElement>(
      "[role=dialog]"
    ) as HTMLElement;
    await waitFor(() =>
      expect(modal).not.toHaveAttribute("data-starting-style")
    );
    await Promise.all(modal.getAnimations().map((a) => a.finished));
    const blocked = document.elementFromPoint(
      box.left + box.width / 2,
      box.top + box.height / 2
    );
    await expect(pageButton.contains(blocked)).toBe(false);
    await userEvent.keyboard("{Escape}");
  },
};

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

const TEST_ONLY: Story["tags"] = ["!dev", "!autodocs"];

/** Vitest's browser commands; absent when Storybook itself runs the play. */
interface RealCommands {
  emulateReducedMotion: (reduce: boolean) => Promise<void>;
}
const realCommands = () =>
  (globalThis as { __realCommands?: RealCommands }).__realCommands;

/**
 * Under reduced motion the drawer fades in and out where it rests instead
 * of sliding from the edge: the fade is opacity only, over
 * `--duration-fade`, and closing still unmounts it.
 */
export const ReducedMotionFadesInPlace: Story = {
  tags: TEST_ONLY,
  render: Default.render,
  play: async ({ canvasElement }) => {
    const commands = realCommands();
    if (!commands) {
      return;
    }
    const started: string[] = [];
    const record = (event: TransitionEvent) => {
      if ((event.target as HTMLElement).dataset?.slot === "drawer-content") {
        started.push(event.propertyName);
      }
    };
    document.addEventListener("transitionrun", record, true);
    await commands.emulateReducedMotion(true);
    try {
      within(canvasElement)
        .getByRole("button", { name: /open drawer/i })
        .click();
      const content = await waitFor(() => {
        const found = document.querySelector<HTMLElement>(
          "[data-slot='drawer-content']"
        );
        if (!found) {
          throw new Error("no drawer yet");
        }
        return found;
      });
      const style = getComputedStyle(content);
      await expect(style.transitionProperty).toBe("opacity");
      await expect(style.transitionDuration).toBe("0.125s");
      await waitFor(() => expect(started).toContain("opacity"));

      within(content)
        .getByRole("button", { name: /^cancel$/i })
        .click();
      await waitFor(() => expect(content.isConnected).toBe(false), {
        timeout: 2000,
      });
      await expect([...new Set(started)]).toEqual(["opacity"]);
    } finally {
      document.removeEventListener("transitionrun", record, true);
      await commands.emulateReducedMotion(false);
    }
  },
};
