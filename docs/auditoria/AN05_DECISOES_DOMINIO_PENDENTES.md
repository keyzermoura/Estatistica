# AN-05 — decisões de domínio pendentes antes da implementação

- **Data:** 2026-12-01
- **Base de inspeção:** `src/lib/types.ts`, `src/stats/designStructure.ts`, `src/stats/parameters/dimensional.ts`
- **Estado:** decisões AN05-D01, D02, D03 e D04 ratificadas pelo usuário em 2026-12-01; demais decisões permanecem pendentes

## 1. Fator Analista e Equipamento

O contrato `Measurement` declara campos separados e obrigatórios:
- `analyst: string`
- `equipment: string`

O tipo `RunRow` também declara os dois campos separadamente. Portanto, o domínio do produto já distingue analista e equipamento.

Entretanto, `designStructure.ts` usa a expressão `m.analyst || m.equipment || 'Operador'` ao formar as incidências e contar analistas. Isso pode fazer o equipamento assumir o lugar do analista quando o campo de analista estiver vazio.

**Decisão ratificada (AN05-D01):**
- Analista é fator independente do equipamento.
- `analyst` é obrigatório nas análises AN-05 que incluam o fator Analista.
- Campo vazio, ausente ou não identificável impede a execução da análise AN-05 correspondente, com diagnóstico claro de dado inválido/incompleto.
- É proibido preencher ou inferir Analista a partir de `equipment` ou de um valor genérico como “Operador”.
- Registros históricos sem identificação de Analista devem ser preservados, mas classificados como incompletos e não utilizados na análise multi-analista até que sua identificação seja resolvida por fonte confiável. Não fazer imputação automática.

**Decisão ratificada (AN05-D02):**
- `equipment` permanece como variável distinta de `analyst`.
- Por padrão, equipamento será metadado/condição do estudo, não fator estatístico automático no modelo AN-05.
- Equipamento só poderá ser incluído como fator quando o protocolo tiver objetivo explícito de avaliar seu efeito e o delineamento oferecer cruzamento, replicação e identificabilidade suficientes para estimá-lo.
- Quando não for objeto de estudo, a condição de equipamento deverá ser mantida constante ou documentada; eventual variação não será interpretada automaticamente como efeito estimado.
- Equipamento nunca poderá substituir Analista.

**Fundamento:** regra aprovada pelo usuário em 2026-12-01. A implementação deverá manter os campos separados e exigir justificativa de desenho para inclusão de equipamento como fator.

## 2. Identidade da peça

O contrato declara `partId?: string`, mas a interface não declara que o identificador é globalmente único dentro da validação. O diagnóstico agrega todas as observações em `Map<partId, ...>`, enquanto o adaptador Dia > Peça constrói as células usando Dia e Peça em conjunto.

**Decisão ratificada (AN05-D03):** cada peça física terá identificador único dentro da validação (`validationId + partId`). O identificador não inclui o dia. Se a mesma peça física for medida em dias diferentes, conserva o mesmo `partId`; peças físicas distintas devem receber identificadores distintos, ainda que sejam medidas no mesmo dia ou em dias diferentes.

**Regras decorrentes:**
- `partId` deverá ser obrigatório nos estudos que utilizem o fator Peça.
- A aplicação poderá gerar identificador automaticamente, desde que preserve unicidade dentro da validação.
- `day` será atributo independente de cada medição.
- A chave da peça no modelo estatístico será a identidade da peça dentro da validação; a estrutura hierárquica Dia > Peça só será aceita quando corresponder ao delineamento efetivamente registrado.
- Dados históricos com `partId` ausente ou ambíguo serão sinalizados para revisão, sem inferir identidade nem reatribuir medições automaticamente.

**Fundamento operacional:** o usuário informou que não existe padrão prévio definido e aprovou a adoção desta regra em 2026-12-01.

## 3. Réplica e repetição

`Measurement` também possui `runOrder` e `sample`; `RunRow` declara `replicate`. O adaptador atual não usa `analyst`, `runOrder` ou `replicate` para construir o vetor de repetições; ele simplesmente coleta os valores encontrados para Dia×Peça.

