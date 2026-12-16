import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

type ServiceCardProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  featured?: boolean;
  className?: string;
};

export function ServiceCard({ icon: Icon, title, description, href, featured = false, className }: ServiceCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col gap-6 rounded-xl border border-border bg-card p-6 transition-[border-color,transform] duration-250 hover:-translate-y-1 hover:border-cyan",
        featured && "tech-grid justify-between sm:p-9",
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn("size-8 text-cyan", featured && "size-14")} strokeWidth={1.5} />
      <span className="flex flex-col gap-3">
        <h3 className={cn("text-xl font-semibold tracking-tight text-foreground", featured && "text-3xl sm:text-4xl")}>{title}</h3>
        <span className={cn("text-sm leading-6 text-muted-foreground", featured && "max-w-md text-base leading-7")}>{description}</span>
      </span>
    </Link>
  );
}
