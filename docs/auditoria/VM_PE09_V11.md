# PE-09 v11 · Precisão do bootstrap adaptativo

18/12/2026 · Qualificação experimental sob censura inferior. Sem mudança no cálculo oficial, no parecer ou na autorização de análise.

## Recomendação

Manter a triagem como ferramenta experimental. Entre os 24 desafios próximos do corte, oito tiveram decisão numérica e 16 permaneceram inconclusivos. A v10 sinalizava 22 casos de incerteza na verificação isolada. Sete desses 22 foram resolvidos, enquanto um dos dois antes classificados passou a inconclusivo com os novos sorteios e o ajuste simultâneo. A comparação reflete as duas mudanças. O ganho não autoriza substituir a revisão técnica.

Nos 168 casos, foram geradas 86.832 reamostragens, com 86.783 razões de verossimilhanças válidas e 49 falhas. Frente ao cenário hipotético de 1.999 sorteios para todos os casos (335.832), a economia foi de 74,14%. Esse percentual depende da seleção de casos. Não representa redução em relação a uma campanha fixa de 199 sorteios.

Próxima etapa proposta para revisão técnica. Avaliar em campanha independente um orçamento maior predefinido para casos próximos do corte, simular a taxa de erro do teste completo com mais estudos por desenho e estender a modelagem à hierarquia experimental. Não prolongar as trajetórias desta campanha sem redefinir o controle das verificações sucessivas.

## Como interpretar a triagem

A razão de verossimilhanças compara um ajuste livre com outro que fixa a variância candidata entre grupos. Simulamos sob a hipótese restrita, reestimando a média e a variância residual no estudo original e reaplicando o limite instrumental absoluto em todas as novas amostras. Cada reamostragem tem seus próprios efeitos de grupo, erros e posições censuradas. Contamos uma excedência quando a estatística simulada é maior ou igual à observada.

A probabilidade de interesse é a chance condicional de excedência sob esse modelo ajustado. A triagem avalia a precisão numérica da comparação dessa probabilidade com 5%. O intervalo de Monte Carlo não é um intervalo para a variância. Os 5% de erro Monte Carlo por candidato e os 5% do teste de hipótese têm interpretações diferentes.

| Situação | Ação experimental |
|---|---|
| Menos de 95% de reajustes válidos | Interromper e revisar a estabilidade numérica |
| Limite superior menor que 5% | Rejeitar a variância candidata |
| Limite inferior maior que 5% | Não rejeitar a candidata |
| Intervalo inclui 5% na primeira ou segunda etapa | Acumular novas reamostragens |
| Intervalo inclui 5% no limite de 1.999 | Registrar como inconclusivo |

Usamos três verificações predefinidas aos 199, 799 e 1.999 sorteios acumulados. Cada etapa usa um intervalo binomial exato de Clopper–Pearson com confiança de 1 − 0,05/3. A correção de Bonferroni limita em 5% a probabilidade de alguma exclusão incorreta da probabilidade verdadeira nas três verificações do mesmo candidato, sob sorteios independentes do modelo ajustado. Não protege comparações de múltiplos candidatos ou estudos. Não consultar em etapas intermediárias nem reiniciar até conseguir uma decisão.

As falhas permanecem no denominador. Para o limite inferior, nenhuma falha conta como excedência. Para o superior, todas contam. Não substituímos sorteios malsucedidos. A exigência de 95% de validade é uma regra de diagnóstico desta campanha. A não rejeição de zero não demonstra ausência de variabilidade entre grupos.

## Campanha pareada

[Trajetórias acumuladas](VM_PE09_ADAPTIVE_v11.csv) · [Resumo de precisão e custo](VM_PE09_PRECISION_v11.csv)

Acompanhamos os mesmos 36 estudos predefinidos da v10 sob quatro limites inferiores fixos, com censura alvo de 5%, 10%, 20% e 30%. São 4, 8 ou 16 grupos, tamanhos iguais de 20 ou alternados de 5 e 35, correlações 0 e 0,10 e três estudos por combinação. Usamos a variância verdadeira como candidata. As quatro taxas compartilham as leituras latentes. Cada limite tem seu próprio fluxo de bootstrap.

