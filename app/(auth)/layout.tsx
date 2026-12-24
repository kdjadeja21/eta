import type { ReactNode } from "react";
import Link from "next/link";
import { ModeToggle } from "@/components/mode-toggle";
import { DayPreview } from "@/components/sky/day-preview";
import { SkyLandscape } from "@/components/sky/landscape";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="daily-shell flex min-h-dvh flex-col">
      <header className="z-10 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="text-xl">💰</span>
          <span>Expense Tracker</span>
        </Link>
        <ModeToggle />
      </header>
      <main className="daily-hero relative isolate flex flex-1 flex-col items-center justify-center px-4 pb-8">
        <SkyLandscape />
        <div className="daily-shade" aria-hidden />
        {children}
      </main>
      <DayPreview />
    </div>
  );
}
