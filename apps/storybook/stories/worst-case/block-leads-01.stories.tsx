import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { activityFor } from "../../../docs/demos/blocks/leads-01/lead-activity";
import { LeadDetail } from "../../../docs/demos/blocks/leads-01/lead-detail";
import {
  draftEmail,
  type SentEmail,
} from "../../../docs/demos/blocks/leads-01/lead-email";
import { LeadsView } from "../../../docs/demos/blocks/leads-01/leads-view";
import {
  type Lead,
  leads,
} from "../../../docs/demos/blocks/leads-01/mock-leads";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, FILE_NAMES, NAMES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { atViewport } from "./geometry";

/**
 * leads-01 under worst-case data: the list (empty, one lead, long owners)
 * and the lead record (a seven-figure deal, one seat, a long website, a
 * sent email to a long address with a long attachment name).
 *
 * What the block renders, and where it comes from:
 *
 * | Value                    | Source                          | Limit      |
 * | ------------------------ | ------------------------------- | ---------- |
 * | owner name               | `Lead.owner`                    | none found |
 * | value, weighted          | `Lead.value`, Intl USD          | none found |
 * | "N open leads", seats    | counts                          | none found |
 * | website                  | `LeadRecord.website`, editable  | none found |
 * | contact's first name     | `Lead.contact.name`             | none found |
 * | email To, attachments    | the composer, free entry        | none found |
 */
