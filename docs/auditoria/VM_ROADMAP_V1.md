# ValidaMétodo V1.0 — Roadmap oficial acelerado
Aprovado pelo responsável em 12/12/2026. Execução técnica autorizada em branches isoladas, commits, PRs, testes, documentação e correções dentro do escopo. Sem merge na main; mudanças científicas, escopo e liberação institucional exigem aprovação. LIMS em standby.

## Macroentregas

| ID | Escopo | Janela indicativa | Gate |
|---|---|---|---|
| ME-01 | A2 operações críticas e exportações | S1 | NC críticas tratadas, UI e auditoria qualificadas |
| ME-02 | A3/A4 concorrência, backup, restauração | S1–2 | Sem perda/sobrescrita nos cenários qualificados |
| ME-03 | A5 integração PRs e AN-05 | S2–3 | Baseline única, VM-A aprovado |
| ME-04 | VM-B motor estatístico | S1–5 | Referências independentes, tolerâncias justificadas |
| ME-05 | [VM-C funcional](VM_CD_PLANEJAMENTO_EXPERIMENTAL_INTEGRADO.md) | S3–6 | Fluxos completos e rastreabilidade |
| ME-06 | [VM-D metrologia](VM_CD_PLANEJAMENTO_EXPERIMENTAL_INTEGRADO.md) | S3–6 | Mensurando, delineamento, incerteza e decisão |
| ME-07 | VM-E integração | S6–7 | RC, regressão, riscos residuais |
| ME-08 | VM-F viabilidade | S8 | Aceite formal e escopo de uso |

Prazo indicativo, não compromisso. F01 engenharia; F02 estatística; F03 funcional/metrologia; F04 qualidade/documentação. Preparação independente permitida; aceite integrado exige baseline comum. Nenhuma NC crítica aberta para liberação. Relatórios por macroentrega, commits granulares. Não alterar critérios científicos aprovados. Evidência deve registrar SHA, ambiente, dados, resultados e limitações.

## Baseline inicial

d687ea170cbe70452c426f963087fa7a0738a66e; PR20. ME-01 em execução; ME-04 e ME-05/06 preparação autorizada. Gates G1 infraestrutura, G2 estatística, G3 funcional, G4 metrologia, G5 integração, G6 liberação. Todos pendentes de aceite integral.

## VM-C/D — Planejamento Experimental Integrado

**14/12/2026 · Detalhamento para revisão de ME-05 e ME-06.** O [pacote PE-01 a PE-09](VM_CD_PLANEJAMENTO_EXPERIMENTAL_INTEGRADO.md) integra o fluxo funcional de G3 à rastreabilidade metrológica de G4. A [matriz](VM_CD_MATRIZ_PE.md) liga cada requisito à implementação, aos testes, aos achados B7 e às dependências de [VM-B](VM_B_PLANO_QUALIFICACAO.md).

| Itens | Situação em 14/12 | Próxima verificação |
|---|---|---|
| PE-01 a PE-03 | Sorteio, identidade e dimensionamento implementados no [PR #24](https://github.com/keyzermoura/Estatistica/pull/24), em revisão | Repetir na versão comum de ME-03 |
| PE-04 e PE-05 | O [PR #27](https://github.com/keyzermoura/Estatistica/pull/27) implementa o comparador de desenhos físicos. Simulação de recursos em proposta | Conferir T04 na versão comum e preparar T05 com premissas operacionais |
| PE-07 e PE-08 | [Dicionário VM-PE/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE04_07_INTERCAMBIO.md) e prévia com balanço, unidade e origem no PR #27 | Revalidar por perfil. Reconciliar o plano integral e os desvios em T08 |
| PE-06 e PE-09 | [Referências VM-CD-ref/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE06_09_REFERENCIAS.md) e comparação de contagens e IDs | Rever os modelos de ME-04, os contrastes e as tolerâncias antes de ampliar a inferência |

Manter as janelas e os critérios do plano aprovado. A execução de testes dos PRs #24 e #27 não concede aceite de G3 ou G4. O [plano de qualificação](VM_CD_PLANO_QUALIFICACAO.md) descreve os casos a verificar nos cinco perfis.
