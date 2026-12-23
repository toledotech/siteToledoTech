import Link from "next/link";

import { RevealContainer } from "@/components/motion/reveal-container";
import type { Messages } from "@/i18n/messages";

/** O propósito é a frase de maior destaque depois do hero. */
export function Purpose({ purpose, withLink = false }: { purpose: Messages["institutional"]["purpose"]; withLink?: boolean }) {
  return (
    <section className="surface-dark tech-grid section-space relative isolate overflow-hidden" aria-labelledby="purpose-title">
      {/* Ondas que se abrem: o que prospera alcança outros. */}
      <svg viewBox="0 0 600 600" aria-hidden="true" focusable="false" fill="none" className="absolute top-1/2 -right-64 -z-10 h-[140%] -translate-y-1/2 stroke-cyan lg:-right-40">
        {[60, 120, 180, 240, 298].map((radius, index) => (
          <circle key={radius} cx="300" cy="300" r={radius} strokeOpacity={0.4 - index * 0.07} />
        ))}
      </svg>
      <RevealContainer className="flex flex-col items-start gap-8">
        <h2 id="purpose-title" className="text-lg font-medium text-accent">
          {purpose.title}
        </h2>
        <p className="max-w-5xl text-4xl leading-[1.1] font-semibold tracking-tight text-foreground sm:text-6xl">{purpose.statement}</p>
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{purpose.detail}</p>
        {withLink ? (
          <Link href={purpose.link.href} className="rounded-sm font-semibold text-accent underline">
            {purpose.link.label}
          </Link>
        ) : null}
      </RevealContainer>
    </section>
  );
}
