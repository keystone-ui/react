import { describe, expect, it } from "vitest";

import {
  DEFAULT_SIDEBAR,
  SIDEBAR_ITEMS,
  STAGES,
} from "@/demos/blocks/settings-02/mock-workflow";
import {
  deleteStage,
  lostReasonError,
  setSidebarItemShown,
  sidebarIsDefault,
  stageDeleteError,
  stageNameError,
  stageTypeChangeError,
  visibleSidebarItems,
} from "@/demos/blocks/settings-02/workflow-model";

const ALREADY = /already/;
const ONLY_WON = /only won stage/;
const ONLY_LOST = /only lost stage/;

describe("stages", () => {
  it("wants a unique name, ignoring case, except the stage's own", () => {
    expect(stageNameError(" ", STAGES)).toBe("Enter a name.");
    expect(stageNameError("won", STAGES)).toMatch(ALREADY);
    expect(stageNameError("Won", STAGES, "won")).toBeNull();
    expect(stageNameError("Discovery", STAGES)).toBeNull();
  });

  it("keeps at least one stage of each type", () => {
    const won = STAGES.find((s) => s.id === "won");
    const lead = STAGES.find((s) => s.id === "lead");
    if (!(won && lead)) {
      throw new Error("fixture");
    }
    expect(stageDeleteError(won, STAGES)).toMatch(ONLY_WON);
    expect(stageDeleteError(lead, STAGES)).toBeNull();
    // Turning the only lost stage into an open one would leave no lost stage.
    const lost = STAGES.find((s) => s.id === "lost");
    if (!lost) {
      throw new Error("fixture");
    }
    expect(stageTypeChangeError(lost, "open", STAGES)).toMatch(ONLY_LOST);
    expect(stageTypeChangeError(lead, "open", STAGES)).toBeNull();
  });

  it("moves a deleted stage's records to the stage chosen", () => {
    const next = deleteStage(STAGES, "lead", "qualified");
    expect(next.map((s) => s.id)).not.toContain("lead");
    expect(next.find((s) => s.id === "qualified")?.count).toBe(12 + 8);
    const total = (list: typeof STAGES) =>
      list.reduce((n, s) => n + s.count, 0);
    expect(total(next)).toBe(total(STAGES));
  });

  it("wants a lost reason that is new, ignoring case", () => {
    expect(lostReasonError("", ["Price"])).toBe("Enter a reason.");
    expect(lostReasonError(" price ", ["Price"])).toMatch(ALREADY);
    expect(lostReasonError("Security review", ["Price"])).toBeNull();
  });
});

describe("sidebar", () => {
  it("shows the pages in order, leaving hidden ones out", () => {
    const shown = visibleSidebarItems(SIDEBAR_ITEMS, DEFAULT_SIDEBAR);
    expect(shown.map((i) => i.id)).not.toContain("automations");
    expect(shown[0]?.id).toBe("home");
  });

  it("never hides a required page", () => {
    const next = setSidebarItemShown(
      SIDEBAR_ITEMS,
      DEFAULT_SIDEBAR,
      "home",
      false
    );
    expect(next).toBe(DEFAULT_SIDEBAR);
    expect(
      visibleSidebarItems(SIDEBAR_ITEMS, {
        ...DEFAULT_SIDEBAR,
        hidden: ["home"],
      })
        .map((i) => i.id)
        .includes("home")
    ).toBe(true);
  });

  it("shows and hides other pages, and knows when it is back to default", () => {
    const hidden = setSidebarItemShown(
      SIDEBAR_ITEMS,
      DEFAULT_SIDEBAR,
      "tasks",
      false
    );
    expect(hidden.hidden).toContain("tasks");
    expect(sidebarIsDefault(hidden, DEFAULT_SIDEBAR)).toBe(false);
    const back = setSidebarItemShown(SIDEBAR_ITEMS, hidden, "tasks", true);
    expect(sidebarIsDefault(back, DEFAULT_SIDEBAR)).toBe(true);
  });
});
