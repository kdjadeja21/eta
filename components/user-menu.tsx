"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { LogOut, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function UserAvatar({
  imageUrl,
  initials,
}: {
  imageUrl?: string | null;
  initials: string;
}) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        className="size-full rounded-full object-cover"
      />
    );
  }

  return (
    <span className="flex size-full items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
      {initials}
    </span>
  );
}

export function UserMenu() {
  const { isLoaded, user } = useUser();
  const { openUserProfile, signOut } = useClerk();

  if (!isLoaded) {
    return (
      <div
        className="size-8 animate-pulse rounded-full bg-muted"
        aria-hidden
      />
    );
  }

  const primaryName =
    user?.fullName ||
    user?.username ||
    user?.primaryEmailAddress?.emailAddress ||
    "Account";
  const secondaryCandidate =
    user?.username || user?.primaryEmailAddress?.emailAddress;
  const secondaryName =
    secondaryCandidate && secondaryCandidate !== primaryName
      ? secondaryCandidate
      : null;
  const initials = getInitials(primaryName);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="size-8 shrink-0 cursor-pointer overflow-hidden rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <UserAvatar imageUrl={user?.imageUrl} initials={initials} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="flex items-center gap-2 px-2 py-1.5">
          <div className="size-8 shrink-0 overflow-hidden rounded-full">
            <UserAvatar imageUrl={user?.imageUrl} initials={initials} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-popover-foreground">
              {primaryName}
            </p>
            {secondaryName && (
              <p className="truncate text-xs text-muted-foreground">
                {secondaryName}
              </p>
            )}
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={() => openUserProfile()}
        >
          <Settings />
          Manage account
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer"
          onSelect={() => {
            void signOut({ redirectUrl: "/sign-in" });
          }}
        >
          <LogOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
