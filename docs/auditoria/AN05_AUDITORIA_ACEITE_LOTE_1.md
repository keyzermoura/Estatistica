# AN-05 — auditoria de aceite do Lote 1 (integridade da coleta)

- **Data:** 2026-12-01.
- **Branch avaliada:** `fix/an05-lote-1-integridade-dados`.
- **PR:** #4, aberto em rascunho, não mesclado.
- **Escopo:** verificação dos casos L1-T01…L1-T15 do plano de correção.
- **Limite:** auditoria de coleta/importação/persistência; não valida o motor estatístico nem libera AN-05 multi-analista.

## 1. Resultado executivo

A implementação cobre as validações centrais de Analista, Peça, Dia e Réplica, a distinção entre Réplica e `runOrder`, a detecção de duplicidades e a sinalização de lacunas. A camada de persistência aplica as regras às escritas dimensionais e preserva registros históricos incompletos já armazenados quando os campos de identidade e resultado permanecem inalterados.

**O Gate L1 ainda não pode ser declarado aprovado integralmente.** Dois casos permanecem parciais/pendentes:

1. **L1-T05 — identidade física única:** o contrato atual dispõe de `partId` como identificador da peça, mas não possui cadastro independente da peça ou evidência de identidade física que permita distinguir a mesma peça medida várias vezes de duas peças diferentes que receberam o mesmo texto de ID. A validação de duplicidade de réplica não resolve esse problema. É necessário um fluxo de geração/seleção de identidade por validação ou outro mecanismo controlado.
2. **L1-T15 — histórico incompleto:** registros históricos já existentes no banco são preservados se não houver alteração substantiva nos campos de identidade/resultado. Entretanto, ainda não há fluxo explícito e rastreável para importar um conjunto histórico incompleto e persistir as linhas com estado de incompletude, mantendo-as excluídas da análise até resolução. Importações dimensionais sem Réplica explícita são bloqueadas; não são imputadas.

## 2. Matriz de cobertura

| Caso | Regra | Estado | Evidência/observação |
|---|---|---|---|
| L1-T01 | Analista vazio com Equipamento preenchido | **Atendido** | Validador e teste de persistência; não há fallback |
| L1-T02 | Analista contendo apenas espaços | **Atendido** | `trim()` e teste específico |
| L1-T03 | Analista e Equipamento preservados separadamente | **Atendido** | Campos distintos; teste confirma ausência de substituição/mutação |
| L1-T04 | `partId` ausente | **Atendido** | Validador AN-05 e bloqueio de escrita nova/alterada |
| L1-T05 | Duas peças físicas diferentes com o mesmo `partId` | **Pendente de mecanismo de identidade** | Não inferível apenas das linhas de medição; exige registro/geração/seleção de peça |
| L1-T06 | Mesma peça (`partId`) em dias distintos | **Atendido** | Chave da célula inclui Dia; mesmo ID pode reaparecer em dias diferentes |
| L1-T07 | Réplica ausente na importação dimensional | **Atendido** | Modo estrito interrompe importação sem atribuir 1 |
| L1-T08 | Réplica 0, negativa, fracionária ou não numérica | **Atendido** | Validador e testes de importação/coleta |
| L1-T09 | Réplica duplicada na mesma célula | **Atendido** | Bloqueio no lote e nas escritas unitárias |
| L1-T10 | Réplicas 1 e 3 | **Atendido** | Alerta de lacuna; nenhuma renumeração |
| L1-T11 | Réplica 1 em peças diferentes | **Atendido** | `partId` integra a chave; teste específico |
| L1-T12 | Mesmo Analista/Peça/Dia/Réplica com Equipamento diferente | **Atendido no padrão D02** | Equipamento não integra a chave por padrão; duplicidade não é mascarada |
| L1-T13 | Alterar `runOrder` sem alterar Réplica | **Atendido** | Teste de importação comprova campos independentes |
| L1-T14 | Compatibilidade de importação fora do modo estrito dimensional | **Atendido** | Opção estrita é opt-in; teste de compatibilidade não estrita |
| L1-T15 | Preservar histórico sem completar Analista/Réplica automaticamente | **Parcial** | Banco existente preservado sem alteração substantiva; importação histórica incompleta ainda sem fluxo/proveniência explícita |

## 3. Comportamento implementado

### 3.1 Integridade

- Analista é obrigatório para linhas dimensionais ativas; Equipamento não o substitui.
- Peça e Dia são obrigatórios.
- Réplica deve ser inteiro positivo explícito.
- Duplicidade é avaliada em Validação × Peça × Analista × Dia × Réplica.
- Equipamento não é fator implícito na chave, conforme D02.
- Lacunas são avisos de desbalanceamento e não provocam preenchimento/renumeração.

