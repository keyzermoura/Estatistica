# A7 — Auditoria estática inicial
Base examinada: PR #27, aberto, SHA 28fc07151722a7e91a4b095e73a8eb6d6e4f0969; matriz PR #25. Não é auditoria integral nem execução do motor.
| ID | Evidência direta | Achado | Ação |
|---|---|---|---|
| A7-01 | src/stats/analysis.ts 97-130, blob 704bdca49fbb563ce6172bef6c54aca4054e5730 | expanded ou múltiplos dias/lotes retornam descriptiveOnly e not_evaluated; ANOVA, TOST, incerteza nulos | preservar proteção até qualificação por perfil |
| A7-02 | analysis.ts 132-151 | resolução de critérios específicos sobre globais | auditar fonte, versão, aprovação prévia e regra de IC |
| A7-03 | analysis.ts 157-181 | regressão linear, normalidade residual, homogeneidade, ANOVA um fator chamadas | confrontar implementações e fixtures, não presumir adequação |
| A7-04 | src/stats/sampleSize.ts 439-462, blob a755e210a88466768c398cf627514f5f58810df5 | sampleSizeRelativeSd usa EP relativo aproximado, explicitamente não IC | manter distinção; acrescentar objetivo de IC exato residual A5 |
| A7-05 | sampleSize.ts 523-610 | nestedDesignN estima largura por GL aproximados e componentes pressupostos | verificar cobertura, sem confundir material e medição; revisar caso uma origem por operador |
| A7-06 | PR25 matriz PE-06/09 e PR27 VM-CD-ref/1 | dez referências científicas externas não confrontadas com novo ajuste do aplicativo; X/N confrontam IDs e contagens | integrar fixtures com adaptador por estimando e SHA |
| A7-07 | PR27 PE-07 | prévia, unidade, identidade e SHA-256; bytes originais não armazenados; PE-08 incompleto | reconciliação integral e retenção externa |
P0: A7-01,05,06,07; P1: A7-02,03,04 (qualificação das saídas permanece P0 antes de uso). Busca de código por anova no índice default retornou vazio; não é evidência de ausência. Próximo: inventário de imports e módulos de precisão, AN-05 D05/C13, comparação executável com fixtures, revisão dos cálculos A2-A6 e segunda referência. Nenhum teste do motor executado nesta revisão. G3/G4 pendentes, sem merge.
