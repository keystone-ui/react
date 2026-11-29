import { money, STAGE } from "@/components/lead-format";
import type { Lead, LeadStage } from "@/components/mock-leads";

export type ActivityKind =
  | "email"
  | "meeting"
  | "call"
  | "note"
  | "task"
  | "deal"
  | "stage";

/** The filters in the activity header, in menu order. */
export const ACTIVITY_KINDS: { kind: ActivityKind; label: string }[] = [
  { kind: "email", label: "Emails" },
  { kind: "meeting", label: "Meetings" },
  { kind: "call", label: "Calls" },
  { kind: "note", label: "Notes" },
  { kind: "task", label: "Tasks" },
  { kind: "deal", label: "Proposals and contracts" },
  { kind: "stage", label: "Stage changes" },
];

export interface LeadActivity {
  /** Who did it: a person, or the company itself (a payment, a signature). */
  actor: string;
  actorKind: "person" | "company";
  /** Muted words after the object, such as a call's length. */
  detail?: string;
  id: string;
  /** Midday UTC on the day, as an ISO string. */
  iso: string;
  kind: ActivityKind;
  /** The thing it happened to, shown as a link: a subject, a document. */
  object?: string;
  /** What they did, read after the actor's name: "emailed Priya about". */
  verb: string;
}

/** The demo's today: the same day the fixture counts its dates up to. */
export const TODAY = new Date(Date.UTC(2026, 10, 28, 12));
const DAY = 86_400_000;

function isoOf(date: Date) {
  return date.toISOString();
}

const SUBJECTS = [
  ["Introductions", "Next steps after our call"],
  ["Quick question about your team", "Following up"],
  ["Pricing for your team", "Notes from today"],
];
const MEETINGS = ["Discovery call", "Product demo", "Security review"];
const NOTES = ["Budget confirmed", "Pricing questions", "Decision process"];
const TASKS = [
  "Send case studies",
  "Share the security pack",
  "Book a demo with the team",
];
const ARRIVALS: Record<Lead["source"], string> = {
  Email: "a reply to the newsletter",
  Event: "a booth scan at an event",
  Partner: "a partner introduction",
  Referral: "a customer referral",
  Website: "the contact form",
};
const LOST_REASONS = ["went with another vendor", "no budget this year"];

/**
 * A believable activity feed for a lead, newest first: the emails, calls,
 * meetings and documents around each stage it passed through. Built from the
 * fixture, so the same lead always shows the same feed.
 */
