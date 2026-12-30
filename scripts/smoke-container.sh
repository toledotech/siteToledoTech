#!/usr/bin/env bash
# Teste de fumaça da imagem Docker do site. Uso: scripts/smoke-container.sh <imagem> [porta] [homologacao|producao] [url-publica] [visiveis|ocultos]
# Sobe o container com restrições parecidas com as da produção (somente leitura, sem privilégios extras,
# memória e CPU limitadas; o cache de imagens do Next fica em tmpfs), confere cabeçalhos, redirecionamentos, 404, imagens e usuário, e remove o container.
# O terceiro argumento diz qual imagem está sendo testada e muda só a verificação de buscadores:
#   homologacao (padrão): imagem sem NEXT_PUBLIC_SITE_INDEXABLE=true; o teste exige o bloqueio (noindex e Disallow: /).
#   producao: imagem construída com NEXT_PUBLIC_SITE_INDEXABLE=true; o teste exige o oposto (sem noindex, robots libera e aponta o sitemap).
# O quarto argumento (opcional) é a URL pública esperada, sem barra final (ex.: https://homolog.toledotech.com.br). Quando dado,
# confere que o canonical da página inicial e TODAS as URLs do sitemap usam esse endereço e nenhum outro (as NEXT_PUBLIC_* entram no build).
# O quinto argumento (opcional, padrão "visiveis") diz se os avisos de homologação ("Homologação: ...") devem aparecer em /portfolio e /privacidade.
# Os avisos são independentes da indexação: a imagem de produção ainda os mostra até haver decisão explícita de escondê-los.
# As duas imagens são artefatos diferentes (as variáveis NEXT_PUBLIC_* entram no build) e precisam ser testadas separadamente.
set -euo pipefail

IMAGE="${1:?uso: $0 <imagem> [porta]}"
PORT="${2:-3999}"
MODE="${3:-homologacao}"
URL_BASE="${4:-}"
NOTICES="${5:-visiveis}"
case "$NOTICES" in visiveis | ocultos) ;; *) echo "avisos inválidos: '$NOTICES' (use visiveis ou ocultos)" >&2; exit 2 ;; esac
if [ -n "$URL_BASE" ] && [[ ! "$URL_BASE" =~ ^https://[a-z0-9.-]+$ ]]; then echo "url pública inválida: '$URL_BASE' (use https://dominio, sem barra final)" >&2; exit 2; fi
case "$MODE" in homologacao | producao) ;; *) echo "modo inválido: '$MODE' (use homologacao ou producao)" >&2; exit 2 ;; esac
NAME="toledotech-smoke-$$"
BASE="http://127.0.0.1:${PORT}"
FAILS=0

cleanup() { docker rm -f "$NAME" "${NAME}-sem-opcao" >/dev/null 2>&1 || true; }
trap cleanup EXIT

ok() { echo "ok   - $1"; }
fail() { echo "FALHA - $1"; FAILS=$((FAILS + 1)); }

# check "descrição" "valor obtido" "valor esperado"
check() { if [ "$2" = "$3" ]; then ok "$1"; else fail "$1 (obtido: '$2', esperado: '$3')"; fi; }
# contains "descrição" "texto" "trecho"
contains() { local text="${2,,}" needle="${3,,}"; if [[ "$text" == *"$needle"* ]]; then ok "$1"; else fail "$1 (não encontrado: '$3')"; fi; }

code() { curl -s -o /dev/null -w '%{http_code}' "$@" || true; }
# Valor do primeiro cabeçalho com o nome dado (vazio se não existir).
header() {
  local all line
  all="$(curl -s -o /dev/null -D - "$1" || true)"
  while IFS= read -r line; do
    line="${line%$'\r'}"
    if [[ "${line,,}" == "${2,,}:"* ]]; then echo "${line#*:}" | sed 's/^ *//'; return 0; fi
  done <<<"$all"
  return 0
}

docker run -d --name "$NAME" \
  --read-only --tmpfs /tmp --tmpfs /app/.next/cache:uid=1000,gid=1000 \
  --cap-drop ALL --security-opt no-new-privileges \
  --memory 512m --cpus 1 \
  -p "127.0.0.1:${PORT}:3000" "$IMAGE" >/dev/null

