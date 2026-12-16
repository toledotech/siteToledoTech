import { RevealContainer } from "@/components/motion/reveal-container";
import { CTASection } from "@/components/sections/cta-section";
import { Ecosystem } from "@/components/sections/ecosystem";
import { PageIntro } from "@/components/sections/page-intro";
import { PreviewNotice } from "@/components/ui/preview-notice";
import { getMessages } from "@/i18n/messages";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/sobre", "Sobre nós", "Propósito, método e as seis unidades do ecossistema ToledoTech.");

export default async function AboutPage({ params }: PageProps<"/[locale]/sobre">) {
  const t = getMessages((await params).locale);
  const blocks = [
    { title: t.about.historyTitle, text: t.about.history },
    { title: t.about.purposeTitle, text: t.about.purpose },
  ];

  return (
    <>
      <PageIntro title={t.about.title} lead={t.about.lead} />

      <section className="surface-white section-space">
        <RevealContainer className="flex flex-col gap-10">
          <div className="grid gap-10 md:grid-cols-2">
            {blocks.map((block) => (
              <div key={block.title} className="flex flex-col gap-4">
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">{block.title}</h2>
                <p className="leading-relaxed text-muted-foreground">{block.text}</p>
              </div>
            ))}
          </div>
          <PreviewNotice>{t.about.historyNotice}</PreviewNotice>
        </RevealContainer>
      </section>

      <section className="surface-light section-space">
        <RevealContainer className="grid gap-10 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">{t.about.valuesTitle}</h2>
            <dl className="divide-y divide-border">
              {t.differentials.items.map((item) => (
                <div key={item.title} className="py-4">
                  <dt className="font-semibold text-foreground">{item.title}</dt>
                  <dd className="text-sm leading-6 text-muted-foreground">{item.description}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex flex-col gap-5">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">{t.method.title}</h2>
            <ol className="flex list-decimal flex-col gap-4 pl-5 marker:font-semibold marker:text-accent">
              {t.method.steps.map((step) => (
                <li key={step.title} className="pl-2">
                  <h3 className="font-semibold text-foreground">{step.title}</h3>
                  <p className="text-sm leading-6 text-muted-foreground">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </RevealContainer>
      </section>

      <Ecosystem ecosystem={t.ecosystem} pauseLabel={t.ui.pauseMotion} />
      <CTASection closing={t.closing} cta={t.cta} />
    </>
  );
}
