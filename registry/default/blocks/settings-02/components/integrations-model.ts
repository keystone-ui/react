/**
 * AI agents and connected apps: the shapes the two pages edit, and the pure
 * rules behind them (what an agent can read, how the app library groups and
 * filters). No React, so the rules are tested on their own.
 */

// ---------------------------------------------------------------------------
// Agents
// ---------------------------------------------------------------------------

export const AGENT_MODELS = [
  {
    description: "Quick answers to short questions.",
    id: "fast",
    label: "Fast",
  },
  {
    description: "The default for most work.",
    id: "balanced",
    label: "Balanced",
  },
  {
    description: "Slower, for research and long documents.",
    id: "thorough",
    label: "Thorough",
  },
] as const;

export type AgentModel = (typeof AGENT_MODELS)[number]["id"];

export const AGENT_TONES = [
  { id: "friendly", label: "Friendly" },
  { id: "concise", label: "Concise" },
  { id: "formal", label: "Formal" },
] as const;

export type AgentTone = (typeof AGENT_TONES)[number]["id"];

export const DATA_SOURCES = [
  { id: "records", label: "Records" },
  { id: "notes", label: "Notes" },
  { id: "email", label: "Email" },
  { id: "files", label: "Files" },
  { id: "calendar", label: "Calendar" },
  { id: "billing", label: "Billing" },
] as const;

export type DataSource = (typeof DATA_SOURCES)[number]["id"];

export type AgentIcon = "assistant" | "research" | "writer" | "custom";

export interface Agent {
  access: DataSource[];
  /** Built-in agents can be switched off; only custom ones can be deleted. */
  custom: boolean;
  /** The default agent answers when nobody picks one, so it stays on. */
  default: boolean;
  description: string;
  enabled: boolean;
  icon: AgentIcon;
  id: string;
  instructions: string;
  model: AgentModel;
  name: string;
  tone: AgentTone;
}

export interface AgentMemory {
  conversations: number;
  retentionDays: 30 | 90 | 365;
}

/** Adds or removes a source, keeping the order the sources are listed in. */
export function toggleDataSource(
  access: readonly DataSource[],
  source: DataSource
): DataSource[] {
  const next = access.includes(source)
    ? access.filter((s) => s !== source)
    : [...access, source];
  return DATA_SOURCES.map((s) => s.id).filter((id) => next.includes(id));
}

/** "Balanced · 3 data sources", the line under an agent's name. */
export function agentSummary(agent: Pick<Agent, "access" | "model">): string {
  const model =
    AGENT_MODELS.find((m) => m.id === agent.model)?.label ?? agent.model;
  const n = agent.access.length;
  let sources = `${n} data sources`;
  if (n === 0) {
    sources = "No data sources";
  } else if (n === 1) {
    sources = "1 data source";
  }
  return `${model} · ${sources}`;
}

export function agentNameError(
  name: string,
  agents: readonly Pick<Agent, "id" | "name">[],
  editingId?: string
): string | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return "Enter a name.";
  }
  if (trimmed.length > 32) {
    return "Use 32 characters or fewer.";
  }
  const taken = agents.some(
    (a) => a.id !== editingId && a.name.toLowerCase() === trimmed.toLowerCase()
  );
  return taken ? "An agent already has this name." : null;
}

// ---------------------------------------------------------------------------
// Apps
// ---------------------------------------------------------------------------

export const APP_CATEGORIES = [
  { id: "communication", label: "Communication" },
  { id: "productivity", label: "Productivity" },
  { id: "development", label: "Development" },
  { id: "finance", label: "Finance" },
  { id: "storage", label: "Storage" },
] as const;

export type AppCategory = (typeof APP_CATEGORIES)[number]["id"];

export interface AppPermission {
  description: string;
  id: string;
  label: string;
}

export interface App {
  badge?: "Beta" | "New";
  blurb: string;
  category: AppCategory;
  /** The tile's fill behind the app's initial. */
  color: string;
  id: string;
  name: string;
  permissions: readonly AppPermission[];
  recommended?: boolean;
}

export interface AppConnection {
  /** The account it was connected with, shown on Manage. */
  account: string;
  agents: string[];
  appId: string;
  permissions: string[];
}

export type AppTab = "all" | "connected";

export interface AppSection {
  apps: App[];
  id: string;
  label: string;
}

export interface AppFilter {
  category: AppCategory | null;
  query: string;
  tab: AppTab;
}

function matchesQuery(app: App, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) {
    return true;
  }
  const category =
    APP_CATEGORIES.find((c) => c.id === app.category)?.label ?? "";
  return [app.name, app.blurb, category].some((text) =>
    text.toLowerCase().includes(q)
  );
}

/** The apps the tab and search allow, before the category chip applies. */
export function searchApps(
  apps: readonly App[],
  connections: readonly AppConnection[],
  filter: Pick<AppFilter, "query" | "tab">
): App[] {
  const connected = new Set(connections.map((c) => c.appId));
  return apps.filter(
    (app) =>
      (filter.tab === "all" || connected.has(app.id)) &&
      matchesQuery(app, filter.query)
  );
}

/** How many apps each category chip would show. */
export function countAppsByCategory(
  apps: readonly App[]
): Record<AppCategory, number> {
  const counts = Object.fromEntries(
    APP_CATEGORIES.map((c) => [c.id, 0])
  ) as Record<AppCategory, number>;
  for (const app of apps) {
    counts[app.category] += 1;
  }
  return counts;
}

/**
 * The library as a store shows it: while nothing narrows the list, the
 * connected apps come first, then Recommended, then one section per
 * category. An app sits in one section only.
 */
export function appSections(
  apps: readonly App[],
  connections: readonly AppConnection[],
  filter: AppFilter
): AppSection[] {
  const pool = searchApps(apps, connections, filter).filter(
    (app) => filter.category === null || app.category === filter.category
  );
  const browsing =
    filter.tab === "all" && !filter.query.trim() && filter.category === null;
  const connected = new Set(connections.map((c) => c.appId));
  // While browsing, an app shows once: connected first, then recommended,
  // then the rest by category.
  const placed = (app: App) =>
    browsing && (connected.has(app.id) || Boolean(app.recommended));
  const sections: AppSection[] = [];
  if (browsing) {
    sections.push({
      apps: pool.filter((app) => connected.has(app.id)),
      id: "connected",
      label: "Connected",
    });
    sections.push({
      apps: pool.filter((app) => app.recommended && !connected.has(app.id)),
      id: "recommended",
      label: "Recommended",
    });
  }
  for (const category of APP_CATEGORIES) {
    sections.push({
      apps: pool.filter((app) => app.category === category.id && !placed(app)),
      id: category.id,
      label: category.label,
    });
  }
  return sections.filter((s) => s.apps.length > 0);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function accountError(account: string): string | null {
  if (!account.trim()) {
    return "Enter the account you sign in with.";
  }
  return EMAIL.test(account.trim()) ? null : "Enter an email address.";
}

/** What stops the connect dialog's step from going on: 0 sign in, 1 access. */
export function connectStepError(
  step: number,
  account: string,
  permissions: readonly string[]
): string | null {
  if (step === 0) {
    return accountError(account);
  }
  if (step === 1 && permissions.length === 0) {
    return "Choose at least one, or disconnect the app instead.";
  }
  return null;
}
