"use client";

import { Badge } from "@keystoneui/react/badge";
import { Button } from "@keystoneui/react/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@keystoneui/react/card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@keystoneui/react/item";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@keystoneui/react/slider";
import { Switch } from "@keystoneui/react/switch";
import { Table, TableBody, TableCell, TableRow } from "@keystoneui/react/table";
import { ToggleGroup, ToggleGroupItem } from "@keystoneui/react/toggle-group";
import {
  Car,
  Coffee,
  type LucideIcon,
  ShoppingCart,
  Sun,
  Thermometer,
  Timer,
  Tv,
  Volume2,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  XAxis,
} from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/demos/blocks/dashboard-01/chart";

// ---------------------------------------------------------------------------
// Kitchen Island: ToggleGroup chips + Item rows + Slider
// ---------------------------------------------------------------------------

const SCENES = {
  cooking: { brightness: 90, colorTemp: 70, volume: 30, fade: 0 },
  dining: { brightness: 50, colorTemp: 40, volume: 20, fade: 60 },
  nightlight: { brightness: 15, colorTemp: 20, volume: 0, fade: 80 },
  focus: { brightness: 100, colorTemp: 85, volume: 0, fade: 0 },
} as const;

type SceneId = keyof typeof SCENES;
type Levels = (typeof SCENES)[SceneId];

const SCENE_LABELS: Record<SceneId, string> = {
  cooking: "Cooking",
  dining: "Dining",
  nightlight: "Nightlight",
  focus: "Focus",
};

const LEVELS: { icon: LucideIcon; key: keyof Levels; label: string }[] = [
  { icon: Sun, key: "brightness", label: "Brightness" },
  { icon: Thermometer, key: "colorTemp", label: "Color temp" },
  { icon: Volume2, key: "volume", label: "Volume" },
  { icon: Timer, key: "fade", label: "Fade" },
];

/**
 * Scene chips as single-select filter chips: a ToggleGroup without
 * `multiple`. Pressing the chip that's already on would deselect it (an
 * empty value); ignoring that keeps one scene selected at all times.
 */
