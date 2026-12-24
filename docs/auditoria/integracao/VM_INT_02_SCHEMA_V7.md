# VM-INT-SCHEMA-007 — revisão 00
Estado: implementação inicial, não qualificada. G3/G4 pendentes.
Base candidata: codex/pe09-precisao-externa (PR 52). Referência metrológica: PR 39.
V6 tem duas variantes incompatíveis: evidence_json e resource_scenarios. V7 garante ambas sem reescrever os registros históricos de migração. Verifica tipos, nulabilidade, PK, FK, índice e integridade SQLite. Bloqueia versões futuras.
## Reconciliação
- schema.ts: V7 reconciliadora.
- repository.ts: incorporar evidência preservando invalidateDerivedResults e cenários.
- StepAnalysis.tsx: preservar reconciliação e retirar substituições metrológicas sem evidência; hash versionado.
- migration.test.ts: preservar testes históricos e cobrir origens V5/V6.
- repository.test.ts: testar evidência, isolamento e invalidação.
- ci.yml: habilitar branch integrada; segurança e E2E ainda pendentes.
## Qualificação
T01 banco novo; T02 V5; T03 V6 metrologia; T04 V6 recursos; T05 V6 ambas; T06 idempotência; T07 evidências; T08 cenários; T09 medições; T10 planejamentos; T11 relatórios; T12 assinaturas; T13 auditoria; T14 FK; T15 índices; T16 rollback; T17 versão futura; T18 incompatibilidade; T19 exportação/reimportação; T20 recuperação original; T21 JSON inválido; T22 isolamento; T23 invalidação; T24 V7 danificado.
Aceitação: todos os casos aprovados, zero perda ou alteração indevida de registros/hashes e zero novas violações referenciais.
Fixtures V5/V6 simuladas; obter backups representativos antes de homologação. Testes ainda não confirmados. Migrações individuais não equivalem a atomicidade global. db.ts requer revisão de importação, backup e publicação somente após persistência bem-sucedida. Não alterar main nem realizar merge.
