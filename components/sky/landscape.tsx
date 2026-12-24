"use client";

import { useEffect, useRef, useState } from "react";
import { useSkyTheme, type SkyTarget } from "@/components/sky-theme";
import { HORIZON_PHASE } from "@/lib/sky-phase";
import { cn } from "@/lib/utils";
import { createToneController, smooth } from "./tone";
import styles from "./landscape.module.css";

const DURATION_MS = 2600;
const MIN_DURATION_MS = 650;
const SETTLE_DURATION_MS = 900;
// The surface fade starts half its length before the sun reaches the ridge.
const TONE_LEAD = 460 / DURATION_MS;

const ABOVE_PEAKS =
  "M0 0H2172V460L1840 375 1754 374 1715 347 1682 345 1652 338 1634 347 1626 333 1611 330 1596 322 1585 333 1567 339 1556 335 1543 341 1534 340 1519 349 1502 347 1491 344 1485 354 1473 354 1464 346 1458 345 1447 336 1438 334 1427 324 1420 326 1409 334 1403 333 1391 342 1382 345 1374 353 1363 353 1354 350 1341 359 1294 350 1180 387 900 450 0 595Z";
const WATERLINE = "M1140 519H1558L1501 582 1372 608 1160 632Z";

const SUN_GLINTS = Array.from({ length: 34 }, (_, i) => {
  const rx = 4 + Math.abs(Math.sin(2.18 * i)) * 25;
  return {
    cx: (Math.sin(11 * i) * (10 + i * 0.84) - rx / 2).toFixed(2),
    cy: (i * 2.2 - 24).toFixed(2),
    rx: rx.toFixed(2),
    ry: i % 3 === 0 ? 1.5 : 0.8,
  };
});

const MOON_GLINTS = Array.from({ length: 23 }, (_, i) => ({
  cx: (Math.sin(i * 7.5) * (4 + i * 0.54)).toFixed(2),
  cy: (i * 2.2).toFixed(2),
  rx: (4 + 9 * Math.cos(i * 1.8) ** 2).toFixed(2),
  opacity: (0.86 - i * 0.028).toFixed(3),
}));

function blend(from: number[], to: number[], t: number) {
  return from.map((value, i) => Math.round(value + (to[i] - value) * t));
}

type SkyFrame = Pick<SkyTarget, "t" | "arc" | "auto">;

/** Draws one frame of the sky. */
function paint(scene: HTMLDivElement, { t, arc, auto }: SkyFrame) {
  const find = <T extends Element>(part: string) =>
    scene.querySelector<T & ElementCSSInlineStyle>(`[data-part="${part}"]`);
  // Manual modes keep the sunset path; Auto moves along the day's arc.
  const follow = (manual: number, live: number) =>
    manual + (live - manual) * auto;

  const travel = smooth(t, 0, 0.73);
  const warmth = smooth(t, 0, 0.44) * (1 - smooth(t, 0.5, 0.89));
  const dusk = smooth(t, 0.32, 0.655);
  const stars = smooth(t, 0.54, 0.97);
  const rise = smooth(t, 0.54, 1);
  const height = Math.cos((arc * Math.PI) / 2);
  const x = follow(1540 - 125 * travel, 1430 + 144 * arc);
  const y = follow(
    170 + 236 * (0.65 * travel + 0.35 * travel * travel),
    177 +
      111 * (1 - height) +
      57 * smooth(t, 0.14, 0.49) +
      100 * smooth(t, 0.49, 0.65),
  );
  const moonX = follow(1418 + 56 * rise, 1420 - 135 * arc);
  const moonY = follow(
    381 - 171 * rise - 20 * rise * (1 - rise),
    361 - 79 * rise - 100 * height,
  );

  find("sun")?.setAttribute("transform", `translate(${x} ${y})`);
  find("reflection")?.setAttribute("transform", `translate(${Math.min(1512, x - 28)} 544)`);
  find("moon")?.setAttribute("transform", `translate(${moonX} ${moonY})`);
  find("haze")?.setAttribute("cx", String(x));
  find("glints")?.setAttribute("transform", `translate(${Math.min(moonX, 1515)} 523)`);

  const setOpacity = (part: string, value: number) => {
    const node = find(part);
    if (node) node.style.opacity = String(value);
  };
  setOpacity("haze", 0.58 * warmth);
  setOpacity(
    "reflection",
    (0.27 + 0.7 * warmth) * (1 - smooth(t, 0.44, 0.65)),
  );
  setOpacity("glints", 0.85 * smooth(rise, 0.2, 0.47));
  setOpacity("night", stars);
  setOpacity("evening", warmth);
  setOpacity("afterglow", dusk);

  // Lights the same two paintings differently on either side of noon.
  const late = (arc + 1) / 2;
  const tint = blend(
    blend([255, 189, 167], [255, 162, 77], late),
    blend([104, 69, 145], [74, 121, 194], late),
    smooth(t, 0.42, 0.82),
  );
  const tintAmount =
    auto *
    (t < HORIZON_PHASE
      ? 0.3 * smooth(t, 0, 0.42)
      : 0.3 - 0.26 * smooth(t, HORIZON_PHASE, 1));
  const wash = find("wash");
  if (wash) {
    wash.style.backgroundColor = `rgb(${tint.join(",")})`;
    wash.style.opacity = String(tintAmount);
  }

  const horizon = blend([200, 235, 255], [175, 134, 175], warmth * 0.78);
  const sky = blend(
    blend(blend(horizon, [14, 22, 60], dusk * 0.98), [3, 19, 41], stars),
    tint,
    tintAmount,
  );
  scene.style.backgroundColor = `rgb(${sky.join(",")})`;
  scene.dataset.painted = "";

  const shell = scene.closest<HTMLElement>(".daily-theme");
  const setShell = (name: string, value: string) =>
    shell?.style.setProperty(`--daily-${name}`, value);
  const percent = (value: number) => `${(100 * value).toFixed(2)}%`;
  setShell("shade", (1 - smooth(t, 0.5, 0.79)).toFixed(3));
  setShell(
    "horizon",
    percent(smooth(t, 0.36, 0.46) * (1 - smooth(t, 0.62, 0.76))),
  );
  setShell("sun-wash", percent(auto * smooth(t, 0, 0.45)));
  setShell("night-wash", percent(auto * smooth(t, 0.53, 1)));
  setShell("west", percent(late));
}

