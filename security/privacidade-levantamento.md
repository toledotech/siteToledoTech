# Privacidade: levantamento técnico para a versão de produção

Levantamento de **fatos** para a revisão final da política (`src/i18n/messages/pt-BR.ts`, seção `privacy`). Nada aqui altera o texto
publicado: as propostas abaixo dependem de aprovação de Fábio e, nos pontos jurídicos, da assessoria. Data do levantamento: 30/12/2026,
sobre a `main` em `f931127` (atualizado em 30/12/2026 sobre `1324f97`). Sem logs brutos, sem segredos, sem acesso à VPS.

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

## 2. Situação dos itens de fato (30/12/2026)

| # | Item | Situação | Fonte |
|---|---|---|---|
| P1 | Logs de acesso e retenção | **Configuração confirmada pelo operador:** `TRAEFIK_ACCESSLOG=true` (acesso HTTP registrado no Traefik); driver Docker `json-file`; `max-size=10m` e `max-file=3` nos contêineres `site-homolog`, `easypanel` e `easypanel-traefik`. Rotação por **volume** (até cerca de 30 MB por contêiner), **não** prazo em dias. Nenhum destino alternativo apareceu nas consultas, mas isso **não prova** ausência de outras cópias nem a retenção no proxy da Cloudflare. Nenhum conteúdo de log foi lido | evidência do operador registrada pelo ATLAS |
| P2 | Cloudflare | **Decidido por Fábio:** manter o proxy atual de `@` e `www`, condicionado a TLS seguro (Full strict, sem rebaixar). Entra como fornecedor na política | decisão de Fábio |
| P3 | E-mail do canal de privacidade | confirmado: Gmail (Google) | ATLAS/Fábio |
| P4 | Hospedagem | confirmado: VPS própria na HostGator | ATLAS/Fábio |
| P5 | Base legal B2B | **minuta editorial aprovada** (legítimo interesse, art. 7º, IX, com avaliação de necessidade e respeito aos direitos). **Não é parecer jurídico**: a validação jurídica segue pendente | aprovação editorial de Fábio |
| P6 | Descarte e incidentes | confirmado e documentado | ATLAS/Fábio |
| P7 | Versão e vigência | texto aprovado: "Versão revisada em 30 de dezembro de 2026. Vigente a partir da sua publicação neste site." **Nenhuma data de publicação foi inventada**; se for exigida data certa, ela é definida no momento da publicação | aprovação editorial de Fábio |

## 3. Trocas de texto aplicadas neste PR (aprovação editorial de Fábio, 30/12/2026; NÃO é parecer jurídico)

Cinco trocas pontuais em `src/i18n/messages/pt-BR.ts`, exatamente conforme a minuta do ATLAS; seções, canais oficiais, a regra de 12 meses para contatos, os
direitos e o texto de segurança foram preservados:

1. **Base B2B** (seção "Para que usamos e em que base legal"): legítimo interesse (art. 7º, IX) para quem procura em nome de empresa. O parágrafo seguinte sobre publicidade foi mantido (há leve repetição da frase, preservada por fidelidade à minuta).
2. **Retenção:** "As mensagens que você nos envia pelo WhatsApp ou por e-mail são mantidas apenas enquanto necessárias." A lista de 12 meses, contrato e direitos não mudou, e o texto **não** se aplica à retenção de logs.
3. **Compartilhamento:** HostGator, Cloudflare, WhatsApp (Meta) e Gmail (Google), com a ressalva de tratamento em outros países.
4. **Dados técnicos:** registros técnicos de acesso (IP, data e horário, rota, navegador), rotação por volume, obrigação de guarda por prazo específico "deverá ser observada". Sem prazo em dias, sem seis meses, sem afirmar conformidade.
5. **Versão:** "Versão revisada em 30 de dezembro de 2026. Vigente a partir da sua publicação neste site."

**O que continua como estava (de propósito):** o aviso "Homologação:" (`previewNotice`) e a chave que o esconde; Basic Auth e `noindex` da homologação; e `security/liberacao-producao.json` com `aprovada: false`, sem aprovação específica de Fábio. O texto do `previewNotice` ainda lista pendências que já foram confirmadas (hospedagem, fornecedores, descarte); ele **não estava na minuta** e não foi alterado: ajustar na etapa de liberação, junto com a remoção do aviso da variante de produção.

