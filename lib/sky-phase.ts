export type SunSchedule = [sunrise: string, sunset: string];

export interface SkyPlace {
  lat: number;
  lon: number;
}

export type SkyLabel =
  | "Sunrise"
  | "Morning"
  | "Midday"
  | "Afternoon"
  | "Golden hour"
  | "Daylight"
  | "Dusk"
  | "Evening"
  | "Night"
  | "Dawn";

export interface SkyPhase {
  /** How far the light has gone, from noon (0) to full night (1). */
  t: number;
  /** Where the sun or moon sits, from one side of the sky (-1) to the other (1). */
  arc: number;
  day: boolean;
  label: SkyLabel;
}

/** Phase at which the sun meets the ridge. Anything past it is night. */
export const HORIZON_PHASE = 0.49;

export const DEFAULT_SCHEDULE: SunSchedule = ["06:00", "18:00"];

const clamp = (value: number) => Math.max(0, Math.min(1, value));

const ease = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));

/** Sunrise and sunset in solar minutes, using NOAA's solar position formulas. */
function solarDay(now: Date, place: SkyPlace) {
  const { sin, cos, acos, PI } = Math;
  const year = now.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const g =
    (2 * PI * (now.getTime() - start - 43_200_000)) /
    (Date.UTC(year + 1, 0, 1) - start);
  const equationOfTime =
    229.18 *
    (0.000075 +
      0.001868 * cos(g) -
      0.032077 * sin(g) -
      0.014615 * cos(2 * g) -
      0.040849 * sin(2 * g));
  const declination =
    0.006918 -
    0.399912 * cos(g) +
    0.070257 * sin(g) -
    0.006758 * cos(2 * g) +
    0.000907 * sin(2 * g) -
    0.002697 * cos(3 * g) +
    0.00148 * sin(3 * g);
  const rad = PI / 180;
  const lat = place.lat * rad;
  const horizon = sin(-0.833 * rad);
  const offset = sin(lat) * sin(declination);
  const swing = cos(lat) * cos(declination);
  const limit = (horizon - offset) / Math.max(1e-10, swing);
  const minute =
    (((now.getTime() / 60_000 + equationOfTime + 4 * place.lon) % 1440) +
      1440) %
    1440;
  const half = (acos(Math.max(-1, Math.min(1, limit))) * 720) / PI;

  return {
    minute,
    rise: 720 - half,
    set: 720 + half,
    // The sun never crosses the horizon on polar days and nights.
    polar: Math.abs(limit) >= 1,
    altitude: offset - swing * cos((minute * PI) / 720) - horizon,
  };
}

function clockDay(now: Date, schedule: SunSchedule) {
  const [rise, set] = schedule.map(
    (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)),
  );
  const minute =
    now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  return { minute, rise, set, polar: false, altitude: 0 };
}

function dayLabel(progress: number): SkyLabel {
  if (progress < 0.14) return "Sunrise";
  if (progress < 0.43) return "Morning";
  if (progress < 0.57) return "Midday";
  if (progress < 0.86) return "Afternoon";
  return "Golden hour";
}

function nightLabel(progress: number): SkyLabel {
  if (progress < 0.1) return "Dusk";
  if (progress > 0.9) return "Dawn";
  if (progress < 0.29) return "Evening";
  return "Night";
}

export function getSkyPhase(
  now: Date,
  schedule: SunSchedule,
  place?: SkyPlace,
): SkyPhase {
  const { minute, rise, set, polar, altitude } = place
    ? solarDay(now, place)
    : clockDay(now, schedule);
  const day = minute >= rise && minute < set;
  const length = day ? set - rise : 1440 - set + rise;
  const progress = clamp(
    ((minute - (day ? rise : set) + 1440) % 1440) / Math.max(1e-8, length),
  );
  const elevation = Math.max(0, Math.sin(Math.PI * progress));
  const edge = Math.min(progress, 1 - progress) * length;
  // Fast changes near the ridge, slow variation through the rest of the arc.
  const fade = polar
    ? ease(Math.abs(altitude) / 0.18)
    : ease(edge / Math.min(day ? 100 : 70, length / 2));
  const t = day
    ? HORIZON_PHASE * (1 - 0.6 * fade - 0.4 * elevation)
    : HORIZON_PHASE + (1 - HORIZON_PHASE) * (0.86 * fade + 0.14 * elevation);

  return {
    t,
    arc: polar ? 0 : (day ? 1 : -1) * (2 * progress - 1),
    day,
    label: polar
      ? day
        ? "Daylight"
        : "Night"
      : day
        ? dayLabel(progress)
        : nightLabel(progress),
  };
}
