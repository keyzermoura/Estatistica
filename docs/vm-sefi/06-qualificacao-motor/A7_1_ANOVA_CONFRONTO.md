# A7.1 — Confronto ANOVA
Base: src/stats/anova.ts no SHA 28fc07151722a7e91a4b095e73a8eb6d6e4f0969 (PR27). Inspeção estática; resultados da lógica atual reproduzidos aritmeticamente, não execução TypeScript.
Fixture A2: P1 A1=(5,7), A2=(9,11); P2 A1=(10,12), A2=(8,10); P3 A1=(9,11), A2=(13,15). QM P,A,PA,E=16,12,12,2; GL=2,1,2,6. Componentes por momentos 1,0,5,2, compatíveis com fórmulas do código balanceado.
| Efeito | F lógica atual | p referência SciPy | F ambos aleatórios | p referência SciPy |
|---|---:|---:|---:|---:|
| P | 8 | 0.0202854996243426 | 1.33333333333333 | 0.428571428571429 |
| A | 6 | 0.0498252627805768 | 1 | 0.422649730810374 |
| PA | 6 | 0.037037037037037 | 6 | 0.037037037037037 |
Reproduzir: scipy.stats.f.sf(F,df1,df2), denominador GL=6 na lógica atual; GL=2 para P/A aleatórios. A interação usa GL=6 em ambos. Não usar significância para eliminar componentes.
A7.1-01 P0: explicitar efeitos fixos/aleatórios e denominadores; teste regressivo com fixture.
A7.1-02 P0: anovaTwoWay calcula SQ aproximadas em células incompletas usando n mínimo e GL residual incompatível com soma de resíduos dentro das células; bloquear inferência não suportada. Exigir teste de célula ausente e desbalanceamento.
A7.1-03 P1: sem GL residual, interpretação final pode dizer que não há efeitos significativos; substituir por não avaliável.
A7.1-04 P1: registrar componentes brutos e truncados separadamente; não confundir momentos com REML.
Aceite proposto: comparar SQ, GL, QM, componentes, F e p por modelo explicitamente selecionado; não avaliável em desenho sem suporte; tolerâncias previamente aprovadas. Nenhuma alteração de motor, nenhum teste TypeScript executado, nenhuma aprovação G3/G4. Rastrear AN-05 D05/C13 antes de declarar resolução. Sem merge.