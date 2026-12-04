import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";

import { AiAgentsPage } from "../../../docs/demos/blocks/settings-02/ai-agents-page";
import { ApiKeysPage } from "../../../docs/demos/blocks/settings-02/api-keys-page";
import { AppsPage } from "../../../docs/demos/blocks/settings-02/apps-page";
import { AuditLogPage } from "../../../docs/demos/blocks/settings-02/audit-log-page";
import type { AuditEvent } from "../../../docs/demos/blocks/settings-02/billing-model";
import { BillingPage } from "../../../docs/demos/blocks/settings-02/billing-page";
import { GeneralPage } from "../../../docs/demos/blocks/settings-02/general-page";
import {
  AGENTS,
  APP_CONNECTIONS,
  APPS,
} from "../../../docs/demos/blocks/settings-02/mock-integrations";
import {
  API_KEYS,
  CURRENT_MEMBER_ID,
  DEMO_NOW_MS,
  INVITES,
  INVOICES,
  MEMBERS,
  PAYMENT_CARDS,
  SAVED_BILLING,
  SAVED_PROFILE,
  SAVED_SECURITY,
  SAVED_WORKSPACE,
  SESSIONS,
  TAGS,
  WEBHOOKS,
} from "../../../docs/demos/blocks/settings-02/mock-settings";
import {
  LOST_REASONS,
  STAGES,
} from "../../../docs/demos/blocks/settings-02/mock-workflow";
import { PeoplePage } from "../../../docs/demos/blocks/settings-02/people-page";
import { ProfilePage } from "../../../docs/demos/blocks/settings-02/profile-page";
import { SecurityPage } from "../../../docs/demos/blocks/settings-02/security-page";
import { StatusesPage } from "../../../docs/demos/blocks/settings-02/statuses-page";
import { TagsPage } from "../../../docs/demos/blocks/settings-02/tags-page";
import { expectNoOverflow, layoutSettled } from "./assertions";
import { EMAILS, INITIALS, NAMES, URLS } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { animationsFinished, atViewport, expectNoOverlap } from "./geometry";

/**
 * settings-02 under worst-case data. Each page takes its data as props from
 * the shell's `useSettingsState`, so these stories render the pages
 * directly with worst-case records, on a 320px phone unless noted.
 *
 * What the block renders, and where it comes from:
 *
 * | Value                      | Source                         | Limit      |
 * | -------------------------- | ------------------------------ | ---------- |
 * | member name, email         | `Member`                       | none found |
 * | avatar initials            | `nameInitials(name)`           | none found |
 * | invite email               | `Invite.email`                 | none found |
 * | profile email (confirm)    | `AccountProfile.email`         | regex only |
 * | workspace name (confirm)   | `WorkspaceDetails.name`        | none found |
 * | session device             | `Session.device`               | none found |
 * | audit actor, target, IP    | `AuditEvent`                   | none found |
 * | audit before/after         | `AuditEvent.changes`           | none found |
 * | app name, initial          | `App.name`                     | none found |
 * | webhook URL                | `Webhook.url`                  | none found |
 * | record, seat, convo counts | `Tag.count`, `Stage.count`, …  | none found |
 */
const meta = {
  title: "Testing/Worst case/Blocks/Settings02",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const noop = () => undefined;

const WORST_CASE_MEMBERS = [
  { ...MEMBERS[0], email: EMAILS.long, name: NAMES.withSuffix },
  { ...MEMBERS[1], email: EMAILS.plusAddressed, name: NAMES.emojiFirst },
  { ...MEMBERS[2], email: EMAILS.shortest, name: NAMES.lowercase },
  { ...MEMBERS[3], name: NAMES.particles },
  { ...MEMBERS[4], name: NAMES.cjk },
];

const EXPECTED_INITIALS = [
  INITIALS.withSuffix,
  INITIALS.emojiFirst,
  "D",
  "MF",
  INITIALS.cjk,
];

const WORST_CASE_INVITES = [
  { ...INVITES[0], email: EMAILS.long },
  { ...INVITES[1], email: EMAILS.manySubdomains },
];

/**
 * People: the members table and the invitations list. Names and emails end
 * in an ellipsis on a phone, with the full value a hover away; an invite's
 * address must not run under its Resend and Revoke buttons.
 */
export const PeoplePhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <PeoplePage
        allowedDomains={[]}
        currentMemberId={WORST_CASE_MEMBERS[0].id}
        description="Who can sign in to this workspace."
        invites={WORST_CASE_INVITES}
        members={WORST_CASE_MEMBERS}
        onInvitesChange={noop}
        onMembersChange={noop}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 900, async () => {
      await layoutSettled();
      const initials = [
        ...canvasElement.querySelectorAll("tbody [data-slot=avatar-fallback]"),
      ].map((element) => element.textContent);
      await expect(initials).toEqual(EXPECTED_INITIALS);
      // The full name and address of a cut-short row.
      await expect(
        canvasElement.querySelector(`[title="${EMAILS.long}"]`)
      ).not.toBe(null);
      await expect(
        canvasElement.querySelector(`[title^="${NAMES.withSuffix}"]`)
      ).not.toBe(null);
      const invites = [
        ...canvasElement.querySelectorAll(
          '[role="listitem"][data-slot="item"]'
        ),
      ];
      for (const item of invites) {
        const title = item.querySelector("[data-slot=item-title]");
        if (!title) {
          throw new Error("invite without a title");
        }
        expectNoOverlap(title, [
          ...item.querySelectorAll("[data-slot=item-actions] button"),
        ]);
      }
      // Each address cut short carries itself in full as a title.
      await expect(
        invites.map((item) => {
          const title = item.querySelector("[data-slot=item-title]");
          return title?.getAttribute("title") === title?.textContent;
        })
      ).toEqual(invites.map(() => true));
      expectNoOverflow(worstCaseRoot(canvasElement));

      // A pasted query that matches no one is echoed back in the table
      // without widening it.
      const search = within(canvasElement).getByLabelText("Search members");
      await userEvent.type(search, `${EMAILS.long}x`);
      const table = await waitFor(() => {
        const cell = within(canvasElement).getByText(/^No one matches/);
        return cell.closest<HTMLElement>('[data-slot="table-container"]');
      });
      await layoutSettled();
      await expect(table?.scrollWidth).toBeLessThanOrEqual(
        table?.clientWidth ?? 0
      );
    });
  },
};

