"use client";

import { Avatar, AvatarFallback } from "@keystoneui/react/avatar";
import { Separator } from "@keystoneui/react/separator";
import {
  Building2 as BuildingIcon,
  FileText as FileTextIcon,
  Gauge as GaugeIcon,
  Handshake as HandshakeIcon,
  Inbox as InboxIcon,
  Settings as SettingsIcon,
  Target as TargetIcon,
  Users as UsersIcon,
} from "lucide-react";
import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from "../admin-01/sidebar";
import { isMyOpenLead } from "./lead-views";
import { LeadsView } from "./leads-view";
import { CURRENT_USER, leads } from "./mock-leads";

/**
 * Preview shell only. The installable block is `LeadsView`; the app frame
 * around it (admin-01's sidebar kit and a top bar) is what the preview adds
 * so the table can be judged in a real page.
 */
export default function Leads01() {
  const [myOpenCount, setMyOpenCount] = useState(
    () => leads.filter(isMyOpenLead).length
  );
  return (
    <SidebarProvider>
      <LeadsSidebar myOpenCount={myOpenCount} />
      {/* A fixed-height frame: the table scrolls inside it, so its header and
          footer can dock to the frame's edges. */}
      <SidebarInset className="flex h-dvh min-w-0 flex-col overflow-hidden">
        {/* One bar, owned by LeadsView: the list's title, or the open
            record's controls. The shell only lends it the sidebar toggle. */}
        <div className="min-h-0 flex-1">
          <LeadsView
            onMyOpenCountChange={setMyOpenCount}
            leading={
              <>
                <SidebarTrigger className="-ms-1" />
                <Separator className="me-1 h-4" orientation="vertical" />
              </>
            }
          />
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}

const NAV = [
  { icon: GaugeIcon, label: "Dashboard" },
  { badge: "12", icon: InboxIcon, label: "Inbox" },
];

const COMPANY_NAV = [
  {
    active: true,
    icon: TargetIcon,
    label: "Leads",
  },
  { icon: UsersIcon, label: "Customers" },
  { icon: HandshakeIcon, label: "Contracts" },
  { icon: FileTextIcon, label: "Documents" },
];

function LeadsSidebar({ myOpenCount }: { myOpenCount: number }) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg">
              <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <BuildingIcon className="size-4" />
              </div>
              <div className="grid flex-1 text-start leading-tight">
                <span className="truncate font-semibold">Northwind</span>
                <span className="truncate text-muted-foreground text-xs">
                  Sales workspace
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton tooltip={item.label}>
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                  {item.badge ? (
                    <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>
                  ) : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>Company</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {COMPANY_NAV.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <SidebarMenuButton
                    isActive={item.active}
                    tooltip={item.label}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                  {item.active ? (
                    <SidebarMenuBadge>{myOpenCount}</SidebarMenuBadge>
                  ) : null}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Settings">
                  <SettingsIcon />
                  <span>Settings</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg">
              <Avatar className="size-8 rounded-md">
                <AvatarFallback className="rounded-md">AO</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-start leading-tight">
                <span className="truncate font-medium">{CURRENT_USER}</span>
                <span className="truncate text-muted-foreground text-xs">
                  ada@northwind.io
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
