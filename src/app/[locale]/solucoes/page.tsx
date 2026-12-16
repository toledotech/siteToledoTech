import { RevealContainer } from "@/components/motion/reveal-container";
import { CTASection } from "@/components/sections/cta-section";
import { PageIntro } from "@/components/sections/page-intro";
import { SectionHeading } from "@/components/ui/section-heading";
import { TermList } from "@/components/ui/term-list";
import { getMessages } from "@/i18n/messages";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/solucoes", "Soluções", "Inteligência artificial, automação e integração, sistemas sob medida e diagnóstico tecnológico.");

export default async function SolutionsPage({ params }: PageProps<"/[locale]/solucoes">) {
  const t = getMessages((await params).locale);

  return (
    <>
      <PageIntro title={t.solutionsPage.title} lead={t.solutionsPage.lead} />
      {t.solutions.items.map((item, index) => (
        <section key={item.id} id={item.id} className={index % 2 === 0 ? "surface-white py-16" : "surface-light py-16"}>
          <RevealContainer className="grid gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div className="flex flex-col gap-4">
              <h2 className="text-3xl font-semibold tracking-tight text-foreground">{item.title}</h2>
              <p className="max-w-xl leading-relaxed text-muted-foreground">{item.description}</p>
              <ul className="list-disc pl-5 text-foreground marker:text-accent">
                {item.details.map((detail) => (
                  <li key={detail} className="py-1">
                    {detail}
                  </li>
                ))}
              </ul>
            </div>
            <figure className="surface-navy tech-grid flex flex-col justify-center gap-3 rounded-xl p-7">
              <figcaption className="text-sm font-semibold text-accent">{t.solutions.exampleLabel}</figcaption>
              <p className="text-lg leading-relaxed text-foreground">{item.example}</p>
            </figure>
          </RevealContainer>
        </section>
      ))}
      <section className="surface-navy section-space" aria-labelledby="value-title">
        <RevealContainer>
          <SectionHeading id="value-title" title={t.institutional.valueProposition.title} description={t.institutional.valueProposition.statement} />
        </RevealContainer>
      </section>
      <section className="surface-white section-space" aria-labelledby="areas-title">
        <RevealContainer className="flex flex-col gap-10">
          <SectionHeading id="areas-title" title={t.institutional.areas.title} description={t.institutional.areas.lead} />
          <TermList items={t.institutional.areas.items} />
        </RevealContainer>
      </section>
      <CTASection closing={t.closing} cta={t.cta} />
    </>
  );
}
