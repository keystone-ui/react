import type {
  SidebarItem,
  SidebarSettings,
  Stage,
} from "@/components/workflow-model";

/** Colors from ColorPicker's default palette. */
export const STAGES: Stage[] = [
  { color: "#a1a1aa", count: 12, id: "lead", name: "Lead", type: "open" },
  {
    color: "#38bdf8",
    count: 8,
    id: "qualified",
    name: "Qualified",
    type: "open",
  },
  {
    color: "#6366f1",
    count: 5,
    id: "proposal",
    name: "Proposal",
    type: "open",
  },
  {
    color: "#facc15",
    count: 3,
    id: "negotiation",
    name: "Negotiation",
    type: "open",
  },
  { color: "#4ade80", count: 24, id: "won", name: "Won", type: "won" },
  { color: "#f87171", count: 9, id: "lost", name: "Lost", type: "lost" },
];

export const LOST_REASONS: string[] = [
  "Price",
  "Timing",
  "Went with a competitor",
  "No budget",
  "No response",
];

export const SIDEBAR_ITEMS: SidebarItem[] = [
  { id: "home", label: "Home", required: true },
  { id: "inbox", label: "Inbox" },
  { id: "leads", label: "Leads" },
  { id: "customers", label: "Customers" },
  { id: "tasks", label: "Tasks" },
  { id: "reports", label: "Reports" },
  { id: "automations", label: "Automations" },
];

export const DEFAULT_SIDEBAR: SidebarSettings = {
  hidden: ["automations"],
  order: SIDEBAR_ITEMS.map((i) => i.id),
};
