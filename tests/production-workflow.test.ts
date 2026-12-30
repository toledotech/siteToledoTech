import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Testes de configuração do fluxo manual de PRODUÇÃO (construir, testar e escanear, sem publicar) e do escaneamento.
// Leitura de texto: não executam o workflow nem consultam o GitHub.
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
// Comentários explicam as regras e citam nomes proibidos; as verificações valem só para o código.
const withoutComments = (text: string) => text.replace(/^\s*#.*$/gm, "");
const production = withoutComments(read(".github/workflows/publicar-producao.yml"));
const homologation = read(".github/workflows/publicar-homologacao.yml");
const ci = read(".github/workflows/docker-image.yml");
const scanAction = withoutComments(read(".github/actions/escanear-imagem/action.yml"));
const dockerfile = read("Dockerfile");

test("o fluxo de produção é só manual e só roda a partir da main", () => {
  const triggers = production.slice(production.indexOf("\non:\n"), production.indexOf("\npermissions:"));
  assert.deepEqual(triggers.match(/^ {2}[a-z_]+:/gm), ["  workflow_dispatch:"]);
  const refs = production.match(/refs\/heads\/[A-Za-z0-9_/-]+/g) ?? [];
  assert.ok(refs.length >= 1);
  assert.deepEqual([...new Set(refs)], ["refs/heads/main"]);
});

test("o fluxo de produção não publica: sem escrita em pacotes, sem login em registro, sem environment, sem push", () => {
  assert.match(production, /^permissions: \{\}$/m);
  assert.match(production, /permissions:\n {6}contents: read\n/);
  assert.doesNotMatch(production, /packages: write|id-token|contents: write/);
  assert.doesNotMatch(production, /^\s*environment:/m);
  assert.doesNotMatch(production, /docker login|ghcr\.io|docker push|secrets\./);
  assert.doesNotMatch(production, /push: true/);
  assert.match(production, /push: false/);
});

test("a imagem de produção usa a URL canônica e libera buscadores, mas não esconde os avisos de homologação", () => {
  assert.match(production, /SITE_URL: https:\/\/www\.toledotech\.com\.br\n/);
  assert.match(production, /NEXT_PUBLIC_SITE_URL=\$\{\{ env\.SITE_URL \}\}/);
  assert.match(production, /NEXT_PUBLIC_SITE_INDEXABLE=true/);
  assert.doesNotMatch(production, /HIDE_HOMOLOGATION_NOTICE/);
  assert.match(production, /smoke-container\.sh toledotech-site:producao \d+ producao "\$SITE_URL" visiveis/);
});

test("o escaneamento de produção é bloqueante e roda sobre o arquivo da imagem construída", () => {
  assert.match(production, /uses: \.\/\.github\/actions\/escanear-imagem/);
  assert.match(production, /bloquear: "true"/);
  assert.match(production, /docker save --output "\$RUNNER_TEMP\/imagem-producao\.tar" toledotech-site:producao/);
  assert.match(production, /no-cache: true/);
});

test("o escaneamento falha em CRITICAL/HIGH, inclusive sem correção, e usa ação e versão fixas", () => {
  assert.match(scanAction, /severity: CRITICAL,HIGH/);
  assert.match(scanAction, /ignore-unfixed: "false"/);
  assert.match(scanAction, /exit-code: \$\{\{ inputs\.bloquear == 'true' && '1' \|\| '0' \}\}/);
  assert.doesNotMatch(scanAction, /trivyignores|ignore-policy|skip-dirs|skip-files/);
  const uses = scanAction.match(/uses: [^\n]+/g) ?? [];
  assert.ok(uses.length >= 2);
  for (const line of uses) assert.match(line, /@[0-9a-f]{40} # v\d+\.\d+\.\d+$/);
  assert.match(scanAction, /version: v\d+\.\d+\.\d+\n/);
  assert.doesNotMatch(scanAction, /version: latest/);
});

test("resultado ausente do scan não aprova: o resumo trata como reprovado e o relatório é guardado", () => {
  assert.match(scanAction, /RESULTADO AUSENTE/);
  assert.match(production, /name: relatorio-vulnerabilidades-producao/);
});

test("todas as ações dos workflows de imagem estão fixadas pelo SHA do commit", () => {
  for (const file of [production, homologation, ci]) {
    for (const line of file.match(/^\s*- uses: [^\n]+/gm) ?? []) {
      if (line.includes("./.github/actions/")) continue;
      assert.match(line, /@[0-9a-f]{40} # v\d+\.\d+\.\d+$/, line);
    }
  }
});

test("o CI de PR escaneia a imagem de produção só de forma informativa e a homologação não foi alterada para produção", () => {
  assert.match(ci, /rotulo: ci-prod\n {10}bloquear: "false"/);
  assert.doesNotMatch(homologation, /INDEXABLE=true|www\.toledotech\.com\.br|escanear-imagem/);
  assert.match(homologation, /SITE_URL: https:\/\/homolog\.toledotech\.com\.br/);
});

test("o Dockerfile mantém os padrões de homologação: bloqueado para buscadores e sem esconder avisos", () => {
  assert.match(dockerfile, /ARG NEXT_PUBLIC_SITE_INDEXABLE=\n/);
  assert.match(dockerfile, /ARG NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE=\n/);
});

test("a imagem final não carrega npm, corepack nem yarn (dependências deles não são usadas em execução)", () => {
  assert.match(dockerfile, /rm -rf \/usr\/local\/lib\/node_modules[^\n]*\\\n[^\n]*\/opt\/yarn-v\*/);
  assert.match(dockerfile, /CMD \["node", "server\.js"\]/);
});