**Decisão ratificada (AN05-D04):**
- Cada linha representa uma observação e mantém seu identificador próprio.
- `replicate` é o número explícito da repetição dentro da célula experimental; para AN-05, a célula é definida por validação × peça × analista × dia (e por outros fatores se o modelo os incluir).
- `replicate` deve ser inteiro positivo. A mesma peça pode ter repetição 1 para cada combinação analista × dia; isso não constitui duplicidade.
- Duplicidade de `replicate` dentro da mesma célula deve ser bloqueada ou encaminhada para correção. Lacunas (por exemplo, repetições 1 e 3 sem 2) devem ser sinalizadas como desbalanceamento, não corrigidas automaticamente.
- `runOrder` representa a sequência de execução/registro no estudo e não substitui `replicate`. A ordem da linha no arquivo importado não deve ser apresentada como ordem real de execução sem essa informação ter sido fornecida.
- A ausência da coluna `replicate` na importação não pode ser convertida silenciosamente em repetição 1 para AN-05; deve gerar pendência de preenchimento ou ser explicitamente marcada como imputação antes de análise.

**Fundamento:** regra aprovada pelo usuário em 2026-12-01.

**Evidência:** `MeasurementRow.tsx` permite editar `runOrder` e `replicate` separadamente; `spreadsheet.ts` usa o índice da linha como fallback de `runOrder` e 1 como fallback de `replicate`; `StepCollection.tsx` salva a sequência e importa as linhas antes da persistência. A chave de célula proposta é específica para AN-05, não uma regra universal para todos os métodos.

## 4. Decisões propostas para AN-05

| ID | Decisão proposta | Evidência / justificativa | Estado |
|---|---|---|---|
| AN05-D01 | Analista é fator próprio, obrigatório na análise multi-analista, e nunca pode ser inferido do equipamento ou de valor genérico | Campos distintos no domínio; risco de fallback silencioso em `designStructure.ts`; regra aprovada pelo usuário em 2026-12-01 | **Aprovada** |
| AN05-D02 | Equipamento é metadado por padrão; só entra como fator mediante objetivo explícito e delineamento estimável | Campo próprio no domínio; decisão aprovada pelo usuário em 2026-12-01 | **Aprovada** |
| AN05-D03 | Cada peça física terá `partId` único dentro da validação; dia é atributo separado | `partId` é opcional no tipo atual; usuário aprovou o padrão em 2026-12-01 | **Aprovada** |
| AN05-D04 | Cada medição deve preservar repetição explícita, distinta da ordem de execução | Campos `runOrder` e `replicate`; importador usa default 1 | **Aprovada** |
| AN05-D05 | Classificar o desenho como peças distintas por dia (Peça(Dia)) ou mesmas peças acompanhadas em vários dias (Peça×Dia/repetidas), e definir modelo estimável com Analista | D03 exige identidade persistente; aprovação do usuário para especificar os dois cenários em 2026-12-01 | Em especificação; modelo final pendente |

## 5. AN05-D05 — especificação dos dois cenários de peça

O usuário aprovou em 2026-12-01 a elaboração documental dos dois cenários antes de escolher o modelo final. Essa aprovação autoriza a especificação e a análise teórica, não a implementação de produção nem a seleção automática de um dos cenários.

- **Cenário A — peças distintas por dia:** cada peça física aparece em um único dia. A relação é Peça(Dia). Se vários analistas medirem cada peça, o modelo deve ainda representar Analista e as interações estimáveis; o modelo Dia > Peça > Réplica simples não é suficiente.
- **Cenário B — mesmas peças acompanhadas em vários dias:** o mesmo `partId` aparece em mais de um dia. Peça e Dia são cruzados, ou há estrutura longitudinal/repetida. Se nem todas as peças forem observadas em todos os dias, trata-se de cruzamento incompleto/desbalanceado.
- **Estrutura indeterminada:** `partId` ausente/ambíguo ou inconsistência de identidade impede selecionar automaticamente A ou B.

**Critério de seleção:** construir a matriz de incidência Peça×Dia com os IDs físicos persistentes definidos em D03. Um `partId` em um único dia indica relação aninhada; o mesmo `partId` em vários dias indica peça acompanhada. A classificação A/B não basta para liberar a análise: também são obrigatórias as verificações de Analista (D01), equipamento (D02), repetição (D04), conectividade e identificabilidade.

A especificação teórica existente de EMS para Peça(Dia) aplica-se somente ao cenário A. O cenário B requer modelo fatorial/repetido próprio (incluindo interações Dia×Peça, Dia×Analista, Peça×Analista e Dia×Peça×Analista quando estimáveis), derivação de inferência e validação independente. Não reutilizar automaticamente EMS, GL ou estimadores do cenário A.

