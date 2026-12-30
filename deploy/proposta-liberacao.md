# Proposta de liberação para produção (NÃO aplicada)

Pronta para quando a validação jurídica e a aprovação específica de Fábio existirem. **Nada abaixo foi aplicado:**
`security/liberacao-producao.json` continua com `aprovada: false` e a política continua com o aviso de homologação. Aplicar só em um commit
revisado, por decisão expressa de Fábio, e **sem** inventar data nem afirmar validação jurídica que não aconteceu.

## 1. Alteração pontual da liberação (um commit)

`security/liberacao-producao.json`, trocando apenas os dois blocos (o valor de `aprovadoEm` é o dia real da aprovação de Fábio, formato `AAAA-MM-DD`):

```diff
-  "politicaPrivacidade": { "aprovada": false, "aprovadoPor": null, "aprovadoEm": null },
-  "conteudo": { "aprovada": false, "aprovadoPor": null, "aprovadoEm": null },
+  "politicaPrivacidade": { "aprovada": true, "aprovadoPor": "Fábio", "aprovadoEm": "<AAAA-MM-DD da aprovação>" },
+  "conteudo": { "aprovada": true, "aprovadoPor": "Fábio", "aprovadoEm": "<AAAA-MM-DD da aprovação>" },
```

Não alterar `observacao`. O fluxo (`scripts/verificar-liberacao.mjs`) rejeita data futura, data inválida e aprovador diferente de "Fábio".

## 2. Textos residuais a ajustar nessa mesma ocasião (propostas)

1. **`previewNotice`** (`src/i18n/messages/pt-BR.ts`): hoje lista como pendentes itens já confirmados (hospedagem, fornecedores, descarte, incidentes). Proposta, mantendo o prefixo "Homologação:" (que o teste e o smoke exigem):
   > "Homologação: texto em revisão pela equipe e, quando necessário, por advogado, antes da publicação. Ainda dependem de confirmação a validação jurídica da base legal dos contatos feitos em nome de empresas, da eventual guarda de registros de acesso e das transferências internacionais, e a situação cadastral atual da empresa."

   O aviso continua escondido na imagem de produção pela chave `ocultar_avisos`; este texto só aparece na homologação.
2. **Versão da política**: já é "Versão revisada em 30 de dezembro de 2026. Vigente a partir da sua publicação neste site." Se o jurídico pedir **data certa**, trocar "a partir da sua publicação neste site" pela data efetiva no dia da publicação. Não antecipar.
3. **README** (`Pendências antes de publicar`, item "Política de privacidade"): atualizar para o que restar pendente.
4. Os testes `tests/privacy.test.ts` e `tests/release-controls.test.ts` acompanham qualquer troca (hoje fixam o texto atual e que a liberação está bloqueada).

## 3. Ordem
Validação jurídica → aprovação de Fábio → commit da liberação e dos textos → merge (autorização) → `Imagem de produção` com `publicar` desligado → com `publicar` e `ocultar_avisos` ligados e aprovação do environment `producao`.
