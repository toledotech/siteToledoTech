import type { Locale } from "@/i18n/config";

import en from "./en";
import ptBR from "./pt-BR";

const messages = {
  "pt-BR": ptBR,
  en,
} as const;

export function getMessages(locale: Locale) {
  return messages[locale];
}
