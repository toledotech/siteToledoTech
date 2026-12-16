"use client";

import { RevealContainer } from "@/components/motion/reveal-container";
import { MotionToggle } from "@/components/motion/motion-toggle";
import { pauseOffscreen } from "@/components/motion/pause-offscreen";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Messages } from "@/i18n/messages";

/** Rede das seis unidades. A lista é o conteúdo; as ligações são decorativas. */
export function Ecosystem({ ecosystem, pauseLabel }: { ecosystem: Messages["ecosystem"]; pauseLabel: string }) {
  return (
    <section className="surface-dark section-space" aria-labelledby="ecosystem-title">
      <RevealContainer className="flex flex-col gap-12">
        <SectionHeading id="ecosystem-title" title={ecosystem.title} description={ecosystem.lead} />
        <div className="relative">
          <div ref={pauseOffscreen} data-continuous aria-hidden="true" className="absolute inset-0 hidden md:block">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false" className="size-full" fill="none">
              {["M16 25 H84", "M16 75 H84", "M16 25 V75", "M50 25 V75", "M84 25 V75"].map((path) => (
                <g key={path}>
                  <path d={path} stroke="#3c82f5" strokeOpacity="0.6" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
                  <path d={path} stroke="#22c7e8" strokeWidth="2.5" vectorEffect="non-scaling-stroke" className="core-flow" />
                </g>
              ))}
            </svg>
          </div>
          <ul className="relative grid gap-4 sm:grid-cols-2 md:grid-cols-3 md:gap-10">
            {ecosystem.units.map((unit) => (
              <li key={unit.name} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5">
                <h3 className="text-lg font-semibold text-foreground">{unit.name}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{unit.description}</p>
              </li>
            ))}
          </ul>
        </div>
        <MotionToggle label={pauseLabel} className="hidden self-end md:flex" />
      </RevealContainer>
    </section>
  );
}
