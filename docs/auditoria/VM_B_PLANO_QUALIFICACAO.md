# VM-B — Plano inicial de qualificação independente
Baseline inventariada: d687ea170cbe70452c426f963087fa7a0738a66e. Não constitui qualificação.
| Lote | Módulos observados | Referência independente proposta |
|---|---|---|
| B01 | descriptive, distributions, regression, anova | R stats / SciPy |
| B02 | mixedAnova, nested, gagerr, iso5725, variance | R lme4 / cálculos EMS independentes |
| B03 | bias, accuracyProfile, gageBiasLinearity, methodComparison | R / fórmulas independentes |
| B04 | uncertainty, monteCarlo, conformity | GUM e simulação independente |
| B05 | attribute, lodProbit, normality, outliers, postHoc | R / SciPy |
| B06 | design, designStructure, designRisk, sampleSize, splitPlotAncova, parâmetros | casos de referência e invariantes |
Cada lote: inventário de funções/estimandos, pressupostos, casos analíticos e adversos, referência versionada, tolerância justificada antes da comparação, teste reproduzível, evidência e revisão. Não usar implementação sob teste como oráculo. Incluir dados desbalanceados, ausentes, degenerados, efeitos fixos/aleatórios, ensaios destrutivos/não destrutivos e limites numéricos. Critérios científicos novos requerem aprovação. Inventário não exaustivo; nenhum cálculo qualificado neste documento.
