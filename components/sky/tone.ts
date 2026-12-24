const DURATION_MS = 920;

export function smooth(t: number, from: number, to: number) {
  const u = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return u * u * (3 - 2 * u);
}

/**
 * Cross-fades every sky-themed surface and its text between light and dark.
 * The `.dark` class flips instantly, so these inline values override it.
 */
export function createToneController(shell: HTMLElement) {
  let tone: number | null = null;
  let target = 0;
  let frame = 0;
  let lastTime = 0;

  const draw = () => {
    const mix = smooth(tone ?? 0, 0, 1);
    // A shorter ink crossover keeps labels readable through mid-grey.
    const ink = smooth(mix, 0.34, 0.64);
    shell.style.setProperty("--daily-surface-mix", `${(mix * 100).toFixed(2)}%`);
    shell.style.setProperty("--daily-ink-mix", `${(ink * 100).toFixed(2)}%`);
    shell.style.setProperty("--daily-tone", mix.toFixed(4));
  };

  const settle = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    tone = target;
    draw();
  };

  const advance = (now: number) => {
    const step = Math.max(0, Math.min(90, now - lastTime)) / DURATION_MS;
    lastTime = now;
    const distance = target - (tone ?? target);
    if (Math.abs(distance) <= step) return settle();
    tone = (tone ?? target) + Math.sign(distance) * step;
    draw();
    frame = requestAnimationFrame(advance);
  };

  return {
    set(dark: boolean, immediate: boolean) {
      const next = Number(dark);
      if (immediate || tone === null) {
        target = next;
        return settle();
      }
      if (next === target) return;
      target = next;
      if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(advance);
      }
    },
    settle,
    dispose() {
      cancelAnimationFrame(frame);
      for (const name of [
        "surface-mix",
        "ink-mix",
        "tone",
        "shade",
        "horizon",
        "sun-wash",
        "night-wash",
        "west",
      ]) {
        shell.style.removeProperty(`--daily-${name}`);
      }
    },
  };
}
