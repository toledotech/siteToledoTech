import { RevealContainer } from "@/components/motion/reveal-container";
import { SectionHeading } from "@/components/ui/section-heading";
import { TermList } from "@/components/ui/term-list";
import type { Messages } from "@/i18n/messages";

type Institutional = Messages["institutional"];

export function Direction({ institutional }: { institutional: Institutional }) {
  const { positioningTitle, positioning, mission, vision } = institutional;

  return (
    <section className="surface-light section-space" aria-labelledby="positioning-title">
      <RevealContainer className="flex flex-col gap-12">
        <div className="flex max-w-3xl flex-col gap-4">
          <h2 id="positioning-title" className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {positioningTitle}
          </h2>
          <p className="text-lg leading-relaxed text-muted-foreground">{positioning}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[mission, vision].map((item) => (
            <div key={item.title} className="surface-navy flex flex-col gap-4 rounded-xl p-7 sm:p-9">
              <h2 className="text-2xl font-semibold text-accent">{item.title}</h2>
              <p className="text-lg leading-relaxed text-foreground">{item.statement}</p>
            </div>
          ))}
        </div>
      </RevealContainer>
    </section>
  );
}

export function Values({ values }: { values: Institutional["values"] }) {
  return (
    <section className="surface-white section-space" aria-labelledby="values-title">
      <RevealContainer className="flex flex-col gap-10">
        <SectionHeading id="values-title" title={values.title} />
        <TermList items={values.items} />
      </RevealContainer>
    </section>
  );
}

export function Culture({ culture }: { culture: Institutional["culture"] }) {
  return (
    <section className="surface-navy section-space" aria-labelledby="culture-title">
      <RevealContainer className="flex flex-col gap-10">
        <SectionHeading id="culture-title" title={culture.title} description={culture.statement} />
        <TermList items={culture.habits} />
      </RevealContainer>
    </section>
  );
}