async function openedDialog(canvasElement: HTMLElement, trigger: string) {
  await userEvent.click(
    within(canvasElement).getByRole("button", { name: trigger })
  );
  const dialog = await waitFor(() => {
    const element = document.querySelector<HTMLElement>(
      '[data-slot="alert-dialog-content"]'
    );
    if (!element) {
      throw new Error("dialog not open");
    }
    return element;
  });
  await animationsFinished(dialog);
  await layoutSettled();
  return dialog;
}

/**
 * The delete-account dialog asks for the account's email typed back, so
 * the address must be readable in full inside a 288px dialog.
 */
export const DeleteAccountPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <ProfilePage
        description="Your name and how teammates reach you."
        onSave={noop}
        saved={{ ...SAVED_PROFILE, email: EMAILS.long, name: NAMES.particles }}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 700, async () => {
      const dialog = await openedDialog(canvasElement, "Delete account");
      expectNoOverflow(dialog);
      await userEvent.keyboard("{Escape}");
    });
  },
};

const LONG_WORKSPACE = "Northwind-Industries-Holdings-International-Operations";

/** The same check for the workspace name in the delete-workspace dialog. */
export const DeleteWorkspacePhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <GeneralPage
        currentMemberId={CURRENT_MEMBER_ID}
        description="The workspace's name and address."
        icon={null}
        members={MEMBERS}
        onIconChange={noop}
        onSave={noop}
        onTransfer={noop}
        saved={{ ...SAVED_WORKSPACE, name: LONG_WORKSPACE }}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 700, async () => {
      const dialog = await openedDialog(canvasElement, "Delete workspace");
      expectNoOverflow(dialog);
      await userEvent.keyboard("{Escape}");
    });
  },
};

/**
 * Your sessions on a phone: a long device name beside "This device" must not
 * push Sign out behind a sideways scroll.
 */
export const SessionsPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <SecurityPage
        description="Sign-in rules for everyone."
        members={MEMBERS}
        onChange={noop}
        onSessionsChange={noop}
        sessions={[
          { ...SESSIONS[0], device: "Microsoft Edge on Windows 11" },
          ...SESSIONS.slice(1),
          {
            current: false,
            device: "Keystone for Android on Samsung Galaxy Z Fold6",
            id: "wc-s",
            lastActiveAt: DEMO_NOW_MS - 3_600_000,
            location: "Saint-Rémy-de-Provence, France",
          },
        ]}
        settings={SAVED_SECURITY}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 900, async () => {
      await layoutSettled();
      const table = within(canvasElement)
        .getByRole("button", { name: /^Sign out Keystone/ })
        .closest<HTMLElement>('[data-slot="table-container"]');
      if (!table) {
        throw new Error("no sessions table");
      }
      await expect(table.scrollWidth).toBeLessThanOrEqual(table.clientWidth);
    });
  },
};

const IPV6 = "2001:0db8:85a3:0000:0000:8a2e:0370:7334";

const WORST_CASE_EVENTS: AuditEvent[] = [
  {
    action: "changed the webhook URL of",
    actor: NAMES.withSuffix,
    at: DEMO_NOW_MS - 60_000,
    changes: [
      {
        after: URLS.long,
        before: "https://hooks.analytical-engines.com/keystone",
        field: "URL",
      },
    ],
    id: "wc-e1",
    ip: IPV6,
    kind: "security",
    target: EMAILS.long,
  },
];

/**
 * The audit log on a phone, and one event's drawer: an IPv6 address, a long
 * target and a changed URL, each in full.
 */
