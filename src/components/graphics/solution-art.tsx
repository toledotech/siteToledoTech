/** Um gráfico por oferta. Ganha movimento quando o cartão recebe ponteiro, foco ou toque. */
const neuralLinks = [
  "M40 60L160 40", "M40 60L160 120", "M40 150L160 120", "M40 150L160 200", "M40 240L160 200", "M40 240L160 120",
  "M160 40L280 90", "M160 120L280 90", "M160 120L280 190", "M160 200L280 190", "M280 90L370 140", "M280 190L370 140",
];
const neuralNodes = [[40, 60], [40, 150], [40, 240], [160, 40], [160, 120], [160, 200], [280, 90], [280, 190]];

const art: Record<string, { viewBox: string; drawing: React.ReactNode }> = {
  "inteligencia-artificial": {
    viewBox: "0 0 400 280",
    drawing: (
      <g>
        {neuralLinks.map((path, index) => (
          <g key={path}>
            <path d={path} stroke="#3c82f5" strokeOpacity="0.4" />
            <path d={path} stroke="#22c7e8" strokeWidth="2" className="art-run" style={{ animationDelay: `-${index * 0.4}s` }} />
          </g>
        ))}
        {neuralNodes.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="8" fill="#071530" stroke="#22c7e8" strokeWidth="2" />
        ))}
        <circle cx="370" cy="140" r="15" fill="#22c7e8" />
        <circle cx="370" cy="140" r="26" stroke="#22c7e8" strokeOpacity="0.45" />
      </g>
    ),
  },
  automacao: {
    viewBox: "0 0 320 120",
    drawing: (
      <g>
        <rect x="8" y="34" width="72" height="52" rx="10" stroke="#ffffff" strokeOpacity="0.7" />
        <rect x="240" y="34" width="72" height="52" rx="10" stroke="#ffffff" strokeOpacity="0.7" />
        {["M80 48C130 8 190 8 240 48", "M240 72C190 112 130 112 80 72"].map((path) => (
          <g key={path}>
            <path d={path} stroke="#3c82f5" strokeOpacity="0.6" />
            <path d={path} stroke="#22c7e8" strokeWidth="3" strokeLinecap="round" className="art-run" />
          </g>
        ))}
        <path d="M24 52h40M24 66h26M256 52h40M256 66h26" stroke="#22c7e8" strokeWidth="3" strokeLinecap="round" />
      </g>
    ),
  },
  sistemas: {
    viewBox: "0 0 320 140",
    drawing: (
      <g stroke="#ffffff" strokeWidth="1.5">
        {[96, 70, 44].map((y, index) => (
          <path key={y} d={`M160 ${y - 34}L268 ${y}L160 ${y + 34}L52 ${y}Z`} fill="#ffffff" fillOpacity={0.06 + index * 0.07} strokeOpacity={0.45 + index * 0.25} className="art-layer" />
        ))}
        <path d="M124 44l36-11 36 11-36 11z" fill="#22c7e8" stroke="none" className="art-layer art-layer-top" />
      </g>
    ),
  },
  diagnostico: {
    viewBox: "0 0 320 200",
    drawing: (
      <g>
        {[30, 60, 90].map((radius) => (
          <circle key={radius} cx="160" cy="100" r={radius} stroke="#1d5bd8" strokeOpacity="0.35" />
        ))}
        <path d="M160 100L160 10A90 90 0 0 1 238 55Z" fill="#22c7e8" fillOpacity="0.25" className="art-sweep" />
        <path d="M112 132L138 82L196 118L214 62" stroke="#1d5bd8" strokeWidth="2" strokeDasharray="5 6" />
        {[[112, 132], [138, 82], [196, 118]].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="6" fill="#ffffff" stroke="#1d5bd8" strokeWidth="2" />
        ))}
        <circle cx="214" cy="62" r="9" fill="#1d5bd8" />
        <circle cx="214" cy="62" r="17" stroke="#1d5bd8" />
      </g>
    ),
  },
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
