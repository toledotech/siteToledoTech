"use client";

import { pauseOffscreen } from "@/components/motion/pause-offscreen";

// Começa irregular e termina reta: a mesma ideia do hero.
const path = "M0 48C40 8 70 92 120 50S200 16 250 56S330 82 390 46C440 22 490 68 560 52S660 40 720 48H1200";

export function TimelineLine({ className }: { className?: string }) {
  return (
    <div ref={pauseOffscreen} data-continuous aria-hidden="true" className={className}>
      <svg viewBox="0 0 1200 96" preserveAspectRatio="none" focusable="false" className="size-full" fill="none">
        <path d={path} stroke="#1d5bd8" strokeOpacity="0.25" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path d={path} stroke="#1d5bd8" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="core-flow" />
      </svg>
    </div>
  );
}
