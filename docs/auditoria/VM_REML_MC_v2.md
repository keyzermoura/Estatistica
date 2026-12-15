# Monte Carlo v2 · Perdas estruturadas e precisão

[Dados dos 54 cenários](VM_REML_MC_v2.csv) · [Modelo experimental](VM_REML_EXPERIMENTAL.md) · [Intervalos da campanha v1](VM_REML_MC_v1.md)

## Parecer experimental

A contagem de resultados remanescentes não basta para avaliar a precisão. Nos exemplos abaixo, o mesmo total de 72 linhas preserva conjuntos diferentes de origens. A largura mediana do intervalo de variância de grupo aumenta 2,88 vezes no cruzado e 2,23 vezes no aninhado ao retirar origens inteiras em vez de uma réplica por combinação. Os valores são fictícios, em unidades quadráticas. O desenho escolhido e o mecanismo de perda limitam a generalização.

| Desenho | Alteração a partir de 144 | n | RMSE do grupo | Largura mediana do grupo | Cobertura do grupo |
|---|---|---:|---:|---:|---:|
| Cruzado | Nenhuma | 144 | 0,523 | 3,353 | 97,3% |
| Cruzado | Uma réplica retirada | 72 | 0,547 | 3,642 | 98,3% |
| Cruzado | Metade das origens retirada por índice | 72 | 0,798 | 10,496 | 97,1% |
| Aninhado | Nenhuma | 144 | 0,414 | 2,282 | 97,5% |
| Aninhado | Uma réplica retirada | 72 | 0,468 | 2,824 | 99,0% |
| Aninhado | Metade das origens retirada por índice | 72 | 0,688 | 6,296 | 98,8% |

- Aumentar de 72 para 144 observações duplicando origens reduziu o RMSE do grupo de 0,739 para 0,523 no cruzado e de 0,683 para 0,414 no aninhado. Os desenhos por tamanho foram simulados separadamente.
- Remover as origens com maiores efeitos latentes no estudo de 144, sem heterogeneidade extra, produziu viés de −0,572 e −0,545, respectivamente, em relação à variância populacional original de 1. É um teste de seleção informativa deliberada. Essa ordenação latente não está disponível na rotina.
- No aninhado completo de 144, somar heterogeneidade independente de corpo com variância 1 elevou a variância residual verdadeira de 1 para 2. A média estimada passou de 0,9995 para 2,0043 e a largura mediana residual de 0,546 para 1,097. Não se consegue identificar separadamente erro instrumental e heterogeneidade do corpo com uma observação por corpo.
- Uma origem por estrato é absorvida pelas médias fixas. Isso ocorre também ao retirar metade das origens do aninhado de 72. Os 10 cenários sem separação dos componentes têm campos de estimação vazios. Eles não são falhas de otimização.
- Ao excluir um analista, dia ou lote perde-se o contraste com esse nível. Nos casos de confundimento, os níveis permanecem presentes, mas o grafo analista × dia é desconectado. A estimação das duas variâncias pode continuar possível. Revisar a pergunta científica separadamente da convergência.

## Protocolo

Três analistas, dois lotes, duas réplicas. Cruzado com dois dias, três ou seis peças por lote comuns a todos os analistas. Aninhado com três dias, duas ou quatro origens por analista e lote e corpos distintos. Efeito fixo 50 + 2 × analista − dia + lote, índices iniciados em zero. Intercepto normal por grupo com variância 1 e ruído normal independente de variância 1. No aninhado, repetir as mesmas realizações com e sem ruído adicional de corpo de variância 1. Quatro séries de 1.000 estudos-base por desenho e tamanho no total. As condições não são independentes. Semente de simulação [20261216, tamanho, indicador de aninhamento].

Em cada série, aplicar os padrões abaixo às mesmas observações de base.

| Código | Seleção |
|---|---|
| full | Todas as observações |
| day_removed, analyst_removed, lot_removed | Excluir o nível de índice zero do fator correspondente |
| one_replica | Manter a primeira réplica de cada combinação |
| half_origins | Manter a primeira metade das origens por estrato, arredondando para baixo no primeiro lote e para cima no segundo |
| high_origins_removed | Mesmo número de origens por estrato, mantendo os menores efeitos latentes e todas as respectivas medições |
| confounded | Cada analista aparece apenas no dia igual ao resto da divisão do seu índice pelo número de dias |
| one_origin | Uma origem por lote no cruzado ou por analista e lote no aninhado |

## Cálculo e controle

54 cenários × 1.000 repetições. Em 44 cenários o espectro projetado apresenta q autovalores nulos e p positivos iguais a k. Verificar essa condição antes de usar a solução REML fechada. Nos espaços positivo e nulo, calcular quadrados médios Mg e Me. A estimativa do grupo é max(0, (Mg − Me)/k). A residual é Me no interior e (p Mg + q Me)/(p + q) na fronteira. A rotina rejeita espectros positivos desiguais. Não estender a fórmula para perdas arbitrárias.

Cada linha do CSV informa tamanho, níveis observados, conectividade, posto residual por componente, fronteiras, viés, erro Monte Carlo do viés, RMSE, cobertura, conjuntos vazios e larguras mediana e percentil 90. Intervalos auxiliares da v1 invertidos em forma fechada. Residual e razão com nível nominal de 95%, grupo por projeção conservadora de Bonferroni. Conjuntos vazios contam como não cobertura e ficam fora das larguras. Intervalos sob seleção informativa não têm garantia nominal. As 1.000 repetições dão erro-padrão Monte Carlo aproximado de 0,69 ponto percentual para 95% de cobertura. Sem limite de aceitação ou decisão normativa.

As 44.000 estimativas são analíticas em Python. O módulo TypeScript do [PR #28 em 563e35c](https://github.com/keyzermoura/Estatistica/tree/563e35c775f1c2b35e8bb5fba45b23e0cb238e03) foi executado nas cinco primeiras repetições de cada cenário, com 220 comparações numéricas e 50 recusas previstas. Exigir GL e fronteira exatos e diferença absoluta até 1e−6 + 1e−5 × |referência| conforme v1. Maior diferença absoluta observada de aproximadamente 3,14 × 10⁻⁷. Não se mediu convergência iterativa em todas as repetições.

## Reprodução e limites

Executar na raiz com Node 24.24.0, Python 3.12.16, NumPy 2.3.5 e SciPy 1.17.0.

```sh
OPENBLAS_NUM_THREADS=1 python3 scripts/vm_reml_mc_v2.py > /tmp/VM_REML_MC_v2.csv
cmp docs/auditoria/VM_REML_MC_v2.csv /tmp/VM_REML_MC_v2.csv
OPENBLAS_NUM_THREADS=1 python3 scripts/test_vm_reml_mc_v2.py
npx vitest run src/stats/__tests__/reml-structured-loss.test.ts
```

A campanha e os testes Python são locais. O Vitest cobre as restrições estruturais em ambos os desenhos. Sem integração a laudos, revisão científica dos limites, estimativa geral de efeitos aleatórios simultâneos ou aceite de G3/G4.
