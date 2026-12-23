export type SunSchedule = [sunrise: string, sunset: string];

export interface SkyPlace {
  lat: number;
  lon: number;
}

/** Phase at which the sun meets the ridge. Anything at or past it is dark. */
export const HORIZON_PHASE = 0.49;

export const DEFAULT_SCHEDULE: SunSchedule = ["06:00", "18:00"];

/** Position on a continuous sky timeline, from noon (0) to full night (1). */
export function getSkyPhase(
  now: Date,
  schedule: SunSchedule,
  place?: SkyPlace,
): number {
  if (place) {
    // NOAA General Solar Position Calculations, expressed in UTC.
    // https://gml.noaa.gov/grad/solcalc/solareqns.PDF
    const { sin, cos, PI } = Math;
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
    const minutes =
      now.getUTCHours() * 60 +
      now.getUTCMinutes() +
      now.getUTCSeconds() / 60;
    const hourAngle =
      ((minutes + equationOfTime) / 4 + place.lon - 180) * rad;
    const zenith =
      sin(lat) * sin(declination) +
      cos(lat) * cos(declination) * cos(hourAngle);
    const height = Math.asin(Math.max(-1, Math.min(1, zenith))) / rad + 0.833;
    return height > 0
      ? HORIZON_PHASE * Math.max(0, 1 - height / 12)
      : Math.min(1, HORIZON_PHASE - (0.51 * height) / 8);
  }

  const [rise, set] = schedule.map(
    (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3)),
  );
  const minute =
    now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60;
  // Keeps dawn and dusk apart even with very short days or nights.
  const span = Math.min(45, (set - rise) / 2, (1440 - set + rise) / 2);
  const isDay = minute >= rise && minute < set;
  const distance = isDay
    ? Math.min(minute - rise, set - minute)
    : Math.min((minute - set + 1440) % 1440, (rise - minute + 1440) % 1440);
  return (
    HORIZON_PHASE +
    (isDay ? -HORIZON_PHASE : 1 - HORIZON_PHASE) * Math.min(1, distance / span)
  );
}
