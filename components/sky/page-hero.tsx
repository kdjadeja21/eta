import type { ReactNode } from "react";
import { SkyLandscape } from "@/components/sky/landscape";

/** Landscape banner that runs under the header, matching the dashboard hero. */
export function PageHero({ children }: { children: ReactNode }) {
  return (
    <section className="daily-on-sky daily-hero relative isolate flex min-h-[clamp(285px,36svh,380px)] flex-col max-[741px]:min-h-[clamp(285px,36svh,355px)]">
      <SkyLandscape variant="overview" />
      <div className="daily-shade" aria-hidden />
      <div className="daily-wrap my-auto pb-7 md:pb-8 max-[741px]:my-0 max-[741px]:pb-4">
        {children}
      </div>
    </section>
  );
}
