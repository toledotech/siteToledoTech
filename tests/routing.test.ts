import assert from "node:assert/strict";
import { test } from "node:test";

import { resolveRoute } from "../src/lib/routing.ts";

test("URL sem prefixo é reescrita para pt-BR", () => {
  assert.deepEqual(resolveRoute("/"), { type: "rewrite", pathname: "/pt-BR" });
  assert.deepEqual(resolveRoute("/sobre"), { type: "rewrite", pathname: "/pt-BR/sobre" });
});

test("prefixo pt-BR redireciona para a URL canônica", () => {
  assert.deepEqual(resolveRoute("/pt-BR"), { type: "redirect", pathname: "/", permanent: true });
  assert.deepEqual(resolveRoute("/pt-BR/contato"), { type: "redirect", pathname: "/contato", permanent: true });
});

test("idioma ainda não publicado redireciona sem ser permanente", () => {
  assert.deepEqual(resolveRoute("/en"), { type: "redirect", pathname: "/", permanent: false });
  assert.deepEqual(resolveRoute("/en/sobre"), { type: "redirect", pathname: "/sobre", permanent: false });
});

test("um caminho que só começa parecido com o idioma não é cortado", () => {
  assert.deepEqual(resolveRoute("/energia"), { type: "rewrite", pathname: "/pt-BR/energia" });
});

test("redirecionamento nunca aponta para outro domínio", () => {
  assert.deepEqual(resolveRoute("/en//exemplo.com"), { type: "redirect", pathname: "/exemplo.com", permanent: false });
});

test("projeto inexistente cai na página 404", () => {
  assert.deepEqual(resolveRoute("/portfolio/nexor"), { type: "rewrite", pathname: "/pt-BR/nao-encontrado/portfolio/nexor" });
  assert.deepEqual(resolveRoute("/portfolio/docvelium"), { type: "rewrite", pathname: "/pt-BR/portfolio/docvelium" });
});
