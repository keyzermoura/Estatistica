# VM-A.4.3 — Pacote A.1 — controlador de persistência

Baseline: 7a9de9e185ca094f288a141c8eff316c49b16136. Escopo: revisão em memória, revisão confirmada, fila única de gravação, propagação de erros, flush e modo explícito de testes em memória. A revisão é local à sessão, não um controle de concorrência entre abas.

A gravação IndexedDB confirmada avança apenas a revisão capturada; mudanças durante a gravação exigem novo snapshot. Falhas mantêm revisão pendente e rejeitam flush. Chamadas automáticas capturam erros para evitar rejeições não tratadas. Transações SQLite não agendam gravação intermediária.

Testes adicionados: confirmação, concorrência de chamadas e alteração durante gravação, falha e retry. Execução CI pendente; não constituem evidência de aprovação. Testes reais de IndexedDB, estado de UI e operações críticas ainda necessários. Aprovação/assinatura, exclusão prematura no reset, restauração, concorrência entre abas e migração segura permanecem fora desta entrega (A.2–A.5). Não autoriza merge ou liberação institucional.
