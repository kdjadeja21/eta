"use client";

import { useState, type FormEvent } from "react";
import { usePathname } from "next/navigation";
import { Check, Moon, Sun, type LucideProps } from "lucide-react";
import { isSkyRoute } from "@/app/(dashboard)/sky-routes";
import { useSkyTheme, type ThemeMode } from "@/components/sky-theme";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type View = "modes" | "times" | "location";

function AutoIcon({ className }: LucideProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M7.8 16 12 7l4.2 9M9.4 13h5.2" />
    </svg>
  );
}

const MODES = [
  { mode: "light", label: "Light", icon: Sun },
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "auto", label: "Auto", icon: AutoIcon },
] satisfies {
  mode: ThemeMode;
  label: string;
  icon: (props: LucideProps) => React.ReactNode;
}[];

function formatTime(time: string) {
  return new Date(`2000-01-01T${time}`).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ModeToggle() {
  const { mode, previewMinute } = useSkyTheme();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("modes");
  const current = MODES.find((item) => item.mode === mode);
  const CurrentIcon = current?.icon ?? Sun;
  const label = current ? `Theme: ${current.label}` : "Theme";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setView("modes");
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          className="cursor-pointer"
          aria-label={label}
          title={label}
        >
          <CurrentIcon className="h-[1.2rem] w-[1.2rem]" />
        </Button>
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-sm"
        // The preview slider takes focus, so don't hand it back to the trigger.
        onCloseAutoFocus={(event) => {
          if (previewMinute !== null) event.preventDefault();
        }}
      >
        <ThemeView view={view} setView={setView} close={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function ThemeView({
  view,
  setView,
  close,
}: {
  view: View;
  setView: (view: View) => void;
  close: () => void;
}) {
  switch (view) {
    case "modes":
      return <ModeList setView={setView} close={close} />;
    case "times":
      return <TimesForm close={close} />;
    case "location":
      return <LocationPrompt setView={setView} close={close} />;
    default: {
      const exhaustive: never = view;
      return exhaustive;
    }
  }
}

function ModeList({
  setView,
  close,
}: {
  setView: (view: View) => void;
  close: () => void;
}) {
  const { mode, schedule, place, chooseMode, clock, setPreviewMinute } =
    useSkyTheme();
  const [rise, set] = schedule;
  const canPreview = isSkyRoute(usePathname());
  const PeriodIcon = clock?.day ? Sun : Moon;

  const preview = () => {
    const now = new Date();
    setPreviewMinute(now.getHours() * 60 + now.getMinutes());
    close();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Theme</DialogTitle>
        <DialogDescription>
          {place
            ? "Auto follows daylight at your saved location."
            : `Auto follows your device clock from sunrise at ${formatTime(rise)} to sunset at ${formatTime(set)} and through the night.`}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-1">
        {MODES.map(({ mode: option, label, icon: Icon }) => (
          <button
            key={option}
            type="button"
            aria-pressed={mode === option}
            onClick={() => {
              chooseMode(option);
              close();
            }}
            className={cn(
              "flex min-h-12 cursor-pointer items-center gap-3.5 rounded-lg px-3 text-left font-medium transition-colors hover:bg-muted",
              mode === option && "bg-muted text-primary",
            )}
          >
            <Icon className="size-5" />
            {label}
            {mode === option && <Check className="ml-auto size-4" />}
          </button>
        ))}
      </div>
      {clock && (
        <p className="flex items-center gap-2.5 font-bold">
          <PeriodIcon className="size-5" aria-hidden />
          {clock.label}
          <time className="ml-auto text-sm font-medium text-muted-foreground">
            {clock.time.toLocaleTimeString([], {
              hour: "numeric",
              minute: "2-digit",
            })}
          </time>
        </p>
      )}
      <div className="flex flex-wrap gap-x-6 gap-y-1 border-t pt-3">
        {canPreview && (
          <Button variant="link" className="px-0" onClick={preview}>
            Preview day
          </Button>
        )}
        <Button variant="link" className="px-0" onClick={() => setView("times")}>
          Set times
        </Button>
        <Button
          variant="link"
          className="px-0"
          onClick={() => setView("location")}
        >
          {place ? "Update location" : "Use location"}
        </Button>
      </div>
    </>
  );
}

function TimesForm({ close }: { close: () => void }) {
  const { schedule, place, saveSchedule } = useSkyTheme();
  const [rise, setRise] = useState(schedule[0]);
  const [set, setSet] = useState(schedule[1]);
  const [error, setError] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!rise || !set || rise >= set) {
      setError("Choose a sunrise earlier than sunset.");
      return;
    }
    saveSchedule([rise, set]);
    close();
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Auto theme</DialogTitle>
        <DialogDescription>
          The sky changes gradually around these times using your device clock.
          {place ? " Saving removes your saved location." : ""}
        </DialogDescription>
      </DialogHeader>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="sunrise">Sunrise</Label>
        <Input
          id="sunrise"
          type="time"
          value={rise}
          onChange={(event) => setRise(event.target.value)}
          className="w-40"
        />
      </div>
      <div className="flex items-center justify-between gap-4">
        <Label htmlFor="sunset">Sunset</Label>
        <Input
          id="sunset"
          type="time"
          value={set}
          onChange={(event) => setSet(event.target.value)}
          className="w-40"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit">Save and use Auto</Button>
    </form>
  );
}

function LocationPrompt({
  setView,
  close,
}: {
  setView: (view: View) => void;
  close: () => void;
}) {
  const { savePlace } = useSkyTheme();
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");

  const locate = () => {
    const fail = () => setStatus("failed");
    if (!navigator.geolocation) return fail();
    setStatus("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        savePlace({
          lat: Math.round(coords.latitude * 10) / 10,
          lon: Math.round(coords.longitude * 10) / 10,
        });
        close();
      },
      fail,
      { maximumAge: 300_000, timeout: 12_000, enableHighAccuracy: false },
    );
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Local daylight</DialogTitle>
        <DialogDescription>
          Sunrise and sunset can be estimated for your area. A rounded location
          is saved in this browser and the sky is calculated on your device.
          Update it when you travel, or set times to remove it.
        </DialogDescription>
      </DialogHeader>
      {status === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          Location unavailable. Allow location access or set sunrise and sunset
          times.
        </p>
      )}
      <Button onClick={locate} disabled={status === "loading"}>
        {status === "loading"
          ? "Getting location…"
          : "Use location and enable Auto"}
      </Button>
      <Button variant="link" onClick={() => setView("times")}>
        Set times instead
      </Button>
    </>
  );
}
