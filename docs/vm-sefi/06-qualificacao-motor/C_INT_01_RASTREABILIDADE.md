# C-INT-01 — Auditoria de consumidores e critérios de integração

Estado: parcial; não constitui qualificação científica. PR #39, sem merge.

## Evidências
- CI #423 (50706793618), commit 2d108f59886220ff472199eb0d6715048719b542: sucesso.
- CI #427 (50706935158), commit 73530a41b887536333715e2480ff7b3e65c163b0: sucesso.
- src/stats/parameters/uncertainty.ts: linhas 16–55, orçamento recebido de context.uncertaintyItems; bloqueio do veredito por dofComplete.
- src/stats/parameters/dimensional.ts: linhas 1804–1806, orçamento recebido de context.uncertaintyItems; bloqueio por dofComplete na linha 1854.
- src/stats/analysis.ts: linhas 222–249, orçamento recebido de options.uncertaintyItems e encaminhado ao contexto.
- Busca por typeAFromPrecision e computeTopDownUncertainty retornou zero resultados; busca disponível cobre apenas branch padrão, portanto não comprova ausência de consumidores na branch corretiva.

## Critérios de aceitação pendentes
| ID | Critério | Evidência requerida |
|---|---|---|
| INT01 | Inventariar produtores e consumidores na branch corretiva | busca local completa com SHA e linhas |
| INT02 | Mensurando individual ou média independente explícito | teste de ponta a ponta e persistência |
| INT03 | GL provenientes do estudo, sem inferência automática por n | teste de origem e exportação |
| INT04 | Orçamento provisório não aprova método | testes UI, relatório e veredito |
| INT05 | %EV como variação do estudo nos fluxos cruzado, aninhado e misto | referências independentes, regressão e revisão de critérios históricos |
| INT06 | Pares reconciliados por identificadores e referência rastreável | testes de permutação, duplicidade, ausência e certificado |
| INT07 | Modelos correlacionados e hierárquicos não tratados como média independente | bloqueio ou modelo qualificado |

Não substituir automaticamente fontes cadastradas por estimativas de precisão: risco de alterar mensurando ou dupla contagem. A API explícita permanece disponível, mas sua adoção operacional não foi demonstrada. G3/G4 pendentes. MET original preservado. Auditoria de dependências pendente.
