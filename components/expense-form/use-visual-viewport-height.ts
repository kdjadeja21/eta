"use client";

import { useEffect, useState } from "react";

export function useVisualViewportHeight(active: boolean): number | null {
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    if (!active) return;
    const vv = window.visualViewport;
    if (!vv) return;

    const update = () => setHeight(vv.height);
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [active]);

  return active ? height : null;
}

export function getSheetHeightCap(
  viewportHeight: number | null,
  maxDvh: number
): string {
  if (viewportHeight === null) return `${maxDvh}dvh`;
  return `min(${maxDvh}dvh, ${Math.max(viewportHeight - 8, 240)}px)`;
}
