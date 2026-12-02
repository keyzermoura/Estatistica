# AN-05 — auditoria de aderência das decisões D01–D04 ao código atual

- **Data da inspeção:** 2026-12-01
- **Base:** branch `main`, arquivos lidos diretamente do repositório.
- **Natureza:** auditoria documental de código; não altera código, banco ou dados.
- **Objetivo:** verificar se as decisões de domínio aprovadas já estão efetivamente aplicadas nos contratos, diagnóstico, adaptador estatístico e importação.

## 1. Resultado executivo

**D01–D04 estão aprovadas no domínio, mas não estão integralmente implementadas.** Há três bloqueios diretos para uma análise AN-05 confiável:

1. O diagnóstico ainda substitui Analista ausente por Equipamento ou pelo rótulo genérico “Operador” (violação D01).
2. O adaptador Dia > Peça agrega todas as medições da peça no dia sem separar Analista e sem usar o número explícito de Réplica (violação D04 e risco metodológico AN-05).
3. A importação de planilha preenche Réplica ausente com 1, ocultando a ausência de informação e podendo criar duplicidades na mesma célula (violação D04).

Além disso, `partId` continua opcional no tipo de domínio e não há garantia de unicidade por validação no contrato TypeScript (D03 ainda não aplicada integralmente).

**Conclusão:** não liberar AN-05 multi-analista para uso metrológico até que essas lacunas sejam corrigidas e testadas. Esta auditoria não autoriza a correção de produção.

## 2. Evidências por decisão

### D01 — Analista independente e obrigatório

**Evidência:** `src/stats/designStructure.ts`, função `diagnoseDesignStructure`.

O código atual utiliza a expressão:

```ts
const analyst = (m.analyst || m.equipment || 'Operador').trim();
```

A mesma regra é usada para formar incidências Peça×Analista e Analista×Dia e para contar níveis de Analista.

**Não conformidade:** quando `analyst` está vazio, o diagnóstico atribui silenciosamente o equipamento ou “Operador” como nível de Analista. Isso contraria D01 e pode fazer o estudo parecer multi-analista mesmo sem identidade válida do operador.

**Correção requerida (ainda não executada):**
- validar Analista antes de formar incidências;
- não usar fallback de equipamento nem rótulo genérico;
- bloquear a análise AN-05 que exige Analista quando houver observação elegível sem identificação;
- preservar os dados históricos e emitir diagnóstico de incompletude;
- testar strings vazias, espaços, `null`/ausência em dados legados e equipamento preenchido com analista vazio.

### D02 — Equipamento como metadado por padrão

O contrato `Measurement` declara `analyst` e `equipment` como campos distintos. Isso é compatível com D02. Entretanto, o fallback identificado em D01 mistura os dois conceitos no diagnóstico.

**Estado:** distinção estrutural existe; comportamento do diagnóstico viola a separação. Não foi encontrada, nesta inspeção, autorização para equipamento entrar automaticamente como fator AN-05. Manter D02 aprovada e corrigir o fallback.

### D03 — identidade persistente da peça

**Evidência:** `src/lib/types.ts` declara `partId?: string` tanto em `RunRow` quanto em `Measurement`.

**Não conformidade parcial:** o tipo permite ausência mesmo em contextos nos quais a análise usa Peça como fator. A decisão D03 requer `partId` obrigatório nos estudos AN-05 que utilizem Peça e unicidade dentro da validação (`validationId + partId`).

O diagnóstico agrupa por `partId` dentro do conjunto recebido, sem uma validação explícita de unicidade física ou de colisão entre validações. O adaptador cria células Dia×Peça, mas isso não substitui a regra de identidade persistente.

**Correção requerida (ainda não executada):**
- aplicar validação contextual de obrigatoriedade;
- verificar unicidade da identidade física por validação;
- preservar o mesmo `partId` quando a mesma peça reaparecer em dias diferentes;
- não inferir nem reatribuir IDs históricos ambíguos;
- criar testes para peça repetida em vários dias, IDs duplicados e IDs ausentes.

### D04 — Réplica explícita, distinta de ordem de execução

**Evidência 1:** `src/lib/spreadsheet.ts`, conversão de linhas importadas:

```ts
replicate: numeric(pick('replicate')) ?? 1,
runOrder: explicitOrder ?? index + 1,
```

**Não conformidade:** a ausência da coluna/valor Réplica vira automaticamente 1. Isso oculta a ausência de dado e pode criar várias repetições 1 na mesma célula. O fallback de `runOrder` por índice pode ser mantido como ordem técnica de importação apenas se for claramente identificado como tal; não representa necessariamente a ordem real de execução.

