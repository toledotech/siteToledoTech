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

const marker = "\n  publicar:\n";
const split = production.indexOf(marker);
const buildJob = production.slice(0, split);
const publishJob = production.slice(split);

test("o job de construir não publica: sem escrita em pacotes, sem login em registro, sem environment, sem push", () => {
  assert.ok(split > 0);
  assert.match(production, /^permissions: \{\}$/m);
  assert.match(buildJob, /permissions:\n {6}contents: read\n/);
  assert.doesNotMatch(buildJob, /packages: write|id-token|contents: write/);
  assert.doesNotMatch(buildJob, /^\s*environment:/m);
  assert.doesNotMatch(buildJob, /docker login|ghcr\.io|docker push|secrets\./);
  assert.doesNotMatch(production, /push: true/);
  assert.match(buildJob, /push: false/);
});

test("a publicação é só manual, desligada por padrão, exige o commit revisado e só roda na main", () => {
  assert.match(production, /publicar:\n {8}description:[^\n]*\n {8}type: boolean\n {8}default: false/);
  assert.match(production, /ocultar_avisos:\n {8}description:[^\n]*\n {8}type: boolean\n {8}default: false/);
  assert.match(publishJob, /if: \$\{\{ inputs\.publicar \}\}/);
  assert.match(buildJob, /\[ "\$REVISADO" != "\$SHA" \]/);
  assert.match(publishJob, /\[ "\$REVISADO" != "\$SHA" \]/);
  assert.match(publishJob, /refs\/heads\/main\) ;;/);
  // A checagem de ref do job de construir vale também sem publicar.
  assert.ok(buildJob.indexOf("refs/heads/main) ;;") < buildJob.indexOf('if [ "$PUBLICAR" = "true" ]'));
});

test("só o job de publicar declara o environment producao e escreve em pacotes", () => {
  assert.match(publishJob, /\n {4}environment: producao\n/);
  assert.equal((production.match(/^\s*environment:/gm) ?? []).length, 1);
  assert.match(publishJob, /packages: write/);
  assert.doesNotMatch(buildJob, /environment:|packages: write/);
});

test("o job de publicar usa o arquivo escaneado desta execução, confere o hash e nunca reconstrói", () => {
  assert.match(publishJob, /name: imagem-producao-aprovada/);
  assert.match(publishJob, /sha256sum --check imagem-producao\.tar\.sha256/);
  assert.match(publishJob, /docker load --input imagem-producao\.tar/);
  assert.match(publishJob, /needs: construir/);
  assert.doesNotMatch(publishJob, /build-push-action|docker build|docker buildx|setup-buildx|no-cache/);
  // Quarentena primeiro, tag final só depois da conferência; tags de produção distintas das de homologação.
  assert.match(publishJob, /publish-image\.sh publish toledotech-site:producao "\$repo" "quarentena-prod-\$COMMIT" "prod-\$COMMIT" "\$IDENTIDADE"/);
  assert.match(publishJob, /SMOKE_MODE: producao/);
  assert.doesNotMatch(publishJob, /--force|docker push/);
});

