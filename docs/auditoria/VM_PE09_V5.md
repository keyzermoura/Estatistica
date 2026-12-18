# PE-09 v5 · Concentração, censura inferior e suporte conjunto

18/12/2026 · Evidência sintética para revisão. Sem liberação científica ou mudança no cálculo oficial.

## Perdas de igual tamanho

[Resultados completos](VM_PE09_CONCENTRATION_v5.csv) · Viés da média simples remanescente em relação a 50.

| Perda | Dispersa | Analista | Dia | Lote | Perda no nível alvo |
|---|---:|---:|---:|---:|---:|
| 5% | +0,005 | −0,074 | −0,035 | −0,015 | 20% |
| 10% | +0,005 | −0,162 | −0,079 | −0,038 | 40% |
| 20% | +0,005 | −0,370 | −0,183 | −0,091 | 80% |
| 25% | +0,005 | −0,495 | −0,246 | −0,122 | 100% |
| 30% | +0,005 | −0,566 | −0,281 | −0,140 | 100% |

5.000 estudos pareados em 20 cenários. Cada estudo cruza quatro analistas, quatro dias e quatro lotes com duas peças por lote e cinco repetições (640 registros). Efeitos dos códigos 0 a 3 centrados em 1,5 e multiplicados por 1, 0,5 e 0,25 respectivamente. Intercepto por peça e erro independentes normais padrão. A mesma ordem aleatória define a dispersão e desempata dentro dos níveis retirados em ordem decrescente de código. A 30%, a perda alcança o segundo nível. O sinal e a magnitude dependem dos efeitos escolhidos. Não há hierarquia universal de risco nem avaliação REML nesta tabela.

## Censura inferior

[Resultados completos](VM_PE09_CENSORING_v5.csv) · 5.000 estudos por combinação de taxa alvo e correlação, 160 valores normais de média 50 e desvio 1, oito grupos de 20. Limite conhecido no quantil alvo. A taxa realizada varia. Cada valor abaixo do limite contribui com a probabilidade acumulada gaussiana. O ajuste estima média e desvio por perfil e bisseção. Só usar o marcador NaN do script para censura conhecida. Faltas sem causa registrada não entram nesse modelo.

| Alvo | Viés visíveis independentes | Ajustado | Viés visíveis com ρ = 0,5 | Ajustado |
|---|---:|---:|---:|---:|
| 5% | +0,108 | −0,001 | +0,101 | −0,007 |
| 10% | +0,194 | −0,001 | +0,186 | −0,008 |
| 20% | +0,349 | −0,001 | +0,339 | −0,009 |
| 25% | +0,423 | −0,002 | +0,413 | −0,010 |
| 30% | +0,495 | −0,002 | +0,485 | −0,010 |

50.000 ajustes. Em 50 comparações com otimização direta por Nelder–Mead, diferença máxima abaixo de 0,00001. Com correlação, o ajuste marginal ignora a dependência. A 30% o erro Monte Carlo do viés ajustado passa de 0,00118 a 0,00370. Faltam modelo misto censurado e avaliação de cobertura. Os CSV incluem RMSE e erro Monte Carlo do viés.

## Elegibilidade

O painel e o JSON mostram a maior fração sem resultado numérico único dentro de cada fator, incluindo empates. A matriz compara o posto conjunto das indicadoras de analista, dia e lote com a soma dos níveis menos dois. Acima de 32 níveis somados o cálculo conjunto exige revisão manual. A eliminação numérica usa tolerância absoluta de 1e-10.

Nas 256 máscaras do cubo 2 × 2 × 2, o posto coincidiu com a referência por determinantes inteiros. Oito máscaras preservaram os três postos por par e perderam posto conjunto. Por exemplo, com 100, 010 e 001 a soma dos três indicadores é constante. A verificação cobre efeitos principais aditivos. Interações, desenhos aninhados e precisão dos componentes de variância exigem revisão específica. Nenhuma taxa implica aceite automático.

## Reprodução

Python 3.9.1, NumPy 1.26.4 e SciPy 1.13.1, sementes 172609 e 172610. Duas execuções produziram CSV idênticos.

~~~sh
python scripts/vm_pe09_v5.py
python -m unittest discover -s scripts -p "test_vm*.py"
npm test
npm run build
npm run test:e2e -- --workers=1
~~~
