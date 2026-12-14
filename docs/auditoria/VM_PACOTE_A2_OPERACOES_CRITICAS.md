# Pacote A.2 — Operações críticas
## Autorização e baseline
A.1 aprovado pelo responsável em 2026-12-11; A.2 autorizado integralmente em branch isolada, sem merge na main. Base cd215a7422553edc7940588ca0e6fbf6af04d96a.
## Inventário inicial A.2.1
Dashboard: saveMethod, deleteValidation; StepMethod: saveMethod; StepParameters: saveParameters; StepDesign: saveDesign; StepCollection: replaceMeasurements; StepAnalysis: replaceUncertainty, clearAnalyses, saveAnalysis; StepReport: saveReport, signReport; StepAudit: approveValidation, newVersion, createVersionSnapshot; Settings: exportSqlite. Busca estática em src/pages; não comprova cobertura de callbacks indiretos ou demais módulos.
## Requisitos
RT-A2-001 atomicidade; 002 confirmação persistente; 003 sem falsa confirmação; 004 sem duplicação; 005 auditoria consistente; 006 recuperação; 007 bloqueio de dependências; 008 preservação; 009 rejeição de modo memória; 010 rastreabilidade.
## Contrato proposto
Controlador serializa operações críticas por instância. Pré-flush antes de mutação; transação síncrona abrangente; flush após commit; falha após commit implica estado pendente, não rollback fictício. Retry deve repetir apenas persistência, nunca mutação. Bloquear novas operações críticas enquanto pendente. Modo memória não pode confirmar. Integração com UI e bloqueio de mutações ordinárias durante pendência ainda necessários; concorrência entre abas é A.3.
## Testes iniciais
A2-T01 confirmação somente após flush; T02 falha prévia não executa mutação; T03 falha pós-commit bloqueia nova operação; T04 retry não repete mutação; T05 rejeita modo memória; T06 concorrência local; T07 rollback transacional. Pendentes de implementação e execução.

## A.2.2 — núcleo inicial
Implementado CriticalOperations com adaptador injetável, estados idle/running/pending, pré e pós-flush, rejeição concorrente e recuperação sem replay. Sete testes unitários; T07 verifica propagação de falha, não rollback SQLite real (pendente integração). Ainda não conectado ao banco ou UI; bloqueio de mutações comuns e recuperação de interface pendentes. CI habilitada para PR empilhado sobre A.1. Nenhuma liberação.

## A.2.3 — primeira integração
CI 48871106333 falhou no typecheck TS2554 (Error options); substituído por Object.assign preservando cause. Instância compartilhada criticalDatabase conecta flush/status/transaction reais. StepAudit aprovação, nova versão e snapshot; StepReport gravação e assinatura aguardam confirmação. Transação externa abrange newVersion. Recuperação pela UI, bloqueio de mutações comuns, testes SQLite reais e revisão de demais chamadas ainda pendentes. Não liberar uso; nova CI necessária.

## A.2.4 — dados experimentais
CI 48872381473 aprovada: 37 arquivos, 334 testes. NC-004 resolvida. Integração de StepMethod, StepParameters, StepDesign, StepCollection e StepAnalysis: persistência confirmada antes de sucesso e avanço; atualização de status na mesma transação. Congelamento prepara hashes antes de excluir análises e grava conjunto em transação única. NC-005: risco de substituição parcial de análises, correção implementada, eficácia pendente. Testes reais de rollback, recuperação UI, proteção de mutações comuns, Dashboard e demais chamadas pendentes. Nova CI necessária.

## A.2.5 — Dashboard e integração real
CI 48872746689: 37 arquivos, 334 testes aprovados. Dashboard protege criação por template, método existente, novo método+estudo, duplicação e exclusão. NC-006/007 corrigidas em código, eficácia pendente. A2-DB-01/02 usam SQLite real e armazenamento simulado para rollback e recuperação sem replay. Indicador global, bloqueio de mutações ordinárias, revisão de exportações e demais caminhos ainda pendentes. Nova CI necessária.

