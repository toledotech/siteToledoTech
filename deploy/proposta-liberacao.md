# Liberação para produção: aplicada em 30/12/2026

**Estado:** Fábio respondeu "sim" em 30/12/2026 à pergunta expressa de aprovar a versão atual da política de privacidade e do conteúdo para produção,
após o retorno favorável do advogado sobre os três pontos materiais (legítimo interesse nos contatos B2B, eventual guarda de registros de acesso e
transferências internacionais). É confirmação do titular sobre orientação jurídica recebida; **o parecer não foi inspecionado** pelo ATLAS nem pelo VULCAN, e este
repositório não declara conformidade nem validação jurídica.

## 1. O que foi registrado

- `security/liberacao-producao.json`: `politicaPrivacidade` e `conteudo` com `aprovada: true`, `aprovadoPor: "Fábio"`, `aprovadoEm: "2026-12-30"`.
  A `observacao` e as guardas (`scripts/verificar-liberacao.mjs`) ficaram como estavam.
- `previewNotice` da política (`src/i18n/messages/pt-BR.ts`): "Homologação: ambiente de testes. Este texto passou por revisão e só vale a partir da publicação do site."
  Mantém o prefixo "Homologação:" (o teste e o smoke exigem) e já não lista pendências resolvidas. Na imagem de produção o aviso fica escondido por `ocultar_avisos`.
- Redundância removida: a frase sobre publicidade não solicitada aparecia duas vezes na seção de contatos; ficou uma só, com o mesmo sentido.
- Vigência: continua "a partir da sua publicação neste site". Se for exigida data certa, trocar pela data efetiva **no dia da publicação**, não antes.

## 2. O que esta aprovação NÃO é

Aprovação de conteúdo, não autorização de corte de domínio, merge, publicação de imagem, serviço ou DNS. Cada um continua com a autorização própria.

## 3. Ordem restante

Auditoria do ATLAS → merge do PR #12 (autorização) → `Imagem de produção` com `publicar` desligado → com `publicar`, `ocultar_avisos` e `commit_revisado`, aprovando o environment `producao` →
serviço isolado e hardening (`deploy/producao.md` seção 10) → go/no-go e virada de DNS.
