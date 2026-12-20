# PE-09 v13 · Potência para detectar variância entre grupos sob censura inferior

20/12/2026 · Campanha sintética em Python. Sem mudança no parecer, no cálculo oficial ou na matriz de elegibilidade.

[Explorar os resultados](VM_PE09_EXPLORER_v13.html) · Para uso offline, abrir o arquivo HTML localmente. Os filtros alternam a variância verdadeira e a distribuição das leituras. Cada célula mostra a taxa de rejeição, o intervalo de confiança e a contagem de falhas.

## Síntese para revisão

A capacidade de detectar uma fonte de variação depende da magnitude do efeito, do número de grupos, das repetições disponíveis e da censura. Com variância entre grupos de 0,01, a potência ficou entre 6,8% e 14,7% na grade principal. Portanto, uma não rejeição de zero nesses cenários oferece pouca evidência de que a variação seja desprezível. Com variância 0,50, a potência ficou entre 87,7% e 100%.

Para b = 0,10, a potência na grade principal variou de 39,2% a 90,8%. Na repetição com 160 leituras e censura alvo de 30%, oito grupos de 20 tiveram a maior potência observada entre os três desenhos, 68,95%. Os intervalos dos desenhos 4 × 40 e 8 × 20 se sobrepõem. Os resultados não justificam adotar um desenho universal nem converter a potência em aprovação automática.

## Hipótese e desenho

Testamos se a variância entre grupos b é zero. Quando b = 0, a proporção de rejeições estima o erro de tipo I. Quando b é positivo, ela estima a potência para detectar essa fonte de variação. Os cenários alternativos usam 0,01, 0,10 e 0,50.

Simulamos leituras gaussianas com média zero, interceptos independentes de variância b e erros individuais independentes de variância 1 − b. A variância total unitária torna b numericamente igual à correlação intraclasse. Para cada alvo de 5%, 10%, 20% e 30% de censura, o limite inferior absoluto é o quantil correspondente da normal padrão. Leituras abaixo dele são censuradas. Posições vazias fora do tamanho planejado ficam excluídas. Em POWER, actual registra a fração realizada.

Usamos 4, 8 ou 16 grupos com 20 leituras por grupo ou tamanhos alternados de 5 e 35. Cada par de desenhos preserva o total. Os 96 cenários principais têm 1.000 estudos cada, frente a 100 por cenário externo na v12. São 96.000 avaliações. As mesmas leituras latentes recebem os quatro limites. Os desenhos e efeitos compartilham números aleatórios para reduzir a variação das comparações. As linhas não são independentes.

## Calibração padronizada por desenho

[Cortes sob a hipótese nula](VM_PE09_NULL_v13.csv) · [Potência e erro do tipo I](VM_PE09_POWER_v13.csv) · [Diferenças pareadas em relação a 5%](VM_PE09_PAIRED_v13.csv)

A estatística é duas vezes a diferença entre as log-verossimilhanças máximas do ajuste livre e do ajuste com b fixado em zero. O ajuste admite a fronteira zero, otimiza a média e a escala residual e usa 96 pontos de quadratura. O cálculo com derivadas analíticas da v12 recorre às diferenças finitas em caso de falha numérica.

Para cada desenho e taxa, 1.999 simulações sob b = 0, em fluxo separado da validação, determinam o corte. A posição ordenada é o teto de 0,95 × (válidos + 1), contando a partir de 1. A calibração exige ao menos 95% de resultados válidos. Rejeitamos apenas quando a estatística supera o corte. A coluna standard_reject permite comparar com o corte convencional de 3,84146.

Essa referência depende da distribuição nula padronizada, da censura alvo e do desenho. O teste adaptativo da v12 estima os parâmetros auxiliares sob a hipótese em cada estudo e pode se abster de decidir. Os resultados dos dois procedimentos estão separados.

A taxa de rejeição usa todas as tentativas no denominador. Uma falha não é uma decisão de não rejeição. Os intervalos binomiais exatos de 95% são individuais e condicionais ao corte calibrado. Não incluem a incerteza do corte nem oferecem proteção simultânea entre cenários. Com 1.000 estudos, o erro padrão Monte Carlo de uma proporção de 5% é aproximadamente 0,69 ponto percentual e o de 50% é 1,58 ponto percentual.

### Potência para b = 0,10

| Grupos | Tamanhos | Leituras | Censura 5% | 10% | 20% | 30% |
|---:|---|---:|---:|---:|---:|---:|
| 4 | 20/20 | 80 | 47,2% | 47,7% | 46,4% | 45,1% |
| 4 | 5/35 | 80 | 42,6% | 41,7% | 40,5% | 39,2% |
| 8 | 20/20 | 160 | 72,4% | 72,0% | 72,6% | 71,0% |
| 8 | 5/35 | 160 | 67,6% | 66,7% | 66,5% | 64,4% |
| 16 | 20/20 | 320 | 89,8% | 90,1% | 89,0% | 88,3% |
| 16 | 5/35 | 320 | 90,6% | 90,8% | 89,3% | 88,6% |

A 30% de censura, a potência variou de 39,2% a 88,6%. Na comparação pareada de 30% com 5%, a queda entre estudos com ambos os ajustes válidos variou de 1,40 a 3,42 pontos percentuais. A mudança de potência não foi monotônica em todas as taxas intermediárias. O arquivo pareado distingue rejeições exclusivas de cada taxa, diferença de proporções e erro Monte Carlo pareado.

O erro de tipo I variou de 3,4% a 6,4% na grade principal. Em quatro grupos de 20 com censura de 30%, foi 3,4% (IC individual de 2,37% a 4,72%). Foi o único dos 24 intervalos individuais sob a hipótese nula a excluir 5%. Houve 13 falhas em 47.976 ajustes de calibração e 23 em 96.000 avaliações. Todas as falhas da avaliação ocorreram em desenhos 5/35.

