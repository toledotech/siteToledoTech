"use client";

import { pauseOffscreen } from "@/components/motion/pause-offscreen";

const lanes = [
  "M0 24 C130 24 160 118 262 118",
  "M0 72 C120 72 165 122 262 122",
  "M0 130 H262",
  "M0 188 C120 188 165 138 262 138",
  "M0 236 C130 236 160 142 262 142",
];
// Itens que se acumulam antes da passagem estreita.
const queue = [
  [150, 104], [178, 116], [160, 134], [196, 130], [204, 108], [186, 150], [222, 122], [224, 140], [142, 158], [244, 130], [240, 114], [130, 90],
];

/** Gargalo: muita coisa chegando, pouca passando. Ilustração decorativa. */
export function Bottleneck() {
  return (
    <div ref={pauseOffscreen} data-continuous aria-hidden="true">
      <svg viewBox="0 0 440 260" focusable="false" className="h-auto w-full" fill="none">
        <path d="M0 2C150 2 180 98 262 104H306" stroke="#7c8db0" strokeWidth="1.5" />
        <path d="M0 258C150 258 180 162 262 156H306" stroke="#7c8db0" strokeWidth="1.5" />
        {lanes.map((path, index) => (
          <g key={path}>
            <path d={path} stroke="#1d5bd8" strokeOpacity="0.2" strokeWidth="1.5" />
            <path d={path} stroke="#1d5bd8" strokeWidth="3" strokeLinecap="round" className="core-flow" style={{ animationDelay: `-${index * 1.1}s` }} />
          </g>
        ))}
        {queue.map(([x, y], index) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={index % 3 === 0 ? 7 : 5} fill={index % 4 === 0 ? "#22c7e8" : "#1d5bd8"} className="queue-dot" style={{ animationDelay: `-${index * 0.23}s` }} />
        ))}
        <circle cx="284" cy="130" r="34" stroke="#071530" strokeWidth="2" strokeDasharray="6 8" />
        <path d="M262 130H440" stroke="#071530" strokeOpacity="0.2" strokeWidth="1.5" />
        <path d="M262 130H440" stroke="#071530" strokeWidth="4" strokeLinecap="round" className="trickle" />
      </svg>
    </div>
  );
}
