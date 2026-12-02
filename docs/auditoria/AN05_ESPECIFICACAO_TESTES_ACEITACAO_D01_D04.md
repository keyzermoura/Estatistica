# AN-05 — Especificação de testes de aceitação D01–D04

- **Data:** 2026-12-01
- **Status:** proposta documental para revisão; não executada e não aprovada como evidência de conformidade.
- **Dependência documental:** PR #14 — Matriz integrada de rastreabilidade e reauditoria D01–D04.
- **Branch de referência do código auditado:** `fix/an05-lote-1-integridade-dados`, head `8387c9dccf1e2756cdc4c493fc0a5679daf584a0`.
- **Escopo:** especificar testes de regressão para Analista, Equipamento, identidade da peça, réplica explícita e barreira de elegibilidade analítica.
- **Fora do escopo:** corrigir código, escolher delineamento, definir mensurando físico, tolerância ou margem Δ_A, executar C13 ou liberar AN-05.

## 1. Objetivo e princípio de aceitação

Esta especificação transforma os achados da reauditoria em testes objetivos. A implementação só poderá ser considerada aderente quando os testes aplicáveis forem implementados, executados no código candidato, aprovados em CI e vinculados aos requisitos/decisões correspondentes.

**Não confundir:**
1. teste especificado;
2. teste implementado;
3. teste executado;
4. teste aprovado;
5. requisito validado.

Este documento está no estágio 1. Não constitui evidência de aprovação dos estágios seguintes.

## 2. Pré-condições e dados de teste

Usar fixtures sintéticas e determinísticas, identificadas como dados de teste, sem tratá-las como observações reais ou como definição do mensurando.

Fixture-base recomendada:
- validação: `VAL-AN05-TST-01`;
- mensurando: identificador e versão fictícios, explícitos no fixture;
- peça: `PART-001`, com ID persistente `partRecordId`;
- analistas: `AN-01` e `AN-02`;
- equipamento: `EQ-01` e `EQ-02`;
- dias: `D-01` e `D-02`;
- réplicas: inteiros positivos explícitos;
- valores: números sintéticos sem significado metrológico.

A fixture deve ser clonável e alterável de forma controlada para testes metamórficos. Nenhum limite de aceitação dimensional deve ser inferido desses valores.

## 3. Testes de aceitação D01 — Analista obrigatório e independente

| ID | Cenário | Resultado esperado | Critério de aprovação |
|---|---|---|---|
| AN05-D01-01 | Linha com Analista vazio e Equipamento preenchido | Coleta/validação rejeita a linha | Erro explícito de Analista obrigatório; nenhum nível de Analista é criado |
| AN05-D01-02 | Chamada direta de `diagnoseDesignStructure` com Analista vazio | Diagnóstico inelegível ou erro controlado | Não substitui Analista por Equipamento, “Operador” ou qualquer constante |
| AN05-D01-03 | Analista nulo/indefinido e Equipamento preenchido no adaptador mixed | Adaptador bloqueia ou retorna erro de integridade | Nenhuma observação é rotulada com Equipamento como Analista |
| AN05-D01-04 | Alterar apenas o Equipamento mantendo Analista e demais dados idênticos | Estrutura, estimativas e conclusões estatísticas permanecem invariantes | Diferenças apenas em metadados/relatório de equipamento; nenhuma mudança em fator Analista |
| AN05-D01-05 | Dois analistas válidos com o mesmo equipamento | Permanecem dois níveis distintos de Analista | Contagem de analistas igual a dois |
| AN05-D01-06 | Mesmo Analista usando equipamentos diferentes | Continua sendo o mesmo nível de Analista | Equipamento não divide artificialmente o fator Analista |

## 4. Testes de aceitação D02 — Equipamento como metadado

| ID | Cenário | Resultado esperado | Critério de aprovação |
|---|---|---|---|
| AN05-D02-01 | Equipamento ausente, Analista presente | Não cria fator substituto nem invalida Analista por ausência de equipamento, salvo requisito instrumental independente | Analista continua identificado; ausência de equipamento é reportada conforme regra própria |
| AN05-D02-02 | Equipamento alterado em todas as observações, sem alterar Analista | Diagnóstico fatorial idêntico | Igualdade de níveis, incidências, classificação e estimandos |
| AN05-D02-03 | Duplicidade de Réplica com equipamento diferente, mas mesma validação × peça × Analista × dia × Réplica | Duplicidade detectada | Equipamento não integra a chave de unicidade |
| AN05-D02-04 | Mesmo Analista, mesmo equipamento e peças distintas | Peças continuam sendo unidades distintas | Equipamento não substitui identidade de peça nem altera contagem de peças |

