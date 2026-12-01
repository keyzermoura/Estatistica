# AN-05 — inventário de cobertura de testes para os Lotes 1 e 2

- **Data:** 2026-12-01
- **Base:** árvore completa da branch `main` e leitura dos testes relevantes.
- **Natureza:** análise documental de cobertura; não executa testes e não altera código.
- **Vinculação:** E-016, E-017, D01–D04.

## 1. Resultado executivo

Há testes existentes para diagnóstico de delineamentos cruzados, aninhados, parcialmente cruzados e desconectados, além de testes de ANOVA aninhada com uma configuração de analista único e round-trip de planilhas.

Entretanto, **a cobertura atual não demonstra conformidade com D01–D04 nos casos críticos**. Os principais casos de falha identificados na auditoria de implementação não aparecem cobertos nos testes inspecionados:

- Analista vazio com Equipamento preenchido e proibição de fallback;
- `partId` ausente/duplicado com validação contextual;
- ausência de Réplica sem default silencioso para 1;
- réplica duplicada na mesma célula e réplica com valor inválido;
- adaptador multi-analista preservando Analista e Réplica;
- identidade da mesma peça acompanhada em vários dias;
- distinção entre estrutura física A/B/parcial e elegibilidade estatística por estimando.

O teste atual de planilha antiga, embora rotulado como planilha sem colunas novas, inclui explicitamente a coluna Réplica com valor 1. Portanto, ele não cobre o caso específico de Réplica ausente.

## 2. Arquivos e cobertura observada

| Arquivo de teste | Cobertura observada | Limite para D01–D04 |
|---|---|---|
| `src/stats/__tests__/design-structure.test.ts` | cruzado balanceado/desbalanceado, aninhado, desconectado, parcialmente cruzado, dados insuficientes; bloqueio do Gage R&R cruzado em alguns casos | caso aninhado usa um único analista; não testa Analista ausente com Equipamento preenchido; não classifica Peça×Dia persistente A/B/parcial; não prova elegibilidade por estimando |
| `src/stats/__tests__/nested-dimensional.test.ts` | ANOVA Dia>Peça>Réplica balanceada, GL, componentes e integração com análise dimensional | fixture de analista único; não testa multi-analista nem a contaminação por offset de analista |
| `src/stats/__tests__/nested.test.ts` | referências para ANOVA aninhada, Gage R&R, SS, GL, componentes e casos de homogeneidade | testa o motor matemático genérico com dados já estruturados; não valida importação, identidade física, fatores ausentes ou adaptador AN-05 |
| `src/lib/__tests__/spreadsheet.test.ts` | round-trip XLSX/CSV e importação de formato legado | o caso legado inspecionado inclui `Réplica: 1`; não testa a coluna ausente, célula vazia, réplica zero, duplicidade ou lacunas |

## 3. Matriz de cobertura dos casos L1

Legenda: **Parcial** = há teste relacionado, mas não cobre a regra completa; **Ausente** = não identificado nos arquivos inspecionados; **Existente** = regra diretamente testada no escopo correspondente.

| Caso do plano | Cobertura atual | Evidência / observação |
|---|---|---|
| L1-T01 Analista vazio + Equipamento preenchido | Ausente | nenhum teste inspecionado comprova bloqueio e ausência de fallback |
| L1-T02 Analista somente espaços | Ausente | sem teste de normalização/validação |
| L1-T03 Analista e Equipamento distintos | Parcial | fixtures incluem ambos, mas não testam invariância nem proibição de substituição |
| L1-T04 partId ausente em estudo que usa Peça | Ausente | não identificado teste de validação contextual |
| L1-T05 IDs físicos distintos com mesmo partId | Ausente | sem contrato de unicidade física por validação |
| L1-T06 mesma peça/partId em dias distintos | Ausente | fixture nested atual cria IDs distintos por dia |
| L1-T07 Réplica ausente na planilha | Ausente | teste legado contém explicitamente Réplica=1 |
| L1-T08 Réplica inválida (0, negativa, fracionária, texto) | Ausente | sem teste de domínio do campo |
| L1-T09 duplicidade de Réplica na célula | Ausente | sem teste de unicidade por célula |
| L1-T10 lacuna de réplica 1,3 | Ausente | sem teste de lacunas sem renumeração |
| L1-T11 réplica 1 em células diferentes | Parcial | fixtures usam réplica 1 em células distintas, mas não verificam regra de unicidade |
| L1-T12 mesmo fator experimental com equipamentos diferentes | Ausente | sem teste de chave de célula e protocolo |
| L1-T13 runOrder separado de replicate | Parcial | round-trip preserva campos distintos; não testa alterações independentes nem fallback de runOrder |
| L1-T14 métodos fora de AN-05 não bloqueados | Ausente | não identificado teste de escopo contextual |
| L1-T15 registros históricos sem Analista/Réplica preservados e incompletos | Parcial | há importação de formato antigo, mas não comprova ausência de réplica e classificação explícita de incompletude |

## 4. Matriz de cobertura dos casos L2

