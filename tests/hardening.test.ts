import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Testes de configuração (leitura de texto) do hardening: Dockerfile, teste de fumaça e script de verificação do operador.
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const dockerfile = read("Dockerfile");
const smoke = read("scripts/smoke-container.sh");
const verify = read("scripts/verificar-hardening.sh").replace(/^\s*#.*$/gm, "");

test("a imagem final remove os bits setuid/setgid e roda como node", () => {
  assert.match(dockerfile, /find \/ -xdev -type f -perm \/6000 -exec chmod a-s \{\} \+/);
  // A remoção vem antes do USER e na mesma camada que remove o npm (nenhuma camada posterior os recria).
  assert.ok(dockerfile.indexOf("-perm /6000") < dockerfile.indexOf("USER node"));
  assert.match(dockerfile, /^USER node$/m);
});

test("a imagem inicia o node por setpriv --no-new-privs (NoNewPrivs independe do runtime)", () => {
  assert.match(dockerfile, /^CMD \["setpriv", "--no-new-privs", "node", "server\.js"\]$/m);
  assert.doesNotMatch(dockerfile, /apt-get|apk add|install /);
  assert.match(smoke, /sem --security-opt: PID 1 com NoNewPrivs:1 pela própria imagem/);
});

test("o script trata NoNewPrivs:1 como obrigatório e falha fechado em consulta inconclusiva", () => {
  assert.match(verify, /NoNewPrivs obrigatório/);
  assert.doesNotMatch(verify, /info "PID 1: \$nnp/);
  assert.doesNotMatch(verify, /info "no-new-privileges NÃO definido/);
  assert.match(verify, /INCONCLUSIVO=/);
  assert.match(verify, /não foi possível ler \/proc\/1\/status/);
  assert.match(verify, /\^Uid:/);
  assert.match(verify, /fixada pelo digest/);
  assert.match(verify, /tmpfs sem limite de tamanho|todo tmpfs tem limite de tamanho/);
});

test("o teste de fumaça confere capacidades, no_new_privs, setuid e o executável do PID 1", () => {
  assert.match(smoke, /CapEff:0000000000000000/);
  assert.match(smoke, /CapBnd:0000000000000000/);
  assert.match(smoke, /NoNewPrivs:1/);
  assert.match(smoke, /-perm \/6000/);
  assert.match(smoke, /readlink \/proc\/1\/exe/);
  assert.match(smoke, /--read-only [^\n]*\n[^\n]*--cap-drop ALL --security-opt no-new-privileges/);
});

test("o script de verificação do operador é somente leitura", () => {
  // Só estes subcomandos do Docker são aceitos; qualquer outro (run, rm, stop, update, exec de outro comando) reprova.
  const calls = [...verify.matchAll(/docker (\S+)(?: (\S+))?/g)].map((m) => `${m[1]}${m[1] === "service" ? ` ${m[2]}` : ""}`);
  assert.ok(calls.length > 0);
  for (const call of new Set(calls)) assert.match(call, /^(inspect|ps|service inspect|exec)$/);
  const execs = verify.match(/docker exec [^\n]+/g) ?? [];
  for (const line of execs) assert.match(line, /docker exec "\$CID" cat \/proc\/1\/status/);
  assert.doesNotMatch(verify, /\brm\b|\bkill\b|\bstop\b|\bsystemctl\b|\biptables\b|\bcurl\b|\bwget\b|printenv|\benv\b|\.Config\.Env|docker logs/);
});

test("o script recusa nomes inválidos e exige o hardening essencial", () => {
  assert.match(verify, /\^\[A-Za-z0-9\]\[A-Za-z0-9_\.-\]\*\$/);
  for (const needle of ["ReadonlyRootfs", "CapDrop", "Privileged", "PortBindings", "Endpoint.Spec.Ports", "CapEff", "CapBnd", "docker.sock"]) {
    assert.ok(verify.includes(needle), needle);
  }
});

test("a publicação de produção usa o modo de fumaça de produção, e o padrão do script continua sendo o da homologação", () => {
  const publish = read("scripts/publish-image.sh");
  assert.match(publish, /"\$\{SMOKE_MODE:-homologacao\}" "\$\{SITE_URL_ESPERADA:-\}" "\$\{SMOKE_NOTICES:-visiveis\}"/);
});
