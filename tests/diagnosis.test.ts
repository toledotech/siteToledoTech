import assert from "node:assert/strict";
import { test } from "node:test";

import { boldWhatsApp, buildDiagnosisMessage, buildWhatsAppUrl, limits, validateDiagnosis } from "../src/lib/diagnosis.ts";

const valid = {
  name: "Maria Souza",
  company: "Padaria Central",
  interest: "automation",
  challenge: "Lançamos pedidos à mão em duas planilhas.",
};
const interestLabel = "Automação e integração";

test("aceita um preenchimento válido e apara espaços", () => {
  const result = validateDiagnosis({ ...valid, name: "  Maria Souza  " });

  assert.equal(result.ok, true);
  assert.equal(result.ok && result.data.name, "Maria Souza");
});

test("aponta cada campo vazio ou só com espaços", () => {
  const result = validateDiagnosis({ name: " ", company: "", interest: "", challenge: "  " });

  assert.equal(result.ok, false);
  assert.deepEqual(!result.ok && Object.keys(result.errors), ["name", "company", "interest", "challenge"]);
});

test("recusa interesse fora da lista", () => {
  const result = validateDiagnosis({ ...valid, interest: "outro" });

  assert.equal(!result.ok && result.errors.interest, "required");
});

test("recusa texto acima do limite", () => {
  const result = validateDiagnosis({ ...valid, challenge: "a".repeat(limits.challenge + 1) });

  assert.equal(!result.ok && result.errors.challenge, "tooLong");
});

test("remove caracteres de controle e mantém quebras de linha só no desafio", () => {
  const result = validateDiagnosis({ ...valid, name: "Ana\nLima\u0007", challenge: "linha 1\r\nlinha 2 do desafio" });

  assert.equal(result.ok && result.data.name, "Ana Lima");
  assert.equal(result.ok && result.data.challenge, "linha 1\nlinha 2 do desafio");
});

test("a mensagem traz os quatro campos", () => {
  const message = buildDiagnosisMessage(valid, interestLabel);

  for (const part of [valid.name, valid.company, interestLabel, valid.challenge]) {
    assert.ok(message.includes(part), part);
  }
});

test("a URL aponta para o número oficial e codifica a mensagem", () => {
  const message = "a & b = c?\n#1";
  const url = new URL(buildWhatsAppUrl(message));

  assert.equal(url.origin + url.pathname, "https://wa.me/5562982678004");
  assert.equal(url.searchParams.get("text"), message);
  assert.equal([...url.searchParams.keys()].length, 1);
});

test("inclui o projeto de origem na mensagem só quando informado", () => {
  assert.match(buildDiagnosisMessage(valid, interestLabel, "DOCVELIUM"), /\n\nProjeto: \*DOCVELIUM\*\n\n/);
  assert.doesNotMatch(buildDiagnosisMessage(valid, interestLabel), /Projeto:/);
});

test("a mensagem destaca só os valores, separa os campos com linha em branco e mantém a saudação e os rótulos", () => {
  assert.equal(
    buildDiagnosisMessage(valid, interestLabel),
    [
      "Olá, ToledoTech! Quero solicitar um diagnóstico.",
      "Nome: *Maria Souza*",
      "Empresa: *Padaria Central*",
      "Interesse: *Automação e integração*",
      "Desafio: *Lançamos pedidos à mão em duas planilhas.*",
    ].join("\n\n"),
  );
});

test("o negrito é aplicado linha a linha e ignora linhas vazias e espaços nas pontas", () => {
  assert.equal(boldWhatsApp("  primeira  \n\n   \nsegunda"), "*primeira*\n*segunda*");
});

test("asteriscos digitados pela pessoa não fecham o negrito nem abrem outro", () => {
  const bold = boldWhatsApp("preço *promo* e **dobro**");

  assert.equal(bold.match(/\*/g)?.length, 2);
  assert.ok(bold.startsWith("*") && bold.endsWith("*"));
  assert.ok(bold.includes("\u2217promo\u2217"));
});

test("a mensagem preserva acentos, emoji e quebras de linha na URL", () => {
  const message = buildDiagnosisMessage({ ...valid, challenge: "Atendimento 😀\nsó às 18h *urgente*" }, interestLabel);
  const decoded = new URL(buildWhatsAppUrl(message)).searchParams.get("text");

  assert.equal(decoded, message);
  assert.ok(message.includes("Desafio: *Atendimento 😀*\n*só às 18h \u2217urgente\u2217*"));
});

test("remove controles de direção do texto que escondem ou invertem o conteúdo", () => {
  const result = validateDiagnosis({ ...valid, name: "Ana\u202Etrap", challenge: "ok\u2066 mesmo" });

  assert.equal(result.ok && result.data.name, "Anatrap");
  assert.equal(result.ok && result.data.challenge, "ok mesmo");
});
