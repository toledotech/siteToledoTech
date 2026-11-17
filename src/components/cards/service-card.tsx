import type { LucideIcon } from "lucide-react";

import { ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";

type ServiceCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  href?: string;
  className?: string;
};

export function ServiceCard({ icon: Icon, title, description, href, className }: ServiceCardProps) {
  const content = (
    <>
      <div className="flex size-12 items-center justify-center rounded-md bg-accent text-accent-foreground">
        <Icon aria-hidden="true" />
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <h3 className="text-display text-xl font-semibold tracking-[-0.01em] text-foreground">{title}</h3>
        <p className="text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {href ? <ArrowUpRight aria-hidden="true" className="text-action-primary" /> : null}
    </>
  );

  const classes = cn(
    "group flex min-h-64 flex-col gap-6 rounded-xl border border-border bg-card p-6 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-1 hover:border-border-strong hover:shadow-card-hover",
    className,
  );

  return href ? <a className={classes} href={href}>{content}</a> : <article className={classes}>{content}</article>;
}
