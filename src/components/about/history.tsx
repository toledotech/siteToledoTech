import { BrainCircuit, Code2, Workflow } from "lucide-react";

import { MotionToggle } from "@/components/motion/motion-toggle";
import { RevealContainer } from "@/components/motion/reveal-container";
import { TimelineLine } from "@/components/about/timeline-line";
import type { Messages } from "@/i18n/messages";

const icons = [Code2, Workflow, BrainCircuit];

/** Jornada em três momentos. O último parágrafo é a essência, que atravessa todos. */
export function History({ history, pauseLabel }: { history: Messages["institutional"]["history"]; pauseLabel: string }) {
  const essence = history.paragraphs.at(-1);

  return (
    <section className="surface-white section-space overflow-hidden" aria-labelledby="history-title">
      <RevealContainer className="flex flex-col gap-10">
        <h2 id="history-title" className="text-4xl font-semibold tracking-tight text-foreground sm:text-6xl">
          {history.title}
        </h2>

        <div className="relative">
          <TimelineLine className="absolute inset-x-0 top-0 hidden h-24 lg:block" />
          <ol className="relative grid gap-10 lg:grid-cols-3 lg:gap-8">
            {history.markers.map((marker, index) => {
              const Icon = icons[index] ?? Code2;

              return (
                <li key={marker} className="relative flex gap-5 lg:flex-col lg:gap-6">
                  {index < history.markers.length - 1 ? <span aria-hidden="true" className="absolute top-16 -bottom-10 left-8 border-l-2 border-dashed border-border-strong lg:hidden" /> : null}
                  <span aria-hidden="true" className="relative flex size-16 shrink-0 items-center justify-center rounded-2xl bg-night text-cyan shadow-card lg:mt-4">
                    <Icon className="size-7" strokeWidth={1.5} />
                  </span>
                  <div className="flex flex-col gap-3">
                    <h3 className={index === 0 ? "text-6xl leading-none font-semibold tracking-tighter text-action-primary tabular-nums sm:text-8xl" : "pt-3 text-4xl font-semibold tracking-tight text-foreground lg:flex lg:min-h-24 lg:items-end lg:pt-0 sm:text-5xl"}>
                      {marker}
                    </h3>
                    <p className="max-w-md leading-7 text-muted-foreground">{history.paragraphs[index]}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        <p className="surface-navy rounded-3xl px-6 py-10 text-center text-2xl leading-snug font-semibold tracking-tight text-balance text-foreground sm:px-12 sm:text-4xl">{essence}</p>
        <MotionToggle label={pauseLabel} className="self-end" />
      </RevealContainer>
    </section>
  );
}
