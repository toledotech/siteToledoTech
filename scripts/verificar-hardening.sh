#!/usr/bin/env bash
# Verificação SOMENTE LEITURA do hardening do site em execução. Para o operador (Fábio), na VPS.
# Uso:
#   scripts/verificar-hardening.sh container <nome-ou-id-do-container>
#   scripts/verificar-hardening.sh servico   <nome-do-servico-swarm>
#
# Só chama "docker inspect", "docker service inspect", "docker ps" e lê /proc/1/status do container (via "docker exec ... cat").
# NÃO altera container, serviço, rede, VPS, DNS nem proxy. NÃO imprime variáveis de ambiente, segredos nem logs.
# Saída: uma linha PASS/FALHA por controle; código 0 só se tudo passou. "Imagem" é informativa: conferir com identidade.txt.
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
# check "descrição" "obtido" "esperado"
check() { if [ "$2" = "$3" ]; then pass "$1"; else fail "$1 (obtido: '$2', esperado: '$3')"; fi; }
has() { [[ "$1" == *"$2"* ]]; }

CID="$TARGET"
if [ "$MODE" = servico ]; then
  # Configuração do SERVIÇO (Swarm): o que o orquestrador vai aplicar a cada tarefa.
  S="$TARGET"
  fmt() { docker service inspect "$S" --format "$1" 2>/dev/null || echo "?"; }
  check "serviço: usuário" "$(fmt '{{.Spec.TaskTemplate.ContainerSpec.User}}')" "node"
  check "serviço: sistema de arquivos somente leitura" "$(fmt '{{.Spec.TaskTemplate.ContainerSpec.ReadOnly}}')" "true"
  drop="$(fmt '{{.Spec.TaskTemplate.ContainerSpec.CapabilityDrop}}')"
  if has "$drop" "ALL"; then pass "serviço: cap-drop ALL"; else fail "serviço: cap-drop ALL (obtido: '$drop')"; fi
  add="$(fmt '{{.Spec.TaskTemplate.ContainerSpec.CapabilityAdd}}')"
  check "serviço: sem cap-add" "$add" "[]"
  # Portas publicadas no host (Swarm publica pela malha de roteamento, não pelo container): precisa estar vazio.
  check "serviço: sem portas publicadas (Endpoint.Spec.Ports)" "$(fmt '{{len .Spec.EndpointSpec.Ports}}')" "0"
  check "serviço: sem portas ativas (Endpoint.Ports)" "$(fmt '{{len .Endpoint.Ports}}')" "0"
  mounts="$(fmt '{{range .Spec.TaskTemplate.ContainerSpec.Mounts}}{{.Type}}:{{.Target}} {{end}}')"
  info "serviço: mounts = ${mounts:-nenhum}"
  other="$(tr ' ' '\n' <<<"$mounts" | grep -v '^$' | grep -v '^tmpfs:' || true)"
  if [ -z "$other" ]; then pass "serviço: só mounts tmpfs (sem bind, sem volume, sem socket do Docker)"; else fail "serviço: mounts que não são tmpfs: $other"; fi
  info "serviço: imagem = $(fmt '{{.Spec.TaskTemplate.ContainerSpec.Image}}' | sed 's/@sha256:\(.\{12\}\).*/@sha256:\1.../')"
  # Container da tarefa em execução NESTE nó (o que realmente está rodando).
  CID="$(docker ps --filter "label=com.docker.swarm.service.name=$S" --format '{{.ID}}' 2>/dev/null | head -1)"
  [ -n "$CID" ] || { fail "nenhuma tarefa em execução deste serviço neste nó (rode no nó que executa o serviço)"; echo; echo "$FAILS controle(s) falharam."; exit 1; }
  info "tarefa verificada: container $CID"
fi

