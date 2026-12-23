import Link from "next/link";

import { LivingCore } from "@/components/motion/living-core";
import { MotionToggle } from "@/components/motion/motion-toggle";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { Messages } from "@/i18n/messages";

/** A frase se divide em volta do fluxo: problemas de um lado, soluções do outro. */
export function Hero({ hero, cta, pauseLabel }: { hero: Messages["hero"]; cta: Messages["cta"]; pauseLabel: string }) {
  const [problem, solution] = hero.title;

  return (
    <section className="surface-dark hero-backdrop relative isolate overflow-hidden pt-8 pb-16 sm:pt-12 sm:pb-20">
      <div aria-hidden="true" className="hero-floor absolute inset-x-0 bottom-0 -z-10 h-72" />
      <Container className="hero-enter">
        <p className="text-lg font-medium text-accent">{hero.kicker}</p>
      </Container>

      <div className="relative isolate mt-3">
        <LivingCore className="absolute inset-x-0 top-1/2 -z-10 h-[clamp(15rem,30vw,27rem)] -translate-y-1/2" />
        <Container>
          <h1 className="hero-enter pointer-events-none flex flex-col gap-[clamp(10rem,21vw,19rem)] text-[clamp(2.25rem,7vw,6rem)] leading-[1.02] font-semibold tracking-[-0.035em] text-foreground">
            <span>{problem} </span>
            <span className="self-end text-right">{solution}</span>
          </h1>
        </Container>
      </div>

      <Container className="mt-8 grid gap-6 lg:mt-10 lg:grid-cols-[1fr_auto] lg:items-end">
        <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">{hero.lead}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href={cta.href} className={buttonVariants({ size: "lg" })}>
            {cta.label}
          </Link>
          <Link href={hero.secondary.href} className={buttonVariants({ variant: "outline", size: "lg" })}>
            {hero.secondary.label}
          </Link>
        </div>
        <MotionToggle label={pauseLabel} className="justify-self-end lg:col-span-2" />
      </Container>
    </section>
  );
}
