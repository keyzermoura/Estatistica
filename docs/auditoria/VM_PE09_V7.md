# PE-09 v7 · Variâncias, correlação e desbalanceamento

18/12/2026 · Pesquisa sintética em Python para revisão técnica. O cálculo oficial e a matriz do aplicativo permanecem inalterados.

## Decisão proposta

Manter os intervalos dos componentes de variância em qualificação. A cobertura de 95% da média na v6 não se transfere automaticamente à variância entre grupos. O intervalo logarítmico residual é candidato a nova avaliação. Para o componente entre grupos, testar perfil de verossimilhança com tratamento explícito do zero e calibração por bootstrap paramétrico.

## Desenho pareado

[Resultados principais](VM_PE09_VARIANCE_v7.csv) · 36 cenários com 500 tentativas cada. Cruzamos 4, 8 e 16 grupos independentes com correlação intraclasse 0,10, 0,50 e 0,80, tamanhos uniformes de 20 ou alternados de 5 e 35, sem censura ou com alvo de 30%. São 80, 160 ou 320 leituras por estudo, com o mesmo total nos dois desenhos de cada par. A razão 7 entre tamanhos testa desbalanceamento acentuado. A alocação independe do valor medido.

A média é 50. O intercepto gaussiano do grupo tem variância ρ e o erro individual independente tem variância 1 − ρ. Cada combinação de grupos e correlação reutiliza interceptos e erros nas taxas e desenhos, preservando os primeiros registros comuns. A taxa de 30% usa limite conhecido 50 + Φ⁻¹(0,30). Os espaços além do tamanho de cada grupo são excluídos da verossimilhança. Somente valores abaixo do limite dentro do grupo contam como censura. A coluna actual registra a fração realizada no cenário.

## Cobertura dos intervalos bilaterais de 95%

Faixas mínimas e máximas entre cenários, condicionadas à emissão de intervalo finito. O método t usa G − 1 graus de liberdade. Os intervalos dos componentes usam a informação observada na máxima verossimilhança da v6, com 96 pontos de quadratura. Se v = exp(2ℓ) e s é o erro padrão do log do desvio, o Wald direto usa v ± 1,96 × 2vs, com limite inferior truncado em zero. O logarítmico usa exp(2ℓ ± 1,96 × 2s).

| Parâmetro | Método | Cobertura nos 36 cenários |
|---|---|---:|
| Média | t | 91,8–99,2% |
| Variância residual | Wald direto | 91,2–96,4% |
| Variância residual | Logarítmico | 93,5–97,4% |
| Variância entre grupos | Wald direto | 64,5–88,8% |
| Variância entre grupos | Logarítmico | 80,2–99,7% |

A 30% de censura, cada linha abaixo resume seis cenários, combinando três correlações e dois desenhos. Os números de ajustes incluem os casos em que o limite logarítmico excedeu a representação numérica.

| Grupos | Ajustes válidos por 500 | Média t | Residual log | Entre grupos log |
|---:|---:|---:|---:|---:|
| 4 | 285–499 | 93,0–99,2% | 94,7–97,4% | 81,6–99,7% |
| 8 | 441–500 | 94,0–96,4% | 94,6–96,1% | 88,0–98,3% |
| 16 | 491–500 | 93,3–95,7% | 93,5–95,3% | 89,5–99,0% |

## Falhas e efeito do desenho

Dos 18.000 ajustes principais, 17.006 passaram pelas verificações numéricas. Houve 968 soluções na fronteira dos limites de otimização, 25 falhas do otimizador e um estudo com menos de três valores visíveis. Sete intervalos logarítmicos entre grupos tiveram limite não finito. As falhas de ajuste aparecem repetidas nas cinco linhas por cenário. Contar apenas uma linha por cenário para totalizá-las.

Com quatro grupos, ρ = 0,10 e alvo de 30%, a troca de 20/20 por 5/35 reduziu os ajustes válidos de 374 para 285. Para a variância entre grupos, o intervalo logarítmico cobriu 372/373 e 282/284 entre os intervalos finitos. Sobre todas as tentativas foram 74,4% e 56,4% de acertos. A largura mediana cresceu de 0,953 para 1,381 e o percentil 95 superou 3.600 em ambos. A cobertura condicional alta esconde intervalos pouco informativos e falhas frequentes.

O CSV distingue coverage (acertos/intervalos válidos), hits_per_attempt (acertos/tentativas), mcse (erro padrão Monte Carlo da cobertura condicional), bias (viés da estimativa nas linhas válidas) e larguras mediana e percentil 95. Com 500 intervalos e cobertura próxima de 95%, o erro Monte Carlo é de aproximadamente um ponto percentual. As comparações pareadas são descritivas.

## Referência independente sem censura

[Referência completa](VM_PE09_REFERENCE_v7.csv) · Usamos os mesmos 9.000 estudos completos, incluindo casos de fronteira. Para a variância residual, a soma de quadrados dentro dos grupos dividida pela variância segue qui-quadrado com N − G graus de liberdade. Para a variância entre grupos b, a soma de quadrados das médias em torno da média ponderada, com pesos 1/(b + variância residual/nᵢ), segue qui-quadrado com G − 1 graus de liberdade nos parâmetros verdadeiros.

A soma ponderada decresce em ambos os componentes porque minimiza a soma ponderada de desvios sobre o centro comum. Invertemos por bisseção os extremos de duas regiões de 97,5%, usando a maior variância residual no limite inferior de b e a menor no superior. Projeção no domínio não negativo e combinação conservadora de Bonferroni. A referência pressupõe normalidade, grupos independentes e dados completos.

Cobertura residual de 93,6–97,0% e entre grupos de 96,2–98,8%. Com oito grupos balanceados e ρ = 0,50, a referência entre grupos cobriu 97,6% com largura mediana 2,300. O logarítmico cobriu 88,4% com largura 0,961.

## Sensibilidade numérica e reprodução

[Quadratura com 192 pontos](VM_PE09_SENSITIVITY_v7.csv) · Repetimos os seis cenários com ρ = 0,80 e censura alvo de 30% em 3.000 ajustes adicionais. Nas 30 linhas comparáveis com 96 pontos, a diferença absoluta máxima foi de 0,53 ponto percentual na cobertura condicional e de 0,8 ponto percentual nos acertos por tentativa. O total de intervalos válidos variou em até quatro por linha. A análise não exclui sensibilidade individual ao otimizador ou à quadratura.

Duas execuções da campanha principal coincidiram nos resultados exportados. Python 3.9.1, NumPy 1.26.4, SciPy 1.13.1, OPENBLAS_NUM_THREADS=1. Semente NumPy composta por 172612, número de grupos e correlação em percentual. A suíte confronta a densidade desbalanceada com álgebra matricial direta, a informação observada com o caso balanceado analítico, a inversão com solução fechada e os denominadores dos CSV.

~~~sh
python scripts/vm_pe09_v7.py
python scripts/vm_pe09_reference_v7.py
python -m unittest discover -s scripts -p "test_vm*.py"
~~~

Escopo limitado ao intercepto aleatório gaussiano com grupos independentes e limite conhecido. Ainda faltam correlação nula, perdas informativas, hierarquia de analista, lote, origem e dia e validação externa. Nenhum percentual observado define um corte automático de elegibilidade.
