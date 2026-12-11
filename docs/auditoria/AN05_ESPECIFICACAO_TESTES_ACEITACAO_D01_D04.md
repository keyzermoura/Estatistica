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

## 15. Reauditoria de implementação D03/D04 — Lote 2B

**Data da reauditoria:** 2026-12-10  
**Branch de código inspecionada:** `test/an05-lote-2a-d01-d02`  
**Commit inspecionado:** `a6ef35b810cb90e1abdc510b12d3e383fcfd2304`  
**Natureza:** inspeção estática do código e dos testes. A CI do commit candidato foi posteriormente confirmada como aprovada (run `48590175643`); isso não equivale à aprovação do Lote 2B.

### 15.1 Resultado executivo

A inspeção encontrou dois pontos de atenção que impedem considerar D03/D04 cobertos de ponta a ponta:

1. **D03 — identidade persistente:** `Measurement` contém `partRecordId`, e o repositório valida o vínculo com cadastro controlado. Entretanto, os consumidores estatísticos inspecionados agrupam peças por `partId` (código textual), não pelo identificador persistente.
2. **D04 — réplica explícita:** a validação de entrada preserva e valida `replicate`, mas os adaptadores observados não preservam uniformemente esse campo: o adaptador mixed calcula réplica por contador de iteração e o adaptador nested organiza valores por ordem de chegada sem transferir o identificador explícito da réplica ao objeto de observação.

Esses achados não provam que os resultados estatísticos atuais estejam numericamente errados em todos os cenários. Demonstram, porém, que a cadeia de identidade/réplica ainda não está comprovadamente preservada entre persistência e adaptadores.

### 15.2 D03 — evidência e risco

**Evidência observada no código:**
- `src/lib/types.ts`: `Measurement` declara `partId` e `partRecordId`.
- `src/lib/repository.ts`: `assertVerifiedPartReferences` exige `partRecordId` para medições completas e verifica se o registro pertence à validação, está verificado e tem código compatível com `partId`.
- `src/stats/designStructure.ts`: a incidência, cobertura e contagem de peças são construídas a partir de `partId`.
- `src/stats/parameters/dimensional.ts`: o Gage R&R constrói níveis e chaves de célula com `partId`; o adaptador mixed usa `partId` como identificador da agulha; o adaptador nested agrupa peças por `partId`.

**Risco:** a persistência mantém uma identidade técnica explícita, mas a análise depende de um rótulo textual. A unicidade atual do código pode reduzir colisões dentro de uma validação, mas não substitui o contrato de identidade persistente, nem comprova invariância a renomeação, importação, mapeamento ou reordenação.

**Critério requerido para aceite D03:**
- usar `partRecordId` como chave técnica interna quando a medição estiver vinculada a cadastro controlado;
- manter `partId` apenas como rótulo de apresentação/relatório;
- rejeitar, ou colocar em fluxo explícito de reconciliação, medições completas sem `partRecordId`;
- tratar registros históricos `incomplete_legacy` conforme o fluxo de reconciliação, sem inventar identidade;
- verificar que uma mesma identidade persistente não é duplicada por mudança de rótulo e que identidades distintas não são agregadas por coincidência textual.

**Testes adicionais propostos:**
- `AN05-D03-07`: mesmo `partRecordId`, mesmo mensurando/validação, rótulo alterado de modo controlado — permanece uma unidade experimental, com rótulo atualizado apenas para apresentação, se a alteração for autorizada.
- `AN05-D03-08`: `partRecordId` distintos — permanecem unidades distintas mesmo se uma fixture malformada repetir o mesmo `partId`; a integridade deve rejeitar a colisão antes da análise.
- `AN05-D03-09`: reordenação das observações — vínculo e agrupamento por `partRecordId` permanecem invariantes.
- `AN05-D03-10`: referência de peça pertencente a outra validação ou não verificada — bloqueio antes do cálculo.
- `AN05-D03-11`: observação histórica sem identidade persistente — não participa de análise confirmatória até reconciliação documentada.

### 15.3 D04 — evidência e risco

**Evidência observada no código:**
- `src/lib/repository.ts` persiste `replicate` e a validação de AN-05 verifica valores positivos e duplicidade por célula.
- `needleMixedAnovaStudy`, em `src/stats/parameters/dimensional.ts`, mantém um contador por combinação de fabricante × peça × analista × dia e atribui `replicate` pelo número de observação encontrado durante a iteração.
- `dimensionalNestedDayStudy` agrupa medições por dia e peça e constrói vetores com os valores na ordem de entrada; a réplica explícita não é enviada ao adaptador nested como identificador da observação.

**Risco:** a validação pode aceitar uma sequência explícita, mas o adaptador pode reconstruir ou descartar sua identidade. A ordem de importação/iteração passa a influenciar o identificador de réplica no adaptador mixed. No nested, a matriz de valores não demonstra qual réplica explícita originou cada posição.

**Critério requerido para aceite D04:**
- transportar `measurement.replicate` sem renumeração para cada observação adaptada;
- quando o formato do motor exigir matrizes posicionais, construir essas matrizes por ordenação explícita e documentada do identificador de réplica, preservando também o vínculo observação–réplica;
- rejeitar lacunas/desbalanceamento quando o método exigir balanceamento; não preencher lacunas silenciosamente;
- demonstrar invariância à permutação da ordem das linhas;
- manter bloqueada a validação estatística do adaptador nested até a decisão formal entre peça repetida entre dias e peça aninhada em dia.

**Testes adicionais propostos:**
- `AN05-D04-11`: permutar a ordem das observações — cada réplica continua vinculada ao mesmo valor/peça/analista/dia.
- `AN05-D04-12`: entrada com réplicas explícitas 2 e 1 em ordem invertida — adaptador recebe 2 e 1, sem renumerar por posição.
- `AN05-D04-13`: entrada com lacuna 1 e 3 — não criar réplica 2; retornar bloqueio/aviso conforme contrato do método.
- `AN05-D04-14`: entrada com duplicidade de réplica na mesma célula — nenhuma estimativa é produzida.
- `AN05-D04-15`: verificar separadamente o mapeamento de réplica no adaptador mixed e no nested, sem presumir que o mesmo formato de dados é adequado a ambos.

### 15.4 Dependências e decisão de delineamento

A correção de D03 (chave persistente) pode ser especificada e testada sem escolher entre desenho cruzado e aninhado, desde que não altere estimandos.

A correção de D04 deve preservar o identificador explícito em qualquer adaptador, mas a interpretação estatística da réplica e a estrutura da matriz nested dependem da decisão formal do delineamento. Portanto:
- é permitido corrigir transporte e rastreabilidade do identificador;
- não é permitido inferir que o transporte do identificador valida o modelo nested;
- não é permitido executar C13 ou liberar AN-05 com base apenas nessa correção.

### 15.5 Estado após a reauditoria