## Quantidade de grupos com orçamento fixo

[Comparação com 160 leituras](VM_PE09_FIXED_v13.csv) · [Repetição independente](VM_PE09_REPEAT_v13.csv)

Ao aumentar de 4 para 16 grupos com média de 20 leituras por grupo, o volume total passa de 80 para 320. Para isolar a redistribuição das leituras, comparamos também 4 × 40, 8 × 20 e 16 × 10. Os dois desenhos adicionais têm calibração própria e acrescentam 32.000 avaliações. A linha de 8 × 20 reutiliza os dados do painel principal. A coluna uncensored_exact é uma referência teórica para dados completos balanceados. Nesse caso a razão dos quadrados médios entre e dentro dos grupos segue uma F central com G − 1 e G(m − 1) graus de liberdade, multiplicada por 1 + mb/(1 − b), para G grupos de tamanho m.

Após observar taxas de falsos positivos desiguais no orçamento fixo, fizemos uma repetição exploratória a 30% de censura com novos sorteios. Cada desenho recebeu 4.999 simulações de calibração e 2.000 estudos para cada uma das duas variâncias verdadeiras, zero e 0,10. O painel mantém a campanha inicial para distinguir as etapas.

| Desenho | Erro inicial | Potência inicial | Erro repetido | Potência repetida | IC de 95% da potência repetida |
|---|---:|---:|---:|---:|---:|
| 4 × 40 | 6,8% | 68,4% | 5,40% | 66,45% | 64,33–68,52% |
| 8 × 20 | 5,2% | 71,0% | 5,10% | 68,95% | 66,87–70,97% |
| 16 × 10 | 3,2% | 55,5% | 5,45% | 62,95% | 60,79–65,07% |

Os três intervalos de confiança do erro de tipo I na repetição incluíram 5%. Em 16 × 10 a potência mudou 7,45 pontos percentuais entre campanhas. Mudaram tanto a calibração quanto a amostra de validação. O contraste mostra por que é necessário avaliar o erro de tipo I junto com a potência.

## Verificação do protocolo adaptativo

[Resultados individuais](VM_PE09_DIRECT_v13.csv) · [Decisões, custos e concordância](VM_PE09_CHECK_v13.csv)

Escolhemos antes da análise dois desenhos contrastantes e os primeiros 150 estudos de cada um para b = 0 e b = 0,10. São 600 estudos já presentes na grade. A comparação entre esses desenhos muda simultaneamente número de grupos, volume, equilíbrio e censura, portanto não identifica o efeito isolado de um fator.

Em cada estudo, ajustamos a hipótese b = 0 aos dados originais e geramos novas leituras com a média e a variância residual ajustadas sob essa hipótese. A hipótese de geração do bootstrap continua sendo zero mesmo quando o valor verdadeiro na campanha externa é 0,10. Reaplicamos o limite instrumental absoluto. O protocolo usa 49, 199, 799, 1.999 e 4.999 tentativas acumuladas, intervalos exatos de Monte Carlo com ajuste de Bonferroni e o tratamento conservador de falhas da v12.

| Grupos × leituras | Censura alvo | b verdadeiro | Rejeições / 150 | Taxa (IC 95%) | Inconclusivos | Falhas numéricas |
|---|---:|---:|---:|---:|---:|---:|
| 4 × 5/35 | 30% | 0 | 8 | 5,33% (2,33–10,24%) | 4 | 1 |
| 4 × 5/35 | 30% | 0,10 | 60 | 40,00% (32,10–48,31%) | 2 | 0 |
| 16 × 20 | 5% | 0 | 6 | 4,00% (1,48–8,50%) | 3 | 0 |
| 16 × 20 | 5% | 0,10 | 130 | 86,67% (80,16–91,66%) | 2 | 0 |

Com b = 0, a taxa mede o erro tipo I. Com b = 0,10, mede a potência. Mantivemos os 11 inconclusivos e a falha numérica no denominador. Dos 217.601 reajustes tentados, 217.474 foram válidos. Nos 588 estudos com decisão comparável, houve 586 concordâncias com a grade. As duas divergências ocorreram no desenho desbalanceado com b = 0,10. A concordância nesses recortes não valida a substituição do bootstrap em toda a grade. Além da censura, variam o total de leituras e o balanceamento.

## Reprodução

Python 3.9.1, NumPy 1.26.4, SciPy 1.13.1 e OPENBLAS_NUM_THREADS=1. Semente-base 172626. Os fluxos 0 e 1 separam calibração e avaliação. O fluxo 2 gera o bootstrap individual, o 3 distingue o orçamento fixo e o 4 identifica a repetição independente. O identificador de bloco e o tamanho do desenho fazem parte da reprodução. Executar na raiz em ordem.

~~~sh
python scripts/vm_pe09_v13.py
python scripts/vm_pe09_fixed_v13.py
python scripts/vm_pe09_repeat_v13.py
python scripts/vm_pe09_direct_v13.py
python scripts/vm_pe09_report_v13.py
python -m unittest discover -s scripts -p "test_vm*.py"
npm run test:e2e -- e2e/pe-power.spec.ts
~~~

Os testes verificam a separação dos fluxos, a hipótese nula nos cenários de potência, a razão de verossimilhanças analítica sem censura, a reprodução de uma trajetória da v12 e a reconciliação dos arquivos. A campanha não cobre censura superior, dados não gaussianos, múltiplos níveis hierárquicos ou hipóteses positivas arbitrárias.
