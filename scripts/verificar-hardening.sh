#!/usr/bin/env bash
# Verificação SOMENTE LEITURA do hardening do site em execução. Para o operador (Fábio), na VPS. FALHA FECHADO.
# Uso:
#   scripts/verificar-hardening.sh container <nome-ou-id-do-container>
#   scripts/verificar-hardening.sh servico   <nome-do-servico-swarm>
#
# Só chama "docker inspect", "docker service inspect", "docker ps" e lê /proc/1/status do container (via "docker exec ... cat").
# NÃO altera container, serviço, rede, VPS, DNS nem proxy. NÃO imprime variáveis de ambiente, segredos nem logs.
# Regras: consulta que falha ou volta vazia/inconclusiva NUNCA vira PASS (vira FALHA). NoNewPrivs:1 no PID 1 é OBRIGATÓRIO em
# todos os modos: ausente ou 0 reprova. Código de saída 0 só se tudo passou.
set -uo pipefail

MODE="${1:-}"
TARGET="${2:-}"
[ -n "$MODE" ] && [ -n "$TARGET" ] || { echo "uso: $0 container <nome> | servico <nome>" >&2; exit 2; }
case "$MODE" in container | servico) ;; *) echo "modo inválido: $MODE" >&2; exit 2 ;; esac
[[ "$TARGET" =~ ^[A-Za-z0-9][A-Za-z0-9_.-]*$ ]] || { echo "nome inválido" >&2; exit 2; }

FAILS=0
pass() { echo "PASS  - $1"; }
fail() { echo "FALHA - $1"; FAILS=$((FAILS + 1)); }
info() { echo "info  - $1"; }
finish() {
  echo
  if [ "$FAILS" -gt 0 ]; then echo "$FAILS controle(s) falharam. NÃO expor o site ao público até corrigir ou decidir (ATLAS e Fábio)."; exit 1; fi
  echo "Todos os controles obrigatórios passaram."; exit 0
}
has() { [[ "$1" == *"$2"* ]]; }
INCONCLUSIVO="__INCONCLUSIVO__"
# check "descrição" "obtido" "esperado": inconclusivo nunca passa.
check() {
  if [ "$2" = "$INCONCLUSIVO" ]; then fail "$1 (consulta inconclusiva)"
  elif [ "$2" = "$3" ]; then pass "$1"
  else fail "$1 (obtido: '$2', esperado: '$3')"; fi
}

SPEC_PORT_COUNT="" # só no modo serviço
CID="$TARGET"
if [ "$MODE" = servico ]; then
  S="$TARGET"
  docker service inspect "$S" >/dev/null 2>&1 || { fail "serviço '$S' não encontrado ou docker service inspect falhou"; finish; }
  fmt() { docker service inspect "$S" --format "$1" 2>/dev/null || echo "$INCONCLUSIVO"; }
  check "serviço: usuário" "$(fmt '{{.Spec.TaskTemplate.ContainerSpec.User}}')" "node"
  check "serviço: sistema de arquivos somente leitura" "$(fmt '{{.Spec.TaskTemplate.ContainerSpec.ReadOnly}}')" "true"
  drop="$(fmt '{{.Spec.TaskTemplate.ContainerSpec.CapabilityDrop}}')"
  if [ "$drop" != "$INCONCLUSIVO" ] && has "$drop" "ALL"; then pass "serviço: cap-drop ALL"; else fail "serviço: cap-drop ALL (obtido: '$drop')"; fi
  check "serviço: sem cap-add" "$(fmt '{{.Spec.TaskTemplate.ContainerSpec.CapabilityAdd}}')" "[]"
  # Portas publicadas (malha de roteamento do Swarm): precisa ser 0 nas duas visões. "<no value>" também é inconclusivo.
  check "serviço: sem portas publicadas (Endpoint.Spec.Ports)" "$(fmt '{{len .Spec.EndpointSpec.Ports}}')" "0"
  check "serviço: sem portas ativas (Endpoint.Ports)" "$(fmt '{{len .Endpoint.Ports}}')" "0"
  mounts="$(fmt '{{range .Spec.TaskTemplate.ContainerSpec.Mounts}}{{.Type}}:{{.Target}}:{{if .TmpfsOptions}}{{.TmpfsOptions.SizeBytes}}{{else}}0{{end}} {{end}}')"
  if [ "$mounts" = "$INCONCLUSIVO" ]; then fail "serviço: mounts (consulta inconclusiva)"; else
    info "serviço: mounts = ${mounts:-nenhum}"
    other="$(tr ' ' '\n' <<<"$mounts" | grep -v '^$' | grep -vE '^tmpfs:(/tmp|/app/\.next/cache):[0-9]+$' || true)"
    if [ -z "$other" ]; then pass "serviço: só tmpfs em /tmp e /app/.next/cache (sem bind, volume nem socket do Docker)"; else fail "serviço: mounts inesperados: $other"; fi
    nosize="$(tr ' ' '\n' <<<"$mounts" | grep -E '^tmpfs:.*:0$' || true)"
    if [ -z "$nosize" ]; then pass "serviço: todo tmpfs tem limite de tamanho"; else fail "serviço: tmpfs sem limite de tamanho (use tmpfs-size): $nosize"; fi
  fi
  img="$(fmt '{{.Spec.TaskTemplate.ContainerSpec.Image}}')"
  if [[ "$img" =~ @sha256:[0-9a-f]{64}$ ]]; then pass "serviço: imagem fixada pelo digest"; else fail "serviço: imagem NÃO está fixada pelo digest (obtido: '${img%%@*}')"; fi
  # Container da tarefa em execução NESTE nó (o que realmente está rodando).
  CID="$(docker ps --filter "label=com.docker.swarm.service.name=$S" --format '{{.ID}}' 2>/dev/null | head -1)"
  [ -n "$CID" ] || { fail "nenhuma tarefa em execução deste serviço neste nó (rode no nó que executa o serviço)"; finish; }
  info "tarefa verificada: container $CID"
