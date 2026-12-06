"use client";

import { ArrowLeftIcon, MenuIcon, SearchIcon } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AiAgentsPage } from "@/components/ai-agents-page";
import { ApiKeysPage } from "@/components/api-keys-page";
import { AppsPage } from "@/components/apps-page";
import { AuditLogPage } from "@/components/audit-log-page";
import { BillingPage } from "@/components/billing-page";
import { GeneralPage } from "@/components/general-page";
import { APPS } from "@/components/mock-integrations";
import { DEFAULT_SIDEBAR, SIDEBAR_ITEMS } from "@/components/mock-workflow";
import { NotificationsPage } from "@/components/notifications-page";
import { PeoplePage } from "@/components/people-page";
import { PreferencesPage } from "@/components/preferences-page";
import { ProfilePage } from "@/components/profile-page";
import { SecurityPage } from "@/components/security-page";
import {
  opensSearch,
  pageInfo,
  resolveSettingsHash,
  SETTINGS_GROUPS,
  SETTINGS_PAGES,
  type SettingsPageId,
  settingsHref,
} from "@/components/settings-index";
import { settingsRowId } from "@/components/settings-parts";
import { SettingsSearch } from "@/components/settings-search";
import {
  type SettingsState,
  useSettingsState,
} from "@/components/settings-state";
import { SidebarPage } from "@/components/sidebar-page";
import { StatusesPage } from "@/components/statuses-page";
import { TagsPage } from "@/components/tags-page";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";

/** How long a row stays outlined after a search result or link lands on it. */
const HIGHLIGHT_MS = 1600;

