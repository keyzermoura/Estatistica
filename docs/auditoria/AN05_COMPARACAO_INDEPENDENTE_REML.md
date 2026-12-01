# AN-05 — Comparação independente dos estimadores balanceados por REML

**Data:** 2026-12-01  
**Finalidade:** confrontar a decomposição ANOVA por momentos documentada para o desenho balanceado AN-05 com uma implementação estatística independente baseada em REML.  
**Natureza:** evidência auxiliar de auditoria, executada fora da CI e sem alteração do motor ValidaMétodo.

## 1. Modelo comparado

O desenho é hierárquico-cruzado:

- Dia (`D`);
- Peça aninhada em Dia (`P(D)`);
- Analista (`A)), cruzado com todas as peças;
- interação Dia×Analista (`DA`);
- interação Peça(Dia)×Analista (`PA(D)`);
- erro intra-célula (repetibilidade).

O modelo de efeitos aleatórios utilizado na simulação foi:

\[
y_{ijkl}=\mu+D_i+P_{j(i)}+A_k+(DA)_{ik}+(PA)_{j(i)k}+\varepsilon_{ijkl}.
\]

Os valores geradores de variância foram fixados em:

| Componente | Variância geradora (mm²) |
|---|---:|
| Dia | 0,70 |
| Peça(Dia) | 0,50 |
| Analista | 0,40 |
| Dia×Analista | 0,30 |
| Peça(Dia)×Analista | 0,20 |
| Repetibilidade | 0,10 |

## 2. Implementações confrontadas

1. **ANOVA por momentos:** fórmulas EMS e contrastes de quadrados médios descritos em [ESPECIFICACAO_TEORICA_CORRECAO_AN05.md](./ESPECIFICACAO_TEORICA_CORRECAO_AN05.md), calculados independentemente do motor de produção.
2. **REML:** `statsmodels.MixedLM` 0.14.6, com componentes de variância separados para Dia, Peça(Dia), Analista, Dia×Analista e Peça(Dia)×Analista; a variância residual foi estimada pelo modelo.

Em desenho completo, balanceado e ortogonal, os estimadores ANOVA por momentos e as estimativas REML correspondentes devem coincidir algebricamente, salvo tolerâncias numéricas do otimizador. A comparação verifica a parametrização e a alocação dos componentes no caso balanceado; não é uma comparação de cobertura inferencial ou de desempenho em desenhos desbalanceados.

## 3. Resultados

### CROSS-01

- Semente: `20261201`
- Desenho: 12 dias × 8 peças/dia × 5 analistas × 4 repetições
- N = 1.920
- REML: convergiu; o otimizador emitiu aviso de estimativa na fronteira.

| Componente | Gerador | ANOVA por momentos | REML | Diferença absoluta |
|---|---:|---:|---:|---:|
| Dia | 0,700000 | 1,206390 | 1,206872 | 0,000482 |
| Peça(Dia) | 0,500000 | 0,369110 | 0,369244 | 0,000134 |
| Analista | 0,400000 | 0,008255 | 0,008215 | 0,000040 |
| Dia×Analista | 0,300000 | 0,252307 | 0,252207 | 0,000099 |
| Peça(Dia)×Analista | 0,200000 | 0,247488 | 0,247467 | 0,000022 |
| Repetibilidade | 0,100000 | 0,097807 | 0,097808 | 0,000001 |

Diferença absoluta máxima: **0,00048183 mm²**. O componente de Analista ficou próximo de zero, embora a variância geradora fosse 0,40 mm². O aviso de fronteira foi preservado como limitação do ajuste; não se interpreta essa realização como recuperação satisfatória de todos os valores geradores.

### CROSS-02

- Semente: `20261202`
- Desenho: 10 dias × 6 peças/dia × 8 analistas × 3 repetições
- N = 1.440
- REML: convergiu sem avisos.

| Componente | Gerador | ANOVA por momentos | REML | Diferença absoluta |
|---|---:|---:|---:|---:|
| Dia | 0,700000 | 0,483425 | 0,483462 | 0,000038 |
| Peça(Dia) | 0,500000 | 0,556931 | 0,556858 | 0,000073 |
| Analista | 0,400000 | 0,289632 | 0,289652 | 0,000020 |
| Dia×Analista | 0,300000 | 0,316264 | 0,316305 | 0,000041 |
| Peça(Dia)×Analista | 0,200000 | 0,194644 | 0,194630 | 0,000013 |
| Repetibilidade | 0,100000 | 0,107211 | 0,107213 | 0,000002 |

Diferença absoluta máxima: **0,00007313 mm²**.

## 4. Interpretação e limites

- Nos dois desenhos balanceados, os estimadores por momentos concordaram com as estimativas REML até diferenças numéricas inferiores a 0,0005 mm².
- A concordância sustenta a decomposição dos quadrados médios e a correspondência dos seis componentes no caso balanceado.
- As diferenças entre estimativas e variâncias geradoras são esperadas em realizações finitas; CROSS-01 ilustra especialmente instabilidade/fronteira para o fator Analista.
- Esta evidência não valida intervalos de confiança, testes F, Satterthwaite, bootstrap, REML em desenhos desbalanceados, desenhos desconectados, componentes negativos por momentos ou a implementação TypeScript do ValidaMétodo.
- Não valida o diagnóstico `canRunNestedAnova` nem corrige a contaminação de repetibilidade demonstrada em E-004.
- O estudo não foi executado pela CI do repositório; não deve ser descrito como teste automatizado do produto.

## 5. Conclusão

**Resultado:** verificação independente balanceada aprovada, com ressalva de fronteira no CROSS-01. A decomposição por momentos e o ajuste REML independente produziram estimativas numericamente concordantes nos dois desenhos completos e balanceados.

**Estado do defeito AN-05:** permanece **aberto**. Antes de qualquer implementação corretiva, ainda são necessários casos de interação e componentes nulos, desenhos incompletos/desbalanceados e desconectados, validação das regras de inferência e testes automatizados no repositório. Nenhum código de produção foi modificado nesta etapa.


## 6. Casos C05/C06 — fixtures reproduzíveis e comparação REML

Os resultados exploratórios anteriores desta seção foram substituídos por uma execução baseada nos CSVs versionados e no gerador determinístico `gerar_fixtures_an05.py`. O manifesto completo está em [AN05_FIXTURES_MANIFEST.json](./EVIDENCIAS/AN05_FIXTURES_MANIFEST.json).

**Ambiente:** Python 3.13.5; NumPy 2.3.5; pandas 2.2.3; SciPy 1.17.0; statsmodels 0.14.6. A geração dos CSVs usa somente a biblioteca padrão do Python (xorshift32 + Box-Muller). O REML foi ajustado com `MixedLM`, usando componentes separados para Dia, Peça(Dia), Analista, Dia×Analista e Peça(Dia)×Analista.

### C05 — interação Peça(Dia)×Analista forte

- Semente: `20261205`; N = 432; 6 dias × 6 peças/dia × 4 analistas × 3 repetições.
- Variâncias geradoras (mm²): Dia 0,20; Peça(Dia) 0,30; Analista 0,15; Dia×Analista 0,40; Peça(Dia)×Analista 0,80; repetibilidade 0,10.
- REML: `lbfgs`, convergiu sem avisos.

| Componente | Momentos (mm²) | REML (mm²) | Diferença absoluta |
|---|---:|---:|---:|
| Dia | 0,105902 | 0,106262 | 0,000361 |
| Peça(Dia) | 0,203762 | 0,203595 | 0,000166 |
| Analista | 0,018692 | 0,018707 | 0,000014 |
| Dia×Analista | 0,247714 | 0,247468 | 0,000246 |
| Peça(Dia)×Analista | 0,727206 | 0,727306 | 0,000099 |
| Repetibilidade | 0,096545 | 0,096546 | 0,000001 |

Diferença absoluta máxima: **0,00036065 mm²**. A interação gerada como dominante foi estimada separadamente da repetibilidade.

### C06 — interação Peça(Dia)×Analista gerada como zero

- Semente: `20261206`; N = 432; mesmo desenho balanceado de C05.
- Variâncias geradoras (mm²): Dia 0,20; Peça(Dia) 0,30; Analista 0,15; Dia×Analista 0,40; Peça(Dia)×Analista 0,00; repetibilidade 0,10.
- REML: `powell`, convergiu com aviso de possível estimativa na fronteira.

| Componente | Momentos (mm²) | REML (mm²) | Diferença absoluta |
|---|---:|---:|---:|
| Dia | 0,007404 | 0,007183 | 0,000221 |
| Peça(Dia) | 0,299124 | 0,298860 | 0,000263 |
| Analista | 0,066899 | 0,066760 | 0,000139 |
| Dia×Analista | 0,270786 | 0,270711 | 0,000076 |
| Peça(Dia)×Analista | **−0,001585** | **0,000000** | 0,001585 |
| Repetibilidade | 0,102589 | 0,101457 | 0,001132 |

Diferença absoluta máxima: **0,00158499 mm²**. O estimador bruto por momentos da interação ficou negativo, enquanto o REML restringiu o componente à fronteira zero. Essa diferença é esperada porque o estimador por momentos não impõe não negatividade e o REML trabalha no espaço paramétrico admissível. O aviso de fronteira é parte da evidência, não um erro a ser ocultado.

## 7. Fixtures estruturais C02–C04 e C07

Os arquivos foram gerados e versionados para testar validação de estrutura e identificabilidade, não para afirmar que o motor já os trata corretamente.

| Caso | Arquivo | N | Estrutura observada | Critério de avaliação futuro |
|---|---|---:|---|---|
| C02 | `AN05_C02_UMA_OBSERVACAO_AUSENTE.csv` | 191 | Uma célula com 2 observações; 63 com 3 | Não aplicar fórmulas balanceadas sem verificar desbalanceamento |
| C03 | `AN05_C03_AUSENCIA_ANALISTA_DIA.csv` | 180 | Todas as observações de A04 no dia D04 removidas | Detectar cruzamento incompleto e avaliar identificabilidade |
| C04 | `AN05_C04_REPETICOES_DESIGUAIS.csv` | 189 | 62 células com 3 repetições, uma com 2 e uma com 1 | Não assumir número uniforme de repetições |
| C07 | `AN05_C07_DESENHO_DESCONECTADO.csv` | 96 | Analistas A01/A02 medem apenas peças P01/P02; A03/A04 apenas P03/P04 | Detectar duas componentes conexas no grafo peça–analista e bloquear contrastes entre blocos não identificáveis |

A conectividade foi verificada no grafo bipartido Peça–Analista: C02, C03 e C04 mantêm uma componente conexa; C07 possui duas. Essa verificação estrutural não substitui uma análise completa de posto da matriz do modelo misto nem define, por si só, o método inferencial adequado.

**Limites:** C02–C04/C07 são fixtures estruturais. Não foram apresentados como validação numérica de REML ou como testes aprovados do motor. Os ajustes REML de C05/C06 são comparações externas exploratórias, fora da CI. Não foram validados intervalos de confiança, testes de hipóteses, cobertura inferencial ou implementação TypeScript.

**Estado AN-05:** permanece **aberto**. Os arquivos e o gerador tornam os cenários reproduzíveis, mas a execução dos critérios contra o motor de produção, a análise inferencial dos desenhos incompletos e a revisão independente ainda são pendentes. Nenhum código de produção foi modificado.


## 8. C08 — cenário B balanceado, mesmas peças acompanhadas em vários dias

- **Desenho:** 5 dias × 8 mesmas peças × 4 analistas × 3 repetições = 480 observações; semente 20261208.
- **Modelo:** efeitos aleatórios Dia, Peça, Analista, D×P, D×A, P×A, D×P×A e erro intra-célula.
- **Gerador/calculadora:** [an05_crossed_reference.py](./EVIDENCIAS/an05_crossed_reference.py), Python padrão; saída [AN05_C08_REFERENCE_OUTPUT.json](./EVIDENCIAS/AN05_C08_REFERENCE_OUTPUT.json).
- **Referência independente:** statsmodels 0.14.6 MixedLM, REML, otimizador lbfgs, 2.000 iterações máximas; convergiu sem avisos.
- **Repetibilidade:** método dos momentos 0,083214734292 mm²; REML 0,083214298477 mm².
- **Maior diferença absoluta entre os oito componentes:** 0,000380551980 mm² (componente Peça).
- **Identidade das somas de quadrados:** erro absoluto 2,27×10⁻¹³.

| Componente | Momentos (mm²) | REML (mm²) |
|---|---:|---:|
| Dia | 0,3926587431 | 0,3924216089 |
| Peça | 0,3959946653 | 0,3963752173 |
| Analista | 0,0256869653 | 0,0257737756 |
| Dia × Peça | 0,0594684705 | 0,0594950611 |
| Dia × Analista | 0,0812946811 | 0,0812584760 |
| Peça × Analista | 0,1341336759 | 0,1340994792 |
| Dia × Peça × Analista | 0,2997287417 | 0,2997191725 |
| Erro/repetibilidade | 0,0832147343 | 0,0832142985 |

**Limitação:** comparação de uma realização sintética balanceada. Não valida intervalos de confiança, testes de hipóteses, propriedades em repetidas simulações, desenhos desbalanceados ou a implementação TypeScript. O ajuste REML foi realizado externamente e não integra a CI. A-AN05-01 permanece aberto.


## 9. C08 — verificação Monte Carlo dos EMS do cenário B

- **Simulações:** 20.000; semente 20261201.
- **Desenho:** 3 dias × 4 peças × 3 analistas × 2 repetições.
- **Variâncias geradoras (mm²):** Dia 0,30; Peça 0,40; Analista 0,20; Dia×Peça 0,15; Dia×Analista 0,10; Peça×Analista 0,25; Dia×Peça×Analista 0,30; erro 0,08.

| Fonte | MS médio simulado (mm²) | EMS teórico (mm²) |
|---|---:|---:|
| Dia | 9,556850 | 9,580000 |
| Peça | 10,281782 | 10,280000 |
| Analista | 7,766744 | 7,780000 |
| Dia × Peça | 1,585468 | 1,580000 |
| Dia × Analista | 1,476660 | 1,480000 |
| Peça × Analista | 2,171881 | 2,180000 |
| Dia × Peça × Analista | 0,675407 | 0,680000 |
| Erro | 0,079913 | 0,080000 |

**Interpretação:** a média simulada dos quadrados médios ficou próxima dos EMS derivados, apoiando a parametrização algébrica. Essa é uma checagem Monte Carlo preliminar, não valida cobertura de IC, testes de hipóteses, componentes na fronteira, dados desbalanceados ou implementação TypeScript.


## 10. C09 — interação tripla gerada como zero e solução na fronteira

- **Desenho:** 5 dias × 8 peças × 4 analistas × 3 repetições = 480 observações; semente 20261209.
- **Componente geradora:** Dia×Peça×Analista = 0 mm²; demais componentes mantidas iguais a C08.
- **Método dos momentos:** estimativa bruta D×P×A = −0,004503372619 mm²; repetibilidade = 0,087237699636 mm².
- **REML independente:** statsmodels 0.14.6 MixedLM, Powell, convergiu com aviso “The MLE may be on the boundary of the parameter space”; D×P×A estimado em aproximadamente 6,57×10⁻¹¹ mm² (fronteira zero); repetibilidade = 0,084428581382 mm².
- **Diferença absoluta máxima:** 0,004503372685 mm², correspondente à componente D×P×A negativa por momentos versus solução na fronteira por REML. Excluída essa componente, a maior diferença foi 0,002809118253 mm².
- **Saída:** [AN05_C09_REFERENCE_OUTPUT.json](./EVIDENCIAS/AN05_C09_REFERENCE_OUTPUT.json); gerador/calculadora [an05_crossed_boundary_reference.py](./EVIDENCIAS/an05_crossed_boundary_reference.py).

**Interpretação:** manter o estimador bruto negativo e a advertência de fronteira é essencial. Não converter o resultado em “variância exatamente zero” sem ressalva. C09 é um caso sintético isolado, não valida propriedades gerais, intervalos, testes ou produção.

## 11. C10 — Cenário B incompleto/desbalanceado

A execução C10 está registrada em [AN05_C10_DESENHOS_INCOMPLETOS.md](./AN05_C10_DESENHOS_INCOMPLETOS.md). O script reproduzível [an05_c10_unbalanced_reml.py](./EVIDENCIAS/an05_c10_unbalanced_reml.py) gera os CSVs e ajusta REML; a saída numérica versionada está em [AN05_C10_REML_OUTPUT.json](./EVIDENCIAS/AN05_C10_REML_OUTPUT.json).

- **C10A:** 468 observações, 156/160 células observadas, 3 réplicas/célula, grafo Peça–Analista conectado. REML convergiu sem avisos.
- **C10B:** 409 observações, 160/160 células; 22 células com 1 réplica, 27 com 2 e 111 com 3. REML convergiu sem avisos.
- **C10C:** 240 observações, 80 células observadas, duas componentes conexas Peça–Analista. REML convergiu com aviso de fronteira; componente de Analista ≈ 5,75×10⁻⁸ mm².

**Interpretação:** C10A/B mostram que determinados padrões incompletos podem admitir ajuste REML, mas uma realização por cenário não demonstra propriedades gerais. C10C mostra que convergência numérica pode coexistir com alerta estrutural e solução na fronteira. Não tratar conectividade como único teste de estimabilidade nem inferir que toda componente esteja automaticamente não identificável. A matriz do modelo, contrastes de interesse, parametrização e comportamento do ajuste precisam ser examinados em conjunto.

**Limites:** nenhum IC, teste, Satterthwaite/Kenward–Roger, bootstrap, cobertura, viés, estabilidade por simulação repetida ou implementação TypeScript foi validado. C10 não autoriza produção.

## 12. C11 — simulação repetida dos desenhos incompletos

C11 estendeu os três padrões C10 para 50 realizações cada, totalizando 150 ajustes REML. Resultados detalhados: [relatório C11](./AN05_C11_SIMULACAO_REPETIDA.md), [script](./EVIDENCIAS/an05_c11_monte_carlo.py), [resumo JSON](./EVIDENCIAS/AN05_C11_MONTE_CARLO_SUMMARY.json).

| Padrão | Convergiu | Fronteira/singularidade | Hessiana não definida positiva |
|---|---:|---:|---:|
| C10A | 50/50 | 20/50 | 4/50 |
| C10B | 50/50 | 10/50 | 2/50 |
| C10C | 47/50 | 22/50 | 10/50 |

O componente Analista apresentou viés relativo médio de −12,5% em C10A, +18,5% em C10B e +45,9% em C10C. A dispersão também foi elevada em diversos componentes. O C10C apresentou três falhas de convergência, avisos de fronteira e Hessiana em várias realizações.

**Conclusão:** esta configuração não permite adotar convergência como critério único de aceitação. As estimativas em C10C são exploratórias, e contrastes entre os blocos desconectados não são suportados. O número de realizações e a única configuração geradora são insuficientes para critérios universais; não foram avaliados IC, testes, cobertura ou produção.


## 13. C12 — sensibilidade a componentes nulas e magnitudes desiguais

O estudo C12 executou 100 tentativas REML em padrões C10B/C10C, com quatro configurações de variâncias geradoras. Resultados completos: [relatório C12](./AN05_C12_SENSIBILIDADE_VARIANCIAS.md), [script](./EVIDENCIAS/an05_c12_sensitivity.py), [resumo](./EVIDENCIAS/AN05_C12_SENSITIVITY_SUMMARY.json).

| Configuração | Padrão | Convergência | Fronteira/singularidade | Hessiana não definida positiva |
|---|---|---:|---:|---:|
| C12A — Analista zero | C10B | 20/20 | 13/20 | 4/20 |
| C12A — Analista zero | C10C | 19/20 | 17/20 | 10/20 |
| C12B — interações zero | C10B | 8/20 | 20/20 | 20/20 |
| C12B — interações zero | C10C | 12/20 | 19/20 | 18/20 |
| C12C — componentes pequenas | C10B | 5/5 | 5/5 | 2/5 |
| C12C — componentes pequenas | C10C | 3/5 | 5/5 | 3/5 |
| C12D — magnitudes desiguais | C10B | 3/5 | 5/5 | 5/5 |
| C12D — magnitudes desiguais | C10C | 3/5 | 5/5 | 4/5 |

Em C12A, a componente Analista foi gerada em zero, mas as médias REML convergentes foram 0,0422 mm² (C10B) e 0,0556 mm² (C10C). Isso demonstra que uma estimativa positiva isolada não prova componente verdadeira positiva. Em C12B, a anulação simultânea das quatro interações resultou em alta frequência de falhas e avisos. C12C/D têm somente cinco realizações por padrão e são pilotos, sem precisão para caracterizar viés ou taxas populacionais.

**Conclusão:** a avaliação futura deve separar estimabilidade estrutural, convergência, alertas de fronteira/Hessiana e validade inferencial. O indicador converged isolado não é suficiente. Não foram definidos limites universais. Sem IC, cobertura, testes, bootstrap, Satterthwaite/Kenward–Roger, sensibilidade a otimizadores ou validação TypeScript. C10C não sustenta contrastes entre seus blocos desconectados.
