export type LeadStage =
  | "new"
  | "qualified"
  | "proposal"
  | "negotiation"
  | "won"
  | "lost";

export type LeadSource = "Referral" | "Event" | "Partner" | "Email" | "Website";

export const LEAD_TAGS = ["Hot", "Enterprise", "Upsell", "Partner"] as const;
export type LeadTag = (typeof LEAD_TAGS)[number];

export interface Lead {
  company: string;
  contact: { name: string; role: string };
  /** Days from first touch to close, for won leads only. */
  daysToClose: number | null;
  expectedClose: string;
  id: string;
  /** 0 to 6: picks one of the chart tokens for the company mark. */
  mark: number;
  nextStep: string;
  owner: string;
  probability: number;
  /** Days since the last logged activity. */
  quietFor: number;
  /** Shown on the record page. */
  record: LeadRecord;
  source: LeadSource;
  stage: LeadStage;
  /** Editable labels. The original sales relationship is independent. */
  tags?: readonly LeadTag[];
  upsell: boolean;
  /** For an upsell, the id of the won lead it grows from; null otherwise. */
  upsellOf: string | null;
  /** Annual contract value in whole dollars. */
  value: number;
}

export interface LeadRecord {
  /** Days since the lead was created. */
  ageDays: number;
  createdOn: string;
  employees: string;
  history: { at: string; by: string; label: string; stage: LeadStage }[];
  key: string;
  location: string;
  nextStepDue: string;
  plan: string;
  seats: number;
  /** The address without its scheme; null once removed. */
  website: string | null;
}

/** Older data only carries the original upsell flag. */
export function leadTags(lead: Lead): readonly LeadTag[] {
  return lead.tags ?? (lead.upsell ? ["Upsell"] : []);
}

/** Record and bulk edits share the same overlay on the fixture. */
export interface LeadEdit {
  expectedClose?: string;
  owner?: string;
  stage?: LeadStage;
  tags?: readonly LeadTag[];
  website?: string | null;
}

export const CURRENT_USER = "Ada Okonkwo";

export const STAGE_PROBABILITY: Record<LeadStage, number> = {
  lost: 0,
  negotiation: 75,
  new: 10,
  proposal: 50,
  qualified: 25,
  won: 100,
};

const COMPANIES = [
  "Northwind Freight",
  "Bluefin Studio",
  "Halcyon Research",
  "Copperleaf Dental",
  "Orchard Analytics",
  "Pinewood Supply",
  "Meridian Clinics",
  "Saltmarsh Brewing",
  "Atlas Payroll",
  "Kestrel Robotics",
  "Lumen Optics",
  "Harbor & Pine Legal",
  "Verdant Farms",
  "Quillstone Press",
  "Ironbark Construction",
  "Tidewater Insurance",
  "Foxglove Pharmacy",
  "Granite Peak Outfitters",
  "Silverline Transit",
  "Ember Coffee Co.",
  "Brightwater Utilities",
  "Cobalt Security",
  "Juniper Learning",
  "Redwood Capital Partners",
  "Mosaic Interiors",
  "Polaris Logistics",
  "Wren Veterinary",
  "Summit Sports Medicine",
  "Driftwood Hotels",
  "Larkspur Florals",
  "Obsidian Games",
  "Clearview Optometry",
];

const PEOPLE = [
  "Maya Lindqvist",
  "Tomás Ferreira",
  "Priya Raman",
  "Jonah Whitaker",
  "Leila Haddad",
  "Kwame Mensah",
  "Ingrid Solberg",
  "Diego Alvarez",
  "Hana Kobayashi",
  "Owen Gallagher",
  "Zara Qureshi",
  "Mateus Costa",
  "Elif Demir",
  "Noah Brennan",
  "Sofia Marchetti",
  "Ravi Iyer",
];

const ROLES = [
  "Founder & CEO",
  "COO",
  "Head of Operations",
  "VP Sales",
  "Head of Finance",
  "Revenue Operations Lead",
  "Head of Customer Success",
  "IT Director",
];

/** Everyone a lead can be assigned to. */
export const OWNERS = [
  CURRENT_USER,
  "Bruno Silva",
  "Chen Wei",
  "Dana Fischer",
] as const;

const NEXT_STEPS: Record<LeadStage, string[]> = {
  lost: ["Revisit next quarter", "Send a short exit survey"],
  negotiation: [
    "Agree the start date",
    "Send the order form",
    "Confirm seats and billing",
  ],
  new: [
    "Qualify on a first call",
    "Reply to their enquiry",
    "Book a discovery call",
  ],
  proposal: [
    "Walk their CFO through the quote",
    "Follow up on the proposal",
    "Price the extra seats",
  ],
  qualified: [
    "Run the product demo",
    "Loop in their IT lead",
    "Send pricing for their team size",
  ],
  won: ["Hand over to onboarding", "Schedule the kickoff"],
};

const STAGES: LeadStage[] = [
  "qualified",
  "negotiation",
  "proposal",
  "new",
  "qualified",
  "new",
  "proposal",
  "negotiation",
  "won",
  "qualified",
  "new",
  "lost",
  "proposal",
  "negotiation",
  "qualified",
  "won",
];

const SOURCES: LeadSource[] = [
  "Referral",
  "Event",
  "Referral",
  "Website",
  "Partner",
  "Email",
  "Referral",
  "Website",
];

