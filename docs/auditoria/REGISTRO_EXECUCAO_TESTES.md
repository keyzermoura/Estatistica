# Registro de Execução dos Testes — ValidaMétodo

- **Versão:** 0.3
- **Data de abertura:** 2026-12-01
- **Plano relacionado:** [PLANO_VALIDACAO_MOTOR_ESTATISTICO.md](./PLANO_VALIDACAO_MOTOR_ESTATISTICO.md)
- **Estado geral:** AN05-T01 e AN05-T03 executados em branch de auditoria; ambos reprovados nos critérios definidos. A suíte preexistente permanece aprovada, mas a CI da branch falha nos dois novos casos.

## 1. Regras de registro

Este documento é histórico cumulativo. Não apagar nem reescrever resultados de execuções anteriores para refletir retestes. Cada nova execução deve ser acrescentada como nova entrada, com seu próprio commit e evidências.

Estados permitidos:
- **Especificado**
- **Aguardando execução**
- **Executado — aprovado**
- **Executado — reprovado**
- **Bloqueado**
- **Não aplicável**

Um caso somente poderá ser marcado como aprovado ou reprovado após execução real. Inspeção estática, cálculo manual e expectativa teórica não são resultados de execução do software.

## 2. Sumário dos casos

| ID | Achado | Caso | Estado | Resultado observado |
|---|---|---|---|---|
| AN05-T01 | AN-05 | Diagnóstico da estrutura experimental | Executado — reprovado | `canRunNestedAnova` retornou `true` apesar de três analistas por peça (E-004) |
| AN05-T02 | AN-05 | Inspeção do adaptador dimensional | Aguardando execução | Revisão estática preliminar registrada em E-002; sem teste dinâmico |
| AN05-T03 | AN-05 | Dados sintéticos com efeitos conhecidos | Executado — reprovado | σ_rep observado 0,0374166 mm; referência intra-analista 0,0141421 mm (E-004) |
| AN05-T04 | AN-05 | Controle positivo de compatibilidade | Especificado | Ainda não executado |
| AN01-T01 | AN-01 | Variância residual zero e médias diferentes | Especificado | Ainda não executado |
| AN01-T02 | AN-01 | Variância residual zero e médias iguais | Especificado | Ainda não executado |
| AN01-T03 | AN-01 | Controle com variância residual positiva | Especificado | Ainda não executado |
| AN01-T04 | AN-01 | Variância residual positiva muito pequena | Especificado | Ainda não executado |

## 3. Registro de execução

### Execução E-000 — Abertura do registro

- **Data:** 2026-12-01
- **Tipo:** preparação documental
- **Branch:** não aplicável
- **Commit testado:** nenhum
- **Comandos executados:** nenhum comando de teste
- **Casos executados:** nenhum
- **Resultado:** documentação inicial criada; testes permanecem não executados.
- **Conclusão:** não há aprovação nem reprovação de software nesta entrada.
- **Evidência:** arquivos de plano, dados sintéticos e este registro no repositório.

### Execução E-001 — CI de referência da suíte existente

