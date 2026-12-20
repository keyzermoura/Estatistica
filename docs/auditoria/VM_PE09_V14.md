# PE-09 v14 · Dimensionamento e elegibilidade experimental

20/12/2026 · [Dimensionamento](VM_PE09_SIZE_v14.csv) · [Matriz](VM_PE09_MATRIX_v14.csv) · [Bootstrap por estudo](VM_PE09_DIRECT_v14.csv) · [Síntese adaptativa](VM_PE09_CHECK_v14.csv)

## Planejamento para correlação intraclasse de 1%

Com censura de 30%, 24 grupos de 190 leituras (4.560 no total) e 32 grupos de 150 (4.800) atingiram as duas metas pelos critérios da matriz. Entre esses candidatos, o primeiro usa menos leituras e o segundo teve todos os ajustes válidos. No primeiro, 1.997 de 1.999 calibrações foram válidas. O desenho 24 × 135 perdeu uma calibração. Nos demais, todas foram válidas. A regra da v13 exige ao menos 95% de calibrações válidas e calcula o corte somente sobre elas. Não identificamos um desenho menor que passe na triagem apenas para 80%.

| Grupos × leituras | Total | Erro I | Falhas sob H0 / H1 | Potência (IC 95%) | Meta 80% | Meta 90% |
|---|---:|---:|---:|---:|---|---|
| 16 × 190 | 3040 | 3,87% | 1 / 0 | 87,20% (85,66%–88,63%) | rever erro I | rever erro I |
| 16 × 270 | 4320 | 5,07% | 4 / 0 | 95,25% (94,22%–96,14%) | rever ajuste | rever ajuste |
| 32 × 110 | 3520 | 5,27% | 1 / 0 | 85,65% (84,04%–87,16%) | rever ajuste | rever ajuste |
| 32 × 150 | 4800 | 4,47% | 0 / 0 | 95,70% (94,72%–96,55%) | atingida | atingida |
| 24 × 135 | 3240 | 5,67% | 0 / 1 | 85,85% (84,24%–87,35%) | rever ajuste | rever ajuste |
| 24 × 190 | 4560 | 4,53% | 0 / 0 | 95,95% (94,99%–96,77%) | atingida | atingida |

A campanha compara candidatos discretos. Não estima o mínimo global de leituras. Os quatro desenhos com 16 e 32 grupos foram avaliados primeiro. Os dois com 24 grupos foram acrescentados após observar falhas de ajuste na primeira etapa. A seleção é exploratória e requer confirmação independente.

## Regras da matriz

Para cada desenho, testamos variância entre grupos igual a zero, com nível nominal de 5%. O modelo gaussiano tem intercepto aleatório independente por grupo, média zero, variância total unitária e censura inferior fixa no quantil marginal de 30%. Sob a alternativa, a variância entre grupos vale 0,01 e a residual vale 0,99. Não se deve interpretar 1% como desvio padrão ou como perda de coleta.

O teste usa a razão de verossimilhanças da v13. Calibramos o corte com 1.999 estudos por desenho sob H0 e fluxos independentes dos 1.500 estudos de erro tipo I e 2.000 de potência. São 32.994 avaliações. Os intervalos binomiais exatos de 95% são pontuais, condicionais ao corte estimado e sem ajuste por seleção ou multiplicidade. Mantemos falhas no denominador.

1. Se o IC do erro tipo I exclui 5%, revisar o erro, inclusive no caso conservador. A inclusão de 5% é uma triagem e não comprova equivalência.
2. Se houve qualquer falha na avaliação sob H0 ou H1, revisar o ajuste. A primeira regra tem precedência sobre esta e a contagem permanece visível.
3. Com as verificações anteriores satisfeitas, o limite inferior do IC de potência deve atingir a meta. Se o limite superior fica abaixo dela, a potência é insuficiente. Nos demais casos a classificação é inconclusiva.

A matriz no painel de perdas reúne seis desenhos novos e 24 da [grade anterior](VM_PE09_POWER_v13.csv). A tabela é uma referência sintética separada das verificações do plano atual. Não extrapola para outros níveis hierárquicos, mecanismos de perda, censura superior ou variâncias não padronizadas. Nenhuma autorização automática de análise ou mudança do parecer.

## Bootstrap em grupos de 5 e 35 leituras alternadas

Reutilizamos os primeiros 60 estudos de cada recorte da v13, com 8 ou 16 grupos, censura de 5% ou 30% e correlação de 0% ou 1%. A geração interna usa o ajuste sob H0 e reaplica o limite absoluto nas cinco etapas da v12, até 4.999 tentativas. Cada taxa abaixo usa todos os 60 estudos do recorte.

| Grupos | Censura | ICC | Rejeições (IC 95%) | Inconclusivos | Falhas numéricas |
|---:|---:|---:|---:|---:|---:|
| 8 | 30% | 0% | 4/60 (1,85%–16,20%) | 1 | 0 |
| 8 | 30% | 1% | 7/60 (4,82%–22,57%) | 2 | 0 |
| 16 | 30% | 0% | 3/60 (1,04%–13,92%) | 2 | 2 |
| 16 | 30% | 1% | 5/60 (2,76%–18,39%) | 5 | 0 |
| 8 | 5% | 0% | 5/60 (2,76%–18,39%) | 1 | 0 |
| 8 | 5% | 1% | 10/60 (8,29%–28,52%) | 3 | 0 |
| 16 | 5% | 0% | 3/60 (1,04%–13,92%) | 1 | 0 |
| 16 | 5% | 1% | 7/60 (4,82%–22,57%) | 3 | 0 |

Houve 207611 reajustes válidos em 207622 tentativas. Durante a otimização ocorreram avisos de estouro numérico no cálculo do gradiente. O protocolo conserva as falhas no controle de incerteza. Das 460 decisões comparáveis, 459 coincidiram com a grade. A divergência ocorreu com 16 grupos, censura de 5% e efeito de 1%. As taxas têm intervalos largos e os mesmos estudos latentes são reutilizados entre níveis de censura.

Esses recortes avaliam o procedimento adaptativo nos desenhos desbalanceados originais. O dimensionamento ampliado usa a calibração por desenho. Ainda falta confirmar as metas por bootstrap ajustado nos novos tamanhos, repetir a calibração e testar alternativas próximas do limiar com sementes independentes.

## Reprodução

~~~sh
python scripts/vm_pe09_size_v14.py
python scripts/vm_pe09_direct_v14.py
python scripts/vm_pe09_matrix_v14.py
python -m unittest discover -s scripts -p "test_vm*.py"
npm test
npm run build
npm run test:e2e -- e2e/pe-planning.spec.ts --workers=1 --timeout=90000
~~~

O terceiro comando gera o CSV consolidado e a referência JSON da interface usando também os dados versionados da v13.
