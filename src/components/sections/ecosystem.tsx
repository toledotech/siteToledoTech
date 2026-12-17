"use client";

import { BrainCircuit, Cable, Code2, FlaskConical, GraduationCap, Package } from "lucide-react";
import { useState } from "react";

import { MotionToggle } from "@/components/motion/motion-toggle";
import { pauseOffscreen } from "@/components/motion/pause-offscreen";
import { RevealContainer } from "@/components/motion/reveal-container";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

const icons = [BrainCircuit, Code2, Package, Cable, GraduationCap, FlaskConical];

// Grade 3×2: cada ligação sabe quais unidades conecta.
const links = [
  { units: [0, 1], path: "M16.7 25H50" },
  { units: [1, 2], path: "M50 25H83.3" },
  { units: [3, 4], path: "M16.7 75H50" },
  { units: [4, 5], path: "M50 75H83.3" },
  { units: [0, 3], path: "M16.7 25V75" },
  { units: [1, 4], path: "M50 25V75" },
  { units: [2, 5], path: "M83.3 25V75" },
];

/** Rede das seis unidades. A lista é o conteúdo; as ligações são decorativas. */
export function Ecosystem({ ecosystem, pauseLabel }: { ecosystem: Messages["ecosystem"]; pauseLabel: string }) {
  const [pinned, setPinned] = useState<number | null>(null);
  const [pointed, setPointed] = useState<number | null>(null);
  const active = pointed ?? pinned;

  return (
    <section className="surface-dark tech-grid section-space" aria-labelledby="ecosystem-title">
      <RevealContainer className="flex flex-col gap-14">
        <SectionHeading id="ecosystem-title" title={ecosystem.title} description={ecosystem.lead} />
        <div className="relative">
          <div ref={pauseOffscreen} data-continuous aria-hidden="true" className="absolute inset-0 hidden md:block">
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false" className="size-full" fill="none">
              {links.map((link) => {
                const lit = active !== null && link.units.includes(active);

                return (
                  <g key={link.path}>
                    <path d={link.path} stroke={lit ? "#22c7e8" : "#3c82f5"} strokeOpacity={lit ? 1 : 0.55} strokeWidth={lit ? 3 : 1.5} vectorEffect="non-scaling-stroke" />
                    <path d={link.path} stroke={lit ? "#ffffff" : "#22c7e8"} strokeWidth={lit ? 5 : 3} strokeLinecap="round" vectorEffect="non-scaling-stroke" className="core-flow" />
                  </g>
                );
              })}
            </svg>
          </div>
          <ul className="relative grid gap-4 sm:grid-cols-2 md:grid-cols-3 md:gap-16">
            {ecosystem.units.map((unit, index) => {
              const Icon = icons[index] ?? Package;
              const lit = active === index;

              return (
                <li
                  key={unit.name}
                  onPointerEnter={() => setPointed(index)}
                  onPointerLeave={() => setPointed(null)}
                  className={cn("relative flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 transition-[border-color,box-shadow] duration-250", lit && "border-cyan shadow-glow")}
                >
                  <Icon aria-hidden="true" strokeWidth={1.5} className={cn("size-9 text-muted-foreground transition-colors", lit && "text-cyan")} />
                  <h3 className="text-xl font-semibold text-foreground">
                    <button
                      type="button"
                      aria-pressed={pinned === index}
                      onClick={() => setPinned((value) => (value === index ? null : index))}
                      onFocus={() => setPointed(index)}
                      onBlur={() => setPointed(null)}
                      className="rounded-sm text-left after:absolute after:inset-0 after:rounded-2xl"
                    >
                      {unit.name}
                    </button>
                  </h3>
                  <p className="text-sm leading-6 text-muted-foreground">{unit.description}</p>
                </li>
              );
            })}
          </ul>
        </div>
        <MotionToggle label={pauseLabel} className="hidden self-end md:flex" />
      </RevealContainer>
    </section>
  );
}