| Caso do plano | Cobertura atual | Evidência / observação |
|---|---|---|
| L2-T01 Peças exclusivas por dia, analistas cruzados | Parcial | teste nested usa peças exclusivas, mas apenas um analista |
| L2-T02 mesmas peças em todos os dias | Ausente | não identificado teste de identidade persistente cruzada entre dias |
| L2-T03 cruzamento parcial de Peça×Dia | Ausente | teste de parcialidade existente trata Peça×Analista em um dia, não Peça×Dia |
| L2-T04 partId ausente/ambíguo | Ausente | sem teste de estrutura indeterminada por identidade |
| L2-T05 Analista vazio com equipamento preenchido | Ausente | sem teste de integridade de Analista |
| L2-T06 incidência Peça×Analista | Existente/Parcial | testes de desenho cruzado e parcialmente cruzado verificam incidência no contexto de um dia; falta combinar com Dia×Peça |
| L2-T07 blocos Peça×Analista desconectados | Existente/Parcial | teste desconectado verifica ilhas, mas não testa estimandos/contrastes e estrutura multi-dia |
| L2-T08 Analista não cruza todos os dias | Ausente | não identificado caso específico Dia×Analista |
| L2-T09 células presentes com réplicas desiguais | Parcial | teste cruzado desbalanceado usa células faltantes com repetições iguais; não é o mesmo que número desigual de réplicas |
| L2-T10 Peça(Dia) com múltiplos analistas | Ausente | nested dimensional usa analista único; teste de diagnóstico nested usa analista único |
| L2-T11 peça repetida em vários dias sem replicação intra-célula | Ausente | não identificado |
| L2-T12 grafo conectado com célula vazia | Parcial | teste cruzado desbalanceado cobre células ausentes e conectividade, mas não grafo combinado multi-fator/dia |
| L2-T13 grafo desconectado com blocos explicitados | Parcial | teste verifica número de componentes, mas não relatório de estimandos afetados |
| L2-T14 equipamento varia sem ser fator declarado | Ausente | sem teste de alerta/sem inclusão automática |
| L2-T15 alteração de equipamento não muda incidência de Analista | Ausente | sem teste de invariância da incidência |

## 5. Achados específicos relevantes

### 5.1 Diagnóstico estrutural

O conjunto `design-structure.test.ts` demonstra cobertura útil para delineamentos clássicos de Gage R&R cruzado e desconectado. Porém, o teste nested (c) utiliza um único analista, não reproduzindo o risco de múltiplos analistas dentro de cada peça/dia.

A cobertura atual, portanto, não detecta o caso AN-05 em que o ramo nested é selecionado, mas as observações de analistas distintos são concatenadas como repetições.

### 5.2 Adaptador dimensional

O conjunto `nested-dimensional.test.ts` valida corretamente a configuração de um único analista para o modelo Dia>Peça>Réplica implementado. Isso não valida o uso desse adaptador em multi-analista.

O novo teste de caracterização necessário deve inserir offsets sistemáticos distintos por analista na mesma célula peça×dia e demonstrar que o adaptador atual não pode atribuir essa variação à repetibilidade. O teste de correção futuro deve ser escrito contra o modelo ratificado, não antecipar um estimador ainda não aprovado.

### 5.3 Importação

O teste de planilha antiga inspecionado cria uma linha com `Réplica: 1`. A implementação atual usa `numeric(pick('replicate')) ?? 1`, mas o teste não falha se o fallback continuar existindo. É necessário um teste que omita a coluna e outro que tenha a coluna com célula vazia.

## 6. Prioridade de criação dos testes

1. **P0 — D01/D04:** Analista ausente com Equipamento preenchido; Réplica ausente; duplicidade de réplica na célula.
2. **P0 — risco estatístico:** nested com múltiplos analistas e offsets distintos; garantir bloqueio do caminho inadequado.
3. **P1 — D03:** partId persistente entre dias, duplicidade de identidade e ausência contextual.
4. **P1 — estrutura:** A, B, parcial e indeterminada com incidência multi-fator.
5. **P1 — integridade do diagnóstico:** desconexão, células ausentes e réplicas desiguais com mensagens por estimando.
6. **P2 — regressão:** métodos não-AN05, round-trip e dados históricos.

## 7. Gate de prontidão

- O plano E-017 tem 30 casos mínimos propostos.
- Os testes existentes oferecem uma base para os casos clássicos de cruzamento, aninhamento, conectividade e matemática de ANOVA aninhada.
- A cobertura crítica D01/D03/D04 não está demonstrada.
- Não se deve interpretar cobertura existente de ANOVA aninhada de um analista como validação do cenário multi-analista.
- Não executar correções ainda: primeiro obter aprovação do plano e preservar a separação entre validação de dados e modelo estatístico.

**Conclusão:** os Lotes 1 e 2 exigirão novos testes direcionados; não é suficiente apenas ajustar snapshots ou alterar expectativas dos testes atuais. A suíte atual não protege contra as falhas críticas apontadas na auditoria E-016.

**Limites:** análise documental de arquivos de teste; nenhuma execução de Vitest, Typecheck ou Build nesta atividade; nenhum código de produção foi alterado.
