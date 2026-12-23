import assert from "node:assert/strict";
import { test } from "node:test";

import nextConfig from "../next.config.ts";

async function headers() {
  const rules = await nextConfig.headers?.();
  const all = rules?.find((rule) => rule.source === "/:path*")?.headers ?? [];

  return new Map(all.map(({ key, value }) => [key, value]));
}

test("a CSP de produção bloqueia plugins, quadros e destinos externos de formulário", async () => {
  const csp = (await headers()).get("Content-Security-Policy") ?? "";

  for (const directive of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'"]) {
    assert.ok(csp.includes(directive), directive);
  }
  assert.ok(!csp.includes("unsafe-eval"), "sem unsafe-eval fora do desenvolvimento");
  assert.ok(!/(^|; )(script|style)-src[^;]*https?:/.test(csp), "sem origens externas de script ou estilo");
});

test("estilos em elementos não aceitam inline fora do desenvolvimento", async () => {
  const csp = (await headers()).get("Content-Security-Policy") ?? "";

  assert.match(csp, /style-src 'self'(;|$)/);
  assert.match(csp, /style-src-attr 'unsafe-inline'/);
});

test("os cabeçalhos de proteção básicos estão presentes", async () => {
  const found = await headers();

  assert.equal(found.get("X-Content-Type-Options"), "nosniff");
  assert.equal(found.get("X-Frame-Options"), "DENY");
  assert.equal(found.get("Cross-Origin-Opener-Policy"), "same-origin");
  assert.match(found.get("Strict-Transport-Security") ?? "", /max-age=\d{7,}/);
  assert.match(found.get("Referrer-Policy") ?? "", /strict-origin/);
  assert.match(found.get("Permissions-Policy") ?? "", /camera=\(\)/);
});

test("redirecionamentos legados apontam só para caminhos do próprio site", async () => {
  const redirects = (await nextConfig.redirects?.()) ?? [];

  assert.ok(redirects.length > 0);
  for (const { source, destination } of redirects) {
    assert.ok(source.startsWith("/") && destination.startsWith("/") && !destination.startsWith("//"), `${source} -> ${destination}`);
  }
});
