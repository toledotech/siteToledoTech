import type { Metadata } from "next";

import { RevealContainer } from "@/components/motion/reveal-container";
import { ServiceCard } from "@/components/cards/service-card";
import { ChallengeArt } from "@/components/graphics/challenge-art";
import { Hero } from "@/components/home/hero";
import { CTASection } from "@/components/sections/cta-section";
import { Method } from "@/components/sections/method";
import { Purpose } from "@/components/sections/purpose";
import { Ecosystem } from "@/components/sections/ecosystem";
import { PortfolioShowcase } from "@/components/portfolio/portfolio-showcase";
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

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const t = getMessages((await params).locale);

  return (
    <>
      <Hero hero={t.hero} cta={t.cta} pauseLabel={t.ui.pauseMotion} />

      <section className="surface-light sheet section-space" aria-labelledby="challenges-title">
        <RevealContainer className="grid gap-14 lg:grid-cols-[1fr_1.7fr]">
          <SectionHeading id="challenges-title" title={t.challenges.title} className="lg:sticky lg:top-32 lg:self-start" />
          <ul className="grid gap-x-12 gap-y-14 sm:grid-cols-2 sm:pb-12">
            {t.challenges.items.map((item, index) => (
              <li key={item.title} className="flex flex-col items-start gap-4 sm:even:translate-y-12">
                <ChallengeArt index={index} />
                <h3 className="text-2xl leading-tight font-semibold tracking-tight text-foreground">{item.title}</h3>
                <p className="leading-7 text-muted-foreground">{item.description}</p>
              </li>
            ))}
          </ul>
        </RevealContainer>
      </section>

      <section className="surface-white section-space" aria-labelledby="value-title">
        <RevealContainer className="flex flex-col gap-8">
          <h2 id="value-title" className="text-lg font-medium text-accent">
            {t.institutional.valueProposition.title}
          </h2>
          <p className="max-w-5xl text-3xl leading-snug font-semibold tracking-tight text-foreground sm:text-4xl">{t.institutional.valueProposition.statement}</p>
          <p className="max-w-xl self-end border-l-2 border-action-primary pl-6 leading-relaxed text-muted-foreground">{t.institutional.positioning}</p>
        </RevealContainer>
      </section>

      <section className="surface-navy sheet section-space" aria-labelledby="solutions-title">
        <RevealContainer className="flex flex-col gap-12">
          <SectionHeading id="solutions-title" title={t.solutions.title} description={t.solutions.lead} />
          <div className="grid gap-5 lg:grid-cols-12">
            {t.solutions.items.map((item) => (
              <ServiceCard key={item.id} id={item.id} title={item.title} description={item.description} href={`/solucoes#${item.id}`} />
            ))}
          </div>
        </RevealContainer>
      </section>

      <Method method={t.method} principles={t.institutional.principles} surface="surface-white" />

      <Ecosystem ecosystem={t.ecosystem} pauseLabel={t.ui.pauseMotion} />

      <section className="surface-navy section-space overflow-hidden" aria-labelledby="portfolio-title">
        <RevealContainer className="flex flex-col gap-10">
          <SectionHeading id="portfolio-title" title={t.portfolio.title} description={t.portfolio.lead} />
          <PreviewNotice>{t.portfolio.previewNotice}</PreviewNotice>
          <PortfolioShowcase portfolio={t.portfolio} projects={t.projects} />
        </RevealContainer>
      </section>

      <section className="surface-light section-space" aria-labelledby="differentials-title">
        <RevealContainer className="flex flex-col gap-14">
          <SectionHeading id="differentials-title" title={t.differentials.title} />
          <ul className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-6">
            {t.differentials.items.map((item, index) => (
              <li key={item.title} className={`flex flex-col gap-3 border-t border-border-strong pt-6 ${index < 2 ? "lg:col-span-3" : "lg:col-span-2"}`}>
                <h3 className={`font-semibold tracking-tight text-foreground ${index < 2 ? "text-3xl" : "text-xl"}`}>{item.title}</h3>
                <p className="max-w-md leading-7 text-muted-foreground">{item.description}</p>
              </li>
            ))}
          </ul>
        </RevealContainer>
      </section>

      <Purpose purpose={t.institutional.purpose} withLink />

      <CTASection closing={t.closing} cta={t.cta} />
    </>
  );
}
