# Privacidade: levantamento técnico para a versão de produção

Levantamento de **fatos** para a revisão final da política (`src/i18n/messages/pt-BR.ts`, seção `privacy`). Nada aqui altera o texto
publicado: as propostas abaixo dependem de aprovação de Fábio e, nos pontos jurídicos, da assessoria. Data do levantamento: 30/12/2026,
sobre a `main` em `f931127`. Sem logs brutos, sem segredos, sem acesso à VPS.

## 1. Fatos verificados no código e na imagem (reproduzíveis)

| Fato | Como foi verificado | Compatível com o texto atual? |
|---|---|---|
| O site não grava o que a pessoa digita; o formulário monta o texto no navegador e abre `https://wa.me/<número>` | leitura de `src/lib/diagnosis.ts` e dos formulários; não há rota de API, Server Action nem banco | Sim |
| Nenhum recurso de terceiros é carregado: sem scripts, fontes, imagens, mapas, análise ou pixel | busca por URLs no código e no build (`.next/static`, `.next/server/app`): só `www.toledotech.com.br` (canonical/sitemap) e `wa.me` (link do WhatsApp); CSP com `default-src 'self'`, `font-src 'self'`, `connect-src 'self'` | Sim |
| As fontes (Geist) são servidas pelo próprio site | `next/font/google` baixa no build e serve de `/_next/static/media/*.woff2`; a CSP não permite outro host de fontes | Sim |
| O site não define cookies, nem `localStorage`/`sessionStorage` | `Set-Cookie` ausente em `/`, `/privacidade`, `/contato` e `/portfolio/docvelium` (imagem de produção); nenhuma ocorrência de `document.cookie`, `localStorage` ou `sessionStorage` em `src/` | Sim (o texto nega só cookies de publicidade e análise; pode afirmar mais, ver 3) |
| O botão de e-mail usa `mailto:` e o de WhatsApp usa `wa.me`: o site não vê o conteúdo enviado | leitura do código | Sim |
| O site não tem login, conta de usuário nem área restrita | estrutura das rotas | Sim |
| Cabeçalhos: CSP restritiva, HSTS, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` sem câmera, microfone e localização | smoke de produção | Sim |

## 2. Fatos que dependem do operador ou da assessoria (NÃO verificados; não inventados)

| # | Fato necessário | Quem confirma | Por que importa |
|---|---|---|---|
| P1 | **Logs de acesso do proxy (Traefik/EasyPanel) e do Docker**: registram IP, user-agent e URL? Por quanto tempo ficam? Quem acessa? Há rotação? | Fábio (operador) | O texto diz que "o serviço de hospedagem pode registrar dados técnicos de acesso". A retenção real precisa constar ou ser descrita como "pelo prazo necessário à segurança" |
| P2 | **Cloudflare à frente do site**: hoje `toledotech.com.br` e `www` respondem por IPs da Cloudflare (proxy ligado, observado por consulta DNS pública em 30/12/2026). **Recomendação do ATLAS: manter o proxy existente, condicionado a TLS seguro (Full strict)**; confirmação final de Fábio | Fábio | Se ligado, a Cloudflare processa o IP e a requisição de todos os visitantes e deve constar entre os fornecedores. Se for "somente DNS", não |
| P3 | **CONFIRMADO (30/12/2026, ATLAS/Fábio):** o canal de privacidade (`legalEntity.privacyEmail`, em `src/config/site.ts`) é uma conta Gmail, ou seja, o provedor é o Google | Fábio | Quem escreve por e-mail passa pelo Google; o texto só cita o WhatsApp (Meta) como serviço de terceiros |
| P4 | **CONFIRMADO (30/12/2026, ATLAS/Fábio):** a hospedagem é a VPS própria na HostGator | Fábio | Nome do fornecedor de hospedagem e país de processamento, se a política for citá-los |
| P5 | **Base legal dos contatos feitos em nome de empresas** | Assessoria jurídica | O texto atual diz que "avaliamos a base legal aplicável a cada caso"; a revisão jurídica aprova ou troca |
| P6 | **CONFIRMADO e documentado (30/12/2026, ATLAS/Fábio):** procedimento interno de descarte e de resposta a incidentes | Fábio e assessoria | O texto promete eliminar ou anonimizar ao fim do prazo e comunicar incidentes; precisa existir de fato |
| P7 | **Data de vigência e versão** | Fábio | A linha "Versão em homologação, de 19 de dezembro de 2026" é conteúdo fixo e **não some** com a chave de avisos |

Situação em 30/12/2026 (parecer do ATLAS): **P3, P4 e P6 confirmados**; **P1 (logs e retenção), P5 (base legal B2B, validação jurídica) e P7 (vigência real) seguem pendentes**.
A data de vigência **não é inventada**: o texto final só entra com a data real definida por Fábio.

## 3. Ajustes de texto propostos (NÃO aplicados)

Aplicar só depois de P1 e P5 a P7 resolvidos (P2 a P4 já tratados) e da validação editorial/jurídica. Cada item é uma troca pontual em `pt-BR.ts`; o teste
`tests/privacy.test.ts` precisa acompanhar (contagem de seções e frases exigidas).

1. **Dados técnicos**: trocar "O serviço de hospedagem pode registrar dados técnicos de acesso, como endereço IP e navegador, para funcionamento e segurança." por uma frase que cite também, **se P2 for sim**, o serviço de rede e proteção (Cloudflare), e informe o prazo de P1.
2. **Com quem compartilhamos**: acrescentar o provedor de e-mail (P3) e, se P2 for sim, a Cloudflare, mantendo "não comercializa".
3. **Cookies**: afirmar apenas o que é verdadeiro e verificável: "O site não define cookies." (fato da seção 1). Hoje o texto só nega cookies de publicidade e ferramentas de análise.
4. **Versão e vigência**: substituir a linha de homologação por "Versão de `<data>`. Vigente a partir de `<data de publicação>`." (P7).
5. **Chave de avisos x linha de versão (dois controles distintos):** `NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE` esconde só os avisos "Homologação:"; a linha "Versão em homologação…" é texto fixo e só some por edição aprovada (item 4). O fluxo de publicação de produção **exige os dois** e a liberação de Fábio em `security/liberacao-producao.json` (hoje bloqueada). Teste: `tests/release-controls.test.ts`.
6. **Aviso de revisão (`previewNotice`)**: já some com `NEXT_PUBLIC_SITE_HIDE_HOMOLOGATION_NOTICE=true` (entrada `ocultar_avisos` do fluxo de produção). Ele lista as pendências (hospedagem e fornecedores, situação cadastral, base legal, descarte e incidentes): **só esconder quando todas estiverem resolvidas**.
7. **Situação cadastral da empresa**: o cartão CNPJ usado é de 18/09/2025; conferir a situação atual antes de publicar (Fábio).

## 4. O que NÃO muda

Identidade do responsável, canal de pedidos, prazos de retenção aprovados (12 meses), direitos do titular e a frase "não comercializa". Sem
novos dados coletados: o site continua sem gravar o formulário (persistir leads exige missão própria).
