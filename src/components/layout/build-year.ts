import { cacheLife } from "next/cache";

/** Valor de reserva do ano, renovado no servidor sem exigir novo build. */
export async function getBuildYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
