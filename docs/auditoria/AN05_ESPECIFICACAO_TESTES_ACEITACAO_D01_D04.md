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
