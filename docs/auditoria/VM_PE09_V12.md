# PE-09 v12 · Precisão ampliada e erro do procedimento completo

19/12/2026 · Qualificação experimental. O simulador manual da matriz de elegibilidade oferece os dois protocolos. O ajuste censurado permanece em Python. Nenhuma mudança no cálculo oficial ou no parecer.

## Decisão de uso

Manter o protocolo original como padrão. A ampliação estreitou os intervalos em 23 dos 24 desafios, mas não reduziu o número de inconclusivos. Escolher a opção ampliada antes do primeiro sorteio quando a precisão adicional justificar o custo. Não migrar uma trajetória encerrada nem reiniciar até conseguir uma decisão.

## Critérios de interpretação

Uma excedência ocorre quando a razão de verossimilhanças na escala de desvio simulada é maior ou igual à observada. A probabilidade condicional de excedência é estimada sob o modelo ajustado com a variância entre grupos fixada na candidata. O intervalo de Monte Carlo mede a incerteza dessa probabilidade.

1. Se o ajuste original falhar ou menos de 95% dos reajustes forem válidos, encaminhar para revisão numérica. Registrar separadamente das dúvidas de precisão.
2. Se o limite superior for menor que 5%, rejeitar a candidata. Se o inferior superar 5%, não rejeitar. A não rejeição de zero não comprova ausência de variação.
3. Se o intervalo incluir 5%, inclusive em um extremo, continuar até a próxima etapa. Na última, registrar **inconclusivo**, sem decidir sobre o componente. Conservar a hipótese, o protocolo, as contagens e os limites para revisão. Nova investigação exige planejamento próprio.

A v11 mantém 199, 799 e 1.999 tentativas. A v12 usa cinco verificações predefinidas, com intervalo binomial exato de Clopper–Pearson de 99% por etapa. A correção de Bonferroni limita em 5% o risco de alguma exclusão incorreta da probabilidade verdadeira nas cinco verificações de uma candidata sob sorteios independentes. As falhas contam como não excedências no limite inferior e como excedências no superior. A proteção não se estende a vários candidatos. O mínimo de 95% de ajustes válidos é um critério experimental.

| Tentativas acumuladas sem falhas | Rejeitar até | Não rejeitar a partir de | Faixa sem decisão |
|---:|---:|---:|---:|
| 49 | Nenhuma contagem | 8 | 0–7 |
| 199 | 2 | 20 | 3–19 |
| 799 | 24 | 58 | 25–57 |
| 1.999 | 75 | 127 | 76–126 |
| 4.999 | 210 | 291 | 211–290 |

A interface bloqueia a escolha após a primeira entrada. Editar uma etapa descarta as posteriores. Os valores são temporários e ficam fora do parecer e do JSON do estudo.

## Desafios próximos do corte

[Comparação pareada](VM_PE09_PAIRED_v12.csv) · [Trajetórias acumuladas](VM_PE09_PATHS_v12.csv)

Reutilizamos os mesmos 24 estudos difíceis selecionados na v10, com 4, 8 e 16 grupos, tamanhos 20/20 e 5/35 e correlações de 0, 0,01, 0,10 e 0,50. A v12 usa novas reamostragens independentes. Essa seleção intencional não estima o erro do procedimento.

A largura mediana do intervalo de Monte Carlo caiu de 2,4904 para 1,6150 ponto percentual (redução de 35,15%). O custo passou de 41.376 para 104.976 sorteios. Cinco casos pararam aos 1.999 e 19 chegaram aos 4.999. Houve cinco rejeições, três não rejeições e 16 inconclusivos. Treze ficaram inconclusivos em ambas as versões. Três saíram dessa condição e três passaram a ela. Não houve inversão direta entre rejeição e não rejeição.

## Erro do procedimento completo

[Contagens, intervalos de confiança e sensibilidade](VM_PE09_ERROR_v12.csv)