export function activityFor(lead: Lead): LeadActivity[] {
  const seed = Number(lead.id.replace(/\D/g, "")) || 0;
  const first = lead.contact.name.split(" ")[0];
  const owner = lead.owner;
  const [opener, follow] = SUBJECTS[seed % SUBJECTS.length];
  const entries: (Omit<LeadActivity, "id" | "iso"> & { at: number })[] = [];
  const push = (at: number, entry: Omit<LeadActivity, "id" | "iso">) => {
    if (at <= TODAY.getTime()) {
      entries.push({ at, ...entry });
    }
  };

  // The fixture's history runs newest first; walk it oldest first.
  const steps = [...lead.record.history].reverse();
  for (const [index, step] of steps.entries()) {
    const at = new Date(`${step.at} 12:00 UTC`).getTime();
    const hours = (h: number) => at + h * 3_600_000;
    pushStep(step.stage, index === 0, at);
    switch (step.stage) {
      case "new":
        push(hours(2), {
          actor: owner,
          actorKind: "person",
          kind: "email",
          object: opener,
          verb: `emailed ${first} about`,
        });
        push(hours(26), {
          actor: lead.contact.name,
          actorKind: "person",
          kind: "email",
          object: opener,
          verb: "replied to",
        });
        break;
      case "qualified":
        push(hours(3), {
          actor: owner,
          actorKind: "person",
          detail: `${12 + (seed % 5) * 6} min`,
          kind: "call",
          verb: `logged a call with ${first}`,
        });
        push(hours(50), {
          actor: owner,
          actorKind: "person",
          kind: "meeting",
          object: MEETINGS[seed % MEETINGS.length],
          verb: `met ${first} for`,
        });
        push(hours(52), {
          actor: owner,
          actorKind: "person",
          kind: "note",
          object: NOTES[seed % NOTES.length],
          verb: "added a note",
        });
        break;
      case "proposal":
        push(hours(4), {
          actor: owner,
          actorKind: "person",
          kind: "deal",
          object: `PR-${2000 + seed} · ${money.format(lead.value)} / yr`,
          verb: "sent proposal",
        });
        push(hours(30), {
          actor: lead.contact.name,
          actorKind: "person",
          kind: "deal",
          object: `PR-${2000 + seed}`,
          verb: "viewed proposal",
        });
        push(hours(72), {
          actor: owner,
          actorKind: "person",
          kind: "task",
          object: TASKS[seed % TASKS.length],
          verb: "completed",
        });
        break;
      case "negotiation":
        push(hours(5), {
          actor: lead.contact.name,
          actorKind: "person",
          kind: "email",
          object: follow,
          verb: "emailed you about",
        });
        push(hours(28), {
          actor: owner,
          actorKind: "person",
          kind: "email",
          object: follow,
          verb: `emailed ${first} about`,
        });
        push(hours(75), {
          actor: owner,
          actorKind: "person",
          detail: `${20 + (seed % 4) * 5} min`,
          kind: "call",
          verb: `logged a call with ${first}`,
        });
        break;
      case "won":
        push(hours(1), {
          actor: lead.company,
          actorKind: "company",
          kind: "deal",
          object: `CT-${1000 + seed} · ${money.format(lead.value)} / yr`,
          verb: "signed contract",
        });
        break;
      case "lost":
        push(hours(1), {
          actor: owner,
          actorKind: "person",
          detail: LOST_REASONS[seed % LOST_REASONS.length],
          kind: "note",
          object: "Lost reason",
          verb: "added a note",
        });
        break;
      default:
        break;
    }
  }

  // How the lead arrived, just before it was created.
  const createdAt = new Date(`${steps[0]?.at} 12:00 UTC`).getTime();
  if (steps.length > 0) {
    push(createdAt - 3_600_000, {
      actor: lead.contact.name,
      actorKind: "person",
      kind: "note",
      object: ARRIVALS[lead.source],
      verb: "came in through",
    });
    push(createdAt + 600_000, {
      actor: owner,
      actorKind: "person",
      kind: "note",
      object: `${lead.contact.name}, ${lead.contact.role}`,
      verb: "added a contact",
    });
  }

  const last = steps.at(-1);
  const lastAt = last ? new Date(`${last.at} 12:00 UTC`).getTime() : 0;
  if (last && last.stage !== "won" && last.stage !== "lost") {
    // An open lead keeps moving: a touch every few days up to today.
    let at = lastAt + 4 * DAY;
    let turn = seed;
    while (at <= TODAY.getTime() - DAY) {
      push(at, followUp(turn));
      at += (3 + (turn % 4)) * DAY;
      turn += 1;
    }
  } else if (last?.stage === "won") {
    // A won lead becomes a customer: onboarding, then the first invoices.
    const quarter = Math.round(lead.value / 4);
    push(lastAt + 2 * DAY, {
      actor: owner,
      actorKind: "person",
      kind: "email",
      object: "Welcome aboard",
      verb: `emailed ${first} about`,
    });
    push(lastAt + 3 * DAY, {
      actor: owner,
      actorKind: "person",
      kind: "meeting",
      object: "Onboarding kickoff",
      verb: `met ${first} for`,
    });
    for (let n = 0; n < 3; n += 1) {
      const invoice = `INV-${String(seed * 3 + n + 1).padStart(5, "0")}`;
      push(lastAt + (5 + n * 30) * DAY, {
        actor: owner,
        actorKind: "person",
        kind: "deal",
        object: `${invoice} · ${money.format(quarter)}`,
        verb: "sent invoice",
      });
      push(lastAt + (9 + n * 30) * DAY, {
        actor: lead.company,
        actorKind: "company",
        kind: "deal",
        object: invoice,
        verb: `paid ${money.format(quarter)} for`,
      });
    }
  }

  function followUp(turn: number): Omit<LeadActivity, "id" | "iso"> {
    switch (turn % 5) {
      case 0:
        return {
          actor: owner,
          actorKind: "person",
          kind: "email",
          object: follow,
          verb: `emailed ${first} about`,
        };
      case 1:
        return {
          actor: lead.contact.name,
          actorKind: "person",
          kind: "email",
          object: follow,
          verb: "replied to",
        };
      case 2:
        return {
          actor: owner,
          actorKind: "person",
          detail: `${10 + (turn % 3) * 8} min`,
          kind: "call",
          verb: `logged a call with ${first}`,
        };
      case 3:
        return {
          actor: owner,
          actorKind: "person",
          kind: "task",
          object: TASKS[turn % TASKS.length],
          verb: "completed",
        };
      default:
        return {
          actor: owner,
          actorKind: "person",
          kind: "note",
          object: NOTES[turn % NOTES.length],
          verb: "added a note",
        };
    }
  }

  function pushStep(stage: LeadStage, created: boolean, at: number) {
    const label = STAGE[stage].label;
    let verb = `moved it to ${label}`;
    if (created) {
      verb = `created the lead in ${label}`;
    } else if (stage === "won") {
      verb = "won the lead";
    } else if (stage === "lost") {
      verb = "marked the lead lost";
    }
    push(at, { actor: owner, actorKind: "person", kind: "stage", verb });
  }

  return entries
    .sort((a, b) => b.at - a.at)
    .map(({ at, ...entry }, index) => ({
      ...entry,
      id: `${lead.id}-${index}`,
      iso: isoOf(new Date(at)),
    }));
}

const MONTH = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
});
const MONTH_YEAR = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
  year: "numeric",
});
export const FULL_DATE = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
  year: "numeric",
});

/** "This week", "Earlier this month", then the month ("September"). */
export function periodOf(iso: string) {
  const date = new Date(iso);
  const days = Math.floor((TODAY.getTime() - date.getTime()) / DAY);
  const sameMonth =
    date.getUTCFullYear() === TODAY.getUTCFullYear() &&
    date.getUTCMonth() === TODAY.getUTCMonth();
  if (sameMonth) {
    return days < 7 ? "This week" : "Earlier this month";
  }
  return date.getUTCFullYear() === TODAY.getUTCFullYear()
    ? MONTH.format(date)
    : MONTH_YEAR.format(date);
}

/** "Today", "3 days ago", "2 weeks ago", "1 month ago". */
export function relativeTime(iso: string) {
  const days = Math.floor((TODAY.getTime() - new Date(iso).getTime()) / DAY);
  if (days <= 0) {
    return "Today";
  }
  if (days === 1) {
    return "Yesterday";
  }
  if (days < 7) {
    return `${days} days ago`;
  }
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? "1 week ago" : `${weeks} weeks ago`;
  }
  const months = Math.floor(days / 30);
  return months === 1 ? "1 month ago" : `${months} months ago`;
}
