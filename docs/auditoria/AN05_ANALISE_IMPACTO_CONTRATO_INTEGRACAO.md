# AN-05 — análise de impacto e contrato de integração

- **Data:** 2026-12-01
- **Estado:** auditoria estática concluída; sem alteração de código de produção
- **Achado:** A-AN05-01 — severidade alta
- **Documentos relacionados:**
  - [E-008 — CI de caracterização estrutural](./EVIDENCIAS/AN05_E008_CI_CARACTERIZACAO_ESTRUTURAL.md)
  - [Proposta de correção do diagnóstico AN-05](./PROPOSTA_CORRECAO_DIAGNOSTICO_AN05.md)
  - [Especificação teórica da correção AN-05](./ESPECIFICACAO_TEORICA_CORRECAO_AN05.md)

## 1. Escopo inspecionado

Arquivos da branch `main` inspecionados:
- `src/stats/designStructure.ts`
- `src/stats/parameters/dimensional.ts`
- `src/stats/nested.ts`
- `src/stats/mixedAnova.ts`
- `src/stats/__tests__/nested-dimensional.test.ts`
- `src/stats/__tests__/nested.test.ts`

A análise é estática do código versionado. Não representa execução adicional dos testes nem validação numérica do motor.

## 2. Defeito confirmado na camada de diagnóstico

Em `designStructure.ts`, `isNestedInDay` é verdadeiro quando:
- há pelo menos dois dias;
- o número de peças é pelo menos duas vezes o número de dias;
- todas as peças são observadas em exatamente um dia.

O ramo correspondente retorna imediatamente:
- `classification: 'nested'`;
- `suggestedModel: 'nested_anova_3level'`;
- `canRunNestedAnova: true`.

Esse retorno ocorre antes da avaliação posterior do grafo Peça×Analista, da desconexão e do cruzamento parcial/desbalanceado. A CI E-008 demonstra o efeito em T01, C02, C03, C04 e C07.

## 3. Segundo defeito confirmado: perda do fator Analista no adaptador

Em `parameters/dimensional.ts`, `dimensionalNestedDayStudy`:
1. seleciona medições com `partId`, valor numérico e sem referência;
2. chama `diagnoseDesignStructure`;
3. aceita somente `classification === 'nested'` e hierarquia Peça(Dia);
4. para cada combinação Dia×Peça, coleta os valores com filtro apenas por dia e peça;
5. adiciona todos esses valores em um único vetor de réplicas;
6. chama `gageRRNested` com `operatorLabels: days`.

Não há agrupamento por `analyst` nesse caminho. Logo, quando três analistas medem a mesma peça no mesmo dia, suas observações são concatenadas no vetor da peça. O modelo recebe Dia como fator operador e não recebe Analista como fator.

**Consequência:** os deslocamentos entre analistas podem ser incorporados ao quadrado médio residual e à estimativa reportada como repetibilidade. A falha numérica observada em AN05-T03 é compatível com esse mecanismo. A inspeção do código confirma o caminho causal; não substitui a evidência quantitativa do teste.

## 4. Integração com o motor aninhado existente

`nested.ts` implementa ANOVA aninhada de três níveis:
- Operador;
- Amostra aninhada no operador;
- Réplica.

O contrato de `NestedObservation` contém `operator`, `sample`, `replicate` e `value`, sem campos separados para Dia, Analista ou suas interações. O motor existente é útil para desenhos realmente aninhados, mas não representa por si só o modelo de seis fontes definido para AN-05.

O adaptador atual usa os dias como `operatorLabels`. Portanto, não é suficiente apenas trocar a ordem das condições no diagnóstico: é necessário um adaptador/motor próprio para o modelo Dia, Peça(Dia), Analista, Dia×Analista, Peça(Dia)×Analista e erro intra-célula, ou uma integração validada com motor misto que represente exatamente esses termos.

## 5. Rota de ANOVA mista já existente: não presumir compatibilidade

`parameters/dimensional.ts` também possui o caminho `needleMixedAnovaStudy`, que encaminha para `mixedNestedCrossedAnova`. O contrato declarado em `mixedAnova.ts` é Fabricante > Agulha × Analista × Dia, com interações próprias desse delineamento.

Esse motor não deve ser reutilizado automaticamente para AN-05. Antes de qualquer integração, comparar formalmente:
- fatores e estrutura de aninhamento;
- termos de interação e efeitos aleatórios;
- esperanças dos quadrados médios;
- estimadores de componentes;
- graus de liberdade e intervalos;
- comportamento em desenhos desbalanceados e componentes na fronteira.

