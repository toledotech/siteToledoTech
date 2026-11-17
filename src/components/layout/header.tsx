import { ChevronDown, Menu } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

type HeaderNavigationItem = {
  label: string;
  href: string;
};

type HeaderProps = {
  navigation?: HeaderNavigationItem[];
  navigationLabel?: string;
  menuLabel?: string;
  localeLabel?: string;
  cta?: HeaderNavigationItem;
};

export function Header({
  navigation = [],
  navigationLabel = "Primary navigation",
  menuLabel = "Open navigation",
  localeLabel,
  cta,
}: HeaderProps) {
  return (
    <header className="border-b border-border bg-surface/95 backdrop-blur">
      <Container className="flex min-h-18 items-center justify-between gap-4 py-3">
        <Link href="/" aria-label="ToledoTech" className="text-display text-lg font-bold tracking-[-0.03em] text-foreground">
          Toledo<span className="text-action-primary">Tech</span>
        </Link>

        <nav aria-label={navigationLabel} className="hidden items-center gap-6 lg:flex">
          {navigation.map((item) => (
            <a key={item.href} href={item.href} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {navigation.length > 0 ? (
            <details className="relative lg:hidden">
              <summary className="flex size-10 cursor-pointer list-none items-center justify-center rounded-md border border-border text-foreground transition-colors hover:bg-surface-subtle [&::-webkit-details-marker]:hidden">
                <Menu aria-hidden="true" />
                <span className="sr-only">{menuLabel}</span>
              </summary>
              <nav aria-label={navigationLabel} className="absolute top-12 right-0 z-10 flex w-64 flex-col gap-1 rounded-lg border border-border bg-surface p-2 shadow-card">
                {navigation.map((item) => (
                  <a key={item.href} href={item.href} className="rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle">
                    {item.label}
                  </a>
                ))}
                {cta ? (
                  <a href={cta.href} className="mt-2 rounded-md bg-action-primary px-3 py-2 text-center text-sm font-semibold text-on-action-primary transition-colors hover:bg-action-primary-hover">
                    {cta.label}
                  </a>
                ) : null}
              </nav>
            </details>
          ) : null}
          {localeLabel ? (
            <Button variant="ghost" size="sm" aria-label={`Idioma: ${localeLabel}`}>
              {localeLabel}
              <ChevronDown aria-hidden="true" data-icon="inline-end" />
            </Button>
          ) : null}
          {cta ? (
            <Button render={<a href={cta.href} />} nativeButton={false} size="sm" className="hidden sm:inline-flex">
              {cta.label}
            </Button>
          ) : null}
        </div>
      </Container>
    </header>
  );
}
