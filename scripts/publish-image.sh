#!/usr/bin/env bash
# Publica no registro a imagem JÁ construída e testada, em QUARENTENA, e só a promove depois de conferir o artefato
# efetivamente publicado, baixado pelo digest.
# Uso:
#   scripts/publish-image.sh fingerprint <imagem>
#   scripts/publish-image.sh publish <imagem-local> <repositorio> <tag-quarentena> <tag-final> <identidade-esperada> [porta]
#
# Identidade = SHA-256 de campos explícitos da imagem: sistema/arquitetura/variante, camadas (diff IDs) e a configuração
# que muda o comportamento (Cmd, Entrypoint, Env, User, WorkingDir, portas, healthcheck, labels, volumes, sinal de parada,
# shell, onbuild). NÃO é o digest do manifesto: o digest do registro pode diferir do local (compressão, formato), e por isso
# o teste final roda na imagem baixada pelo digest. Limites: não compara o histórico de construção (datas, comandos) nem
# o arquivo de configuração byte a byte. Quando o Docker usa o armazenamento clássico, o ID da imagem (digest da configuração)
# também é comparado; com o armazenamento containerd o ID é outra coisa e só é mostrado.
#
# Estados no registro (nada é apagado automaticamente em nenhum caso):
#   tag-quarentena  → a imagem foi enviada, mas ainda NÃO foi aprovada. Fica assim se qualquer conferência falhar.
#   tag-final       → só é criada depois de TODAS as conferências passarem, apontando para o mesmo digest.
# A existência da imagem no registro, ou do digest, não significa que ela esteja apta: vale o resultado desta execução
# (resumo do workflow) e o registro da missão. Uma imagem reprovada é tratada por pessoa, não por script.
# O login no registro é feito antes, pelo workflow. Este script não cria tokens nem mexe em visibilidade de pacotes.
set -euo pipefail

identity() {
  docker image inspect --format '{{json .Os}}|{{json .Architecture}}|{{json .Variant}}|{{json .RootFS.Layers}}|{{json .Config.Cmd}}|{{json .Config.Entrypoint}}|{{json .Config.Env}}|{{json .Config.User}}|{{json .Config.WorkingDir}}|{{json .Config.ExposedPorts}}|{{json .Config.Healthcheck}}|{{json .Config.Labels}}|{{json .Config.Volumes}}|{{json .Config.StopSignal}}|{{json .Config.Shell}}|{{json .Config.OnBuild}}' "$1" |
    sha256sum | cut -d' ' -f1
}

# "classico" quando o ID da imagem é o digest da configuração; "containerd" quando é o do manifesto.
store_kind() { if docker info --format '{{json .DriverStatus}}' | grep -q 'io.containerd.snapshotter'; then echo containerd; else echo classico; fi; }
image_id() { docker image inspect --format '{{.Id}}' "$1"; }

DIGEST=""
on_exit() {
  local code=$?
  if [ "$code" -ne 0 ] && [ -n "$DIGEST" ]; then
    {
      echo "REPROVADA: a imagem já foi enviada ao registro e permanece como quarentena (nada foi apagado)."
      echo "QUARENTENA_DIGEST=$DIGEST"
      echo "Não implantar este digest. A decisão sobre mantê-lo ou removê-lo é de uma pessoa."
    } >&2
  fi
}

publish() {
  local local_image="${1:?imagem local}" repo="${2:?repositório}" qtag="${3:?tag de quarentena}" ftag="${4:?tag final}" expected="${5:?identidade esperada}" port="${6:-3997}"
  [[ "$expected" =~ ^[0-9a-f]{64}$ ]] || { echo "identidade esperada inválida" >&2; exit 2; }
  local t
  for t in "$qtag" "$ftag"; do
    [[ "$t" =~ ^[A-Za-z0-9_][A-Za-z0-9_.-]{0,127}$ ]] || { echo "tag inválida" >&2; exit 2; }
  done
  [ "$qtag" != "$ftag" ] || { echo "a tag de quarentena e a final precisam ser diferentes" >&2; exit 2; }

  local before kind id_before=""
  before="$(identity "$local_image")"
  [ "$before" = "$expected" ] || { echo "FALHA: a imagem local mudou desde o teste (identidade $before, esperada $expected)" >&2; exit 1; }
  kind="$(store_kind)"
  id_before="$(image_id "$local_image")"
  echo "armazenamento de imagens: $kind; ID local: $id_before"

  trap on_exit EXIT
  docker tag "$local_image" "$repo:$qtag"
  local out digests
  out="$(docker push "$repo:$qtag" 2>&1)" || { echo "$out" >&2; echo "FALHA: o push não foi concluído" >&2; exit 1; }
  echo "$out"
  digests="$(grep -oE 'digest: sha256:[0-9a-f]{64}' <<<"$out" | sort -u || true)"
  [ -n "$digests" ] && [ "$(wc -l <<<"$digests")" -eq 1 ] || { echo "FALHA: não foi possível identificar um único digest na saída do push" >&2; exit 1; }
  DIGEST="${digests#digest: }"
  echo "QUARENTENA_DIGEST=$DIGEST"

  # Descarta as cópias locais e baixa do registro SOMENTE pelo digest: é o artefato que a VPS vai receber.
  docker rmi "$repo:$qtag" "$local_image" >/dev/null 2>&1 || true
  docker pull "$repo@$DIGEST"

  local after id_after os arch
  after="$(identity "$repo@$DIGEST")"
  [ "$after" = "$expected" ] || { echo "FALHA: o conteúdo baixado por digest difere do testado (identidade $after, esperada $expected)" >&2; exit 1; }
  id_after="$(image_id "$repo@$DIGEST")"
  if [ "$kind" = classico ] && [ "$id_after" != "$id_before" ]; then
    echo "FALHA: o ID da imagem baixada ($id_after) difere do testado ($id_before)" >&2
    exit 1
  fi
  os="$(docker image inspect --format '{{.Os}}' "$repo@$DIGEST")"
  arch="$(docker image inspect --format '{{.Architecture}}' "$repo@$DIGEST")"
  [ "$os/$arch" = "linux/amd64" ] || { echo "FALHA: plataforma $os/$arch (esperada linux/amd64)" >&2; exit 1; }

  bash "$(dirname "$0")/smoke-container.sh" "$repo@$DIGEST" "$port" homologacao

  # Tudo conferido: só agora a tag final passa a apontar para o mesmo digest.
  docker tag "$repo@$DIGEST" "$repo:$ftag"
  out="$(docker push "$repo:$ftag" 2>&1)" || { echo "$out" >&2; echo "FALHA: não foi possível criar a tag final" >&2; exit 1; }
  echo "$out"
  [[ "$out" == *"digest: $DIGEST"* ]] || { echo "FALHA: a tag final não aponta para o digest conferido" >&2; exit 1; }

  echo "APROVADA=1"
  echo "DIGEST=$DIGEST"
  echo "IDENTIDADE=$after"
  echo "PLATAFORMA=$os/$arch"
  trap - EXIT
}

case "${1:-}" in
  fingerprint) identity "${2:?imagem}" ;;
  publish) shift; publish "$@" ;;
  *) echo "uso: $0 fingerprint <imagem> | publish <local> <repo> <tag-quarentena> <tag-final> <identidade> [porta]" >&2; exit 2 ;;
esac
