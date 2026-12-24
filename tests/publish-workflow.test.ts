import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Testes de configuração do workflow manual de publicação. Leitura de texto: não executam o workflow nem consultam o GitHub.
const workflow = readFileSync(new URL("../.github/workflows/publicar-homologacao.yml", import.meta.url), "utf8");
const marker = "\n  publicar:\n";
const split = workflow.indexOf(marker);
const buildJob = workflow.slice(0, split);
const publishJob = workflow.slice(split);

test("o workflow tem os dois jobs esperados", () => {
  assert.ok(split > 0);
  assert.match(workflow, /\n {2}construir:\n/);
});

test("só refs/heads/main é aceito, nos dois jobs", () => {
  const refs = workflow.match(/refs\/heads\/[A-Za-z0-9_/-]+/g) ?? [];
  assert.ok(refs.length >= 2);
  assert.deepEqual([...new Set(refs)], ["refs/heads/main"]);
  assert.match(buildJob, /refs\/heads\/main\) ;;/);
  assert.match(publishJob, /refs\/heads\/main\) ;;/);
  assert.doesNotMatch(workflow, /feat\/site-004-mvp/);
});

test("a checagem de ref no job de construir vale também sem publicar", () => {
  const guard = buildJob.indexOf("refs/heads/main) ;;");
  const onlyWhenPublishing = buildJob.indexOf('if [ "$PUBLICAR" = "true" ]');
  assert.ok(guard > 0 && onlyWhenPublishing > guard);
});

test("só o job de publicar declara o environment homologacao", () => {
  assert.match(publishJob, /\n {4}environment: homologacao\n/);
  assert.doesNotMatch(buildJob, /environment:/);
  assert.equal((workflow.match(/^\s*environment:/gm) ?? []).length, 1);
});

test("escrita em pacotes só no job de publicar, e sem permissões por padrão", () => {
  assert.match(workflow, /^permissions: \{\}$/m);
  assert.doesNotMatch(buildJob, /packages: write/);
  assert.match(publishJob, /packages: write/);
});

test("o fluxo continua só manual e sem publicar por padrão", () => {
  const triggers = workflow.slice(workflow.indexOf("\non:\n"), workflow.indexOf("\npermissions:"));
  assert.match(triggers, /^ {2}workflow_dispatch:/m);
  assert.deepEqual(triggers.match(/^ {2}[a-z_]+:/gm), ["  workflow_dispatch:"]);
  assert.match(workflow, /publicar:\n {8}description:[^\n]*\n {8}type: boolean\n {8}default: false/);
});
