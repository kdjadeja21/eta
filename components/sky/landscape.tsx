"use client";

import { useEffect, useRef, useState } from "react";
import { useSkyTheme, type SkyTarget } from "@/components/sky-theme";
import { HORIZON_PHASE } from "@/lib/sky-phase";
import { createToneController, smooth } from "./tone";
import styles from "./landscape.module.css";

const DURATION_MS = 2600;
const MIN_DURATION_MS = 650;
const SETTLE_DURATION_MS = 900;
// The surface fade starts half its length before the sun reaches the ridge.
const TONE_LEAD = 460 / DURATION_MS;

// The skyline of the painting, right to left, in its 2172 x 724 viewBox.
const RIDGE = [
  [2172, 125], [1900, 132], [1770, 143], [1650, 111], [1540, 134],
  [1430, 174], [1344, 160], [1255, 187], [1152, 167], [1095, 174],
  [1010, 200], [916, 236], [815, 255], [720, 278], [0, 415],
];
// Reaches past the top and sides so the sun's glow is only cut off by the ridge.
const ABOVE_PEAKS = `M-724 -724H2896V${RIDGE[0][1]}H2172L${RIDGE.slice(1).flat().join(" ")}H-724Z`;

/** The path of the sun and moon, fitted to the current size of the header. */
type Orbit = { center: number; radius: number; crest: number };

const DEFAULT_ORBIT: Orbit = { center: 1060, radius: 560, crest: 92 };
const BODY_RADIUS = 44;
const TEXT_GAP = 16;

function skyline(x: number) {
  for (let i = 1; i < RIDGE.length; i++) {
    const [ax, ay] = RIDGE[i - 1];
    const [bx, by] = RIDGE[i];
    if (x >= bx) return ay + ((by - ay) * (ax - x)) / (ax - bx);
  }
  return RIDGE[RIDGE.length - 1][1];
}

/** Right edge of the header content that reaches down to the sun's height. */
function contentEdge(content: Element | null | undefined, top: number) {
  let edge = 0;
  content?.querySelectorAll("h1, p, button").forEach((node) => {
    const box = node.getBoundingClientRect();
    if (box.bottom > top) edge = Math.max(edge, box.right);
  });
  return edge;
}

/** Keeps the path clear of the header text however the painting is cropped. */
function measureOrbit(scene: Element, light: Element): Orbit | null {
  const header = scene.getBoundingClientRect();
  const art = light.getBoundingClientRect();
  if (!art.width || !art.height) return null;

  const span = (2172 * 0.1875 * header.width) / art.width;
  const crest = header.width <= 740 ? 110 : header.width <= 900 ? 80 : 94;
  const safeStart =
    header.width <= 530
      ? 0.24
      : header.width <= 740
        ? 0.34
        : header.width <= 900
          ? 0.465
          : 0.46;
  let start = header.left + header.width * safeStart;
  // Phones stack the text above the painting; wider headers put it beside.
  if (header.width > 740) {
    const scale = art.height / 724;
    const edge = contentEdge(
      scene.parentElement?.querySelector("[data-orbit-clear]"),
      art.top + (crest - BODY_RADIUS) * scale,
    );
    if (edge) start = Math.max(start, edge + BODY_RADIUS * scale + TEXT_GAP);
  }
  const first = ((start - art.left) * 2172) / art.width;
  // A narrower path still ends on the ridge when the text takes more room.
  const radius = Math.max(150, Math.min(span, (1650 - first) / 2));
  return {
    center: Math.min(1650 - radius, Math.max(110 + radius, first + radius)),
    radius,
    crest,
  };
}

/** A point on the path, from the left end (-1) over the apex to the right (1). */
function orbitPoint(u: number, { center, radius, crest }: Orbit) {
  // A level tangent at the apex joins the two different ridge heights.
  const left = skyline(center - radius) - crest;
  const right = skyline(center + radius) - crest;
  return {
    x: center + radius * u,
    y: crest + u * u * (u < 0 ? left : right * (0.5 + 0.5 * u * u)),
  };
}