**Progresso de D05:** a derivação dos EMS e estimadores por momentos para o cenário A está documentada; para o cenário B, a derivação balanceada Dia×Peça×Analista foi acrescentada ao Apêndice 16.13 da especificação teórica e confrontada com REML independente no fixture sintético C08. A comparação inicial convergiu sem avisos e apresentou diferença absoluta máxima de 0,0003805520 mm².

**Estado de D05:** parcialmente especificada; ainda não ratificada como modelo estatístico final. Permanecem pendentes: escolha fixa/aleatória conforme objetivo; validação por simulação repetida e referências independentes; IC/testes e comportamento de fronteira; desenhos desbalanceados/incompletos; covariâncias adicionais; critérios de elegibilidade e integração. A evidência C08 não autoriza implementação.

## 6. Gate antes de implementar

Não iniciar a implementação estatística AN-05 até:
1. confirmar a regra operacional de identificação de peça;
2. implementar e testar a política aprovada para `analyst` ausente, preservando os registros históricos;
3. implementar e testar a regra aprovada para equipamento como metadado por padrão e fator apenas quando justificado pelo protocolo e pelo delineamento;
4. fechar a estrutura de observação e os identificadores de réplica;
5. definir o estimador para o caso balanceado e o método para desenhos desbalanceados.

Estas decisões não alteram o código nem os dados. D05 está em especificação: a seleção do modelo final e a autorização de implementação dependem da conclusão da derivação e validação para os dois cenários.
## 7. Auditoria do contrato de coleta e importação

A análise da interface, planilha, validação e persistência foi registrada em [AN05_ANALISE_CONTRATO_COLETA_IMPORTACAO.md](./AN05_ANALISE_CONTRATO_COLETA_IMPORTACAO.md). O documento confirma que D03 está aprovada no domínio, mas ainda não está integralmente aplicada no produto. Nenhuma alteração de produção foi realizada.


## 8. Encaminhamento para validação inferencial C13

Foi criado o [protocolo C13 de validação inferencial](./AN05_C13_PROTOCOLO_VALIDACAO_INFERENCIAL.md). O protocolo não fecha D05: ele explicita que a simulação inferencial só pode ser tratada como conclusiva depois de definidos cenário, natureza fixa/aleatória dos fatores, estimandos, população-alvo, método de inferência e elegibilidade do desenho.

A próxima deliberação de D05 deve manter as duas estruturas físicas (peças distintas por dia e mesmas peças acompanhadas) como ramos diferentes. A matriz Peça×Dia baseada no identificador partId identifica o ramo observacional; não determina, sozinha, se Dia/Analista/Peça são efeitos fixos ou aleatórios, nem define quais componentes integram precisão intermediária. Essas escolhas dependem do objetivo metrológico e do universo de generalização.

**Estado:** D05 permanece parcialmente especificada e pendente de ratificação. O protocolo C13 é documento de planejamento, não autorização de implementação nem aprovação de método.


## 9. Matriz D05 — natureza dos fatores e estimandos

Foi criada a [matriz de decisão D05 — fatores, estimandos e generalização](./AN05_MATRIZ_DECISAO_D05_FATORES_E_ESTIMANDOS.md). Ela separa explicitamente:
- estrutura física das peças (Cenário A, B ou cruzamento parcial);
- natureza fixa/aleatória dos fatores Dia, Analista, Peça e Equipamento;
- estimandos de repetibilidade, precisão intermediária, reprodutibilidade, variação entre peças e estabilidade temporal;
- finalidade restrita aos níveis observados versus generalização para população-alvo.

**Orientação provisória:** não presumir que os analistas participantes sejam amostra representativa. A estratégia mista pode atender à dupla finalidade de comparar participantes e estimar variabilidade populacional, mas exige plano de amostragem defensável e estimandos separados. Equipamento permanece metadado por padrão (D02); repetibilidade permanece dentro da célula peça×analista×dia; variação entre peças e estabilidade temporal são separadas da variação do sistema de medição.

**Pendências para ratificação:** população-alvo de analistas; natureza dos dias; população de peças; finalidade da conclusão (níveis observados, generalização ou ambas); papel de equipamento. A matriz não escolhe essas respostas em nome do usuário.