const meta = {
  title: "Testing/Worst case/Blocks/Leads01",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const noop = () => undefined;

const OPEN_LEAD = leads.find((lead) => lead.stage === "proposal") ?? leads[0];

const WORST_CASE_LEAD: Lead = {
  ...OPEN_LEAD,
  contact: { name: "Dr. Amara Patel", role: "Chief Financial Officer" },
  owner: NAMES.withSuffix,
  record: {
    ...OPEN_LEAD.record,
    seats: 1,
    website: "northwind-industries-holdings-international.example.com",
  },
  value: 1_250_000,
};

const SENT: SentEmail[] = [
  {
    at: "Today",
    attachments: [FILE_NAMES.document],
    bcc: [],
    body: "Following up on the proposal.",
    cc: [EMAILS.plusAddressed],
    id: "wc-email",
    subject: "Proposal for the Northwind Industries Holdings rollout",
    to: [EMAILS.long],
  },
];

/** A list frame: LeadsView fills its parent's height. */
function ListFrame({ list }: { list: readonly Lead[] }) {
  return (
    <WorstCaseFrame width="wide">
      <div className="h-[720px]">
        <LeadsView leads={list} />
      </div>
    </WorstCaseFrame>
  );
}

/**
 * A view with no leads of its own (a new workspace) says so, rather than
 * showing a bare header over a row of Calculate footers.
 */
export const EmptyView: Story = {
  render: () => <ListFrame list={[]} />,
  play: async ({ canvasElement }) => {
    await atViewport(1280, 900, async () => {
      await expect(
        await within(canvasElement).findByText("No leads yet")
      ).toBeVisible();
    });
  },
};

/** One open lead is "1 open lead". */
export const OneLead: Story = {
  render: () => <ListFrame list={[WORST_CASE_LEAD]} />,
  play: async ({ canvasElement }) => {
    await atViewport(1280, 900, async () => {
      const canvas = within(canvasElement);
      await expect(await canvas.findByText("1 open lead")).toBeVisible();
      // The owner's name ends in an ellipsis in its column, with a title.
      const owner = canvasElement.querySelector<HTMLElement>(
        `tbody [title="${NAMES.withSuffix}"]`
      );
      if (!owner) {
        throw new Error("owner name has no title");
      }
      await expect(getComputedStyle(owner).textOverflow).toBe("ellipsis");
    });
  },
};

function Record() {
  return (
    <LeadDetail
      emails={SENT}
      lead={WORST_CASE_LEAD}
      onClose={noop}
      onEdit={noop}
      onSendEmail={noop}
      onStageChange={noop}
      position="1 of 1"
    />
  );
}

/**
 * The record at 1280px in the 1,024px the sidebar leaves: the details panel
 * at its default 380px, so the overview tiles share what is left. A
 * $1,250,000 deal reads on one line in its tile.
 */
export const RecordDesktop: Story = {
  render: () => (
    <WorstCaseFrame width="wide">
      <div className="flex h-[900px] w-[1024px] max-w-full flex-col">
        <Record />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(1280, 1000, async () => {
      await layoutSettled();
      const values = [
        ...canvasElement.querySelectorAll<HTMLElement>(
          '[data-slot="stat-value"]'
        ),
      ];
      const broken = values
        .filter(
          (value) =>
            value.getBoundingClientRect().height >
            Number.parseFloat(getComputedStyle(value).lineHeight) * 1.5
        )
        .map((value) => value.textContent);
      await expect(broken).toEqual([]);
      const canvas = within(canvasElement);
      await expect(canvas.getAllByText(/· 1 seat$/).length).toBeGreaterThan(0);
      await expect(
        canvasElement.querySelector(
          '[title="northwind-industries-holdings-international.example.com"]'
        )
      ).not.toBe(null);
    });
  },
};

/** A details row's hover fill bleeds 8px past the list on purpose. */
const FACT_ROW = '[class~="group/fact"]';

/**
 * No overflow in the record, leaving out the details rows' deliberate 8px
 * bleed; each row's value is checked to fit on its own instead.
 */
function expectRecordFits(canvasElement: HTMLElement) {
  expectNoOverflow(worstCaseRoot(canvasElement), { ignore: FACT_ROW });
  const spilled = [
    ...canvasElement.querySelectorAll<HTMLElement>(`${FACT_ROW} dd`),
  ]
    .filter((value) => value.scrollWidth > value.clientWidth + 1)
    .map((value) => value.textContent);
  if (spilled.length > 0) {
    throw new Error(`details values spill: ${spilled.join(" | ")}`);
  }
}

/**
 * The record on a phone, stacked: the stage stepper's five labels, the
 * record's tabs, then the activity feed with an email sent to a long
 * address.
 */
export const RecordPhone: Story = {
  render: () => (
    <WorstCaseFrame width="phone">
      <div className="flex h-[1400px] flex-col">
        <Record />
      </div>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(375, 900, async () => {
      await layoutSettled();
      const stepper = canvasElement.querySelector(
        'ol[aria-label="Pipeline stage"]'
      );
      const clipped = [...(stepper?.querySelectorAll("li") ?? [])]
        .filter((step) => step.scrollWidth > step.clientWidth + 1)
        .map((step) => step.textContent);
      await expect(clipped).toEqual([]);
      expectRecordFits(canvasElement);

      await userEvent.click(
        within(canvasElement).getByRole("tab", { name: /Activit/ })
      );
      await waitFor(() =>
        expect(
          within(canvasElement).getAllByText(/emailed/).length
        ).toBeGreaterThan(0)
      );
      await layoutSettled();
      // The sent email's entry names its long recipient, and still fits.
      await expect(
        canvasElement.querySelector('section[aria-label="Activity"]')
          ?.textContent
      ).toContain(`emailed ${EMAILS.long} about`);
      expectRecordFits(canvasElement);
    });
  },
};

/**
 * The contact's first name, in the drafted email and the activity feed,
 * from "Dr. Amara Patel" and from a name typed with a leading space.
 */
export const FirstNames: Story = {
  render: () => <div />,
  play: async () => {
    await expect(draftEmail(WORST_CASE_LEAD).split("\n")[0]).toBe("Hi Amara,");
    const spaced = {
      ...WORST_CASE_LEAD,
      contact: { ...WORST_CASE_LEAD.contact, name: "  Amara Patel" },
    };
    await expect(draftEmail(spaced).split("\n")[0]).toBe("Hi Amara,");
    // "emailed Amara about", never "emailed Dr. about". The contact's full
    // name is still the object of "added a contact".
    const verbs = activityFor(WORST_CASE_LEAD).map((entry) => entry.verb);
    await expect(verbs.filter((verb) => verb.includes("Dr."))).toEqual([]);
    await expect(verbs).toContain("emailed Amara about");
  },
};
