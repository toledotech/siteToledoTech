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

test("o repositório sai bloqueado: nada foi aprovado por Fábio, mesmo com a versão da política já revisada", () => {
  const arquivo = JSON.parse(readFileSync(new URL("../security/liberacao-producao.json", import.meta.url), "utf8"));
  const texto = readFileSync(new URL("../src/i18n/messages/pt-BR.ts", import.meta.url), "utf8");
  assert.equal(arquivo.politicaPrivacidade.aprovada, false);
  assert.equal(arquivo.conteudo.aprovada, false);
  assert.equal(arquivo.politicaPrivacidade.aprovadoPor, null);
  assert.equal(arquivo.conteudo.aprovadoPor, null);
  const r = lib(arquivo, texto, "true", hoje);
  assert.equal(r.ok, false);
  assert.ok(r.erros.some((e) => e.startsWith("politicaPrivacidade")));
  assert.ok(r.erros.some((e) => e.startsWith("conteudo")));
  // A linha de versão deixou de ser a de homologação, então o único bloqueio restante é a liberação de Fábio.
  assert.ok(!r.erros.some((e) => /linha de versão/.test(e)));
  // Sem esconder os avisos, também reprova.
  assert.equal(lib({ versao: 1, politicaPrivacidade: aprovado, conteudo: aprovado }, texto, "false", hoje).ok, false);
});
