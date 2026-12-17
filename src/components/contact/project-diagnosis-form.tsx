"use client";

import { useSearchParams } from "next/navigation";

import { DiagnosisForm } from "@/components/contact/diagnosis-form";
import { isProjectSlug, projectAssets } from "@/config/projects";
import type { Messages } from "@/i18n/messages";

/** Leva ao formulário o projeto de origem (`?projeto=`), aceitando só os projetos conhecidos. */
export function ProjectDiagnosisForm({ form, projectLabel }: { form: Messages["form"]; projectLabel: string }) {
  const slug = useSearchParams().get("projeto");
  const project = isProjectSlug(slug) ? projectAssets[slug].name : undefined;

  return (
    <>
      {project ? (
        <p className="rounded-md border border-border-strong px-4 py-3 text-sm text-foreground">
          {projectLabel} <strong>{project}</strong>.
        </p>
      ) : null}
      <DiagnosisForm form={form} project={project} />
    </>
  );
}