function subscribeToHash(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

/**
 * The URL hash, read so the server render (no hash) and the first browser
 * render agree; the real hash takes over straight after hydration.
 */
function useHash(): string {
  return useSyncExternalStore(
    subscribeToHash,
    () => window.location.hash,
    () => ""
  );
}

/**
 * A settings area: grouped page nav, search across every setting (press
 * <kbd>/</kbd>), and one page at a time. Where you are lives in the URL hash,
 * so every page and every setting has a link you can share.
 *
 * It fills its parent's height and scrolls its own content pane, so give the
 * parent a height: `h-dvh` for a full page (the visible screen, which follows
 * a phone's toolbars as they show and hide), or the space your app shell
 * leaves.
 */
export function SettingsShell({
  backHref = "/",
  className,
}: {
  /** Where "Back to app" goes. */
  backHref?: string;
  className?: string;
}) {
  const hash = useHash();
  const location = resolveSettingsHash(hash);
  const page = pageInfo(location.page);

  const [searchOpen, setSearchOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  // Bumped to reveal the same setting again when its hash is already current,
  // because setting an unchanged hash fires no hashchange.
  const [revealRequest, setRevealRequest] = useState(0);
  const paneRef = useRef<HTMLElement | null>(null);
  // What each page has saved lives here, above the pages, so it survives
  // switching between them. In an app, load it from and save it to your API.
  const state = useSettingsState();

  const navigate = (target: string) => {
    if (window.location.hash === settingsHref(target)) {
      setRevealRequest((n) => n + 1);
    } else {
      window.location.hash = settingsHref(target);
    }
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (opensSearch(event)) {
        event.preventDefault();
        setNavOpen(false);
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Scroll the pane, never the page around it: inside an iframe or an app
  // shell, scrollIntoView would also move every scrolling ancestor. The
  // jump is instant: a pick from search or a deep link is a destination,
  // not a journey, and the row's highlight already says where you landed.
  // biome-ignore lint/correctness/useExhaustiveDependencies: revealRequest re-runs the reveal on purpose
  useEffect(() => {
    const pane = paneRef.current;
    if (!pane) {
      return;
    }
    if (!location.setting) {
      pane.scrollTo({ top: 0 });
      return;
    }
    const row = document.getElementById(settingsRowId(location.setting));
    if (!row) {
      return;
    }
    const top =
      row.getBoundingClientRect().top -
      pane.getBoundingClientRect().top +
      pane.scrollTop -
      24;
    pane.scrollTo({ top });
    focusableIn(row)?.focus({ preventScroll: true });
    row.setAttribute("data-highlighted", "");
    const timer = window.setTimeout(
      () => row.removeAttribute("data-highlighted"),
      HIGHLIGHT_MS
    );
    return () => {
      window.clearTimeout(timer);
      row.removeAttribute("data-highlighted");
    };
  }, [location.page, location.setting, revealRequest]);

  const openSearch = () => {
    setNavOpen(false);
    setSearchOpen(true);
  };

  return (
    <div
      className={cn(
        "flex h-full min-h-0 w-full bg-background text-foreground",
        className
      )}
      data-slot="settings-shell"
    >
      <aside className="hidden w-64 shrink-0 overflow-y-auto overscroll-y-contain border-e bg-muted/40 p-3 md:block">
        <SettingsNav
          backHref={backHref}
          current={location.page}
          onOpenSearch={openSearch}
        />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2 border-b px-2 py-2 md:hidden">
          <Button
            aria-label="Open settings menu"
            onClick={() => setNavOpen(true)}
            size="icon-sm"
            variant="ghost"
          >
            <MenuIcon />
          </Button>
          <p className="min-w-0 flex-1 truncate font-medium text-sm">
            {page.title}
          </p>
          <Button
            aria-label="Search settings"
            onClick={openSearch}
            size="icon-sm"
            variant="ghost"
          >
            <SearchIcon />
          </Button>
        </div>

        {/* The page's one scroller. A flick past its top or bottom stops
            here rather than pull the page to refresh or bounce the shell. */}
        <main
          className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain"
          ref={paneRef}
          tabIndex={-1}
        >
          {/* The gutter sits outside the cap, so the content itself is
              max-w-3xl (768px) wide, or max-w-5xl for a grid page. */}
          <div className="px-4 pt-6 pb-10 md:px-8 md:pt-10">
            <div
              className={cn(
                "mx-auto w-full",
                page.wide ? "max-w-5xl" : "max-w-3xl"
              )}
            >
              <SettingsPageView
                description={page.description}
                id={location.page}
                state={state}
              />
            </div>
          </div>
        </main>
      </div>

      <Drawer onOpenChange={setNavOpen} open={navOpen} swipeDirection="left">
        <DrawerContent className="max-w-72">
          <DrawerHeader className="sr-only">
            <DrawerTitle>Settings</DrawerTitle>
          </DrawerHeader>
          <DrawerBody className="p-3">
            <SettingsNav
              backHref={backHref}
              current={location.page}
              onNavigate={() => setNavOpen(false)}
              onOpenSearch={openSearch}
            />
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      <SettingsSearch
        onNavigate={navigate}
        onOpenChange={setSearchOpen}
        open={searchOpen}
      />
    </div>
  );
}

/**
 * The control a deep link should focus: the chosen radio of a group, else the
 * first real control. Base UI's hidden native inputs are skipped.
 */
function focusableIn(row: HTMLElement): HTMLElement | null {
  return (
    row.querySelector<HTMLElement>("[role=radio][aria-checked=true]") ??
    row.querySelector<HTMLElement>(
      "[role=radio], [role=switch], [role=combobox], input:not([type=hidden]):not([aria-hidden=true]), textarea, button"
    )
  );
}

function SettingsPageView({
  description,
  id,
  state,
}: {
  description: string;
  id: SettingsPageId;
  state: SettingsState;
}) {
  switch (id) {
    case "preferences":
      return (
        <PreferencesPage
          description={description}
          onChange={state.setPreferences}
          prefs={state.preferences}
        />
      );
    case "notifications":
      return (
        <NotificationsPage
          description={description}
          onChange={state.setNotifications}
          settings={state.notifications}
        />
      );
    case "general":
      return (
        <GeneralPage
          currentMemberId={state.currentMemberId}
          description={description}
          icon={state.workspaceIcon}
          members={state.members}
          onIconChange={state.setWorkspaceIcon}
          onSave={state.setWorkspace}
          onTransfer={state.transferOwnership}
          saved={state.workspace}
        />
      );
    case "people":
      return (
        <PeoplePage
          allowedDomains={state.security.allowedDomains}
          currentMemberId={state.currentMemberId}
          description={description}
          invites={state.invites}
          members={state.members}
          onInvitesChange={state.setInvites}
          onMembersChange={state.setMembers}
        />
      );
    case "security":
      return (
        <SecurityPage
          description={description}
          members={state.members}
          onChange={state.setSecurity}
          onSessionsChange={state.setSessions}
          sessions={state.sessions}
          settings={state.security}
        />
      );
    case "billing":
      return (
        <BillingPage
          cards={state.cards}
          currency={state.workspace.currency}
          onCardsChange={state.setCards}
          description={description}
          invoices={state.invoices}
          onChange={state.setBilling}
          onInvoicesChange={state.setInvoices}
          seats={state.members.length}
          settings={state.billing}
        />
      );
    case "audit-log":
      return (
        <AuditLogPage description={description} events={state.auditEvents} />
      );
    case "tags":
      return (
        <TagsPage
          description={description}
          onChange={state.setTags}
          tags={state.tags}
        />
      );
    case "statuses":
      return (
        <StatusesPage
          description={description}
          lostReasons={state.lostReasons}
          onLostReasonsChange={state.setLostReasons}
          onStagesChange={state.setStages}
          stages={state.stages}
        />
      );
    case "sidebar":
      return (
        <SidebarPage
          defaults={DEFAULT_SIDEBAR}
          description={description}
          items={SIDEBAR_ITEMS}
          onChange={state.setSidebar}
          settings={state.sidebar}
        />
      );
    case "ai-agents":
      return (
        <AiAgentsPage
          agents={state.agents}
          description={description}
          memory={state.agentMemory}
          onAgentsChange={state.setAgents}
          onMemoryChange={state.setAgentMemory}
        />
      );
    case "apps":
      return (
        <AppsPage
          agents={state.agents}
          apps={APPS}
          connections={state.appConnections}
          description={description}
          onConnectionsChange={state.setAppConnections}
        />
      );
    case "api-keys":
      return (
        <ApiKeysPage
          description={description}
          keys={state.apiKeys}
          onKeysChange={state.setApiKeys}
          onWebhooksChange={state.setWebhooks}
          webhooks={state.webhooks}
        />
      );
    default:
      return (
        <ProfilePage
          description={description}
          onSave={state.setProfile}
          saved={state.profile}
        />
      );
  }
}

function SettingsNav({
  backHref,
  current,
  onNavigate,
  onOpenSearch,
}: {
  backHref: string;
  current: SettingsPageId;
  onNavigate?: () => void;
  onOpenSearch: () => void;
}) {
  // The nav renders twice (aside and drawer), so its ids come from useId.
  const idPrefix = useId();
  return (
    <nav aria-label="Settings" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <a
          className={cn(navLinkClass, "text-muted-foreground")}
          href={backHref}
        >
          <ArrowLeftIcon />
          Back to app
        </a>
        <p className="px-2 pt-2 font-semibold text-lg tracking-tight">
          Settings
        </p>
      </div>
      <Button
        className="w-full justify-start gap-2 font-normal text-muted-foreground"
        onClick={onOpenSearch}
        size="sm"
        variant="outline"
      >
        <SearchIcon />
        <span className="flex-1 text-start">Search settings</span>
        {pageInfo(current).ownsSlash ? null : <Kbd>/</Kbd>}
      </Button>
      {SETTINGS_GROUPS.map((group, index) => (
        <div className="flex flex-col gap-0.5" key={group}>
          <p
            className="px-2 pb-1 font-medium text-muted-foreground text-xs"
            id={`${idPrefix}-group-${index}`}
          >
            {group}
          </p>
          <ul
            aria-labelledby={`${idPrefix}-group-${index}`}
            className="flex flex-col gap-0.5"
          >
            {SETTINGS_PAGES.filter((p) => p.group === group).map((p) => {
              const Icon = p.icon;
              return (
                <li key={p.id}>
                  <a
                    aria-current={p.id === current ? "page" : undefined}
                    className={cn(
                      navLinkClass,
                      "aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-accent-foreground"
                    )}
                    href={settingsHref(p.id)}
                    onClick={onNavigate}
                  >
                    <Icon />
                    {p.title}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

const navLinkClass = cn(
  "flex h-(--ks-control-sm,2rem) cursor-pointer touch-manipulation select-none items-center gap-2 rounded-md px-2 text-sm",
  "transition-[background-color,color] duration-(--duration-fast) ease-(--ease-ks-out)",
  // `active:` is the press on a phone, which never hovers.
  "hover:bg-accent hover:text-accent-foreground active:bg-accent active:text-accent-foreground",
  "focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
  "[&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0"
);