for _ in $(seq 1 40); do
  [ "$(code "$BASE/" || true)" = "200" ] && break
  sleep 1
done

check "página inicial responde 200" "$(code "$BASE/")" "200"

HOME_HEADERS="$(curl -s -o /dev/null -D - "$BASE/" || true)"
contains "CSP presente" "$HOME_HEADERS" "content-security-policy:"
contains "HSTS presente" "$HOME_HEADERS" "strict-transport-security:"
contains "X-Frame-Options presente" "$HOME_HEADERS" "x-frame-options: DENY"
contains "nosniff presente" "$HOME_HEADERS" "x-content-type-options: nosniff"
contains "Referrer-Policy presente" "$HOME_HEADERS" "referrer-policy:"
contains "Permissions-Policy presente" "$HOME_HEADERS" "permissions-policy:"
if [[ "${HOME_HEADERS,,}" == *"x-powered-by"* ]]; then fail "X-Powered-By não deve existir"; else ok "sem X-Powered-By"; fi

HOME_HTML="$(curl -s "$BASE/" || true)"
ROBOTS="$(curl -s "$BASE/robots.txt" || true)"
if [ "$MODE" = "homologacao" ]; then
  contains "homologação bloqueia buscadores (meta)" "$HOME_HTML" "noindex"
  contains "robots.txt bloqueia tudo" "$ROBOTS" "Disallow: /"
else
  if [[ "${HOME_HTML,,}" == *noindex* ]]; then fail "produção não pode ter noindex"; else ok "produção sem noindex"; fi
  if [[ "${ROBOTS,,}" == *disallow:* ]]; then fail "produção não pode ter Disallow no robots.txt"; else ok "robots.txt de produção sem Disallow"; fi
  contains "robots.txt de produção libera o site" "$ROBOTS" "Allow: /"
  contains "robots.txt de produção aponta o sitemap" "$ROBOTS" "Sitemap: https://"
fi