| Item | Estado |
|---|---|
| D01/D02 — implementação base | Revisada estaticamente; testes adicionais foram acrescentados |
| CI do commit integrado anterior `581853e` | Aprovada |
| CI do commit atual `a6ef35b` | Aprovada — run `48590175643` (Typecheck, 368 testes em 34 arquivos e build) |
| D03 — identidade persistente consumida pela análise | Lacuna identificada |
| D04 — réplica explícita preservada nos adaptadores | Lacuna identificada |
| Delineamento peça repetida × peça aninhada | Pendente de decisão |
| C13 confirmatório | Bloqueado |
| Liberação AN-05 | Não autorizada |

**Próxima atividade:** preparar correção isolada do consumo de `partRecordId` e do transporte de `replicate`, com testes metamórficos de identidade e ordem, sem alterar estimandos ou selecionar o delineamento. A implementação deverá ocorrer em branch própria, baseada na candidata Lote 2A, após confirmação da CI dessa candidata.


## 16. Reauditoria do Lote 2B após implementação — resultado e pendências

**Data:** 2026-12-10  
**PR de implementação:** #18 — [Lote 2B — identidade persistente e réplica explícita](https://github.com/keyzermoura/Estatistica/pull/18)  
**Branch:** `fix/an05-lote-2b-identidade-replicas`  
**Commit da branch:** `f3f3e0f4b7bd050814693560e9cf2d994b1aeb88`  
**Natureza:** revisão estática do patch, dos testes e do resultado de CI. Não representa aprovação estatística/metrológica nem aceite final do lote.

### 16.1 Evidência de execução

A execução GitHub Actions **CI #48607411973** terminou com conclusão `success`. O job `build-and-test` concluiu com sucesso os passos de instalação, Typecheck, testes, build de produção e encerramento. A execução está associada ao commit candidato da PR #18.

A PR #18 permanece Draft e aberta. Não houve merge. A aprovação de CI comprova apenas que as verificações automatizadas configuradas passaram; não comprova a validade do modelo nested, a adequação dos estimandos ou a liberação do AN-05.

### 16.2 Aderência observada no código e nos testes

| Requisito | Implementação observada | Evidência de teste na PR #18 | Resultado desta revisão |
|---|---|---|---|
| D03 — chave técnica persistente | `partIdentityKey` usa `partRecordId` quando disponível e fallback `legacy:` para código textual | IDs distintos com mesmo rótulo no diagnóstico; invariância à reordenação; rejeição de um ID com rótulos divergentes | Parcial: diagnóstico e chaves intermediárias usam ID; há perda de identidade na conversão para rótulos do motor nested (ver 16.3) |
| D04 — réplica no adaptador mixed | `needleMixedAnovaStudy` transporta `measurement.replicate` e `runOrder`, sem contador substituto | réplica ausente, duplicada e invariância à permutação | Aderente no escopo testado; falta ampliar cobertura de lacunas e da identidade de peça no resultado |
| D03/D04 — adaptador nested | Agrupa por chave técnica, ordena valores pela réplica explícita e rejeita réplica inválida/duplicada | IDs distintos entre dias com mesmo rótulo; reordenação; ausência e duplicidade | Parcial; os testes atuais não cobrem colisão de rótulo no mesmo dia nem lacunas explícitas |
| CI | Typecheck, testes e build | Run #48607411973 | Aprovada |

### 16.3 Achado residual — identidade técnica perde-se no adaptador nested

Em `dimensionalNestedDayStudy`, as peças são agrupadas inicialmente por `partIdentityKey`, mas `sampleLabels` é construído com o rótulo textual `partId` e enviado ao motor `gageRRNested`. O motor nested recebe rótulos de amostra e agrupa por esses rótulos; portanto, duas identidades persistentes diferentes no mesmo dia, caso tenham o mesmo `partId`, podem ser agregadas na camada do motor.

O teste atual cobre rótulos iguais em dias diferentes, situação compatível com a hierarquia Dia > Peça(Dia), mas não cobre duas identidades distintas com o mesmo rótulo dentro do mesmo dia.

**Correção requerida antes de considerar D03 integralmente coberta no nested:** transportar ao motor uma chave de amostra única derivada de `partRecordId` (ou chave técnica namespaced para legado), mantendo `partId` apenas como rótulo de apresentação. Acrescentar teste com dois IDs persistentes distintos no mesmo dia e o mesmo `partId`; o motor deve manter duas unidades experimentais, ou bloquear a entrada se a regra de integridade do cadastro proibir essa colisão.

### 16.4 Achado residual — lacunas de réplica no adaptador nested

O adaptador nested valida que cada réplica seja inteiro positivo e rejeita duplicidade; em seguida ordena as observações pelo número explícito e envia ao motor vetores posicionais. Não há, nesse adaptador, verificação explícita de sequência contígua (por exemplo, 1 e 3 sem 2). Assim, uma lacuna pode ser comprimida pela conversão em vetor, fazendo o motor receber posições sem conservar o número original da réplica.

**Correção requerida:** definir o contrato para lacunas. Se o método exigir sequência completa 1..r, rejeitar lacunas antes de montar a matriz; se lacunas forem admissíveis, preservar um mapeamento explícito entre posição, réplica e medição e comprovar que o estimador suporta o desbalanceamento. Não preencher ou renumerar silenciosamente. Criar teste AN05-D04-16 com réplicas 1 e 3 na mesma célula Dia × Peça.

### 16.5 Limite adicional — Gage R&R clássico e dimensão Dia

Na função `gageRRStudy`, a chave de célula usada para montar a matriz do motor clássico é Peça × Analista, embora a detecção de duplicidade inclua Dia. Observações da mesma Peça × Analista em dias diferentes podem, portanto, ser reunidas no mesmo vetor e ordenadas por réplica/`runOrder`. Esta revisão registra o risco como questão de escopo e delineamento a resolver antes de usar esse caminho em dados AN-05 com repetição entre dias; não altera o estimando nem declara o caminho inválido para todos os usos.

**Ação requerida:** esclarecer se o Gage R&R clássico aceita agregação de dias como réplicas ou se Dia deve integrar o modelo/chave de célula. Até essa decisão, não usar esta observação como autorização para análise confirmatória.

### 16.6 Plano de fechamento atualizado

1. Corrigir a perda de identidade persistente entre `partIdentityKey` e `sampleLabels` no adaptador nested e adicionar teste de colisão de rótulo dentro do mesmo dia.
2. Definir e testar o tratamento de lacunas de réplica no nested (AN05-D04-16), sem renumeração silenciosa.
3. Resolver formalmente o papel de Dia no caminho Gage R&R clássico, sem inferir que dias são réplicas.
4. Reexecutar CI na nova revisão da branch de código e registrar commit e run.
5. Reauditar a matriz D03/D04. Manter PR #18 Draft até revisão e aprovação explícita.

**Estado consolidado:** CI do commit `f3f3e0f` aprovada; D03 e D04 ainda não integralmente aceitas; modelo nested continua bloqueado por decisão formal de delineamento; Δ_A permanece pendente; C13 confirmatório bloqueado; AN-05 não liberado.


## 17. Correções subsequentes dos achados residuais — validação pendente

Após os achados das seções 16.3 e 16.4, foram aplicadas correções na branch da PR #18:

