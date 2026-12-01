import { describe, expect, it } from "vitest";

import {
  changedKeys,
  confirmationMatches,
  filterMembers,
  isQuietAt,
  type Member,
  normalizeDomain,
  parseInvites,
  type QuietHours,
  removalError,
  roleChangeError,
  slackPresetFor,
  slugError,
  slugify,
  tagNameError,
} from "@/demos/blocks/settings-02/workspace-model";

const member = (id: string, role: Member["role"], name = id): Member => ({
  email: `${id}@acme.com`,
  id,
  lastActiveAt: 0,
  name,
  role,
  twoFactor: true,
});

describe("changedKeys and confirmationMatches", () => {
  it("ignores whitespace nobody can see", () => {
    const saved = { a: "x", b: "y" };
    expect(changedKeys(saved, { a: "x ", b: "z" })).toEqual(["b"]);
  });

  it("matches a typed name ignoring case and outer spaces", () => {
    expect(confirmationMatches("Acme Inc", " acme inc ")).toBe(true);
    expect(confirmationMatches("Acme Inc", "Acme")).toBe(false);
  });
});

describe("workspace URL", () => {
  it("suggests an address from the name", () => {
    expect(slugify("Acme & Co. Ltd")).toBe("acme-co-ltd");
    expect(slugify("  Café Ünïon ")).toBe("cafe-union");
  });

  it("says why an address cannot be used", () => {
    expect(slugError("ab", [])).toBe("Use 3 to 32 characters.");
    expect(slugError("Acme", [])).toBe(
      "Use lowercase letters, numbers and hyphens only."
    );
    expect(slugError("-acme", [])).toBe(
      "Start and end with a letter or a number."
    );
    expect(slugError("settings", [])).toBe(
      "“settings” is reserved. Try another address."
    );
    expect(slugError("globex", ["globex"])).toBe(
      "Another workspace already uses “globex”."
    );
    expect(slugError("acme-labs", ["globex"])).toBeNull();
  });
});

describe("roles", () => {
  const owner = member("o", "owner");
  const admin = member("a", "admin");
  const person = member("m", "member");

  it("lets an admin step down when the owner still manages", () => {
    expect(roleChangeError([owner, admin, person], "a", "member")).toBeNull();
  });

  it("keeps the last manager from stepping down", () => {
    expect(roleChangeError([admin, person], "a", "member")).toBe(
      "Someone has to manage the workspace. Make another admin first."
    );
  });

  it("moves ownership only through a transfer", () => {
    expect(roleChangeError([owner, admin], "o", "admin")).toBe(
      "Transfer ownership from General instead."
    );
    expect(roleChangeError([owner, admin], "a", "owner")).toBe(
      "Transfer ownership from General instead."
    );
  });

  it("never removes the owner", () => {
    expect(removalError([owner, person], "o")).toBe(
      "Transfer ownership before removing the owner."
    );
    expect(removalError([owner, person], "m")).toBeNull();
  });

  it("filters by name or email, ignoring case", () => {
    const people = [member("ada", "admin", "Ada Lovelace"), person];
    expect(filterMembers(people, "LOVE").map((m) => m.id)).toEqual(["ada"]);
    expect(filterMembers(people, "m@acme").map((m) => m.id)).toEqual(["m"]);
    expect(filterMembers(people, " ")).toHaveLength(2);
  });
});

describe("parseInvites", () => {
  it("sorts pasted addresses into what can be invited and why not", () => {
    expect(
      parseInvites(
        "grace@acme.com, Grace@Acme.com; bob@acme.com\nnot-an-email eve@gmail.com",
        ["bob@acme.com"],
        ["acme.com"]
      )
    ).toEqual({
      alreadyIn: ["bob@acme.com"],
      blockedDomain: ["eve@gmail.com"],
      invalid: ["not-an-email"],
      valid: ["grace@acme.com"],
    });
  });

  it("allows every domain when none are listed", () => {
    expect(parseInvites("eve@gmail.com", [], []).valid).toEqual([
      "eve@gmail.com",
    ]);
  });
});

describe("normalizeDomain", () => {
  it("reduces what people paste to the bare domain", () => {
    expect(normalizeDomain("@Acme.com")).toBe("acme.com");
    expect(normalizeDomain("https://eu.acme.co.uk/login")).toBe(
      "eu.acme.co.uk"
    );
  });

  it("rejects what is not a domain", () => {
    expect(normalizeDomain("acme")).toBeNull();
    expect(normalizeDomain("ac me.com")).toBeNull();
    expect(normalizeDomain("-acme.com")).toBeNull();
  });
});

describe("isQuietAt", () => {
  const weeknights: QuietHours = {
    days: [1, 2, 3, 4, 5],
    enabled: true,
    from: 22 * 60,
    until: 7 * 60,
  };

  it("holds an overnight window into the next morning", () => {
    expect(isQuietAt(weeknights, 5, 23 * 60)).toBe(true); // Fri 23:00
    expect(isQuietAt(weeknights, 6, 6 * 60)).toBe(true); // Sat 06:00
    expect(isQuietAt(weeknights, 6, 23 * 60)).toBe(false); // Sat 23:00
    expect(isQuietAt(weeknights, 1, 6 * 60)).toBe(false); // Mon 06:00, Sun off
  });

  it("handles a same-day window and the edges", () => {
    const lunch = { ...weeknights, from: 12 * 60, until: 13 * 60 };
    expect(isQuietAt(lunch, 2, 12 * 60)).toBe(true);
    expect(isQuietAt(lunch, 2, 13 * 60)).toBe(false);
  });

  it("holds nothing when off or when the window is empty", () => {
    expect(isQuietAt({ ...weeknights, enabled: false }, 5, 23 * 60)).toBe(
      false
    );
    expect(isQuietAt({ ...weeknights, until: 22 * 60 }, 5, 23 * 60)).toBe(
      false
    );
  });
});

describe("slackPresetFor", () => {
  it("names the preset a set matches, whatever the order", () => {
    expect(slackPresetFor(["assigned", "mentions"])).toBe("mine");
    expect(slackPresetFor(["replies"])).toBe("customers");
    expect(slackPresetFor(["deals", "replies", "assigned", "mentions"])).toBe(
      "recommended"
    );
  });

  it("calls anything else custom, including nothing", () => {
    expect(slackPresetFor(["mentions"])).toBe("custom");
    expect(slackPresetFor([])).toBe("custom");
    expect(slackPresetFor(["mentions", "assigned", "digest"])).toBe("custom");
  });
});

describe("tagNameError", () => {
  const tags = [
    { color: "green" as const, count: 3, hidden: false, id: "t1", name: "B2B" },
    { color: "blue" as const, count: 1, hidden: false, id: "t2", name: "Seed" },
  ];

  it("asks for a name, and a short one", () => {
    expect(tagNameError("  ", tags)).toBe("Name the tag.");
    expect(tagNameError("x".repeat(25), tags)).toBe(
      "Keep it to 24 characters."
    );
  });

  it("refuses a name another tag has, ignoring case and spaces", () => {
    expect(tagNameError(" b2b ", tags)).toBe(
      "There is already a tag called “B2B”."
    );
  });

  it("lets a tag keep its own name while it is edited", () => {
    expect(tagNameError("B2B", tags, "t1")).toBeNull();
    expect(tagNameError("Enterprise", tags)).toBeNull();
  });
});
