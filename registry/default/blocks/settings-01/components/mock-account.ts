import type { Profile, Session } from "@/components/settings-model";

/**
 * The demo's "now", fixed so the sessions read the same on every visit and the
 * server and the browser render the same text. In an app, drop it and pass
 * real timestamps.
 */
export const DEMO_NOW = Date.UTC(2026, 10, 29, 12);
const HOUR = 60 * 60 * 1000;

export const SAVED_PROFILE: Profile = {
  email: "ada@keystoneui.io",
  name: "Ada Lovelace",
};

export const SESSIONS: Session[] = [
  {
    current: true,
    device: "Chrome on macOS",
    id: "s1",
    lastActiveAt: DEMO_NOW,
    location: "London, UK",
  },
  {
    current: false,
    device: "Safari on iPhone",
    id: "s2",
    lastActiveAt: DEMO_NOW - 2 * HOUR,
    location: "London, UK",
  },
  {
    current: false,
    device: "Firefox on Windows",
    id: "s3",
    lastActiveAt: DEMO_NOW - 3 * 24 * HOUR,
    location: "Bucharest, RO",
  },
];

export const NOTIFICATIONS = [
  {
    description: "Sign-ins from a new device or location.",
    id: "security",
    label: "Security alerts",
    locked: true,
  },
  {
    description: "A weekly summary of activity across your workspaces.",
    id: "digest",
    label: "Weekly digest",
    locked: false,
  },
  {
    description: "Product updates and the occasional announcement.",
    id: "product",
    label: "Product news",
    locked: false,
  },
] as const;
