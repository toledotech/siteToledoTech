import Link from "next/link";

import { RevealContainer } from "@/components/motion/reveal-container";
import { buttonVariants } from "@/components/ui/button";
import type { Messages } from "@/i18n/messages";

export function CTASection({ closing, cta }: { closing: Messages["closing"]; cta: Messages["cta"] }) {
  return (
    <section className="surface-navy section-space">
      <RevealContainer>
        <div className="surface-dark tech-grid relative isolate flex flex-col items-start gap-6 overflow-hidden rounded-3xl border border-border px-6 py-14 sm:px-10 lg:px-16 lg:py-20">
          {/* As saídas ordenadas do hero chegam aqui e se encontram. */}
          <svg viewBox="0 0 500 320" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false" fill="none" className="absolute inset-y-0 right-0 -z-10 hidden h-full w-1/2 md:block">
            {[30, 95, 160, 225, 290].map((y) => (
              <path key={y} d={`M500 ${y}H330L250 160H120`} stroke="#3c82f5" strokeOpacity="0.55" strokeWidth="1.5" />
            ))}
            <circle cx="120" cy="160" r="7" fill="#22c7e8" />
            <circle cx="120" cy="160" r="20" stroke="#22c7e8" strokeOpacity="0.5" />
          </svg>
          <h2 className="max-w-2xl text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">{closing.title}</h2>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">{closing.description}</p>
          <Link href={cta.href} className={buttonVariants({ size: "lg" })}>
            {cta.label}
          </Link>
        </div>
      </RevealContainer>
    </section>
  );
}
