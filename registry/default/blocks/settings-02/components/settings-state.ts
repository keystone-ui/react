"use client";

import { useState } from "react";

import type { AccountProfile, Preferences } from "@/components/account-model";
import type {
  Agent,
  AgentMemory,
  AppConnection,
} from "@/components/integrations-model";
import {
  AGENT_MEMORY,
  AGENTS,
  APP_CONNECTIONS,
} from "@/components/mock-integrations";
import {
  API_KEYS,
  type ApiKey,
  AUDIT_EVENTS,
  type BillingSettings,
  CURRENT_MEMBER_ID,
  INVITES,
  INVOICES,
  type Invite,
  type Invoice,
  MEMBERS,
  type NotificationSettings,
  PAYMENT_CARDS,
  type PaymentCard,
  SAVED_BILLING,
  SAVED_NOTIFICATIONS,
  SAVED_PREFERENCES,
  SAVED_PROFILE,
  SAVED_SECURITY,
  SAVED_WORKSPACE,
  SAVED_WORKSPACE_ICON,
  SESSIONS,
  type SecuritySettings,
  TAGS,
  WEBHOOKS,
  type Webhook,
} from "@/components/mock-settings";
import {
  DEFAULT_SIDEBAR,
  LOST_REASONS,
  STAGES,
} from "@/components/mock-workflow";
import type { SidebarSettings, Stage } from "@/components/workflow-model";
import type {
  Member,
  Session,
  Tag,
  WorkspaceDetails,
} from "@/components/workspace-model";

/**
 * Everything the settings pages have saved, held above the pages so it
 * survives switching between them. Each page keeps only its own unsaved
 * draft. In an app, replace the initial values with what your API returns
 * and call it from each setter.
 */
export function useSettingsState() {
  const [profile, setProfile] = useState<AccountProfile>(SAVED_PROFILE);
  const [preferences, setPreferences] =
    useState<Preferences>(SAVED_PREFERENCES);
  const [notifications, setNotifications] =
    useState<NotificationSettings>(SAVED_NOTIFICATIONS);
  const [workspace, setWorkspace] = useState<WorkspaceDetails>(SAVED_WORKSPACE);
  const [workspaceIcon, setWorkspaceIcon] = useState<string | null>(
    SAVED_WORKSPACE_ICON
  );
  const [members, setMembers] = useState<Member[]>(MEMBERS);
  const [invites, setInvites] = useState<Invite[]>(INVITES);
  const [security, setSecurity] = useState<SecuritySettings>(SAVED_SECURITY);
  const [sessions, setSessions] = useState<Session[]>(SESSIONS);
  const [billing, setBilling] = useState<BillingSettings>(SAVED_BILLING);
  const [invoices, setInvoices] = useState<Invoice[]>(INVOICES);
  const [cards, setCards] = useState<PaymentCard[]>(PAYMENT_CARDS);
  const [tags, setTags] = useState<Tag[]>(TAGS);
  const [apiKeys, setApiKeys] = useState<ApiKey[]>(API_KEYS);
  const [webhooks, setWebhooks] = useState<Webhook[]>(WEBHOOKS);
  const [agents, setAgents] = useState<Agent[]>(AGENTS);
  const [agentMemory, setAgentMemory] = useState<AgentMemory>(AGENT_MEMORY);
  const [appConnections, setAppConnections] =
    useState<AppConnection[]>(APP_CONNECTIONS);
  const [stages, setStages] = useState<Stage[]>(STAGES);
  const [lostReasons, setLostReasons] = useState<string[]>(LOST_REASONS);
  const [sidebar, setSidebar] = useState<SidebarSettings>(DEFAULT_SIDEBAR);

  /** The owner becomes an admin; the chosen member becomes the owner. */
  const transferOwnership = (memberId: string) =>
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id === memberId) {
          return { ...m, role: "owner" };
        }
        return m.role === "owner" ? { ...m, role: "admin" } : m;
      })
    );

  return {
    lostReasons,
    setLostReasons,
    setSidebar,
    setStages,
    sidebar,
    stages,
    agentMemory,
    agents,
    apiKeys,
    appConnections,
    setAgentMemory,
    setAgents,
    setAppConnections,
    auditEvents: AUDIT_EVENTS,
    billing,
    cards,
    currentMemberId: CURRENT_MEMBER_ID,
    invoices,
    setApiKeys,
    setBilling,
    setCards,
    setInvoices,
    setWebhooks,
    webhooks,
    invites,
    members,
    notifications,
    preferences,
    profile,
    security,
    sessions,
    tags,
    setInvites,
    setMembers,
    setNotifications,
    setPreferences,
    setProfile,
    setSecurity,
    setSessions,
    setTags,
    setWorkspace,
    setWorkspaceIcon,
    transferOwnership,
    workspace,
    workspaceIcon,
  };
}

export type SettingsState = ReturnType<typeof useSettingsState>;