## 5. Testes de aceitação D03 — Identidade persistente da peça

| ID | Cenário | Resultado esperado | Critério de aprovação |
|---|---|---|---|
| AN05-D03-01 | Mesma peça registrada em dias distintos na mesma validação e mensurando | Mantém o mesmo `partRecordId` | Identidade técnica idêntica em todas as observações da peça |
| AN05-D03-02 | Mesmo código textual de peça em validações diferentes | Não presume identidade global entre validações | Identidades permanecem no escopo definido pela regra de unicidade |
| AN05-D03-03 | Mesmo `partRecordId` associado a códigos/validações incompatíveis | Integridade rejeita a associação | Nenhuma união silenciosa de unidades experimentais |
| AN05-D03-04 | Reordenação das linhas de entrada | Associação da medição à peça não muda | O vínculo decorre do identificador persistente, não da posição da linha |
| AN05-D03-05 | Mudança de versão do mensurando | Observação preserva a versão originalmente aplicável | Nenhuma atualização retroativa do significado da observação |
| AN05-D03-06 | Código textual igual, mas `partRecordId` distinto | Não agrega como a mesma peça | Consumidor analítico respeita identidade técnica e escopo |

## 6. Testes de aceitação D04 — Réplica explícita

| ID | Cenário | Resultado esperado | Critério de aprovação |
|---|---|---|---|
| AN05-D04-01 | Réplica ausente, nula, zero, negativa ou fracionária | Rejeição/inelegibilidade | Nenhuma réplica é inferida nem recebe default |
| AN05-D04-02 | Mesma célula com réplicas 1 e 2 | Ambas são preservadas | Modelo recebe exatamente os identificadores explícitos |
| AN05-D04-03 | Mesma validação × peça × Analista × dia × réplica repetida | Duplicidade bloqueada | Erro aponta a célula e as ocorrências conflitantes |
| AN05-D04-04 | Mesma réplica em analistas diferentes | Aceita quando as demais dimensões definem células distintas | A chave inclui Analista |
| AN05-D04-05 | Mesma réplica em dias diferentes | Aceita quando as demais dimensões definem células distintas | A chave inclui Dia |
| AN05-D04-06 | Sequência 1 e 3 na mesma célula | Lacuna sinalizada, sem renumeração | Réplica 3 continua 3; ausência de 2 é reportada |
| AN05-D04-07 | Importar réplicas fora da ordem (2 antes de 1) | Identificadores permanecem 2 e 1 | Nenhuma reconstrução por ordem de iteração |
| AN05-D04-08 | Reordenar aleatoriamente as linhas | Dados e estimandos invariantes, quando o modelo for estimável | Ordem de importação não altera identidade da réplica ou resultado |
| AN05-D04-09 | Adaptador nested recebe observações com Analistas distintos | Não mistura analistas nem os rebatiza como Dias/Operadores | Mapeamento explícito de todos os fatores do delineamento aprovado |
| AN05-D04-10 | Adaptador mixed recebe réplica explícita | Transfere `measurement.replicate` sem reconstrução | Valor de saída idêntico ao valor de entrada |

## 7. Testes de barreira analítica e integração

| ID | Camada | Cenário | Resultado esperado |
|---|---|---|---|
| AN05-GATE-01 | Serviço/entrada do módulo | Invocar análise diretamente com Analista ausente | Bloqueio controlado antes de estimativas |
| AN05-GATE-02 | Serviço/entrada do módulo | Invocar análise com réplica ausente ou duplicada | Bloqueio controlado antes de estimativas |
| AN05-GATE-03 | Serviço/entrada do módulo | Registro legado incompleto | Não entra silenciosamente no modelo |
| AN05-GATE-04 | Integração | Fluxo de cadastro → persistência → diagnóstico → adaptador | Identidades e fatores preservados em todas as transições |
| AN05-GATE-05 | Integração | Dados com Equipamento alterado | Resultados analíticos invariantes |
| AN05-GATE-06 | Integração | Dados reordenados | Resultados analíticos invariantes |
| AN05-GATE-07 | Integração | Mensurando com versão diferente | Observações não são combinadas sem regra explícita de comparabilidade |

## 8. Bloqueio de desenho — condição prévia para adaptar o modelo

