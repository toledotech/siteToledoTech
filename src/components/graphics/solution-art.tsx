/** Um gráfico por oferta. Ganha movimento quando o cartão recebe ponteiro, foco ou toque. */
const layers = [[40, 90], [40, 190], [40, 290], [170, 50], [170, 140], [170, 240], [170, 320], [300, 100], [300, 190], [300, 280], [420, 140], [420, 240]] as const;
const links = [[0, 3], [0, 4], [1, 4], [1, 5], [2, 5], [2, 6], [3, 7], [4, 7], [4, 8], [5, 8], [5, 9], [6, 9], [7, 10], [8, 10], [8, 11], [9, 11]] as const;

function wire(from: number, to: number) {
  const [x1, y1] = layers[from] ?? [0, 0];
  const [x2, y2] = layers[to] ?? [0, 0];
  return `M${x1} ${y1}C${x1 + 60} ${y1} ${x2 - 60} ${y2} ${x2} ${y2}`;
}

const neural = (
  <g>
    <defs>
      <radialGradient id="neuron-halo">
        <stop offset="0" stopColor="#22c7e8" stopOpacity="0.5" />
        <stop offset="1" stopColor="#22c7e8" stopOpacity="0" />
      </radialGradient>
    </defs>
    {/* Plano de fundo, menor e apagado: dá profundidade. */}
    <g transform="translate(62 -6) scale(0.82)" opacity="0.28">
      {links.map(([from, to]) => (
        <path key={`${from}-${to}`} d={wire(from, to)} stroke="#3c82f5" />
      ))}
      {layers.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill="#3c82f5" />
      ))}
    </g>
    <g transform="translate(0 20)">
      {links.map(([from, to], index) => (
        <g key={`${from}-${to}`}>
          <path d={wire(from, to)} stroke="#3c82f5" strokeOpacity="0.55" />
          <path d={wire(from, to)} stroke="#22c7e8" strokeWidth="2" strokeLinecap="round" className="art-run" style={{ animationDelay: `-${index * 0.35}s` }} />
        </g>
      ))}
      {layers.map(([x, y], index) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="28" fill="url(#neuron-halo)" />
          <circle cx={x} cy={y} r={index >= 10 ? 14 : 10} fill={index >= 10 ? "#22c7e8" : "#071530"} stroke="#22c7e8" strokeWidth="2.5" />
          <circle cx={x} cy={y} r="3" fill="#ffffff" />
        </g>
      ))}
    </g>
  </g>
);

const automation = (
  <g>
    {["M92 46C150 46 150 90 180 90", "M92 134C150 134 150 90 180 90", "M180 90C220 90 220 90 270 90"].map((path) => (
      <g key={path}>
        <path d={path} stroke="#3c82f5" strokeWidth="6" strokeOpacity="0.25" />
        <path d={path} stroke="#22c7e8" strokeWidth="3" strokeLinecap="round" className="art-run" />
      </g>
    ))}
    {([[14, 18], [14, 106], [270, 62]] as const).map(([x, y]) => (
      <g key={`${x}-${y}`}>
        <rect x={x} y={y} width="78" height="56" rx="10" fill="#0c1f43" stroke="#6d86b5" />
        <path d={`M${x} ${y + 16}h78`} stroke="#6d86b5" />
        <circle cx={x + 10} cy={y + 8} r="2.5" fill="#22c7e8" />
        <path d={`M${x + 12} ${y + 30}h46M${x + 12} ${y + 42}h30`} stroke="#c3d0e8" strokeWidth="3" strokeLinecap="round" />
      </g>
    ))}
    <circle cx="180" cy="90" r="26" fill="#1d5bd8" stroke="#22c7e8" strokeWidth="2" />
    <path d="M169 90a11 11 0 0 1 19-7M191 90a11 11 0 0 1-19 7M188 76v8h-8M172 104v-8h8" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

// Camadas em perspectiva isométrica, com espessura: dados, regras e tela.
const slab = (y: number, top: string) => (
  <g>
    <path d={`M62 ${y}L180 ${y + 38}V${y + 52}L62 ${y + 14}Z`} fill="#0c1f43" />
    <path d={`M298 ${y}L180 ${y + 38}V${y + 52}L298 ${y + 14}Z`} fill="#12294f" />
    <path d={`M180 ${y - 38}L298 ${y}L180 ${y + 38}L62 ${y}Z`} fill={top} stroke="#ffffff" strokeOpacity="0.8" strokeWidth="1.5" />
  </g>
);

const systems = (
  <g>
    <g className="art-layer">{slab(150, "#17305a")}</g>
    <g className="art-layer">
      {slab(108, "#1749ae")}
      <path d="M130 108l50 16 50-16M155 96l25 8 25-8" stroke="#22c7e8" strokeWidth="3" strokeLinecap="round" />
    </g>
    <g className="art-layer">
      {slab(66, "#f2f5fb")}
      <path d="M132 62l36 -11 24 8-36 12z" fill="#1d5bd8" />
      <path d="M172 76l36 -11 24 8-36 12z" fill="#22c7e8" />
      <path d="M108 66l18-6M188 46l30 10" stroke="#475772" strokeWidth="4" strokeLinecap="round" />
    </g>
  </g>
);

const art: Record<string, { viewBox: string; drawing: React.ReactNode }> = {
  "inteligencia-artificial": { viewBox: "0 0 460 390", drawing: neural },
  automacao: { viewBox: "0 0 362 180", drawing: automation },
  sistemas: { viewBox: "0 0 360 210", drawing: systems },
};

export function SolutionArt({ id, className }: { id: string; className?: string }) {
  const item = art[id];
  if (!item) return null;

  return (
    <svg viewBox={item.viewBox} aria-hidden="true" focusable="false" fill="none" className={className}>
      {item.drawing}
    </svg>
  );
}
