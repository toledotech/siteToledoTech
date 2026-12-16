"use client";

import { useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import type { Messages } from "@/i18n/messages";
import {
  buildDiagnosisMessage,
  buildWhatsAppUrl,
  interests,
  isInterest,
  limits,
  validateDiagnosis,
  type DiagnosisError,
  type DiagnosisField,
} from "@/lib/diagnosis";

const subscribe = () => () => {};

/** Antes da hidratação o botão fica desativado: o envio nativo não geraria a mensagem. */
const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);

const controlClass =
  "w-full rounded-md border border-border-strong bg-card px-3 py-3 text-base text-foreground aria-invalid:border-destructive";

export function DiagnosisForm({ form, project }: { form: Messages["form"]; project?: string }) {
  const hydrated = useHydrated();
  const [errors, setErrors] = useState<Partial<Record<DiagnosisField, DiagnosisError>>>({});
  const [url, setUrl] = useState<string>();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const data = new FormData(element);
    const read = (field: DiagnosisField) => String(data.get(field) ?? "");
    const result = validateDiagnosis({ name: read("name"), company: read("company"), interest: read("interest"), challenge: read("challenge") });

    if (!result.ok || !isInterest(result.data.interest)) {
      const found = result.ok ? {} : result.errors;
      setErrors(found);
      setUrl(undefined);
      const first = Object.keys(found)[0];
      if (first) element.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    const target = buildWhatsAppUrl(buildDiagnosisMessage(result.data, form.interests[result.data.interest], project));
    setErrors({});
    setUrl(target);
    window.open(target, "_blank", "noopener,noreferrer");
  }

  const describe = (field: DiagnosisField) => ({
    id: field,
    name: field,
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${field}-error` : undefined,
  });

  const field = (name: DiagnosisField, control: ReactNode) => {
    const error = errors[name];

    return (
      <div className="flex flex-col gap-2">
        <label htmlFor={name} className="text-sm font-semibold text-foreground">
          {form.fields[name]}
        </label>
        {control}
        {error ? (
          <p id={`${name}-error`} className="text-sm font-medium text-destructive">
            {form.errors[name][error]}
          </p>
        ) : null}
      </div>
    );
  };

  return (
    <form noValidate method="post" onSubmit={handleSubmit} onChange={() => setUrl(undefined)} className="flex flex-col gap-5">
      {field("name", <input {...describe("name")} className={controlClass} autoComplete="name" maxLength={limits.name} required />)}
      {field("company", <input {...describe("company")} className={controlClass} autoComplete="organization" maxLength={limits.company} required />)}
      {field(
        "interest",
        <select {...describe("interest")} className={controlClass} defaultValue="" required>
          <option value="" disabled>
            {form.interestPlaceholder}
          </option>
          {interests.map((interest) => (
            <option key={interest} value={interest}>
              {form.interests[interest]}
            </option>
          ))}
        </select>,
      )}
      {field("challenge", <textarea {...describe("challenge")} className={controlClass} rows={5} maxLength={limits.challenge} required />)}

      <p className="text-sm leading-6 text-muted-foreground">{form.notice}</p>
      <Button type="submit" size="lg" disabled={!hydrated}>
        {form.submit}
      </Button>

      <noscript>
        <p className="text-sm text-foreground">
          {form.noScript}{" "}
          <a href={buildWhatsAppUrl()} className="font-semibold underline">
            WhatsApp
          </a>
        </p>
      </noscript>

      <div role="status" className="text-sm text-foreground">
        {url ? (
          <p>
            {form.opened}{" "}
            <a href={url} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline">
              {form.fallback}
            </a>
          </p>
        ) : null}
      </div>
    </form>
  );
}