Não foi demonstrado nesta auditoria que o modelo multifatorial existente seja matematicamente equivalente ao modelo AN-05.

## 6. Mapa de impacto e alterações necessárias

| Camada | Arquivo | Situação atual | Trabalho requerido |
|---|---|---|---|
| Taxonomia | `designStructure.ts` | Hierarquia Dia > Peça antecipa e mascara outras estruturas | Separar atributos estruturais da elegibilidade do modelo; adicionar classificações hierárquico-cruzadas |
| Incidência | `designStructure.ts` | Calcula Peça×Analista, Peça×Dia e Analista×Dia | Preservar incidências; avaliar conectividade e células antes de selecionar o método |
| Adaptador | `parameters/dimensional.ts` | Concatena analistas na mesma lista de réplicas | Construir observações mantendo Dia, Peça, Analista e réplica |
| Motor | `nested.ts` | Modelo aninhado de três níveis | Manter para controles genuinamente aninhados; não usar para AN-05 multi-analista |
| Motor misto | `mixedAnova.ts` | Modelo Fabricante > Agulha × Analista × Dia | Avaliar equivalência matemática antes de reutilização; não presumir compatibilidade |
| Resultados | `parameters/dimensional.ts` | Resultado rotulado como ANOVA aninhada Dia > Peça > Réplica | Identificar explicitamente modelo, componentes, termos, limitações e método de estimação |
| Testes | `nested-dimensional.test.ts` e arquivo AN-05 | Controle nested-dia de um analista; novos testes de caracterização | Preservar controle positivo e adicionar testes de integração e comparação numérica |
| Relatórios/UI | Consumidores dos resultados do módulo dimensional | Não mapeados exaustivamente nesta etapa | Localizar todos os consumidores de `results.study`, `results.nested`, `diagnosis.classification` e `suggestedModel` antes de alterar contratos |

## 7. Identidade da peça e relação com Dia — decisão D03 aplicada

A decisão AN05-D03 foi ratificada: `partId` identifica a peça física de forma única dentro da validação e não inclui o dia. A mesma peça conserva o mesmo `partId` quando medida em dias diferentes.

Consequências para o diagnóstico:
- `partId` observado em exatamente um dia caracteriza, estruturalmente, uma peça alocada a um único dia (candidato a Peça(Dia));
- o mesmo `partId` observado em mais de um dia caracteriza peça acompanhada ao longo do tempo (Peça×Dia/medidas repetidas), não devendo ser duplicado artificialmente por dia;
- incidência parcial entre Peça e Dia caracteriza cruzamento incompleto/desbalanceado;
- `partId` ausente ou ambíguo impede classificar automaticamente o cenário.

A matriz Peça×Dia deve ser construída com os IDs persistentes e usada em conjunto com as matrizes Peça×Analista, Analista×Dia e células Peça×Analista×Dia. A classificação estrutural não garante, por si só, identificabilidade dos efeitos. A especificação teórica anterior e seus EMS para Peça(Dia) aplicam-se somente ao cenário de peças distintas por dia; o cenário de peças acompanhadas exige modelo, covariância e validação próprios.

## 8. Plano técnico recomendado

**Fase A — fechar contrato, sem código**
1. Aplicar D01–D04 ao contrato e distinguir os cenários Peça(Dia) e Peça×Dia a partir da matriz de incidência.
2. Definir a taxonomia de diagnóstico e campos estruturais sem quebrar consumidores existentes.
3. Definir o contrato de observação do modelo AN-05.
4. Demonstrar a equivalência (ou não) com o motor misto existente.
5. Definir método de estimação para desenhos balanceados e desbalanceados.

**Fase B — implementação isolada, após autorização**
1. Implementar diagnóstico e classificação.
2. Implementar adaptador que não descarte Analista.
3. Implementar/ligar o motor estatístico validado.
4. Preservar a rota aninhada simples para o controle positivo.
5. Adicionar testes unitários, integração, regressão e referências numéricas independentes.

**Fase C — evidência**
1. Executar T01, T03, C02–C07 e controles positivos/negativos.
2. Comparar componentes, resíduos, GL, intervalos e diagnósticos com referência independente.
3. Executar typecheck, suíte completa e build.
4. Atualizar rastreabilidade e submeter PR para revisão.

## 9. Decisão de governança

A correção é de duas camadas no mínimo: diagnóstico estrutural e adaptador de dados. Não se deve encerrar AN-05 corrigindo somente a ordem das condições em `designStructure.ts`.

Esta análise não altera código de produção, não fecha o achado, não aprova reutilização de `mixedAnova.ts` e não autoriza merge. A implementação depende de decisão explícita após aprovação do contrato matemático e de integração.
