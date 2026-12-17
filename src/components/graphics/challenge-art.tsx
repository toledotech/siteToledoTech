/** Um desenho por desafio, na ordem da lista. Decorativos. */
const drawings = [
  // Repetição: o mesmo ciclo, de novo e de novo.
  <g key="manual">
    <path d="M22 40a26 26 0 0 1 48-6M74 56a26 26 0 0 1-48 6" />
    <path d="M70 20v16H54M26 76V60h16" />
    <circle cx="48" cy="48" r="4" className="fill-cyan stroke-none" />
  </g>,
  // Ligação interrompida entre dois sistemas.
  <g key="systems">
    <rect x="6" y="30" width="28" height="36" rx="6" />
    <rect x="62" y="30" width="28" height="36" rx="6" />
    <path d="M34 48h8M54 48h8" />
    <path d="M44 38l8 20" className="stroke-cyan" />
  </g>,
  // Fila de mensagens acumuladas.
  <g key="support">
    <path d="M10 18h50v20H24l-8 8v-8h-6z" />
    <path d="M28 46h50v20H42l-8 8v-8h-6z" />
    <path d="M46 74h42v16H46z" className="stroke-cyan" />
  </g>,
  // Crescimento que bate no teto.
  <g key="growth">
    <path d="M8 16h80" className="stroke-cyan" strokeDasharray="4 6" />
    <path d="M18 86V66M40 86V52M62 86V36M80 86V22" strokeWidth="8" />
  </g>,
];

export function ChallengeArt({ index }: { index: number }) {
  return (
    <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false" className="size-20 shrink-0 fill-none stroke-action-primary" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      {drawings[index % drawings.length]}
    </svg>
  );
}