## 4. Termos públicos dos fornecedores e lacunas (consulta de 30/12/2026; NÃO é parecer jurídico nem declaração de conformidade)

Apenas documentos públicos dos fornecedores e a norma da ANPD. Resumos a conferir nas páginas oficiais antes de qualquer afirmação.

| Fornecedor | O que o documento público indica | Lacuna a validar |
|---|---|---|
| WhatsApp (Meta) | Os [Termos de Tratamento de Dados do WhatsApp Business](https://whatsapp.com/legal/business-data-processing-terms?lang=pt_BR) (atualizados em 22/08/2025, segundo a consulta) preveem as cláusulas-padrão brasileiras para dados que uma empresa transfere ao WhatsApp | O uso é pelo link `wa.me`, sem conta Business/API: **confirmar se esses termos se aplicam** ao uso feito pela ToledoTech |
| Google (Gmail) | A página de [frameworks de transferência](https://policies.google.com/privacy/frameworks) cita decisões de adequação, o Data Privacy Framework e cláusulas-padrão "onde exigido"; texto geral do Google, não específico de Gmail | O canal é uma conta Gmail comum: **confirmar quais termos regem** e se há instrumento próprio para transferências sob a LGPD |
| Cloudflare | O [Data Processing Addendum](https://www.cloudflare.com/cloudflare-customer-dpa/) cita as cláusulas-padrão da UE e o adendo do Reino Unido; há uma [página sobre a LGPD](https://www.cloudflare.com/trust-hub/brazil-lgpd/) | A consulta **não encontrou** menção às cláusulas-padrão brasileiras no DPA: **confirmar o mecanismo** de transferência aplicável ao Brasil |
| HostGator | Existe o [adendo para usuários no Brasil](https://www.hostgator.com.br/adendo-usuarios-brasil) e uma [lista de fornecedores](https://www.hostgator.com.br/lista-de-fornecedores); a consulta não trouxe o texto da seção de transferências nem a controladora atual | **Confirmar** a cláusula de transferência internacional e o que se aplica a uma **VPS** (o adendo é de usuários de hospedagem) |
| Norma (ANPD) | A [Resolução CD/ANPD nº 19/2024](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-19-de-23-de-agosto-de-2024) criou as cláusulas-padrão; o prazo de adequação encerrou em 23/08/2025 (fontes secundárias) | A **ToledoTech responde pelo mecanismo** escolhido: confirmar com a assessoria |

**Guarda legal:** a rotação por volume (10 MB x 3) não demonstra, por si, atendimento a eventual obrigação de guarda de registros de acesso (por exemplo, art. 15 do [Marco Civil](https://planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12965.htm), se aplicável). **Não se afirma que o prazo de seis meses seja atendido nem dispensado**; a política usa a redação "quando houver obrigação de conservação por prazo específico, ela deverá ser observada".

## 5. Lista curta de dúvidas materiais (para Fábio e a assessoria; nenhuma bloqueia o PR, todas bloqueiam a exposição pública)

1. **Jurídico:** o legítimo interesse (art. 7º, IX) para contatos em nome de empresas está validado? Existe obrigação de guarda dos registros de acesso (art. 15 do Marco Civil) e como a rotação por volume se encaixa?
2. **Transferências internacionais:** qual mecanismo cobre Cloudflare, HostGator (VPS), Google (Gmail) e WhatsApp (uso por `wa.me`)? A política só diz "podem tratar dados em outros países".
3. **Redação de transparência** aplicável a esses fornecedores: o texto aprovado é suficiente ou a assessoria pede ajuste?
4. **Liberação:** quando as respostas acima existirem, Fábio aprova e o `security/liberacao-producao.json` é alterado em commit revisado (hoje `false`).

## 6. O que NÃO muda

Identidade do responsável, canal de pedidos, prazo de 12 meses para contatos, direitos do titular, a frase "não comercializa". O site continua sem gravar o
formulário (persistir leads exige missão própria).