if [ -n "$URL_BASE" ]; then
  SITEMAP="$(curl -s "$BASE/sitemap.xml" || true)"
  CANONICAL="$(grep -oiE '<link[^>]*rel="canonical"[^>]*>' <<<"$HOME_HTML" | head -1 || true)"
  CANON_HREF="$(grep -oE 'href="[^"]*"' <<<"$CANONICAL" | head -1 | sed 's/^href="//; s/"$//' || true)"
  if [ "$CANON_HREF" = "$URL_BASE" ] || [ "$CANON_HREF" = "$URL_BASE/" ]; then ok "canonical da página inicial usa $URL_BASE"; else fail "canonical da página inicial (obtido: '$CANON_HREF', esperado: '$URL_BASE')"; fi
  LOCS="$(grep -oE '<loc>[^<]*</loc>' <<<"$SITEMAP" || true)"
  TOTAL="$(grep -c . <<<"$LOCS" || true)"
  OWN="$(grep -c "^<loc>$URL_BASE/" <<<"$LOCS" || true)"
  if [ "${TOTAL:-0}" -ge 1 ] && [ "$TOTAL" = "$OWN" ]; then ok "sitemap: todas as $TOTAL URLs usam $URL_BASE"; else fail "sitemap: $OWN de ${TOTAL:-0} URLs usam $URL_BASE"; fi
fi

for path in /solucoes /sobre /portfolio /contato /privacidade /portfolio/docvelium /portfolio/tgestchurch /portfolio/toledo-terraplanagem /sitemap.xml; do
  check "GET $path" "$(code "$BASE$path")" "200"
done

for path in /portfolio /privacidade; do
  PAGE="$(curl -s "$BASE$path" || true)"
  if [ "$NOTICES" = "visiveis" ]; then
    contains "aviso de homologação visível em $path" "$PAGE" "Homologação:"
  elif [[ "$PAGE" == *"Homologação:"* ]]; then
    fail "aviso de homologação não deveria aparecer em $path"
  else
    ok "sem aviso de homologação em $path"
  fi
done

check "projeto inexistente responde 404" "$(code "$BASE/portfolio/nao-existe")" "404"
check "rota inexistente responde 404" "$(code "$BASE/nao-existe")" "404"
check "URL antiga /galeria redireciona de forma permanente (308)" "$(code "$BASE/galeria")" "308"
check "URL antiga /galeria aponta para /portfolio" "$(header "$BASE/galeria" location)" "/portfolio"
check "prefixo /pt-BR redireciona 308" "$(code "$BASE/pt-BR/sobre")" "308"
check "prefixo /pt-BR aponta para /sobre" "$(header "$BASE/pt-BR/sobre" location)" "/sobre"

LOC="$(header "$BASE//evil.com/" location)"
if [[ "${LOC,,}" == *"evil.com"* && "$LOC" != /[!/]* ]]; then fail "redirecionamento não pode apontar para outro domínio (location: $LOC)"; else ok "barras repetidas não levam a outro domínio"; fi

IMG_URL="/_next/image?url=%2Fbrand%2Ftoledotech_horizontal_escuro_1600.png&w=256&q=75"
check "otimizador de imagens responde 200" "$(code "$BASE$IMG_URL")" "200"
contains "otimizador devolve imagem" "$(header "$BASE$IMG_URL" content-type)" "image/"

check "processo roda sem privilégios (uid)" "$(docker exec "$NAME" id -u)" "1000"
# Hardening efetivo do processo principal (PID 1): sem capacidades e sem escalonamento de privilégios.
check "PID 1 sem capacidades efetivas" "$(docker exec "$NAME" sh -c 'grep ^CapEff /proc/1/status | tr -d "[:space:]"')" "CapEff:0000000000000000"
check "PID 1 sem capacidades no conjunto limite" "$(docker exec "$NAME" sh -c 'grep ^CapBnd /proc/1/status | tr -d "[:space:]"')" "CapBnd:0000000000000000"
check "PID 1 com no-new-privileges" "$(docker exec "$NAME" sh -c 'grep ^NoNewPrivs /proc/1/status | tr -d "[:space:]"')" "NoNewPrivs:1"
check "imagem sem arquivos setuid/setgid" "$(docker exec "$NAME" find / -xdev -type f -perm /6000 2>/dev/null | wc -l | tr -d '[:space:]')" "0"
# Sem a opção do runtime (como num serviço Swarm), o no_new_privs vem do próprio comando de inicialização da imagem (setpriv).
NAME2="${NAME}-sem-opcao"
docker run -d --name "$NAME2" --read-only --tmpfs /tmp --tmpfs /app/.next/cache:uid=1000,gid=1000 --cap-drop ALL \
  --memory 512m --cpus 1 "$IMAGE" >/dev/null
for _ in $(seq 1 20); do docker exec "$NAME2" cat /proc/1/status >/dev/null 2>&1 && break; sleep 1; done
check "sem --security-opt: PID 1 com NoNewPrivs:1 pela própria imagem" "$(docker exec "$NAME2" sh -c 'grep ^NoNewPrivs /proc/1/status | tr -d "[:space:]"')" "NoNewPrivs:1"
check "sem --security-opt: PID 1 é o node" "$(docker exec "$NAME2" readlink /proc/1/exe)" "/usr/local/bin/node"
check "sem --security-opt: processo sem privilégios (uid)" "$(docker exec "$NAME2" id -u)" "1000"
docker rm -f "$NAME2" >/dev/null 2>&1 || true
check "PID 1 é o executável do node (o Next troca o título do processo)" "$(docker exec "$NAME" readlink /proc/1/exe)" "/usr/local/bin/node"
for _ in $(seq 1 30); do
  STATUS="$(docker inspect -f '{{.State.Health.Status}}' "$NAME")"
  [ "$STATUS" = "healthy" ] && break
  sleep 2
done
check "healthcheck do container" "$STATUS" "healthy"

LOGS="$(docker logs "$NAME" 2>&1 || true)"
if [[ "${LOGS,,}" == *error* || "${LOGS,,}" == *unhandled* || "$LOGS" == *EROFS* ]]; then fail "erros no log do container"; echo "$LOGS" | tail -20; else ok "log do container sem erros"; fi

echo
if [ "$FAILS" -gt 0 ]; then echo "$FAILS verificação(ões) falharam."; exit 1; fi
echo "Todas as verificações passaram."
