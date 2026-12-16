import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";

import "../globals.css";
import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { siteConfig } from "@/config/site";
import { publishedLocales } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: { default: `${siteConfig.name} — ${siteConfig.slogan}`, template: `%s | ${siteConfig.name}` },
  description: "Inteligência artificial, automação e sistemas personalizados para resolver problemas reais de empresas.",
  robots: siteConfig.indexable ? { index: true, follow: true } : { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#071530" };

export function generateStaticParams() {
  return publishedLocales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  const t = getMessages(locale);

  return (
    <html lang={t.locale} data-scroll-behavior="smooth" className={geist.variable}>
      <body>
        <a href="#conteudo" className="sr-only rounded-md bg-action-primary px-4 py-3 text-sm font-semibold text-on-action-primary focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50">
          {t.ui.skipLink}
        </a>
        <Header nav={t.nav} cta={t.cta} ui={t.ui} />
        <main id="conteudo" tabIndex={-1}>
          {children}
        </main>
        <Footer t={t} />
      </body>
    </html>
  );
}
