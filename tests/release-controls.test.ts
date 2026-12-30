import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
// @ts-expect-error módulo .mjs sem tipos: roda como script no workflow e é importado aqui só para os testes.
import { avaliarEnvironment } from "../scripts/verificar-environment.mjs";
// @ts-expect-error módulo .mjs sem tipos: roda como script no workflow e é importado aqui só para os testes.
import { avaliarLiberacao } from "../scripts/verificar-liberacao.mjs";

type Resultado = { ok: boolean; erros: string[] };
const env = (nome: string, e: unknown, b: unknown) => avaliarEnvironment(nome, e, b) as Resultado;
const lib = (l: unknown, t: string, o: string, agora?: Date) => avaliarLiberacao(l, t, o, agora) as Resultado;

const protegido = {
  name: "producao",
  can_admins_bypass: false,
  protection_rules: [{ type: "required_reviewers", reviewers: [{ type: "User" }] }, { type: "branch_policy" }],
  deployment_branch_policy: { protected_branches: false, custom_branch_policies: true },
};
const soMain = { total_count: 1, branch_policies: [{ name: "main", type: "branch" }] };

test("environment protegido (revisor obrigatório e só main) é aceito", () => {
  assert.deepEqual(env("producao", protegido, soMain), { ok: true, erros: [] });
});

test("environment ausente, malformado ou sem proteção reprova (fail-closed)", () => {
  assert.equal(env("producao", { message: "Not Found", status: "404" }, { message: "Not Found" }).ok, false);
  assert.equal(env("producao", null, soMain).ok, false);
  assert.equal(env("producao", "texto", soMain).ok, false);
  assert.equal(env("producao", { ...protegido, protection_rules: [] }, soMain).ok, false);
  assert.equal(env("producao", { ...protegido, protection_rules: [{ type: "required_reviewers", reviewers: [] }] }, soMain).ok, false);
  assert.equal(env("producao", { name: "producao" }, soMain).ok, false);
  assert.equal(env("outro", protegido, soMain).ok, false);
});

test("administradores não podem contornar a proteção", () => {
  assert.equal(env("producao", { ...protegido, can_admins_bypass: true }, soMain).ok, false);
  const semCampo: Record<string, unknown> = { ...protegido };
  delete semCampo.can_admins_bypass;
  assert.equal(env("producao", semCampo, soMain).ok, false);
});

test("a implantação precisa estar limitada exatamente à main", () => {
  assert.equal(env("producao", { ...protegido, deployment_branch_policy: null }, soMain).ok, false);
  assert.equal(env("producao", { ...protegido, deployment_branch_policy: { protected_branches: true, custom_branch_policies: false } }, soMain).ok, false);
  assert.equal(env("producao", protegido, { branch_policies: [] }).ok, false);
  assert.equal(env("producao", protegido, { branch_policies: [{ name: "*", type: "branch" }] }).ok, false);
  assert.equal(env("producao", protegido, { branch_policies: [{ name: "main" }, { name: "feat/x" }] }).ok, false);
  assert.equal(env("producao", protegido, null).ok, false);
});

const aprovado = { aprovada: true, aprovadoPor: "Fábio", aprovadoEm: "2026-12-31" };
const liberacao = { versao: 1, politicaPrivacidade: aprovado, conteudo: aprovado };
const textoOk = '  privacy: {\n    title: "Política",\n    version: "Versão de 31 de dezembro de 2026.",\n  },\n';
const textoHomolog = '  privacy: {\n    version: "Versão em homologação, de 19 de dezembro de 2026.",\n  },\n';
const hoje = new Date("2026-12-31T12:00:00Z");

test("a liberação só passa com aprovação de Fábio, avisos escondidos e versão sem homologação", () => {
  assert.deepEqual(lib(liberacao, textoOk, "true", hoje), { ok: true, erros: [] });
});

test("cada requisito da liberação reprova sozinho", () => {
  assert.equal(lib(liberacao, textoOk, "false", hoje).ok, false);
  assert.equal(lib(liberacao, textoOk, "", hoje).ok, false);
  assert.equal(lib(liberacao, textoHomolog, "true", hoje).ok, false);
  assert.equal(lib({ ...liberacao, politicaPrivacidade: { ...aprovado, aprovada: false } }, textoOk, "true", hoje).ok, false);
  assert.equal(lib({ ...liberacao, conteudo: { ...aprovado, aprovadoPor: "ATLAS" } }, textoOk, "true", hoje).ok, false);
  assert.equal(lib({ ...liberacao, conteudo: { ...aprovado, aprovadoEm: "2026-02-30" } }, textoOk, "true", hoje).ok, false);
  assert.equal(lib({ ...liberacao, conteudo: { ...aprovado, aprovadoEm: "2027-01-02" } }, textoOk, "true", hoje).ok, false);
  assert.equal(lib({ versao: 2 }, textoOk, "true", hoje).ok, false);
  assert.equal(lib(null, textoOk, "true", hoje).ok, false);
  assert.equal(lib(liberacao, "sem seção de privacidade", "true", hoje).ok, false);
});

test("o repositório registra a aprovação de Fábio de 30/12/2026 e as guardas continuam reprovando o que faltar", () => {
  const arquivo = JSON.parse(readFileSync(new URL("../security/liberacao-producao.json", import.meta.url), "utf8"));
  const texto = readFileSync(new URL("../src/i18n/messages/pt-BR.ts", import.meta.url), "utf8");
  for (const bloco of [arquivo.politicaPrivacidade, arquivo.conteudo]) {
    assert.deepEqual(bloco, { aprovada: true, aprovadoPor: "Fábio", aprovadoEm: "2026-12-30" });
  }
  const dia = new Date("2026-12-30T12:00:00Z");
  assert.deepEqual(lib(arquivo, texto, "true", dia), { ok: true, erros: [] });
  // Sem esconder os avisos, reprova.
  assert.equal(lib(arquivo, texto, "false", dia).ok, false);
  // Antes da data de aprovação (data futura), reprova.
  assert.equal(lib(arquivo, texto, "true", new Date("2026-12-29T12:00:00Z")).ok, false);
  // Cada bloco desligado reprova sozinho, e a guarda não foi afrouxada.
  assert.equal(lib({ ...arquivo, conteudo: { ...arquivo.conteudo, aprovada: false } }, texto, "true", dia).ok, false);
  assert.equal(lib({ ...arquivo, politicaPrivacidade: { ...arquivo.politicaPrivacidade, aprovadoPor: null } }, texto, "true", dia).ok, false);
  // A linha de versão da política não é a de homologação.
  assert.ok(!lib(arquivo, texto, "true", dia).erros.some((e) => /linha de versão/.test(e)));
});
