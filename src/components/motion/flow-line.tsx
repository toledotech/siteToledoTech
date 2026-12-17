"use client";

import { pauseOffscreen } from "@/components/motion/pause-offscreen";

/** Trilho com pulso que liga as etapas, na horizontal. */
export function FlowLine({ className }: { className?: string }) {
  return (
    <div ref={pauseOffscreen} data-continuous aria-hidden="true" className={className}>
      <svg viewBox="0 0 100 4" preserveAspectRatio="none" focusable="false" className="size-full" fill="none">
        <path d="M0 2H100" stroke="#1d5bd8" strokeOpacity="0.35" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        <path d="M0 2H100" stroke="#1d5bd8" strokeWidth="3" vectorEffect="non-scaling-stroke" className="core-flow" />
      </svg>
    </div>
  );
}
