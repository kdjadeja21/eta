import type React from "react";
import { ModeToggle } from "@/components/mode-toggle";
import { UserMenu } from "@/components/user-menu";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AmountPrivacyProvider } from "@/components/amount-privacy";
import { CurrencyProvider } from "@/components/currency-context";
import { CurrencyDropdown } from "@/components/currency-dropdown";
import { BrandLogo } from "@/components/brand-logo";
import { DashboardNav, MobileBottomNav } from "./dashboard-nav";
import { DashboardFooter } from "./dashboard-footer";
import { MobileAddExpenseProvider } from "./mobile-add-expense";
import { DashboardShell } from "./dashboard-shell";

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
      <AmountPrivacyProvider>
        <MobileAddExpenseProvider>
          <DashboardShell>
            <header className="sticky top-0 z-50 flex h-16 items-center gap-4 border-b bg-background px-4 md:px-6">
              <Link
                href="/daily-view"
                className="flex items-center gap-2 font-semibold"
              >
                <BrandLogo />
              </Link>
              <DashboardNav />
              <div className="ml-auto flex items-center gap-4">
                <CurrencyDropdown />
                <ModeToggle />
                <UserMenu />
              </div>
            </header>
            <main className="flex-1">{children}</main>
            <DashboardFooter />
            <MobileBottomNav />
          </DashboardShell>
        </MobileAddExpenseProvider>
      </AmountPrivacyProvider>
    </CurrencyProvider>
  );
}