Também repetimos os 24 desafios da v10 com 30% de censura alvo e correlações 0, 0,01, 0,10 e 0,50. Esses estudos foram selecionados pela proximidade ao corte interpolado. Não estimam a frequência de inconclusivos em uso real. O primeiro lote de 199 sorteios sob 30% reutiliza as sementes da v10. A regra simultânea é mais conservadora do que um intervalo isolado de 95%.

| Painel | Alvo | Casos | Fim em 199 | Fim em 799 | Fim em 1.999 | Rejeição | Não rejeição | Inconclusivo |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Predefinido | 5% | 36 | 31 | 2 | 3 | 1 | 34 | 1 |
| Predefinido | 10% | 36 | 32 | 1 | 3 | 2 | 31 | 3 |
| Predefinido | 20% | 36 | 34 | 0 | 2 | 1 | 34 | 1 |
| Predefinido | 30% | 36 | 35 | 1 | 0 | 1 | 35 | 0 |
| Desafios | 30% | 24 | 1 | 4 | 19 | 4 | 4 | 16 |

Nenhum caso exigiu interrupção por excesso de falhas. As 230 etapas publicadas foram confrontadas com o cálculo TypeScript. As 60 primeiras etapas a 30% reproduziram estatística observada, sorteios válidos, excedências e taxa censurada da v10.

As colunas por etapa contam trajetórias encerradas naquele ponto. Na tabela de trajetórias, attempts, valid e exceed são acumulados. Para totalizar trabalho, considerar apenas a última linha de cada trajetória. A coluna realized resume a fração de leituras censuradas no bootstrap. A coluna actual descreve a amostra original. O número de estudos por desenho não permite estabelecer a cobertura científica dos intervalos ou comparar taxas de erro de tipo I.

## Verificação independente da regra

[Probabilidades de parada](VM_PE09_STOPPING_v11.csv) · Calculamos as regiões de decisão pelas caudas binomiais, sem reutilizar o cálculo dos limites do intervalo. Em seguida, propagamos apenas a massa de probabilidade ainda sem decisão por convolução com a distribuição binomial do novo lote.

| Tentativas | Rejeitar se excedências até | Não rejeitar a partir de | Faixa sem decisão |
|---:|---:|---:|---:|
| 199 | 2 | 19 | 3–18 |
| 799 | 25 | 56 | 26–55 |
| 1.999 | 76 | 125 | 77–124 |

Os limites dessa tabela pressupõem ausência de falhas. Com probabilidade verdadeira de excedência de 5%, em condições ideais a regra registra 96,79% de inconclusivos e usa em média 1.968,59 sorteios. A 4% e 6%, as probabilidades de permanecer inconclusivo são 61,81% e 63,13%. A 1% e 10%, o custo esperado cai para cerca de 391 e 429 sorteios. O cálculo mede apenas a incerteza da simulação, condicional ao estudo e ao modelo.

## Aplicação e reprodução

No painel de cobertura do plano físico, junto à matriz de elegibilidade, a seção **Simular precisão do bootstrap adaptativo** aceita totais acumulados de ajustes válidos e excedências. A interface recalcula os limites com a beta incompleta e impede contagens incompatíveis entre etapas. Alterar uma etapa descarta as posteriores. A simulação é voluntária, temporária e fica fora do JSON e do parecer. Ela não ajusta o modelo aos dados do estudo. O ajuste experimental permanece em Python.

Python 3.9.1, NumPy 1.26.4 e SciPy 1.13.1 com OPENBLAS_NUM_THREADS=1. Sementes-base 172619 para dados, 172620 para a reprodução do bootstrap a 30% e 172622 para os demais limites, com identificadores de cenário e estudo. Os arquivos de referência da v10 determinam os índices dos desafios.

~~~sh
python scripts/vm_pe09_v11.py
python scripts/vm_pe09_stopping_v11.py
python -m unittest discover -s scripts -p "test_vm*.py"
npm test
npm run build
npm run test:e2e -- --workers=1
~~~