**Evidência 2:** `src/stats/parameters/dimensional.ts`, função `dimensionalNestedDayStudy`.

O adaptador constrói `partValues` filtrando somente por Dia e Peça:

```ts
const partValues = measurements
  .filter((m) =>
    (m.day ?? '').trim() === day &&
    (m.partId ?? '').trim() === part,
  )
  .map((m) => m.value!);
```

Em seguida envia esse vetor ao `gageRRNested` com `operatorLabels: days`. Não há separação por Analista nem validação/uso de `replicate` para formar a célula experimental.

**Não conformidade crítica para AN-05 multi-analista:** valores de diferentes analistas podem ser concatenados como se fossem repetições da mesma célula Dia×Peça. Assim, diferenças sistemáticas entre analistas podem contaminar a estimativa atribuída ao erro/repetibilidade do modelo de três níveis.

**Correção requerida (ainda não executada):**
- não adaptar multi-analista para o modelo `Dia > Peça > Réplica` de três níveis;
- criar adaptador específico que represente Analista e interações exigidas pelo cenário ratificado;
- usar `replicate` como identificador dentro da célula validação×peça×analista×dia (mais fatores explicitamente incluídos);
- rejeitar duplicidade de réplica na mesma célula;
- sinalizar lacunas e números de réplica não positivos;
- manter `runOrder` como atributo de sequência, não como substituto de réplica.

## 3. Matriz de aderência

| Decisão | Evidência atual | Situação | Severidade para AN-05 | Ação necessária |
|---|---|---|---|---|
| D01 Analista obrigatório e independente | fallback `analyst || equipment || 'Operador'` em `designStructure.ts` | Não conforme | Crítica | remover fallback e bloquear dados incompletos |
| D02 Equipamento distinto | campos separados no tipo; fallback mistura no diagnóstico | Parcial | Alta | preservar separação em todos os cálculos |
| D03 `partId` persistente e único por validação | `partId?: string`; agrupamento por ID sem contrato contextual | Parcial | Alta | validar presença e unicidade por validação |
| D04 réplica explícita | importador usa default 1; adaptador agrupa apenas Dia×Peça | Não conforme | Crítica | validar célula, réplica e modelo multi-analista |
| D04 runOrder separado | importador usa índice como fallback | Parcial | Média | identificar fallback como ordem técnica, sem alegar ordem real |

## 4. Plano de correção proposto — sem autorização de execução

### Lote técnico 1 — integridade da coleta/importação
- criar validação AN-05 contextual de Analista, Peça e Réplica;
- impedir default silencioso de Réplica quando ausente;
- detectar duplicidade e lacunas por célula;
- definir como a interface representa registros legados incompletos sem apagá-los.

### Lote técnico 2 — diagnóstico estrutural
- separar incidências Peça×Analista, Peça×Dia e Analista×Dia usando fatores reais;
- classificar Cenário A, B e cruzamento parcial com identidade persistente;
- impedir liberação por conectividade/contagem superficial quando o modelo não representa os fatores requeridos;
- expor elegibilidade por estimando, não apenas um booleano genérico `canRunNestedAnova`.

### Lote técnico 3 — adaptador estatístico
- desativar o caminho atual de três níveis para estudos multi-analista até que haja modelo aprovado;
- implementar somente após D05 ratificada e C13 concluído;
- validar contra fixtures C01/C05/C06/C08/C09/C10/C11 e novos casos específicos de identidade, réplica e efeitos fixos/aleatórios.

### Lote técnico 4 — evidência
- testes unitários de validação/importação;
- testes de integração do fluxo de coleta até o resultado;
- comparação independente de estimativas, IC e testes;
- evidência de bloqueio seguro para desenhos não estimáveis.

## 5. Rastreabilidade e limites

- D01–D04 permanecem decisões de domínio ratificadas.
- Esta auditoria confirma lacunas entre decisão e implementação; não revoga as decisões.
- D05 permanece pendente; a matriz de fatores/estimandos é documental e não substitui ratificação.
- C08–C12 são evidências externas exploratórias, não validação do código TypeScript.
- C13 ainda não foi executado.
- Nenhum arquivo de produção foi alterado; nenhum teste local foi executado nesta atividade.
- Não há autorização para iniciar os lotes de correção ou integrar/mesclar alterações de produção.

## 6. Próximo gate

Antes de implementar:
1. ratificar D05 e a população-alvo;
2. aprovar a estratégia de correção em lotes;
3. derivar os critérios de aceitação dos testes de coleta/importação e do adaptador;
4. executar C13 para os modelos e estimandos aprovados;
5. só então implementar em branch isolada, sem alterar dados históricos silenciosamente.


## 7. Reauditoria de integração do Lote 1 — E-020

