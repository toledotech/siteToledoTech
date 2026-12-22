#!/usr/bin/env bash
# Publica no registro a imagem JÁ construída e testada, e confere o artefato efetivamente publicado, por digest.
# Uso:
#   scripts/publish-image.sh fingerprint <imagem>
#   scripts/publish-image.sh publish <imagem-local> <repositorio> <tag> <impressao-esperada> [porta]
#
# "Impressão" = SHA-256 da lista de camadas (diff IDs) da imagem. Ela não muda com a compressão nem com o manifesto,
# então prova que o conteúdo publicado é o mesmo que foi testado, mesmo que o digest local difira do digest do registro.
# O login no registro é feito antes, pelo workflow. Este script não cria tokens nem mexe em visibilidade de pacotes.
set -euo pipefail

fingerprint() { docker image inspect --format '{{json .RootFS.Layers}}' "$1" | sha256sum | cut -d' ' -f1; }

publish() {
  local local_image="${1:?imagem local}" repo="${2:?repositório}" tag="${3:?tag}" expected="${4:?impressão esperada}" port="${5:-3997}"
  [[ "$expected" =~ ^[0-9a-f]{64}$ ]] || { echo "impressão esperada inválida" >&2; exit 2; }
  [[ "$tag" =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]] || { echo "tag inválida" >&2; exit 2; }

  local before
  before="$(fingerprint "$local_image")"
  [ "$before" = "$expected" ] || { echo "FALHA: a imagem local mudou desde o teste (impressão $before, esperada $expected)" >&2; exit 1; }

  docker tag "$local_image" "$repo:$tag"
  local out
  out="$(docker push "$repo:$tag" 2>&1)" || { echo "$out" >&2; echo "FALHA: o push não foi concluído" >&2; exit 1; }
  echo "$out"
  local digests
  digests="$(grep -oE 'digest: sha256:[0-9a-f]{64}' <<<"$out" | sort -u || true)"
  [ "$(wc -l <<<"$digests")" -eq 1 ] && [ -n "$digests" ] || { echo "FALHA: não foi possível identificar um único digest na saída do push" >&2; exit 1; }
  local digest="${digests#digest: }"

  # Descarta as cópias locais e baixa do registro SOMENTE pelo digest: é o artefato que a VPS vai receber.
  docker rmi "$repo:$tag" "$local_image" >/dev/null 2>&1 || true
  docker pull "$repo@$digest"

  local after os arch
  after="$(fingerprint "$repo@$digest")"
  [ "$after" = "$expected" ] || { echo "FALHA: o conteúdo baixado por digest difere do testado (impressão $after, esperada $expected)" >&2; exit 1; }
  os="$(docker image inspect --format '{{.Os}}' "$repo@$digest")"
  arch="$(docker image inspect --format '{{.Architecture}}' "$repo@$digest")"
  [ "$os/$arch" = "linux/amd64" ] || { echo "FALHA: plataforma $os/$arch (esperada linux/amd64)" >&2; exit 1; }

  bash "$(dirname "$0")/smoke-container.sh" "$repo@$digest" "$port" homologacao

  echo "DIGEST=$digest"
  echo "IMPRESSAO=$after"
  echo "PLATAFORMA=$os/$arch"
}

case "${1:-}" in
  fingerprint) fingerprint "${2:?imagem}" ;;
  publish) shift; publish "$@" ;;
  *) echo "uso: $0 fingerprint <imagem> | publish <local> <repo> <tag> <impressão> [porta]" >&2; exit 2 ;;
esac
