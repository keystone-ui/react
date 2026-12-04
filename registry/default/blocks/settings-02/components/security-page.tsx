"use client";

import { LockIcon } from "lucide-react";
import { Fragment, useState } from "react";
import {
  DEMO_NOW_MS,
  SESSION_TIMEOUTS,
  type SecuritySettings,
} from "@/components/mock-settings";
import {
  SettingsPageHeader,
  SettingsRow,
  SettingsSection,
  settingsLabelId,
  settingsRowId,
} from "@/components/settings-parts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
} from "@/components/ui/item";
import { RelativeTime } from "@/components/ui/relative-time";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TagGroup, TagGroupItem } from "@/components/ui/tag-group";
import {
  type Member,
  normalizeDomain,
  type Session,
} from "@/components/workspace-model";

export function SecurityPage({
  description,
  members,
  onChange,
  onSessionsChange,
  sessions,
  settings,
}: {
  description: string;
  members: readonly Member[];
  onChange: (settings: SecuritySettings) => void;
  onSessionsChange: (sessions: Session[]) => void;
  sessions: readonly Session[];
  settings: SecuritySettings;
}) {
  const withoutTwoFactor = members.filter((m) => !m.twoFactor).length;
  const others = sessions.filter((s) => !s.current);

  let twoFactorNote = "Everyone has set up two-factor authentication.";
  if (withoutTwoFactor > 0) {
    twoFactorNote = settings.requireTwoFactor
      ? `${withoutTwoFactor} ${withoutTwoFactor === 1 ? "person has" : "people have"} to set it up the next time they sign in.`
      : `${withoutTwoFactor} ${withoutTwoFactor === 1 ? "person hasn't" : "people haven't"} set it up yet.`;
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsPageHeader description={description} title="Security" />

      <SettingsSection
        description="These apply to everyone in the workspace."
        title="Authentication"
      >
        <SettingsRow
          description={twoFactorNote}
          htmlFor="security-two-factor-input"
          id="security-two-factor"
          label="Require two-factor authentication"
        >
          <Switch
            checked={settings.requireTwoFactor}
            className="@md/field-group:self-end"
            id="security-two-factor-input"
            onCheckedChange={(requireTwoFactor) =>
              onChange({ ...settings, requireTwoFactor })
            }
          />
        </SettingsRow>
        <SettingsRow
          description="Of inactivity, on every device."
          htmlFor="security-timeout-input"
          id="security-timeout"
          label="Sign people out after"
        >
          <Select
            items={SESSION_TIMEOUTS}
            onValueChange={(value) =>
              onChange({ ...settings, sessionTimeout: Number(value) })
            }
            value={String(settings.sessionTimeout)}
          >
            <SelectTrigger
              className="w-full"
              id="security-timeout-input"
              size="sm"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SESSION_TIMEOUTS).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsRow>
      </SettingsSection>

      <SingleSignOnSection available={false} />

      <AllowedDomainsSection
        domains={settings.allowedDomains}
        onChange={(allowedDomains) => onChange({ ...settings, allowedDomains })}
      />

      <SettingsSection
        description="Devices signed in to your account. Sign out any you don't recognize."
        footer={
          <Button
            disabled={others.length === 0}
            onClick={() => onSessionsChange(sessions.filter((s) => s.current))}
            size="sm"
            variant="outline"
          >
            Sign out other sessions
          </Button>
        }
        settingId="security-sessions"
        title="Your sessions"
      >
        <Table size="lg">
          <TableHeader>
            <TableRow>
              <TableHead>Device</TableHead>
              <TableHead className="hidden sm:table-cell">Location</TableHead>
              <TableHead className="hidden sm:table-cell">
                Last active
              </TableHead>
              <TableHead className="w-0">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sessions.map((s) => (
              <TableRow key={s.id}>
                {/* On a phone the device wraps and its location and last
                    activity sit under it, rather than three one-line columns
                    pushing Sign out behind a sideways scroll. */}
                <TableCell className="font-medium" wrap>
                  {s.device}
                  {s.current ? (
                    <Badge className="ms-2" variant="secondary">
                      This device
                    </Badge>
                  ) : null}
                  <span className="block font-normal text-muted-foreground text-xs sm:hidden">
                    {s.location} ·{" "}
                    <RelativeTime
                      date={s.lastActiveAt}
                      live={false}
                      now={DEMO_NOW_MS}
                    />
                  </span>
                </TableCell>
                <TableCell className="hidden text-muted-foreground sm:table-cell">
                  {s.location}
                </TableCell>
                <TableCell className="hidden text-muted-foreground sm:table-cell">
                  <RelativeTime
                    date={s.lastActiveAt}
                    live={false}
                    now={DEMO_NOW_MS}
                  />
                </TableCell>
                <TableCell className="text-end">
                  {s.current ? null : (
                    <Button
                      aria-label={`Sign out ${s.device}`}
                      onClick={() =>
                        onSessionsChange(sessions.filter((x) => x.id !== s.id))
                      }
                      size="sm"
                      variant="ghost"
                    >
                      Sign out
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SettingsSection>
    </div>
  );
}

function AllowedDomainsSection({
  domains,
  onChange,
}: {
  domains: readonly string[];
  onChange: (domains: string[]) => void;
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const add = () => {
    const domain = normalizeDomain(text);
    if (!domain) {
      setError("Enter a domain like acme.com.");
      return;
    }
    if (domains.includes(domain)) {
      setError(`${domain} is already on the list.`);
      return;
    }
    onChange([...domains, domain]);
    setText("");
    setError(null);
  };

  return (
    <SettingsSection
      description="Only addresses on these domains can be invited. Leave the list empty to allow any address."
      title="Allowed email domains"
    >
      <SettingsRow
        error={error ?? undefined}
        id="security-domains"
        label="Domains"
        stacked
      >
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
        >
          <Input
            aria-invalid={error ? true : undefined}
            aria-label="Add a domain"
            autoCapitalize="off"
            onChange={(event) => {
              setText(event.target.value);
              setError(null);
            }}
            placeholder="acme.com"
            size="sm"
            spellCheck={false}
            value={text}
          />
          <Button size="sm" type="submit" variant="outline">
            Add
          </Button>
        </form>
        {domains.length > 0 ? (
          <TagGroup
            aria-labelledby={settingsLabelId("security-domains")}
            onRemove={(value) => onChange(domains.filter((d) => d !== value))}
          >
            {domains.map((domain) => (
              <TagGroupItem key={domain} value={domain}>
                {domain}
              </TagGroupItem>
            ))}
          </TagGroup>
        ) : (
          <p className="text-muted-foreground text-sm">
            Any email address can be invited.
          </p>
        )}
      </SettingsRow>
    </SettingsSection>
  );
}

/**
 * A feature the plan does not include: the section stays, so people can see
 * what they would get, with its rows dimmed, its controls disabled and the
 * way to get it named at the top.
 */
function SingleSignOnSection({ available }: { available: boolean }) {
  const rows = [
    {
      description: "Sign in with Okta, Google Workspace or Microsoft Entra ID.",
      id: "saml",
      title: "SAML single sign-on",
    },
    {
      description:
        "Add and remove people automatically from your identity provider.",
      id: "scim",
      title: "SCIM provisioning",
    },
  ];
  return (
    <section
      aria-labelledby="security-sso-title"
      className="flex scroll-mt-6 flex-col gap-3 rounded-sm outline-2 outline-transparent outline-offset-4 transition-[outline-color] duration-(--duration-slow) ease-(--ease-ks-out) data-highlighted:outline-ring/60"
      id={settingsRowId("security-sso")}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="font-medium" id="security-sso-title">
            Single sign-on
          </h2>
          {available ? null : (
            <Badge variant="info">
              <LockIcon data-icon="inline-start" />
              Enterprise
            </Badge>
          )}
        </div>
        {available ? null : (
          <Button
            nativeButton={false}
            render={<a href="#billing-plan">See plans</a>}
            size="sm"
            variant="outline"
          />
        )}
      </div>
      <ItemGroup className="rounded-xl border-border-muted bg-card">
        {rows.map((row, index) => (
          <Fragment key={row.id}>
            {index > 0 ? <ItemSeparator /> : null}
            <Item aria-disabled={available ? undefined : true} role="listitem">
              <ItemContent className={available ? undefined : "opacity-60"}>
                <ItemTitle>{row.title}</ItemTitle>
                <ItemDescription>{row.description}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <Button disabled={!available} size="sm" variant="outline">
                  Configure
                </Button>
              </ItemActions>
            </Item>
          </Fragment>
        ))}
      </ItemGroup>
      {available ? null : (
        <p className="text-muted-foreground text-xs">
          Available on the Enterprise plan.
        </p>
      )}
    </section>
  );
}
