/** Um desenho por desafio, na ordem da lista. Reage a ponteiro ou toque no cartão. */
const drawings = [
  // Repetição: o mesmo ciclo, de novo e de novo.
  <g key="manual">
    <g className="ch-spin">
      <path d="M50 46a30 30 0 0 1 56-6M110 58a30 30 0 0 1-56 6" />
      <path d="M106 22v18H88M54 82V64h18" />
    </g>
    <circle cx="80" cy="52" r="6" className="fill-cyan stroke-none" />
    <path d="M128 36h20M128 52h20M128 68h20M12 36h20M12 52h20M12 68h20" className="stroke-cyan" />
  </g>,
  // Ligação interrompida entre dois sistemas.
  <g key="systems">
    <g className="ch-left">
      <rect x="12" y="28" width="42" height="48" rx="8" />
      <path d="M22 42h22M22 52h14M54 52h12" />
    </g>
    <g className="ch-right">
      <rect x="106" y="28" width="42" height="48" rx="8" />
      <path d="M116 42h22M116 52h14M94 52h12" />
    </g>
    <path d="M76 34l-6 16h18l-8 20" className="stroke-cyan" />
  </g>,
  // Fila de mensagens acumuladas.
  <g key="support">
    <path d="M18 14h58v24H34l-8 8v-8h-8z" className="ch-bubble" />
    <path d="M46 38h58v24H62l-8 8v-8h-8z" className="ch-bubble fill-white" />
    <path d="M74 62h58v24H90l-8 8v-8h-8z" className="ch-bubble fill-white" />
    <circle cx="140" cy="62" r="12" className="fill-cyan stroke-none" />
  </g>,
  // Crescimento que bate no teto.
  <g key="growth">
    <path d="M12 26h136" className="stroke-cyan" strokeDasharray="5 7" />
    {[34, 58, 82, 106, 130].map((x, index) => (
      <path key={x} d={`M${x} 92V${70 - index * 9}`} strokeWidth="12" strokeLinecap="butt" className="ch-bar" />
    ))}
  </g>,
];

export function ChallengeArt({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 160 104" aria-hidden="true" focusable="false" className="h-28 w-full fill-none stroke-action-primary" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      {drawings[index % drawings.length]}
    </svg>
  );
}
