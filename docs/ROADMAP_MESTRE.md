# ValidaMétodo V1.0 · Roadmap Mestre

**14/12/2026 · Em qualificação · Uso institucional pendente**

[Registro dos 93 códigos B7](auditoria/REGISTRO_B7.md) · [Plano oficial aprovado em 12/12](https://github.com/keyzermoura/Estatistica/blob/af070a8ebb458c60eee174fbdf17a702349f2978/docs/auditoria/VM_ROADMAP_V1.md) · [Plano de produto anterior](PLANO_EXECUCAO_E_BENCHMARK.md)

**VM-C/D — Planejamento Experimental Integrado.** [Especificação PE-01 a PE-09](https://github.com/keyzermoura/Estatistica/blob/fe476f86566bfef31fe12947a009957feb000c78/docs/auditoria/VM_CD_PLANEJAMENTO_EXPERIMENTAL_INTEGRADO.md) · [Matriz de rastreabilidade](https://github.com/keyzermoura/Estatistica/blob/fe476f86566bfef31fe12947a009957feb000c78/docs/auditoria/VM_CD_MATRIZ_PE.md) · [Revisão do roadmap oficial · PR #25](https://github.com/keyzermoura/Estatistica/pull/25). Os trabalhos de engenharia do [PR #24](https://github.com/keyzermoura/Estatistica/pull/24) e do [PR #27](https://github.com/keyzermoura/Estatistica/pull/27) estão em revisão. Os aceites de ME-05 e ME-06 continuam pendentes.

**Próxima atividade — ME-01.** Manter NC008 aberta. Alterar medições e critérios após gerar a prévia, conferir a trilha de auditoria e testar relatórios antigos sem configurationHash. Confirmar que o conteúdo exportado acompanha a versão persistida. Em paralelo, prosseguir com A3 e referências independentes de B02.

**13/12 · [PR #23 em revisão preliminar](https://github.com/keyzermoura/Estatistica/pull/23)** · [60d0094](https://github.com/keyzermoura/Estatistica/commit/60d00948010fea3ac4623f8060059ff33a210924) sobre 17deccc. Windows, Node 24.21.0, Chromium, estudo fictício HPLC-CAF-01. npm run build passou com aviso de tamanho. npm test passou em 378/378. `npm run test:e2e -- e2e/report-export.spec.ts e2e/persistence-a2.spec.ts --workers=1` passou em 13/13. ZIP por clique, seis hashes recalculados, integridade SQLite e hash do relatório confrontado com a tela. Edição de configuração bloqueou seis formatos, JSON voltou após regeneração. Falha de gravação impediu sucesso e ZIP. Sem aceite integral ou execução da suíte completa de navegador.

## Painel de aceite

O plano acelerado orienta a V1. As quatro ondas de produto continuam como referência de escopo. LIMS permanece suspenso até decisão de viabilidade. As semanas são indicativas. Todas as oito entregas são P0 no planejamento recuperado.

**0/6 etapas de aceite integral documentadas.** A coluna percentual mede aceite formal de cada macroentrega, 0% enquanto pendente e 100% com decisão registrada. Não há pesos aprovados para estimar esforço concluído. A1 tem aprovação própria. O registro B7 cobre 89/93 descrições (95,7%) e mantém quatro lacunas abertas.

| Entrega e semana | Frente e estado | Dependência para aceite | Evidência exigida | Aceite |
|---|---|---|---|---|
| ME-01 · S1 | F01 · A2 em qualificação | A1 aprovado | Operações críticas, falhas, exportações e auditoria verificadas, sem NC crítica | 0% |
| ME-02 · S1–2 | F01 · A3 iniciado, A4 pendente | Persistência e operações críticas | Escrita concorrente, backup, restauração e recuperação sem perda ou sobrescrita | 0% |
| ME-03 · S2–3 | F01/F04 · A5 pendente | ME-01/02, revisão dos PRs e AN-05 | G1, versão comum identificada e infraestrutura aprovada | 0% |
| ME-04 · S1–5 | F02 · B01/B02 em execução | Referências independentes e versão comum para aceite | G2, B01–B06 reproduzidos com tolerâncias justificadas | 0% |
| ME-05 · S3–6 | F03 · VM-C com fluxo físico em revisão | G1 e resultados estatísticos aplicáveis | G3, fluxos completos da coleta à aprovação e histórico | 0% |
| ME-06 · S3–6 | F03 · VM-D com casos definidos para revisão | G1, G2 e critérios por perfil | G4, mensurando, delineamento, incerteza e decisão rastreáveis | 0% |
| ME-07 · S6–7 | F01–04 · VM-E pendente | G1–G4 | G5, versão candidata única, regressão completa e riscos residuais avaliados | 0% |
| ME-08 · S8 | F04 e responsável · VM-F pendente | G5 e nenhuma NC crítica aberta | G6, parecer formal, restrições e escopo de uso aprovados | 0% |

## Evidências e pendências

- **A1/A2.** [Aprovação de A1 em 11/12 e inventário A2](https://github.com/keyzermoura/Estatistica/blob/17deccc6b33640061a126f1430b0100ff3ab64b3/docs/auditoria/VM_PACOTE_A2_OPERACOES_CRITICAS.md). Conferir RT-A2-001 a 010 em salvar, excluir, assinar, aprovar, criar versão e exportar. O [teste do ZIP](https://github.com/keyzermoura/Estatistica/blob/17deccc6b33640061a126f1430b0100ff3ab64b3/docs/auditoria/VM_A2_ZIP_DOWNLOAD.md) reabre sete entradas após chamada direta. O PR #23 acrescenta o clique real e testes de bloqueio. Relacionar B7-50 a 57 e 68.
- **A3/A4.** [Duas abas no Chromium](https://github.com/keyzermoura/Estatistica/blob/17deccc6b33640061a126f1430b0100ff3ab64b3/docs/auditoria/VM_A3_REAL_TABS.md) exercitam o adaptador. Integrar com db.ts e provar exclusividade, transferência e recuperação após fechamento. Em A4 testar cópia corrompida, restauração interrompida e retorno ao estado anterior. B7-69 a 73 e 78.
- **A5.** Reconciliar os PRs em branch isolada. O [registro E-019](auditoria/REGISTRO_EXECUCAO_TESTES.md) especifica testes. Conferir execução dos lotes D01–D04, identidade de peça, analista e réplica. Manter D05 e C13 como decisões científicas separadas. Registrar diferenças entre o histórico e a versão candidata.
- **VM-B.** [Plano B01–B06](https://github.com/keyzermoura/Estatistica/blob/af070a8ebb458c60eee174fbdf17a702349f2978/docs/auditoria/VM_B_PLANO_QUALIFICACAO.md) e [reprodução de 14 valores SciPy](https://github.com/keyzermoura/Estatistica/blob/ad8bd5b8691b80152207ce14c5a55ac46e219c05/docs/auditoria/VM_B_REFERENCIAS_REEXECUCAO.md). Em B02, revalidar NC-B02-001 e 003 corrigidas na branch. Permanecem abertas 002 (modelo e denominadores) e 004 (grupos incompletos). Para B03 exatidão, B04 incerteza e conformidade, B05 atributos e diagnósticos e B06 delineamento, fixar referências e tolerâncias antes da comparação. Cobrir ausências, desequilíbrio e fronteiras numéricas.
- **VM-C/D.** O [plano de casos](https://github.com/keyzermoura/Estatistica/blob/fe476f86566bfef31fe12947a009957feb000c78/docs/auditoria/VM_CD_PLANO_QUALIFICACAO.md) desdobra o [plano inicial](https://github.com/keyzermoura/Estatistica/blob/af070a8ebb458c60eee174fbdf17a702349f2978/docs/auditoria/VM_CD_PLANO_QUALIFICACAO.md) em fio cirúrgico destrutivo, dimensão repetida nos perfis dimensional e físico não destrutivo, método analítico quantitativo e atributo binário. Demonstrar o percurso completo por perfil na versão comum, incluindo critérios versionados, decisão aplicável, assinatura, histórico e auditoria.
- **H01.** [Homologação](https://github.com/keyzermoura/Estatistica/blob/17deccc6b33640061a126f1430b0100ff3ab64b3/docs/auditoria/VM_H01_PAGES.md) auxilia VM-C. Última tentativa relatada em conversa falhou na configuração do Pages. Confirmar origem isolada, permissões, execução do workflow, URL e teste de acesso antes de anunciar publicação. Usar dados fictícios.
- **Regressão local de 13/12.** Somente main 7a9de9e, Windows, Node 24.21.0. Build e 314 testes unitários passaram. Chromium com um processo passou em 4/7. Reavaliar cadastro por atributo, título de configurações duplicado e painel de abas. ESLint apontou 2 erros e 93 avisos, Prettier sinalizou 139 arquivos. Repetir na versão comum.

## ME-05 e ME-06 · Planejamento experimental

| Itens | Evidência nos PRs #24 e #27 | Trabalho que falta para qualificação |
|---|---|---|
| PE-01 a PE-03 | Sorteio reproduzível, hierarquia de unidades e contagem por dia, lote e réplica | Repetir T01 a T03 na versão comum de ME-03, com controles de autoria e recuperação |
| PE-04 e PE-05 | Comparação de X e N, limites de reuso e exemplo misto sem alterar o plano | Demonstrar custo, reserva, capacidade e tempo em PE-05. Manter poder e precisão condicionados à justificativa estatística |
| PE-06 | [Referências VM-CD-ref/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE06_09_REFERENCIAS.md) de confundimento, células ausentes e componentes. Proteção descritiva mantida | Verificar modelo e estimabilidade com ME-04 B02 e B06 |
| PE-07 e PE-08 | [Dicionário VM-PE/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE04_07_INTERCAMBIO.md), prévia com balanço e diagnósticos, origem vinculada ao evento de gravação | Reconciliar o plano com as execuções por ID. Justificar substituições, faltas e impacto dos desvios |
| PE-09 | Enumeração em Python reproduz os 288 IDs e as contagens de X e N. Dez referências adicionais preparadas | Confrontar estimandos e limites com fonte independente e tolerâncias definidas previamente |

**Evidência de engenharia.** A [CI](https://github.com/keyzermoura/Estatistica/actions/runs/49186994174/job/151312908993) do [PR #24](https://github.com/keyzermoura/Estatistica/pull/24) passou em 414 testes e o [Chromium](https://github.com/keyzermoura/Estatistica/actions/runs/49186994229/job/151312909175) passou em 29 testes sem repetição automática. Os dois casos físicos de 144 execuções usam, respectivamente, 12 peças reutilizáveis e 144 corpos de prova distintos. Cada fluxo de tela preencheu um resultado. A [matriz da revisão 377872c](https://github.com/keyzermoura/Estatistica/blob/fe476f86566bfef31fe12947a009957feb000c78/docs/auditoria/VM_CD_MATRIZ_PE.md) inclui SHA, ambiente, comandos, resultado observado e limitações. O [registro B7](auditoria/REGISTRO_B7.md) mantém os achados abertos para revalidação.

**Evidência complementar.** No [PR #27](https://github.com/keyzermoura/Estatistica/pull/27), SHA [28fc071](https://github.com/keyzermoura/Estatistica/commit/28fc07151722a7e91a4b095e73a8eb6d6e4f0969) sobre 74a188c, o GitHub executou [CI](https://github.com/keyzermoura/Estatistica/actions/runs/49301785206/job/151695709108) e [Chromium](https://github.com/keyzermoura/Estatistica/actions/runs/49301785199/job/151695709436) em Ubuntu com Node 20.20.2. Tipos, 431 testes, 12 referências exatas, build e 30 fluxos de navegador concluídos com sucesso. Permanece o aviso de tamanho do pacote. Os casos e comandos estão na [matriz, E4 e E5](https://github.com/keyzermoura/Estatistica/blob/fe476f86566bfef31fe12947a009957feb000c78/docs/auditoria/VM_CD_MATRIZ_PE.md). Os dez casos de efeitos e variância ainda exigem confronto com o motor.

**Plano de F03 em 14/12.** Reconciliar plano e coleta em PE-08, incluindo substituições, dados ausentes e revisão de desvios. Em paralelo, preparar custos e capacidade em PE-05. F02 revisa as referências PE-06 e PE-09 antes de ampliar a inferência. F04 confere a repetição na versão comum.

## Posição no GitHub em 14/12

O plano partiu de d687ea1. A tabela registra as referências verificadas antes do envio desta atualização documental. O PR #27 está aberto sobre o #24. O #26 reúne a atualização documental do roadmap mestre e de B7. A prévia continua em 17deccc. Os resultados das demais branches não são evidência de uma versão integrada.

| Referência | SHA | Destino ou finalidade |
|---|---|---|
| main | 7a9de9e | Base preservada |
| [#20](https://github.com/keyzermoura/Estatistica/pull/20) fix/vm-critical-operations | 17fe8f0 | fix/vm-persistence-controller |
| [#21](https://github.com/keyzermoura/Estatistica/pull/21) docs/vm-roadmap-accelerated | af070a8 | fix/vm-critical-operations |
| [#22](https://github.com/keyzermoura/Estatistica/pull/22) test/vm-b01-independent-reference | ad8bd5b | fix/vm-critical-operations |
| [#23](https://github.com/keyzermoura/Estatistica/pull/23) codex/nc008-interface | 60d0094 | preview/vm-homologacao |
| [#24](https://github.com/keyzermoura/Estatistica/pull/24) feat/vm-pe01-03-planejamento-experimental | [74a188c](https://github.com/keyzermoura/Estatistica/commit/74a188ce2556d3f762f38abad4ab50c754eebab9) | fix/vm-critical-operations |
| [#25](https://github.com/keyzermoura/Estatistica/pull/25) docs/vm-cd-planejamento-integrado | [fe476f8](https://github.com/keyzermoura/Estatistica/commit/fe476f86566bfef31fe12947a009957feb000c78) | docs/vm-roadmap-accelerated |
| [#27](https://github.com/keyzermoura/Estatistica/pull/27) feat/vm-pe04-07-comparacao-coleta | [28fc071](https://github.com/keyzermoura/Estatistica/commit/28fc07151722a7e91a4b095e73a8eb6d6e4f0969) | feat/vm-pe01-03-planejamento-experimental |
| [preview/vm-homologacao](https://github.com/keyzermoura/Estatistica/commit/17deccc6b33640061a126f1430b0100ff3ab64b3) | 17deccc | Prévia para avaliação |

## Como retomar e atualizar

1. Consultar as referências remotas e comparar os SHAs com esta tabela. Ler o registro B7 e os relatórios da entrega em curso. O histórico das conversas “Continuar avaliação Estatistica” e “Retomar avaliação estatística” complementa as fontes do GitHub.
2. F01 engenharia, F02 estatística e F03 funcional/metrologia registram por mudança o ID, SHA, ambiente, dados sintéticos, comando, resultado esperado e observado, limitações e link da evidência. F04 qualidade confere vínculos, duplicidades e riscos.
3. Atualizar o registro B7 e a tabela abaixo no mesmo PR de documentação. Discriminar proposta, implementação, teste e aceite. Recalcular cobertura pelas descrições identificadas e aceite por decisão documentada. Preservar IDs antigos.
4. Manter a main intacta. Mudanças científicas, de escopo e liberação institucional dependem de aprovação do responsável. Preparação paralela é permitida. Não encerrar uma NC com base apenas em build ou teste isolado.

| Data | ID | Decisão e responsável | Evidência | Próximo controle |
|---|---|---|---|---|
| 11/12/2026 | A1 | Aprovado pelo responsável | [Inventário A2](https://github.com/keyzermoura/Estatistica/blob/17deccc6b33640061a126f1430b0100ff3ab64b3/docs/auditoria/VM_PACOTE_A2_OPERACOES_CRITICAS.md) | Qualificar A2 |
| 12/12/2026 | V1 | Plano acelerado aprovado pelo responsável | [Plano V1](https://github.com/keyzermoura/Estatistica/blob/af070a8ebb458c60eee174fbdf17a702349f2978/docs/auditoria/VM_ROADMAP_V1.md) | Relatório por macroentrega |
| 13/12/2026 | B7 | Consolidação documental sem novo aceite | [Registro](auditoria/REGISTRO_B7.md) | Confirmar B7-07 a B7-10 e revalidar achados |
| 14/12/2026 | VM-C/D · ME-05 e ME-06 | F03/F04 · Registro técnico para revisão, sem decisão de aceite | [PR #24](https://github.com/keyzermoura/Estatistica/pull/24), [PR #25](https://github.com/keyzermoura/Estatistica/pull/25) e [PR #27](https://github.com/keyzermoura/Estatistica/pull/27) | Conferir T01 a T09 e registrar decisões separadas de G3 e G4 |
| 16/12/2026 | PE-05.3 · ME-05/06 | [PR #31](https://github.com/keyzermoura/Estatistica/pull/31) sobre #30, sem aceite | [Evidências e equações](https://github.com/keyzermoura/Estatistica/blob/00be9c4d936c0e73ef9a5c904edf81d5d0b2e6c4/docs/auditoria/VM_PE05_03_CENARIOS.md) | Comparar as implementações de PE-05 e PE-08 |

## Atualização de F03 e F04 · 16/12/2026

PE-05.3 passou no build, em 448 testes unitários e duas repetições do fluxo de navegador. Cenários locais ficam fora do backup SQLite. G3/G4 seguem pendentes. Os testes das bases #20, #28 e #29 passaram separadamente. A próxima entrega deve confrontar os fluxos de reconciliação de #28 e #29 com os mesmos casos de faltas, duplicidades e substituições e comparar o simulador de #28 com #30/#31 antes de escolher a versão comum. Preservar a investigação NC008 do #23.

## 17/12/2026 · PE-05.15 · Persistência e recuperação

[PR #32](https://github.com/keyzermoura/Estatistica/pull/32) sobre #30 em 8d964f0. [Evidência de qualificação em 874e37d](https://github.com/keyzermoura/Estatistica/blob/874e37d15009ce55e810dab961ad2f673a77360b/docs/auditoria/VM_CD_PE05_QUALIFICACAO.md). Build, 459 testes unitários e quatro fluxos Chromium aprovados localmente. A versão SQLite inclui cenários no backup. A versão local do #31 permanece separada, sem migração. Revisar compatibilidade e divergências de PE-08 entre #28 e #29 antes de consolidar. CA05, G3 e G4 seguem pendentes.

## 17/12/2026 · Reconciliação e compatibilidade

| Entrega | Base e evidência | Verificação local |
|---|---|---|
| [PE-08 · #33](https://github.com/keyzermoura/Estatistica/pull/33) | #28 com comparador do #29 · [a464187](https://github.com/keyzermoura/Estatistica/blob/a464187ac4c511b2c668b0cc0548de9360648f10/docs/auditoria/VM_PE08_INTEGRIDADE.md) | 504 unitários, cinco fluxos Chromium, build |
| [PE-05.16 · #34](https://github.com/keyzermoura/Estatistica/pull/34) | #32 com leitura de cópia local #31 · [384ea21](https://github.com/keyzermoura/Estatistica/blob/384ea21c256997d2f04b896b76a18f6850fa37b5/docs/auditoria/VM_CD_PE05_QUALIFICACAO.md) | 465 unitários, dois fluxos Chromium, build |

Próxima entrega proposta para revisão em versão comum. Confrontar os simuladores de #28 e #34, conferir recuperação e congelamento no mesmo estudo e qualificar o impacto dos desvios com referências independentes. Definir aceite formal dos desvios antes de liberar substituições. Sem merge, migração automática ou aceite de G3/G4.

## 17/12/2026 · Homologação conjunta PE-05 e PE-08

[PR #35](https://github.com/keyzermoura/Estatistica/pull/35) com as duas frentes dos PRs #33 e #34. [Relatório da versão 8fa9d31](https://github.com/keyzermoura/Estatistica/blob/8fa9d3154b998d803bd09a60473a5bba6c65562a/docs/auditoria/VM_PE05_PE08_HOMOLOGACAO.md). Na mesma base passaram 543 testes unitários e 34 testes Chromium, incluindo recuperação e congelamento no mesmo estudo. Build aprovado com aviso de tamanho. Posto e dois contrastes conferidos por eliminação inteira em 512 máscaras de uma grade 3 × 3. O resultado está limitado ao suporte estrutural por par de fatores.

Próxima etapa proposta para F02 e F03: comparar viés e cobertura sob perdas aleatórias e dependentes do resultado, mantendo a taxa fixa. Avaliar separadamente modelos e critérios antes de conceder aceite. G3/G4 seguem em revisão. Sem publicação pública da aplicação ou merge na main.

## 17/12/2026 · PE-09 · Perdas pareadas com taxa fixa

[PR #36](https://github.com/keyzermoura/Estatistica/pull/36) sobre #35 · [Relatório e reprodução](https://github.com/keyzermoura/Estatistica/blob/3b13c6108fbbdb25e62bffb84c3511a68b3b7ade/docs/auditoria/VM_REML_MC_v3.md) · [CSV](https://github.com/keyzermoura/Estatistica/blob/3b13c6108fbbdb25e62bffb84c3511a68b3b7ade/docs/auditoria/VM_REML_MC_v3.csv).

F02/F03 · 15.000 bases sintéticas e 60.000 ajustes, com 60 confrontos no motor experimental. Com 50% de perda em pares no cruzado, a cobertura da média caiu de 95,06% por sorteio para 61,04% ao perder o maior resultado. Efeito restrito às condições simuladas. Incluído alerta na tela e no diagnóstico JSON. Reprodução local confirmada, 9 testes Python, 545 unitários e 34 Chromium aprovados, build com aviso de tamanho. G2, G3 e G4 seguem sem aceite integral.

Próxima etapa proposta para revisão técnica. Comparar taxas menores e seleção parcial por limiar. Distinguir sensibilidade analítica de critérios de liberação, com avaliação independente antes de qualquer mudança científica.

## 17/12/2026 · PE-09 v4 · Taxas e elegibilidade

[PR #37](https://github.com/keyzermoura/Estatistica/pull/37) sobre #36 · [Relatório e matriz](https://github.com/keyzermoura/Estatistica/blob/5383bf627aab820a4e2e2b74a656a2a00f7507fd/docs/auditoria/VM_REML_MC_v4.md) · [Taxas fixas](https://github.com/keyzermoura/Estatistica/blob/5383bf627aab820a4e2e2b74a656a2a00f7507fd/docs/auditoria/VM_REML_MC_v4.csv) · [Limite instrumental](https://github.com/keyzermoura/Estatistica/blob/5383bf627aab820a4e2e2b74a656a2a00f7507fd/docs/auditoria/VM_REML_LIMITS_v4.csv).

F02/F03 · 255.000 ajustes sintéticos, 51 cenários balanceados e 12 cenários adicionais de censura inferior. No cruzado, a cobertura do intervalo de 95% da variância residual a 5% de perda foi de 94,94% por sorteio e 70,88% com exclusão dos maiores valores. A matriz na interface e no JSON orienta revisão de vínculos, cobertura, contrastes e repetição. Sem corte automático por taxa ou alteração de critérios científicos. Verificação local com 12 testes Python, 547 unitários e 34 Chromium aprovados e build com aviso de tamanho.

Próxima etapa proposta para revisão técnica em F02/F04. Variar a concentração das perdas entre grupos e dias, testar modelos explícitos de censura e revisar a matriz com casos independentes antes de deliberar sobre critérios de liberação. G2, G3 e G4 permanecem sem aceite integral.

## 18/12/2026 · PE-09 v5 · Concentração, censura e suporte conjunto

[PR #40](https://github.com/keyzermoura/Estatistica/pull/40) sobre #37 · [Relatório, resultados e reprodução](https://github.com/keyzermoura/Estatistica/blob/fa1d4a325a99d7e6363be5d30b94d64ca779f7d9/docs/auditoria/VM_PE09_V5.md).

F02/F03 · 100.000 avaliações pareadas em estudos sintéticos com perdas dispersas ou concentradas por analista, dia e lote a 5%, 10%, 20%, 25% e 30%. A 25% desaparece um nível inteiro no cenário concentrado. Em 50.000 ajustes com limite inferior conhecido, o modelo gaussiano censurado reduziu o viés absoluto da média nos dez cenários. Com dependência entre leituras, o ajuste é uma aproximação marginal.

F02/F04 · Painel e JSON destacam os níveis mais afetados. Das 256 máscaras do cubo binário verificadas por determinantes, oito conservaram o posto por pares e perderam suporte conjunto. Nenhum corte automático por percentual. Verificação local com 16 testes Python, 552 unitários e build com aviso de tamanho. Os 34 testes Chromium passaram antes do ajuste final do posto máximo em planos vazios.

Próxima etapa proposta para revisão técnica. Comparar o modelo marginal com um modelo misto censurado e medir cobertura dos intervalos. Validar contrastes específicos de desenhos aninhados e perdas em níveis intermediários. G2, G3 e G4 permanecem sem aceite integral.

## 18/12/2026 · PE-09 v6 · Modelo misto, cobertura e elegibilidade aninhada

[PR #41](https://github.com/keyzermoura/Estatistica/pull/41) sobre #40 · [Relatório e CSV](https://github.com/keyzermoura/Estatistica/blob/e3690232852daa8a0de4e38be788797d6766e48e/docs/auditoria/VM_PE09_V6.md)

F02/F04 · Modelo experimental gaussiano com intercepto aleatório e censura inferior conhecida. Em 500 estudos por taxa (5%, 10%, 20%, 25% e 30%), oito grupos, correlação 0,5, a cobertura do IC de 95% da média foi de 41,8–44,0% no marginal, 89,6–90,6% no misto normal e 94,4–95,0% no misto com aproximação t de 7 GL. Um ajuste misto inválido a 30%. A precisão Monte Carlo de aproximadamente um ponto percentual limita a interpretação.

A matriz do aplicativo separa contraste entre origens e repetição interna por analista e lote. Verificação de 256 máscaras locais, painel, JSON e alertas no relatório. Sem mudança de parecer científico.

Próxima etapa proposta para revisão técnica. Variar grupos, correlações e desequilíbrios, avaliar intervalos dos componentes de variância e integrar a hierarquia de origem, analista, lote e dia à simulação. G2, G3 e G4 permanecem pendentes.

Verificação local com 556 testes unitários, 20 Python e build com aviso de tamanho. Chromium com 33/34 na execução integral e ambos os fluxos de planejamento aprovados após correção do seletor.

## 18/12/2026 · PE-09 v7 · Variâncias e desbalanceamento

[PR #42](https://github.com/keyzermoura/Estatistica/pull/42) sobre #41 · [Relatório e três CSV](https://github.com/keyzermoura/Estatistica/blob/68c87ccf8343edfd45b5165ec1a82809296e545d/docs/auditoria/VM_PE09_V7.md)

F02/F04 · 18.000 tentativas em 36 cenários pareados com 4, 8 e 16 grupos, correlação intraclasse de 0,10, 0,50 e 0,80, grupos de 20 ou alternados de 5 e 35, sem censura e com alvo de 30%. Dos 17.006 ajustes válidos, sete produziram limite logarítmico não finito entre grupos. A cobertura condicional logarítmica variou de 93,5% a 97,4% para a variância residual e de 80,2% a 99,7% entre grupos. A referência independente em dados completos e 3.000 ajustes de sensibilidade complementam a análise.

O componente entre grupos permanece em qualificação. Próxima etapa proposta para revisão técnica com perfil de verossimilhança, bootstrap paramétrico e variância nula, seguida da extensão à hierarquia experimental. Sem alteração no cálculo oficial ou liberação de G2, G3 e G4.

Verificação local com 28 testes Python, 556 unitários e build com aviso de tamanho.

## 18/12/2026 · PE-09 v8 · Perfil, bootstrap e variância nula

[PR #43](https://github.com/keyzermoura/Estatistica/pull/43) sobre #42 · [Relatório e resultados](https://github.com/keyzermoura/Estatistica/blob/8459ceb774fe5bf7ded638d1dd6538d33416007e/docs/auditoria/VM_PE09_V8.md)

F02/F04 · 15.000 estudos completos em 30 cenários com 4, 8 e 16 grupos e correlação intraclasse de 0, 0,001, 0,01, 0,10 e 0,50. Comparação de perfil REML e bootstrap paramétrico percentil com 499 reamostragens por estudo. Para ρ = 0,50, o perfil entre grupos cobriu 93,2–96,2% e o percentil 79,6–91,8%. A calibração bootstrap do teste de variância nula gerou 3,2–5,4% de falsos positivos. A potência para ρ = 0,01 ficou em 8,4–18,4%.

Piloto de máxima verossimilhança com 600 estudos censurados. Com oito grupos, ρ = 0,10 e alvo de 30% de censura, a cobertura do perfil entre grupos foi 92/100 no balanceado e 88/100 no desbalanceado. Próxima etapa proposta para revisão técnica com bootstrap que reaplique o limite instrumental, perfil residual censurado e maior replicação. A extensão à hierarquia experimental permanece pendente. Sem alteração no cálculo oficial ou liberação de G2, G3 e G4.

Reprodução dos três CSV, 35 testes Python, 556 unitários e build com aviso de tamanho.

## 18/12/2026 · PE-09 v9 · Perfil residual e bootstrap censurado

[PR #44](https://github.com/keyzermoura/Estatistica/pull/44) sobre #43 · [Relatório e quatro CSV](https://github.com/keyzermoura/Estatistica/blob/91ad87d201b0a0989f6e40546abf7387e1c04618/docs/auditoria/VM_PE09_V9.md)

F02/F04 · 2.400 estudos sintéticos em 12 cenários com oito grupos, ρ de 0, 0,10 e 0,50, desenhos 20/20 e 5/35 e alvos de 10% e 30% de censura inferior. O perfil da variância residual cobriu 2.281/2.400 (95,04%). Nos 720 estudos pareados, foram 688 acertos do perfil e 680 do bootstrap percentil com reaplicação do limite fixo. Os 143.280 reajustes foram válidos. Para a variância positiva entre grupos, o percentil cobriu 372/480 (77,5%).

Priorizar a validação do perfil residual e testar calibração bootstrap da razão de verossimilhanças entre grupos sob censura, incluindo variância nula e outros números de grupos. A hierarquia experimental completa e o aceite de G2, G3 e G4 permanecem pendentes. Sem mudança no cálculo oficial.

Verificação independente de 48 extremos, reprodução de 12 estudos, 43 testes Python, 556 testes unitários e build com aviso de tamanho.

## 18/12/2026 · PE-09 v10 · Calibração bootstrap e fronteira zero sob censura

[PR #45](https://github.com/keyzermoura/Estatistica/pull/45) sobre #44 · [Relatório e seis arquivos CSV](https://github.com/keyzermoura/Estatistica/blob/ec8446066040c7a10003d2bd809bf9cd04a474ff/docs/auditoria/VM_PE09_V10.md)

F02/F04 · Razão de verossimilhanças sob censura inferior de 30%, com 4, 8 e 16 grupos, desenhos 20/20 e 5/35. Calibração padronizada em 42 condições e validação independente em 4.800 estudos, 4.794 válidos. Para variância entre grupos de 0,50, a cobertura passou de 89,67% para 95,08%, com intervalos mais largos. Em nova campanha na fronteira, a calibração ampliada rejeitou indevidamente zero em 286/5.994 (4,77%).

Manter em qualificação. A aproximação por tabela e o bootstrap ajustado por estudo concordaram em 36/36 casos predefinidos, mas em apenas 10/24 desafios selecionados perto do corte. Em 22/24 desafios, o intervalo de incerteza Monte Carlo incluiu 5%. Próxima etapa proposta com maior precisão perto do corte e outras taxas de censura. A hierarquia experimental completa e o aceite de G2, G3 e G4 seguem pendentes.

Verificação local com 54 testes Python, 556 testes unitários e build com aviso de tamanho. Sem mudança no cálculo oficial.

## 18/12/2026 · PE-09 v11 · Bootstrap adaptativo e triagem de precisão

[PR #46](https://github.com/keyzermoura/Estatistica/pull/46) sobre #45 · [Relatório e três CSV](https://github.com/keyzermoura/Estatistica/blob/0a983d86ce4dde8de726840cb0a1a89b9f3d35f4/docs/auditoria/VM_PE09_V11.md)

F02/F04 · Bootstrap adaptativo para a razão de verossimilhanças censurada com verificações aos 199, 799 e 1.999 sorteios acumulados e controle de Bonferroni por candidato. Avaliação de 36 estudos sob 5%, 10%, 20% e 30% de censura alvo, além de 24 desafios selecionados na v10. Em 168 trajetórias, 86.783 de 86.832 reamostragens válidas. Redução de 74,14% frente a executar 1.999 sorteios para todas. Nos desafios, 16/24 permaneceram inconclusivos.

Simulador opcional de contagens acumuladas junto à matriz, sem alteração do parecer ou do JSON do estudo. As 230 etapas coincidiram com o cálculo Python. Verificação com 60 testes Python, 560 unitários, 34 Chromium e build com aviso de tamanho.

Próxima etapa proposta para revisão técnica com uma campanha independente de maior precisão perto do corte, avaliação do erro do teste completo e extensão à hierarquia experimental. G2, G3 e G4 permanecem pendentes.

## 19/12/2026 · PE-09 v12 · Precisão ampliada e erro do procedimento completo

[PR #47](https://github.com/keyzermoura/Estatistica/pull/47) sobre #46 · [Relatório e cinco CSV](https://github.com/keyzermoura/Estatistica/blob/1d70a17554ebee897d911a27b4774d5b29975af3/docs/auditoria/VM_PE09_V12.md)

F02/F04 · Protocolo independente de cinco etapas até 4.999 sorteios. Nos 24 desafios, a largura mediana do intervalo de Monte Carlo caiu 35,15%, com 16 inconclusivos em cada versão e aumento de 41.376 para 104.976 sorteios. Mantido o protocolo original como padrão. O simulador separa revisão numérica, continuidade e encerramento inconclusivo.

Em 400 estudos independentes com oito grupos e censura alvo de 30%, houve 16 rejeições falsas (4%), 380 não rejeições e quatro inconclusivos (1%). A taxa por cenário variou de 2% a 7%. Os intervalos ainda são amplos para confirmar controle em cada desenho.

Próxima etapa proposta para revisão técnica com mais estudos por cenário, avaliação de potência contra hipóteses falsas e variação do número de grupos e da censura. Hierarquia experimental completa e aceite de G2, G3 e G4 pendentes. Sem mudança no parecer oficial.

Verificação com 67 testes Python, 562 unitários, 34 Chromium e build com aviso de tamanho.

## 20/12/2026 · PE-09 v13 · Potência sob censura e distribuição de leituras

[PR #48](https://github.com/keyzermoura/Estatistica/pull/48) sobre #47 · [Relatório, painel e sete CSV](https://github.com/keyzermoura/Estatistica/blob/f069ae60a5638c5537edbb75a8d4a1f5cb376978/docs/auditoria/VM_PE09_V13.md)

F02/F04 · 140.000 avaliações, incluindo 1.000 estudos por cenário na grade principal com 4, 8 e 16 grupos e censura alvo de 5%, 10%, 20% e 30%. Erro tipo I de 3,4% a 6,4%. Potência de 6,8–14,7% para b = 0,01, 39,2–90,8% para 0,10 e 87,7–100% para 0,50. Com 160 leituras e censura de 30%, a repetição encontrou 68,95% em 8 × 20 para b = 0,10, sem superioridade estabelecida. Bootstrap adaptativo em 600 estudos da grade com 586/588 decisões concordantes, 11 inconclusivos e uma falha numérica.

Passaram 77 testes Python, 562 unitários, 35 de navegador (um em repetição isolada após timeout) e build. Próxima etapa de pesquisa prevê ampliar a verificação adaptativa em desenhos desbalanceados e dimensionar estudos para efeitos pequenos. G2/G3/G4 pendentes. Sem alteração no motor oficial.

## 20/12/2026 · PE-09 v14 · Dimensionamento e matriz de potência sob censura

[PR #49](https://github.com/keyzermoura/Estatistica/pull/49) sobre #48 · [Relatório e dados](https://github.com/keyzermoura/Estatistica/blob/a794c8274c0d42504d498a59c18ff409d253f2a3/docs/auditoria/VM_PE09_V14.md)

F02/F04 · Matriz experimental de 30 cenários integrada ao painel de perdas. Em 32.994 avaliações com censura de 30% e ICC alternativa de 1%, os desenhos 24 × 190 e 32 × 150 atenderam às metas de 80% e 90%, com potência de 95,95% e 95,70%. O primeiro perdeu duas calibrações. Apenas o segundo não teve falhas em nenhuma etapa. A campanha não determina o mínimo amostral. Bootstrap em 480 estudos de grupos 5/35 com 459 concordâncias em 460 decisões comparáveis, 18 inconclusivos e duas falhas numéricas.

Passaram 82 testes Python, 562 unitários, quatro de navegador do planejamento e build. Sem mudança no parecer. G2/G3/G4 pendentes. A próxima etapa prevê investigar falhas numéricas, refinar a busca perto de 80% e 90% e confirmar os candidatos com nova calibração e bootstrap ajustado.

## 20/12/2026 · PE-09 v15 · Estabilidade numérica e confirmação independente

[PR #50](https://github.com/keyzermoura/Estatistica/pull/50) sobre #49 · [Relatório e dados](https://github.com/keyzermoura/Estatistica/blob/2706b0d9833cb891c384c18b8e90c049dc85326d/docs/auditoria/VM_PE09_V15.md)

F02/F04 · Recuperados dez ajustes, 11 reajustes internos e dois estudos desbalanceados da v14. Com ICC alternativa de 1% e censura de 30%, duas rodadas independentes totalizaram 87.984 avaliações em oito desenhos. Menores totais que passaram na triagem para 80% e 90% foram 24 × 120 e 24 × 165, respectivamente. O painel de perdas exibe as duas rodadas e mantém o histórico. Sem alteração no parecer.

O bootstrap adaptativo teve 141.680 reajustes válidos em 320 estudos novos, dez inconclusivos e nenhuma falha numérica. Com 20 estudos por hipótese e desenho, ainda falta precisão para certificar as metas pelo procedimento adaptativo. Próxima etapa prevê ampliar a amostra externa nos dois candidatos e investigar os casos limítrofes 32 × 95 e 32 × 130. G2/G3/G4 pendentes.

Passaram 88 testes Python, 562 unitários, quatro testes de navegador do planejamento e build com aviso de tamanho do pacote.

## 20/12/2026 · PE-09 v16 · Bootstrap adaptativo e sensibilidade à censura

[PR #51](https://github.com/keyzermoura/Estatistica/pull/51) sobre #50 · [Relatório e dados](https://github.com/keyzermoura/Estatistica/blob/e1c4e9a3a3922432209bc8a01e5659cb65011145/docs/auditoria/VM_PE09_V16.md)

F02/F04 · 1.040 avaliações adaptativas, 421.010 reajustes válidos, 24 inconclusivos e nenhuma falha numérica. Para ICC de 1% e censura de 30%, 100 estudos por hipótese e desenho estimaram potência de 85% em 24 × 120 e 92% em 24 × 165. Os limites inferiores foram 76,47% e 84,84%. Os dois desenhos continuam candidatos, sem confirmação adaptativa.

Com mais 65.988 avaliações da grade, 32 × 95 e 32 × 130 atingiram suas metas a 5%, 10% e 20% de censura e permaneceram inconclusivos a 30%. Nenhum dos dez cenários obteve confirmação conjunta. Painel atualizado sem alterar o parecer. Próxima etapa prevê dimensionar a amostra externa por precisão e quantificar o impacto dos inconclusivos. G2/G3/G4 pendentes.

Passaram 93 testes Python, 562 unitários, quatro testes de navegador do planejamento e build com aviso de tamanho do pacote.

## 20/12/2026 · PE-09 v17 · Precisão externa e impacto dos inconclusivos

[PR #52](https://github.com/keyzermoura/Estatistica/pull/52) sobre #51 · [Relatório e dados](https://github.com/keyzermoura/Estatistica/blob/f1f4b26e90ac56c9deaf77f32ac6004a4a4d38b9/docs/auditoria/VM_PE09_V17.md)

F02/F04 · 1.050 estudos externos novos com ICC alternativa de 1% e censura de 30%. Planejamento pela meia largura média do IC de 95%, com alvos de 3 p.p. para erro tipo I e 4 p.p. para potência. Em 24 × 120 observamos potência de 78,86% (IC 74,20–83,02%) e em 24 × 165, 91% (86,15–94,58%). A precisão observada atingiu o alvo apenas sob H0. As duas metas de potência continuam inconclusivas.

Dos 20 inconclusivos, quatro passaram a rejeição e 16 continuaram sem decisão na repetição independente. Nem o cenário extremo confirma as metas. O painel preserva o resultado principal. Para controlar a largura em qualquer contagem, a grade conservadora prevê 625 estudos sob H1 e 1.100 sob H0 por desenho. Próxima etapa prevê investigar desenhos com margem adicional, revisar projeções e pré-especificar uma confirmação independente. G2/G3/G4 pendentes. Sem alteração do parecer.

Passaram 98 testes Python, 562 unitários, quatro testes de navegador do planejamento e build com aviso de tamanho do pacote.
