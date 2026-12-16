import { RevealContainer } from "@/components/motion/reveal-container";
import { TermList } from "@/components/ui/term-list";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

type MethodProps = {
  method: Messages["method"];
  principles: Messages["institutional"]["principles"];
  surface: "surface-white" | "surface-light";
};

export function Method({ method, principles, surface }: MethodProps) {
  return (
    <section className={cn(surface, "section-space")} aria-labelledby="method-title">
      <RevealContainer className="flex flex-col gap-12">
        <SectionHeading id="method-title" title={method.title} />
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {method.steps.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-3 border-t-2 border-action-primary pt-5">
              <span aria-hidden="true" className="text-4xl font-semibold text-accent">
                {index + 1}
              </span>
              <h3 className="text-lg font-semibold text-foreground">{step.title}</h3>
              <p className="text-sm leading-6 text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>
        <div className="flex flex-col gap-4">
          <h3 className="text-2xl font-semibold tracking-tight text-foreground">{principles.title}</h3>
          <TermList items={principles.items} />
        </div>
      </RevealContainer>
    </section>
  );
}
