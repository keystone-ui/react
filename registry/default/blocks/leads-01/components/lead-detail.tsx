"use client";

import {
  ArrowUpDown as ActivityIcon,
  Paperclip as AttachIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  X as CloseRecordIcon,
  UserRound as ContactIcon,
  Clock as CreatedIcon,
  Trash2 as DeleteIcon,
  Pencil as EditIcon,
  Mail as EmailIcon,
  Users as EmployeesIcon,
  Star as FavoriteIcon,
  Target as LeadsIcon,
  MapPin as LocationIcon,
  CircleX as LostIcon,
  Video as MeetingIcon,
  Ellipsis as MoreIcon,
  NotebookPen as NotesIcon,
  ChartColumn as OverviewIcon,
  Layers as PlanIcon,
  PlusIcon,
  Gauge as ProbabilityIcon,
  Megaphone as SourceIcon,
  CircleDot as StageEventIcon,
  Footprints as StepIcon,
  Sparkles as SummariseIcon,
  SquareCheck as TaskIcon,
  CircleDollarSign as ValueIcon,
  CircleCheck as WonIcon,
} from "lucide-react";
import {
  type ReactNode,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { TODAY } from "@/components/lead-activity";
import { ActivityFeed } from "@/components/lead-activity-feed";
import {
  ActivityArt,
  EmailsArt,
  MeetingsArt,
  NotesArt,
  TasksArt,
} from "@/components/lead-art";
import { GradientAvatar } from "@/components/lead-avatar";
import { EmailComposer, type SentEmail } from "@/components/lead-email";
import {
  CloseDateFact,
  Fact,
  OwnerFact,
  WebsiteFact,
} from "@/components/lead-fact";
import { money, STAGE, seats } from "@/components/lead-format";
import {
  CustomFieldsSection,
  PipelineSection,
} from "@/components/lead-sections";
import {
  type Lead,
  type LeadEdit,
  type LeadStage,
  leadTags,
  OPEN_STAGES,
  OWNERS,
} from "@/components/mock-leads";
import { Badge, BadgeDot } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Kbd } from "@/components/ui/kbd";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { StatValue } from "@/components/ui/stat";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Timeline,
  TimelineAction,
  TimelineContent,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
} from "@/components/ui/timeline";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

/**
 * From the lg breakpoint up, where the details and the activity sit side by
 * side. False on the server; the record page only renders after a click, so
 * the client value is there from the first paint.
 */
const WIDE_QUERY = "(min-width: 64rem)";

/** The open stages in pipeline order; won and lost end it. */
const PIPELINE: LeadStage[] = [...OPEN_STAGES, "won"];

interface LeadDetailProps {
  /** Every lead from this lead's company, this one included. */
  companyLeads?: Lead[];
  /** Emails sent to this lead from the record page, newest first. */
  emails: SentEmail[];
  /** How the record arrived: opened from the list, or stepped to. */
  enter?: "open" | "next" | "previous";
  lead: Lead;
  /** Rendered at the start of the record bar, such as a sidebar toggle. */
  leading?: ReactNode;
  /** Back to the list. */
  onClose: () => void;
  /** Saves a change made on this page: owner, expected close or website. */
  onEdit: (edit: LeadEdit) => void;
  /** Open the next or previous lead in the list; omitted at either end. */
  onNext?: () => void;
  /** Opens another lead's record, such as the one an upsell grows from. */
  onOpenLead?: (id: string) => void;
  onPrevious?: () => void;
  /** Records an email sent from the composer against this lead. */
  onSendEmail: (email: SentEmail) => void;
  onStageChange: (stage: LeadStage) => void;
  /** For an upsell, the won lead it grows from. */
  origin?: Lead;
  /** "3 of 26", for the record's place in the list. */
  position: string;
}

/**
 * A lead's record page: identity and editable facts on the left, the
 * pipeline and the activity tabs on the right. It fills its parent and
 * scrolls each column on its own from `lg` up.
 */
