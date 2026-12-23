#!/usr/bin/env bash
# Teste local (sem registro e sem credenciais) da identidade usada em scripts/publish-image.sh.
# Uso: scripts/test-image-identity.sh <imagem>
# Prova duas coisas: a identidade é estável (mesma imagem, mesma identidade, também depois de salvar e carregar) e muda quando
# SÓ a configuração muda (camadas idênticas, comportamento diferente). Cria e remove imagens temporárias derivadas.
set -euo pipefail

BASE="${1:?uso: $0 <imagem>}"
HERE="$(dirname "$0")"
TMP="$(mktemp -d)"
# No Git Bash do Windows o Docker precisa do caminho no formato do Windows.
TMPD="$(cygpath -m "$TMP" 2>/dev/null || echo "$TMP")"
TAGS=()
cleanup() { for t in "${TAGS[@]:-}"; do [ -n "$t" ] && docker rmi -f "$t" >/dev/null 2>&1 || true; done; rm -rf "$TMP"; }
trap cleanup EXIT

FAILS=0
ok() { echo "ok   - $1"; }
fail() { echo "FALHA - $1"; FAILS=$((FAILS + 1)); }

identity() { bash "$HERE/publish-image.sh" fingerprint "$1"; }
layers() { docker image inspect --format '{{json .RootFS.Layers}}' "$1" | sha256sum | cut -d' ' -f1; }

BASE_ID="$(identity "$BASE")"
BASE_LAYERS="$(layers "$BASE")"

# Estabilidade: reetiquetar e salvar/carregar não muda a identidade.
docker tag "$BASE" tt-identidade:copia && TAGS+=(tt-identidade:copia)
[ "$(identity tt-identidade:copia)" = "$BASE_ID" ] && ok "reetiquetar mantém a identidade" || fail "reetiquetar mudou a identidade"
docker save --output "$TMPD/i.tar" tt-identidade:copia
docker rmi tt-identidade:copia >/dev/null
docker load --input "$TMPD/i.tar" >/dev/null
[ "$(identity tt-identidade:copia)" = "$BASE_ID" ] && ok "salvar e carregar mantém a identidade" || fail "salvar e carregar mudou a identidade"

# Camadas iguais, configuração diferente: a identidade TEM que mudar.
variant() {
  local name="$1" instr="$2" tag="tt-identidade:$1"
  printf 'FROM %s\n%s\n' "$BASE" "$instr" | docker build --quiet --tag "$tag" - >/dev/null
  TAGS+=("$tag")
  if [ "$(layers "$tag")" != "$BASE_LAYERS" ]; then fail "$name: o teste não é conclusivo (as camadas mudaram)"; return; fi
  if [ "$(identity "$tag")" != "$BASE_ID" ]; then ok "$name: camadas idênticas, identidade diferente"; else fail "$name: camadas idênticas e a identidade NÃO mudou"; fi
}
variant env 'ENV TT_TESTE=1'
variant cmd 'CMD ["node","-e","0"]'
variant entrypoint 'ENTRYPOINT ["node"]'
variant user 'USER root'
variant healthcheck 'HEALTHCHECK NONE'
variant label 'LABEL tt.teste=1'
variant porta 'EXPOSE 4000'
# WORKDIR fica de fora: no build ele sempre cria uma camada, então não isola uma mudança só de configuração.

if [ "$FAILS" -gt 0 ]; then echo; echo "$FAILS verificação(ões) falharam."; exit 1; fi
echo; echo "Todas as verificações passaram."
