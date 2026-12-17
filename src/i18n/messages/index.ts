import { notFound } from "next/navigation";

import { defaultLocale, isPublishedLocale, type PublishedLocale } from "@/i18n/config";

import ptBR from "./pt-BR";

export type Messages = typeof ptBR;

const messages: Record<PublishedLocale, Messages> = {
  "pt-BR": ptBR,
};

export function getMessages(locale: string = defaultLocale): Messages {
  if (!isPublishedLocale(locale)) {
    notFound();
  }

  return messages[locale];
}