### 3.2 Persistência e histórico

- As operações em lote, inclusão unitária e edição unitária passam pelo limite de integridade AN-05.
- Registros históricos incompletos existentes podem ser mantidos sem alteração substantiva dos campos de identidade/resultado.
- Alteração substantiva de registro histórico incompleto exige resolver primeiro os campos pendentes.
- O importador dimensional estrito rejeita Réplica ausente/inválida; a compatibilidade não estrita permanece para as demais famílias.
- Alertas AN-05 são apresentados na coleta e incluídos no motivo do evento de auditoria quando a gravação é realizada.

## 4. Evidência automatizada

No commit de código `f23752d2833f99c5db5437f27e04b218be7c65ea`, a CI `46774516530` concluiu com sucesso:
- Typecheck aprovado.
- 34 arquivos de teste aprovados.
- Build de produção aprovado.

A execução inclui os testes adicionais de espaços no Analista, separação Analista/Equipamento, persistência da mesma peça entre dias, uso da mesma Réplica em peças distintas e descarte de linhas dimensionais totalmente vazias. A camada de persistência também rejeita inclusão/edição unitária de linhas vazias.

## 5. Ações necessárias para fechar L1

1. Definir fluxo de identidade da peça que impeça colisão acidental de `partId` entre objetos físicos distintos (geração automática por validação ou cadastro/seleção controlada).
2. Definir fluxo explícito de importação histórica incompleta, com proveniência e classificação de incompletude persistentes, sem imputar Analista/Réplica e sem liberar análise.
3. Executar testes de integração de ponta a ponta para importação → correção → salvamento → recarga → diagnóstico.
4. Reexecutar a matriz L1-T01…L1-T15 na versão final do PR.
5. Manter o PR em rascunho até que T05 e T15 tenham solução aprovada e evidência.

## 6. Gates independentes

- O Lote 2 ainda precisa remover o fallback estatístico Analista → Equipamento/“Operador” e separar estrutura física de elegibilidade.
- D05 continua pendente; C13 não foi executado.
- O adaptador `dimensionalNestedDayStudy` e o motor estatístico não foram alterados.
- Esta auditoria não autoriza o Lote 3, não valida inferências e não libera AN-05 multi-analista para uso metrológico.

**Conclusão:** Lote 1 parcialmente implementado, com CI aprovada no commit avaliado, mas sem fechamento formal do Gate L1 devido aos itens T05 e T15.


## 7. Proposta para as pendências

Foi criada a [proposta de fechamento T05/T15](./AN05_PROPOSTA_FECHAMENTO_T05_T15.md), recomendando cadastro controlado de peças por validação e importação histórica explícita com proveniência/estado persistente de incompletude e Réplica anulável apenas para legado.

**Estado:** proposta documental aguardando aprovação. Nenhuma migração ou alteração de esquema foi executada. O Gate L1 permanece parcialmente atendido.


## 8. Adendo de encerramento T05/T15 após aprovação — E-022

Este adendo **supersede** os estados pendentes/parciais indicados nas seções anteriores, que refletiam a situação antes da aprovação da proposta.

- **T05 — Atendido:** cadastro controlado `dimensional_parts`, código único por validação, geração automática, vínculo técnico obrigatório nas medições novas, seleção na coleta e reconciliação explícita de códigos legados.
- **T15 — Atendido:** importação histórica dedicada com nome da origem, SHA-256, justificativa e responsável declarado; Réplica ausente persistida como NULL; estado `incomplete_legacy`; fila de regularização; bloqueio da análise dimensional; regularização documentada e auditada; lote muda para `reconciled` somente quando todas as linhas forem regularizadas.
- **Migração:** schema v5 preserva os valores anteriores e remove o default 1 de Réplica, sem preencher registros existentes.
- **CI final de código/testes:** run `46776948571`, commit `5f2227de06feb55908ece6bf34f711e445fcf9e4`, sucesso — Typecheck, 34 arquivos de teste, 351 testes e build de produção.
- **Implementação detalhada:** [AN05_IMPLEMENTACAO_T05_T15_SCHEMA_V5.md](./AN05_IMPLEMENTACAO_T05_T15_SCHEMA_V5.md).

**Conclusão atualizada:** os critérios L1-T01…L1-T15 estão cobertos na implementação e evidência automatizada da branch. O Lote 1 pode ser considerado tecnicamente implementado e testado. O PR #4 permanece em rascunho, não mesclado, aguardando revisão final e decisão separada de merge. Não há liberação metrológica: Lote 2, D05 e C13 continuam pendentes.
