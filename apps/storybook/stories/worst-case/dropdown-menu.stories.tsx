import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Button } from "@keystoneui/react/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  ChevronDown as ChevronDownIcon,
  LogOut as LogOutIcon,
  Settings as SettingsIcon,
  Users as UsersIcon,
} from "lucide-react";
import { within } from "storybook/test";
import DropdownMenuAccount from "../../../docs/demos/dropdown-menu/account";
import { expectNoOverflow, layoutSettled } from "./assertions";
import {
  atViewport,
  expectContained,
  expectInViewport,
  expectReadableEllipses,
} from "./content-assertions";
import { EMAILS, INITIALS, LABELS, NAMES } from "./fixtures";
import { WorstCaseFrame, worstCaseRoot } from "./frame";
import { closePopup, openPopup } from "./popups";

/**
 * DropdownMenu under worst-case data, in a 320px viewport.
 *
 * | Value             | Source                                   | Limit      |
 * | ----------------- | ---------------------------------------- | ---------- |
 * | account header    | name and email beside an avatar (docs)   | none found |
 * | group label       | `DropdownMenuLabel`                      | none found |
 * | item label        | `DropdownMenuItem` children              | none found |
 * | checkbox / radio  | `…CheckboxItem` / `…RadioItem` children  | none found |
 * | submenu label     | `DropdownMenuSubTrigger` children        | none found |
 * | shortcut          | `DropdownMenuShortcut`                   | none found |
 * | filter trigger    | "Status: {value}" in a Button (docs)     | none found |
 *
 * Stories: Demo (the docs' account menu), WorstCase (LTR, RTL, 200% text),
 * Filter (a translated status in the trigger), One.
 */
const meta = {
  title: "Testing/Worst case/DropdownMenu",
  parameters: { layout: "fullscreen" },
  tags: ["!dev", "!autodocs"],
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

interface Account {
  email: string;
  initials: string;
  name: string;
}

/** The docs' account menu, with the person passed in. */
function AccountMenu({ account }: { account: Account }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline">Account</Button>}
      />
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <div className="flex items-center gap-2 px-1.5 py-1.5">
            <Avatar className="size-8">
              <AvatarFallback>{account.initials}</AvatarFallback>
            </Avatar>
            <div className="wrap-anywhere flex min-w-0 flex-col">
              <span className="font-medium text-sm">{account.name}</span>
              <span className="text-muted-foreground text-xs">
                {account.email}
              </span>
            </div>
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Signed in as {account.email}</DropdownMenuLabel>
          <DropdownMenuItem>
            <UsersIcon />
            <span>{LABELS.frenchExpansion}</span>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <SettingsIcon />
            {LABELS.germanCompound}
            <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuCheckboxItem defaultChecked>
            {`Email ${account.email} about mentions`}
          </DropdownMenuCheckboxItem>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              Switch to Northwind Industries Holdings (EMEA)
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              <DropdownMenuRadioGroup defaultValue="emea">
                <DropdownMenuRadioItem value="emea">
                  Northwind Industries Holdings (EMEA)
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="apac">
                  Northwind Industries Holdings (APAC)
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <LogOutIcon />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const WORST_ACCOUNT: Account = {
  name: NAMES.withSuffix,
  initials: INITIALS.withSuffix,
  email: EMAILS.long,
};

async function checkMenu(root: HTMLElement) {
  await layoutSettled();
  expectNoOverflow(root);
  await atViewport(320, 640, async () => {
    const trigger = within(root).getByRole("button");
    const popup = await openPopup(trigger, "dropdown-menu-content");
    await layoutSettled();
    expectNoOverflow(popup);
    expectInViewport(popup);
    expectContained(popup.querySelectorAll('[role^="menuitem"]'));
    // Every part of the menu stays inside it: the account header too.
    expectContained([popup]);
    expectReadableEllipses(popup);
    await closePopup("dropdown-menu-content");
  });
}

/** The docs' account menu, unchanged. */
export const Demo: Story = {
  render: () => (
    <WorstCaseFrame>
      <DropdownMenuAccount />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkMenu(worstCaseRoot(canvasElement));
  },
};

export const WorstCase: Story = {
  render: () => (
    <WorstCaseFrame>
      <AccountMenu account={WORST_ACCOUNT} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkMenu(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseRtl: Story = {
  render: () => (
    <WorstCaseFrame dir="rtl">
      <AccountMenu account={{ ...WORST_ACCOUNT, name: NAMES.rtl }} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkMenu(worstCaseRoot(canvasElement));
  },
};

export const WorstCaseLargeText: Story = {
  render: () => (
    <WorstCaseFrame textScale={2}>
      <AccountMenu account={WORST_ACCOUNT} />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    await checkMenu(worstCaseRoot(canvasElement));
  },
};

/** The docs' filter trigger with a translated status as its value. */
function Filter({ value }: { value: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button className="max-w-full" size="sm" variant="outline" />}
      >
        <span className="font-normal text-muted-foreground">Status:</span>
        <span className="min-w-0 truncate">{value}</span>
        <ChevronDownIcon className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="min-w-44">
        <DropdownMenuRadioGroup defaultValue="a">
          <DropdownMenuRadioItem value="a">{value}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export const FilterTrigger: Story = {
  render: () => (
    <WorstCaseFrame>
      <Filter value="En attente de la réponse du client depuis 12 jours" />
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await layoutSettled();
    expectNoOverflow(root);
    expectContained([within(root).getByRole("button")]);
  },
};

export const One: Story = {
  render: () => (
    <WorstCaseFrame>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="outline">Account</Button>}
        />
        <DropdownMenuContent>
          <DropdownMenuItem>1 workspace</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </WorstCaseFrame>
  ),
  play: async ({ canvasElement }) => {
    const root = worstCaseRoot(canvasElement);
    await checkMenu(root);
  },
};
