"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type KeyboardEvent } from "react";

import { Logo } from "@/components/layout/logo";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

type HeaderProps = {
  nav: Messages["nav"];
  cta: Messages["cta"];
  ui: Messages["ui"];
};

export function Header({ nav, cta, ui }: HeaderProps) {
  const [open, setOpen] = useState(false);
  // No servidor o caminho vem com o prefixo interno de idioma; no navegador, sem.
  const pathname = usePathname().replace(/^\/pt-BR(?=\/|$)/, "") || "/";
  const close = () => setOpen(false);

  function closeOnEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Escape" || !open) return;

    close();
    event.currentTarget.querySelector<HTMLButtonElement>("[data-menu-button]")?.focus();
  }

  const links = nav.map((item) => (
    <li key={item.href}>
      <Link
        href={item.href}
        onClick={close}
        aria-current={pathname === item.href ? "page" : undefined}
        className="block rounded-sm px-1 py-3 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:underline aria-[current=page]:decoration-cyan aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8"
      >
        {item.label}
      </Link>
    </li>
  ));

  return (
    <header onKeyDown={closeOnEscape} className="surface-dark sticky top-0 z-40 border-b border-border">
      <Container className="flex min-h-18 items-center justify-between gap-4">
        <Link href="/" onClick={close} className="rounded-sm py-2">
          <Logo provisionalLabel={ui.provisionalLogo} />
        </Link>

        <nav aria-label={ui.primaryNav} className="hidden lg:block">
          <ul className="flex items-center gap-6">{links}</ul>
        </nav>

        <div className="flex items-center gap-3">
          <Link href={cta.href} onClick={close} className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")}>
            {cta.label}
          </Link>
          <button
            type="button"
            data-menu-button
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((value) => !value)}
            className="flex size-11 items-center justify-center rounded-md border border-border-strong lg:hidden"
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            <span className="sr-only">{open ? ui.closeMenu : ui.openMenu}</span>
          </button>
        </div>
      </Container>

      <nav id="mobile-menu" aria-label={ui.primaryNav} hidden={!open} className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-border lg:hidden">
        <Container className="pt-2 pb-5">
          <ul>{links}</ul>
          <Link href={cta.href} onClick={close} className={cn(buttonVariants(), "mt-3 w-full")}>
            {cta.label}
          </Link>
        </Container>
      </nav>
    </header>
  );
}