A auditoria identificou tensão entre a regra de identidade da peça ao longo de dias e a hipótese do adaptador `dimensionalNestedDayStudy` de peças aninhadas em Dia.

Antes de escrever testes de resultado estatístico para esse adaptador, a especificação do delineamento deverá declarar e aprovar uma das estruturas aplicáveis, ou outra estrutura devidamente justificada:

- **Peça repetida entre dias:** a mesma unidade experimental é observada em mais de um dia; o modelo deve representar a repetição/estrutura de dependência correspondente.
- **Peças distintas aninhadas em dia:** cada peça pertence a um único dia; não se pode afirmar que a mesma peça foi medida novamente em outro dia.

Os testes AN05-D03-01 e AN05-D04-09 devem verificar a estrutura escolhida, mas não a escolhem. Não presumir que identidade persistente significa automaticamente cruzamento estatístico, nem que o nome “nested” no código prova adequação do modelo.

Enquanto essa decisão estiver pendente:
- testes de integridade, identidade, ausência de fallback e preservação de réplica podem ser implementados;
- testes de estimandos/ANOVA/variâncias do adaptador nested ficam bloqueados;
- não executar ou declarar C13 confirmatório.

## 9. Critérios transversais de qualidade

Todos os testes devem observar:
1. **Determinismo:** mesma fixture e mesma versão de código produzem o mesmo resultado.
2. **Isolamento:** cada teste altera uma única condição, salvo testes explicitamente fatoriais.
3. **Rastreabilidade:** cada caso aponta para D01–D04, requisito, função/camada e evidência CI.
4. **Sem efeitos colaterais:** testes não alteram dados reais nem arquivos de produção.
5. **Falha explícita:** entradas inelegíveis não geram estimativas silenciosamente.
6. **Metamorfismo:** reordenar linhas ou alterar somente Equipamento não deve mudar resultados analíticos.
7. **Reprodutibilidade:** registrar versão, fixture, comando, resultado e artefato da execução.
8. **Separação de evidências:** teste unitário aprovado não substitui integração; CI verde não substitui aprovação estatística/metrológica.

## 10. Matriz de rastreabilidade

| Decisão | Casos principais | Camadas a cobrir | Bloqueio atual |
|---|---|---|---|
| D01 | D01-01 a D01-06 | Validação, diagnóstico, adaptadores, integração | Fallback em `designStructure.ts` e fallback nullish no adaptador mixed |
| D02 | D02-01 a D02-04 | Validação, diagnóstico, adaptadores | Garantir que nenhum consumidor trate equipamento como fator |
| D03 | D03-01 a D03-06 | Schema, repositório, adaptadores, versionamento | Comprovar consumo de `partRecordId` e versão do mensurando |
| D04 | D04-01 a D04-10 | Validação, adaptadores, modelos | Nested ignora réplica; mixed a reconstrói |
| Gate analítico | GATE-01 a GATE-07 | Serviço, API interna, integração | Barreira única ainda não demonstrada |

## 11. Plano de execução sugerido

**Lote 2A — Integridade analítica e fatores (sem escolha de modelo):**
- AN05-D01-01 a D01-06;
- AN05-D02-01 a D02-04;
- AN05-D04-01 a D04-08;
- AN05-GATE-01 a GATE-03.

**Lote 2B — Identidade e integração:**
- AN05-D03-01 a D03-06;
- AN05-GATE-04 a GATE-07.

**Lote 3 — Adaptadores e validação do modelo:**
- AN05-D04-09 e D04-10;
- testes específicos de estrutura, estimandos, componentes de variância e inferência, somente após decisão formal do delineamento e revisão estatística independente.

## 12. Condições para considerar a entrega concluída

A entrega de testes somente poderá ser proposta para aceite quando:
- todos os casos aplicáveis estiverem implementados;
- casos bloqueados por decisão de delineamento estiverem explicitamente marcados como bloqueados, sem falsos resultados positivos;
- testes negativos provarem que dados inválidos não geram estimativas;
- testes metamórficos provarem invariância à ordem e ao Equipamento;
- CI completa estiver aprovada na branch candidata;
- relatório relacionar cada ID de teste ao commit, arquivo, comando e resultado;
- revisão técnica aprovar a coerência estatística dos testes do Lote 3.

## 13. Estado e limites desta especificação

