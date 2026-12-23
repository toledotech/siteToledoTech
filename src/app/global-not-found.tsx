import type { Metadata } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";

import "./globals.css";
import { buttonVariants } from "@/components/ui/button";
import { getMessages } from "@/i18n/messages";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const t = getMessages();

export const metadata: Metadata = { title: `${t.notFound.title} | ToledoTech`, robots: { index: false } };

export default function GlobalNotFound() {
  return (
    <html lang={t.locale} className={geist.variable}>
      <body>
        <main className="surface-dark flex min-h-screen flex-col items-center justify-center gap-5 px-4 text-center">
          <h1 className="text-3xl font-semibold text-foreground">{t.notFound.title}</h1>
          <p className="max-w-md text-muted-foreground">{t.notFound.description}</p>
          <Link href="/" className={buttonVariants()}>
            {t.notFound.action}
          </Link>
        </main>
      </body>
    </html>
  );
}
