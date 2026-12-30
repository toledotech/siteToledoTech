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
# Estados (nada é apagado automaticamente em nenhum caso). O script imprime SEMPRE uma linha "ESTADO=..." ao terminar:
#   APROVADA            → todas as conferências passaram; tag final criada apontando para o digest conferido.
#   NAO_ENVIADO         → falhou ANTES de qualquer envio; este script não iniciou nenhum push.
#   INCERTO             → um push da tag de quarentena foi iniciado e o resultado não pôde ser confirmado: a imagem PODE estar no
#                         registro. Consultar o registro antes de qualquer decisão; não implantar.
#   QUARENTENA          → a imagem foi enviada (digest conhecido) mas NÃO foi aprovada. Não implantar.
#   TAG_FINAL_POSSIVEL  → falhou depois de iniciar o push da tag final: a tag final PODE existir sem aprovação. Não implantar,
#                         mesmo que a tag final exista; só vale o resultado APROVADA desta execução.
# Se o processo for morto (tempo esgotado, cancelamento forçado), nenhuma linha ESTADO é impressa: tratar como INCERTO.
# Antes de enviar, o script confere se as duas tags já existem no registro e recusa se existirem ou se a consulta for inconclusiva.
# Isso evita sobrescrita acidental, mas NÃO garante imutabilidade: uma tag pode ser criada entre a consulta e o push (a concorrência
# do workflow só serializa execuções do próprio workflow) e o registro não foi configurado para impedir sobrescrita de tags.
# A existência da imagem ou do digest no registro não significa que ela esteja apta. Uma imagem reprovada é tratada por pessoa.
# O login no registro é feito antes, pelo workflow. Este script não cria tokens nem mexe em visibilidade de pacotes.
set -euo pipefail

identity() {
  docker image inspect --format '{{json .Os}}|{{json .Architecture}}|{{json .Variant}}|{{json .RootFS.Layers}}|{{json .Config.Cmd}}|{{json .Config.Entrypoint}}|{{json .Config.Env}}|{{json .Config.User}}|{{json .Config.WorkingDir}}|{{json .Config.ExposedPorts}}|{{json .Config.Healthcheck}}|{{json .Config.Labels}}|{{json .Config.Volumes}}|{{json .Config.StopSignal}}|{{json .Config.Shell}}|{{json .Config.OnBuild}}' "$1" |
    sha256sum | cut -d' ' -f1
}

# "classico" quando o ID da imagem é o digest da configuração; "containerd" quando é o do manifesto.
# Falha de forma explícita se o Docker não responder, em vez de concluir "clássico" por engano.
store_kind() {
  local info
  info="$(docker info --format '{{json .DriverStatus}}')" || { echo "FALHA: não foi possível consultar o Docker (docker info)" >&2; return 1; }
  if [[ "$info" == *io.containerd.snapshotter* ]]; then echo containerd; else echo classico; fi
}
image_id() { docker image inspect --format '{{.Id}}' "$1"; }

# Consulta o registro: 0 = a tag existe; 1 = não existe (resposta explícita de "não encontrada"); 2 = inconclusivo (rede, permissão,
# resposta inesperada). Só 1 libera o envio.
tag_exists() {
  local out
  if out="$(docker manifest inspect "$1" 2>&1)"; then return 0; fi
  if grep -qiE 'no such manifest|manifest unknown|name unknown|not found' <<<"$out"; then return 1; fi
  echo "consulta ao registro inconclusiva para $1: ${out:0:300}" >&2
  return 2
}

