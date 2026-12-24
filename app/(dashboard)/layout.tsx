import type React from "react";
import { UserButton } from "@clerk/nextjs";
import { ModeToggle } from "@/components/mode-toggle";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DM_Sans, Fraunces, Manrope } from "next/font/google";
import { auth } from "@clerk/nextjs/server";
import { CurrencyProvider } from "@/components/currency-context";
import { CurrencyDropdown } from "@/components/currency-dropdown";
import { DashboardNav, MobileBottomNav } from "./dashboard-nav";
import { DashboardFooter } from "./dashboard-footer";
import { MobileAddExpenseProvider } from "./mobile-add-expense";
import { DashboardShell } from "./dashboard-shell";

// Used by the sky-themed pages only, so other pages must not preload them.
const dmSans = DM_Sans({
  variable: "--font-daily-sans",
  subsets: ["latin", "latin-ext"],
  preload: false,
});

const fraunces = Fraunces({
  variable: "--font-daily-display",
  subsets: ["latin", "latin-ext"],
  weight: "700",
  preload: false,
});

const manrope = Manrope({
  variable: "--font-daily-numeric",
  subsets: ["latin", "latin-ext"],
  weight: "700",
  preload: false,
});

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  return (
    <CurrencyProvider>
      <MobileAddExpenseProvider>
        <DashboardShell
          fontClassName={`${dmSans.variable} ${fraunces.variable} ${manrope.variable}`}
        >
          <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
            <Link
              href="/daily-view"
              className="flex items-center gap-2 font-semibold"
            >
              <span className="text-xl">💰</span>
              <span>Expense Tracker</span>
            </Link>
            <DashboardNav />
            <div className="ml-auto flex items-center gap-4">
              <CurrencyDropdown />
              <ModeToggle />
              <UserButton />
            </div>
          </header>
          <main className="flex-1">{children}</main>
          <DashboardFooter />
          <MobileBottomNav />
        </DashboardShell>
      </MobileAddExpenseProvider>
    </CurrencyProvider>
  );
}
