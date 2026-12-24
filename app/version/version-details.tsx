"use client";

import { Clock, Globe, Tag } from "lucide-react";
import { SkyLandscape } from "@/components/sky/landscape";

type VersionDetailsProps = {
  version: string;
  lastUpdated: string;
  timezone: string;
};

const compactDateOptions: Intl.DateTimeFormatOptions = {
  year: "numeric",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
};

function formatUtcDate(isoString: string) {
  const date = new Date(isoString);

  return new Intl.DateTimeFormat("en-US", {
    ...compactDateOptions,
    timeZone: "UTC",
  }).format(date);
}

function formatLocalDate(isoString: string) {
  const date = new Date(isoString);

  return new Intl.DateTimeFormat(undefined, compactDateOptions).format(date);
}

function getLocalTimezoneLabel() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function VersionDetails({
  version,
  lastUpdated,
  timezone,
}: VersionDetailsProps) {
  const details = [
    { id: "utc", icon: Clock, label: "Last Deployed (UTC)", value: formatUtcDate(lastUpdated) },
    {
      id: "local",
      icon: Globe,
      label: `Last Deployed (${getLocalTimezoneLabel()})`,
      value: formatLocalDate(lastUpdated),
    },
    { id: "stored", icon: Tag, label: "Stored Timezone", value: timezone },
  ];

  return (
    <>
      <section className="daily-on-sky daily-hero relative isolate flex min-h-0 flex-1 flex-col">
        <SkyLandscape variant="overview" />
        <div className="daily-shade" aria-hidden />
        <div className="daily-wrap pt-1">
          <h1 className="daily-display text-2xl md:text-4xl [@media(max-height:420px)]:text-xl">
            Application version
          </h1>
          <p className="daily-numeric text-6xl leading-tight tracking-[-0.065em] md:text-8xl [@media(max-height:560px)]:text-4xl">
            {version}
          </p>
          <p className="text-sm [@media(max-height:420px)]:hidden">
            Deployment details for the Expense Tracker app
          </p>
        </div>
      </section>

      <main className="daily-wrap shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <dl className="divide-y border-b [@media(max-height:560px)_and_(min-width:500px)]:grid [@media(max-height:560px)_and_(min-width:500px)]:grid-cols-3 [@media(max-height:560px)_and_(min-width:500px)]:gap-4 [@media(max-height:560px)_and_(min-width:500px)]:divide-y-0">
          {details.map(({ id, icon: Icon, label, value }) => (
            <div key={id} className="flex items-center gap-3 py-2.5 [@media(max-height:640px)]:py-1.5">
              <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              <div className="flex min-w-0 flex-1 flex-col md:flex-row md:justify-between md:gap-4 [@media(max-height:560px)]:!flex-col [@media(max-height:560px)]:!gap-0">
                <dt className="text-xs font-bold sm:text-sm">{label}</dt>
                <dd className="text-xs text-muted-foreground sm:text-sm">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
        <p className="pt-2 text-[11px] leading-snug text-muted-foreground sm:text-xs">
          This page is updated automatically on every production build. The JSON
          API is available at{" "}
          <code className="rounded bg-muted px-1 py-0.5 font-mono">/api/version</code>.
        </p>
      </main>
    </>
  );
}