## A.2.6 — bloqueio e recuperação
CI 48873206675: 336 testes aprovados, incluindo A2-DB-01/02. Implementados observadores de estado, guarda de mutação em run/transaction/import/reset, autorização síncrona restrita à transação crítica e aviso global com recuperação sem replay. A guarda é local à instância; não resolve concorrência entre abas, operações de restore/reset já iniciadas ou acesso direto ao objeto SQLite. Revisão de atualização da interface após recuperação, testes específicos e CI pendentes.

## A.2.7 — qualificação da guarda (bloco 1)
CI 48995651757: 336 testes aprovados. Adicionados A2-DB-03 a 08 usando controlador compartilhado, SQLite real e armazenamento simulado: bloqueio durante execução/pendência, import/reset, liberação e nova falha. Execução pendente. Testes E2E e específicos de operações institucionais permanecem pendentes; não constitui aceite final.

## A.2.7.2 — navegador, bloco inicial
CI 48996261252 aprovada: 37 arquivos, 342 testes, incluindo DB-03 a 08. Adicionados E2E-01/02/07 em Chromium com IndexedDB real e falha injetada em put, tabela de prova e recuperação pela interface. Workflow A2 executa também regressão A1 sem retries. Execução pendente. E2E-03 a 06 exigem fixtures institucionais e continuam pendentes; tabela de prova não qualifica aprovação, assinatura ou versionamento reais.

## A.2.7.3 — operações de domínio
CI 48997605951: 342 testes; 48997606368: 13 Chromium (10 A1, 3 A2), aprovados. Adicionados quatro testes de domínio E2E-03 a 06 com fixture sintética e repositório real, falha de put e rollback de análise. Não exercitam botões de aprovação/assinatura/versionamento; não comprovam ausência de toast prematuro nem qualificação estatística. Execução pendente.

## A.2.7.4 — auditoria de completude, bloco 1
Baseline 5fe2e00187842a71812516e9ef7b1efdec814338: CI 48997877160 (342 testes) e 48997877183 (17 Chromium, 10 A1 + 7 A2), aprovadas. Protocolo inicial A2 22/22 aprovado, sem equivalência a aceite integral.
- NC-001/002/003: integração auditada em StepAudit; aprovação/versionamento qualificados no domínio, snapshot e mensagens UI ainda pendentes.
- NC-004: encerrada por CI.
- NC-005: rollback de análise aprovado no domínio; fluxo real e atualidade dos hashes pendentes.
- NC-006/007: implementação Dashboard, testes específicos pendentes.
- NC-008 (P0): exportações de relatório/evidências não possuem guarda explícita de estado crítico em StepReport; exportSqlite exige revisão de consistência e confirmação. Settings backup também requer revisão de erro e metadados.
- RT-A2-001/004/008: evidência transacional genérica e domínio parcial; RT-A2-002/003: confirmação do controlador, UI específica pendente; RT-A2-005: trilha de auditoria ainda não verificada após falhas; RT-A2-006/007: recuperação e guarda qualificadas nos cenários testados; RT-A2-009: teste unitário; RT-A2-010: matriz parcial.
Gate A2 não aprovado. Próximos: proteção exportação oficial, testes UI reais, auditoria de caminhos alternativos, atualização pós-recuperação, trilha e fechamento de NC. Sem merge.

## A.2.7.5 — exportações, primeira correção
Implementada janela readConfirmed com exclusividade local e confirmação prévia, exportSqlite protegido, StepReport com guarda e comparação parcial de entradas, ZIP recebe snapshot capturado dentro da janela. EXP-01 a 04 adicionados. CI pendente. Ainda requer qualificação de formatos reais, comparação integral de revisão/relatório/análises, demais chamadores, metadados de backup e cópia emergencial identificada. NC-008 permanece aberta.
