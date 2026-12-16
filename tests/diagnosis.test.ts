import assert from "node:assert/strict";
import { test } from "node:test";

import { buildDiagnosisMessage, buildWhatsAppUrl, limits, validateDiagnosis } from "../src/lib/diagnosis.ts";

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
  assert.match(buildDiagnosisMessage(valid, interestLabel, "DOCVELIUM"), /\nProjeto: DOCVELIUM\n/);
  assert.doesNotMatch(buildDiagnosisMessage(valid, interestLabel), /Projeto:/);
});
