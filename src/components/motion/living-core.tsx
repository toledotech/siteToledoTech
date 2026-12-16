"use client";

import { MotionToggle } from "@/components/motion/motion-toggle";
import { pauseOffscreen } from "@/components/motion/pause-offscreen";
import { parallax } from "@/components/motion/scroll-effects";
import { brandAssets } from "@/config/brand";

// À esquerda, caminhos irregulares (os problemas); à direita, saídas ordenadas (a solução).
const inputs = [
  "M20 70 C110 40 90 190 180 150 S230 220 262 222",
  "M10 190 C80 250 110 120 160 215 S220 250 258 240",
  "M30 310 C100 230 130 380 185 290 S225 250 262 258",
  "M60 430 C130 450 90 330 190 350 S240 300 276 282",
];
const outputs = [
  "M378 210 H450 L490 150 H620",
  "M382 232 H470 L495 210 H620",
  "M382 252 H470 L495 275 H620",
  "M378 272 H450 L490 340 H620",
];

export function LivingCore({ pauseLabel }: { pauseLabel: string }) {
  return (
    <div className="flex flex-col items-end gap-3">
      <div ref={parallax} data-parallax className="w-full">
      <div ref={pauseOffscreen} data-continuous>
        <svg viewBox="0 0 640 480" aria-hidden="true" focusable="false" className="h-auto w-full" fill="none">
          {inputs.map((path, index) => (
            <g key={path}>
              <path d={path} stroke="#3c82f5" strokeOpacity="0.3" strokeWidth="1.5" />
              <path d={path} stroke="#22c7e8" strokeWidth="2.5" strokeLinecap="round" className="core-flow" style={{ animationDelay: `-${index * 1.3}s` }} />
            </g>
          ))}
          {outputs.map((path, index) => (
            <g key={path}>
              <path d={path} stroke="#3c82f5" strokeOpacity="0.45" strokeWidth="1.5" />
              <path d={path} stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" className="core-flow" style={{ animationDelay: `-${index * 0.9}s` }} />
            </g>
          ))}
          <g className="core-float">
            <circle cx="320" cy="240" r="62" fill="#0c1f43" stroke="#3c82f5" strokeWidth="1.5" />
            <g className="core-orbit">
              <circle cx="320" cy="240" r="96" stroke="#3c82f5" strokeOpacity="0.5" strokeDasharray="2 10" />
              <circle cx="416" cy="240" r="6" fill="#22c7e8" />
              <circle cx="272" cy="323" r="4" fill="#ffffff" />
              <circle cx="272" cy="157" r="5" fill="#3c82f5" />
            </g>
            <g className="core-pulse">
              <image href={brandAssets.symbolOnDark} x="272" y="192" width="96" height="96" />
            </g>
          </g>
        </svg>
      </div>
      </div>
      <MotionToggle label={pauseLabel} />
    </div>
  );
}