**Estado:** documento técnico preparado; D05 permanece pendente de ratificação e A-AN05-01 permanece aberto. Nenhuma implementação de produção foi autorizada.


## 10. Auditoria de aderência D01–D04 ao código atual

A [auditoria de aderência D01–D04](./AN05_AUDITORIA_ADERENCIA_D01_D04_IMPLEMENTACAO.md) inspecionou diretamente o contrato, o diagnóstico estrutural, o adaptador dimensional e o importador na branch `main`.

**Lacunas confirmadas:**
- D01: `designStructure.ts` ainda usa fallback de Analista para Equipamento ou “Operador”.
- D03: `partId` permanece opcional nos tipos, sem validação contextual de unicidade por validação.
- D04: importação converte Réplica ausente em 1; o adaptador Dia×Peça não separa Analista nem usa o identificador explícito de Réplica.
- D02: os campos são distintos no contrato, mas o fallback do diagnóstico viola a separação.

**Risco:** crítico para AN-05 multi-analista. O caminho atual pode misturar observações de analistas diferentes no vetor de repetições do modelo aninhado de três níveis. A análise multi-analista não deve ser liberada com esse caminho.

**Estado:** auditoria documental concluída; correções ainda não executadas. Nenhum código de produção foi alterado. D05 permanece pendente.


## 11. Plano de correção dos Lotes 1 e 2

Foi criado o [plano de correção AN-05 — Lotes 1 e 2](./AN05_PLANO_CORRECAO_LOTES_01_02.md), derivado das lacunas confirmadas na auditoria E-016.

- **Lote 1:** integridade de Analista, Peça, Réplica, runOrder e preservação de dados legados na coleta/importação.
- **Lote 2:** incidência Peça×Dia, Peça×Analista e Dia×Analista; classificação A/B/parcial; conectividade, balanceamento e elegibilidade por estimando.
- **Conteúdo:** requisitos L1-RF/L2-RF, critérios de aceitação L1-CA/L2-CA, 30 casos de teste mínimos e gates de aprovação.
- **Dependências:** D05 e C13 permanecem pendentes para liberação do modelo estatístico; o plano não os substitui.
- **Estado:** plano proposto, aguardando aprovação. Não foram feitas alterações de produção nem executados os testes propostos.


## 12. Inventário de cobertura dos testes Lotes 1 e 2

Foi criado o [inventário de cobertura de testes dos Lotes 1 e 2](./AN05_INVENTARIO_COBERTURA_TESTES_LOTES_01_02.md), após inspeção da árvore de testes e dos arquivos `design-structure.test.ts`, `nested-dimensional.test.ts`, `nested.test.ts` e `spreadsheet.test.ts`.

**Conclusão:** a suíte cobre casos clássicos de cruzamento, aninhamento, conectividade e ANOVA aninhada de um analista, mas não demonstra cobertura dos casos críticos D01/D03/D04. Em especial, o teste legado de planilha contém explicitamente `Réplica: 1`, portanto não testa a ausência da coluna/célula. O teste nested dimensional usa analista único e não protege contra mistura de analistas no adaptador.

**Prioridade:** criar testes P0 para Analista ausente com Equipamento preenchido, Réplica ausente/duplicada e bloqueio do caminho nested multi-analista; em seguida P1 para identidade persistente da peça e estruturas A/B/parciais.

**Estado:** inventário documental; nenhuma suíte executada nesta atividade. E-017 segue como plano proposto e não aprovado. Nenhum código de produção foi alterado.


## 13. Especificação dos testes prioritários P0

Foi criada a [especificação dos testes P0 dos Lotes 1 e 2](./AN05_ESPECIFICACAO_TESTES_P0_LOTES_01_02.md).

A especificação detalha fixtures determinísticas, asserções, testes negativos/positivos e rastreabilidade para seis grupos críticos: (P0-01) Analista não inferido de Equipamento; (P0-02) Réplica ausente não convertida em 1; (P0-03) domínio e unicidade contextual da Réplica; (P0-04) bloqueio do adaptador nested inadequado a múltiplos analistas; (P0-05) identidade persistente de Peça; (P0-06) distinção entre classificação física e elegibilidade estatística.

**Estado:** proposta não executada. Depende de aprovação do plano E-017 e da própria especificação. Não altera o status pendente de D05/C13 nem autoriza código de produção.