test("a imagem de produção usa a URL canônica e libera buscadores; os avisos só somem com decisão explícita", () => {
  assert.match(production, /SITE_URL: https:\/\/www\.toledotech\.com\.br\n/);
  assert.match(production, /NEXT_PUBLIC_SITE_URL=\$\{\{ env\.SITE_URL \}\}/);
  assert.match(production, /NEXT_PUBLIC_SITE_INDEXABLE=true/);
  assert.match(production, /HIDE_HOMOLOGATION_NOTICE=\$\{\{ inputs\.ocultar_avisos && 'true' \|\| '' \}\}/);
  assert.match(production, /AVISOS: \$\{\{ inputs\.ocultar_avisos && 'ocultos' \|\| 'visiveis' \}\}/);
  assert.match(production, /smoke-container\.sh toledotech-site:producao \d+ producao "\$SITE_URL" "\$AVISOS"/);
  // O CI de PR e a homologação nunca escondem os avisos.
  assert.doesNotMatch(ci, /HIDE_HOMOLOGATION_NOTICE/);
  assert.doesNotMatch(homologation, /HIDE_HOMOLOGATION_NOTICE/);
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
  // O veredito é do gate (lê o JSON); o código de saída do Trivy não decide e nenhum passo absorve erro.
  assert.doesNotMatch(scanAction, /inputs\.bloquear == 'true' && '1'/);
  assert.match(scanAction, /node "\$raiz\/scripts\/verificar-trivy\.mjs" "\$PASTA\/trivy-completo\.json" "\$id" "\$BLOQUEAR"/);
  assert.match(scanAction, /set -euo pipefail/);
  assert.doesNotMatch(scanAction, /\|\| true|continue-on-error|^\s*exit 0\b|\bexit 0$/m);
  assert.doesNotMatch(scanAction, /trivyignores|ignore-policy|skip-dirs|skip-files/);
  const uses = scanAction.match(/uses: [^\n]+/g) ?? [];
  assert.ok(uses.length >= 2);
  for (const line of uses) assert.match(line, /@[0-9a-f]{40} # v\d+\.\d+\.\d+$/);
  assert.match(scanAction, /version: v\d+\.\d+\.\d+\n/);
  assert.doesNotMatch(scanAction, /version: latest/);
});

test("o relatório bruto é sempre guardado, sem arquivo o passo falha, e o tar aprovado é guardado com hash", () => {
  assert.match(production, /name: relatorio-vulnerabilidades-producao\n(?:.*\n){2}\s+if-no-files-found: error/);
  assert.match(production, /name: imagem-producao-aprovada/);
  assert.match(production, /sha256sum imagem-producao\.tar > imagem-producao\.tar\.sha256/);
  // O guardar do tar vem depois do gate (só roda se o gate aprovou) e nunca há rebuild para publicar.
  assert.ok(production.indexOf("imagem-producao-aprovada") > production.indexOf("escanear-imagem"));
  assert.doesNotMatch(production, /if-no-files-found: warn/);
  assert.doesNotMatch(ci, /if-no-files-found: warn/);
});

test("nenhum caminho desliga o bloqueio: produção passa true literal e o gate recusa qualquer outro valor", () => {
  assert.equal((production.match(/bloquear: "[^"]*"/g) ?? []).length, 1);
  assert.match(production, /bloquear: "true"/);
  assert.match(scanAction, /BLOQUEAR: \$\{\{ inputs\.bloquear \}\}/);
  assert.match(scanAction, /default: "true"/);
});

test("o comentário do fluxo não trata os avisos visuais como proteção de conteúdo", () => {
  const raw = read(".github/workflows/publicar-producao.yml");
  assert.match(raw, /avisos de homologação NÃO são controle de acesso/);
  assert.doesNotMatch(raw, /quem protege o conteúdo/);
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
  assert.match(dockerfile, /CMD \["setpriv", "--no-new-privs", "node", "server\.js"\]/);
});

test("o gate recebe as exceções, a base do Trivy, o package-lock e o digest da base; não há ignore-unfixed global", () => {
  assert.match(scanAction, /--trivy-versao "\$PASTA\/trivy-versao\.json" --package-lock "\$raiz\/package-lock\.json"/);
  assert.match(scanAction, /--base-digest "\$base" --excecoes "\$raiz\/\$EXCECOES"/);
  assert.match(scanAction, /default: security\/trivy-excecoes\.json/);
  assert.match(scanAction, /"\$bin" version --format json/);
  assert.match(scanAction, /\^ARG NODE_IMAGE=/);
  assert.doesNotMatch(scanAction, /ignore-unfixed: "true"/);
  // A produção usa o arquivo padrão: nenhum workflow troca o arquivo de exceções nem filtra o relatório bruto.
  assert.doesNotMatch(production, /excecoes:/);
  assert.doesNotMatch(ci, /excecoes:/);
});

test("o job de publicar confere o environment e a liberação ANTES de baixar o arquivo, entrar no registro ou enviar", () => {
  const env = publishJob.indexOf("verificar-environment.mjs producao");
  const lib = publishJob.indexOf("verificar-liberacao.mjs");
  const dl = publishJob.indexOf("download-artifact");
  const login = publishJob.indexOf("docker login");
  const push = publishJob.indexOf("publish-image.sh publish");
  assert.ok(env > 0 && lib > env && dl > lib && login > dl && push > login);
  // A conferência usa a API do GitHub e falha com qualquer erro de rede ou permissão (curl -f, set -e).
  assert.match(publishJob, /curl -fsS /);
  assert.match(publishJob, /environments\/producao"/);
  assert.match(publishJob, /deployment-branch-policies/);
});

test("o job de construir aplica a liberação de conteúdo antes do build quando for publicar", () => {
  const lib = buildJob.indexOf("verificar-liberacao.mjs");
  assert.ok(lib > 0 && lib < buildJob.indexOf("docker/build-push-action"));
  assert.match(buildJob, /if: \$\{\{ inputs\.publicar \}\}\n {8}env:\n {10}OCULTAR/);
});
