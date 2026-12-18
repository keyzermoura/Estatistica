# PE-09 v9 · Variância residual sob censura instrumental

18/12/2026 · Qualificação em Python para revisão técnica. Sem alteração da interface, da matriz de elegibilidade ou do parecer oficial.

## Desenho da campanha

[Resumo de cobertura](VM_PE09_COVERAGE_v9.csv) · [Resultados por estudo](VM_PE09_STUDIES_v9.csv) · [Comparações pareadas](VM_PE09_PAIRED_v9.csv) · [Auditoria independente](VM_PE09_AUDIT_v9.csv)

Ampliamos o piloto de 600 para 2.400 estudos sintéticos. Cruzamos correlações intraclasse 0, 0,10 e 0,50 com alvos de censura inferior de 10% e 30% e dois desenhos de oito grupos. O desenho balanceado tem 20 leituras por grupo. O outro alterna 5 e 35, mantendo 160 leituras. São 200 estudos por cenário. A variável simulada tem média zero, variância entre grupos igual a ρ e variância residual igual a 1 − ρ. Interceptos e erros são gaussianos independentes.

O limite conhecido é o quantil normal padrão da taxa alvo, aproximadamente −1,28155 ou −0,52440. A mesma amostra latente recebe os dois limites, logo as taxas não são independentes. As posições além do tamanho do grupo ficam fora do cálculo. Dentro do grupo, cada leitura abaixo do limite contribui com a probabilidade acumulada de censura. Uma ausência de causa desconhecida não pode ser codificada como censura nesse procedimento.

## Perfil residual e bootstrap

O ajuste usa máxima verossimilhança marginal com 96 pontos de quadratura. Permite variância entre grupos exatamente zero. Para cada valor candidato do log do desvio residual, reotimizamos a média e a variância entre grupos, delimitamos os dois lados do ótimo e usamos Brent para resolver a equação da razão de verossimilhanças. O corte de 95% é 3,84146 para um grau de liberdade. Convertemos cada raiz ℓ em variância por exp(2ℓ). O intervalo é individual e a aproximação assintótica precisa de verificação em amostras pequenas.

Para comparar os métodos no mesmo conjunto, reservamos os primeiros 60 estudos de cada cenário para o bootstrap. Essa escolha limita o custo e a precisão Monte Carlo. Em cada estudo ajustado, geramos 199 novas amostras com a média e as duas variâncias estimadas. Cada amostra recebe novos interceptos e erros, os tamanhos originais e o **mesmo limite absoluto**. Não recalculamos o quantil com os parâmetros ajustados nem preservamos as posições censuradas. Reestimamos os três parâmetros e usamos os percentis 2,5 e 97,5 das variâncias.

O protocolo experimental exige ao menos 190 reajustes válidos de 199 para emitir os intervalos percentis. Registramos falhas sem repor amostras. Esse filtro de simulação não é um critério de liberação. O perfil e o bootstrap são avaliados separadamente. No resumo, profile_subset usa o mesmo subconjunto previsto para o bootstrap. O arquivo pareado compara apenas estudos com os dois intervalos residuais disponíveis. A diferença corresponde à cobertura do perfil menos a do percentil, com erro Monte Carlo calculado pelas diferenças individuais.

## Resultados

Os 2.400 perfis foram válidos e cobriram a variância residual em 2.281 casos (95,04%). A cobertura por cenário variou de 92,5% a 97,0%. Todos os 143.280 reajustes do bootstrap foram válidos. As colunas de resultados abaixo contam intervalos que incluíram a verdade. As três primeiras colunas de resultados se referem à variância residual.