cfmt() { docker inspect "$CID" --format "$1" 2>/dev/null || echo "?"; }
user="$(cfmt '{{.Config.User}}')"
if [ "$user" = "node" ] || [ "$user" = "1000" ] || [ "$user" = "1000:1000" ]; then pass "usuário do processo: $user"; else fail "usuário do processo (obtido: '$user'; esperado node ou 1000)"; fi
check "sistema de arquivos somente leitura" "$(cfmt '{{.HostConfig.ReadonlyRootfs}}')" "true"
capdrop="$(cfmt '{{.HostConfig.CapDrop}}')"
if has "$capdrop" "ALL"; then pass "cap-drop ALL"; else fail "cap-drop ALL (obtido: '$capdrop')"; fi
check "sem cap-add" "$(cfmt '{{.HostConfig.CapAdd}}')" "[]"
check "não privilegiado" "$(cfmt '{{.HostConfig.Privileged}}')" "false"
secopt="$(cfmt '{{.HostConfig.SecurityOpt}}')"
if has "$secopt" "no-new-privileges"; then pass "no-new-privileges definido no container"; else info "no-new-privileges NÃO definido no container (o Swarm não oferece); conferir o PID 1 abaixo e a imagem sem setuid"; fi
pb="$(cfmt '{{json .HostConfig.PortBindings}}')"
if [ "$pb" = "{}" ] || [ "$pb" = "null" ]; then pass "sem portas publicadas no container"; else fail "portas publicadas no container (obtido: '$pb')"; fi
mts="$(cfmt '{{range .Mounts}}{{.Type}}:{{.Destination}} {{end}}')"
info "mounts do container = ${mts:-nenhum}"
bad="$(tr ' ' '\n' <<<"$mts" | grep -v '^$' | grep -v '^tmpfs:/tmp$' | grep -v '^tmpfs:/app/.next/cache$' || true)"
tm="$(cfmt '{{json .HostConfig.Tmpfs}}')"
info "tmpfs do container = $tm"
badtm="$(grep -oE '"/[^"]*"' <<<"$tm" | grep -vE '^"(/tmp|/app/\.next/cache)"$' || true)"
if [ -z "$badtm" ]; then pass "tmpfs: só /tmp e /app/.next/cache (ou nenhum)"; else fail "tmpfs inesperado: $badtm"; fi
# Em "docker run --tmpfs" o tmpfs aparece em HostConfig.Tmpfs; em serviços Swarm, em Mounts. Os dois são aceitos.
if [ -z "$bad" ]; then pass "mounts: nada além de tmpfs em /tmp e /app/.next/cache"; else fail "mounts inesperados: $bad"; fi
if has "$mts" "docker.sock"; then fail "socket do Docker montado"; else pass "sem socket do Docker"; fi

# Estado real do PID 1 (leitura de /proc; não executa nada do site).
status="$(docker exec "$CID" cat /proc/1/status 2>/dev/null || true)"
field() { grep -E "^$1:" <<<"$status" | tr -d '[:space:]'; }
check "PID 1: capacidades efetivas vazias" "$(field CapEff)" "CapEff:0000000000000000"
check "PID 1: conjunto limite de capacidades vazio" "$(field CapBnd)" "CapBnd:0000000000000000"
nnp="$(field NoNewPrivs)"
if [ "$nnp" = "NoNewPrivs:1" ]; then pass "PID 1: no_new_privs ativo"; else info "PID 1: $nnp (compensado por CapBnd vazio e imagem sem setuid/setgid)"; fi
uid="$(grep -E '^Uid:' <<<"$status" | awk '{print $2}')"
check "PID 1: uid" "$uid" "1000"
info "imagem (ID) = $(cfmt '{{.Image}}') (comparar com o ID de identidade.txt do artefato aprovado)"

echo
if [ "$FAILS" -gt 0 ]; then echo "$FAILS controle(s) falharam. NÃO expor o site ao público até corrigir ou decidir (ATLAS e Fábio)."; exit 1; fi
echo "Todos os controles obrigatórios passaram."
