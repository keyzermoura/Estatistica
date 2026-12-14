# VM-C/D — Planejamento Experimental Integrado

**14/12/2026 · F03 · ME-05 e ME-06 · Documentação para revisão**

[Roadmap oficial](VM_ROADMAP_V1.md) · [Plano de qualificação VM-C/D](VM_CD_PLANO_QUALIFICACAO.md) · [Matriz de rastreabilidade e evidências](VM_CD_MATRIZ_PE.md) · [PR #24](https://github.com/keyzermoura/Estatistica/pull/24)

## Objetivo e situação

Antes da coleta, o laboratório deve conseguir saber de quanto material precisa e quais perguntas o desenho permite responder. Depois da coleta, deve conseguir reconstruir a ordem prevista, identificar cada resultado e justificar os desvios e os limites da análise.

O [PR #24](https://github.com/keyzermoura/Estatistica/pull/24) implementa PE-01, PE-02 e PE-03 em branch isolada. O [PR #27](https://github.com/keyzermoura/Estatistica/pull/27), derivado do #24, acrescenta o comparador PE-04 e a conferência de coleta PE-07. [Dicionário VM-PE/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE04_07_INTERCAMBIO.md) · [Referências VM-CD-ref/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE06_09_REFERENCIAS.md). A reconciliação PE-08 permanece parcial. A qualificação de um modelo de vários dias ou lotes continua pendente. A análise desses planos físicos permanece descritiva e o resultado conjunto fica **não avaliado**.

Este documento desdobra a proposta original em nove itens. Os critérios e casos adicionais abaixo são propostas de verificação. O [roadmap aprovado em 12/12](https://github.com/keyzermoura/Estatistica/blob/af070a8ebb458c60eee174fbdf17a702349f2978/docs/auditoria/VM_ROADMAP_V1.md) mantém suas oito macroentregas, prazos indicativos e decisões. Não há novo aceite, alteração dos critérios científicos, integração com LIMS ou liberação para uso institucional.

## Responsabilidades e aceite

| Frente | Entrega | O que demonstrar na versão comum |
|---|---|---|
| F01 · Engenharia | ME-01 a ME-03 | Persistir e recuperar plano, coleta e auditoria. Identificar a versão integrada e atender G1. |
| F02 · Estatística | ME-04 | Produzir referências independentes, justificar tolerâncias antes dos testes e documentar os limites de aplicação em G2. Ver [plano VM-B](VM_B_PLANO_QUALIFICACAO.md). |
| F03 · Funcional | ME-05 · VM-C | Para G3, demonstrar o fluxo desde o cadastro até revisão, aprovação e histórico, com G1 e resultados estatísticos aplicáveis. |
| F03 · Metrologia | ME-06 · VM-D | Para G4, com G1, G2 e critérios por perfil, rastrear mensurando, unidade, referência, amostragem, estimativas, incerteza e decisão aplicáveis. |
| F04 · Qualidade | Revisão transversal | Conferir origem, SHA, dados, desvios, resultados, limitações e achados B7. Remeter a decisão de aceite ao responsável. |

A [matriz](VM_CD_MATRIZ_PE.md) separa o que foi implementado, testado e proposto. ME-07 repete a regressão integrada após G1–G4. ME-08 registra o escopo autorizado e a decisão de uso. A preparação pode ocorrer em paralelo. Os resultados de branches distintas exigem nova verificação conjunta antes do aceite.

## Requisitos e critérios de aceite propostos

### PE-01 — Correção da aleatorização e persistência

**Requisito.** Registrar os parâmetros efetivos, a semente, a versão do sorteio e a sequência. Nos desenhos físicos PE-1, separar dias e rodadas de réplica e sortear dentro de cada bloco. Conservar as restrições específicas dos demais desenhos.

**CA-01.** Com a mesma configuração e versão, obter a mesma sequência após diferentes sorteios prévios e após reabrir o estudo. Comparar todos os IDs do CSV e a parte visível da prévia. Ao editar um fator, impedir a exportação da ordem anterior como atual. Trocar a semente preserva material e blocos. Não exigir que toda troca produza uma permutação inédita.

### PE-02 — Identidade e hierarquia das unidades experimentais

**Requisito.** Distinguir lote, amostra de origem, unidade física, execução e medição. Identificar a execução dentro do estudo independentemente da posição. Registrar o operador e o dia. Permitir códigos de campo consistentes e manter dados antigos sem inventar vínculos.

**CA-02.** No cruzado, reconhecer a mesma peça em todas as condições previstas. No aninhado destrutivo, cada origem pertence a um lote e operador, e cada corpo de prova é consumido uma vez. Recusar colisão, execução inexistente ou réplica incompatível sem perder a coleta válida. Reabrir uma base anterior, aplicar novamente a migração e verificar os registros e vínculos.

### PE-03 — Integração efetiva de dias, lotes e repetições

**Requisito.** Calcular a carga diária, o total de execuções e o material antes de gerar a lista. Para os dois casos balanceados do PR #24, sejam L lotes, A analistas, D dias, R réplicas por condição e dia e S a quantidade indicada abaixo.

| Desenho | Significado de S | Origens | Unidades físicas | Execuções por dia |
|---|---|---:|---:|---:|
| Cruzado reutilizável | Peças por lote | L × S | L × S | L × A × S × R |
| Aninhado destrutivo | Amostras por operador e lote | L × A × S | L × A × S × D × R | L × A × S × R |

**CA-03.** Gerar exatamente L × A × S × D × R IDs de execução e conferir cada combinação. Uma execução adicional no destrutivo consome outro corpo de prova. No cruzado, avaliar se a peça permanece estável. Expor parâmetros inválidos e recusar listas parciais. O teto de 100.000 execuções do gerador físico é uma proteção de software. O desempenho nesse limite ainda precisa de teste.

### PE-04 — Interface comparativa inspirada no MétodoLab

**Requisito.** Mostrar lado a lado as opções cruzada, aninhada e mista, com um diagrama da unidade compartilhada ou exclusiva, fatores, blocos, carga e limitações. Partir da natureza do ensaio, da possibilidade de reuso e da disponibilidade de unidades equivalentes. Explicitar o denominador de S ao trocar de desenho.

**CA-04.** Exibir os dois casos da matriz. Simular uma peça que não admite nova medição e indicar por que o cruzamento da mesma unidade é inviável. Em um misto, mostrar quais fatores se cruzam e quais se aninham. Não apresentar um desenho indisponível como executável. Comparar alternativas sem alterar o plano salvo e conferir navegação por teclado.

### PE-05 — Simulação de cenários e recursos

**Requisito.** Isolar cenários do plano oficial. Separar unidades físicas, execuções, reserva, capacidade diária, tempo de preparo e medição e custos informados. Identificar a fonte e as unidades das premissas. Só calcular poder ou precisão prevista com estimando, modelo aplicável, variabilidade e critérios previamente justificados.

**CA-05.** Duplicar um cenário, alterar dias e conferir o impacto sobre carga e material. Em um exemplo sem reserva e com custo apenas por execução, 144 execuções a R$ 2,00 e cinco minutos cada resultam em R$ 288,00 e 720 minutos de trabalho. Distinguir esforço de prazo de calendário. Mostrar indisponibilidade quando faltar uma premissa e não tratar custo ausente como zero.

### PE-06 — Modelos mistos e avaliação de estimabilidade

**Requisito.** Descrever a unidade independente, o estimando, os efeitos fixos ou aleatórios, as interações, os blocos e a estrutura de dependência. Comparar o modelo pretendido com as combinações efetivamente observadas. Identificar efeitos confundidos, ausência de replicação e risco de pseudorreplicação.

**CA-06.** Testar um operador exclusivo por dia, um lote exclusivo por operador, uma origem por operador e lote, dados faltantes e casos balanceados. Explicitar quais contrastes e componentes podem ser estimados sob o modelo declarado. Separar variação entre corpos de prova e repetibilidade somente com informação suficiente. Preservar o resultado descritivo quando faltarem identificação, referência independente ou aprovação do modelo. Casos AN-05 D05 e C13 continuam sujeitos às decisões científicas próprias.

### PE-07 — Integração com coleta, importação e exportação

**Requisito.** Versionar o mapeamento entre plano, tabela de coleta, CSV, XLSX e resultados do ValidaMétodo e do MétodoLab. Identificar estudo, versão, natureza, IDs, ordem, fatores, unidade, valor e proveniência. Distinguir plano vazio de coleta preenchida. Preservar o arquivo de origem ou sua referência rastreável e associar o resumo criptográfico ao evento.

**CA-07.** Comparar ida e volta com acentos, zeros à esquerda, vírgula decimal, notação científica e réplicas. Para valor ambíguo, coluna inesperada, unidade divergente ou linha inválida, exigir diagnóstico e balanço das linhas antes de confirmar a importação. Um arquivo sem ID não gera vínculo por posição. Conferir separadamente a planilha de planejamento e a de resultados.

### PE-08 — Reconciliação entre planejado e executado

**Requisito.** Comparar IDs por estudo e versão, preservando ordem prevista e real. Classificar faltas, extras, duplicações, trocas de fator, substituições, reutilização indevida e desequilíbrio. Distinguir execução vinculada com valor pendente de execução com resultado válido. Registrar motivo, autor, horário, instrumento e impacto de cada desvio.

**CA-08.** Em 144 execuções previstas, substituir um ID por um ID externo. Mesmo com 144 linhas, o balanço inicial deve apontar 143 correspondências, uma falta e um extra. Testar também reordenação sem perda, duplicata, corpo de prova já consumido e substituição justificada. Manter o histórico, reavaliar o que pode ser estimado e impedir a reutilização silenciosa de uma análise desatualizada.

### PE-09 — Qualificação estatística independente

**Requisito.** Vincular cada saída estatística ao estimando, aos dados congelados, à versão do modelo, à referência externa e ao critério de comparação definido antes da execução. A equipe F02 prepara ou reproduz os cálculos fora do motor sob teste e F04 confere as evidências.

**CA-09.** Exigir igualdade exata para IDs e contagens. Para estimativas, componentes, intervalos, incerteza e decisão aplicáveis, documentar tolerâncias justificadas, convenções, resultado observado e diferença. Incluir casos regulares, desbalanceados, degenerados e não estimáveis. Divergência sem explicação mantém pendente a saída afetada. Registrar limites de uso e submeter a conclusão para revisão independente.

## Ordem de trabalho

1. Preservar o [PR #24](https://github.com/keyzermoura/Estatistica/pull/24) como referência de engenharia. Repetir os casos da matriz na versão comum de ME-03.
2. Revalidar a comparação PE-04 e a troca de arquivos PE-07 na versão comum. Definir a reconciliação PE-08 antes de interpretar a coleta. Desenvolver a parte operacional de PE-05 com premissas explícitas.
3. Revisar os casos PE-06 e confrontar os modelos com referências PE-09 **antes** de habilitar a inferência ampliada ou as previsões estatísticas de PE-05. O plano VM-B orienta os lotes aplicáveis, inclusive B02, B04 e B06.
4. Executar os casos do [plano por perfil](VM_CD_PLANO_QUALIFICACAO.md) até relatório, assinatura, aprovação, nova versão e auditoria. Documentar desvios e decisões separadas para G3 e G4. Um parecer de adequação do método não determina, por si só, a conformidade do item medido.