export function LeadDetail({
  companyLeads,
  emails,
  enter = "open",
  lead,
  leading,
  onClose,
  onNext,
  onPrevious,
  onEdit,
  onSendEmail,
  onOpenLead,
  onStageChange,
  origin,
  position,
}: LeadDetailProps) {
  const [favorite, setFavorite] = useState(false);
  // The lead the composer is open for, so stepping to another lead with the
  // pop-up open closes it rather than sending to the wrong record.
  const [composing, setComposing] = useState<string | null>(null);
  // Whatever opened the composer gets focus back when it closes; the Email
  // button stands in if that control is gone (the empty state's button).
  const openerRef = useRef<HTMLElement | null>(null);
  const emailButtonRef = useRef<HTMLButtonElement>(null);
  const compose = (event: { currentTarget: HTMLElement }) => {
    openerRef.current = event.currentTarget;
    setComposing(lead.id);
  };
  const closeComposer = () => {
    setComposing(null);
    requestAnimationFrame(() => {
      const opener = openerRef.current;
      (opener?.isConnected ? opener : emailButtonRef.current)?.focus();
    });
  };
  const stage = STAGE[lead.stage];
  const { record } = lead;
  // The fixture's history, plus the stage move made on this page if the lead
  // has left the stage the history ends in.
  const history = [
    ...(record.history[0]?.stage === lead.stage
      ? []
      : [
          {
            at: "Today",
            by: "You",
            label: `Moved to ${stage.label}`,
            stage: lead.stage,
          },
        ]),
    ...record.history,
  ].map((entry) => ({
    ...entry,
    verb: entry.label.startsWith("Created")
      ? `created the lead in ${STAGE[entry.stage].label}`
      : `moved it to ${STAGE[entry.stage].label}`,
  }));

  // J / K step through the list and Escape closes, as the tooltips say.
  // Ignored while typing, with a modifier held, or when something else (an
  // open menu) already handled the key.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("input, textarea, select, [contenteditable=true]") ||
        target?.closest("[role=dialog], [role=menu], [role=listbox]")
      ) {
        return;
      }
      const action = {
        Escape: onClose,
        j: onNext,
        k: onPrevious,
      }[event.key];
      if (action) {
        event.preventDefault();
        action();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, onNext, onPrevious]);

  // Opening rises the record 6px into place; Next comes up from below and
  // Previous down from above, matching the arrows, on the motion tokens. A
  // record reached from the keyboard (J / K, or Enter on a button) appears at
  // once: holding J would otherwise restart the fade on every step. So does
  // any record under reduced motion: this runs from script, out of reach of
  // the stylesheet's reduced-motion rule, so it checks the preference itself.
  const bodyRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The list's row that opened the record unmounts with the list, taking
  // focus with it: start the keyboard at the record's name instead.
  useEffect(() => {
    if (!bodyRef.current?.contains(document.activeElement)) {
      headingRef.current?.focus({ preventScroll: true });
    }
  }, []);
  const byKeyboard = useRef<boolean>(false);
  useEffect(() => {
    const onKey = () => {
      byKeyboard.current = true;
    };
    const onPointer = () => {
      byKeyboard.current = false;
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", onPointer, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", onPointer, true);
    };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: replays per lead
  useLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body?.animate) {
      return;
    }
    // A step still playing is stopped, not stacked under the next one.
    for (const animation of body.getAnimations()) {
      animation.cancel();
    }
    if (
      byKeyboard.current ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const tokens = getComputedStyle(body);
    // Opening is a change of place; stepping is a quick hand-off. The
    // fallbacks are the tokens' values, for a copy without base.css.
    const duration =
      enter === "open"
        ? toMs(tokens.getPropertyValue("--duration-slow"), 250)
        : toMs(tokens.getPropertyValue("--duration-fast"), 125);
    const easing =
      tokens.getPropertyValue("--ease-ks-out").trim() ||
      "cubic-bezier(0.23, 1, 0.32, 1)";
    const offset = { next: 12, open: 6, previous: -12 }[enter];
    body.animate(
      [
        { opacity: 0, translate: `0 ${offset}px` },
        { opacity: 1, translate: "0 0" },
      ],
      { duration, easing }
    );
  }, [lead.id]);

  // Side by side with a draggable divider from `lg` up; stacked on a phone.
  const wide = useMediaQuery(WIDE_QUERY);

  const detailsColumn = (
    <aside className="flex flex-col border-b [scrollbar-width:none] lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain lg:border-b-0 [&::-webkit-scrollbar]:hidden">
      <div className="flex flex-col gap-4 border-b p-5">
        <GradientAvatar seed={lead.company} shape="square" size="lg" />
        <div className="flex flex-col gap-1.5">
          <h2
            className="font-medium text-lg leading-tight outline-none"
            ref={headingRef}
            // Focus lands here when the record opens, so the keyboard starts
            // in the record instead of at the top of the page.
            tabIndex={-1}
          >
            {lead.company}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-muted-foreground text-sm">
              {record.key}
            </span>
            <Badge variant={stage.variant}>
              <BadgeDot />
              {stage.label}
            </Badge>
            {leadTags(lead).map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={compose}
            ref={emailButtonRef}
            size="sm"
            variant="outline"
          >
            <EmailIcon aria-hidden />
            Email
          </Button>
          <Button size="sm" variant="outline">
            <PlusIcon aria-hidden />
            Task
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  aria-label="More actions"
                  size="icon-sm"
                  variant="outline"
                />
              }
            >
              <MoreIcon aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuItem>
                <SummariseIcon aria-hidden />
                Summarise
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFavorite((on) => !on)}>
                <FavoriteIcon
                  aria-hidden
                  className={cn(
                    favorite &&
                      "fill-current text-(--warning-text,var(--warning))"
                  )}
                />
                {favorite ? "Remove from favorites" : "Add to favorites"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <Tabs
        className="flex flex-1 flex-col gap-0 lg:min-h-0"
        defaultValue="details"
      >
        <div className="border-b px-5">
          <TabsList className="w-auto justify-start" variant="line">
            <TabsTrigger className="flex-none" value="details">
              <PlanIcon aria-hidden />
              Details
            </TabsTrigger>
            <TabsTrigger className="flex-none" value="contacts">
              <ContactIcon aria-hidden />
              Contacts
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent className="p-5" value="details">
          <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-3 gap-y-1">
            <Fact icon={ValueIcon} label="Value">
              {money.format(lead.value)}
              <span className="text-muted-foreground"> / yr</span>
            </Fact>
            <Fact icon={PlanIcon} label="Plan">
              {record.plan}
              <span className="text-muted-foreground">
                {" "}
                · {seats(record.seats)}
              </span>
            </Fact>
            <Fact icon={ProbabilityIcon} label="Probability">
              <span className="flex items-center gap-2.5">
                <span
                  aria-hidden
                  className="h-1 w-12 overflow-hidden rounded-full bg-muted"
                >
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${lead.probability}%` }}
                  />
                </span>
                <span className="tabular-nums">{lead.probability}%</span>
              </span>
            </Fact>
            <CloseDateFact
              date={lead.expectedClose}
              onChange={(expectedClose) => onEdit({ expectedClose })}
            />
            <Fact icon={SourceIcon} label="Source">
              {lead.source}
            </Fact>
            <OwnerFact
              onChange={(owner) => onEdit({ owner })}
              owner={lead.owner}
              owners={OWNERS}
            />
            <WebsiteFact
              key={lead.id}
              onChange={(website) => onEdit({ website })}
              website={record.website}
            />
            <Fact icon={LocationIcon} label="Location">
              {record.location}
            </Fact>
            <Fact icon={EmployeesIcon} label="Employees">
              {record.employees}
            </Fact>
            <Fact icon={CreatedIcon} label="Created">
              {record.createdOn}
            </Fact>
          </dl>
          <PipelineSection
            lead={lead}
            onOpenLead={onOpenLead}
            companyLeads={companyLeads}
            origin={origin}
          />
          <CustomFieldsSection />
          {/* Destructive, so red before it is touched, with the red tint the
              destructive menu item uses on focus. */}
          <Button
            className="-ms-2 text-destructive hover:bg-destructive/10 hover:text-destructive active:bg-destructive/10 active:text-destructive dark:active:bg-destructive/20 dark:hover:bg-destructive/20"
            size="sm"
            variant="ghost"
          >
            <DeleteIcon aria-hidden />
            Delete lead
          </Button>
        </TabsContent>
        <TabsContent className="p-5" value="contacts">
          <div className="flex items-center gap-3 rounded-lg border p-3">
            <GradientAvatar seed={lead.contact.name} size="default" />
            <div className="min-w-0">
              <p className="truncate">{lead.contact.name}</p>
              <p className="truncate text-muted-foreground text-sm">
                {lead.contact.role}
              </p>
            </div>
            <Button
              aria-label={`Email ${lead.contact.name}`}
              onClick={compose}
              className="ms-auto"
              size="icon-sm"
              variant="ghost"
            >
              <EmailIcon />
            </Button>
          </div>
        </TabsContent>
      </Tabs>
    </aside>
  );

  const activityColumn = (
    <Tabs
      className="@container/activity flex flex-col gap-0 lg:h-full lg:min-h-0 lg:overflow-y-auto lg:overscroll-y-contain"
      defaultValue="overview"
    >
      <div className="border-b px-5">
        {/* Scrollable: six tabs with counts need about 630px, and on a phone
            the row ran past the screen. */}
        <TabsList className="w-auto justify-start" scrollable variant="line">
          <TabsTrigger className="flex-none" value="overview">
            <OverviewIcon aria-hidden />
            Overview
          </TabsTrigger>
          <TabsTrigger className="flex-none" value="activities">
            <ActivityIcon aria-hidden />
            Activities
          </TabsTrigger>
          {RECORD_TABS.map((tab) => (
            <TabsTrigger
              className="flex-none"
              key={tab.value}
              value={tab.value}
            >
              <tab.icon aria-hidden />
              {tab.label}
              <span className="text-muted-foreground tabular-nums">
                {tab.value === "emails" ? emails.length : 0}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </div>

      <TabsContent className="flex flex-col gap-4 p-5" value="overview">
        <Card size="sm" variant="outline">
          <CardContent className="flex flex-col gap-4">
            <StageStepper current={lead.stage} onSelect={onStageChange} />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                disabled={lead.stage === "won"}
                onClick={() => onStageChange("won")}
                size="sm"
              >
                <WonIcon aria-hidden />
                Mark won
              </Button>
              <Button
                disabled={lead.stage === "lost"}
                onClick={() => onStageChange("lost")}
                size="sm"
                variant="outline"
              >
                <LostIcon aria-hidden />
                Mark lost
              </Button>
              <span className="ms-auto text-muted-foreground text-xs">
                Click a stage to move the lead there
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Four up only when this column, not the window, has the room: the
            details panel beside it takes 300 to 560px, and at 1280px four
            tiles left a $1,250,000 deal about 100px, so it broke in two. */}
        <div className="grid @3xl/activity:grid-cols-4 grid-cols-2 gap-4">
          <Tile
            caption={`${record.plan} · ${seats(record.seats)}`}
            label="Value"
            value={money.format(lead.value)}
          />
          <Tile
            caption={`${lead.probability}% probability`}
            label="Weighted"
            value={money.format((lead.value * lead.probability) / 100)}
          />
          <Tile
            caption={`Since ${record.createdOn}`}
            label="Days open"
            value={String(record.ageDays)}
          />
          <Tile
            caption={lead.quietFor === 0 ? "11:00 AM" : "No reply since"}
            label="Last activity"
            value={lastActivity(lead.quietFor)}
          />
        </div>

        <Card size="sm" variant="outline">
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <StepIcon aria-hidden className="size-4 text-muted-foreground" />
              <h3 className="font-medium text-sm">Next step</h3>
              <Button
                aria-label="Edit next step"
                className="ms-auto"
                size="icon-xs"
                variant="ghost"
              >
                <EditIcon />
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <span>{lead.nextStep}</span>
              <span className="text-muted-foreground text-sm">
                Due {record.nextStepDue}
              </span>
              <Button className="ms-auto" size="xs" variant="outline">
                <TaskIcon aria-hidden />
                Make it a task
              </Button>
            </div>
          </CardContent>
        </Card>

        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-sm">Stage history</h3>
            <Button size="xs" variant="ghost">
              <ActivityIcon aria-hidden />
              All activity
            </Button>
          </div>
          <Timeline aria-label="Stage history">
            {history.map((entry) => (
              <TimelineItem key={`${entry.stage}-${entry.at}-${entry.label}`}>
                <TimelineMarker>
                  <StageMarkerIcon stage={entry.stage} verb={entry.verb} />
                </TimelineMarker>
                <TimelineContent>
                  {entry.by} <TimelineAction>{entry.verb}</TimelineAction>
                </TimelineContent>
                <TimelineTime>{entry.at}</TimelineTime>
              </TimelineItem>
            ))}
          </Timeline>
        </section>
      </TabsContent>

      <TabsContent className="flex flex-col gap-4 p-5" value="activities">
        {history.length === 0 ? (
          <RecordEmpty
            action="Log an activity"
            art={<ActivityArt />}
            description="Calls, emails and stage changes on this lead show up here."
            title="No activity yet"
          />
        ) : (
          <ActivityFeed
            extra={[
              // Sent from this page today, newest first, ahead of a stage
              // move made here.
              ...emails.map((email) => ({
                actor: "You",
                actorKind: "person" as const,
                id: `${lead.id}-email-${email.id}`,
                iso: TODAY.toISOString(),
                kind: "email" as const,
                object: email.subject || "(no subject)",
                verb: `emailed ${email.to.join(", ")} about`,
              })),
              ...(history[0]?.at === "Today"
                ? [
                    {
                      actor: "You",
                      actorKind: "person" as const,
                      id: `${lead.id}-stage-today`,
                      iso: TODAY.toISOString(),
                      kind: "stage" as const,
                      verb: history[0].verb,
                    },
                  ]
                : []),
            ]}
            key={lead.id}
            lead={lead}
          />
        )}
      </TabsContent>
      {RECORD_TABS.map((tab) => (
        <TabsContent className="p-5" key={tab.value} value={tab.value}>
          {tab.value === "emails" && emails.length > 0 ? (
            <SentEmails emails={emails} onCompose={compose} />
          ) : (
            <RecordEmpty
              action={tab.action}
              art={tab.art}
              description={tab.empty}
              onAction={tab.value === "emails" ? compose : undefined}
              title={`No ${tab.label.toLowerCase()} yet`}
            />
          )}
        </TabsContent>
      ))}
    </Tabs>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <TooltipProvider>
        <div className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
          {leading}
          {/* One line at any width: below sm "Leads" is its icon and the
              position goes, so the company name keeps the room. */}
          <Breadcrumb className="min-w-0">
            <BreadcrumbList className="flex-nowrap">
              <BreadcrumbItem>
                <BreadcrumbLink
                  className="flex items-center gap-2"
                  href="#"
                  onClick={(event) => {
                    event.preventDefault();
                    onClose();
                  }}
                >
                  <LeadsIcon aria-hidden className="size-4" />
                  <span className="max-sm:sr-only">Leads</span>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="min-w-0">
                <BreadcrumbPage className="truncate">
                  {lead.company}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          {/* Where you are in the list, then how to move through it and
              leave: Previous, Next, Close, so Close sits at the edge. */}
          <div className="ms-auto flex shrink-0 items-center gap-1.5">
            <span className="me-1 text-muted-foreground text-xs tabular-nums max-sm:hidden">
              {position}
            </span>
            <BarButton label="Previous lead" onClick={onPrevious} shortcut="K">
              <ChevronUpIcon />
            </BarButton>
            <BarButton label="Next lead" onClick={onNext} shortcut="J">
              <ChevronDownIcon />
            </BarButton>
            <BarButton label="Close" onClick={onClose} shortcut="Esc">
              <CloseRecordIcon />
            </BarButton>
          </div>
        </div>
      </TooltipProvider>

      <div className="flex min-h-0 flex-1 flex-col" ref={bodyRef}>
        {wide ? (
          // Drag the divider to give the details more or less room, like a
          // split view. Pixel sizes, so the details keep their width when
          // the window resizes.
          <ResizablePanelGroup
            className="min-h-0 flex-1"
            orientation="horizontal"
          >
            <ResizablePanel defaultSize="380px" maxSize="560px" minSize="300px">
              {detailsColumn}
            </ResizablePanel>
            <ResizableHandle aria-label="Resize details panel" />
            <ResizablePanel>{activityColumn}</ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain">
            {detailsColumn}
            {activityColumn}
          </div>
        )}
      </div>

      {composing === lead.id ? (
        <EmailComposer
          lead={lead}
          onClose={closeComposer}
          onSend={(email) => {
            onSendEmail(email);
            closeComposer();
          }}
        />
      ) : null}
    </div>
  );
}

const WHITESPACE = /\s+/g;

/** The emails sent from this page, newest first, with a button to write
 * another. */
function SentEmails({
  emails,
  onCompose,
}: {
  emails: SentEmail[];
  onCompose: (event: { currentTarget: HTMLElement }) => void;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="font-medium text-sm">
          {emails.length} {emails.length === 1 ? "email" : "emails"}
        </h3>
        <Button onClick={onCompose} size="xs" variant="outline">
          <PlusIcon aria-hidden />
          New email
        </Button>
      </div>
      <ul className="flex flex-col divide-y overflow-hidden rounded-lg border">
        {emails.map((email) => (
          <SentEmailRow email={email} key={email.id} />
        ))}
      </ul>
    </section>
  );
}

/**
 * One sent email. Closed, it fits the list: the subject and recipients end
 * in an ellipsis and the body shows two lines. A `title` never shows on
 * touch, so the subject is a button that opens the email in full, and
 * while it is closed the whole row answers a tap.
 */
function SentEmailRow({ email }: { email: SentEmail }) {
  const [open, setOpen] = useState(false);
  const detailsId = useId();
  const recipients = [...email.to, ...email.cc].join(", ");
  return (
    <li
      className={cn(
        "relative flex flex-col gap-1 px-4 py-3 transition-[background-color] duration-(--duration-fast) ease-(--ease-ks-out)",
        !open && "hover:bg-muted/50 active:bg-muted/50"
      )}
    >
      <div className="flex items-baseline gap-3">
        <button
          aria-controls={detailsId}
          aria-expanded={open}
          className={cn(
            "min-w-0 flex-1 cursor-pointer touch-manipulation rounded-sm text-start font-medium text-sm focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2",
            // Closed, the button's hit area covers the row; open, the row's
            // text is free to select.
            open ? "wrap-anywhere" : "truncate after:absolute after:inset-0"
          )}
          onClick={() => setOpen(!open)}
          title={open ? undefined : email.subject}
          type="button"
        >
          {email.subject}
        </button>
        <span className="shrink-0 text-muted-foreground text-xs">
          {email.at}
        </span>
      </div>
      <div className="flex flex-col gap-1" id={detailsId}>
        {/* Closed, the recipients end in an ellipsis, with all of them in
            the title; the attachment count sits outside the cut so a long
            address cannot hide it. */}
        <span
          className={cn(
            "flex min-w-0 gap-1 text-muted-foreground text-xs",
            open && "flex-col"
          )}
        >
          <span
            className={open ? "wrap-anywhere" : "truncate"}
            title={open ? undefined : recipients}
          >
            To {recipients}
          </span>
          {email.attachments.length > 0 && !open ? (
            <span className="shrink-0">
              · {email.attachments.length} attached
            </span>
          ) : null}
        </span>
        {email.body ? (
          <p
            className={cn(
              "text-muted-foreground text-sm",
              open ? "wrap-anywhere whitespace-pre-line" : "line-clamp-2"
            )}
          >
            {open ? email.body : email.body.replace(WHITESPACE, " ")}
          </p>
        ) : null}
        {/* Open, each file's name reads in full, wrapping if it must. */}
        {open && email.attachments.length > 0 ? (
          <ul aria-label="Attachments" className="flex flex-wrap gap-1.5 pt-1">
            {email.attachments.map((file) => (
              <li
                className="flex min-h-6 min-w-0 max-w-full items-start gap-1 rounded-md border bg-muted/50 px-2 py-1 text-xs"
                key={file}
              >
                <AttachIcon
                  aria-hidden
                  className="mt-px size-3 shrink-0 text-muted-foreground"
                />
                <span className="wrap-anywhere min-w-0">{file}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}

const RECORD_TABS = [
  {
    action: "Write the first one",
    art: <EmailsArt />,
    empty: "Emails with this lead's people show here as they sync.",
    icon: EmailIcon,
    label: "Emails",
    value: "emails",
  },
  {
    action: "Add a task",
    art: <TasksArt />,
    empty: "Turn the next step into a task to track it here.",
    icon: TaskIcon,
    label: "Tasks",
    value: "tasks",
  },
  {
    action: "Schedule a meeting",
    art: <MeetingsArt />,
    empty: "Meetings booked with this lead's people appear here.",
    icon: MeetingIcon,
    label: "Meetings",
    value: "meetings",
  },
  {
    action: "Write a note",
    art: <NotesArt />,
    empty: "Write down what you learn on calls so the team can see it.",
    icon: NotesIcon,
    label: "Notes",
    value: "notes",
  },
];

/** An icon button in the record bar with its name and shortcut in a
 * tooltip. Disabled (and so skipped) when it has nowhere to go. */
function BarButton({
  children,
  label,
  onClick,
  shortcut,
}: {
  children: ReactNode;
  label: string;
  onClick?: () => void;
  shortcut: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-keyshortcuts={shortcut === "Esc" ? "Escape" : shortcut}
            aria-label={label}
            disabled={!onClick}
            onClick={onClick}
            size="icon-sm"
            variant="ghost"
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>
        <span className="flex items-center gap-2">
          {label}
          <Kbd>{shortcut}</Kbd>
        </span>
      </TooltipContent>
    </Tooltip>
  );
}

/** A CSS time token in ms. Browsers report "250ms" as ".25s". */
function toMs(value: string, fallback: number) {
  const number = Number.parseFloat(value);
  if (Number.isNaN(number)) {
    return fallback;
  }
  return value.trim().endsWith("ms") ? number : number * 1000;
}

/** The marker for a stage event: a plus for creation, a check for Won, a
 * cross for Lost, a dot for any other move. */
function StageMarkerIcon({ stage, verb }: { stage: LeadStage; verb: string }) {
  if (verb.startsWith("created")) {
    return <PlusIcon />;
  }
  if (stage === "won") {
    return <WonIcon className="text-(--success-text,var(--success))" />;
  }
  if (stage === "lost") {
    return <LostIcon className="text-destructive" />;
  }
  return <StageEventIcon />;
}

function lastActivity(days: number) {
  if (days === 0) {
    return "Today";
  }
  if (days === 1) {
    return "Yesterday";
  }
  return `${days} days ago`;
}

function Tile({
  caption,
  label,
  value,
}: {
  caption: string;
  label: string;
  value: string;
}) {
  return (
    <Card size="sm" variant="outline">
      <CardContent className="flex flex-col gap-1">
        <span className="text-muted-foreground text-sm">{label}</span>
        <StatValue className="text-2xl">{value}</StatValue>
        <span className="text-muted-foreground text-xs">{caption}</span>
      </CardContent>
    </Card>
  );
}

/**
 * The pipeline as segments: every stage up to the current one is filled.
 * Each label is a button that moves the lead to that stage. A lost lead
 * fills nothing and says so.
 */
function StageStepper({
  current,
  onSelect,
}: {
  current: LeadStage;
  onSelect: (stage: LeadStage) => void;
}) {
  const reached = current === "lost" ? -1 : PIPELINE.indexOf(current);
  return (
    <ol aria-label="Pipeline stage" className="grid grid-cols-5 gap-1">
      {PIPELINE.map((step, index) => {
        const isCurrent = step === current;
        return (
          <li key={step}>
            <button
              aria-current={isCurrent ? "step" : undefined}
              className="group flex w-full cursor-pointer flex-col gap-2 rounded-sm text-start focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2"
              onClick={() => onSelect(step)}
              type="button"
            >
              <span
                aria-hidden
                className={cn(
                  "h-1 w-full rounded-full transition-colors duration-(--duration-fast) ease-(--ease-ks-out)",
                  index <= reached
                    ? "bg-foreground"
                    : "bg-muted group-hover:bg-muted-foreground/40"
                )}
              />
              {/* Ends in an ellipsis: on a phone a fifth of the card is
                  about 57px, narrower than "Negotiation", and a label that
                  ran into the next one read as a single word. */}
              <span
                className={cn(
                  "truncate text-xs",
                  isCurrent
                    ? "text-foreground"
                    : "text-muted-foreground group-hover:text-foreground"
                )}
                title={STAGE[step].label}
              >
                {STAGE[step].label}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/** An empty tab: an illustration of what will be here, the message and
 * the first action. */
function RecordEmpty({
  action,
  art,
  description,
  onAction,
  title,
}: {
  action: string;
  art: ReactNode;
  description: string;
  onAction?: (event: { currentTarget: HTMLElement }) => void;
  title: string;
}) {
  return (
    <Empty className="py-12">
      <EmptyHeader>
        <div aria-hidden className="mb-6">
          {art}
        </div>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={onAction} size="sm">
          {action}
        </Button>
      </EmptyContent>
    </Empty>
  );
}
