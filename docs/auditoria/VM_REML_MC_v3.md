# PE-09 · Perdas pareadas e seleção pelo resultado

17/12/2026 · Campanha experimental v3 sobre [homologação #35](https://github.com/keyzermoura/Estatistica/pull/35) · [Dados completos](VM_REML_MC_v3.csv) · [Campanha anterior](VM_REML_MC_v2.md)

## Decisão para a revisão técnica

Uma coleta balanceada pode produzir intervalos com cobertura inadequada. Quando há resultados ausentes, conferir registros originais, ordem das réplicas, motivo de cada exclusão e possíveis relações com valor, limite instrumental ou repetição do ensaio. A ausência de perda de posto não demonstra aleatoriedade. O alerta na tela e no JSON é informativo. Permanecem vigentes os bloqueios de coleta incompleta e de desvios não resolvidos. A campanha não aprova exclusões, imputação, novos critérios ou uso institucional.

## Comparação controlada

Em cada uma das três configurações foram geradas 5.000 bases de 144 linhas. Cada base forneceu quatro análises pareadas, totalizando 60.000 ajustes espectrais. Os três mecanismos de perda retêm 72 linhas, uma por par de réplicas da mesma origem na mesma célula. O sorteio é independente dos valores dentro do par. Os outros dois mecanismos descartam o maior ou o menor valor, respectivamente. São extremos sintéticos para teste de sensibilidade. A taxa isolada não revela qual mecanismo ocorreu.

Viés é a média da estimativa menos o valor verdadeiro da população antes das perdas. As colunas de cobertura mostram a frequência de intervalos que incluíram esse valor. H representa variância adicional independente entre corpos de prova.

| Desenho | Condição | Viés média | Cobertura média | Viés var. grupo | Cobertura grupo | Viés var. residual | Cobertura residual |
|---|---|---:|---:|---:|---:|---:|---:|
| Cruzado | Completo | -0,0010 | 94,86% | -0,0026 | 97,62% | -0,0006 | 95,40% |
| Cruzado | Sorteio | -0,0015 | 95,06% | 0,0022 | 98,48% | 0,0005 | 95,10% |
| Cruzado | Perde maior | -0,5645 | 61,04% | -0,0023 | 98,30% | -0,3187 | 57,36% |
| Cruzado | Perde menor | 0,5626 | 61,24% | -0,0028 | 98,22% | -0,3170 | 57,82% |
| Aninhado | Completo | 0,0013 | 94,78% | -0,0003 | 98,52% | 0,0037 | 94,84% |
| Aninhado | Sorteio | 0,0024 | 94,98% | -0,0012 | 98,96% | 0,0021 | 95,10% |
| Aninhado | Perde maior | -0,5644 | 34,56% | 0,0010 | 99,10% | -0,3145 | 70,52% |
| Aninhado | Perde menor | 0,5669 | 34,46% | -0,0009 | 98,92% | -0,3193 | 69,20% |
| Aninhado + H | Completo | 0,0016 | 94,98% | 0,0052 | 98,74% | 0,0083 | 94,72% |
| Aninhado + H | Sorteio | -0,0008 | 95,14% | 0,0071 | 99,30% | 0,0053 | 95,06% |
| Aninhado + H | Perde maior | -0,7977 | 14,02% | 0,0078 | 99,26% | -0,6318 | 68,50% |
| Aninhado + H | Perde menor | 0,8009 | 13,40% | 0,0035 | 99,24% | -0,6304 | 69,30% |

Com perda do maior valor, a diferença de cobertura da média frente ao sorteio foi de −34,02 pontos percentuais no cruzado, −60,42 no aninhado e −81,12 no aninhado com H. Os erros-padrão de Monte Carlo das diferenças pareadas foram 0,74, 0,75 e 0,61 ponto percentual, respectivamente. A variância de grupo teve viés absoluto abaixo de 0,01 nesta configuração. Em cada par, o mesmo efeito de grupo desloca as duas réplicas, portanto a seleção por ordem atua diretamente nos resíduos. Não extrapolar para perda de origens inteiras, estudada na v2.

## Modelo e intervalos

- Média fixa por lote, analista e dia igual a 50 + 2a − d + 3l, com índices iniciados em zero. Efeito normal independente de grupo com variância 1. Erro normal independente com variância 1 ou 2 quando se soma H. O alvo da média é a média das células fixas com pesos iguais.
- Cruzado com dois lotes, três analistas, dois dias e seis peças por lote. Aninhado com dois lotes, três analistas, três dias e quatro origens por combinação lote e analista. Duas réplicas por condição. A variância residual aninhada agrega variação instrumental e heterogeneidade individual.
- Para a média, calcular as médias dos grupos, centrar dentro dos estratos (lote ou lote × analista) e usar o quadrado médio entre grupos dentro de estrato dividido pelo número de grupos como variância estimada da média. Intervalo t bilateral de 95% com 10 ou 18 graus de liberdade. O balanceamento e a normalidade sustentam o pivô na base completa e no sorteio.
- Componentes pelo REML espectral restrito a variâncias não negativas da v2. Intervalo residual por qui-quadrado de 95%, razão por F e grupo por projeção conservadora de região simultânea de Bonferroni. Para as perdas, os graus residuais são 50 e 36. A seleção pelo resultado quebra as hipóteses dos pivôs. A cobertura é medida contra a população original.
- Se os erros independentes têm desvio padrão σ, o mínimo e o máximo de duas normais têm médias −σ/√π e +σ/√π e variância σ²(1−1/π). Isso decorre da representação pela soma e pelo módulo da diferença. A redução teórica de 31,83% refere-se ao erro selecionado. O ajuste restrito pode desviar na fronteira. A comparação numérica com essa referência é um diagnóstico de regressão, sem valor de critério regulatório.

## Reprodução e limites

Python 3.9.1, NumPy 1.26.4, SciPy 1.13.1, Node 24.21.0 e Windows. Dependências científicas usadas em diretório temporário isolado. Semente 20261217 mais indicador de desenho. A variante H reutiliza os mesmos efeitos e erros básicos do aninhado. Repetições são pareadas dentro de cada desenho.

```text
python scripts/vm_reml_mc_v3.py
python -m unittest discover -s scripts -p "test_vm_reml_mc*.py"
npm test
npm run build
npm run test:e2e -- --workers=1 --reporter=list
```

O [gerador](../../scripts/vm_reml_mc_v3.py) verifica os cinco primeiros ajustes por condição no motor experimental TypeScript, totalizando 60 confrontos com tolerância absoluta 10⁻⁶ mais 10⁻⁵ vezes o módulo da referência. Maior diferença absoluta observada de 1,277 × 10⁻⁷. Os [testes](../../scripts/test_vm_reml_mc_v3.py) conferem as referências analíticas, cobertura dos controles e repetição do CSV. As diferenças delta são relativas ao sorteio. Campos vazios de delta indicam o controle ou a base completa. O erro-padrão pareado usa o desvio das diferenças dividido pela raiz de 5.000. A faixa de cinco erros-padrão é um controle numérico exploratório. Não constitui limite de aceitação científica.

A repetição local gerou o mesmo arquivo em bytes. SHA-256 com finais de linha LF `4367c7575f98f6dd8a9eef2ecec67b9cf647987e3b263a59a0450dd2c8d34013`.

A campanha não identifica o mecanismo de perda de dados reais. Permanecem fora do escopo taxas diferentes de 50%, censura por limite instrumental, dependência entre réplicas e generalização a outros modelos. A próxima comparação proposta usa várias taxas fixas e seleção parcial por limiar com os mesmos dados de origem.

Verificação local da versão candidata. Passaram 9 testes Python das campanhas REML, 545 testes unitários e os 34 testes Chromium. O build terminou com aviso de pacote acima de 900 kB. Testes de tela e JSON conferiram o aviso sobre seleção. G3 e G4 seguem sem aceite.
