import Link from "next/link";

import { RevealContainer } from "@/components/motion/reveal-container";
import type { Messages } from "@/i18n/messages";

/** O propósito é a frase de maior destaque depois do hero. */
export function Purpose({ purpose, withLink = false }: { purpose: Messages["institutional"]["purpose"]; withLink?: boolean }) {
  return (
    <section className="surface-dark tech-grid section-space" aria-labelledby="purpose-title">
      <RevealContainer className="flex flex-col items-start gap-6">
        <h2 id="purpose-title" className="text-lg font-medium text-accent">
          {purpose.title}
        </h2>
        <p className="max-w-4xl text-3xl leading-tight font-semibold tracking-tight text-foreground sm:text-5xl">{purpose.statement}</p>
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
