import { Bot, Code2, SearchCheck, Workflow } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RevealContainer } from "@/components/motion/reveal-container";
import { ServiceCard } from "@/components/cards/service-card";
import { LivingCore } from "@/components/motion/living-core";
import { CTASection } from "@/components/sections/cta-section";
import { Ecosystem } from "@/components/sections/ecosystem";
import { PortfolioList } from "@/components/sections/portfolio-list";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { PreviewNotice } from "@/components/ui/preview-notice";
import { SectionHeading } from "@/components/ui/section-heading";
import { siteConfig } from "@/config/site";
import { getMessages } from "@/i18n/messages";
import { pageMetadata } from "@/lib/metadata";

const { title, description } = {
  title: `${siteConfig.name} — ${siteConfig.slogan}`,
  description: "Inteligência artificial, automação e sistemas personalizados para resolver problemas reais de empresas.",
};

export const metadata: Metadata = { ...pageMetadata("/", title, description), title: { absolute: title } };

const solutionIcons = [Bot, Workflow, Code2, SearchCheck];
// Bento: IA em destaque, as outras três ao redor.
const bento = ["lg:col-span-2 lg:row-span-2", "", "", "sm:col-span-2 lg:col-span-3"];

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const t = getMessages((await params).locale);

  return (
    <>
      <section className="surface-dark tech-grid overflow-hidden py-14 sm:py-20 lg:py-24">
        <Container className="grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
          <div className="hero-enter flex flex-col items-start gap-6">
            <p className="text-lg font-medium text-accent">{t.hero.kicker}</p>
            <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-foreground sm:text-5xl">
              {t.hero.title.map((sentence) => (
                <span key={sentence} className="block">
                  {sentence}{" "}
                </span>
              ))}
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">{t.hero.lead}</p>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
              <Link href={t.cta.href} className={buttonVariants({ size: "lg" })}>
                {t.cta.label}
              </Link>
              <Link href={t.hero.secondary.href} className={buttonVariants({ variant: "outline", size: "lg" })}>
                {t.hero.secondary.label}
              </Link>
            </div>
          </div>
          <LivingCore pauseLabel={t.ui.pauseMotion} />
        </Container>
      </section>

      <section className="surface-light section-space" aria-labelledby="challenges-title">
        <RevealContainer className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
          <SectionHeading id="challenges-title" title={t.challenges.title} />
          <ul className="divide-y divide-border border-y border-border">
            {t.challenges.items.map((item) => (
              <li key={item.title} className="grid gap-1 py-6 sm:grid-cols-2 sm:gap-8">
                <h3 className="text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{item.description}</p>
              </li>
            ))}
          </ul>
        </RevealContainer>
      </section>

      <section className="surface-navy section-space" aria-labelledby="solutions-title">
        <RevealContainer className="flex flex-col gap-12">
          <SectionHeading id="solutions-title" title={t.solutions.title} description={t.solutions.lead} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {t.solutions.items.map((item, index) => (
              <ServiceCard
                key={item.id}
                icon={solutionIcons[index] ?? Bot}
                title={item.title}
                description={item.description}
                href={`/solucoes#${item.id}`}
                featured={index === 0}
                className={bento[index]}
              />
            ))}
          </div>
        </RevealContainer>
      </section>

      <section className="surface-white section-space" aria-labelledby="method-title">
        <RevealContainer className="flex flex-col gap-12">
          <SectionHeading id="method-title" title={t.method.title} />
          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {t.method.steps.map((step, index) => (
              <li key={step.title} className="flex flex-col gap-3 border-t-2 border-action-primary pt-5">
                <span aria-hidden="true" className="text-4xl font-semibold text-accent">
                  {index + 1}
                </span>
                <h3 className="text-lg font-semibold text-foreground">{step.title}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{step.description}</p>
              </li>
            ))}
          </ol>
        </RevealContainer>
      </section>

      <Ecosystem ecosystem={t.ecosystem} pauseLabel={t.ui.pauseMotion} />

      <section className="surface-light section-space" aria-labelledby="portfolio-title">
        <RevealContainer className="flex flex-col gap-10">
          <SectionHeading id="portfolio-title" title={t.portfolio.title} description={t.portfolio.lead} />
          <PreviewNotice>{t.portfolio.previewNotice}</PreviewNotice>
          <PortfolioList portfolio={t.portfolio} groupHeading="h3" />
        </RevealContainer>
      </section>

      <section className="surface-white section-space" aria-labelledby="differentials-title">
        <RevealContainer className="flex flex-col gap-10">
          <SectionHeading id="differentials-title" title={t.differentials.title} />
          <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-5">
            {t.differentials.items.map((item) => (
              <li key={item.title} className="flex flex-col gap-2">
                <h3 className="text-base font-semibold text-foreground">{item.title}</h3>
                <p className="text-sm leading-6 text-muted-foreground">{item.description}</p>
              </li>
            ))}
          </ul>
        </RevealContainer>
      </section>

      <CTASection closing={t.closing} cta={t.cta} />
    </>
  );
}
