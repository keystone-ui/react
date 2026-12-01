import type {
  Agent,
  AgentMemory,
  App,
  AppConnection,
  AppPermission,
} from "@/components/integrations-model";

export const AGENTS: Agent[] = [
  {
    access: ["records", "notes", "email", "files", "calendar"],
    custom: false,
    default: true,
    description: "Answers questions about anything in the workspace.",
    enabled: true,
    icon: "assistant",
    id: "assistant",
    instructions:
      "Answer from our records first. Say so when you are not sure, and link the record you used.",
    model: "balanced",
    name: "Assistant",
    tone: "friendly",
  },
  {
    access: ["records", "notes", "files"],
    custom: false,
    default: false,
    description: "Reads records and files to write a brief.",
    enabled: true,
    icon: "research",
    id: "researcher",
    instructions:
      "Write briefs as short sections with sources. Never guess a number.",
    model: "thorough",
    name: "Researcher",
    tone: "formal",
  },
  {
    access: ["email", "notes"],
    custom: false,
    default: false,
    description: "Drafts replies and notes in your voice.",
    enabled: false,
    icon: "writer",
    id: "writer",
    instructions: "Keep drafts under 120 words. Match the tone of the thread.",
    model: "fast",
    name: "Writer",
    tone: "concise",
  },
];

export const AGENT_MEMORY: AgentMemory = {
  conversations: 128,
  retentionDays: 90,
};

const read = (what: string): AppPermission => ({
  description: `Agents can read ${what}.`,
  id: `read-${what.replaceAll(" ", "-")}`,
  label: `Read ${what}`,
});

const write = (what: string): AppPermission => ({
  description: `Agents can create and change ${what}.`,
  id: `write-${what.replaceAll(" ", "-")}`,
  label: `Create ${what}`,
});

/** Each app's tile color is its brand color; see `app-logos.ts` for marks. */
export const APPS: App[] = [
  {
    blurb: "Post updates to channels and reply in threads.",
    category: "communication",
    color: "#4a154b",
    id: "slack",
    name: "Slack",
    permissions: [read("channels"), write("messages")],
    recommended: true,
  },
  {
    blurb: "Post updates to a server channel for your community.",
    category: "communication",
    color: "#5865f2",
    id: "discord",
    name: "Discord",
    permissions: [read("channels"), write("messages")],
  },
  {
    blurb: "Add a meeting link to any event you schedule.",
    category: "communication",
    color: "#0b5cff",
    id: "zoom",
    name: "Zoom",
    permissions: [read("meetings"), write("meetings")],
  },
  {
    blurb: "See availability and book meetings from a record.",
    category: "productivity",
    color: "#4285f4",
    id: "google-calendar",
    name: "Google Calendar",
    permissions: [read("events"), write("events")],
    recommended: true,
  },
  {
    blurb: "Link pages to records and search them from here.",
    category: "productivity",
    color: "#000000",
    id: "notion",
    name: "Notion",
    permissions: [read("pages"), write("pages")],
  },
  {
    blurb: "Turn a request into an issue and follow its status.",
    category: "development",
    color: "#5e6ad2",
    id: "linear",
    name: "Linear",
    permissions: [read("issues"), write("issues")],
    recommended: true,
  },
  {
    blurb: "Link commits and pull requests to the work they ship.",
    category: "development",
    color: "#181717",
    id: "github",
    name: "GitHub",
    permissions: [read("repositories"), write("issues")],
  },
  {
    blurb: "Follow issues and sprints next to the record.",
    category: "development",
    color: "#0052cc",
    id: "jira",
    name: "Jira",
    permissions: [read("issues"), write("issues")],
  },
  {
    blurb: "See payments, invoices and subscriptions on a customer.",
    category: "finance",
    color: "#635bff",
    id: "stripe",
    name: "Stripe",
    permissions: [read("payments"), read("invoices")],
    recommended: true,
  },
  {
    badge: "Beta",
    blurb: "Sync invoices and payments to your books.",
    category: "finance",
    color: "#2ca01c",
    id: "quickbooks",
    name: "QuickBooks",
    permissions: [read("invoices"), write("invoices")],
  },
  {
    blurb: "Attach files from Drive to any record.",
    category: "storage",
    color: "#4285f4",
    id: "google-drive",
    name: "Google Drive",
    permissions: [read("files"), write("files")],
  },
  {
    badge: "New",
    blurb: "Attach files from Dropbox to any record.",
    category: "storage",
    color: "#0061ff",
    id: "dropbox",
    name: "Dropbox",
    permissions: [read("files"), write("files")],
  },
];

export const APP_CONNECTIONS: AppConnection[] = [
  {
    account: "ada@keystoneui.io",
    agents: ["assistant"],
    appId: "slack",
    permissions: ["read-channels", "write-messages"],
  },
  {
    account: "billing@keystoneui.io",
    agents: ["assistant", "researcher"],
    appId: "stripe",
    permissions: ["read-payments", "read-invoices"],
  },
];
