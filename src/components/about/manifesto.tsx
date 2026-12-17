import { RevealContainer } from "@/components/motion/reveal-container";
import type { Messages } from "@/i18n/messages";

type ManifestoProps = { manifesto: Messages["institutional"]["manifesto"]; signature: string };

/** Realça trechos sem alterar o texto oficial. */
function highlight(text: string, phrases: string[]) {
  const phrase = phrases.find((item) => text.includes(item));
  if (!phrase) return text;

  const [before, after] = text.split(phrase);
  return (
    <>
      {before}
      <em className="manifesto-mark font-semibold text-foreground not-italic">{phrase}</em>
      {after}
    </>
  );
}

export function Manifesto({ manifesto, signature }: ManifestoProps) {
  const [opening, ...rest] = manifesto.paragraphs;

  return (
    <section className="surface-white section-space" aria-labelledby="manifesto-title">
      <RevealContainer className="flex flex-col gap-14">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="manifesto-title" className="text-5xl font-semibold tracking-tighter text-foreground sm:text-7xl lg:sticky lg:top-32">
              {manifesto.title}
            </h2>
          </div>
          <div className="flex flex-col gap-8 lg:col-span-8">
            <p className="text-2xl leading-relaxed tracking-tight text-muted-foreground sm:text-3xl sm:leading-relaxed">{highlight(opening ?? "", manifesto.highlights)}</p>
            <div className="grid gap-8 md:grid-cols-2">
              {rest.map((paragraph) => (
                <p key={paragraph} className="border-t-2 border-action-primary pt-6 text-lg leading-8 text-muted-foreground">
                  {highlight(paragraph, manifesto.highlights)}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="surface-dark tech-grid relative isolate overflow-hidden rounded-3xl px-6 py-16 sm:px-12 lg:py-24">
          <svg viewBox="0 0 600 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false" fill="none" className="absolute inset-y-0 right-0 -z-10 hidden h-full w-2/5 lg:block">
            {[40, 95, 150, 205, 260].map((y) => (
              <path key={y} d={`M0 150C130 150 190 ${y} 320 ${y}H600`} stroke="#3c82f5" strokeOpacity="0.3" />
            ))}
          </svg>
          <p className="max-w-4xl text-4xl leading-[1.15] font-semibold tracking-tight text-balance text-foreground sm:text-6xl">{manifesto.closing}</p>
          <p className="mt-10 font-medium text-accent">ToledoTech, {signature}</p>
        </div>
      </RevealContainer>
    </section>
  );
}
