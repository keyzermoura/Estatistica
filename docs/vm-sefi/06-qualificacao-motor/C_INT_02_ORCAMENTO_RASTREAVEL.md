# C-INT-02 — Orçamento rastreável

Estado: contenção implementada, reconstrução pendente. CI #433 aprovado antes da contenção; novo CI pendente.

StepAnalysis.tsx, loadProfileModelBudget: a rotina anterior inferia calibração e referência de 2×resolução, alinhamento de 5×resolução, velocidade e temperatura de 2×resolução; usava resolução estimada e nReplicates padrão 3. A ação foi suspensa sem alterar os itens existentes no commit 591cd1c8b7f30c83a6941bf3a95de8ee7c1a6af6.

## Aceitação proposta
- Modelo lista fontes candidatas sem valores inventados; estados ausente, informado, justificado não aplicável.
- Certificado, unidade, valor, fator k, distribuição, divisor, sensibilidade, GL e origem rastreáveis.
- Resultado individual ou média independente explícitos; GL do estudo; componentes hierárquicos não divididos automaticamente por raiz de n.
- Verificar sobreposição de fontes e componentes, correlações e correção de tendência.
- Bloquear aprovação e exportação definitiva de orçamento incompleto; permitir rascunho identificado.
- Auditar orçamentos históricos sem modificar registros automaticamente.
- Testar UI, persistência, exportação, bloqueio e referências independentes.

## Segurança
CI #431 identificou cross-spawn crítica, dompurify alta, semver moderada, minimatch baixa. Correções disponíveis segundo npm audit. Não houve atualização nesta etapa. Gerar lockfile com npm em ambiente isolado, revisar diff, repetir npm ci, audit, typecheck, referências, testes e build; distinguir dependências de produção. Não usar audit fix --force.

G3/G4 pendentes; main e MET original preservados.
