# AN-05 — C10: desenhos cruzados incompletos e desbalanceados

**Data:** 2026-12-01  
**Natureza:** fixtures sintéticas e comparação REML externa exploratória; não é teste de produção.

## Objetivo

Examinar três estruturas do cenário B (mesmas peças acompanhadas em vários dias), sem reutilizar as fórmulas por momentos derivadas para o desenho balanceado. O modelo exploratório inclui efeitos aleatórios Dia, Peça, Analista, Dia×Peça, Dia×Analista, Peça×Analista, Dia×Peça×Analista e erro residual.

Ambiente: Python 3.13.5; NumPy 2.3.5; pandas 2.2.3; SciPy 1.17.0; statsmodels 0.14.6; MixedLM por REML, otimizador lbfgs, máximo 2.000 iterações.

## Casos e resultados estruturais

| Caso | Estrutura | N | Células observadas | Réplicas por célula | Grafo Peça–Analista |
|---|---|---:|---:|---|---:|
| C10A | Quatro células Dia×Peça×Analista ausentes; demais completas | 468 | 156/160 | 3 em todas as observadas | 1 componente |
| C10B | Todas as 160 células presentes, replicações desiguais | 409 | 160/160 | 22 células com 1; 27 com 2; 111 com 3 | 1 componente |
| C10C | Dois blocos sem ligação entre conjuntos Peça–Analista | 240 | 80/160 | 3 em todas as observadas | 2 componentes |

Sementes: C10A 20261210; C10B 20261211; C10C 20261212. Variâncias geradoras (mm²) em todos os casos: D=0,30; P=0,40; A=0,20; D×P=0,15; D×A=0,10; P×A=0,25; D×P×A=0,30; erro=0,08.

## REML — resultados por componente

Valores em mm²; a ordem das colunas é A, D, D×A, D×P, D×P×A, P, P×A, residual.

| Caso | A | D | D×A | D×P | D×P×A | P | P×A | Residual | Convergência/avisos |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|
| C10A | 0,149735 | 0,370340 | 0,081762 | 0,079599 | 0,324751 | 0,465670 | 0,441111 | 0,079429 | Convergiu, sem avisos |
| C10B | 0,040091 | 0,091473 | 0,203603 | 0,247921 | 0,359006 | 0,920094 | 0,102776 | 0,072607 | Convergiu, sem avisos |
| C10C | 0,000000058 | 0,229930 | 0,143308 | 0,121348 | 0,248478 | 0,106092 | 0,330518 | 0,075863 | Convergiu com aviso de fronteira |

## Interpretação e limites

1. **C10A:** a ausência de quatro células não impediu o ajuste REML nesta realização; a incidência Peça–Analista permaneceu conectada. Isso não demonstra que qualquer padrão de célula ausente seja estimável nem valida IC ou testes.
2. **C10B:** o ajuste convergiu apesar de células com uma única observação. Uma célula isolada com uma réplica não fornece estimativa local de erro puro; a separação residual/interação depende do conjunto do desenho e do modelo. A convergência não é critério suficiente para liberar a análise.
3. **C10C:** o grafo Peça–Analista tem duas componentes. O REML convergiu numericamente, mas estimou Analista praticamente na fronteira zero e emitiu aviso. Portanto, não se deve classificar o caso como plenamente válido só porque `converged=true`. Contrastes entre blocos não são sustentados pelo cruzamento observado; a interpretação precisa ser restrita e a elegibilidade deve considerar a matriz completa do modelo, não apenas a conectividade.
4. Os valores estimados variam consideravelmente em relação às variâncias geradoras em algumas componentes. Cada cenário tem apenas uma realização sintética; não é uma avaliação de viés, cobertura, poder ou estabilidade.
5. Nenhum IC, teste de hipótese, Satterthwaite, Kenward–Roger, bootstrap, estrutura de covariância serial, análise de sensibilidade ou implementação TypeScript foi validado.
6. Os CSVs são gerados pelo script versionado `an05_c10_unbalanced_reml.py`; não são dados laboratoriais.

## Encaminhamento

- Não usar estimadores por momentos balanceados nos casos C10A–C10C.
- O futuro diagnóstico deve separar: (a) validade dos identificadores e réplicas; (b) balanceamento; (c) conectividade por fatores relevantes; (d) posto/estimabilidade da parametrização; (e) convergência, fronteiras e condicionamento do ajuste.
- Convergência do otimizador não equivale a identificabilidade nem a validade metrológica.
- C10C deve ser tratado como caso de alerta/bloqueio de contrastes que cruzam componentes, não como prova de que todos os componentes de variância são matematicamente não estimáveis.
- AN-05 e D05 permanecem abertos. Nenhuma alteração do motor de produção foi realizada.