- **Data:** 2026-12-01.
- **Branch:** `fix/an05-lote-1-integridade-dados`.
- **PR:** [#4 — AN-05 Lote 1](https://github.com/keyzermoura/Estatistica/pull/4), aberto em rascunho, não mesclado.
- **Commit avaliado:** `4516b72becf7461db19b7c17387b6d0366e21254`.
- **CI:** execução `46773695047`, sucesso — Typecheck, 34 arquivos de teste aprovados e build de produção aprovado.

### 7.1 Correções integradas

1. Validador contextual exige Analista, Peça, Dia e Réplica inteira positiva; Equipamento não substitui Analista e não compõe a chave da célula.
2. Importação dimensional em modo estrito não converte Réplica ausente/inválida para 1. O importador geral mantém compatibilidade não estrita para outras famílias.
3. A coleta manual exibe Réplica vazia (sentinela interna inválida) em vez de preencher 1 automaticamente.
4. A coleta apresenta pendências de integridade e lacunas de sequência de Réplica. Lacunas são alertas; os números não são renumerados.
5. A camada de persistência valida operações em lote e operações unitárias, detectando duplicidade dentro de Validação×Peça×Analista×Dia.
6. Registros históricos incompletos já existentes são preservados quando os campos de identidade e resultado permanecem inalterados. Alteração substantiva de registro ainda incompleto é bloqueada até correção baseada em fonte confiável.
7. Alertas AN-05 são incorporados ao motivo do evento de auditoria quando a coleta é salva.

### 7.2 Testes adicionados

- Analista ausente com Equipamento preenchido.
- Peça/Dia ausentes e Réplica ausente, zero, negativa, fracionária ou não numérica.
- Réplica duplicada na mesma célula, inclusive nas operações unitárias de inclusão/edição.
- Mesma Réplica permitida para analistas distintos.
- Lacunas de sequência sinalizadas sem renumeração.
- Réplica mantida distinta de `runOrder`.
- Preservação de registro histórico incompleto inalterado e bloqueio de alteração substantiva sem resolver a identidade.
- Importação estrita sem coluna/célula de Réplica, preservando compatibilidade não estrita fora do perfil dimensional.

### 7.3 Limites e pendências

- O Lote 1 está implementado na branch e a CI passou; **ainda não foi mesclado nem declarado encerrado**. A revisão final do PR e os critérios completos L1-T01…L1-T15 permanecem necessários.
- A regra de persistência é aplicada à família dimensional porque o domínio atual não possui um subtipo AN-05 separado.
- A importação dimensional sem `partId` é carregada com alerta; a persistência de novos registros incompletos é bloqueada. Não há ainda fluxo dedicado de importação histórica com proveniência explícita.
- O fallback estatístico em `designStructure.ts` (Analista → Equipamento/“Operador”) **não foi alterado**. Ele permanece como pendência do Lote 2 e impede considerar o caminho analítico AN-05 multi-analista liberado.
- O adaptador `dimensionalNestedDayStudy` e o motor estatístico não foram alterados.
- D05 permanece pendente; C13 não foi executado. Nenhuma autorização para Lote 3 ou liberação metrológica decorre desta entrega.


### 7.4 Revalidação final após proteção de linhas vazias

- **Commit de código:** `f23752d2833f99c5db5437f27e04b218be7c65ea`.
- **CI:** `46774516530`, sucesso — Typecheck, 34 arquivos de teste e build de produção.
- **Ajuste adicional:** linhas dimensionais totalmente vazias são descartadas na substituição em lote e rejeitadas nas operações unitárias; campos auxiliares preenchidos também fazem a linha ser tratada como ativa para validação.
- **Estado:** PR #4 permanece aberto em rascunho e não mesclado; T05/T15 continuam pendentes para fechamento formal do Lote 1.


## 7.5 Integração final T05/T15 — schema v5

A aprovação da proposta T05/T15 resultou em migração v5 e fluxo completo de cadastro/reconciliação descritos em [AN05_IMPLEMENTACAO_T05_T15_SCHEMA_V5.md](./AN05_IMPLEMENTACAO_T05_T15_SCHEMA_V5.md).

- Réplica NULL é preservada; default 1 removido.
- Novas medições dimensionais exigem vínculo a peça verificada.
- Registros legados permanecem incompletos até regularização explícita.
- Estado legado e vínculo ao lote não podem ser forjados pelo cliente para contornar validação.
- A etapa de análise dimensional bloqueia enquanto houver legado incompleto.
- CI final `46776948571`: Typecheck, 34 arquivos de teste, 351 testes e build aprovados.
- Nenhuma alteração nas fórmulas Gage R&R, `designStructure.ts` ou `dimensionalNestedDayStudy`.
