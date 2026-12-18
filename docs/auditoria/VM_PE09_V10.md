# PE-09 v10 · Razão de verossimilhanças e variância entre grupos sob censura

18/12/2026 · Qualificação em Python. A matriz de elegibilidade, o cálculo oficial e o parecer permanecem inalterados.

## Resultado para decisão

A calibração aproximou a cobertura de 95% para variâncias positivas nos resultados agregados, com intervalos mais largos em particular quando há poucos grupos. Manter a tabela em qualificação. A interpolação e o bootstrap por estudo divergiram em casos próximos do corte. Não usar a tabela isoladamente para autorizar uma decisão científica. Próxima etapa proposta com mais reamostragens nas regiões de decisão incerta, avaliação de taxas de censura diferentes de 30% e extensão à hierarquia de analista, lote, origem e dia.

## Cobertura independente

[Resumo](VM_PE09_LR_COVERAGE_v10.csv) · [Resultados por estudo](VM_PE09_LR_STUDIES_v10.csv) · [Cortes](VM_PE09_CUTOFF_v10.csv)

São 24 cenários com 200 estudos cada. Cruzamos 4, 8 e 16 grupos, tamanhos iguais de 20 ou alternados de 5 e 35, e variâncias entre grupos de 0, 0,01, 0,10 e 0,50. A variância total simulada é 1, de modo que o valor entre grupos coincide numericamente com a correlação intraclasse. Os efeitos de grupo e erros são normais independentes, com média zero. O limite absoluto conhecido é o quantil normal padrão de 30% (−0,5244). Cada simulação reaplica esse limite às novas leituras. Posições além do tamanho do grupo não contam como censura.

A cobertura de 95% é avaliada pela inclusão do valor verdadeiro no conjunto de testes aceitos. As duas regras usam os mesmos estudos. Os resultados abaixo agrupam seis desenhos por valor. São percentuais condicionais aos ajustes válidos. Dos 4.800 estudos, quatro tiveram falha de otimização e dois apresentaram verossimilhança restrita ao candidato maior que a do ajuste livre além da tolerância. Esses seis casos foram excluídos de ambas as regras. O CSV contém também os acertos sobre todas as tentativas.

| Variância verdadeira | Válidos | Cobertura convencional | Cobertura calibrada | Rejeição de zero convencional | Rejeição de zero calibrada |
|---:|---:|---:|---:|---:|---:|
| 0 | 1198 | 99,17% | 93,57% | 0,83% | 6,43% |
| 0,01 | 1198 | 98,58% | 95,49% | 3,42% | 12,10% |
| 0,1 | 1198 | 94,41% | 95,49% | 52,59% | 68,53% |
| 0,5 | 1200 | 89,67% | 95,08% | 93,75% | 96,83% |

A rejeição de zero representa erro de tipo I na primeira linha e potência nas demais. Com variância de 0,01, o ajuste livre retornou zero em 714 de 1.198 estudos. Uma estimativa zero ou um intervalo que contém zero não comprova ausência de variação entre grupos.

Para conferir a inversão, calculamos os dois extremos em 25 estudos por cenário, 600 intervalos por método. A inclusão do valor verdadeiro pelos extremos coincidiu com a decisão do teste em todos os 1.200 intervalos. A rotina procura a região conectada ao ótimo e não garante ausência de outras regiões em novos desenhos.

Com quatro grupos balanceados e variância 0,50, a cobertura passou de 171/200 a 189/200 e a largura mediana aumentou de 1,84 para 3,70. No desenho 5/35 correspondente, passou de 169/200 a 188/200 e a largura mediana subiu de 3,22 para 6,51. O ganho de cobertura tem custo em precisão. O erro Monte Carlo para 95% com 200 estudos é de aproximadamente 1,54 ponto percentual, sem contar a incerteza do próprio corte.

## Como a calibração funciona

Usamos máxima verossimilhança marginal com 96 pontos de Gauss–Hermite, admitindo variância entre grupos exatamente zero. Para cada candidato b ≥ 0, reestimamos a média e a variância residual e calculamos duas vezes a diferença entre o log da verossimilhança livre e o log da verossimilhança com b fixo. A regra convencional compara essa estatística com 3,84146.

A implementação direta gera amostras paramétricas sob b fixo e os parâmetros auxiliares ajustados sob essa restrição. Em cada amostra refaz os ajustes livre e com b fixo. Usa o valor ordenado de posição ceil(0,95 × (válidos + 1)), com contagem a partir de 1. O protocolo experimental exige 95% de reajustes válidos para calcular um corte. Não há reposição de falhas ou regra de aceite científico baseada nessa fração.