DIGEST=""
PUSH_STARTED=0
FINAL_STARTED=0
FINISHED=0
on_exit() {
  local code=$?
  [ "$FINISHED" -eq 1 ] && return 0
  [ "$code" -ne 0 ] || code=1
  {
    if [ "$FINAL_STARTED" -eq 1 ]; then
      echo "REPROVADA: o envio da tag final foi iniciado e não foi confirmado: a tag final PODE existir sem aprovação."
      [ -n "$DIGEST" ] && echo "QUARENTENA_DIGEST=$DIGEST"
      echo "NÃO IMPLANTAR, nem pela tag final nem pelo digest. Consultar o registro; a decisão é de uma pessoa."
      echo "ESTADO=TAG_FINAL_POSSIVEL"
    elif [ -n "$DIGEST" ]; then
      echo "REPROVADA: a imagem já foi enviada ao registro e permanece como quarentena (nada foi apagado)."
      echo "QUARENTENA_DIGEST=$DIGEST"
      echo "Não implantar este digest. A decisão sobre mantê-lo ou removê-lo é de uma pessoa."
      echo "ESTADO=QUARENTENA"
    elif [ "$PUSH_STARTED" -eq 1 ]; then
      echo "REPROVADA, ESTADO INCERTO: o envio da quarentena foi iniciado e não foi confirmado; a imagem PODE estar no registro."
      echo "Consultar o registro antes de qualquer decisão. NÃO IMPLANTAR."
      echo "ESTADO=INCERTO"
    else
      echo "REPROVADA antes de qualquer envio: este script não iniciou nenhum push."
      echo "ESTADO=NAO_ENVIADO"
    fi
  } >&2
  return "$code"
}

publish() {
  local local_image="${1:?imagem local}" repo="${2:?repositório}" qtag="${3:?tag de quarentena}" ftag="${4:?tag final}" expected="${5:?identidade esperada}" port="${6:-3997}"
  trap on_exit EXIT
  trap 'exit 143' TERM INT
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

  # Colisão de tags: recusa se alguma das duas já existir ou se a consulta não for conclusiva. Não é garantia de imutabilidade.
  local rc
  for t in "$qtag" "$ftag"; do
    rc=0; tag_exists "$repo:$t" || rc=$?
    case "$rc" in
      0) echo "FALHA: a tag $t já existe no registro; não será sobrescrita. Uma pessoa decide o que fazer com ela." >&2; exit 1 ;;
      1) echo "tag $t: não existe no registro" ;;
      *) echo "FALHA: não foi possível confirmar que a tag $t está livre; nada foi enviado." >&2; exit 1 ;;
    esac
  done

  docker tag "$local_image" "$repo:$qtag"
  local out digests
  PUSH_STARTED=1
  out="$(docker push "$repo:$qtag" 2>&1)" || { echo "$out" >&2; echo "FALHA: o push não foi concluído; o estado no registro é incerto" >&2; exit 1; }
  echo "$out"
  digests="$(grep -oE 'digest: sha256:[0-9a-f]{64}' <<<"$out" | sort -u || true)"
  [ -n "$digests" ] && [ "$(wc -l <<<"$digests")" -eq 1 ] || { echo "FALHA: não foi possível identificar um único digest na saída do push; o estado no registro é incerto" >&2; exit 1; }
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

  # Modo e avisos do teste de fumaça: o padrão é o da homologação; a produção os define pelo ambiente (SMOKE_MODE, SMOKE_NOTICES).
  bash "$(dirname "$0")/smoke-container.sh" "$repo@$DIGEST" "$port" "${SMOKE_MODE:-homologacao}" "${SITE_URL_ESPERADA:-}" "${SMOKE_NOTICES:-visiveis}"

  # Tudo conferido: só agora a tag final passa a apontar para o mesmo digest.
  docker tag "$repo@$DIGEST" "$repo:$ftag"
  FINAL_STARTED=1
  out="$(docker push "$repo:$ftag" 2>&1)" || { echo "$out" >&2; echo "FALHA: o envio da tag final não foi confirmado; ela PODE existir" >&2; exit 1; }
  echo "$out"
  [[ "$out" == *"digest: $DIGEST"* ]] || { echo "FALHA: a tag final não aponta para o digest conferido; ela existe no registro sem aprovação" >&2; exit 1; }

  FINISHED=1
  echo "APROVADA=1"
  echo "DIGEST=$DIGEST"
  echo "IDENTIDADE=$after"
  echo "PLATAFORMA=$os/$arch"
  echo "ESTADO=APROVADA"
  trap - EXIT
}

case "${1:-}" in
  fingerprint) identity "${2:?imagem}" ;;
  publish) shift; publish "$@" ;;
  *) echo "uso: $0 fingerprint <imagem> | publish <local> <repo> <tag-quarentena> <tag-final> <identidade> [porta]" >&2; exit 2 ;;
esac
