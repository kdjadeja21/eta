"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { ChevronRight, LogOut, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function UserAvatar({
  hasImage,
  imageUrl,
  initials,
}: {
  hasImage?: boolean;
  imageUrl?: string | null;
  initials: string;
}) {
  if (hasImage && imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        className="size-full rounded-full object-cover"
      />
    );
  }

  return (
    <span className="flex size-full items-center justify-center rounded-full bg-accent text-accent-foreground font-semibold">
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

  const email = user?.primaryEmailAddress?.emailAddress;
  const primaryName =
    user?.fullName || user?.username || email || "Account";
  const secondaryName =
    user?.username && user.username !== primaryName
      ? `@${user.username}`
      : email && (email !== primaryName || primaryName === user?.username)
        ? email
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
          <UserAvatar
            hasImage={user?.hasImage}
            imageUrl={user?.imageUrl}
            initials={initials}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={10}
        className="w-[300px] rounded-[1.25rem] border border-border bg-background p-4 text-foreground shadow-xl"
      >
        <div className="flex items-center gap-3 rounded-xl bg-muted px-3.5 py-3">
          <div className="size-10 shrink-0 overflow-hidden rounded-full">
            <UserAvatar
              hasImage={user?.hasImage}
              imageUrl={user?.imageUrl}
              initials={initials}
            />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[14.5px] font-semibold leading-tight text-foreground">
              {primaryName}
            </p>
            {secondaryName && (
              <p className="truncate text-[12.5px] text-muted-foreground">
                {secondaryName}
              </p>
            )}
          </div>
        </div>
        <div className="mt-2.5 grid gap-1">
          <DropdownMenuItem
            onSelect={() => openUserProfile()}
            className="min-h-11 cursor-pointer gap-3 rounded-xl px-3 text-[14.5px] font-medium text-foreground focus:bg-muted focus:text-foreground"
          >
            <Settings className="size-[18px] text-muted-foreground" />
            <span>Manage account</span>
            <ChevronRight className="ml-auto size-4 text-muted-foreground" />
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => {
              void signOut({ redirectUrl: "/sign-in" });
            }}
            className="min-h-11 cursor-pointer gap-3 rounded-xl px-3 text-[14.5px] font-medium"
          >
            <LogOut className="size-[18px]" />
            <span>Sign out</span>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