function blend(from: number[], to: number[], t: number) {
  return from.map((value, i) => Math.round(value + (to[i] - value) * t));
}

type SkyFrame = Pick<SkyTarget, "t" | "arc" | "auto">;

/** Draws one frame of the sky. */
function paint(scene: HTMLDivElement, { t, arc, auto }: SkyFrame, orbit: Orbit) {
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
  const solar = orbitPoint(arc, orbit);
  const x = follow(1060 - 125 * travel, solar.x);
  const y = follow(85 + 180 * travel, solar.y + 230 * smooth(t, 0.49, 0.65));
  // Stays near the ridge while the night layer fades around twilight.
  const lunar = orbitPoint(-Math.sin((arc * Math.PI) / 2), orbit);
  const moonX = follow(969 + 56 * rise, lunar.x);
  const moonY = follow(259 - 171 * rise, lunar.y);

  find("sun")?.setAttribute("transform", `translate(${x} ${y})`);
  find("moon")?.setAttribute("transform", `translate(${moonX} ${moonY})`);
  const haze = find("haze");
  haze?.setAttribute("cx", String(x));
  haze?.setAttribute("cy", String(skyline(x)));

  const setOpacity = (part: string, value: number) => {
    const node = find(part);
    if (node) node.style.opacity = String(value);
  };
  setOpacity("haze", 0.45 * warmth);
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

  const horizon = blend([184, 230, 254], [175, 134, 175], warmth * 0.78);
  const sky = blend(
    blend(blend(horizon, [14, 22, 60], dusk * 0.98), [2, 33, 59], stars),
    tint,
    tintAmount,
  );
  scene.style.backgroundColor = `rgb(${sky.join(",")})`;
  scene.dataset.painted = "";

  const setShell = (name: string, value: string) =>
    document.body.style.setProperty(`--daily-${name}`, value);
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

export function SkyLandscape() {
  const { skyTarget, previewMinute } = useSkyTheme();
  // Scrubbing a preview has to track the slider exactly.
  const instant = previewMinute !== null;
  const toneRef = useRef<ReturnType<typeof createToneController> | null>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<SkyFrame | null>(null);
  const orbitRef = useRef(DEFAULT_ORBIT);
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

    const measure = () => {
      const orbit = measureOrbit(scene, light);
      if (!orbit) return;
      orbitRef.current = orbit;
      // Keeps the sun and moon round when the painting is stretched.
      const { width, height } = light.getBoundingClientRect();
      scene
        .querySelectorAll("[data-round]")
        .forEach((node) =>
          node.setAttribute("transform", `scale(${(3 * height) / width} 1)`),
        );
      if (frameRef.current) paint(scene, frameRef.current, orbit);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scene);
    observer.observe(light);
    // Loaded and counting totals change how far the header text reaches.
    const content = scene.parentElement?.querySelector("[data-orbit-clear]");
    const textObserver = new MutationObserver(measure);
    if (content) {
      textObserver.observe(content, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }

    return () => {
      observer.disconnect();
      textObserver.disconnect();
      toneRef.current?.dispose();
      toneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || skyTarget === null) return;

    const tone = (toneRef.current ??= createToneController(document.body));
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
      paint(scene, next, orbitRef.current);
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

  return (
    <div
      ref={sceneRef}
      className={styles.scene}
      data-preloaded={preloaded ? "" : undefined}
      aria-hidden
    >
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
        </defs>
        <g clipPath="url(#daily-above-peaks)">
          <g data-part="sun">
            <circle data-round r="230" fill="url(#daily-glow)" />
            <circle data-round r={BODY_RADIUS} fill="url(#daily-gold)" />
          </g>
        </g>
        <ellipse data-part="haze" rx="365" ry="92" fill="url(#daily-glow)" />
      </svg>
      <div className={styles.night} data-part="night">
        <div className={styles.nightPainting} />
        <svg
          className={styles.moonLayer}
          viewBox="0 0 2172 724"
          preserveAspectRatio="none"
        >
          <defs>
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
        </svg>
      </div>
      <div className={styles.wash} data-part="wash" />
    </div>
  );
}
