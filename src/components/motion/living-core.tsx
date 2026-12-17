"use client";

import { pauseOffscreen } from "@/components/motion/pause-offscreen";
import { parallax } from "@/components/motion/scroll-effects";
import { brandAssets } from "@/config/brand";

// À esquerda, caminhos irregulares (os problemas); à direita, saídas ordenadas (a solução).
const inputs = [
  "M0 40 C160 10 150 180 300 130 S430 40 500 150 S600 200 662 202",
  "M0 150 C90 230 200 60 290 210 S470 270 540 200 S620 214 658 216",
  "M0 335 C60 300 150 340 220 260 S380 150 460 232 S590 224 658 224",
  "M0 260 C140 200 190 390 330 300 S440 180 530 280 S610 236 660 234",
  "M0 410 C110 450 230 300 340 390 S500 400 560 310 S620 246 664 244",
];
const outputs = [
  "M778 202 H850 L920 74 H1440",
  "M782 212 H880 L930 146 H1440",
  "M784 220 H1440",
  "M782 230 H880 L930 296 H1440",
  "M778 238 H850 L920 368 H1440",
];
const nodes = [
  [920, 74],
  [930, 146],
  [930, 296],
  [920, 368],
  [1180, 220],
  [1290, 146],
  [1110, 368],
];

/** Palco do hero: os fluxos atravessam a tela e passam pelo símbolo oficial. */
export function LivingCore({ className }: { className?: string }) {
  return (
    <div ref={parallax} data-parallax className={className}>
      <div ref={pauseOffscreen} data-continuous className="size-full">
        <svg viewBox="0 0 1440 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false" className="size-full" fill="none">
          <defs>
            <radialGradient id="core-glow">
              <stop offset="0" stopColor="#22c7e8" stopOpacity="0.38" />
              <stop offset="0.45" stopColor="#1d5bd8" stopOpacity="0.2" />
              <stop offset="1" stopColor="#1d5bd8" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* Camada de fundo: ecos dos caminhos, para dar profundidade. */}
          <g transform="translate(720 220) scale(1.12 1.3) translate(-720 -220)" stroke="#3c82f5" strokeOpacity="0.14">
            {[...inputs, ...outputs].map((path) => (
              <path key={path} d={path} />
            ))}
          </g>
          <circle cx="720" cy="220" r="250" fill="url(#core-glow)" />
          {inputs.map((path, index) => (
            <g key={path}>
              <path d={path} stroke="#3c82f5" strokeOpacity="0.32" strokeWidth="1.5" />
              <path d={path} stroke="#22c7e8" strokeWidth="2.5" strokeLinecap="round" className="core-flow" style={{ animationDelay: `-${index * 1.3}s` }} />
              <path d={path} stroke="#ffffff" strokeOpacity="0.7" strokeWidth="4" strokeLinecap="round" className="core-spark" style={{ animationDelay: `-${index * 2.1}s` }} />
            </g>
          ))}
          {outputs.map((path, index) => (
            <g key={path}>
              <path d={path} stroke="#3c82f5" strokeOpacity="0.5" strokeWidth="1.5" />
              <path d={path} stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" className="core-flow" style={{ animationDelay: `-${index * 0.9}s` }} />
              <path d={path} stroke="#22c7e8" strokeWidth="5" strokeLinecap="round" className="core-spark" style={{ animationDelay: `-${index * 1.7}s` }} />
            </g>
          ))}
          {nodes.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="#071530" stroke="#22c7e8" strokeWidth="1.5" />
          ))}
          <g className="core-float">
            <circle cx="720" cy="220" r="168" stroke="#3c82f5" strokeOpacity="0.16" />
            <circle cx="720" cy="220" r="134" stroke="#22c7e8" strokeOpacity="0.28" strokeDasharray="60 36" className="core-orbit-reverse" />
            <g className="core-orbit">
              <circle cx="720" cy="220" r="104" stroke="#3c82f5" strokeOpacity="0.6" strokeDasharray="2 10" />
              <circle cx="824" cy="220" r="6" fill="#22c7e8" />
              <circle cx="668" cy="310" r="4" fill="#ffffff" />
              <circle cx="668" cy="130" r="5" fill="#3c82f5" />
            </g>
            <circle cx="720" cy="220" r="72" fill="#0c1f43" stroke="#3c82f5" strokeWidth="1.5" />
            <g className="core-pulse">
              <image href={brandAssets.symbolOnDark} x="664" y="164" width="112" height="112" />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
