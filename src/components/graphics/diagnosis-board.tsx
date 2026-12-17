/** Ilustração de um diagnóstico: etapas do processo, onde trava e onde há atalho. Não representa dados reais. */
const steps = [30, 150, 270, 390, 510];
const waiting = [[218, 150], [232, 134], [232, 166], [246, 148], [206, 136], [208, 166]];

export function DiagnosisBoard() {
  return (
    <svg viewBox="0 0 580 300" aria-hidden="true" focusable="false" fill="none" className="h-auto w-full">
      {[60, 150, 240].map((y) => (
        <path key={y} d={`M10 ${y}H570`} stroke="#263f6b" />
      ))}
      <path d="M62 150H510" stroke="#3c82f5" strokeWidth="2" />
      <path d="M62 150H510" stroke="#22c7e8" strokeWidth="3" strokeLinecap="round" className="art-run" />
      {/* Atalho: a oportunidade que o diagnóstico aponta. */}
      <path d="M150 180C150 268 390 268 390 180" stroke="#22c7e8" strokeWidth="2.5" strokeDasharray="7 8" />
      <path d="M270 232l12 12-12 12-12-12z" fill="#22c7e8" />
      {waiting.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill="#ffffff" />
      ))}
      {steps.map((x, index) => (
        <g key={x}>
          <rect x={x - 6} y="122" width="56" height="56" rx="14" fill="#0c1f43" stroke={index === 2 ? "#ffffff" : "#3c82f5"} strokeWidth="2" />
          <path d={`M${x + 8} 142h28M${x + 8} 152h20M${x + 8} 162h24`} stroke="#c3d0e8" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="292" cy="150" r="52" stroke="#22c7e8" strokeWidth="2" strokeDasharray="4 9" />
      <path d="M292 98V44H420" stroke="#ffffff" strokeOpacity="0.7" />
      <rect x="420" y="26" width="140" height="36" rx="10" fill="#17305a" />
      <circle cx="440" cy="44" r="6" stroke="#ffffff" strokeWidth="2.5" />
      <path d="M456 39h80M456 50h52" stroke="#c3d0e8" strokeWidth="3" strokeLinecap="round" />
      {/* Lente que percorre o processo. */}
      <g className="art-scan">
        <rect x="14" y="70" width="46" height="160" rx="23" fill="#22c7e8" fillOpacity="0.1" stroke="#22c7e8" strokeOpacity="0.8" />
      </g>
    </svg>
  );
}
