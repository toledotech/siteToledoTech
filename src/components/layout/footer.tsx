import Link from "next/link";

import { getBuildYear } from "@/components/layout/build-year";
import { CopyrightYear } from "@/components/layout/copyright-year";
import { Logo } from "@/components/layout/logo";
import { Container } from "@/components/ui/container";
import type { Messages } from "@/i18n/messages";
import { buildWhatsAppUrl, whatsappDisplay } from "@/lib/diagnosis";

export async function Footer({ t }: { t: Messages }) {
  const linkClass = "inline-block rounded-sm py-1 text-sm text-muted-foreground transition-colors hover:text-foreground hover:underline";

  const year = await getBuildYear();

  return (
    <footer className="surface-dark border-t border-border">
      <Container className="flex flex-col gap-10 py-12">
        <div className="flex flex-col justify-between gap-8 md:flex-row">
          <div className="flex max-w-sm flex-col items-start gap-3">
            <Logo />
            <p className="text-sm text-muted-foreground">{t.footer.tagline}</p>
            <a href={buildWhatsAppUrl()} target="_blank" rel="noopener noreferrer" className={linkClass}>
              WhatsApp {whatsappDisplay}
            </a>
          </div>
          <nav aria-label={t.ui.footerNav}>
            <ul className="grid grid-cols-2 gap-x-10 gap-y-2">
              {t.nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/privacidade" className={linkClass}>
                  {t.footer.privacy}
                </Link>
              </li>
            </ul>
          </nav>
        </div>
        <div className="flex flex-col gap-1 border-t border-border pt-6 text-xs text-muted-foreground">
          <p>
            © <CopyrightYear fallback={year} /> {t.footer.rights}
          </p>
          <p>{t.footer.legal}</p>
        </div>
      </Container>
    </footer>
  );
}
