import type { LucideIcon } from "lucide-react";

import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

type ProductCardProps = {
  icon: LucideIcon;
  eyebrow?: string;
  title: string;
  description: string;
  href?: string;
  className?: string;
};

export function ProductCard({ icon: Icon, eyebrow, title, description, href, className }: ProductCardProps) {
  const content = (
    <>
      <Icon aria-hidden="true" className="text-action-secondary" />
      <div className="flex flex-1 flex-col gap-3">
        {eyebrow ? <p className="text-xs font-bold tracking-[0.12em] text-action-secondary uppercase">{eyebrow}</p> : null}
        <h3 className="text-display text-2xl font-semibold tracking-[-0.02em] text-on-inverse">{title}</h3>
        <p className="text-sm leading-6 text-on-inverse/75">{description}</p>
      </div>
      {href ? (
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-on-inverse">
          Explorar <ArrowRight aria-hidden="true" />
        </span>
      ) : null}
    </>
  );

  const classes = cn(
    "tech-grid group flex min-h-72 flex-col gap-6 rounded-xl border border-on-inverse/15 bg-surface-inverse-elevated p-6 shadow-card transition-[box-shadow,transform] duration-200 hover:-translate-y-1 hover:shadow-card-hover",
    className,
  );

  return href ? <a className={classes} href={href}>{content}</a> : <article className={classes}>{content}</article>;
}
