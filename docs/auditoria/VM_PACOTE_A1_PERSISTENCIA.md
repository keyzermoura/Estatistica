# VM-A.4.3 — Pacote A.1 — controlador de persistência

Baseline: 7a9de9e185ca094f288a141c8eff316c49b16136. Escopo: revisão em memória, revisão confirmada, fila única de gravação, propagação de erros, flush e modo explícito de testes em memória. A revisão é local à sessão, não um controle de concorrência entre abas.

A gravação IndexedDB confirmada avança apenas a revisão capturada; mudanças durante a gravação exigem novo snapshot. Falhas mantêm revisão pendente e rejeitam flush. Chamadas automáticas capturam erros para evitar rejeições não tratadas. Transações SQLite não agendam gravação intermediária.

Testes adicionados: confirmação, concorrência de chamadas e alteração durante gravação, falha e retry. Execução CI pendente; não constituem evidência de aprovação. Testes reais de IndexedDB, estado de UI e operações críticas ainda necessários. Aprovação/assinatura, exclusão prematura no reset, restauração, concorrência entre abas e migração segura permanecem fora desta entrega (A.2–A.5). Não autoriza merge ou liberação institucional.

## A.1.2 — revisão complementar
Inicialização compartilhada por promessa, banco candidato publicado somente após gravação inicial confirmada, retry após falha e contadores encapsulados. Cinco testes adicionais de integração SQLite com adaptador idb-keyval simulado: concorrência, falha inicial, arquivo inválido, snapshot/rollback e modo memória. Não equivalem a teste em navegador com IndexedDB real. CI pendente. Restauração/reset e concorrência entre abas continuam fora do escopo.

## A.1.4 — qualificação em navegador
CI anterior 48860138305 concluída com sucesso. Adicionado teste composto A1-E2E-01 a 09 em Chromium com SQLite/WASM e IndexedDB reais, página isolada, comparação de bytes, reload, reabertura no mesmo contexto, rollback e falha injetada em put com retry. Não simula encerramento completo do processo do navegador nem comprova concorrência entre abas. A1-E2E-10 (indicador visual) permanece pendente. Workflow dedicado sem retries e com relatório. Execução ainda não verificada.

## A.1.4.1 — diagnóstico CI
Execução 48860875925 falhou no TypeScript (TS2304, TS2307, TS2339, TS2584): o projeto node inclui e2e, que agora referencia módulo browser, mas não declarava DOM nem vite/client. Ajustado tsconfig.node.json para incluir DOM, DOM.Iterable, node e vite/client. Job Chromium da execução 48860874706 passou, incluindo publicação de artefato; status global ainda em andamento na consulta. Nova CI necessária. Nenhuma mudança de lógica de produção nesta correção. E2E-04 parcial e E2E-10 pendente.

## A.1.4.2–5 — complementação
Baseline 9e8e6fe7: CI 48861112961 e Chromium 48861112954 concluídos com sucesso. Adicionados testes separados E2E-04 (perfil persistente temporário, fechamento completo e nova instância Chromium) e E2E-10 (indicador Shell após falha injetada e recuperação). O teste composto original permanece; individualização dos demais cenários ainda pendente. Nova execução necessária. Nenhuma alteração em código de produção.

## A.1.5 — parecer preliminar e rastreabilidade
Baseline e5430c935690200c9f2d46918730f40bb07e6df9: CI 48862562205 (36 arquivos, 322 testes Vitest aprovados, typecheck e build aprovados); Chromium 48862561617 (3 testes aprovados, sem retries). Parecer favorável com ressalvas, sem autorização de merge. Nesta revisão, individualizados os dez casos E2E; reforçados E2E-06 com alteração durante put e E2E-09 com comparação de bytes persistidos. Nova CI obrigatória antes do parecer definitivo. Escopo Chromium desktop, encerramento normal, falha injetada; não cobre crash abrupto, múltiplas abas, operações críticas ou recuperação de backup. Gate VM-A bloqueado.

## A.1.6 — Parecer técnico VM-PA-A1-001
Data: 2026-12-11. Baseline avaliada: 4ba0552be6754fc24f58774e7ea2dabe1bdcb98a.
CI 48863150367, job 150259225436: 36 arquivos e 322 testes Vitest aprovados. Qualificação 48863150338, job 150259226073: 10/10 casos E2E-01 a E2E-10 aprovados individualmente, sem retries, Chromium, duração total 6,6 s.
Parecer: favorável à aceitação técnica do controlador no escopo ensaiado, com ressalvas. Não equivale à validação institucional nem autoriza merge. Limitações: falhas abruptas, múltiplas abas, operações críticas, restauração/reset e outros navegadores não qualificados. Risco adicional a verificar: sql.js export pode reinicializar pragmas de conexão, incluindo foreign_keys; requer teste de regressão e tratamento antes de liberar integridade referencial. A.1 não deve ser declarado definitivamente encerrado quanto a esse risco sem evidência. Gate VM-A bloqueado. A.2 requer autorização específica.

## A.1.7 — reprodução controlada
Adicionados cinco testes A1-FK-01 a 05 com sql.js real e adaptador IndexedDB simulado. Nesta revisão não se altera db.ts: a finalidade é obter evidência de reprodução na baseline existente antes da correção. Verificam PRAGMA após inicialização, flush, exportação pública, rejeição de órfão e ciclos repetidos. Execução pendente; eventual falha é esperada como hipótese, não confirmada. Gate bloqueado.

## A.1.8 — resultado complementar e parecer de encerramento
Baseline ensaiada: 9ef1f47434ea975ee6d51f52390441282b73fd9f. CI 48864359116 concluída com sucesso: 36 arquivos, 327 testes aprovados, incluindo A1-FK-01 a 05. Chromium 48864359191 concluído com sucesso: 10 testes aprovados. Risco VM-A1-NC-005 não reproduzido nas condições ensaiadas (sql.js real, armazenamento simulado nos testes FK). Não se justifica alteração de produção com base apenas nessa hipótese. Manter testes de regressão. Parecer técnico favorável ao encerramento do escopo A.1 na baseline ensaiada, sujeito à aprovação do responsável e sem autorização de merge. Não constitui validação institucional. Operações críticas, concorrência entre abas, restauração/reset, interrupção abrupta e qualificação integrada permanecem pendentes. Gate VM-A bloqueado. A.2 requer autorização específica. Este registro é exclusivamente documental.
