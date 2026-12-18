# VM-SEFI — Roadmap integrado
Autorização de execução: 18/12/2026. Estado: iniciado, sem aprovação científica.
Escopo: integração configurável de metodologia de verificação e validação de ensaios físicos com ValidaMétodo. Não publicar documentos institucionais originais nem dados laboratoriais.
## Macroentregas
| Pacote | Entrega | Dependência |
|---|---|---|
| 00 | Matriz de aderência | inventário e auditoria |
| A | Fundamentação científica | 00, revisão normativa |
| B | Planejamento PE-05/08 | A e VM-C/D |
| C | Qualificação do motor | A, B |
| D | Metrologia e decisão | A |
| E | Fluxo e UI/UX | A, B |
| F | Pilotos | B,C,D,E |
| G | Consolidação | F |
A, auditoria de código, planejamento e desenho UX podem avançar em paralelo. Regras definitivas dependem de revisão científica.
## Governança
Branches isoladas; PRs sem merge na main. G3/G4 pendentes. Não confundir testes de software, qualificação científica, validação do método e conformidade do produto. Aprovação institucional externa ao software.
Referências de trabalho: PR #25 e #27, cuja situação deve ser reconfirmada antes de cada decisão. Não duplicar implementações existentes. Branch documental derivada de main para evitar incorporar PRs ainda não aprovados.
