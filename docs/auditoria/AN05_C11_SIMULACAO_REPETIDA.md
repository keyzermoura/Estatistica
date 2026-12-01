# AN-05 — C11: simulação repetida dos desenhos cruzados incompletos

**Data:** 2026-12-01  
**Natureza:** estudo Monte Carlo externo e exploratório; não é validação do motor de produção.

## Objetivo e método

Ampliar C10 de uma realização por padrão para 50 realizações independentes por cenário, preservando a mesma estrutura de dados e o modelo aleatório cruzado Dia, Peça, Analista, Dia×Peça, Dia×Analista, Peça×Analista, Dia×Peça×Analista e erro residual.

- Cenários: C10A (quatro células Dia×Peça×Analista ausentes); C10B (160 células presentes com 1, 2 ou 3 réplicas); C10C (dois blocos Peça–Analista desconectados).
- Total: 150 ajustes REML; 147 convergiram e 3 não convergiram.
- Variâncias geradoras (mm²): Dia 0,30; Peça 0,40; Analista 0,20; Dia×Peça 0,15; Dia×Analista 0,10; Peça×Analista 0,25; Dia×Peça×Analista 0,30; residual 0,08.
- Sementes: `20261300 + índice_do_cenário×10000 + índice_da_replica` (índices de réplica iniciados em zero).
- Ambiente: Python 3.13.5; NumPy 2.3.5; pandas 2.2.3; SciPy 1.17.0; statsmodels 0.14.6; MixedLM REML; lbfgs; máximo 1.000 iterações.

## Convergência e avisos

| Cenário | Convergência | Aviso de fronteira/singularidade | Hessiana não definida positiva |
|---|---:|---:|---:|
| C10A | 50/50 | 20/50 | 4/50 |
| C10B | 50/50 | 10/50 | 2/50 |
| C10C | 47/50 | 22/50 | 10/50 |
| **Total** | **147/150** | **52/150** | **16/150** |

C10C teve falhas de convergência nas réplicas 25, 39 e 43. Nas três, o otimizador registrou falha de convergência/gradiente; também houve avisos de fronteira e, em duas, Hessiana não definida positiva. As contagens de avisos não são mutuamente exclusivas.

## Viés relativo das estimativas médias

Viés relativo = (média das estimativas convergentes − variância geradora) / variância geradora × 100. Valores positivos indicam superestimação. As médias de C10C usam 47 ajustes convergentes.

| Componente | C10A | C10B | C10C |
|---|---:|---:|---:|
| Dia | −17,9% | +5,7% | +21,3% |
| Peça | −11,3% | −13,8% | −7,3% |
| Analista | −12,5% | +18,5% | +45,9% |
| Dia×Peça | −3,6% | +11,1% | −2,9% |
| Dia×Analista | +0,2% | −7,7% | +6,2% |
| Peça×Analista | −1,0% | +0,7% | −13,0% |
| Dia×Peça×Analista | −1,2% | −0,4% | −6,6% |
| Residual | +0,8% | −1,0% | −2,5% |

As estimativas são variáveis entre realizações. Exemplo: desvio-padrão empírico do componente Analista foi 0,2084 mm² em C10A, 0,2114 mm² em C10B e 0,3404 mm² em C10C. No C10C, a média do componente Analista foi 0,2918 mm² para valor gerador 0,20 mm².

## Conclusões permitidas

1. A ausência esparsa de quatro células em C10A não impediu convergência nesta grade, mas houve avisos de fronteira em 40% das realizações.
2. C10B convergiu em todas as 50 realizações, mas 20% tiveram aviso de fronteira. Portanto, convergência sem falha não basta como critério de aceitação.
3. C10C apresentou 6% de falhas de convergência, 44% com aviso de fronteira/singularidade e 20% com aviso de Hessiana não definida positiva. As estimativas do componente Analista mostraram instabilidade e viés positivo relevante.
4. O desenho desconectado deve ser considerado estruturalmente crítico. Não se deve permitir interpretação de contrastes entre blocos; componentes de variância e contrastes precisam ser avaliados quanto à estimabilidade na parametrização efetiva.
5. Os padrões C10A/B/C não sustentam uma regra genérica “REML convergiu = análise liberada”. A decisão deve combinar estrutura, estimabilidade, convergência, fronteira, Hessiana e objetivo metrológico.

## Limitações

- 50 réplicas por cenário são evidência exploratória; a incerteza Monte Carlo ainda é material.
- Foi usado apenas um conjunto de variâncias geradoras e um tamanho/estrutura amostral por padrão.
- Não foram avaliadas cobertura de IC, tamanho/poder de testes, Satterthwaite, Kenward–Roger, bootstrap, sensibilidade a valores iniciais/otimizadores ou cenários com componentes verdadeiramente nulos.
- Não houve validação da implementação TypeScript nem integração à CI.
- Os resultados não definem limites numéricos universais de viés, taxa de fronteira ou convergência.
- Nenhum código de produção foi alterado. D05 e A-AN05-01 permanecem abertos.

## Artefatos

- Script reproduzível: [an05_c11_monte_carlo.py](./EVIDENCIAS/an05_c11_monte_carlo.py)
- Resumo: [AN05_C11_MONTE_CARLO_SUMMARY.json](./EVIDENCIAS/AN05_C11_MONTE_CARLO_SUMMARY.json)
- O script gera o CSV com o registro das 150 realizações no diretório informado por `--output-dir`; o CSV não foi anexado ao repositório nesta execução.