- **Documento criado:** especificação de aceitação D01–D04.
- **Testes implementados por este documento:** nenhum.
- **Código alterado:** nenhum.
- **Delineamento escolhido:** não.
- **D05 ratificada:** não.
- **Δ_A definido:** não.
- **C13 executado:** não.
- **AN-05 liberado:** não.

Próxima ação após revisão deste documento: detalhar os testes do Lote 2A no nível de fixtures, funções, asserts e localização sugerida no projeto, sem ainda modificar o motor estatístico.

## 14. Detalhamento executável do Lote 2A — fixtures, funções e asserts

### 14.1 Convenções reais do projeto

A branch de referência usa **Vitest**: o script de pacote é `npm test` (`vitest run`). Os testes ficam em diretórios `__tests__`, importam `describe`, `expect` e `it` de `vitest` e usam factories locais. Não é necessária nova infraestrutura.

Arquivos existentes indicados:
- `src/lib/__tests__/validation.test.ts`: validação AN-05, réplica e duplicidade;
- `src/stats/__tests__/design-structure.test.ts`: diagnóstico de estrutura e fatores;
- `src/stats/__tests__/dimensional-profile.test.ts`: integração do perfil dimensional, após confirmar a função pública de entrada aplicável.

### 14.2 Contratos constatados na branch auditada

- `validateAn05MeasurementData(rows)` retorna `string[]`; `assertAn05MeasurementData(rows)` lança `Error`.
- `validateAn05ReplicateSequence(rows)` retorna avisos de lacuna e não renumera.
- `diagnoseDesignStructure(measurements, options?)` retorna `DesignDiagnosis`. Atualmente usa `m.analyst || m.equipment || 'Operador'` em vários pontos.
- `needleMixedAnovaStudy(context)` usa `m.analyst ?? m.equipment` e reconstrói réplica por contador da ordem de iteração. Este adaptador fica fora da correção do Lote 2A.
- O tipo `Measurement` declara `analyst: string`, `equipment: string` e `replicate: number | null`. Casos com `null`/ `undefined` em Analista devem ser criados como dados de runtime malformados no limite da função, sem enfraquecer o tipo de domínio.

A validação da coleta já tem cobertura, mas não prova proteção contra chamada direta aos módulos estatísticos. A barreira deve ser exercitada na entrada pública da análise, e não somente na tela.

### 14.3 Fixture determinística

Seguir o padrão da factory `createMockMeasurement` já existente em `design-structure.test.ts`. Criar fixture pequena e balanceada com IDs de medição únicos:

| Campo | Níveis |
|---|---|
| validationId | VAL-AN05-TST-01 |
| partId | P-01, P-02 |
| analyst | A-01, A-02 |
| day | D-01, D-02 |
| equipment | EQ-01 |
| replicate | 1, 2 |
| value | 10.00 e 10.01 (sintéticos) |

Para casos inválidos, clonar uma linha e alterar somente o campo sob teste. Valores não representam tolerância, mensurando ou critério metrológico.

### 14.4 D01 — casos executáveis

**Arquivo:** `src/stats/__tests__/design-structure.test.ts`, com casos de validação em `src/lib/__tests__/validation.test.ts`.

| ID | Arrange / Act | Assert |
|---|---|---|
| D01-01 | `analyst: ''`, `equipment: 'EQ-01'`; chamar `validateAn05MeasurementData` | Problema de Analista obrigatório e mensagem de que Equipamento não o substitui |
| D01-02 | Mesma linha; chamar `assertAn05MeasurementData` | Lança erro; nenhum nível substituto é produzido |
| D01-03 | Enviar medição de runtime sem Analista diretamente a `diagnoseDesignStructure` | Inelegibilidade ou erro controlado; nunca conta EQ-01/“Operador” como Analista. O contrato exato de retorno deve ser definido antes do teste final |
| D01-04 | Diagnosticar fixture e cópia que difere somente em `equipment` | Mesmas contagens, incidências, classificação e elegibilidade |
| D01-05 | Dois Analistas distintos usando o mesmo Equipamento | Dois níveis de Analista |
| D01-06 | Mesmo Analista usando dois Equipamentos | Um nível de Analista |

Teste metamórfico central: comparar o diagnóstico original com o diagnóstico após alterar somente Equipamento. Se futuramente houver metadados de Equipamento no objeto de diagnóstico, comparar explicitamente fatores, incidências, classificação e elegibilidade, não esse metadado.