/** `overview` lowers the painting so the dashboard's insight line stays clear. */
export function SkyLandscape({
  variant = "daily",
}: {
  variant?: "daily" | "overview";
}) {
  const { skyTarget, previewMinute } = useSkyTheme();
  // Scrubbing a preview has to track the slider exactly.
  const instant = previewMinute !== null;
  const toneRef = useRef<ReturnType<typeof createToneController> | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<SkyFrame | null>(null);
  const [preloaded, setPreloaded] = useState(false);
  useEffect(() => {
    const preload = () => setPreloaded(true);
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(preload, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(preload, 2000);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const light = scene?.querySelector('[data-part="light"]');
    if (!scene || !light) return;

    // Keeps the sun and moon round when the panorama is cropped unevenly.
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (!width) return;
      scene
        .querySelectorAll("[data-round]")
        .forEach((node) =>
          node.setAttribute("transform", `scale(${(3 * height) / width} 1)`),
        );
    });
    observer.observe(light);

    return () => {
      observer.disconnect();
      toneRef.current?.dispose();
      toneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const shell = scene?.closest<HTMLElement>(".daily-theme");
    if (!scene || !shell || skyTarget === null) return;

    const tone = (toneRef.current ??= createToneController(shell));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const from = frameRef.current;
    // Both paintings are needed as soon as the sky is between or leaving them.
    if (
      (skyTarget.t > 0 && skyTarget.t < 1) ||
      (from !== null && from.t !== skyTarget.t)
    ) {
      setPreloaded(true);
    }

    const draw = (next: SkyFrame, immediate = false) => {
      frameRef.current = next;
      paint(scene, next);
      tone.set(
        skyTarget.dark
          ? next.t >= HORIZON_PHASE - TONE_LEAD
          : next.t > HORIZON_PHASE + TONE_LEAD,
        immediate,
      );
    };

    if (from === null || instant || reduceMotion.matches || document.hidden) {
      draw(skyTarget, true);
      return;
    }

    const distance = Math.max(
      Math.abs(from.t - skyTarget.t),
      Math.abs(from.arc - skyTarget.arc) * 0.35,
      Math.abs(from.auto - skyTarget.auto) * 0.4,
    );
    if (distance === 0) {
      draw(skyTarget);
      return;
    }
    const duration =
      distance < 0.01
        ? SETTLE_DURATION_MS
        : Math.max(MIN_DURATION_MS, DURATION_MS * distance);
    const startedAt = performance.now();

    const tick = (now: number) => {
      const fraction = smooth(now - startedAt, 0, duration);
      if (fraction >= 1) {
        draw(skyTarget);
        return;
      }
      const mix = (key: keyof SkyFrame) =>
        from[key] + fraction * (skyTarget[key] - from[key]);
      draw({ t: mix("t"), arc: mix("arc"), auto: mix("auto") });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    // Frames stop in background tabs, so settle there instead of pausing mid-dusk.
    const settle = () => {
      if (!document.hidden) return;
      cancelAnimationFrame(frame);
      draw(skyTarget, true);
      tone.settle();
    };
    document.addEventListener("visibilitychange", settle);

    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", settle);
    };
  }, [skyTarget, instant]);

  const showMoonCover = preloaded || skyTarget?.t === 1;

  return (
    <div
      ref={sceneRef}
      className={cn(styles.scene, variant === "overview" && styles.overview)}
      data-preloaded={preloaded ? "" : undefined}
      aria-hidden
    >
      <div className={styles.panorama}>
        <div className={styles.day} />
        <div className={styles.evening} data-part="evening" />
        <div className={styles.afterglow} data-part="afterglow" />
        <svg
          className={styles.light}
          data-part="light"
          viewBox="0 0 2172 724"
          preserveAspectRatio="none"
        >
          <defs>
            <clipPath id="daily-above-peaks">
              <path d={ABOVE_PEAKS} />
            </clipPath>
            <clipPath id="daily-waterline">
              <path d={WATERLINE} />
            </clipPath>
            <radialGradient id="daily-glow">
              <stop stopColor="#fffbdc" />
              <stop offset=".22" stopColor="#fff3b0" stopOpacity=".88" />
              <stop offset=".5" stopColor="#ffd278" stopOpacity=".4" />
              <stop offset="1" stopColor="#ffc866" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="daily-gold" x2="0" y2="1">
              <stop stopColor="#fffefe" />
              <stop offset=".72" stopColor="#fffbdc" />
              <stop offset="1" stopColor="#fff5b2" />
            </linearGradient>
            <radialGradient id="daily-lake-glow">
              <stop stopColor="#ffeca3" stopOpacity=".86" />
              <stop offset="1" stopColor="#ffbc48" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g clipPath="url(#daily-above-peaks)">
            <g data-part="sun">
              <circle data-round r="230" fill="url(#daily-glow)" />
              <circle data-round r="54" fill="url(#daily-gold)" />
            </g>
          </g>
          <ellipse
            data-part="haze"
            cx="1440"
            cy="343"
            rx="365"
            ry="92"
            fill="url(#daily-glow)"
          />
          <g clipPath="url(#daily-waterline)">
            <g data-part="reflection">
              <ellipse rx="160" ry="108" fill="url(#daily-lake-glow)" />
              <g fill="#fff7c7" opacity=".9">
                {SUN_GLINTS.map((glint) => (
                  <ellipse key={glint.cy} {...glint} />
                ))}
              </g>
            </g>
          </g>
        </svg>
        <div className={styles.night} data-part="night">
          <div className={styles.nightPainting} />
          <svg
            className={styles.moonLayer}
            viewBox="0 0 2172 724"
            preserveAspectRatio="none"
          >
            <defs>
              <radialGradient id="daily-feather">
                <stop offset=".54" stopColor="white" />
                <stop offset="1" stopColor="white" stopOpacity="0" />
              </radialGradient>
              <mask
                id="daily-plain-sky"
                maskUnits="userSpaceOnUse"
                x="1280"
                y="180"
                width="164"
                height="156"
              >
                <ellipse
                  cx="1364"
                  cy="260"
                  rx="78"
                  ry="73"
                  fill="url(#daily-feather)"
                />
              </mask>
              <radialGradient id="daily-pearl">
                <stop stopColor="#fff1b5" stopOpacity=".42" />
                <stop offset=".4" stopColor="#ffe4a6" stopOpacity=".16" />
                <stop offset="1" stopColor="#89bdff" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="daily-ivory" x2="0" y2="1">
                <stop stopColor="#fffef2" />
                <stop offset="1" stopColor="#ffdb92" />
              </linearGradient>
            </defs>
            {/* Neighbouring sky conceals the crescent painted into the artwork. */}
            {showMoonCover && (
              <g mask="url(#daily-plain-sky)">
                <image
                  href="/daily-view/night.webp"
                  x="-148"
                  width="2172"
                  height="724"
                />
              </g>
            )}
            <g clipPath="url(#daily-above-peaks)">
              <g data-part="moon">
                <g data-round>
                  <circle r="106" fill="url(#daily-pearl)" />
                  <path
                    d="M14 -32 A35 35 0 1 1 -29 20 A35 35 0 0 0 14 -32Z"
                    fill="url(#daily-ivory)"
                  />
                </g>
              </g>
            </g>
            <g clipPath="url(#daily-waterline)">
              <g data-part="glints">
                <ellipse rx="70" ry="56" fill="url(#daily-pearl)" />
                {MOON_GLINTS.map((glint) => (
                  <ellipse key={glint.cy} {...glint} ry=".85" fill="#ffe9b8" />
                ))}
              </g>
            </g>
          </svg>
        </div>
        <div className={styles.wash} data-part="wash" />
      </div>
    </div>
  );
}
