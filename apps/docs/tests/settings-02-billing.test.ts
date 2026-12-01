import { describe, expect, it } from "vitest";

import {
  type AuditEvent,
  apiKeyFromBytes,
  countAuditKinds,
  filterAuditEvents,
  forecastLimitAt,
  formatMoney,
  groupAuditByDay,
  maskSecret,
  perSeatPerMonth,
  planById,
  planChangeError,
  planCost,
  planDirection,
  usageTone,
  webhookUrlError,
  yearlySavingPercent,
} from "@/demos/blocks/settings-02/billing-model";

const DAY = 24 * 60 * 60 * 1000;
const TEST_KEY = /^ks_test_a{32}$/;

describe("plans", () => {
  const team = planById("team");

  it("prices a bill by cycle and seats", () => {
    expect(planCost(team, "monthly", 6)).toBe(6000);
    expect(planCost(team, "yearly", 6)).toBe(57_600);
    expect(perSeatPerMonth(team, "yearly")).toBe(800);
  });

  it("works out the yearly saving", () => {
    expect(yearlySavingPercent(team)).toBe(20);
    expect(yearlySavingPercent(planById("free"))).toBe(0);
  });

  it("refuses a plan that would lock people out", () => {
    expect(planChangeError(planById("free"), 6)).toBe(
      "Free holds 3 people and you have 6. Remove 3 people first."
    );
    expect(planChangeError(planById("free"), 4)).toBe(
      "Free holds 3 people and you have 4. Remove 1 person first."
    );
    expect(planChangeError(planById("business"), 600)).toBeNull();
  });

  it("names the direction of a change", () => {
    expect(planDirection(team, planById("business"))).toBe("upgrade");
    expect(planDirection(team, planById("free"))).toBe("downgrade");
    expect(planDirection(team, team)).toBe("same");
  });

  it("formats money from minor units", () => {
    expect(formatMoney(6000, "GBP")).toBe("£60");
    expect(formatMoney(123_450, "GBP")).toBe("£1,234.50");
  });
});

describe("usage", () => {
  it("turns amber at 80% and red at the limit", () => {
    expect(usageTone(79, 100)).toBe("default");
    expect(usageTone(80, 100)).toBe("warning");
    expect(usageTone(100, 100)).toBe("destructive");
    expect(usageTone(1, 0)).toBe("destructive");
  });

  it("forecasts when the current pace reaches the limit", () => {
    // 50 used in 10 days: 50 more takes another 10 days.
    expect(forecastLimitAt(50, 100, 0, 30 * DAY, 10 * DAY)).toBe(20 * DAY);
  });

  it("says nothing when the limit stays out of reach this period", () => {
    expect(forecastLimitAt(10, 100, 0, 30 * DAY, 10 * DAY)).toBeNull();
    expect(forecastLimitAt(0, 100, 0, 30 * DAY, 10 * DAY)).toBeNull();
  });

  it("is already there when over the limit", () => {
    expect(forecastLimitAt(120, 100, 0, 30 * DAY, 10 * DAY)).toBe(10 * DAY);
  });
});

describe("API keys and webhooks", () => {
  it("builds a key from the bytes it is given", () => {
    const key = apiKeyFromBytes(new Uint8Array(32).fill(1));
    expect(key).toBe(`ks_live_${"b".repeat(32)}`);
    expect(apiKeyFromBytes(new Uint8Array(32), "ks_test_")).toMatch(TEST_KEY);
  });

  it("masks a secret to its prefix and last four", () => {
    expect(maskSecret("ks_live_abcdefghWXYZ")).toBe("ks_live_…WXYZ");
    expect(maskSecret("whsec_abcd1234")).toBe("whsec_…1234");
  });

  it("accepts only public https endpoints", () => {
    expect(webhookUrlError("https://hooks.example.com/ks")).toBeNull();
    expect(webhookUrlError("example.com")).toBe(
      "Enter a full address, like https://example.com/webhooks."
    );
    expect(webhookUrlError("http://example.com")).toBe(
      "Use an https:// address, so events travel encrypted."
    );
    expect(webhookUrlError("https://localhost:3000/hook")).toBe(
      "Use an address reachable from the internet, not a local one."
    );
    expect(webhookUrlError("https://192.168.1.4/hook")).not.toBeNull();
  });
});

describe("filterAuditEvents", () => {
  const event = (
    id: string,
    at: number,
    actor: string,
    kind: AuditEvent["kind"]
  ): AuditEvent => ({
    action: "changed",
    actor,
    at,
    id,
    kind,
    target: `target ${id}`,
  });
  const events = [
    event("a", 1, "Ada", "security"),
    event("b", 3, "Grace", "member"),
    event("c", 2, "Ada", "member"),
  ];

  it("sorts newest first and combines filters", () => {
    expect(
      filterAuditEvents(events, { actor: null, kind: null, query: "" }).map(
        (e) => e.id
      )
    ).toEqual(["b", "c", "a"]);
    expect(
      filterAuditEvents(events, {
        actor: "Ada",
        kind: "member",
        query: "",
      }).map((e) => e.id)
    ).toEqual(["c"]);
    expect(
      filterAuditEvents(events, {
        actor: null,
        kind: null,
        query: "TARGET A",
      }).map((e) => e.id)
    ).toEqual(["a"]);
  });
});

describe("groupAuditByDay", () => {
  const at = (iso: string): AuditEvent => ({
    action: "did",
    actor: "Ada",
    at: Date.parse(iso),
    id: iso,
    kind: "settings",
    target: "x",
  });
  const now = Date.parse("2026-11-29T12:00:00Z");

  it("labels today and yesterday, then dates, by UTC day", () => {
    const days = groupAuditByDay(
      [
        at("2026-11-29T09:00:00Z"),
        at("2026-11-29T00:10:00Z"),
        at("2026-11-28T23:59:00Z"),
        at("2026-10-25T08:00:00Z"),
      ],
      now
    );
    expect(days.map((d) => [d.label, d.events.length])).toEqual([
      ["Today", 2],
      ["Yesterday", 1],
      ["Sunday 25 October", 1],
    ]);
  });

  it("counts events of each kind", () => {
    expect(countAuditKinds([at("2026-11-29T09:00:00Z")])).toEqual({
      api: 0,
      billing: 0,
      member: 0,
      security: 0,
      settings: 1,
    });
  });
});