**Ponto crítico:** D01-03 não pode passar apenas porque o diagnóstico retorna zero Analistas e ainda oferece uma classificação utilizável. A implementação deve impedir resultado analítico elegível fabricado. Pode fazê-lo por rejeição explícita no diagnóstico ou por barreira obrigatória anterior, mas o contrato precisa ser único e testado em todas as entradas públicas.

### 14.5 D02 — casos executáveis

**Arquivos:** `src/stats/__tests__/design-structure.test.ts` e `src/lib/__tests__/validation.test.ts`.

| ID | Arrange / Act | Assert |
|---|---|---|
| D02-01 | Analista presente; Equipamento vazio/ausente em dado de runtime | Analista permanece identificado; Equipamento não cria fator substituto |
| D02-02 | Diagnosticar fixture original e cópia com Equipamentos alterados | Contagens de Analistas/Peças/Dias, incidências, classificação e elegibilidade idênticas |
| D02-03 | Duplicar linha mantendo validação × peça × Analista × Dia × Réplica, mas mudar Equipamento | Duplicidade detectada; Equipamento não integra chave |
| D02-04 | Mesmo Equipamento em peças distintas | Peças continuam unidades distintas; Equipamento não é identidade de peça |

Os testes existentes já cobrem não substituição de Analista e exclusão de Equipamento da chave de duplicidade. O acréscimo prioritário é a invariância do diagnóstico, além de completar asserts da chave de unicidade.

### 14.6 D04 — integridade da réplica, sem teste de modelo

**Arquivo:** `src/lib/__tests__/validation.test.ts`.

Já há cobertura na branch para réplica zero/negativa/fracionária/nula/indefinida, duplicidade na mesma célula, réplicas iguais em células distintas, lacuna 1–3, ausência de renumeração e sequência separada por Analista. Completar com:
1. `''`, string numérica e `NaN` rejeitados quando puderem chegar por planilha/API;
2. mesma réplica em Dia diferente aceita;
3. mesma réplica em peça diferente aceita;
4. mesma réplica em Analista diferente aceita;
5. alterar Equipamento não remove nem cria duplicidade;
6. permutar linhas preserva inconsistências por identidade lógica (normalizar a ordem das mensagens);
7. lacuna permanece identificada independentemente da ordem de entrada;
8. número explícito da réplica é preservado, sem completar lacunas.

Esses casos verificam integridade, não provam validade de estimadores nem autorizam tratar réplica como índice de matriz.

### 14.7 Gate analítico — teste a ser amarrado à API real

A branch contém fluxo de perfil dimensional e a função `dimensionalRepeatabilityAnalysis`, mas a reauditoria não demonstrou uma barreira universal que proteja todas as chamadas diretas. A tela `StepAnalysis` não pode ser o único ponto de controle.

Antes de fixar o arquivo do teste, localizar e declarar a função pública que orquestra cada rota de análise. Critérios:
- Analista ausente: nenhum adaptador é chamado e a saída é inelegível;
- réplica inválida/duplicada: nenhuma estimativa é produzida;
- legado `incomplete_legacy`: não entra silenciosamente no cálculo por chamada direta;
- dado válido: segue para o fluxo existente; alterar apenas Equipamento não altera resultado analítico.

Não inventar nome de serviço ou propriedade de retorno. Se não houver ponto único, a implementação deverá centralizar a barreira ou demonstrar cobertura equivalente em todas as entradas públicas.

### 14.8 Ordem de implementação recomendada

1. Completar D01-01/02, D02-03 e D04 no arquivo de validação, aproveitando os contratos existentes.
2. Implementar D01-03 a D01-06 e D02-01/02 no teste de diagnóstico; os casos de fallback devem falhar no código atual.
3. Definir e testar o gate universal antes de alterar adaptadores.
4. Manter D04-09/D04-10 e testes de ANOVA/estimandos fora do Lote 2A.
5. Na branch candidata, executar e registrar `npm test`, `npm run typecheck`, `npm run lint` e `npm run build`. Especificação documental não equivale a CI aprovado.

### 14.9 Limites

- Esta seção não altera código nem implementa/executa testes.
- D01-03 depende de contrato explícito de inelegibilidade; fallback silencioso é proibido.
- Gate depende de localizar/definir as entradas públicas universais.
- Delineamento peça repetida entre dias versus peças aninhadas em dia permanece pendente; testes de estimandos do nested continuam bloqueados.
- Não define mensurando, tolerância ou Δ_A; não ratifica D05, não executa C13 e não libera AN-05.
