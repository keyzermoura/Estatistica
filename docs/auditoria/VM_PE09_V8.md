# PE-09 v8 · Perfil de verossimilhança e variância na fronteira

18/12/2026 · Qualificação experimental em Python. Sem alteração na matriz de elegibilidade ou no cálculo oficial.

## Recomendação

Priorizar o perfil de verossimilhança restrita para nova validação com dados completos. O bootstrap paramétrico percentil teve cobertura insuficiente em vários cenários, apesar de gerar intervalos mais estreitos. Reservar a calibração bootstrap sob a hipótese nula ao teste específico de variância zero. Um intervalo que contém zero não demonstra que o componente seja desprezível.

## Dados completos

[Resultados por cenário e componente](VM_PE09_PROFILE_v8.csv) · 30 cenários, 500 estudos por cenário, 15.000 estudos no total. Interceptos de grupo e erros gaussianos independentes com variâncias ρ e 1 − ρ. Com variância total unitária, ρ coincide numericamente com a variância entre grupos. Cada estudo contém 4, 8 ou 16 grupos de 20 leituras ou grupos alternados de 5 e 35, mantendo o total. Os dois desenhos compartilham sorteios padronizados de estatísticas suficientes. As taxas de cobertura abaixo usam todos os estudos de cada cenário, incluindo estimativas na fronteira.

| ρ | Perfil de 95% entre grupos | Bootstrap percentil de 95% entre grupos | Estimativas entre grupos iguais a zero |
|---:|---:|---:|---:|
| 0 | 98,4–99,2% | 99,6–100% | 53,6–67,0% |
| 0,001 | 98,4–99,0% | 99,4–100% | 52,2–69,0% |
| 0,01 | 98,2–98,8% | 100% | 32,8–55,8% |
| 0,10 | 94,4–98,8% | 87,6–100% | 0,6–28,0% |
| 0,50 | 93,2–96,2% | 79,6–91,8% | 0–3,6% |

Cada faixa resume os extremos de seis desenhos. Para a variância residual, as coberturas nos 30 cenários foram 93,4–96,2% pelo perfil e 92,0–95,6% pelo percentil. O erro padrão Monte Carlo em torno de 95% é aproximadamente um ponto percentual por cenário. As diferenças entre extremos são descritivas.

Com ρ = 0,50 e quatro grupos de 5/35, o perfil cobriu 93,2% com largura mediana 3,843 e o percentil 79,6% com largura 1,291. Com 16 grupos de 5/35, as coberturas foram 96,2% e 91,8%, com larguras 0,897 e 0,732. Com ρ = 0,01, entre 462 e 485 dos 500 intervalos de perfil por cenário ainda incluíram zero.

## Cálculo dos intervalos

Para dados completos, usamos máxima verossimilhança restrita (REML) com intercepto fixo e um intercepto aleatório. Há dois estratos com m grupos em cada, tamanhos n₁ e n₂, que podem ser iguais. A função statistics aceita grupos completos em ordem alternada. A simulação gera diretamente W (soma de quadrados interna), U e V (somas de quadrados das médias dentro de cada estrato) e D (quadrado da diferença entre as duas médias dos estratos) pelas distribuições qui-quadrado independentes do modelo gaussiano. A localização comum desaparece dos contrastes.

Se e é a variância residual, b a variância entre grupos, r = b/e, a = r + 1/n₁, c = r + 1/n₂ e ν = N − 1, a escala ótima a razão fixa é

    ê(r) = [W + U/a + V/c + mD/(a+c)] / ν.

O desvio restrito perfilado, salvo constante, é ν log ê + (m − 1) log(ac) + log(a+c). O ajuste busca a melhor região em log(1 + 20r), refina por seção áurea e compara explicitamente com b = 0. O limite superior da grade é 12 e a rotina sinaliza extrapolação. Para cada razão admissível, a mudança de escala soma ν [log(e/ê) + ê/e − 1] ao desvio. Invertemos essa expressão pelos dois ramos reais de Lambert W e projetamos a região de razão de verossimilhanças sobre e e b. O corte nominal é o quantil de 95% do qui-quadrado com um grau de liberdade, também na fronteira. Os intervalos são individuais. A busca numérica considera a região conectada ao ótimo.