- **Commit `7cb3c883dc9788f65c316d11e81af172df0156e3`:** o adaptador nested passou a enviar ao motor rótulos de agrupamento compostos pelo rótulo de apresentação e pela chave técnica da peça. Isso impede que dois `partRecordId` distintos com o mesmo `partId` sejam colapsados pelo agrupamento textual do motor.
- **Commit `d9ef5ec3f481aa2ed5c2e26f014bd82e39e956f6`:** foram adicionados testes para duas identidades persistentes distintas com o mesmo rótulo no mesmo dia e para lacuna explícita de réplica (1 e 3). O adaptador nested agora rejeita sequência não contígua antes de construir a matriz posicional.

**Estado da evidência:** as alterações estão na branch `fix/an05-lote-2b-identidade-replicas`, PR #18. A CI para o novo head ainda precisa ser localizada e concluída; portanto, estas correções estão implementadas no repositório, mas ainda não estão validadas por CI nesta revisão.

**Ressalvas mantidas:**
- A identificação por chave composta resolve a colisão de agrupamento no motor, mas não substitui a decisão institucional sobre o delineamento nested.
- A questão de Dia no caminho Gage R&R clássico, registrada em 16.5, permanece pendente de decisão; não foi alterada.
- A PR #18 permanece Draft; não houve merge.
- C13 confirmatório permanece bloqueado e AN-05 não está liberado.


## 18. Resultado final da CI da revisão corrigida e auditoria de qualidade transversal