export const AuditLogPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <AuditLogPage
        description="Who changed what."
        events={WORST_CASE_EVENTS}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 800, async () => {
      await layoutSettled();
      expectNoOverflow(worstCaseRoot(canvasElement));
      await userEvent.click(
        canvasElement.querySelector<HTMLElement>("button[data-slot=item]") ??
          canvasElement
      );
      const drawer = await waitFor(() => {
        const element = document.querySelector<HTMLElement>(
          '[data-slot="drawer-content"]'
        );
        if (!element) {
          throw new Error("drawer not open");
        }
        return element;
      });
      await animationsFinished(drawer);
      await layoutSettled();
      expectNoOverflow(drawer);
      await userEvent.keyboard("{Escape}");
    });
  },
};

/**
 * Apps on a phone, where the grid is one column: a 39-character app name
 * ends in an ellipsis instead of widening the card past the pane.
 */
export const AppsPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <AppsPage
        agents={AGENTS}
        apps={[
          {
            ...APPS[0],
            badge: "Beta",
            id: "wc-dynamics",
            name: "Microsoft Dynamics 365 Business Central",
          },
          ...APPS.slice(1, 3),
        ]}
        connections={APP_CONNECTIONS}
        description="Connect the tools your team uses."
        onConnectionsChange={noop}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 900, async () => {
      await layoutSettled();
      expectNoOverflow(worstCaseRoot(canvasElement));
      await expect(
        canvasElement.querySelector(
          '[title="Microsoft Dynamics 365 Business Central"]'
        )
      ).not.toBe(null);
    });
  },
};

/**
 * API keys and webhooks on a 320px phone. Webhook URLs on one host differ at
 * the end, which the ellipsis hides; a key's name and scope badge stay in
 * their cell. The signing secret's input group is left out of the overflow
 * scan: its trailing buttons sit on a negative margin by design, so the scan
 * reads a spill that is not there, and the test checks them by hand.
 */
export const ApiKeysPhone: Story = {
  render: () => (
    <WorstCaseFrame>
      <ApiKeysPage
        description="Keys and webhooks."
        keys={API_KEYS}
        onKeysChange={noop}
        onWebhooksChange={noop}
        webhooks={[{ ...WEBHOOKS[0], url: URLS.long }]}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(320, 900, async () => {
      await layoutSettled();
      await expect(
        canvasElement.querySelector(`[title="${URLS.long}"]`)
      ).not.toBe(null);
      expectNoOverflow(worstCaseRoot(canvasElement), {
        ignore: '[data-slot="secret-field"]',
      });
      const strays = [
        ...canvasElement.querySelectorAll('[data-slot="secret-field"]'),
      ].flatMap((field) => {
        const box = field.getBoundingClientRect();
        return [...field.querySelectorAll("button")]
          .filter((button) => {
            const own = button.getBoundingClientRect();
            return own.left < box.left - 1 || own.right > box.right + 1;
          })
          .map((button) => button.getAttribute("aria-label"));
      });
      await expect(strays).toEqual([]);
    });
  },
};

/**
 * Counts, grouped and with the right plural: a tag on 12,345 records stays
 * on one line, a stage likewise at sm+, a plan of 1,284 seats, and one
 * saved conversation.
 */
export const Counts: Story = {
  render: () => (
    <WorstCaseFrame width="wide">
      <TagsPage
        description="Tags."
        onChange={noop}
        tags={[{ ...TAGS[0], count: 12_345 }, ...TAGS.slice(1, 3)]}
      />
      <StatusesPage
        description="Stages."
        lostReasons={LOST_REASONS}
        onLostReasonsChange={noop}
        onStagesChange={noop}
        stages={[{ ...STAGES[0], count: 12_345 }, ...STAGES.slice(1)]}
      />
      <BillingPage
        cards={PAYMENT_CARDS}
        currency="USD"
        description="Billing."
        invoices={INVOICES}
        onCardsChange={noop}
        onChange={noop}
        onInvoicesChange={noop}
        seats={1284}
        settings={SAVED_BILLING}
      />
      <AiAgentsPage
        agents={AGENTS}
        description="Agents."
        memory={{ conversations: 1, retentionDays: 30 }}
        onAgentsChange={noop}
        onMemoryChange={noop}
      />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await atViewport(1280, 900, async () => {
      await layoutSettled();
      const canvas = within(canvasElement);
      const records = canvas.getAllByText("12,345 records");
      await expect(records).toHaveLength(2);
      // One line each: none wraps inside the column that lines counts up.
      const wrapped = records.filter(
        (element) =>
          element.getBoundingClientRect().height >
          Number.parseFloat(getComputedStyle(element).lineHeight) * 1.5
      );
      await expect(wrapped).toEqual([]);
      await expect(canvas.getAllByText(/1,284 seats/).length).toBeGreaterThan(
        0
      );
      await expect(
        canvas.getByText("1 saved conversation, for everyone in the workspace.")
      ).toBeVisible();
    });
  },
};
