"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, FileBarChart2, LayoutGrid, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useMobileAddExpense } from "./mobile-add-expense";

const navItems = [
  { href: "/daily-view", label: "Daily View", icon: CalendarDays },
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid },
  { href: "/reports", label: "Reports", icon: FileBarChart2 },
] as const;

const mobileNavItems = [navItems[0], navItems[1]] as const;

function isActiveRoute(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-5 whitespace-nowrap md:flex lg:gap-10">
      {navItems.map(({ href, label }) => {
        const isActive = isActiveRoute(pathname, href);

        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "border-b-[2.5px] border-transparent py-3 text-sm font-bold transition-colors",
              isActive
                ? "border-current text-primary"
                : "opacity-75 hover:opacity-100",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();
  const { openAddExpense } = useMobileAddExpense();

  return (
    <nav
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-[var(--vv-offset-bottom)] z-50 border-t bg-background px-[4vw] pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
        {mobileNavItems.map(({ href, label, icon: Icon }) => {
          const isActive = isActiveRoute(pathname, href);

          return (
            <Link
              key={href}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex h-[52px] flex-1 flex-col items-center justify-center gap-1 text-xs font-bold",
                isActive ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden />
              <span>{label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={openAddExpense}
          aria-label="Add expense"
          className="ml-2 flex h-[46px] shrink-0 items-center gap-2 rounded-full bg-primary px-7 font-bold text-primary-foreground transition-transform active:scale-95"
        >
          <Plus className="size-5" aria-hidden />
          Add
        </button>
      </div>
    </nav>
  );
}