- **Data/hora:** 2026-12-01, início às 12:17:31 UTC
- **Tipo:** execução automatizada de referência (GitHub Actions)
- **Branch:** `main`
- **Commit SHA:** `5ee98666b3077003f1808466923a8500ba9de738`
- **Workflow:** `CI`, execução nº 10, run ID `46644668157`
- **Ambiente:** Ubuntu; Node.js `20.20.2`; npm `10.8.2`
- **Comandos executados:** `npm ci`; `npx tsc -b`; `npx vitest run`; `npm run build`
- **Resultado bruto:** instalação concluída; TypeScript concluído; Vitest reportou 34 arquivos de teste aprovados e 314 testes aprovados; build Vite concluído.
- **Resultado obtido:** todos os passos do job `build-and-test` concluídos com `success`.
- **Estado final:** Executado — aprovado (somente para a suíte existente e para os comandos desta CI).
- **Evidência:** [GitHub Actions — execução 46644668157](https://github.com/keyzermoura/Estatistica/actions/runs/46644668157); [commit testado](https://github.com/keyzermoura/Estatistica/commit/5ee98666b3077003f1808466923a8500ba9de738).
- **Limite de interpretação:** esta CI não contém os casos específicos AN05-T01 e AN05-T03 definidos no plano. A aprovação da suíte existente não aprova esses casos nem invalida AN-05.
- **Observações de ambiente:** `npm ci` reportou uma vulnerabilidade crítica no conjunto de dependências e aviso `EBADENGINE` para `nanoid@6.0.2` (requer Node ^22, enquanto a CI usa Node 20). Durante um teste de perfil dimensional houve mensagem de erro de persistência IndexedDB em ambiente sem `indexedDB`, embora o teste e o job tenham terminado com sucesso. O build também emitiu aviso de chunk JavaScript acima de 900 kB. Esses avisos não foram investigados nesta rodada.

### Execução E-002 — Revisão estática direcionada AN-05

- **Data:** 2026-12-01
- **Tipo:** inspeção estática de código; não é execução de teste automatizado
- **Branch/commit de referência:** `main` / `5ee98666b3077003f1808466923a8500ba9de738`
- **Arquivos e blobs examinados:**
  - `src/stats/designStructure.ts` — `347a77a51880bbd306465baf1efafc74e37d167e`
  - `src/stats/parameters/dimensional.ts` — `bf13f9097498231e568970d02199309826e02d51`
  - `src/stats/__tests__/nested-dimensional.test.ts` — `c59f11a53adb9e47eadd8253357b87c013e1164c`
- **Observações verificadas:**
  1. O diagnóstico identifica o aninhamento Dia > Peça por exclusividade de dia, mas o ramo que classifica esse caso não exige exclusividade de analista por peça nem altera a recomendação em função de múltiplos analistas.
  2. O diagnóstico disponibiliza analistas em `partCoverage` e `partAnalystIncidence`, mas sua recomendação para esse ramo continua sendo ANOVA aninhada Dia > Peça > Réplica, descrevendo repetibilidade como variação intra-peça.
  3. O adaptador `dimensionalNestedDayStudy` constrói cada vetor de peça filtrando por dia e peça, sem separar por analista, e envia esses valores como réplicas ao `gageRRNested`.
  4. O teste existente `nested-dimensional.test.ts` caracteriza o desenho aninhado com um único analista (`Op-1`) na função geradora examinada; não cobre a estrutura multi-analista de AN05-T01/T03.
- **Conclusão estática:** o caminho de risco descrito em AN-05 permanece plausível e está localizado no código. A revisão não quantifica o efeito nos componentes de variância e não substitui AN05-T01/T03.
- **Estado dos casos:** AN05-T01 e AN05-T03 continuam não executados. Não declarar aprovação/reprovação dinâmica com base nesta inspeção.
- **Evidência:** blobs e linhas consultados no commit acima; plano de validação AN-05.


### Execução E-003 — Primeira execução dos testes AN-05 (exploratória)

- **Data/hora:** 2026-12-01, início às 12:30:18 UTC
- **Tipo:** CI automatizada em pull request
- **Branch:** `audit/an05-multi-analyst-tests`
- **Commit SHA:** `0770e590b9b5c754bfa98c2f0ead4ac9dc9e97db`
- **Pull request:** [#3 — Testes AN-05 multi-analista](https://github.com/keyzermoura/Estatistica/pull/3)
- **Workflow:** run ID `46646791652`
- **Comandos:** `npm ci`; `npx tsc -b`; `npx vitest run`
- **Resultado:** TypeScript aprovado; 34 arquivos e 314 testes preexistentes aprovados; os dois novos casos falharam; total de 35 arquivos e 316 testes.
- **AN05-T01:** reprovado — `diagnosis.canRunNestedAnova` retornou `true`, contrariando o critério de bloqueio/encaminhamento quando cada peça tem múltiplos analistas.
- **AN05-T03:** esta primeira asserção foi inadequada para quantificar o componente: a função de alto nível retornou `not_evaluated` e o teste tentou exigir veredito avaliável antes de extrair o componente. Não usar esta tentativa como resultado numérico de T03; o teste foi ajustado para chamar diretamente o adaptador.
- **Build:** ignorado pela CI após falha da etapa Vitest.
- **Estado:** execução exploratória; T01 com falha observada; T03 requer reteste corrigido.
- **Evidência:** [GitHub Actions — execução 46646791652](https://github.com/keyzermoura/Estatistica/actions/runs/46646791652).

### Execução E-004 — Reteste direto do adaptador dimensional AN-05

- **Data/hora:** 2026-12-01, início às 12:32:14 UTC
- **Tipo:** CI automatizada em pull request
- **Branch:** `audit/an05-multi-analyst-tests`
- **Commit SHA:** `a56fe6e913870497467492d232f7f68002cb88d6`
- **Pull request:** [#3 — Testes AN-05 multi-analista](https://github.com/keyzermoura/Estatistica/pull/3)
- **Workflow:** run ID `46647050155`; job ID `142640954321`
- **Ambiente:** Ubuntu; Node.js `20.20.2`; npm `10.8.2`
- **Comandos:** `npm ci`; `npx tsc -b`; `npx vitest run`; build não executado porque Vitest falhou.
- **Resultado geral:** TypeScript aprovado; 34 arquivos preexistentes aprovados; os dois casos AN-05 falharam. Total: 35 arquivos, 314 testes aprovados e 2 reprovados.
- **AN05-T01 — Executado/reprovado:** o conjunto sintético tem 8 peças, 2 dias, 3 analistas por peça, 2 repetições por analista e 48 observações. O diagnóstico identificou os fatores, mas retornou `canRunNestedAnova = true`. O critério exige que o modelo simples Dia > Peça > Réplica não seja autorizado sem separar o efeito de analista ou bloquear/encaminhar o desenho.
- **AN05-T03 — Executado/reprovado:** o adaptador `dimensionalNestedDayStudy` retornou componente de repetibilidade com desvio-padrão `0.03741657386773862 mm`. A referência intra-analista é `sqrt(0.0002) = 0.01414213562373095 mm`, pois dentro de cada analista as duas repetições são -0,01 e +0,01 mm, com MSE = 0,0002 mm². O resultado observado equivale a `sqrt(0.0014)` e incorpora a dispersão entre os três analistas no resíduo.
- **Diferença:** razão entre desvio-padrões observado e referência ≈ 2,6458; variância observada é 7 vezes a referência intra-analista.
- **Conclusão técnica:** os dois critérios falham no comportamento atual. T01 confirma a lacuna de diagnóstico/seleção do modelo; T03 demonstra numericamente a contaminação da repetibilidade pela variação sistemática entre analistas no adaptador Dia > Peça.
- **Evidência:** [GitHub Actions — execução 46647050155](https://github.com/keyzermoura/Estatistica/actions/runs/46647050155); [commit testado](https://github.com/keyzermoura/Estatistica/commit/a56fe6e913870497467492d232f7f68002cb88d6); [arquivo de teste](https://github.com/keyzermoura/Estatistica/blob/audit/an05-multi-analyst-tests/src/stats/__tests__/an05-multi-analyst.test.ts).
- **Limites:** resultado baseado no conjunto sintético determinístico especificado; não substitui validação com desenhos experimentais reais e independentes. Nenhum código de produção foi modificado.

## 4. Modelo obrigatório para novas execuções

Copiar este bloco para cada rodada:

### Execução E-NNN — [descrição]

- **Data/hora e fuso:**
- **Executor:**
- **Branch:**
- **Commit SHA:**
- **Versão do Node/runtime:**
- **Sistema operacional:**
- **Comando executado:**
- **Arquivos de teste:**
- **IDs dos casos:**
- **Dados de entrada / identificador do conjunto:**
- **Resultado bruto / log:**
- **Resultado esperado:**
- **Resultado obtido:**
- **Diferença / tolerância aplicada:**
- **Evidência (caminho ou URL):**
- **Estado final:**
- **Conclusão técnica:**
- **Defeito aberto / referência:**
- **Reteste relacionado:**

## 5. Registro de desvios e defeitos

| ID | Caso relacionado | Descrição | Severidade | Evidência | Situação |
|---|---|---|---|---|---|
| A-AN05-01 | AN05-T01 / AN05-T03 | O modelo Dia > Peça autoriza o uso de ANOVA aninhada sem separar múltiplos analistas por peça; o adaptador incorpora os offsets dos analistas ao componente residual/repetibilidade. | Alta | E-004; run 46647050155; PR #3 | Aberto — aguardando decisão/correção |

## 6. Integridade e rastreabilidade

- Não alterar uma entrada histórica após sua publicação; registrar correções em adendo.
- Todo resultado deve apontar para um commit imutável.
- Se o commit testado mudar, iniciar nova execução.
- Evidências devem ser identificadas por caso e execução, por exemplo: `E-003/AN05-T01`.
- Não armazenar dados laboratoriais identificáveis ou confidenciais neste repositório sem autorização e avaliação de segurança.


## Referência teórica AN-05

A fundamentação metrológica, o modelo misto hierárquico-cruzado, as componentes de variância, os métodos de estimação, graus de liberdade, intervalos de confiança, regras de diagnóstico e critérios de validação da correção AN-05 estão consolidados em [ESPECIFICACAO_TEORICA_CORRECAO_AN05.md](./ESPECIFICACAO_TEORICA_CORRECAO_AN05.md). Este documento é uma especificação teórica; não registra correção implementada nem altera o estado dos testes.


## Atualização da especificação matemática AN-05

Foi incorporada ao documento [ESPECIFICACAO_TEORICA_CORRECAO_AN05.md](./ESPECIFICACAO_TEORICA_CORRECAO_AN05.md), Apêndice A, a derivação do modelo balanceado Dia + Peça(Dia) + Analista + Dia×Analista + Peça(Dia)×Analista + Erro.

A derivação documenta somas de quadrados, graus de liberdade, EMS, estimadores por momentos, pressupostos e limites. Uma checagem Monte Carlo preliminar (20.000 conjuntos simulados) recuperou as esperanças teóricas e as seis componentes geradoras. A checagem foi feita fora da CI e não é evidência de validação formal do código.

**Ponto técnico registrado:** o EMS de Dia contém também a contribuição de Peça(Dia). Portanto, o estimador por momentos de \(\sigma_D^2\) é o contraste de quatro quadrados médios:

\[
\widehat{\sigma_D^2}=
\frac{MS_D-MS_{DA}-MS_{P(D)}+MS_{PA(D)}}{apr}
\]

Não se deve usar \((MS_D-MS_{DA})/(apr)\), nem tratar \(MS_D/MS_{DA}\) como teste F exato de Dia. A inferência desse componente requer método específico validado.

**Estado:** avanço teórico/documental. Nenhum código de produção foi alterado; AN-05 continua aberto até derivação revisada, referência reproduzível, comparação independente, testes automatizados e CI de implementação aprovados.


### CI E-005 — verificação de repositório após atualização documental

- **Branch:** \`main\`
- **Commit:** \`91ede26dd01cc7f61ddd4bb3cdae10e0ad12d5ab\`
- **Workflow run:** [GitHub Actions #46689296628](https://github.com/keyzermoura/Estatistica/actions/runs/46689296628)
- **Resultado:** \`success\`
- **Etapas:** instalação de dependências, TypeScript, testes Vitest e build de produção — todas concluídas com sucesso.

**Escopo da evidência:** esta CI confirma que a atualização documental não introduziu regressões no estado atual do repositório. Ela não executa a derivação matemática, não valida as fórmulas EMS por si só e não corrige o defeito AN-05. A checagem Monte Carlo mencionada no Apêndice A foi uma verificação numérica preliminar separada, fora desta CI.


### Referência independente C01 — decomposição ANOVA balanceada

Foram adicionados à pasta \`docs/auditoria/EVIDENCIAS\`:

- \`AN05_C01_BALANCED_MULTI_ANALYST.csv\` — fixture sintética com 48 observações;
- \`an05_ems_reference.py\` — calculadora de referência em Python, biblioteca padrão, fora do motor de produção;
- \`AN05_C01_REFERENCE_OUTPUT.json\` — saída preservada da execução.

**Execução local realizada:** script executado contra o CSV em Python 3.13.5, usando apenas a biblioteca padrão. Comando: `python an05_ems_reference.py AN05_C01_BALANCED_MULTI_ANALYST.csv`. Resultado: 48 observações; GL total 47; identidade de soma de quadrados aprovada (erro absoluto aproximado \(8,52\\times10^{-15}\)); \(MS_E=0,0002\\;mm^2\); \(\sigma_{rep}=0,0141421\\;mm\). A componente bruta PA(D) foi negativa (\(-0,0001\\;mm^2\)) e permaneceu explícita no JSON, sem truncamento.

**Limites:** esta referência valida a decomposição balanceada e o cálculo de repetibilidade no caso C01. Não é software estatístico independente comercial, não valida REML, não calcula IC e não cobre desenhos desbalanceados. A comparação com pacote estatístico independente permanece pendente.



### Execução E-006 — comparação independente dos estimadores AN-05 por REML

- **Data:** 2026-12-01
- **Tipo:** comparação numérica externa, fora da CI do repositório
- **Ambiente:** Python 3.13.5; NumPy 2.3.5; pandas 2.2.3; SciPy 1.17.0; statsmodels 0.14.6
- **Métodos confrontados:** estimadores ANOVA por momentos da referência `an05_ems_reference.py` (mesma decomposição algébrica documentada) versus ajuste REML por `statsmodels.MixedLM`, com interceptos aleatórios para Dia, Peça(Dia), Analista, Dia×Analista e Peça(Dia)×Analista.
- **Desenho CROSS-01:** semente 20261201; 12 dias × 8 peças/dia × 5 analistas × 4 repetições = 1.920 observações. Ajuste REML convergiu. Houve aviso de estimativa na fronteira; componente de Analista próximo de zero. Diferença absoluta máxima entre REML e momentos: 0,00048183 mm².
- **Desenho CROSS-02:** semente 20261202; 10 dias × 6 peças/dia × 8 analistas × 3 repetições = 1.440 observações. Ajuste REML convergiu sem avisos. Diferença absoluta máxima entre REML e momentos: 0,00007313 mm².
- **Resultados detalhados:** [AN05_COMPARACAO_INDEPENDENTE_REML.md](./AN05_COMPARACAO_INDEPENDENTE_REML.md).
- **Conclusão limitada:** nos dois desenhos completos e balanceados, os seis estimadores por momentos concordaram numericamente com as estimativas REML independentes dentro das diferenças acima. Isso fornece uma verificação independente da decomposição/parametrização balanceada e da correspondência dos componentes; não demonstra que as estimativas de uma realização recuperem exatamente as variâncias geradoras, nem valida IC, testes de hipótese, desenhos desbalanceados, o código de produção ou o comportamento do adaptador dimensional.
- **Observação de fronteira:** CROSS-01 apresentou componente de Analista estimado em aproximadamente 0,0082 mm², apesar do valor gerador 0,40 mm², com aviso do otimizador. O resultado é mantido como evidência de instabilidade amostral/fronteira, não ocultado nem tratado como falha de convergência.
- **Estado AN-05:** comparação independente balanceada concluída; validação ampliada ainda pendente. A-AN05-01 permanece aberto. Nenhum código de produção foi alterado.


### Adendo E-006-A — cenários de interação C05/C06

- **Data:** 2026-12-01
- **Tipo:** simulação externa exploratória; não integrada à CI
- **Desenho:** 6 dias × 6 peças/dia × 4 analistas × 3 repetições (432 observações) em cada cenário.
- **C05:** interação Peça(Dia)×Analista gerada com variância 0,80 mm²; REML convergiu sem avisos; estimativa por momentos 0,896062 mm² e REML 0,895976 mm².
- **C06:** interação Peça(Dia)×Analista gerada com variância zero; estimativa por momentos 0,004433 mm² e REML 0,004433 mm²; REML convergiu com aviso de possível fronteira.
- **Diferença absoluta máxima momentos × REML:** 0,00008556 mm² (C05) e 0,00006700 mm² (C06).
- **Referência:** [AN05_COMPARACAO_INDEPENDENTE_REML.md](./AN05_COMPARACAO_INDEPENDENTE_REML.md), seção 6.
- **Limitação:** dados gerados em memória por sementes determinísticas, mas CSVs e gerador específico ainda não foram versionados. Evidência exploratória; C05/C06 não estão formalmente aprovados como fixtures reproduzíveis.
- **Conclusão:** o componente de interação forte foi separado da repetibilidade em C05; o componente gerado como zero permaneceu pequeno, mas positivo, em C06. A correspondência momentos/REML foi numericamente próxima. Não há validação do código de produção, dos intervalos de confiança ou dos desenhos desbalanceados.


### Execução E-007 — materialização e regeneração das fixtures AN-05 C02–C07

- **Data:** 2026-12-01
- **Tipo:** geração e verificação estrutural de dados sintéticos; comparação numérica externa apenas para C05/C06
- **Gerador:** `EVIDENCIAS/gerar_fixtures_an05.py`, Python padrão, xorshift32 + Box-Muller, sementes fixas e valores gravados com 12 casas decimais.
- **Manifesto:** [AN05_FIXTURES_MANIFEST.json](./EVIDENCIAS/AN05_FIXTURES_MANIFEST.json).
- **Fixtures criadas:** C02 (191 linhas), C03 (180), C04 (189), C05 (432), C06 (432), C07 (96).
- **Verificações estruturais:** C02 possui 1 célula com 2 observações e 63 com 3; C03 remove a combinação Analista A04 × Dia D04; C04 possui 62 células com 3 repetições, uma com 2 e uma com 1; C07 apresenta duas componentes conexas no grafo bipartido Peça–Analista.
- **C05:** REML `lbfgs` convergiu sem avisos; diferença absoluta máxima entre componentes por momentos e REML = 0,00036065 mm².
- **C06:** REML `powell` convergiu com aviso de fronteira; o componente bruto por momentos Peça(Dia)×Analista foi −0,00158499 mm² e o REML ficou na fronteira zero; diferença absoluta máxima = 0,00158499 mm².
- **Ambiente da comparação REML:** Python 3.13.5; NumPy 2.3.5; pandas 2.2.3; SciPy 1.17.0; statsmodels 0.14.6.
- **Documentação:** [AN05_COMPARACAO_INDEPENDENTE_REML.md](./AN05_COMPARACAO_INDEPENDENTE_REML.md), seções 6 e 7; [EVIDENCIAS/README.md](./EVIDENCIAS/README.md).
- **Ressalva:** E-007 não executa os critérios contra o motor TypeScript. C02–C04/C07 são fixtures estruturais; C05/C06 são comparações externas exploratórias. O adendo E-006-A anterior continha resultados exploratórios não versionados e foi substituído, para fins de reprodutibilidade, pelos valores E-007 e pelos CSVs agora versionados.
- **Estado AN-05:** A-AN05-01 permanece aberto. Nenhum código de produção foi modificado.


### Execução E-008 — referência balanceada do cenário B (C08)

- **Data:** 2026-12-01.
- **Tipo:** cálculo ANOVA fatorial por momentos e comparação externa REML; dados inteiramente sintéticos.
- **Gerador/calculadora:** `EVIDENCIAS/an05_crossed_reference.py`, Python padrão; semente 20261208.
- **Desenho:** 5 dias × 8 mesmas peças × 4 analistas × 3 repetições = 480 observações.
- **Graus de liberdade:** D=4, P=7, A=3, D×P=28, D×A=12, P×A=21, D×P×A=84, erro=320, total=479.
- **Identidade da soma de quadrados:** erro absoluto 2,273736754×10⁻¹³.
- **Repetibilidade por momentos:** 0,083214734292 mm².
- **Comparação independente:** statsmodels 0.14.6 MixedLM REML; lbfgs convergiu sem avisos. Diferença absoluta máxima entre oito componentes por momentos e REML = 0,000380551980 mm².
- **Saída:** [AN05_C08_REFERENCE_OUTPUT.json](./EVIDENCIAS/AN05_C08_REFERENCE_OUTPUT.json); método e comparação detalhados em [AN05_COMPARACAO_INDEPENDENTE_REML.md](./AN05_COMPARACAO_INDEPENDENTE_REML.md), seção 8.
- **Limites:** uma realização sintética balanceada; não valida IC, testes, cobertura, dados desbalanceados, covariâncias adicionais, nem implementação TypeScript. REML externo não integra a CI. C08 não executa o motor de produção.
- **Estado AN-05:** derivação balanceada do cenário B e comparação numérica inicial registradas; A-AN05-01 permanece aberto. Nenhum código de produção foi modificado.


### Execução E-009 — verificação Monte Carlo preliminar dos EMS do cenário B

- **Data:** 2026-12-01.
- **Tipo:** simulação estatística independente da implementação de produção.
- **Simulações:** 20.000; semente 20261201.
- **Desenho:** 3 dias × 4 peças × 3 analistas × 2 repetições.
- **Componentes geradoras (mm²):** D=0,30; P=0,40; A=0,20; D×P=0,15; D×A=0,10; P×A=0,25; D×P×A=0,30; erro=0,08.
- **MS médio observado versus EMS teórico (mm²):** D 9,556850/9,580000; P 10,281782/10,280000; A 7,766744/7,780000; D×P 1,585468/1,580000; D×A 1,476660/1,480000; P×A 2,171881/2,180000; D×P×A 0,675407/0,680000; erro 0,079913/0,080000.
- **Conclusão limitada:** a proximidade apoia a derivação dos EMS para o modelo aleatório completamente balanceado. Não valida IC, testes, cobertura, dados desbalanceados ou código de produção.
- **Referências:** [Especificação teórica AN-05, Apêndice 16.13](./ESPECIFICACAO_TEORICA_CORRECAO_AN05.md); [comparação REML, seção 9](./AN05_COMPARACAO_INDEPENDENTE_REML.md); [saída C08](./EVIDENCIAS/AN05_C08_REFERENCE_OUTPUT.json).
- **Estado:** evidência preliminar complementar; A-AN05-01 permanece aberto e nenhuma alteração de produção foi realizada.

**Reprodução da E-009:** [an05_crossed_ems_monte_carlo.py](./EVIDENCIAS/an05_crossed_ems_monte_carlo.py), dependência NumPy, semente fixa 20261201. A saída agregada está preservada em [AN05_C08_REFERENCE_OUTPUT.json](./EVIDENCIAS/AN05_C08_REFERENCE_OUTPUT.json).


### Execução E-010 — cenário B com componente tripla na fronteira (C09)

- **Data:** 2026-12-01.
- **Tipo:** fixture sintética balanceada e comparação REML independente.
- **Desenho:** 5 dias × 8 mesmas peças × 4 analistas × 3 repetições = 480 observações; semente 20261209.
- **Variância geradora D×P×A:** zero; demais componentes conforme manifesto C09.
- **Método dos momentos:** estimativa bruta D×P×A = −0,004503372619 mm²; repetibilidade = 0,087237699636 mm².
- **REML:** statsmodels 0.14.6 MixedLM, Powell, convergiu com aviso de fronteira; D×P×A ≈ 6,57×10⁻¹¹ mm²; repetibilidade = 0,084428581382 mm².
- **Diferença absoluta máxima:** 0,004503372685 mm², correspondente à componente negativa por momentos versus fronteira REML. Excluindo a componente na fronteira, a maior diferença remanescente foi 0,002809118253 mm² (repetibilidade).
- **Saída:** [AN05_C09_REFERENCE_OUTPUT.json](./EVIDENCIAS/AN05_C09_REFERENCE_OUTPUT.json); gerador [an05_crossed_boundary_reference.py](./EVIDENCIAS/an05_crossed_boundary_reference.py).
- **Limite:** uma realização sintética; não valida inferência, cobertura de IC, testes ou implementação TypeScript.
- **Estado:** evidência complementar de fronteira; A-AN05-01 permanece aberto.

### Execução E-011 — Cenário B incompleto/desbalanceado (C10)

- **Data:** 2026-12-01.
- **Tipo:** geração de fixtures sintéticas e comparação externa REML; não integrada à CI.
- **Script:** [an05_c10_unbalanced_reml.py](./EVIDENCIAS/an05_c10_unbalanced_reml.py); [saída](./EVIDENCIAS/AN05_C10_REML_OUTPUT.json); [relatório](./AN05_C10_DESENHOS_INCOMPLETOS.md).
- **Ambiente:** Python 3.13.5; NumPy 2.3.5; pandas 2.2.3; SciPy 1.17.0; statsmodels 0.14.6.
- **C10A:** 468 observações; quatro células ausentes; 156 células com 3 réplicas; grafo Peça–Analista conectado; REML convergiu sem avisos.
- **C10B:** 409 observações; 160 células; 22 células com 1 réplica, 27 com 2 e 111 com 3; REML convergiu sem avisos.
- **C10C:** 240 observações; 80 células; duas componentes conexas Peça–Analista; REML convergiu com aviso de fronteira; componente de Analista ≈ 5,75×10⁻⁸ mm².
- **Conclusão limitada:** C10A/B demonstram apenas que os padrões sintéticos específicos foram ajustados por REML nesta realização. C10C evidencia que convergência não basta para liberar análise; contrastes entre componentes desconectadas não são sustentados pelo cruzamento observado. Não se conclui que todos os componentes sejam não estimáveis sem exame da matriz completa.
- **Limitações:** uma realização por caso; sem avaliação de viés/cobertura, IC, testes, Satterthwaite/Kenward–Roger, bootstrap ou validação TypeScript. Fórmulas balanceadas por momentos não foram aplicadas. Nenhum código de produção foi alterado. A-AN05-01 permanece aberto.

### Execução E-012 — simulação repetida C11 dos padrões incompletos

- **Data:** 2026-12-01.
- **Tipo:** estudo Monte Carlo externo, fora da CI e sem execução do motor TypeScript de produção.
- **Cenários:** C10A, C10B e C10C; 50 realizações por cenário; 150 ajustes REML.
- **Ambiente:** Python 3.13.5; NumPy 2.3.5; pandas 2.2.3; SciPy 1.17.0; statsmodels 0.14.6; MixedLM REML; lbfgs; máximo 1.000 iterações.
- **Resultado:** C10A 50/50 convergentes, 20 avisos de fronteira/singularidade e 4 avisos de Hessiana não definida positiva; C10B 50/50, 10 e 2; C10C 47/50, 22 e 10.
- **Falhas C10C:** réplicas 25, 39 e 43; falha de convergência/gradiente, com avisos adicionais de fronteira e Hessiana em parte dos ajustes.
- **Conclusão:** convergência isolada não valida componentes nem inferências. A configuração C10C mostrou instabilidade importante. Evidência exploratória, limitada a 50 réplicas por padrão e uma configuração geradora.
- **Artefatos:** [relatório](./AN05_C11_SIMULACAO_REPETIDA.md), [script](./EVIDENCIAS/an05_c11_monte_carlo.py), [resumo](./EVIDENCIAS/AN05_C11_MONTE_CARLO_SUMMARY.json). O script também gera CSV com as 150 realizações.
- **Limitações:** sem IC, testes, cobertura, bootstrap, Satterthwaite/Kenward–Roger, grade de variâncias ou validação TypeScript.
- **Estado:** Executado como estudo externo; não é aprovação de software. Nenhum código de produção foi alterado.


### Execução E-013 — estudo C12 de sensibilidade das componentes de variância

- **Data:** 2026-12-01.
- **Tipo:** simulação REML externa exploratória; sem execução do motor TypeScript de produção.
- **Script:** [an05_c12_sensitivity.py](./EVIDENCIAS/an05_c12_sensitivity.py); [resumo](./EVIDENCIAS/AN05_C12_SENSITIVITY_SUMMARY.json); [relatório](./AN05_C12_SENSIBILIDADE_VARIANCIAS.md).
- **Ambiente:** Python 3.13.5; NumPy 2.3.5; pandas 2.2.3; SciPy 1.17.0; statsmodels 0.14.6; MixedLM REML; lbfgs; máximo 1.500 iterações.
- **Desenhos:** C10B (células presentes com 1/2/3 repetições) e C10C (dois blocos Peça–Analista desconectados).
- **Configurações:** C12A Analista=0; C12B quatro interações=0; C12C componentes Analista, Dia×Analista e Dia×Peça×Analista=0,005 mm²; C12D componentes com magnitudes muito desiguais.
- **Repetições:** 20 por padrão em C12A/B; cinco por padrão em C12C/D; total 100 tentativas.
- **Convergência/alertas:** C12A C10B 20/20 convergentes, 13 avisos de fronteira/singularidade e 4 de Hessiana; C10C 19/20, 17 e 10. C12B C10B 8/20, 20 e 20; C10C 12/20, 19 e 18. C12C C10B 5/5, 5 e 2; C10C 3/5, 5 e 3. C12D C10B 3/5, 5 e 5; C10C 3/5, 5 e 4.
- **Achado:** em C12A a variância Analista geradora foi zero, mas a média REML foi 0,0422 mm² (C10B) e 0,0556 mm² (C10C). Em C12B, anular simultaneamente as quatro interações levou a falhas e avisos frequentes.
- **Conclusão limitada:** convergência isolada não basta; estimativas positivas não provam componentes geradoras positivas. C12C/D são pilotos de cinco réplicas e não suportam estimativas estáveis de viés/taxas. C10C não suporta contrastes entre blocos desconectados.
- **Limitações:** um tamanho amostral e um otimizador; sem IC, cobertura, testes, bootstrap, Satterthwaite/Kenward–Roger, sensibilidade a otimizadores ou validação TypeScript. Nenhum código de produção foi alterado; D05 e A-AN05-01 permanecem abertos.


### Registro E-014 — protocolo C13 de validação inferencial

- **Data:** 2026-12-01.
- **Tipo:** especificação de protocolo; nenhuma simulação C13 executada.
- **Documento:** [AN05_C13_PROTOCOLO_VALIDACAO_INFERENCIAL.md](./AN05_C13_PROTOCOLO_VALIDACAO_INFERENCIAL.md).
- **Objetivo:** planejar avaliação de cobertura de IC, erro tipo I, poder, fronteiras, falhas, estimabilidade, bootstrap/perfil de verossimilhança e graus de liberdade, conforme aplicabilidade.
- **Pré-condições:** fechar D05, fatores fixos/aleatórios, estimandos, população-alvo, método candidato e elegibilidade.
- **Critério:** nenhum limite universal foi estabelecido; os critérios deverão ser justificados por objetivo metrológico e precisão Monte Carlo.
- **Estado:** protocolo documental para orientar trabalho futuro. Não constitui evidência de desempenho nem validação do motor TypeScript. Nenhum código de produção foi alterado.


### Registro E-015 — matriz de decisão D05 sobre fatores e estimandos

- **Data:** 2026-12-01.
- **Tipo:** análise documental e especificação para deliberação; sem execução estatística.
- **Documento:** [AN05_MATRIZ_DECISAO_D05_FATORES_E_ESTIMANDOS.md](./AN05_MATRIZ_DECISAO_D05_FATORES_E_ESTIMANDOS.md).
- **Escopo:** distinção entre estrutura física das peças (A/B/parcial), natureza fixa/aleatória dos fatores Dia, Analista, Peça e Equipamento, estimandos metrológicos e população-alvo.
- **Resultado:** matriz preparada; não foi escolhida natureza fixa/aleatória para o estudo real porque a população-alvo e o plano de amostragem ainda não foram informados/ratificados.
- **Orientação:** estratégia mista pode ser avaliada para dupla finalidade, mas somente com estimandos separados e plano de amostragem defensável. Equipamento segue metadado por padrão (D02); repetibilidade é definida dentro de peça×analista×dia; variação entre peças e estabilidade temporal são reportadas separadamente.
- **Próximas decisões:** população-alvo de analistas; natureza dos dias; população de peças; finalidade de generalização; papel do equipamento.
- **Limites:** E-015 não é simulação, validação inferencial, aprovação metrológica ou implementação. C13 continua não executado; D05 e A-AN05-01 permanecem abertos. Nenhum código de produção foi alterado.


### Registro E-016 — auditoria de aderência das decisões D01–D04 ao código

- **Data:** 2026-12-01.
- **Tipo:** inspeção estática de arquivos na branch `main`; sem execução local de testes.
- **Documento:** [AN05_AUDITORIA_ADERENCIA_D01_D04_IMPLEMENTACAO.md](./AN05_AUDITORIA_ADERENCIA_D01_D04_IMPLEMENTACAO.md).
- **Arquivos inspecionados:** `src/lib/types.ts`, `src/stats/designStructure.ts`, `src/stats/parameters/dimensional.ts`, `src/lib/spreadsheet.ts`.
- **Achados:** fallback de Analista para Equipamento/“Operador” (D01); `partId` opcional sem validação contextual (D03); importador assume Réplica=1 quando ausente e adaptador agrupa Dia×Peça sem separar Analista nem usar Réplica explícita (D04).
- **Avaliação:** lacunas críticas para análise AN-05 multi-analista; o caminho estatístico atual pode confundir diferenças de analistas com repetições intra-célula.
- **Limites:** inspeção estática, sem testes locais ou execução estatística. Não é validação de software. Nenhum código de produção foi modificado.
- **Estado:** correções propostas em quatro lotes, ainda não autorizadas/executadas. D05 e A-AN05-01 permanecem abertos.


### Registro E-017 — plano de correção dos Lotes 1 e 2

- **Data:** 2026-12-01.
- **Tipo:** planejamento técnico e especificação de requisitos/testes; sem execução.
- **Documento:** [AN05_PLANO_CORRECAO_LOTES_01_02.md](./AN05_PLANO_CORRECAO_LOTES_01_02.md).
- **Escopo:** Lote 1 (integridade de coleta/importação) e Lote 2 (diagnóstico estrutural).
- **Conteúdo:** 12 requisitos L1, 12 requisitos L2, 11 critérios L1, 11 critérios L2, 15 testes L1 e 15 testes L2, estratégia de implementação e gates.
- **Resultado:** plano documental criado. Os requisitos e critérios ainda aguardam aprovação; nenhum teste foi executado.
- **Limites:** sem alteração de código de produção, migração, reclassificação de dados históricos ou autorização para implementar o motor multi-analista. D05 permanece pendente e C13 não executado.


### Registro E-018 — inventário de cobertura dos testes dos Lotes 1 e 2

- **Data:** 2026-12-01.
- **Tipo:** inspeção estática da árvore de testes e de quatro arquivos de teste relevantes; sem execução de Vitest.
- **Documento:** [AN05_INVENTARIO_COBERTURA_TESTES_LOTES_01_02.md](./AN05_INVENTARIO_COBERTURA_TESTES_LOTES_01_02.md).
- **Arquivos inspecionados:** `design-structure.test.ts`, `nested-dimensional.test.ts`, `nested.test.ts`, `spreadsheet.test.ts`.
- **Resultado:** cobertura existente para cruzado balanceado/desbalanceado, aninhado, desconectado e round-trip de planilhas; lacunas críticas para fallback de Analista, ausência/duplicidade de Réplica, identidade persistente de Peça e adaptador multi-analista.
- **Achado específico:** o teste legado de planilha inclui `Réplica: 1`; não cobre ausência da coluna/célula. Os testes do ramo nested usam um analista.
- **Prioridade proposta:** P0 D01/D04 e bloqueio do caminho multi-analista; P1 D03 e estruturas A/B/parciais; P2 regressão.
- **Limites:** análise documental, sem execução de testes, typecheck ou build. Nenhum código de produção foi alterado.


### Registro E-019 — especificação de testes prioritários P0

- **Data:** 2026-12-01.
- **Tipo:** especificação de testes; sem execução.
- **Documento:** [AN05_ESPECIFICACAO_TESTES_P0_LOTES_01_02.md](./AN05_ESPECIFICACAO_TESTES_P0_LOTES_01_02.md).
- **Escopo:** seis grupos P0, com fixtures determinísticas e asserções para D01–D04.
- **Grupos:** Analista sem fallback; Réplica ausente; domínio/unicidade da Réplica; bloqueio do nested multi-analista; identidade persistente da Peça; classificação estrutural separada de elegibilidade.
- **Resultado:** especificação proposta; testes não executados.
- **Limites:** sem alterações de produção, migrações ou alterações de dados históricos. Aprovação de E-017 e E-019 pendente; D05/C13 permanecem gates separados.


### Registro E-020 — implementação e reauditoria de integração do Lote 1 AN-05

- **Data:** 2026-12-01.
- **Tipo:** implementação de validadores de integridade, integração na coleta/importação/persistência e testes automatizados em branch isolada.
- **Aprovação:** execução do Lote 1 autorizada pelo usuário após aprovação do plano e da especificação P0; escopo restrito à integridade dos dados, sem alteração do motor estatístico.
- **Branch/PR:** `fix/an05-lote-1-integridade-dados`; [PR #4](https://github.com/keyzermoura/Estatistica/pull/4), aberto em rascunho, não mesclado.
- **Commit avaliado:** `4516b72becf7461db19b7c17387b6d0366e21254`.
- **CI:** execução `46773695047` concluída com sucesso: Typecheck aprovado; 34 arquivos de teste aprovados; build de produção aprovado.
- **Cobertura nova:** validação de Analista independente de Equipamento; presença de Peça e Dia; Réplica inteira positiva e explicitamente informada; duplicidade por célula; lacunas de sequência sem renumeração; distinção Réplica/runOrder; importação estrita dimensional; bloqueio no limite de persistência; preservação de registros históricos incompletos inalterados e bloqueio de alteração substantiva enquanto não resolvidos.
- **Compatibilidade:** importador não estrito permanece disponível para outras famílias. As regras AN-05 são aplicadas à família dimensional por ausência de subtipo específico no domínio.
- **Limitações:** não cobre integralmente todos os L1-T01…L1-T15 nem substitui auditoria final de PR; importação histórica incompleta ainda não possui marcador/proveniência explícita; fallback no diagnóstico estatístico e adaptador multi-analista permanecem sem correção.
- **Estado:** Lote 1 implementado e CI aprovado em branch; aguarda revisão final e decisão de mesclagem. Não mesclado. Lote 2, D05 e C13 permanecem pendentes; AN-05 multi-analista não liberado.


### Registro E-021 — auditoria item a item dos critérios de aceite do Lote 1

- **Data:** 2026-12-01.
- **Tipo:** auditoria de cobertura dos casos L1-T01…L1-T15 e ampliação de testes de domínio.
- **Documento:** [AN05_AUDITORIA_ACEITE_LOTE_1.md](./AN05_AUDITORIA_ACEITE_LOTE_1.md).
- **CI de código:** execução `46774009078`, commit `85e6c7fb293050a870088340b031322f97f45a8b`, sucesso — Typecheck, 34 arquivos de teste e build.
- **Resultado:** T01–T04, T06–T14 atendidos por validação/teste ou comportamento documentado; T05 permanece pendente porque o modelo atual não possui registro independente de identidade física que permita detectar colisão de `partId` entre objetos diferentes; T15 permanece parcial porque registros incompletos já existentes são preservados sem alteração substantiva, mas não há fluxo de importação histórica incompleta com proveniência e classificação persistentes.
- **Conclusão:** o Gate L1 não está formalmente fechado. A CI aprovada comprova os testes existentes, não elimina as pendências T05/T15 nem valida o motor estatístico.
- **Próxima ação:** especificar mecanismo controlado de identidade de peça e fluxo de importação histórica incompleta; qualquer migração/alteração persistente deve ter escopo e aprovação próprios. O PR #4 permanece em rascunho e não mesclado.


### Complemento E-021 — revalidação final da proteção de placeholders

- **Commit:** `f23752d2833f99c5db5437f27e04b218be7c65ea`.
- **CI:** execução `46774516530`, sucesso — Typecheck, 34 arquivos de teste e build.
- **Ajustes:** linhas dimensionais totalmente vazias não são persistidas como observações; inclusão/edição unitária vazia é rejeitada; qualquer campo de conteúdo preenchido aciona a revisão de integridade.
- **Limite:** T05 e T15 continuam pendentes conforme a auditoria de aceite; a proposta de solução está documentada e aguarda aprovação.


### Registro E-022 — migração v5, cadastro controlado de peças e importação histórica AN-05

- **Data:** 2026-12-02.
- **Aprovação:** proposta T05/T15 aprovada pelo usuário, incluindo migração aditiva.
- **Branch/PR:** `fix/an05-lote-1-integridade-dados`; PR #4 em rascunho, não mesclado.
- **Commit de código/testes avaliado:** `5f2227de06feb55908ece6bf34f711e445fcf9e4`.
- **CI:** run `46776948571`, sucesso — Typecheck, 34 arquivos de teste, 351 testes e build de produção.
- **Schema v5:** `dimensional_parts`, `historical_import_batches`, `part_record_id`, `integrity_status`, `legacy_import_batch_id`; Réplica nullable sem default 1.
- **T05:** código de peça gerado e único por validação; vínculo obrigatório em medições dimensionais novas; legado não verificado até reconciliação.
- **T15:** importação histórica com origem, hash, justificativa e responsável; campos ausentes preservados; Réplica NULL; `incomplete_legacy`; regularização auditada; bloqueio da análise enquanto houver pendências.
- **Preservação:** migração mantém valores e IDs antigos; não imputa Analista/Réplica nem renumera códigos legados.
- **Limites:** nenhuma alteração nas fórmulas Gage R&R, diagnóstico estrutural ou adaptador dimensional. Lote 2, D05 e C13 continuam pendentes.