**PR #18 — head:** `d9ef5ec3f481aa2ed5c2e26f014bd82e39e956f6`  
**CI:** [Run #48608298275](https://github.com/keyzermoura/Estatistica/actions/runs/48608298275) — conclusão `success`.

### 18.1 Resultado comprovado

- Typecheck: aprovado.
- Testes: **379 testes aprovados em 34 arquivos**.
- Build de produção: aprovado.
- Job completo e etapas de encerramento: concluídos com sucesso.

A execução foi disparada para a PR #18. O runner fez checkout do commit de merge temporário `c951915c8d7c6dcab29503b39aa31cd08186ef58`, que integra o head `d9ef5ec` à base da PR. Portanto, a evidência atesta a integração candidata PR18 + base atual naquele run; não é uma execução isolada somente do head.

### 18.2 Alertas de dependências identificados nos logs

Embora a CI tenha passado, a instalação reportou:
- `nanoid@6.0.2` declara suporte a Node `^22 || ^24 || >=26`, enquanto o workflow usa Node `20.20.2` (`EBADENGINE`).
- `npm ci` reportou **3 vulnerabilidades** no conjunto de dependências: 1 baixa, 1 alta e 1 crítica.

Esses alertas não causaram falha no job e não foram introduzidos ou corrigidos especificamente pelo Lote 2B. Entretanto, são pendências transversais de qualidade e segurança do repositório. Antes da liberação geral, recomenda-se executar `npm audit --json`, identificar pacote direto/transitivo e cadeia de dependência, avaliar correção compatível e alinhar a versão de Node do workflow ao requisito declarado pelas dependências. Não executar `npm audit fix` automaticamente sem análise de impacto e nova CI.

### 18.3 Parecer atualizado do Lote 2B

| Dimensão | Parecer |
|---|---|
| D03 — identidade técnica no diagnóstico e adaptador nested | Correções implementadas; testes específicos aprovados na CI integrada |
| D04 — réplica explícita mixed/nested | Validação de ausência, duplicidade e lacuna no nested; testes aprovados |
| Regressão automatizada | 379 testes / 34 arquivos aprovados |
| Typecheck e build | Aprovados |
| Segurança de dependências / runtime | Alertas pendentes; não bloqueiam a CI, mas exigem tratamento antes da liberação do produto |
| Delineamento nested | Não aprovado; depende de decisão formal cruzado longitudinal versus aninhado |
| Gage R&R clássico com múltiplos dias | Questão de especificação pendente: a matriz do adaptador agrega por Peça × Analista e não inclui Dia na chave da célula; não assumir que Dia equivale a réplica |
| Aprovação de PR / merge | Não realizada; PR #18 permanece Draft |

**Conclusão:** a revisão de código do Lote 2B passou na CI integrada e os dois achados de identidade/lacuna foram cobertos por testes. Isso permite encaminhar D03/D04 para revisão de aceite documental, mas não autoriza aprovar o delineamento, liberar C13/AN-05 ou fazer merge. Os alertas de dependências e a definição do papel de Dia continuam registrados como pendências separadas.


## 19. Matriz de aceite técnico D01–D04 — consolidação de evidências

**Data da consolidação:** 2026-12-11  
**Base documental:** implementação candidata Lote 2A (PR #16) e Lote 2B (PR #18), testes automatizados e execuções GitHub Actions identificadas abaixo.  
**Natureza:** matriz de aceite técnico parcial. Não constitui aprovação estatística/metrológica, decisão de delineamento ou liberação de AN-05.

### 19.1 Regras de interpretação

- **Aprovado no escopo testado:** implementação e testes cobrem o critério delimitado, e há CI aprovada para a revisão candidata.
- **Parcial:** há implementação/testes positivos, mas permanece lacuna de escopo, integração ou decisão técnica que impede aceite integral.
- **Pendente de decisão:** o comportamento correto depende de definição formal do delineamento ou do uso pretendido.
- **Não avaliado:** não há evidência suficiente para afirmar conformidade.

CI aprovada comprova somente a execução bem-sucedida dos comandos configurados. Não valida por si só o estimando, as hipóteses do modelo, a adequação metrológica ou o uso institucional.

### 19.2 Matriz consolidada

| Decisão | Critério de aceite técnico | Código / camada verificada | Evidência automatizada | CI vinculada | Resultado técnico |
|---|---|---|---|---|---|
| **D01 — Analista obrigatório e independente** | Ausência de Analista deve bloquear diagnóstico/adaptadores; Equipamento não pode substituí-lo; analistas distintos continuam distintos mesmo com equipamento compartilhado; um analista não pode ser fragmentado por equipamento. | `src/stats/designStructure.ts`; `src/stats/parameters/dimensional.ts`; gates de repetibilidade, reprodutibilidade, ANOVA mista e nested. | Testes de ausência de Analista no diagnóstico e nas rotas/adaptadores; testes de compartilhamento e alternância de Equipamento; verificação de dois níveis de Analista. | PR #16: run `48590175643`, commit `a6ef35b810cb90e1abdc510b12d3e383fcfd2304` — 368 testes / 34 arquivos, Typecheck e build aprovados. PR #18: run `48608298275` — suíte integrada de 379 testes / 34 arquivos aprovada. | **Aprovado no escopo testado.** Não equivale à aprovação de todos os fluxos externos/API ainda não cobertos por esses testes. |
| **D02 — Equipamento como metadado** | Alterar ou remover Equipamento, mantendo os demais fatores, não deve alterar estrutura fatorial/estimandos; Equipamento não integra a chave de unicidade da réplica nem substitui peça ou Analista. | Diagnóstico de estrutura e adaptadores dimensionais; validações de célula e fatores. | Teste metamórfico de alteração de Equipamento; Equipamento ausente com Analista preservado; duplicidade de réplica não pode ser mascarada por troca de equipamento; peças distintas permanecem distintas. | Runs `48590175643` e `48608298275`, conforme acima. | **Aprovado no escopo testado.** O tratamento de Equipamento como metadado permanece sujeito a requisitos instrumentais próprios que não fazem parte desta decisão. |
| **D03 — Identidade persistente da peça** | Quando houver cadastro controlado, `partRecordId` deve ser a chave técnica; `partId` é rótulo. IDs distintos não podem ser agregados por coincidência textual; a mesma identidade não pode aparecer com rótulos incompatíveis; a reordenação não pode mudar a unidade experimental. | `src/stats/designStructure.ts` (`partIdentityKey` e diagnóstico); `src/stats/parameters/dimensional.ts` (adaptadores Gage R&R, mixed e nested). | Testes de IDs persistentes distintos com rótulo igual; teste de inconsistência de rótulo para o mesmo ID; teste nested com rótulos iguais e IDs distintos no mesmo dia; invariância à reordenação. | PR #18, run `48608298275`, head `d9ef5ec3f481aa2ed5c2e26f014bd82e39e956f6`; execução integrada no merge candidate `c951915c8d7c6dcab29503b39aa31cd08186ef58`. | **Parcial.** A identidade persistente está coberta no diagnóstico e no adaptador nested pelos testes listados. Falta encerrar a revisão de todos os caminhos de consumo, especialmente o Gage R&R clássico e o impacto da dimensão Dia na formação das células. |
| **D04 — Réplica explícita** | Adaptadores devem transportar `measurement.replicate`; rejeitar ausência, invalidade e duplicidade; não renumerar pela ordem de entrada; tratar lacunas sem compressão silenciosa; resultados devem ser invariantes à permutação quando aplicável. | `src/stats/parameters/dimensional.ts`, adaptadores mixed e nested; validação de réplica e montagem da matriz nested. | Mixed: ausência, duplicidade e invariância à permutação. Nested: ausência, duplicidade, ordenação por réplica explícita, invariância à reordenação e rejeição da lacuna 1–3 antes da matriz. | PR #18, run `48608298275`, 379 testes / 34 arquivos; Typecheck e build aprovados. | **Parcial.** O transporte e as validações de réplica estão cobertos nos adaptadores testados. A interpretação estatística de réplica e Dia continua dependente da decisão de delineamento; não há aceite do modelo nested ou do Gage R&R clássico com múltiplos dias. |

### 19.3 Evidências rastreáveis

| Evidência | Identificação | O que comprova | O que não comprova |
|---|---|---|---|
| CI Lote 2A | Run [48590175643](https://github.com/keyzermoura/Estatistica/actions/runs/48590175643), commit `a6ef35b810cb90e1abdc510b12d3e383fcfd2304` | 368 testes em 34 arquivos, Typecheck e build aprovados na candidata D01/D02. | D03/D04 posteriores; validade estatística dos modelos; liberação AN-05. |
| CI integrada Lote 2B | Run [48608298275](https://github.com/keyzermoura/Estatistica/actions/runs/48608298275), head `d9ef5ec3f481aa2ed5c2e26f014bd82e39e956f6`, merge candidate `c951915c8d7c6dcab29503b39aa31cd08186ef58` | 379 testes em 34 arquivos, Typecheck e build aprovados na integração candidata PR #18 + base. | Execução isolada do head; aprovação formal das PRs; decisão sobre Dia; aceite metrológico. |
| Código e testes D03/D04 | PR #18, branch `fix/an05-lote-2b-identidade-replicas` | Implementação e testes de identidade persistente, réplica explícita, colisão de rótulo e lacuna no nested. | Que a hipótese de modelo nested seja adequada ao processo real. |

### 19.4 Riscos residuais e decisões necessárias

| ID | Risco / pendência | Impacto | Ação necessária antes do aceite integral |
|---|---|---|---|
| R-01 | Gage R&R clássico forma a matriz por Peça × Analista, enquanto a detecção de duplicidade também considera Dia. | Observações de dias diferentes podem ser reunidas no mesmo vetor como repetições, sem que Dia esteja representado como fator ou componente do delineamento. | Decidir formalmente se Dia é fator, bloco, ocasião de repetição ou se o estudo é de um único dia. Em seguida, revisar chave de célula, estimandos, graus de liberdade e testes. Não assumir que Dia equivale a réplica. |
| R-02 | Peça repetida entre dias versus peças distintas aninhadas em Dia permanece sem decisão formal. | A estrutura de dependência e os componentes de variância podem ser especificados incorretamente. | Aprovar protocolo de delineamento com unidade experimental, identidade da peça, alocação entre dias/analistas, repetição e estimandos. Só então validar o modelo nested/mixed. |
| R-03 | A CI integrada usa merge commit temporário. | O resultado comprova a integração candidata naquele estado, mas não substitui execução isolada do head nem uma nova execução após qualquer alteração subsequente. | Reexecutar CI quando houver novo commit de código ou mudança de base relevante; registrar SHA e run. |
| R-04 | Logs da CI reportaram incompatibilidade de engine de `nanoid@6.0.2` com Node 20 e três vulnerabilidades npm (1 baixa, 1 alta, 1 crítica). | Risco transversal de compatibilidade e segurança, sem falha no run reportado. | Abrir frente independente: inventariar dependências diretas/transitivas, avaliar `npm audit --json`, alinhar runtime e testar correções. Não executar `npm audit fix` automaticamente. |

### 19.5 Parecer de aceite

1. **D01:** aceite técnico no escopo testado.
2. **D02:** aceite técnico no escopo testado.
3. **D03:** aceite parcial; a identidade persistente foi implementada e testada nos caminhos identificados, mas a revisão do Gage R&R clássico e da dimensão Dia permanece aberta.
4. **D04:** aceite parcial; transporte/validação da réplica foram testados, mas a interpretação estatística permanece subordinada à decisão formal do delineamento.
5. **Modelo nested e Gage R&R clássico com múltiplos dias:** não aprovados para uso confirmatório enquanto R-01/R-02 não forem resolvidos.
6. **C13 confirmatório:** bloqueado.
7. **Liberação de AN-05:** não autorizada por esta matriz.
8. **PRs #15 e #18:** manter Draft; nenhum merge está autorizado por este parecer.

**Decisão institucional ainda necessária:** aprovar o protocolo que define a relação entre Peça, Dia, Analista e Réplica e o papel de Dia no estudo. Essa decisão é pré-condição para fechar D03/D04 integralmente e validar os estimandos/modelos correspondentes.

### 19.6 Limites desta atualização

Esta atualização é documental e consolida evidências já disponíveis. Não altera código, dependências, estimandos, regras de aceitação metrológica ou dados. Não executa nova CI. A aprovação técnica parcial descrita acima não substitui revisão independente, aprovação institucional do delineamento ou autorização explícita de merge.


## 20. Nota técnica para decisão formal do delineamento — papel de Dia, Peça, Analista e Réplica

**Objetivo:** transformar as pendências R-01/R-02 da Seção 19 em uma decisão técnica verificável, sem presumir o delineamento real e sem alterar o código antes da aprovação.

### 20.1 Achado adicional da inspeção do adaptador nested

Na revisão estática de `src/stats/parameters/dimensional.ts`, branch `fix/an05-lote-2b-identidade-replicas`, foi confirmado que `dimensionalNestedDayStudy`:

- agrupa peças por Dia e identidade técnica;
- valida a réplica explicitamente na célula Dia × Peça;
- monta uma matriz de valores por Dia × Peça × Réplica;
- envia `operatorLabels: days` ao motor `gageRRNested`, com rótulos de nível “Dia” e “Peça (dentro do dia)”;
- não inclui o fator `measurement.analyst` na chave da matriz ou na chamada do motor nested.

**Consequência:** apesar de a entrada exigir Analista válido em uma barreira anterior, o modelo nested atualmente inspecionado não estima nem representa diferenças entre Analistas. O fator Dia ocupa a posição de operador no motor nested. Portanto, esse adaptador não pode ser considerado uma solução para um estudo cujo objetivo inclua reprodutibilidade entre Analistas, sem revisão da estrutura do modelo e dos estimandos.

Esse achado é uma limitação de especificação/escopo do adaptador, não uma prova de que o motor nested esteja matematicamente incorreto para qualquer aplicação. A adequação depende do objetivo e do delineamento aprovados.

### 20.2 Alternativas de delineamento a distinguir

| Alternativa | Identidade da peça | Papel de Dia | Papel de Analista | Estrutura conceitual | Consequência para AN-05 |
|---|---|---|---|---|---|
| **A — Estudo de um único dia** | As mesmas peças são compartilhadas pelos Analistas no estudo. | Constante; não é fator estimável. | Fator de reprodutibilidade, conforme protocolo. | Peça × Analista, com réplicas dentro de cada célula. | Pode sustentar Gage R&R cruzado clássico se o desenho for conectado, balanceado ou tratado pelo método apropriado, e se as demais premissas forem verificadas. |
| **B — Estudo longitudinal com as mesmas peças em vários dias** | O mesmo `partRecordId` reaparece nos diferentes dias. | Fator/ocasião de medição, potencialmente bloco ou efeito aleatório/fixo conforme inferência pretendida. | Fator de interesse; precisa ser cruzado ou parcialmente cruzado com Dia e Peça conforme execução real. | Estrutura repetida/mista, com dependência das observações da mesma peça ao longo dos dias. | Não deve ser achatado em Peça × Analista. Exige especificar interações relevantes, correlação/repetição temporal, componentes de variância e graus de liberdade. |
| **C — Estudo com peças distintas em cada dia** | Cada peça pertence a um único Dia; IDs persistentes distintos entre dias. | Fator de agrupamento/bloco ou efeito aleatório, conforme objetivo e amostragem dos dias. | Precisa ser representado separadamente se a reprodutibilidade entre Analistas fizer parte do objetivo. | Peça aninhada em Dia; Analista cruzado com Dia/Peça apenas se o plano realmente distribuir Analistas entre as peças/dias. | O modelo `Dia > Peça > Réplica` isolado não responde à diferença entre Analistas. É necessário um modelo que preserve Analista e a alocação efetivamente executada. |

**Regra:** não selecionar A, B ou C pelo formato dos dados depois da coleta, pela conveniência do código ou pelo nome do módulo. O protocolo de estudo deve definir a alocação antes da medição; o diagnóstico verifica se os dados executados respeitaram o protocolo.

### 20.3 Campos mínimos da decisão institucional

A decisão deve registrar, no mínimo:

1. **Objetivo primário:** estimar repetibilidade; comparar Analistas; estimar precisão intermediária entre dias; ou combinação formalmente especificada.
2. **Unidade experimental:** identificar se a unidade é peça física individual, espécime destrutivo, subamostra ou outra unidade definida pelo método.
3. **Identidade longitudinal:** declarar se a mesma peça física será medida em mais de um dia e como será preservado o mesmo `partRecordId`.
4. **Alocação de Analistas:** indicar quais Analistas medem quais peças em quais dias; declarar se a alocação é cruzada, parcialmente cruzada ou aninhada.
5. **Dia:** definir se é fator de interesse, bloco, ocasião repetida, efeito aleatório ou apenas metadado por não variar no estudo.
6. **Réplica:** definir o que constitui repetição independente dentro da célula experimental, a sequência de identificação e o tratamento de medições repetidas sem nova preparação/manuseio.
7. **Ordem e condições:** registrar randomização/ordem de medição, equipamento, método, condições ambientais relevantes e eventuais mudanças entre dias.
8. **Estimandos e modelo:** declarar os componentes/contrastes a estimar, efeitos fixos/aleatórios, interações, estrutura de covariância e método de graus de liberdade.
9. **Critérios de elegibilidade:** estabelecer como serão tratadas células ausentes, dados inválidos, peças substituídas, desvios do protocolo e delineamentos desconectados.
10. **Responsáveis e aprovação:** responsável técnico do método, responsável estatístico e autoridade que aprova o protocolo.

### 20.4 Matriz de decisão a preencher — sem valores presumidos

| Item | Decisão a registrar | Estado |
|---|---|---|
| Objetivo primário do estudo | Repetibilidade / Analistas / Dia / combinação especificada | Pendente |
| Unidade experimental | Definição técnica da peça ou espécime | Pendente |
| Mesma peça entre dias? | Sim / Não / Não aplicável (estudo de um dia) | Pendente |
| Analistas por peça e por dia | Matriz de alocação nominal do protocolo | Pendente |
| Papel de Dia | Fator / bloco / ocasião repetida / constante / outro justificado | Pendente |
| Definição de réplica | Procedimento que torna cada repetição uma observação independente | Pendente |
| Modelo e estimandos | Fórmula, efeitos, interações e componentes a estimar | Pendente |
| Tratamento de ausências/desvios | Regras predefinidas | Pendente |
| Aprovação técnica/estatística | Responsáveis, data e versão do protocolo | Pendente |

### 20.5 Critérios para traduzir a decisão em implementação

Após a decisão formal, a equipe deverá:

- atualizar a matriz de incidência para representar todas as dimensões efetivamente relevantes, incluindo Analista e Dia;
- garantir que a chave de célula e a estrutura de dados não agreguem observações de dias distintos quando Dia for fator/ocasião relevante;
- preservar a identidade da peça entre dias quando longitudinal e manter IDs distintos quando aninhada;
- garantir que a réplica seja interpretada dentro da célula definida pelo protocolo, sem confundir réplica com Dia, ordem de execução ou nova unidade experimental;
- selecionar modelo e inferência coerentes com o delineamento: cruzado, repetido/misto, aninhado ou parcialmente cruzado;
- testar dados balanceados, desbalanceados, conectados/desconectados, células ausentes, IDs duplicados, permutação de linhas e desvios do protocolo;
- demonstrar por testes que Analista continua sendo fator explícito nos modelos em que a reprodutibilidade entre Analistas é estimando;
- revisar estimandos, graus de liberdade, intervalos de confiança, componentes de variância e relatórios antes de liberar o caminho analítico.

### 20.6 Parecer técnico e bloqueios

1. **Não selecionar automaticamente** o modelo nested atual como solução para R-01/R-02.
2. O adaptador nested inspecionado representa Dia como fator de nível superior e Peça dentro de Dia, mas não representa Analista no motor estatístico. Portanto, não atende sozinho a um estudo que pretenda estimar reprodutibilidade entre Analistas.
3. O Gage R&R clássico atual agrupa valores por Peça × Analista, enquanto a validação de duplicidade distingue Dia. Essa diferença precisa ser resolvida por especificação antes de aceitar estudos com múltiplos dias.
4. A decisão entre A, B e C deve vir do protocolo técnico do estudo, não de inferência retrospectiva do software.
5. Até a aprovação da decisão e a revisão correspondente, manter bloqueados: aceite integral D03/D04, uso confirmatório dos adaptadores nested/múltiplos dias, C13 confirmatório e liberação de AN-05.

**Conclusão:** a pendência não é apenas escolher entre “mesma peça” e “peças distintas”. É definir a alocação conjunta de Peça, Analista, Dia e Réplica, bem como os estimandos. A implementação deverá refletir esse protocolo, e não o contrário.

### 20.7 Limites desta nota

Nota documental baseada em inspeção estática da branch indicada. Não altera código, dados ou modelos; não executa testes/CI; não escolhe o delineamento em nome do responsável técnico; não aprova método metrológico ou liberação de AN-05.


## 21. Diretriz institucional — delineamento específico por ensaio, material e dispositivo

**Origem:** esclarecimento do responsável pelo projeto em 2026-12-11.  
**Status:** diretriz conceitual registrada para orientar a especificação; ainda depende de tradução em requisitos e aprovação do protocolo de cada aplicação.

### 21.1 Decisão de princípio

O AN-05 **não deverá impor um único delineamento experimental universal**. A estrutura de medição deverá ser definida para cada protocolo de ensaio, considerando conjuntamente:

- natureza do ensaio e se é destrutivo, não destrutivo ou parcialmente destrutivo;
- material, produto, dispositivo e configuração do corpo de prova;
- mensurando, método e procedimento de medição;
- possibilidade de repetir a medição sem alterar, consumir, danificar ou modificar a unidade experimental;
- unidade experimental efetiva (peça, corpo de prova, espécime, subamostra ou outra unidade definida pelo método);
- objetivo do estudo: repetibilidade, diferença entre Analistas, precisão intermediária entre dias ou combinação explicitamente especificada;
- disponibilidade e regra de seleção/alocação de unidades experimentais.

A classificação “destrutivo” ou “não destrutivo” é uma característica importante do protocolo, mas **não determina sozinha o modelo estatístico**. O protocolo deverá explicar o que é destruído/alterado, em que etapa e se há medições anteriores válidas na mesma unidade.

### 21.2 Consequências para ensaios destrutivos

Quando a execução do método consumir, romper, deformar ou alterar irreversivelmente o corpo de prova, não se deverá representar a mesma unidade física como se pudesse ser medida novamente por outro Analista ou em outro dia, salvo se o método demonstrar que a medição anterior não compromete a unidade nem o mensurando.

Nesses casos, o protocolo poderá exigir unidades distintas, amostras pareadas ou corpos de prova comparáveis provenientes de um mesmo lote/material. A relação entre essas unidades deverá ser registrada explicitamente; semelhança de lote, código ou características não autoriza atribuir a elas a mesma identidade física.

A alocação de Analistas e Dias deverá refletir a execução real. Se cada Analista ensaiar corpos de prova diferentes, o modelo não poderá tratar essas unidades como medições repetidas da mesma peça. A possibilidade de estimar efeitos de Analista dependerá de alocação conectada e de um modelo compatível com o plano, não apenas da existência do campo Analista.

### 21.3 Consequências para ensaios não destrutivos

Quando o método permitir medições sucessivas sem alterar materialmente a unidade experimental ou o mensurando, o protocolo poderá prever medições da mesma unidade por diferentes Analistas e/ou em dias distintos.

Isso não será presumido automaticamente: deverão ser controlados, conforme aplicável, efeitos de ordem, posicionamento, preparação, condicionamento, deriva, memória do instrumento, ambiente e repetição do procedimento. A identidade longitudinal da unidade deverá ser preservada e a dependência entre observações deverá ser representada no modelo.

### 21.4 Requisitos propostos para cada protocolo AN-05

Antes da coleta ou da liberação de análise confirmatória, cada protocolo deverá possuir um registro versionado com:

| Campo | Conteúdo obrigatório |
|---|---|
| Identificação | Ensaio, material/dispositivo, método e versão do protocolo |
| Natureza | Destrutivo, não destrutivo ou parcialmente destrutivo, com justificativa |
| Unidade experimental | Definição inequívoca do que recebe uma identidade persistente |
| Mensurando | Característica medida, unidade, método e referência técnica |
| Repetição | O que caracteriza uma réplica e se a repetição reutiliza a unidade |
| Alocação | Matriz Unidade × Analista × Dia × Réplica, incluindo células planejadas |
| Identidade | Regra para mesma unidade, espécimes distintos, subamostras e pareamento |
| Objetivo/estimandos | Efeitos e componentes que o estudo pretende estimar |
| Modelo | Estrutura fixa/aleatória/mista, cruzamento/aninhamento e dependência |
| Desvios | Regras para unidade danificada, substituição, perda, ausência e medição inválida |
| Aprovação | Responsável técnico do ensaio, revisão estatística e aprovação aplicável |

### 21.5 Regra de configuração e validação no software

O AN-05 deverá tratar o delineamento como configuração controlada e versionada por protocolo/estudo, não como uma escolha global do usuário nem como inferência automática a partir dos dados observados.

O fluxo pretendido é:

1. caracterizar o ensaio, o material/dispositivo, o mensurando e a unidade experimental;
2. registrar a natureza destrutiva/não destrutiva e suas implicações;
3. definir previamente a alocação de unidades, Analistas, Dias e Réplicas;
4. especificar objetivo, estimandos e modelo compatível;
5. aprovar e versionar o protocolo;
6. validar os dados coletados contra a matriz planejada;
7. bloquear ou sinalizar desvios, células ausentes e estruturas não estimáveis;
8. executar somente análises cujo modelo e critérios estejam aprovados para aquela versão do protocolo.

O software poderá oferecer modelos e modelos de protocolo reutilizáveis, mas a seleção deverá ser justificada e aprovada para o ensaio concreto. Não deverá converter automaticamente uma estrutura destrutiva em longitudinal, nem presumir que peças diferentes são equivalentes ou pareadas.

### 21.6 Revisão das alternativas A/B/C da Seção 20

As alternativas A, B e C permanecem úteis como estruturas estatísticas possíveis, mas deixam de ser tratadas como uma decisão única para todo o AN-05. Elas deverão ser avaliadas **por protocolo**, e outras estruturas (por exemplo, parcialmente cruzadas, blocadas, pareadas ou com subamostras) poderão ser especificadas quando justificadas pelo método e pela unidade experimental.

Em particular:

- A — um único dia: opção possível quando o objetivo e o protocolo não exigirem estimar variação entre dias;
- B — mesma unidade em vários dias: somente quando a unidade puder ser preservada e o método permitir medições repetidas;
- C — unidades distintas aninhadas em dias: opção possível quando a unidade é consumida/alterada ou quando a amostragem assim determinar, desde que Analista e demais fatores de interesse sejam representados corretamente;
- outras estruturas: permitidas mediante especificação explícita da alocação e dos estimandos.

### 21.7 Impacto nas pendências e limites

1. A decisão elimina a premissa de que existe um único delineamento institucional para todos os ensaios AN-05.
2. Não resolve automaticamente R-01/R-02: o Gage R&R clássico e o adaptador nested continuam sujeitos à revisão para cada estrutura de protocolo.
3. O modelo nested atualmente inspecionado continua sem representar Analista no motor estatístico; portanto, não poderá ser usado para inferir reprodutibilidade entre Analistas sem revisão.
4. A identidade persistente deverá identificar a unidade física definida no protocolo. Unidades distintas não podem compartilhar identidade apenas por pertencerem ao mesmo lote ou material.
5. O modelo estatístico deverá ser escolhido antes da análise confirmatória, com base no protocolo aprovado; não deverá ser escolhido retrospectivamente para acomodar os dados.
6. C13 confirmatório e a liberação de AN-05 permanecem bloqueados até que exista pelo menos um protocolo concreto, com mensurando caracterizado, unidade experimental, alocação, estimandos, modelo e critérios de aceitação aprovados.

**Conclusão:** o AN-05 deverá ser uma estrutura analítica configurável e controlada por protocolo. O material, o dispositivo, o método e a natureza destrutiva ou não destrutiva condicionam a unidade experimental e a alocação; essas definições, por sua vez, determinam quais estimandos e modelos são válidos. Não haverá presunção de que a mesma peça possa ser medida por diferentes Analistas em dias diferentes.

### 21.8 Limites desta atualização

Atualização exclusivamente documental, baseada no esclarecimento do responsável pelo projeto. Não altera código, dados, modelos, estimandos ou critérios metrológicos; não executa testes/CI; não aprova um protocolo de ensaio concreto; não fecha R-01/R-02; não libera C13 ou AN-05. A PR permanece Draft para revisão.



## 22. Requisito funcional proposto — delineamento experimental configurável por protocolo

**ID:** RF-AN05-DES-01  
**Título:** Configurar, versionar e validar o delineamento experimental por protocolo de ensaio.  
**Status:** proposta para revisão; não aprovada para implementação.  
**Origem:** diretriz institucional da Seção 21.  
**Prioridade proposta:** alta — pré-condição para elegibilidade de análises que dependam da estrutura experimental.

### 22.1 Declaração do requisito

O sistema deverá permitir que cada estudo/validação AN-05 esteja vinculado a um **protocolo de delineamento experimental versionado**, definido em função do ensaio, material/dispositivo, método, mensurando e unidade experimental.

O sistema não deverá impor um delineamento universal, inferir automaticamente a estrutura estatística a partir dos dados coletados ou permitir que a conveniência de um adaptador determine o protocolo. A análise somente poderá prosseguir quando a versão do protocolo estiver aprovada, os dados observados forem compatíveis com a alocação planejada e o modelo/estimandos estiverem autorizados para aquele protocolo.

### 22.2 Escopo funcional

O requisito deverá cobrir:

1. cadastro e identificação do protocolo de ensaio e de sua versão;
2. caracterização da natureza destrutiva, não destrutiva ou parcialmente destrutiva;
3. definição inequívoca da unidade experimental e da regra de identidade;
4. caracterização do mensurando e vínculo com sua versão;
5. definição operacional de repetição/réplica;
6. planejamento da alocação de unidades, Analistas, Dias e Réplicas;
7. definição do objetivo estatístico, estimandos e estrutura do modelo;
8. revisão, aprovação, vigência e histórico de alterações;
9. validação dos dados executados contra o protocolo aprovado;
10. bloqueio de análise quando houver incompatibilidade, insuficiência ou não estimabilidade.

### 22.3 Dados mínimos do protocolo

| Grupo | Campo | Regra proposta |
|---|---|---|
| Identificação | protocol_id | Identificador persistente e único do protocolo |
| Identificação | protocol_version | Versão imutável após aprovação |
| Contexto | Ensaio / material / dispositivo | Identificação controlada e rastreável |
| Método | Referência e versão do método | Documento, norma ou procedimento aplicável |
| Natureza | Tipo de ensaio | Destrutivo / não destrutivo / parcialmente destrutivo |
| Natureza | Justificativa | Explicar como a execução afeta ou não a unidade e o mensurando |
| Mensurando | ID e versão | Vínculo inequívoco à caracterização aprovada |
| Unidade | Tipo e definição | Peça, corpo de prova, espécime, subamostra ou outra unidade justificada |
| Unidade | Regra de identidade | Quando duas observações pertencem à mesma unidade física |
| Repetição | Definição de réplica | O que é repetido, em que unidade e sob quais condições |
| Repetição | Independência | Declarar se a repetição representa nova preparação, novo espécime, nova leitura ou outra condição; não presumir independência |
| Planejamento | Dias e Analistas | Fatores planejados e níveis/alocação previstos |
| Planejamento | Matriz de alocação | Relação planejada Unidade × Analista × Dia × Réplica |
| Estatística | Objetivo e estimandos | Repetibilidade, efeito de Analista, Dia, precisão intermediária ou combinação justificada |
| Estatística | Modelo | Estrutura, fatores, efeitos, interações e dependência |
| Governança | Responsáveis | Autor técnico do método, revisor estatístico e aprovador |
| Governança | Estado e vigência | Rascunho, em revisão, aprovado, substituído ou cancelado |

Campos adicionais poderão ser exigidos conforme método, risco ou norma aplicável. A ausência de um fator (por exemplo, Dia em estudo de um único dia) deverá ser declarada como não aplicável/constante, não preenchida por valor fictício.

### 22.4 Regras de identidade e unidade experimental

- A identidade persistente deverá representar a unidade física efetivamente definida no protocolo.
- Lote, família de produto, modelo, código de amostra ou semelhança material não substituem a identidade da unidade física.
- Unidades físicas distintas deverão possuir identidades distintas, mesmo que compartilhem lote, código de apresentação ou características.
- Uma mesma unidade poderá reaparecer em diferentes observações somente quando o protocolo permitir e o método não invalidar a medição anterior.
- Para ensaios destrutivos, o protocolo deverá definir como unidades distintas são selecionadas, pareadas ou agrupadas, sem simular medições repetidas da mesma unidade consumida.
- Para ensaios parcialmente destrutivos, a unidade de análise e a parte/subamostra consumida deverão ser identificadas; não presumir que o restante do espécime mantém o mesmo mensurando ou condição.
- Alterações da regra de identidade ou da definição de unidade exigem nova versão e avaliação de comparabilidade; não podem reclassificar retroativamente observações já realizadas.

### 22.5 Matriz de planejamento e execução

O sistema deverá distinguir claramente:

**Matriz planejada:** representa o protocolo aprovado antes da coleta, com as unidades ou posições amostrais previstas e a alocação esperada de Analistas, Dias e Réplicas.

**Registros executados:** representam o que efetivamente ocorreu, preservando identidade da unidade, Analista, Dia, réplica, ordem e vínculo com o protocolo/versão.

A comparação entre planejamento e execução deverá identificar, no mínimo:

- célula planejada sem observação;
- observação não prevista;
- unidade substituída ou descartada;
- réplica ausente, duplicada ou inválida;
- Analista ou Dia diferente do planejado;
- perda de identidade ou associação ambígua;
- desvio que altere a independência ou a estrutura de dependência.

Desvios não deverão ser corrigidos por renumeração, agregação ou reclassificação silenciosa. O sistema deverá registrar a ocorrência, seu tratamento e a autoridade que autorizou eventual exceção. A aceitação de um desvio não poderá tornar estimável um modelo que não o seja.

### 22.6 Regras de elegibilidade analítica

Antes de executar uma análise, o sistema deverá verificar:

1. existência de protocolo aprovado e vigente para o estudo;
2. versão do mensurando e do método compatíveis com a coleta;
3. unidade experimental e identidade consistentes;
4. fatores e alocação efetivamente observados compatíveis com o protocolo;
5. regra de réplica atendida;
6. matriz de incidência suficiente para os estimandos pretendidos;
7. conectividade e posto/estimabilidade adequados ao modelo;
8. tratamento documentado de ausências, desvios e dados excluídos;
9. modelo estatístico e procedimento inferencial autorizados para aquela versão;
10. ausência de bloqueio metrológico ou estatístico ainda aberto.

O sistema deverá diferenciar pelo menos os estados: **elegível**, **elegível com ressalva/desvio aprovado**, **inelegível por integridade**, **inelegível por incompatibilidade com protocolo** e **não estimável para o estimando solicitado**. A classificação deverá ser acompanhada de motivos rastreáveis.

### 22.7 Critérios de aceitação propostos

| ID | Cenário | Resultado esperado |
|---|---|---|
| RF-DES-01-01 | Criar estudo sem protocolo aprovado | Análise confirmatória bloqueada |
| RF-DES-01-02 | Associar estudo a protocolo e versão aprovados | Vínculo persistente e rastreável |
| RF-DES-01-03 | Alterar protocolo aprovado | Nova versão; versão anterior preservada |
| RF-DES-01-04 | Protocolo destrutivo com unidades físicas distintas | Sistema mantém IDs distintos, ainda que lote/material sejam iguais |
| RF-DES-01-05 | Tentar registrar como mesma unidade dois corpos de prova fisicamente distintos | Inconsistência bloqueada ou submetida a resolução formal, sem união automática |
| RF-DES-01-06 | Protocolo não destrutivo permite repetição da mesma unidade | Observações vinculadas à mesma identidade e à estrutura repetida definida |
| RF-DES-01-07 | Protocolo parcialmente destrutivo usa subamostras | Relação unidade–subamostra–observação preservada conforme regra aprovada |
| RF-DES-01-08 | Execução diverge da matriz planejada | Desvio identificado e registrado; sem ajuste silencioso |
| RF-DES-01-09 | Réplica ausente, duplicada ou fora da regra | Coleta/validação ou gate analítico bloqueia conforme regra |
| RF-DES-01-10 | Analista não consta na alocação aprovada | Desvio identificado; não substituir Analista por Equipamento ou Dia |
| RF-DES-01-11 | Dados não permitem estimar o efeito solicitado | Estado “não estimável”, com diagnóstico; não produzir conclusão confirmatória |
| RF-DES-01-12 | Alterar a ordem das linhas sem alterar os dados experimentais | Identidades, alocação e resultados permanecem invariantes |
| RF-DES-01-13 | Tentar escolher modelo incompatível com protocolo | Execução bloqueada ou encaminhada à revisão autorizada |
| RF-DES-01-14 | Consultar resultado histórico após nova versão do protocolo | Resultado continua ligado à versão efetivamente usada; sem atualização retroativa |

### 22.8 Requisitos não funcionais e de governança

- **Rastreabilidade:** cada estudo, observação, diagnóstico e resultado deve apontar para a versão exata do protocolo e do mensurando.
- **Integridade temporal:** versões aprovadas não podem ser sobrescritas; alterações geram nova versão.
- **Auditabilidade:** criação, alteração, revisão, aprovação, substituição, exceção e decisão de elegibilidade devem gerar eventos auditáveis com ator, data/hora, motivo e referência.
- **Segregação de funções:** autoria técnica, revisão estatística e aprovação devem respeitar os perfis e a governança institucional definidos.
- **Reprodutibilidade:** deve ser possível reconstruir a matriz planejada, os dados executados, os desvios, o modelo e os parâmetros usados na análise.
- **Transparência:** mensagens de bloqueio devem indicar a regra violada e a ação corretiva permitida; não podem sugerir alteração de dados para forçar elegibilidade.

### 22.9 Fora do escopo desta proposta

Este requisito não escolhe um delineamento específico, não define mensurando, limites/tolerâncias, margem Δ_A, modelo final, componentes de variância ou critérios de aceitação metrológica. Também não determina que todo ensaio destrutivo seja aninhado, nem que todo ensaio não destrutivo seja longitudinal. Essas decisões dependem do método, da unidade experimental, do objetivo e do protocolo aprovado.

### 22.10 Dependências e impactos

- **D01/D02:** preserva Analista como fator explícito e Equipamento como metadado, salvo requisito instrumental específico formalizado separadamente.
- **D03:** vincula a identidade persistente à unidade experimental definida pelo protocolo, sem presumir que toda peça deva reaparecer entre dias.
- **D04:** interpreta Réplica dentro da célula experimental definida pelo protocolo; não confunde réplica com Dia, ordem ou unidade experimental.
- **RF-MENS-01 / M01–M05:** exige vínculo com mensurando caracterizado e versionado.
- **C13:** exige protocolo e delineamento aprovados antes da execução confirmatória.
- **Adaptadores atuais:** Gage R&R clássico, mixed e nested deverão declarar explicitamente quais estruturas de protocolo suportam; não poderão ser apresentados como universais.

### 22.11 Parecer e próximo gate

**Parecer:** requisito funcional proposto, coerente com a diretriz da Seção 21. Recomenda-se revisão conjunta pelo responsável técnico do ensaio e pela revisão estatística antes de decompor em requisitos técnicos, modelo de dados, estados, permissões e casos de teste.

**Gate seguinte:** após aprovação do RF-AN05-DES-01, elaborar:
1. modelo conceitual de Protocolo, Versão, Unidade Experimental, Alocação, Observação, Desvio e Aprovação;
2. matriz de estados e transições do protocolo;
3. matriz de permissões e segregação de funções;
4. requisitos técnicos e contratos de validação;
5. casos de teste funcionais, negativos, metamórficos e de auditoria.

**Limites desta atualização:** somente documentação proposta. Não altera código, banco, modelos, estimandos ou dados; não executa testes/CI; não aprova protocolo concreto; não fecha R-01/R-02; não autoriza merge, C13 confirmatório ou liberação do AN-05.
