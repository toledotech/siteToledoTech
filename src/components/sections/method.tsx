import { FlowLine } from "@/components/motion/flow-line";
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
      <RevealContainer className="flex flex-col gap-14">
        <SectionHeading id="method-title" title={method.title} />
        <div className="relative">
          <FlowLine className="absolute top-7 right-[calc((100%-6rem)/4-1.75rem)] left-7 hidden h-1 lg:block" />
          <ol className="relative grid gap-10 lg:grid-cols-4 lg:gap-8">
            {method.steps.map((step, index) => (
              <li key={step.title} className="relative flex gap-5 lg:flex-col">
                {index < method.steps.length - 1 ? <span aria-hidden="true" className="absolute top-14 -bottom-10 left-7 border-l-2 border-dashed border-border-strong lg:hidden" /> : null}
                <span aria-hidden="true" className="relative flex size-14 shrink-0 items-center justify-center rounded-full border-2 border-cyan bg-night text-xl font-semibold text-on-action-primary">
                  {index + 1}
                </span>
                <span className="flex flex-col gap-2">
                  <h3 className="text-xl font-semibold tracking-tight text-foreground">{step.title}</h3>
                  <p className="text-sm leading-6 text-muted-foreground">{step.description}</p>
                </span>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-6 flex flex-col gap-4">
          <h3 className="text-2xl font-semibold tracking-tight text-foreground">{principles.title}</h3>
          <TermList items={principles.items} />
        </div>
      </RevealContainer>
    </section>
  );
}
