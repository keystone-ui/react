import { describe, expect, it } from "vitest";

import {
  firstGrapheme,
  formatDateExample,
  nameInitials,
  profileChanges,
  profileErrors,
  timeZoneOffsetLabel,
} from "@/demos/blocks/settings-02/account-model";
import {
  opensSearch,
  resolveSettingsHash,
  SETTINGS_INDEX,
  SETTINGS_PAGES,
  searchSettings,
  settingsHref,
} from "@/demos/blocks/settings-02/settings-index";

describe("resolveSettingsHash", () => {
  it("opens a page by its id", () => {
    expect(resolveSettingsHash("#preferences")).toEqual({
      page: "preferences",
      setting: null,
    });
  });

  it("opens the page a setting lives on and points at the row", () => {
    expect(resolveSettingsHash("#preferences-time-zone")).toEqual({
      page: "preferences",
      setting: "preferences-time-zone",
    });
  });

  it("falls back to the default page for an empty or unknown hash", () => {
    expect(resolveSettingsHash("")).toEqual({ page: "profile", setting: null });
    expect(resolveSettingsHash("#nope")).toEqual({
      page: "profile",
      setting: null,
    });
  });

  it("survives a malformed escape in the hash", () => {
    expect(resolveSettingsHash("#%")).toEqual({
      page: "profile",
      setting: null,
    });
    expect(resolveSettingsHash("#%E0%A4%A")).toEqual({
      page: "profile",
      setting: null,
    });
  });

  it("round-trips every page and every setting through its href", () => {
    for (const page of SETTINGS_PAGES) {
      expect(resolveSettingsHash(settingsHref(page.id)).page).toBe(page.id);
    }
    for (const entry of SETTINGS_INDEX) {
      expect(resolveSettingsHash(settingsHref(entry.id))).toEqual({
        page: entry.page,
        setting: entry.id,
      });
    }
  });

  it("keeps setting ids unique and distinct from page ids", () => {
    const ids = [
      ...SETTINGS_PAGES.map((p) => p.id),
      ...SETTINGS_INDEX.map((s) => s.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("searchSettings", () => {
  const labels = (query: string) =>
    searchSettings(query).flatMap((g) => g.entries.map((e) => e.label));

  it("returns nothing for an empty query", () => {
    expect(searchSettings("  ")).toEqual([]);
  });

  it("finds a setting by a word people use for it", () => {
    expect(labels("dark mode")).toEqual(["Theme"]);
  });

  it("ranks a label that starts with the query first", () => {
    expect(labels("d")[0]).toBe("Delete account");
    const prefs = searchSettings("d").find((g) => g.page.id === "preferences");
    expect(prefs?.entries.map((e) => e.label).slice(0, 2)).toEqual([
      "Density",
      "Date format",
    ]);
  });

  it("ignores case and accents", () => {
    expect(labels("TIME ZÖNE")).toEqual(["Time zone"]);
  });

  it("groups by page in nav order", () => {
    const order = SETTINGS_PAGES.map((p) => p.id);
    const pages = searchSettings("e").map((g) => g.page.id);
    expect(pages.length).toBeGreaterThan(2);
    expect(pages).toEqual(order.filter((id) => pages.includes(id)));
  });
});

describe("opensSearch", () => {
  const key = (overrides: Partial<Parameters<typeof opensSearch>[0]>) => ({
    altKey: false,
    ctrlKey: false,
    defaultPrevented: false,
    key: "/",
    metaKey: false,
    target: null,
    ...overrides,
  });

  it("opens on a bare slash", () => {
    expect(opensSearch(key({}))).toBe(true);
  });

  it("stays shut with a modifier, another key, or an already-handled event", () => {
    expect(opensSearch(key({ metaKey: true }))).toBe(false);
    expect(opensSearch(key({ ctrlKey: true }))).toBe(false);
    expect(opensSearch(key({ key: "?" }))).toBe(false);
    expect(opensSearch(key({ defaultPrevented: true }))).toBe(false);
  });

  it("stays shut while typing in a field", () => {
    const field = { closest: () => ({}) } as unknown as EventTarget;
    expect(opensSearch(key({ target: field }))).toBe(false);
  });
});

describe("profile rules", () => {
  const saved = {
    email: "ada@keystoneui.io",
    jobTitle: "Engineer",
    name: "Ada Lovelace",
    phone: "",
  };

  it("accepts a complete profile with no phone", () => {
    expect(profileErrors(saved)).toEqual({});
  });

  it("names each problem on its field", () => {
    expect(
      profileErrors({ ...saved, email: "ada@", name: " ", phone: "12" })
    ).toEqual({
      email: "Enter an email address like name@example.com.",
      name: "Enter your name.",
      phone: "Enter a phone number with at least 7 digits, or leave it empty.",
    });
  });

  it("accepts a formatted international phone number", () => {
    expect(profileErrors({ ...saved, phone: "+44 (20) 7946-0958" })).toEqual(
      {}
    );
  });

  it("ignores whitespace nobody can see, so Save stays hidden", () => {
    expect(profileChanges(saved, { ...saved, name: "Ada Lovelace " })).toEqual(
      []
    );
    expect(profileChanges(saved, { ...saved, jobTitle: "CTO" })).toEqual([
      "jobTitle",
    ]);
  });
});

describe("preference formatting", () => {
  const date = new Date(Date.UTC(2026, 11, 31, 23, 30));

  it("writes the example date in each format, from UTC parts", () => {
    expect(formatDateExample("dmy", date)).toBe("31/12/2026");
    expect(formatDateExample("mdy", date)).toBe("12/31/2026");
    expect(formatDateExample("ymd", date)).toBe("2026-12-31");
  });

  it("labels a zone's offset at that moment, daylight saving included", () => {
    expect(timeZoneOffsetLabel("Asia/Kolkata", date)).toBe("UTC+5:30");
    expect(timeZoneOffsetLabel("Europe/London", date)).toBe("UTC");
    expect(
      timeZoneOffsetLabel("Europe/London", new Date(Date.UTC(2026, 6, 1)))
    ).toBe("UTC+1");
    expect(timeZoneOffsetLabel("Not/AZone", date)).toBe("UTC");
  });
});

describe("nameInitials", () => {
  // The avatars in People, the audit log and the profile header.
  it.each([
    ["Katherine Johnson", "KJ"],
    ["Christopher Alexander Montgomery III", "CM"],
    ["María José de la Cruz y Fernández", "MF"],
    ["Martin Luther King Jr.", "MK"],
    ["dana", "D"],
    ["  Sam   Lee ", "SL"],
    ["Sam Lee", "SL"],
    ["Ólafur Darri Ólafsson", "ÓÓ"],
    ["王秀英", "王"],
    ["نور الهدى عبد الرحمن", "ن"],
    ["🦊 Fox", "🦊"],
    ["👩🏽‍💻 Priya", "👩🏽‍💻"],
    ["", ""],
  ])("%j -> %j", (name, initials) => {
    expect(nameInitials(name)).toBe(initials);
  });
});

describe("firstGrapheme", () => {
  it("takes a whole emoji or accented letter, never half of one", () => {
    expect(firstGrapheme("🦊 Fox")).toBe("🦊");
    expect(firstGrapheme("éclair")).toBe("é");
    expect(firstGrapheme("")).toBe("");
  });
});
