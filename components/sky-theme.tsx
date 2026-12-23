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
  HORIZON_PHASE,
  type SkyPlace,
  type SunSchedule,
} from "@/lib/sky-phase";

const STORAGE_KEY = "theme-auto";
const REFRESH_MS = 30_000;

export type ThemeMode = "light" | "dark" | "auto";

interface AutoSettings {
  auto: boolean;
  schedule: SunSchedule;
  place?: SkyPlace;
}

interface SkyThemeValue {
  /** Null until the saved preference has been read in the browser. */
  mode: ThemeMode | null;
  /** Where the sky should be, from noon (0) to full night (1). */
  skyTarget: number | null;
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
    return saved ? { ...INITIAL_SETTINGS, ...saved } : INITIAL_SETTINGS;
  } catch {
    return INITIAL_SETTINGS;
  }
}

export function SkyThemeProvider({ children }: { children: ReactNode }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [settings, setSettings] = useState<AutoSettings | null>(null);
  const [autoPhase, setAutoPhase] = useState<number | null>(null);

  useEffect(() => {
    setSettings(readSettings());
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setSettings(readSettings());
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!settings?.auto) return;

    const refresh = () => {
      if (document.hidden) return;
      const phase = getSkyPhase(new Date(), settings.schedule, settings.place);
      setAutoPhase(phase);
      setTheme(phase >= HORIZON_PHASE ? "dark" : "light");
    };
    refresh();
    const interval = window.setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [settings, setTheme]);

  const save = useCallback((patch: Partial<AutoSettings>) => {
    const next = { ...readSettings(), ...patch };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage can be unavailable; the choice then lasts until reload.
    }
    if (next.auto) {
      setAutoPhase(getSkyPhase(new Date(), next.schedule, next.place));
    }
    setSettings(next);
  }, []);

  const value = useMemo<SkyThemeValue>(() => {
    const manual =
      resolvedTheme === "dark" || resolvedTheme === "light"
        ? resolvedTheme
        : null;
    const mode = !settings ? null : settings.auto ? "auto" : manual;

    return {
      mode,
      skyTarget:
        mode === null
          ? null
          : mode === "auto"
            ? autoPhase
            : Number(mode === "dark"),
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
  }, [resolvedTheme, settings, autoPhase, save, setTheme]);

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
