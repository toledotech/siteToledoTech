import Link from "next/link";
import { Suspense } from "react";

import { DiagnosisForm } from "@/components/contact/diagnosis-form";
import { ProjectDiagnosisForm } from "@/components/contact/project-diagnosis-form";
import { PageIntro } from "@/components/sections/page-intro";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getMessages } from "@/i18n/messages";
import { buildWhatsAppUrl, whatsappDisplay } from "@/lib/diagnosis";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("/contato", "Contato", "Solicite um diagnóstico e fale com a ToledoTech pelo WhatsApp, sem cadastro.");

export default async function ContactPage({ params }: PageProps<"/[locale]/contato">) {
  const t = getMessages((await params).locale);

  return (
    <>
      <PageIntro title={t.contact.title} lead={t.contact.lead} />
      <section id="diagnostico" className="surface-light section-space">
        <Container className="grid items-start gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div className="flex flex-col items-start gap-4">
            <p className="text-2xl font-semibold text-foreground">{whatsappDisplay}</p>
            <a href={buildWhatsAppUrl()} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
              {t.contact.directLabel}
            </a>
            <Link href="/privacidade" className="rounded-sm text-sm font-medium text-accent underline">
              {t.footer.privacy}
            </Link>
          </div>
          <div className="surface-white flex flex-col gap-6 rounded-xl border border-border p-6 shadow-card sm:p-8">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">{t.contact.formTitle}</h2>
            <Suspense fallback={<DiagnosisForm form={t.form} />}>
              <ProjectDiagnosisForm form={t.form} projectLabel={t.contact.projectLabel} />
            </Suspense>
          </div>
        </Container>
      </section>
    </>
  );
}
