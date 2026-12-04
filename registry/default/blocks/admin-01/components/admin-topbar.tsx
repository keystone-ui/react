"use client";

import { BellIcon } from "lucide-react";
import type { AdminSection } from "@/components/admin-sidebar";
import { SidebarTrigger } from "@/components/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

const TITLES: Record<AdminSection, string> = {
  billing: "Billing",
  overview: "Overview",
  payments: "Payments",
  settings: "Settings",
  users: "Users",
};

interface AdminTopbarProps {
  /** Set when a record is open below the section, e.g. a user's name. */
  detail?: string;
  onDetailExit?: () => void;
  section: AdminSection;
}

export function AdminTopbar({
  detail,
  onDetailExit,
  section,
}: AdminTopbarProps) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator className="mr-1 h-4" orientation="vertical" />

      <Breadcrumb className="min-w-0">
        {/* One line: the list wraps by default, which put a long record name
            on a second line under "Users /" inside the fixed-height bar. The
            trail before the record keeps its width; the record's name is
            what ends in an ellipsis. */}
        <BreadcrumbList className="flex-nowrap">
          <BreadcrumbItem className="hidden shrink-0 sm:block">
            <BreadcrumbLink href="#">Northwind</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator className="hidden shrink-0 sm:block" />
          {detail ? (
            <>
              {/* The section stops being the page once a record is open, so it
                  becomes the way back to the list rather than dead text. */}
              <BreadcrumbItem className="shrink-0">
                <BreadcrumbLink
                  href="#"
                  onClick={(event) => {
                    event.preventDefault();
                    onDetailExit?.();
                  }}
                >
                  {TITLES[section]}
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="shrink-0" />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate" title={detail}>
                  {detail}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </>
          ) : (
            <BreadcrumbItem>
              <BreadcrumbPage>{TITLES[section]}</BreadcrumbPage>
            </BreadcrumbItem>
          )}
        </BreadcrumbList>
      </Breadcrumb>

      {/* Search lives in the table's own toolbar, not here: it filters the
          table, and a field in the app chrome reads as global search. */}
      <div className="ml-auto flex shrink-0 items-center gap-2">
        <Button aria-label="Notifications" size="icon-sm" variant="ghost">
          <BellIcon />
        </Button>
      </div>
    </header>
  );
}