const MONTHS = ["Nov", "Dec", "Jan", "Feb"];

const PLANS = ["Starter", "Growth", "Scale"];
const EMPLOYEES = ["1-10", "11-100", "101-500", "501-1,000"];
const CITIES = [
  "Chicago, United States",
  "Lisbon, Portugal",
  "Toronto, Canada",
  "Berlin, Germany",
  "Austin, United States",
  "Oslo, Norway",
  "Melbourne, Australia",
];
export const OPEN_STAGES: LeadStage[] = [
  "new",
  "qualified",
  "proposal",
  "negotiation",
];
const STAGE_NAME: Record<LeadStage, string> = {
  lost: "Lost",
  negotiation: "Negotiation",
  new: "New",
  proposal: "Proposal",
  qualified: "Qualified",
  won: "Won",
};

/** The fixture's today, Nov 28, 2026, as days after Sep 1. */
const TODAY_DAY = 88;

/** Sep 1, 2026 plus `days`, formatted like the rest of the fixture. */
function dayOf(days: number) {
  const date = new Date(Date.UTC(2026, 8, 1 + days));
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
    year: "numeric",
  });
}

/** Days since anything happened: the first nine leads are active. */
const quietDaysOf = (index: number) =>
  index < 9 ? 0 : Math.floor((index - 6) / 3);

function recordFor(
  index: number,
  company: string,
  stage: LeadStage,
  value: number,
  owner: string,
  quietFor: number
): LeadRecord {
  // The stages the lead passed through, oldest last, one step every few days.
  const reached =
    stage === "won" || stage === "lost"
      ? [...OPEN_STAGES, stage]
      : OPEN_STAGES.slice(0, OPEN_STAGES.indexOf(stage) + 1);
  const moves = reached.length - 1;
  // Created between Sep 21 and today (day 88, Nov 28), late enough in the
  // spread that the date filter's presets each find leads, and early enough
  // that every move fits, at least three days apart, before the lead went
  // quiet.
  const lastMove = TODAY_DAY - quietFor;
  const latest = lastMove - moves * 3;
  const createdDay = latest - ((index * 17) % (latest - 19));
  const gap = moves
    ? Math.min(6, Math.floor((lastMove - createdDay) / moves))
    : 0;
  const ageDays = TODAY_DAY - createdDay;
  const history = reached
    .map((step, i) => ({
      at: dayOf(createdDay + i * gap),
      by: owner,
      label:
        i === 0
          ? `Created in ${STAGE_NAME[step]}`
          : `Moved to ${STAGE_NAME[step]}`,
      stage: step,
    }))
    .reverse();
  const plan = PLANS[index % PLANS.length];
  return {
    ageDays,
    createdOn: dayOf(createdDay),
    employees: EMPLOYEES[(index * 3) % EMPLOYEES.length],
    history,
    key: `LD-${1001 + index}`,
    location: CITIES[index % CITIES.length],
    nextStepDue: dayOf(TODAY_DAY + (index % 9)),
    plan,
    seats: Math.max(3, Math.round(value / (plan === "Scale" ? 3600 : 360))),
    website: `${company
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "")
      .slice(0, 18)}.example.com`,
  };
}

/**
 * Deterministic fixture: the same 32 leads on every render, so screenshots
 * and the server render agree.
 */
const base: Omit<Lead, "upsellOf">[] = COMPANIES.map((company, index) => {
  const stage = STAGES[(index * 5) % STAGES.length];
  const value = (((index * 7919) % 97) + 4) * 960;
  const month = MONTHS[(index * 3) % MONTHS.length];
  const day = ((index * 11) % 27) + 1;
  const year = month === "Nov" || month === "Dec" ? 2026 : 2027;
  const steps = NEXT_STEPS[stage];
  return {
    company,
    contact: {
      name: PEOPLE[(index * 3) % PEOPLE.length],
      role: ROLES[(index * 5) % ROLES.length],
    },
    daysToClose: stage === "won" ? 28 + ((index * 13) % 40) : null,
    expectedClose: `${month} ${day}, ${year}`,
    id: `lead_${String(index + 1).padStart(3, "0")}`,
    mark: index % 7,
    nextStep: steps[index % steps.length],
    owner: OWNERS[(index * 7) % OWNERS.length],
    probability: STAGE_PROBABILITY[stage],
    quietFor: quietDaysOf(index),
    source: SOURCES[index % SOURCES.length],
    stage,
    tags: index % 6 === 0 ? ["Upsell"] : [],
    upsell: index % 6 === 0,
    value,
    record: recordFor(
      index,
      company,
      stage,
      value,
      OWNERS[(index * 7) % OWNERS.length],
      quietDaysOf(index)
    ),
  };
});

const wonFirstTime = base.filter(
  (lead) => lead.stage === "won" && !lead.upsell
);

/**
 * An upsell sells more to a customer you already won, so each one takes the
 * company of an earlier won lead and points back at it.
 */
export const leads: Lead[] = base.map((lead, index) => {
  if (!lead.upsell || wonFirstTime.length === 0) {
    return { ...lead, upsellOf: null };
  }
  const origin = wonFirstTime[(index / 6) % wonFirstTime.length];
  return {
    ...lead,
    company: origin.company,
    mark: origin.mark,
    record: { ...lead.record, website: origin.record.website },
    upsellOf: origin.id,
  };
});
