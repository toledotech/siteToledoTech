import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

type CTASectionProps = {
  eyebrow?: string;
  title: string;
  description: string;
  action: {
    label: string;
    href: string;
  };
};

export function CTASection({ eyebrow, title, description, action }: CTASectionProps) {
  return (
    <section className="section-space bg-surface-inverse text-on-inverse">
      <Container className="tech-grid rounded-2xl border border-on-inverse/15 px-6 py-12 sm:px-10 lg:px-14">
        <div className="flex max-w-2xl flex-col items-start gap-6">
          {eyebrow ? <p className="text-xs font-bold tracking-[0.12em] text-action-secondary uppercase">{eyebrow}</p> : null}
          <h2 className="text-display text-3xl font-semibold tracking-[-0.02em] sm:text-4xl">{title}</h2>
          <p className="text-base leading-relaxed text-on-inverse/75">{description}</p>
          <Button render={<a href={action.href} />} nativeButton={false} variant="secondary" size="lg">
            {action.label}
            <ArrowRight aria-hidden="true" data-icon="inline-end" />
          </Button>
        </div>
      </Container>
    </section>
  );
}