Geramos 400 estudos independentes de oito grupos com 160 leituras, 100 por cenário. Os grupos têm tamanho 20 ou alternam 5 e 35. O modelo tem média zero, interceptos gaussianos independentes de variância b e erros independentes de variância 1 − b. A correlação intraclasse coincide com b. O limite inferior conhecido é o quantil normal padrão de 30%. Cada estudo testa a variância verdadeira.

A repetição inclui geração, censura, ajustes livre e restrito, geração de novas amostras sob o ajuste restrito, reaplicação do limite instrumental, reajustes e parada adaptativa. Uma rejeição é falsa porque a candidata é verdadeira. O denominador inclui todas as tentativas. As abstenções aparecem separadamente.

| b | Grupos | Rejeições falsas | Não rejeições | Inconclusivos | IC exato de 95% do erro |
|---:|---|---:|---:|---:|---:|
| 0 | 20/20 | 4 | 95 | 1 | 1,10–9,93% |
| 0 | 5/35 | 3 | 94 | 3 | 0,62–8,52% |
| 0,10 | 20/20 | 2 | 98 | 0 | 0,24–7,04% |
| 0,10 | 5/35 | 7 | 93 | 0 | 2,86–13,89% |

Houve 16 rejeições falsas (4%), 380 não rejeições e quatro inconclusivos (1%). Nenhum estudo terminou em revisão numérica. Os intervalos binomiais são individuais e todos incluem 5%. A precisão de 100 estudos por cenário é insuficiente para assegurar controle do erro em 5% em cada desenho. A coluna unresolved_upper indica a proporção que rejeitaria se todos os casos sem decisão virassem rejeições. É uma análise de sensibilidade, não um limite de confiança. A campanha não mede potência contra hipóteses falsas.

## Incerteza de Monte Carlo isolada

[Probabilidades exatas de parada](VM_PE09_STOPPING_v12.csv) · Com probabilidade condicional de excedência fixa e reajustes válidos independentes, calculamos regiões pelas caudas binomiais e propagamos apenas as trajetórias ainda sem decisão por convolução com cada lote novo.

| Probabilidade de excedência | Inconclusivo v11 | Inconclusivo v12 | Custo médio v12 |
|---:|---:|---:|---:|
| 4% | 61,81% | 20,53% | 3.877 |
| 4,5% | 90,57% | 80,35% | 4.739 |
| 5% | 96,79% | 97,08% | 4.912 |
| 5,5% | 89,02% | 79,90% | 4.727 |
| 6% | 63,13% | 26,88% | 3.987 |

Exatamente em 5%, qualquer decisão de lado conta como erro de simulação, com probabilidade de 2,92%. Esse erro difere da rejeição de uma variância verdadeira no procedimento completo.

## Conferência e reprodução

[Auditoria dos reajustes](VM_PE09_SCORE_v12.csv) · Derivadas analíticas da verossimilhança censurada com 96 pontos de quadratura aceleram os reajustes. Na fronteira zero usamos o limite pela expansão de segunda ordem. Falhas do otimizador têm nova tentativa pelo método da v10. Na auditoria independente, 239 de 240 comparações com o ajuste por diferenças finitas foram válidas, com diferença absoluta máxima de 1,3 × 10⁻⁹ na estatística. Os testes confrontam derivadas, regiões de decisão, trajetórias e totais publicados.

Python 3.9.1, NumPy 1.26.4, SciPy 1.13.1 e OPENBLAS_NUM_THREADS=1. Sementes-base 172623 para estudos externos, 172624 para bootstrap e 172625 para auditoria. Os desafios conservam os índices e a semente dos dados originais da v10.

~~~sh
python scripts/vm_pe09_v12.py
python scripts/vm_pe09_audit_v12.py
python -m unittest discover -s scripts -p "test_vm*.py"
npm test
npm run build
npm run test:e2e -- --workers=1
~~~

Os totais attempts, valid e exceed em PATHS são acumulados. Para somar custos, use a última linha de cada trajetória. A coluna censored conta leituras abaixo do limite no estudo original. Em ERROR, os campos de erro ficam vazios para os desafios selecionados.
