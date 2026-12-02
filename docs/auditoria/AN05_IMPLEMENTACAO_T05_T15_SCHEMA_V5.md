# AN-05 — implementação T05/T15 e migração de banco v5

- **Data:** 2026-12-02.
- **Aprovação:** usuário aprovou a proposta de fechamento T05/T15, incluindo migração aditiva.
- **Branch:** `fix/an05-lote-1-integridade-dados`.
- **PR:** #4, aberto em rascunho, não mesclado.
- **Commit de código e testes:** `5f2227de06feb55908ece6bf34f711e445fcf9e4`.
- **CI:** run `46776948571`, sucesso — Typecheck, 34 arquivos de teste, 351 testes e build de produção.

## 1. Migração de esquema v5

A versão 5 adiciona:

### `dimensional_parts`
- ID técnico imutável.
- `validation_id`.
- Código legível único por validação, protegido por restrição `UNIQUE(validation_id, code)`.
- Estado `verified` ou `legacy_unverified`.
- Data e responsável declarado pela criação.

### `historical_import_batches`
- ID do lote e validação.
- Nome do arquivo de origem.
- SHA-256 do arquivo.
- Justificativa.
- Responsável declarado.
- Data/hora da importação, número de linhas e estado do lote.

### Novos campos em `measurements`
- `part_record_id`: vínculo à peça cadastrada.
- `integrity_status`: `complete` ou `incomplete_legacy`.
- `legacy_import_batch_id`: proveniência do lote histórico.
- `replicate` passa a aceitar NULL e deixa de possuir default 1.

A migração recria a tabela de medições para remover o default 1, preservando todas as colunas e valores anteriores. Registros dimensionais já existentes recebem estado `incomplete_legacy`; seus códigos são copiados para o cadastro de peças como `legacy_unverified`, sem renumeração. Os demais perfis permanecem `complete`.

A migração é transacional e versionada. A inicialização só persiste o banco migrado depois da conclusão da migração; em caso de falha, a cópia persistida original permanece disponível para recuperação/exportação.

## 2. T05 — identidade física controlada

- Cadastro de peças por validação.
- Código gerado sequencialmente pelo sistema (`P-001`, `P-002`, ...), com restrição única no banco.
- Coleta seleciona uma peça cadastrada; texto livre não é suficiente para persistir nova medição dimensional.
- Importação corrente exige que o código da planilha corresponda a uma peça verificada já cadastrada.
- Preenchimento pelo delineamento cadastra as peças e vincula cada linha ao ID técnico.
- Peças antigas são mantidas como `legacy_unverified` até conferência explícita e auditada.
- A mesma peça mantém o mesmo ID em dias/analistas diferentes.

## 3. T15 — importação histórica e regularização

O fluxo dedicado de importação histórica exige:
- arquivo de origem;
- SHA-256 calculado do arquivo;
- justificativa;
- responsável declarado.

Cada linha importada recebe `incomplete_legacy` e vínculo ao lote. Réplica ausente permanece SQL NULL; Analista/Dia/Peça ausentes permanecem ausentes. Códigos de peça históricos sem cadastro são registrados como `legacy_unverified`, sem associação automática a peças verificadas.

A coleta apresenta a fila de registros incompletos. A regularização exige:
1. selecionar a peça física correspondente;
2. verificar explicitamente a identidade de peças legadas, quando aplicável;
3. informar Analista, Dia e Réplica com base na fonte;
4. registrar fonte consultada e justificativa;
5. gravar evento de auditoria `reconcile_legacy`.

O lote histórico muda para `reconciled` somente quando não restarem linhas `incomplete_legacy`.

Enquanto houver qualquer registro dimensional incompleto, a etapa de análise é bloqueada com mensagem explícita. Não há imputação nem liberação silenciosa.

## 4. Proteções de persistência

- Estado de legado não pode ser enviado pelo cliente para contornar validação; inclusão nova é sempre `complete).
- Edição e substituição preservam metadados históricos somente a partir do registro previamente persistido.
- Todos os campos de conteúdo de um legado incompleto precisam permanecer inalterados para que a linha seja apenas preservada; regularização ocorre pela API específica e auditada.
- A verificação da peça não regulariza automaticamente as medições vinculadas.
- Vínculo de peça é conferido por ID, validação, código e estado verificado.

## 5. Testes e evidências

- Migração v1 → v5 preserva dados existentes e versões registradas.
- Migração v4 → v5 classifica registros dimensionais legados como não verificados/incompletos.
- Réplica NULL permanece NULL; novo INSERT sem Réplica não recebe 1 por default.
- Cadastro de peças gera códigos únicos.
- Importação histórica exige hash e metadados.
- Importação histórica preserva Réplica ausente como NULL e estado `incomplete_legacy`.
- Regularização exige peça verificada, campos explícitos e justificativa; atualiza o lote para `reconciled` e registra auditoria.
- Parser histórico tem teste específico de preservação de Réplica NULL.
- A análise dimensional é bloqueada enquanto houver linhas incompletas.

**Resultado:** T05 e T15 implementados na branch e cobertos pela CI indicada. A implementação não altera `designStructure.ts`, `dimensionalNestedDayStudy` ou fórmulas do motor Gage R&R. D05/C13 e Lote 2 continuam gates independentes.
