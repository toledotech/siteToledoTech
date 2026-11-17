import { ArrowUpRight } from "lucide-react";

import { Container } from "@/components/ui/container";

type FooterLink = {
  label: string;
  href: string;
};

type FooterProps = {
  navigation?: FooterLink[];
  legalLinks?: FooterLink[];
  copyright?: string;
};

export function Footer({ navigation = [], legalLinks = [], copyright }: FooterProps) {
  return (
    <footer className="bg-surface-inverse text-on-inverse">
      <Container className="flex flex-col gap-10 py-12">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-end">
          <div className="flex max-w-sm flex-col gap-3">
            <p className="text-display text-2xl font-bold tracking-[-0.03em]">Toledo<span className="text-action-secondary">Tech</span></p>
            <p className="text-sm leading-6 text-on-inverse/70">Tecnologia aplicada para transformar operações e acelerar resultados.</p>
          </div>
          <nav aria-label="Navegação do rodapé" className="flex flex-wrap gap-x-6 gap-y-3">
            {navigation.map((item) => (
              <a key={item.href} href={item.href} className="inline-flex items-center gap-1 text-sm font-medium text-on-inverse/80 transition-colors hover:text-on-inverse">
                {item.label}
                <ArrowUpRight aria-hidden="true" className="size-3" />
              </a>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-3 border-t border-on-inverse/15 pt-6 text-xs text-on-inverse/60 sm:flex-row sm:items-center sm:justify-between">
          <p>{copyright ?? `© ${new Date().getFullYear()} ToledoTech. Todos os direitos reservados.`}</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {legalLinks.map((item) => (
              <a key={item.href} href={item.href} className="transition-colors hover:text-on-inverse">
                {item.label}
              </a>
            ))}
          </div>
        </div>
      </Container>
    </footer>
  );
}
