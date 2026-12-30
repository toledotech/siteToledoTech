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
  assert.match(text, /publicidade não solicitada/);
  assert.match(text, /possibilidade de não consentir/);
});

test("a política identifica o responsável e mantém o aviso de homologação, sem listar pendências já resolvidas", () => {
  assert.match(text, /30\.005\.066\/0001-35/);
  assert.match(text, /previewNotice: "Homologação: ambiente de testes\./);
  assert.doesNotMatch(text, /previewNotice: "[^"]*(aguardam|Ainda dependem|situação cadastral|procedimento interno)/);
  // A promessa de não enviar publicidade aparece uma só vez, sem repetição.
  assert.equal((text.match(/publicidade não solicitada/g) ?? []).length, 1);
  assert.equal((text.match(/title: "/g) ?? []).length, 10);
});

test("a política descreve os fornecedores reais e os registros técnicos sem inventar prazo nem conformidade", () => {
  assert.match(text, /hospedagem da HostGator/);
  assert.match(text, /Cloudflare/);
  assert.match(text, /WhatsApp \(Meta\)/);
  assert.match(text, /Gmail \(Google\)/);
  assert.match(text, /podem tratar dados em outros países/);
  assert.match(text, /rotação por volume de armazenamento/);
  assert.match(text, /conservação por prazo específico/);
  // Fatos não comprovados: nada de prazo em dias para os logs, seis meses, conformidade ou transferência "adequada".
  assert.doesNotMatch(text, /seis meses|6 meses|\d+ dias|em conformidade|conformidade com|nível adequado|país adequado/i);
  // A guarda de logs não se confunde com os 12 meses dos contatos.
  assert.equal((text.match(/12 meses/g) ?? []).length, 1);
});

test("a base dos contatos em nome de empresa é o legítimo interesse, com a avaliação descrita", () => {
  assert.match(text, /em nome de uma empresa[^"]*legítimo interesse \(art\. 7º, IX\)/);
  assert.match(text, /avaliação de necessidade e de respeito aos seus direitos/);
  assert.match(text, /art\. 7º, V/);
});

test("a retenção das mensagens cita WhatsApp e e-mail e preserva a lista aprovada", () => {
  assert.match(text, /pelo WhatsApp ou por e-mail são mantidas apenas enquanto necessárias/);
  assert.match(text, /até 12 meses depois da última interação/);
});

test("a versão da política é a revisada de 30/12/2026, sem data de vigência inventada", () => {
  assert.match(text, /version: "Versão revisada em 30 de dezembro de 2026\. Vigente a partir da sua publicação neste site\."/);
  assert.doesNotMatch(text, /version: "[^"]*homologa/i);
});
