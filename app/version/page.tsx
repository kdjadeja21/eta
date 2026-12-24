import type { Metadata } from "next";
import Link from "next/link";
import { ModeToggle } from "@/components/mode-toggle";
import { DayPreview } from "@/components/sky/day-preview";
import versionData from "@/lib/version.json";
import { RefreshButton } from "./refresh-button";
import { VersionDetails } from "./version-details";
import { VersionScreen } from "./version-screen";

export const metadata: Metadata = {
  title: "Version | Expense Tracker",
  description: "Application version and deployment information",
};

export default function VersionPage() {
  return (
    <VersionScreen>
      <header className="z-10 flex shrink-0 items-center justify-between">
        <Link href="/daily-view" className="flex items-center gap-2 font-semibold">
          <span className="text-xl">💰</span>
          <span>Expense Tracker</span>
        </Link>
        <div className="flex items-center gap-2">
          <RefreshButton />
          <ModeToggle />
        </div>
      </header>

      <VersionDetails
        version={versionData.version}
        lastUpdated={versionData.lastUpdated}
        timezone={versionData.timezone}
      />
      <DayPreview />
    </VersionScreen>
  );
}
