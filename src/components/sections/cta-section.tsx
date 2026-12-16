import Link from "next/link";

import { RevealContainer } from "@/components/motion/reveal-container";
import { buttonVariants } from "@/components/ui/button";
import type { Messages } from "@/i18n/messages";

export function CTASection({ closing, cta }: { closing: Messages["closing"]; cta: Messages["cta"] }) {
  return (
    <section className="surface-navy section-space">
      <RevealContainer>
        <div className="tech-grid flex flex-col items-start gap-6 rounded-2xl border border-border px-6 py-12 sm:px-10 lg:px-14">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">{closing.title}</h2>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground">{closing.description}</p>
          <Link href={cta.href} className={buttonVariants({ size: "lg" })}>
            {cta.label}
          </Link>
        </div>
      </RevealContainer>
    </section>
  );
}
