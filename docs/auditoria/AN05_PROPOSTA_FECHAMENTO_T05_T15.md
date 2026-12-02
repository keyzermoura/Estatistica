# AN-05 — proposta de fechamento dos critérios L1-T05 e L1-T15

- **Data:** 2026-12-01.
- **Estado:** proposta técnica para deliberação; não implementada.
- **Dependência:** aprovação explícita de alteração de esquema/migração antes de qualquer código.

## 1. Problema a resolver

A auditoria E-021 concluiu que o Lote 1 cobre a maior parte das regras, mas não pode ser encerrado por dois pontos:

- **L1-T05:** `partId` é a única identidade física da peça no registro de medição. Como a mesma peça aparece em várias linhas, não é possível distinguir automaticamente repetição legítima de duas peças físicas diferentes que receberam o mesmo código.
- **L1-T15:** o banco preserva registros históricos incompletos já existentes se não forem alterados substantivamente, mas não há fluxo rastreável para importar histórico incompleto sem imputar Analista ou Réplica e sem liberar esse histórico para análise.

## 2. T05 — identidade controlada da peça

### Alternativas

| Alternativa | Funcionamento | Limitação |
|---|---|---|
| A — manter texto livre | Usuário digita `partId` em cada linha | Não impede colisão acidental nem garante reutilização do mesmo identificador entre dias |
| B — cadastro/registro por validação | Cada peça é cadastrada uma vez; o sistema emite código único e as medições selecionam a peça existente | Exige tabela e migração aditiva; IDs históricos exigem tratamento sem reatribuição |

### Recomendação

Adotar **B**:

1. Criar registro de peças vinculado à validação, com chave técnica estável e código legível único por validação (ex.: `P-001`, `P-002`).
2. Gerar o código em transação e protegê-lo por restrição única no banco.
3. Na coleta, selecionar uma peça já cadastrada ou cadastrar uma nova; não digitar livremente o identificador em cada linha.
4. A mesma peça selecionada mantém o mesmo identificador em todos os dias, analistas e réplicas.
5. Importações podem referenciar códigos já cadastrados; códigos desconhecidos devem gerar pendência de reconciliação, sem associação automática.
6. Dados existentes não terão IDs renumerados. Códigos legados serão preservados e classificados como não verificados até reconciliação explícita.

## 3. T15 — importação histórica incompleta controlada

### Alternativas

| Alternativa | Funcionamento | Limitação |
|---|---|---|
| A — rejeitar qualquer linha incompleta | Nenhum dado incompleto entra no banco | Impede preservar/importar históricos sem campos que não existiam na origem |
| B — importação histórica explícita | Importação em lote identificado como histórico, com origem, hash, justificativa e estado de integridade | Exige metadados persistentes e bloqueio de análise para registros incompletos |

### Recomendação

Adotar **B**, mantendo duas vias claramente distintas:

- **Coleta corrente:** Analista, Peça, Dia e Réplica obrigatórios; falha bloqueia persistência.
- **Importação histórica:** exige confirmação explícita de que o conjunto é histórico, identificação da fonte, justificativa, hash do arquivo e registro do responsável declarado. Linhas incompletas são preservadas com estado `incomplete_legacy`; nenhum Analista/Réplica é inferido.

Para representar fielmente Réplica ausente, recomenda-se permitir `replicate = NULL` apenas para registros históricos incompletos. O contrato TypeScript deverá representar `number | null`; coleta corrente continua exigindo inteiro positivo. Remover o default silencioso 1 do esquema e aplicar migração aditiva/compatível, sem atualizar automaticamente valores existentes.

A análise AN-05 deve excluir/bloquear qualquer conjunto que contenha registro `incomplete_legacy` até que os campos sejam resolvidos por fonte confiável e a regularização seja auditada.

## 4. Migração e preservação

Se a proposta for aprovada:

- criar nova versão de esquema com migração aditiva;
- preservar IDs, valores, ordem, réplicas já explícitas e conteúdo bruto existentes;
- não renumerar `partId` nem preencher Analista/Réplica ausentes;
- registrar lotes de importação histórica e seus hashes/metadados;
- manter compatibilidade de leitura para bancos anteriores;
- gerar relatório de reconciliação dos códigos de peça legados;
- testar upgrade de banco vN para vN+1, downgrade não destrutivo/backup e integridade da trilha de auditoria.

Nenhuma migração deve ser executada antes de backup e evidência de teste em cópia do banco.

## 5. Critérios de aceite propostos

### T05
- código de peça único por validação;
- criação de nova peça emite identificador não colidente;
- seleção da mesma peça mantém o mesmo ID entre dias/analistas;
- duas peças cadastradas distintas não podem compartilhar o mesmo código;
- código legado desconhecido não é automaticamente associado a peça existente.

### T15
- importação histórica requer origem, justificativa e hash;
- campos ausentes permanecem ausentes (Analista vazio e Réplica nula quando ausente);
- registros incompletos recebem estado persistente de legado incompleto;
- análise AN-05 bloqueia/exclui explicitamente registros incompletos;
- regularização exige fonte confiável e gera evento de auditoria;
- importação corrente continua bloqueando dados incompletos;
- nenhum valor histórico é imputado, renumerado ou sobrescrito silenciosamente.

## 6. Limites

Esta proposta não altera o motor estatístico, não resolve o fallback no diagnóstico estrutural e não fecha D05/C13. O Lote 2 continua necessário antes de liberar qualquer análise AN-05 multi-analista.

**Decisão solicitada:** aprovar ou rejeitar a arquitetura recomendada (cadastro de peças por validação + importação histórica explícita com estado persistente de incompletude e Réplica anulável apenas para legado). Até essa decisão, T05/T15 permanecem pendentes e o PR #4 continua em rascunho.


## 7. Deliberação e resultado de implementação

- **Deliberação:** aprovada pelo usuário em 2026-12-02, incluindo cadastro controlado de peças, importação histórica explícita e migração aditiva.
- **Implementação:** concluída na branch `fix/an05-lote-1-integridade-dados`, PR #4 em rascunho e não mesclado.
- **Esquema:** migração versionada v5; cadastro `dimensional_parts`, lote `historical_import_batches`, colunas de proveniência/estado em `measurements` e Réplica anulável sem default 1.
- **T05:** cadastro gera código único por validação; registros antigos permanecem `legacy_unverified` até conferência.
- **T15:** importação histórica exige origem, SHA-256, justificativa e responsável; Réplica ausente permanece NULL; linhas recebem `incomplete_legacy`; regularização exige fonte e evento de auditoria.
- **Bloqueio analítico:** a etapa de análise dimensional não prossegue enquanto houver registros `incomplete_legacy`.
- **CI:** run `46776948571`, commit `5f2227de06feb55908ece6bf34f711e445fcf9e4`, sucesso — Typecheck, 34 arquivos de teste, 351 testes e build.
- **Documento de evidência:** [AN05_IMPLEMENTACAO_T05_T15_SCHEMA_V5.md](./AN05_IMPLEMENTACAO_T05_T15_SCHEMA_V5.md).

**Estado:** proposta aprovada e implementada em branch. O PR permanece sem mesclagem. D05/C13 e Lote 2 continuam pendentes; esta entrega não libera AN-05 multi-analista.
