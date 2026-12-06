"use client";

import { Button } from "@keystoneui/react/button";
import { Calendar } from "@keystoneui/react/calendar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@keystoneui/react/dropdown-menu";
import { Input } from "@keystoneui/react/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@keystoneui/react/popover";
import {
  CalendarDays as CloseIcon,
  Copy as CopyIcon,
  Pencil as EditIcon,
  Ellipsis as MoreIcon,
  CircleUser as OwnerIcon,
  Trash2 as RemoveIcon,
  Globe as WebsiteIcon,
} from "lucide-react";
import {
  type ComponentType,
  type ReactNode,
  type SVGProps,
  useEffect,
  useRef,
  useState,
} from "react";
import { GradientAvatar } from "./lead-avatar";

interface FactProps {
  /** A trailing control, such as the row's options menu. */
  action?: ReactNode;
  children: ReactNode;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
}

/**
 * One label/value row of the details list. The row spans both columns of
 * the list's grid as a subgrid, so every label and value stays aligned, and
 * it highlights while hovered or while anything inside it has focus.
 */
export function Fact({ action, children, icon: Icon, label }: FactProps) {
  return (
    <div className="group/fact col-span-2 -mx-2 grid min-h-9 grid-cols-subgrid items-center rounded-md px-2 transition-colors duration-(--duration-fast) ease-(--ease-ks-out) focus-within:bg-muted/50 hover:bg-muted/50 has-data-popup-open:bg-muted/50">
      <dt className="flex items-center gap-2 text-muted-foreground text-sm">
        <Icon aria-hidden className="size-4 shrink-0" />
        {label}
      </dt>
      {/* A block, not a flex row: a flex item drops its leading space, so
          "$29,760 / yr" would read "$29,760/ yr". */}
      <dd className="min-w-0 text-sm">
        {action ? (
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">{children}</div>
            {action}
          </div>
        ) : (
          children
        )}
      </dd>
    </div>
  );
}

const SCHEME = /^https?:\/\//i;
const TRAILING_SLASHES = /\/+$/;

/** A typed address without its scheme or trailing slash, so the link never
 * reads "https://https://". */
function toDomain(value: string) {
  return value.trim().replace(SCHEME, "").replace(TRAILING_SLASHES, "");
}

interface WebsiteFactProps {
  onChange: (website: string | null) => void;
  /** The address without its scheme; null or empty when there is none. */
  website: string | null;
}

/**
 * The website row: a link, plus an options menu to edit, copy or remove it.
 * The menu button shows on hover or focus, and always on touch screens.
 */
