"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useTheme } from "next-themes";
import {
  DEFAULT_SCHEDULE,
  getSkyPhase,
  type SkyLabel,
  type SkyPlace,
  type SunSchedule,
} from "@/lib/sky-phase";

const STORAGE_KEY = "theme-auto";
const REFRESH_MS = 15_000;

export type ThemeMode = "light" | "dark" | "auto";

interface AutoSettings {
  auto: boolean;
  schedule: SunSchedule;
  place?: SkyPlace;
}

export interface SkyTarget {
  /** From noon (0) to full night (1). */
  t: number;
  arc: number;
  /** 1 while the sky follows the time of day, 0 for plain light and dark. */
  auto: number;
  dark: boolean;
}

interface SkyThemeValue {
  /** Null until the saved preference has been read in the browser. */
  mode: ThemeMode | null;
  /** Where the sky should be. */
  skyTarget: SkyTarget | null;
  /** The part of the day being shown, live or previewed. */
  clock: { time: Date; label: SkyLabel; day: boolean } | null;
  /** Minutes after midnight while previewing a day, otherwise null. */
  previewMinute: number | null;
  setPreviewMinute: (minute: number | null) => void;
  schedule: SunSchedule;
  place?: SkyPlace;
  chooseMode: (mode: ThemeMode) => void;
  saveSchedule: (schedule: SunSchedule) => void;
  savePlace: (place: SkyPlace) => void;
}

const SkyThemeContext = createContext<SkyThemeValue | null>(null);

const INITIAL_SETTINGS: AutoSettings = {
  auto: false,
  schedule: DEFAULT_SCHEDULE,
};

function readSettings(): AutoSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (saved) return { ...INITIAL_SETTINGS, ...saved };
    // next-themes writes `theme` only once a theme has been chosen.
    return { ...INITIAL_SETTINGS, auto: localStorage.getItem("theme") === null };
  } catch {
    return INITIAL_SETTINGS;
  }
}

function writeSettings(settings: AutoSettings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage can be unavailable; the choice then lasts until reload.
  }
}

export function SkyThemeProvider({ children }: { children: ReactNode }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [settings, setSettings] = useState<AutoSettings | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [previewMinute, setPreviewMinute] = useState<number | null>(null);

  useEffect(() => {
    const initial = readSettings();
    // Saved at once, because Auto itself writes `theme` from here on.
    if (initial.auto) writeSettings(initial);
    setSettings(initial);
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setSettings(readSettings());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    const refresh = () => {
      if (!document.hidden) setNow(new Date());
    };
    setNow(new Date());
    const interval = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, []);

  let time = now;
  if (now && previewMinute !== null) {
    time = new Date(now);
    time.setHours(Math.floor(previewMinute / 60), previewMinute % 60, 0, 0);
  }
  const phase =
    time && settings
      ? getSkyPhase(time, settings.schedule, settings.place)
      : null;

  const manual =
    resolvedTheme === "dark" || resolvedTheme === "light"
      ? resolvedTheme
      : null;
  const mode = !settings ? null : settings.auto ? "auto" : manual;
  const followsTime = mode === "auto" || previewMinute !== null;

  const ready = mode !== null && phase !== null;
  const t = followsTime ? (phase?.t ?? 0) : Number(mode === "dark");
  const arc = followsTime ? (phase?.arc ?? 0) : 0;
  const auto = Number(followsTime);
  const dark = followsTime ? phase?.day === false : mode === "dark";
  const skyTarget = useMemo(
    () => (ready ? { t, arc, auto, dark } : null),
    [ready, t, arc, auto, dark],
  );

  // A preview darkens the page without touching the saved theme.
  const previewDark = previewMinute === null || !phase ? null : !phase.day;
  useEffect(() => {
    if (previewDark === null) return;
    const root = document.documentElement;
    const wasDark = root.classList.contains("dark");
    root.classList.toggle("dark", previewDark);
    return () => {
      root.classList.toggle("dark", wasDark);
    };
  }, [previewDark]);

  const isDay = phase?.day;
  useEffect(() => {
    if (!settings?.auto || previewMinute !== null || isDay === undefined) return;
    setTheme(isDay ? "light" : "dark");
  }, [settings, previewMinute, isDay, now, setTheme]);

  const save = useCallback((patch: Partial<AutoSettings>) => {
    const next = { ...readSettings(), ...patch };
    writeSettings(next);
    setNow(new Date());
    setSettings(next);
  }, []);

  const value: SkyThemeValue = {
    mode,
    skyTarget,
    clock:
      time && phase ? { time, label: phase.label, day: phase.day } : null,
    previewMinute,
    setPreviewMinute,
    schedule: settings?.schedule ?? DEFAULT_SCHEDULE,
    place: settings?.place,
    chooseMode: (next) => {
      save({ auto: next === "auto" });
      if (next !== "auto") setTheme(next);
    },
    saveSchedule: (schedule) =>
      save({ auto: true, schedule, place: undefined }),
    savePlace: (place) => save({ auto: true, place }),
  };

  return (
    <SkyThemeContext.Provider value={value}>
      {children}
    </SkyThemeContext.Provider>
  );
}

export function useSkyTheme() {
  const context = useContext(SkyThemeContext);
  if (!context) {
    throw new Error("useSkyTheme must be used within SkyThemeProvider");
  }
  return context;
}