function KitchenIsland() {
  const [enabled, setEnabled] = useState(true);
  const [scene, setScene] = useState<SceneId>("dining");
  const [levels, setLevels] = useState<Levels>(SCENES.dining);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Kitchen Island</CardTitle>
        <CardDescription>Hue Color Ambient</CardDescription>
        <CardAction>
          <Switch
            aria-label="Kitchen Island light"
            checked={enabled}
            onCheckedChange={setEnabled}
          />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ToggleGroup
          aria-label="Scenes"
          className="flex-wrap"
          onValueChange={(value) => {
            const next = value[0] as SceneId | undefined;
            if (next) {
              setScene(next);
              setLevels(SCENES[next]);
            }
          }}
          spacing={1}
          value={[scene]}
          variant="outline"
        >
          {(Object.keys(SCENES) as SceneId[]).map((id) => (
            <ToggleGroupItem disabled={!enabled} key={id} value={id}>
              {SCENE_LABELS[id]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {/* ItemGroup draws one outline around a list split by separators;
            these rows are outlined each, so the group's own border goes. */}
        <ItemGroup className="gap-2 rounded-none border-0">
          {LEVELS.map(({ icon: Icon, key, label }) => (
            <Item key={key} size="sm" variant="outline">
              <ItemMedia variant="icon">
                <Icon />
              </ItemMedia>
              <ItemContent>
                <ItemTitle className="shrink-0">{label}</ItemTitle>
              </ItemContent>
              <ItemActions className="w-1/2">
                <Slider
                  aria-label={label}
                  disabled={!enabled}
                  max={100}
                  onValueChange={(value) =>
                    setLevels((prev) => ({
                      ...prev,
                      [key]: Array.isArray(value) ? value[0] : value,
                    }))
                  }
                  value={levels[key]}
                >
                  <SliderControl>
                    <SliderTrack>
                      <SliderIndicator />
                      <SliderThumb />
                    </SliderTrack>
                  </SliderControl>
                </Slider>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Recent transactions: Table rows + status Badge. No menu: a menu portals to
// <body>, outside the preview's scoped theme, so it would open in the site's
// colors instead of the preview's (the rest of the preview avoids popups too).
// ---------------------------------------------------------------------------

const TRANSACTIONS: {
  amount: number;
  category: string;
  icon: LucideIcon;
  name: string;
  pending?: boolean;
  when: string;
}[] = [
  {
    amount: -6.5,
    category: "Food & Drink",
    icon: Coffee,
    name: "Blue Bottle Coffee",
    pending: true,
    when: "Today",
  },
  {
    amount: -142.3,
    category: "Groceries",
    icon: ShoppingCart,
    name: "Whole Foods",
    when: "Yesterday",
  },
  {
    amount: 4200,
    category: "Income",
    icon: Wallet,
    name: "Stripe payout",
    when: "Oct 12",
  },
  {
    amount: -24.1,
    category: "Transport",
    icon: Car,
    name: "Uber",
    when: "Oct 11",
  },
  {
    amount: -19.99,
    category: "Entertainment",
    icon: Tv,
    name: "Netflix",
    when: "Oct 10",
  },
];

const money = new Intl.NumberFormat("en-US", {
  currency: "USD",
  signDisplay: "always",
  style: "currency",
});

function RecentTransactions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent transactions</CardTitle>
        <CardDescription>Your latest account activity.</CardDescription>
        <CardAction>
          <Button size="sm" variant="outline">
            View all
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {/* Two-line rows: the lg rung, and `wrap` on the stacked cell for
            air above and below it (a one-line cell has none). Wrapping also
            lets a long name or the badge break instead of scrolling. */}
        <Table size="lg">
          <TableBody>
            {TRANSACTIONS.map(
              ({ amount, category, icon: Icon, name, pending, when }) => (
                <TableRow key={name}>
                  <TableCell className="w-12 pr-0">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-muted">
                      <Icon className="size-4" />
                    </span>
                  </TableCell>
                  <TableCell wrap>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                      {name}
                      {pending ? (
                        <Badge variant="warning">Pending</Badge>
                      ) : null}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {category} · {when}
                    </div>
                  </TableCell>
                  <TableCell
                    className={amount > 0 ? "text-success-text" : undefined}
                    numeric
                  >
                    {money.format(amount)}
                  </TableCell>
                </TableRow>
              )
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Charts: the dashboard blocks' shadcn chart wrapper over recharts, coloured
// by the theme's --chart-1..5 so the Chart colors setting repaints them.
// ---------------------------------------------------------------------------

const MONTHS = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
  { month: "Apr", desktop: 173, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "Jun", desktop: 264, mobile: 140 },
];

const DEVICE_CONFIG = {
  desktop: { color: "var(--chart-1)", label: "Desktop" },
  mobile: { color: "var(--chart-2)", label: "Mobile" },
};

function VisitorsBarChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Visitors by device</CardTitle>
        <CardDescription>January to June</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer className="h-48 w-full" config={DEVICE_CONFIG}>
          <BarChart accessibilityLayer data={MONTHS}>
            <CartesianGrid vertical={false} />
            <XAxis
              axisLine={false}
              dataKey="month"
              tickLine={false}
              tickMargin={8}
            />
            <ChartTooltip content={<ChartTooltipContent />} cursor={false} />
            <Bar dataKey="desktop" fill="var(--color-desktop)" radius={4} />
            <Bar dataKey="mobile" fill="var(--color-mobile)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

function VisitorsAreaChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Traffic</CardTitle>
        <CardDescription>Stacked, last six months</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer className="h-48 w-full" config={DEVICE_CONFIG}>
          <AreaChart accessibilityLayer data={MONTHS}>
            <CartesianGrid vertical={false} />
            <XAxis
              axisLine={false}
              dataKey="month"
              tickLine={false}
              tickMargin={8}
            />
            <ChartTooltip content={<ChartTooltipContent />} cursor={false} />
            <Area
              dataKey="mobile"
              fill="var(--color-mobile)"
              fillOpacity={0.4}
              stackId="a"
              stroke="var(--color-mobile)"
              type="natural"
            />
            <Area
              dataKey="desktop"
              fill="var(--color-desktop)"
              fillOpacity={0.4}
              stackId="a"
              stroke="var(--color-desktop)"
              type="natural"
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const USERS_CONFIG = {
  users: { color: "var(--primary)", label: "Active users" },
};

/** One series in the brand colour: a single line needs no categorical hue. */
function ActiveUsersLineChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Active users</CardTitle>
        <CardDescription>Up 12% on last quarter</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer className="h-40 w-full" config={USERS_CONFIG}>
          <LineChart
            accessibilityLayer
            data={MONTHS.map((m) => ({
              month: m.month,
              users: m.desktop + m.mobile,
            }))}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              axisLine={false}
              dataKey="month"
              tickLine={false}
              tickMargin={8}
            />
            <ChartTooltip content={<ChartTooltipContent hideLabel />} />
            <Line
              dataKey="users"
              dot={false}
              stroke="var(--color-users)"
              strokeWidth={2}
              type="monotone"
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const SOURCES = [
  { name: "search", label: "Search", value: 275 },
  { name: "direct", label: "Direct", value: 200 },
  { name: "social", label: "Social", value: 187 },
  { name: "email", label: "Email", value: 173 },
  { name: "referral", label: "Referral", value: 90 },
];

const SOURCE_CONFIG = Object.fromEntries(
  SOURCES.map((s, i) => [
    s.name,
    { color: `var(--chart-${i + 1})`, label: s.label },
  ])
);

/** All five slots side by side, where a palette's separation shows. */
function TrafficSourcesDonut() {
  const total = SOURCES.reduce((sum, s) => sum + s.value, 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Traffic sources</CardTitle>
        <CardDescription>
          {total.toLocaleString("en-US")} visits
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center gap-4">
        <ChartContainer
          className="aspect-square h-36 shrink-0"
          config={SOURCE_CONFIG}
        >
          <PieChart>
            <ChartTooltip
              content={<ChartTooltipContent hideLabel nameKey="name" />}
            />
            <Pie
              data={SOURCES}
              dataKey="value"
              innerRadius={40}
              nameKey="name"
              strokeWidth={2}
            >
              {SOURCES.map((s) => (
                <Cell fill={`var(--color-${s.name})`} key={s.name} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <ul className="flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
          {SOURCES.map((s, i) => (
            <li className="flex items-center gap-2" key={s.name}>
              <span
                className="size-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: `var(--chart-${i + 1})` }}
              />
              <span className="truncate">{s.label}</span>
              <span className="ml-auto text-muted-foreground tabular-nums">
                {Math.round((s.value / total) * 100)}%
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

const GOAL = 72;
const GOAL_CONFIG = { goal: { color: "var(--chart-1)", label: "Goal" } };

function SavingsGoalRadial() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Savings goal</CardTitle>
        <CardDescription>$7,200 of $10,000</CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <div className="relative">
          <ChartContainer className="aspect-square h-36" config={GOAL_CONFIG}>
            <RadialBarChart
              data={[{ name: "goal", value: GOAL }]}
              endAngle={90 - 360 * (GOAL / 100)}
              innerRadius={56}
              outerRadius={72}
              startAngle={90}
            >
              <PolarAngleAxis domain={[0, 100]} tick={false} type="number" />
              <RadialBar
                background
                cornerRadius={8}
                dataKey="value"
                fill="var(--color-goal)"
              />
            </RadialBarChart>
          </ChartContainer>
          <span className="pointer-events-none absolute inset-0 flex items-center justify-center font-semibold text-2xl tabular-nums">
            {GOAL}%
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * The cards ported from shadcn's /create preview: components the original
 * demo grid didn't show (ToggleGroup chips, Item rows, Table with a menu)
 * and charts, so Style and Chart colors have something to change.
 */
export function DemoShowcase() {
  return (
    <>
      <div className="mb-4 break-inside-avoid">
        <KitchenIsland />
      </div>
      <div className="mb-4 break-inside-avoid">
        <VisitorsBarChart />
      </div>
      <div className="mb-4 break-inside-avoid">
        <TrafficSourcesDonut />
      </div>
      <div className="mb-4 break-inside-avoid">
        <RecentTransactions />
      </div>
      <div className="mb-4 break-inside-avoid">
        <VisitorsAreaChart />
      </div>
      <div className="mb-4 break-inside-avoid">
        <ActiveUsersLineChart />
      </div>
      <div className="mb-4 break-inside-avoid">
        <SavingsGoalRadial />
      </div>
    </>
  );
}