export function WebsiteFact({ onChange, website }: WebsiteFactProps) {
  const [editing, setEditing] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Set when an edit ends, so the next render puts focus back on the button.
  const restoreFocus = useRef<boolean>(false);
  // Enter saves and then focus leaves the input; this stops that blur from
  // saving a second time, and Escape from saving at all.
  const settled = useRef<boolean>(false);
  // Set by the Edit item, read as the menu closes.
  const editChosen = useRef<boolean>(false);

  useEffect(() => {
    if (editing) {
      settled.current = false;
      inputRef.current?.focus();
      inputRef.current?.select();
    } else if (restoreFocus.current) {
      restoreFocus.current = false;
      triggerRef.current?.focus();
    }
  }, [editing]);

  const finish = (next?: string) => {
    if (settled.current) {
      return;
    }
    settled.current = true;
    if (next !== undefined) {
      const domain = toDomain(next);
      onChange(domain === "" ? null : domain);
    }
    restoreFocus.current = true;
    setEditing(false);
  };

  const copy = () => {
    if (!website) {
      return;
    }
    navigator.clipboard?.writeText(website).catch(() => {
      // Clipboard access denied: the menu closes and nothing else happens.
    });
  };

  const menu = (
    <DropdownMenu
      onOpenChange={(open) => {
        if (open) {
          editChosen.current = false;
        }
      }}
    >
      <DropdownMenuTrigger
        ref={triggerRef}
        render={
          <Button
            aria-label="Website options"
            className="shrink-0 opacity-0 pointer-coarse:opacity-100 transition-[opacity,scale,background-color,color,border-color,box-shadow,outline-color] duration-(--duration-fast) ease-(--ease-ks-out) focus-visible:opacity-100 group-focus-within/fact:opacity-100 group-hover/fact:opacity-100 data-popup-open:opacity-100"
            size="icon-xs"
            variant="ghost"
          />
        }
      >
        <MoreIcon aria-hidden />
      </DropdownMenuTrigger>
      {/* Choosing Edit hands focus to the input, so the menu must not take
          it back to the button as it closes. */}
      <DropdownMenuContent align="end" finalFocus={() => !editChosen.current}>
        <DropdownMenuItem
          onClick={() => {
            editChosen.current = true;
            setEditing(true);
          }}
        >
          <EditIcon aria-hidden />
          Edit website
        </DropdownMenuItem>
        {website ? (
          <>
            <DropdownMenuItem onClick={copy}>
              <CopyIcon aria-hidden />
              Copy website
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onChange(null)}
              variant="destructive"
            >
              <RemoveIcon aria-hidden />
              Remove
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  let value: ReactNode;
  if (editing) {
    value = (
      <Input
        aria-label="Website"
        defaultValue={website ?? ""}
        onBlur={(event) => finish(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            finish(event.currentTarget.value);
          } else if (event.key === "Escape") {
            // Handled here, so the record page does not close on Escape.
            event.preventDefault();
            event.stopPropagation();
            finish();
          }
        }}
        placeholder="example.com"
        ref={inputRef}
        size="sm"
      />
    );
  } else if (website) {
    value = (
      <a
        className="block truncate underline-offset-2 hover:underline active:underline"
        href={`https://${website}`}
        rel="noreferrer"
        target="_blank"
        title={website}
      >
        {website}
      </a>
    );
  } else {
    value = <span className="text-muted-foreground">—</span>;
  }

  return (
    <Fact action={menu} icon={WebsiteIcon} label="Website">
      {value}
    </Fact>
  );
}

/**
 * The look of a value you can click to change: it sits in the value column
 * like plain text and shows a quiet fill on hover, so the row reads the same
 * as its neighbours until you reach for it. On the xs control rung (24px),
 * like the row's icon-xs buttons, inside the 36px row.
 */
export const EDITABLE_VALUE =
  "-mx-1.5 inline-flex h-(--ks-control-xs,1.5rem) max-w-full cursor-pointer items-center gap-2 rounded-md px-1.5 text-sm outline-none transition-colors duration-(--duration-fast) ease-(--ease-ks-out) hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring/50 focus-visible:outline-offset-2 active:bg-muted data-popup-open:bg-muted";

function OwnerAvatar({ name }: { name: string }) {
  return <GradientAvatar seed={name} size="xs" />;
}

interface OwnerFactProps {
  onChange: (owner: string) => void;
  owner: string;
  /** Everyone the lead can be assigned to. */
  owners: readonly string[];
}

/** The owner row: the owner's name opens a menu to hand the lead over. */
export function OwnerFact({ onChange, owner, owners }: OwnerFactProps) {
  return (
    <Fact icon={OwnerIcon} label="Owner">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <button
              aria-label={`Owner: ${owner}. Change owner`}
              className={EDITABLE_VALUE}
              type="button"
            />
          }
        >
          <OwnerAvatar name={owner} />
          <span className="truncate">{owner}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          <DropdownMenuRadioGroup
            onValueChange={(next) => onChange(String(next))}
            value={owner}
          >
            {owners.map((name) => (
              <DropdownMenuRadioItem key={name} value={name}>
                <OwnerAvatar name={name} />
                {name}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </Fact>
  );
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

interface CloseDateFactProps {
  /** "Nov 1, 2026", as the fixture stores it. */
  date: string;
  onChange: (date: string) => void;
}

/** The expected-close row: the date opens a calendar to move it. */
export function CloseDateFact({ date, onChange }: CloseDateFactProps) {
  const [open, setOpen] = useState(false);
  const selected = new Date(date);
  return (
    <Fact icon={CloseIcon} label="Expected close">
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger
          render={
            <button
              aria-label={`Expected close: ${date}. Change date`}
              className={EDITABLE_VALUE}
              type="button"
            />
          }
        >
          {date}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            defaultMonth={selected}
            mode="single"
            onSelect={(next) => {
              if (next) {
                onChange(DATE_FORMAT.format(next));
                setOpen(false);
              }
            }}
            selected={selected}
          />
        </PopoverContent>
      </Popover>
    </Fact>
  );
}
