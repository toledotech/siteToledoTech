import Link from "next/link";

import { DiagnosisBoard } from "@/components/graphics/diagnosis-board";
import { buttonVariants } from "@/components/ui/button";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

type DiagnosisCardProps = {
  title: string;
  description: string;
  href: string;
  cta: Messages["cta"];
  labels: Messages["solutions"]["board"];
};

/** O cartão leva à oferta; o botão leva direto ao diagnóstico. */
export function DiagnosisCard({ title, description, href, cta, labels }: DiagnosisCardProps) {
  return (
    <div className="art-card surface-light relative grid gap-8 rounded-3xl border border-border p-4 transition-[border-color,box-shadow] duration-200 hover:border-cyan hover:shadow-glow sm:p-6 lg:col-span-12 lg:grid-cols-[1fr_1.5fr] lg:items-stretch">
      <div className="flex flex-col items-start justify-center gap-5 p-2 sm:p-4">
        <h3 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          <Link href={href} className="rounded-sm after:absolute after:inset-0 after:rounded-3xl">
            {title}
          </Link>
        </h3>
        <p className="max-w-md text-lg leading-8 text-muted-foreground">{description}</p>
        <Link href={cta.href} className={cn(buttonVariants({ size: "lg" }), "relative z-10")}>
          {cta.label}
        </Link>
      </div>
      <figure className="surface-dark flex flex-col justify-center gap-4 rounded-2xl p-4 sm:p-6">
        <DiagnosisBoard />
        <figcaption className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-muted-foreground">
          <span className="flex flex-wrap gap-x-5 gap-y-2">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="size-3 rounded-full border-2 border-white" />
              {labels.bottleneck}
            </span>
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2.5 rotate-45 bg-cyan" />
              {labels.opportunity}
            </span>
          </span>
          {labels.illustration}
        </figcaption>
      </figure>
    </div>
  );
}