O bootstrap percentil sorteia 499 estudos sob cada ajuste REML, preserva os tamanhos, reestima ambas as variâncias com restrição não negativa e toma os quantis empíricos de 2,5% e 97,5%. São 7.485.000 reajustes. A massa em zero é preservada. O CSV registra limites inteiramente abaixo ou acima da verdade em below e above, cobertura, viés, erro Monte Carlo, mediana e percentil 95 da largura.

## Teste específico de variância nula

[Calibração sob a hipótese nula](VM_PE09_NULL_v8.csv) · O teste usa a diferença de desvios restritos entre b = 0 e o melhor ajuste com b ≥ 0. Sob a hipótese nula a estatística é invariante à escala residual. Para cada um dos seis desenhos, simulamos 19.999 amostras independentes com variância residual unitária. O corte é a observação ordenada de posição 19.000. Os cortes obtidos variaram de 1,865 a 2,382. A calibração é específica do desenho e do teste na fronteira. Não aplicamos esses cortes ao restante do intervalo.

| ρ | Rejeição de b = 0 após calibração |
|---:|---:|
| 0 | 3,2–5,4% |
| 0,001 | 3,6–6,6% |
| 0,01 | 8,4–18,4% |
| 0,10 | 42,0–92,8% |
| 0,50 | 87,0–100% |

Na primeira linha, a rejeição mede erro de tipo I. Nas demais mede potência. O corte nominal convencional excluiu indevidamente zero em 0,8–1,6% dos casos nulos. Mesmo com a calibração, a potência para detectar componentes pequenos permaneceu baixa.

## Piloto com censura inferior

[Piloto censurado](VM_PE09_CENSORED_v8.csv) · 600 estudos adicionais com oito grupos, média zero, limite conhecido no quantil normal padrão de 30%, dois desenhos e 100 estudos por combinação. O piloto usa máxima verossimilhança marginal da v6 com 96 pontos de quadratura, otimização da média e da escala residual a cada b fixo e busca das raízes do perfil entre grupos. Inclui o modelo nulo exatamente. Os 600 ajustes produziram intervalos.

| ρ | Cobertura 20/20 | Cobertura 5/35 |
|---:|---:|---:|
| 0 | 100/100 | 99/100 |
| 0,01 | 99/100 | 100/100 |
| 0,10 | 92/100 | 88/100 |

O erro Monte Carlo para 88/100 é de aproximadamente 3,2 pontos percentuais. A campanha completa usa REML e o piloto usa máxima verossimilhança. Não se pode atribuir diferenças apenas à censura. Faltam bootstrap com reaplicação do limite instrumental, perfil residual censurado, mais grupos e maior replicação. A investigação de zero refere-se ao componente entre grupos. A variância residual permanece positiva.

## Reprodução

Python 3.9.1, NumPy 1.26.4, SciPy 1.13.1 e OPENBLAS_NUM_THREADS=1. Sementes-base 172613 para estudos completos, 172614 para censura e 172615 para calibração nula. Os scripts acrescentam identificadores dos cenários às sementes.

~~~sh
python scripts/vm_pe09_v8.py
python scripts/vm_pe09_null_v8.py
python scripts/vm_pe09_censored_v8.py
python -m unittest discover -s scripts -p "test_vm*.py"
~~~

Os testes confrontam os extremos com otimização direta independente, o ajuste balanceado com a solução REML analítica, a estatística nula com a relação exata com F e o piloto sem censura com a solução de máxima verossimilhança. Também verificam invariância de escala e consistência das contagens.

Uma segunda execução dos três scripts reproduziu os arquivos CSV byte a byte.
