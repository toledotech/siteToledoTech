"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const browserYear = () => new Date().getFullYear();

/** No navegador vale o relógio de quem visita; sem JavaScript, o valor do servidor. */
export function CopyrightYear({ fallback }: { fallback: number }) {
  return useSyncExternalStore(subscribe, browserYear, () => fallback);
}