| ρ | Alvo | Grupos | Perfil em 200 | Perfil em 60 | Percentil em 60 | Percentil entre grupos em 60 |
|---:|---:|---|---:|---:|---:|---:|
| 0 | 10% | 20/20 | 191 | 56 | 53 | 60 |
| 0 | 10% | 5/35 | 191 | 58 | 57 | 60 |
| 0 | 30% | 20/20 | 194 | 58 | 57 | 60 |
| 0 | 30% | 5/35 | 188 | 57 | 54 | 60 |
| 0,1 | 10% | 20/20 | 185 | 54 | 54 | 51 |
| 0,1 | 10% | 5/35 | 191 | 58 | 58 | 45 |
| 0,1 | 30% | 20/20 | 188 | 56 | 56 | 51 |
| 0,1 | 30% | 5/35 | 190 | 56 | 56 | 43 |
| 0,5 | 10% | 20/20 | 188 | 57 | 60 | 43 |
| 0,5 | 10% | 5/35 | 194 | 60 | 57 | 45 |
| 0,5 | 30% | 20/20 | 191 | 59 | 60 | 45 |
| 0,5 | 30% | 5/35 | 190 | 59 | 58 | 49 |

Nos 720 estudos pareados, o perfil residual cobriu 688 (95,56%) e o percentil 680 (94,44%). Em 17 estudos apenas o perfil cobriu o valor e em nove apenas o percentil. A diferença agregada de 1,11 ponto percentual é descritiva. Com 60 estudos por cenário e cobertura próxima de 95%, o erro Monte Carlo de uma proporção é cerca de 2,8 pontos percentuais. Os dados não estabelecem superioridade universal. A média por cenário do desvio padrão da fração censurada nas reamostragens variou de 2,4 a 10,7 pontos percentuais.

O percentil para a variância entre grupos incluiu zero em todos os 240 casos de variância verdadeira nula. Para componentes positivos, cobriu apenas 372/480 (77,5%). Com ρ = 0,10, censura alvo de 30% e desenho 5/35, todos os 60 intervalos incluíram zero e somente 43 incluíram a variância verdadeira. Um intervalo que inclui zero não demonstra ausência do componente.

## Conferência e limitações

Em cada cenário verificamos o primeiro estudo e, dentre os demais, o primeiro com a maior contagem de leituras censuradas em um grupo. Reotimizamos com Nelder–Mead, dois pontos de partida e 192 pontos de quadratura. Usamos integração adaptativa direta sobre o intercepto normal padronizado entre −14 e 14 para avaliar a verossimilhança nesses ótimos. A segunda inicialização evita que um desvio inicial quase nulo imobilize o simplex. Nos 48 extremos dos 24 estudos auditados, o maior desvio absoluto da estatística em relação ao corte foi inferior a 0,000024. A conferência numérica não garante cobertura populacional.

Os testes também confrontam o perfil sem censura com a solução analítica balanceada, verificam a mudança de unidade na escala de variância, a separação entre censura e posições vazias, a reaplicação do limite e a contagem de falhas.

Priorizar o perfil residual para nova validação. Manter o percentil entre grupos fora da decisão científica. Próxima comparação proposta com calibração bootstrap da razão de verossimilhanças para o componente entre grupos sob censura, incluindo a fronteira, e variação do número de grupos. A campanha atual avalia oito grupos, um único intercepto aleatório e limite inferior conhecido. Permanecem pendentes a hierarquia completa de analista, lote, origem e dia e a validação externa.

## Reprodução

Python 3.9.1, NumPy 1.26.4 e SciPy 1.13.1, OPENBLAS_NUM_THREADS=1. Semente-base 172616 para os estudos e 172617 para o bootstrap, com identificadores dos cenários e do estudo. Executar na raiz.

~~~sh
python scripts/vm_pe09_v9.py
python scripts/vm_pe09_audit_v9.py
python -m unittest discover -s scripts -p "test_vm*.py"
~~~

No CSV por estudo, actual é a fração original censurada, rate_mean e rate_sd resumem as taxas entre reamostragens e os campos vazios indicam etapa não prevista ou sem resultado. Os limites profile_lo e profile_hi referem-se à variância residual. Os pares residual_lo/hi e group_lo/hi são percentis do bootstrap. No resumo, coverage usa intervalos válidos, hits_per_attempt usa todas as tentativas e mcse informa o erro Monte Carlo estimado. Os mesmos reajustes geram ambos os intervalos percentis e devem ser contados uma única vez.

Uma repetição independente do primeiro estudo de cada cenário reproduziu os 12 registros publicados com tolerância absoluta de 10⁻⁹. O CSV da auditoria foi idêntico nas duas execuções.
