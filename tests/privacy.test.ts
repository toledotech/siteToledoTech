import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Lê o arquivo de textos como texto: ele usa aliases e imports sem extensão que o node --test não resolve.
const source = readFileSync(new URL("../src/i18n/messages/pt-BR.ts", import.meta.url), "utf8");
const text = source.slice(source.indexOf("  privacy: {"), source.indexOf("  notFound: {"));

test("a política cita a retenção aprovada e os direitos do titular", () => {
  assert.match(text, /12 meses/);
  assert.match(text, /ANPD/);
  assert.match(text, /art\. 7º, V/);
});

test("a política não promete o que o site não faz", () => {
  assert.doesNotMatch(text, /certificad|100%|totalmente seguro|sem riscos/i);
  assert.doesNotMatch(text, /cookies? de análise|google analytics|pixel/i);
});

test("a política segue a diretriz aprovada e evita a expressão absoluta", () => {
  assert.doesNotMatch(text, /vendemos|cedemos/i);
  assert.match(text, /não comercializ/);
  assert.match(text, /compartilhamento necessário/);
  assert.match(text, /publicidade não solicitada/);
  assert.match(text, /possibilidade de não consentir/);
});

test("a política identifica o responsável e mantém o aviso de homologação", () => {
  assert.match(text, /30\.005\.066\/0001-35/);
  assert.match(text, /previewNotice: "Homologação/);
  assert.equal((text.match(/title: "/g) ?? []).length, 10);
});
