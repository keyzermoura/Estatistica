# ValidaMétodo V1.0 — Roadmap oficial acelerado
Aprovado pelo responsável em 12/12/2026. Execução técnica autorizada em branches isoladas, commits, PRs, testes, documentação e correções dentro do escopo. Sem merge na main; mudanças científicas, escopo e liberação institucional exigem aprovação. LIMS em standby.
## Macroentregas
| ID | Escopo | Janela indicativa | Gate |
|---|---|---|---|
| ME-01 | A2 operações críticas e exportações | S1 | NC críticas tratadas, UI e auditoria qualificadas |
| ME-02 | A3/A4 concorrência, backup, restauração | S1–2 | Sem perda/sobrescrita nos cenários qualificados |
| ME-03 | A5 integração PRs e AN-05 | S2–3 | Baseline única, VM-A aprovado |
| ME-04 | VM-B motor estatístico | S1–5 | Referências independentes, tolerâncias justificadas |
| ME-05 | VM-C funcional | S3–6 | Fluxos completos e rastreabilidade |
| ME-06 | VM-D metrologia | S3–6 | Mensurando, delineamento, incerteza e decisão |
| ME-07 | VM-E integração | S6–7 | RC, regressão, riscos residuais |
| ME-08 | VM-F viabilidade | S8 | Aceite formal e escopo de uso |
Prazo indicativo, não compromisso. F01 engenharia; F02 estatística; F03 funcional/metrologia; F04 qualidade/documentação. Preparação independente permitida; aceite integrado exige baseline comum. Nenhuma NC crítica aberta para liberação. Relatórios por macroentrega, commits granulares. Não alterar critérios científicos aprovados. Evidência deve registrar SHA, ambiente, dados, resultados e limitações. 
## Baseline inicial
d687ea170cbe70452c426f963087fa7a0738a66e; PR20. ME-01 em execução; ME-04 e ME-05/06 preparação autorizada. Gates G1 infraestrutura, G2 estatística, G3 funcional, G4 metrologia, G5 integração, G6 liberação. Todos pendentes de aceite integral.