Para viabilizar a campanha, usamos uma aproximação por tabela. As 42 combinações de desenho e correlação (0, 0,01, 0,04, 0,10, 0,30, 0,60 e 0,90) receberam 499 amostras padronizadas sob cada hipótese. Foram válidos 20.949 de 20.958 reajustes pareados. Os cortes são interpolados linearmente em b dividido por b mais a variância residual ajustada sob o candidato. Acima de 0,90 usa-se o último corte. A tabela assume censura alvo de 30% e não ajusta o corte à taxa implícita no ajuste individual. É uma aproximação experimental específica destes desenhos.

## Comparação com bootstrap ajustado por estudo

[Casos predefinidos](VM_PE09_LR_DIRECT_v10.csv) · [Casos próximos do corte](VM_PE09_LR_CHALLENGE_v10.csv)

Nos três primeiros estudos de cada desenho com variância 0 ou 0,10, a decisão por tabela coincidiu com a direta em 36/36 casos. Essa concordância não implica cortes iguais. Para investigar a região crítica, selecionamos, em cada um dos 24 cenários, o estudo a partir do quarto com menor distância absoluta entre a estatística e o corte interpolado. Nessa amostra intencionalmente difícil, as decisões coincidiram em 10/24 casos. Essa fração não estima a frequência de divergências em uso geral.

Cada comparação direta usou 199 reamostragens com o limite absoluto original e parâmetros auxiliares estimados sob a hipótese. Foram válidas 7.154 de 7.164 e 4.769 de 4.776 reamostragens nos dois conjuntos. Para k estatísticas simuladas ao menos tão altas quanto a observada e n simulações válidas, p_mc = (k+1)/(n+1). Calculamos também um intervalo binomial exato de 95% para a probabilidade condicional de excedência. A coluna unresolved indica se esse intervalo inclui 0,05. É uma medida de precisão de Monte Carlo, separada do intervalo da variância entre grupos.

O intervalo de probabilidade incluiu 0,05 em 1/36 casos predefinidos e em 22/24 desafios, incluindo 13 das 14 divergências. Com 199 reamostragens, os resultados próximos do corte não permitem separar com segurança o erro de interpolação da variabilidade da simulação.

## Fronteira em zero

[Repetição independente](VM_PE09_BOUNDARY_v10.csv)

O primeiro ensaio com quatro grupos balanceados teve 20 rejeições em 200 estudos sob a hipótese nula. Para avaliar a estabilidade, geramos novas amostras independentes para calibração (1.999 por desenho) e validação (1.000 por desenho), sem substituir a tabela original. Aplicamos aos mesmos estudos de validação o corte convencional, o calibrado original e o novo corte exclusivo para b = 0. A tabela mostra rejeições indevidas entre ajustes válidos.

| Grupos | Tamanhos | Válidos | Convencional | Original | Ampliado |
|---:|---|---:|---:|---:|---:|
| 4 | 20/20 | 1000 | 0,50% | 6,00% | 4,70% |
| 4 | 5/35 | 999 | 0,50% | 4,70% | 6,21% |
| 8 | 20/20 | 1000 | 1,20% | 5,70% | 5,50% |
| 8 | 5/35 | 1000 | 1,00% | 4,30% | 3,80% |
| 16 | 20/20 | 999 | 1,10% | 4,10% | 3,90% |
| 16 | 5/35 | 996 | 0,50% | 5,72% | 4,52% |

A repetição teve 11.969 calibrações válidas de 11.994 e 5.994 validações válidas de 6.000. O corte ampliado produziu 286/5.994 rejeições (4,77%). Na condição inicialmente mais preocupante, a taxa passou a 60/1.000 com o corte original e 47/1.000 com o ampliado. A diferença entre as duas campanhas reflete tanto a variação das amostras de validação quanto a incerteza da calibração. A taxa por desenho variou de 3,80% a 6,21% com o corte ampliado. Esses cortes não foram aplicados a variâncias positivas.

## Reprodução

Python 3.9.1, NumPy 1.26.4 e SciPy 1.13.1 com OPENBLAS_NUM_THREADS=1. Sementes-base 172618 para calibração, 172619 para validação, 172620 para a comparação direta e 172621 para repetição na fronteira. Os identificadores de cenário, etapa e estudo separam os fluxos aleatórios.

~~~sh
python scripts/vm_pe09_v10.py
python scripts/vm_pe09_coverage_v10.py
python scripts/vm_pe09_challenge_v10.py
python scripts/vm_pe09_boundary_v10.py
python -m unittest discover -s scripts -p "test_vm*.py"
~~~

Os testes verificam a solução analítica balanceada sem censura, invariância a unidade e translação, geração sob a hipótese restrita, ordem dos quantis, falhas numéricas, contagens publicadas e decisão por inversão. Em LR_STUDIES, campos vazios de limites após o estudo 25 indicam que os extremos não foram solicitados. Campos vazios de estatística indicam ajuste sem resultado válido.
