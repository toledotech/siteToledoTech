import type { Metadata } from "next";
import { notFound } from "next/navigation";

import "../globals.css";
import { isLocale, locales } from "@/i18n/config";

export const metadata: Metadata = {
  title: {
    default: "ToledoTech",
    template: "%s | ToledoTech",
  },
  description: "ToledoTech Digital Hub",
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
