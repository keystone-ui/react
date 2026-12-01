import { describe, expect, it } from "vitest";

import {
  agentNameError,
  agentSummary,
  appSections,
  connectStepError,
  countAppsByCategory,
  searchApps,
  toggleDataSource,
} from "@/demos/blocks/settings-02/integrations-model";
import {
  AGENTS,
  APP_CONNECTIONS,
  APPS,
} from "@/demos/blocks/settings-02/mock-integrations";

const MAX_LENGTH = /32/;
const NEEDS_ACCOUNT = /Enter the account/;
const NEEDS_ACCESS = /at least one/;

const BROWSE = { category: null, query: "", tab: "all" } as const;

describe("agents", () => {
  it("adds and removes a source in listed order", () => {
    expect(toggleDataSource(["files", "records"], "notes")).toEqual([
      "records",
      "notes",
      "files",
    ]);
    expect(toggleDataSource(["records", "notes"], "records")).toEqual([
      "notes",
    ]);
  });

  it("summarises model and sources, with singular and none", () => {
    expect(agentSummary({ access: ["records", "notes"], model: "fast" })).toBe(
      "Fast · 2 data sources"
    );
    expect(agentSummary({ access: ["records"], model: "balanced" })).toBe(
      "Balanced · 1 data source"
    );
    expect(agentSummary({ access: [], model: "thorough" })).toBe(
      "Thorough · No data sources"
    );
  });

  it("wants a unique name, ignoring case, except the agent's own", () => {
    expect(agentNameError("  ", AGENTS)).toBe("Enter a name.");
    expect(agentNameError("assistant", AGENTS)).toBe(
      "An agent already has this name."
    );
    expect(agentNameError("Assistant", AGENTS, "assistant")).toBeNull();
    expect(agentNameError("x".repeat(33), AGENTS)).toMatch(MAX_LENGTH);
    expect(agentNameError("Support triage", AGENTS)).toBeNull();
  });

  it("ships exactly one default agent, and it is on", () => {
    const defaults = AGENTS.filter((a) => a.default);
    expect(defaults).toHaveLength(1);
    expect(defaults[0]?.enabled).toBe(true);
  });
});

describe("app library", () => {
  it("splits into Connected and Available, each app once", () => {
    const sections = appSections(APPS, APP_CONNECTIONS, BROWSE);
    expect(sections.map((s) => s.id)).toEqual(["connected", "available"]);
    expect(sections[0]?.apps.map((a) => a.id)).toEqual(["slack", "stripe"]);
    expect(sections[1]?.description).toBe("10 to connect");
    const ids = sections.flatMap((s) => s.apps.map((a) => a.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(APPS.length);
  });

  it("puts recommended apps first among the available ones", () => {
    const available = appSections(APPS, APP_CONNECTIONS, BROWSE)[1];
    const flags = available?.apps.map((a) => Boolean(a.recommended)) ?? [];
    expect(flags.indexOf(false)).toBeGreaterThan(0);
    expect(flags.slice(flags.indexOf(false))).not.toContain(true);
  });

  it("narrows both sections by category, and drops an empty one", () => {
    const sections = appSections(APPS, APP_CONNECTIONS, {
      ...BROWSE,
      category: "finance",
    });
    expect(sections.map((s) => [s.id, s.apps.map((a) => a.id)])).toEqual([
      ["connected", ["stripe"]],
      ["available", ["quickbooks"]],
    ]);
    const storage = appSections(APPS, APP_CONNECTIONS, {
      ...BROWSE,
      category: "storage",
    });
    expect(storage.map((s) => s.id)).toEqual(["available"]);
  });

  it("shows only Connected on the Connected chip", () => {
    const sections = appSections(APPS, APP_CONNECTIONS, {
      ...BROWSE,
      tab: "connected",
    });
    expect(sections.map((s) => s.id)).toEqual(["connected"]);
  });

  it("limits Connected to connected apps", () => {
    const connected = searchApps(APPS, APP_CONNECTIONS, {
      query: "",
      tab: "connected",
    });
    expect(connected.map((a) => a.id).sort()).toEqual(["slack", "stripe"]);
  });

  it("searches name, blurb and category, ignoring case", () => {
    const find = (query: string) =>
      searchApps(APPS, [], { query, tab: "all" }).map((a) => a.id);
    expect(find("STRIPE")).toEqual(["stripe"]);
    expect(find("pull requests")).toEqual(["github"]);
    expect(find("storage")).toEqual(["google-drive", "dropbox"]);
    expect(find("nothing like this")).toEqual([]);
  });

  it("counts each category of what the search allows", () => {
    const counts = countAppsByCategory(
      searchApps(APPS, [], { query: "google", tab: "all" })
    );
    expect(counts).toMatchObject({ productivity: 1, storage: 1, finance: 0 });
  });

  it("needs an email to sign in and at least one access to go on", () => {
    expect(connectStepError(0, "", [])).toMatch(NEEDS_ACCOUNT);
    expect(connectStepError(0, "ada@", [])).toBe("Enter an email address.");
    expect(connectStepError(0, "ada@keystoneui.io", [])).toBeNull();
    expect(connectStepError(1, "ada@keystoneui.io", [])).toMatch(NEEDS_ACCESS);
    expect(connectStepError(1, "", ["read-files"])).toBeNull();
    expect(connectStepError(2, "", [])).toBeNull();
  });
});