fi

docker inspect "$CID" >/dev/null 2>&1 || { fail "contêiner '$CID' não encontrado ou docker inspect falhou"; finish; }
cfmt() { docker inspect "$CID" --format "$1" 2>/dev/null || echo "$INCONCLUSIVO"; }
user="$(cfmt '{{.Config.User}}')"
if [ "$user" = "node" ] || [ "$user" = "1000" ] || [ "$user" = "1000:1000" ]; then pass "usuário do processo: $user"; else fail "usuário do processo (obtido: '$user'; esperado node ou 1000)"; fi
check "sistema de arquivos somente leitura" "$(cfmt '{{.HostConfig.ReadonlyRootfs}}')" "true"
capdrop="$(cfmt '{{.HostConfig.CapDrop}}')"
if [ "$capdrop" != "$INCONCLUSIVO" ] && has "$capdrop" "ALL"; then pass "cap-drop ALL"; else fail "cap-drop ALL (obtido: '$capdrop')"; fi
check "sem cap-add" "$(cfmt '{{.HostConfig.CapAdd}}')" "[]"
check "não privilegiado" "$(cfmt '{{.HostConfig.Privileged}}')" "false"
pb="$(cfmt '{{json .HostConfig.PortBindings}}')"
if [ "$pb" = "{}" ] || [ "$pb" = "null" ]; then pass "sem portas publicadas no container"; else fail "portas publicadas no container (obtido: '$pb')"; fi
mts="$(cfmt '{{range .Mounts}}{{.Type}}:{{.Destination}} {{end}}')"
if [ "$mts" = "$INCONCLUSIVO" ]; then fail "mounts do container (consulta inconclusiva)"; else
  info "mounts do container = ${mts:-nenhum}"
  bad="$(tr ' ' '\n' <<<"$mts" | grep -v '^$' | grep -vE '^tmpfs:(/tmp|/app/\.next/cache)$' || true)"
  if [ -z "$bad" ]; then pass "mounts: nada além de tmpfs em /tmp e /app/.next/cache"; else fail "mounts inesperados: $bad"; fi
  if has "$mts" "docker.sock"; then fail "socket do Docker montado"; else pass "sem socket do Docker"; fi
fi
tm="$(cfmt '{{json .HostConfig.Tmpfs}}')"
if [ "$tm" = "$INCONCLUSIVO" ]; then fail "tmpfs do container (consulta inconclusiva)"; else
  info "tmpfs do container = $tm"
  badtm="$(grep -oE '"/[^"]*"' <<<"$tm" | grep -vE '^"(/tmp|/app/\.next/cache)"$' || true)"
  if [ -z "$badtm" ]; then pass "tmpfs: só /tmp e /app/.next/cache (ou nenhum)"; else fail "tmpfs inesperado: $badtm"; fi
  # Em "docker run --tmpfs" as opções aparecem em HostConfig.Tmpfs: sem "size=" o tmpfs não tem limite próprio (só o de memória).
  if [ "$MODE" = container ] && [ "$tm" != "null" ] && [ "$tm" != "{}" ]; then
    nosize="$(grep -oE '"/[^"]*":"[^"]*"' <<<"$tm" | grep -v 'size=' || true)"
    if [ -z "$nosize" ]; then pass "tmpfs: todo tmpfs tem size="; else fail "tmpfs sem limite de tamanho (use size=): $nosize"; fi
  fi
fi
img="$(cfmt '{{.Config.Image}}')"
if [[ "$img" =~ @sha256:[0-9a-f]{64}$ ]]; then pass "imagem do contêiner fixada pelo digest"; else fail "imagem do contêiner NÃO está fixada pelo digest (obtido: '${img%%@*}')"; fi

# Estado real do PID 1 (leitura de /proc; não executa nada do site). Sem leitura = FALHA, nunca PASS.
status="$(docker exec "$CID" cat /proc/1/status 2>/dev/null || true)"
if ! grep -qE '^Uid:' <<<"$status"; then
  fail "não foi possível ler /proc/1/status do contêiner (CapEff, CapBnd, NoNewPrivs e uid ficam NÃO VERIFICADOS)"
else
  field() { grep -E "^$1:" <<<"$status" | tr -d '[:space:]'; }
  check "PID 1: capacidades efetivas vazias" "$(field CapEff)" "CapEff:0000000000000000"
  check "PID 1: conjunto limite de capacidades vazio" "$(field CapBnd)" "CapBnd:0000000000000000"
  # OBRIGATÓRIO: ausente ou 0 reprova. A condição das exceções EXC-001 a EXC-012 inclui o no-new-privileges efetivo.
  nnp="$(field NoNewPrivs)"
  if [ "$nnp" = "NoNewPrivs:1" ]; then pass "PID 1: NoNewPrivs:1 (obrigatório)"; else fail "PID 1: NoNewPrivs obrigatório (obtido: '${nnp:-ausente}', esperado: NoNewPrivs:1)"; fi
  check "PID 1: uid" "$(grep -E '^Uid:' <<<"$status" | awk '{print $2}')" "1000"
fi
info "imagem (ID) = $(cfmt '{{.Image}}') (comparar com o ID de identidade.txt do artefato aprovado)"

finish
