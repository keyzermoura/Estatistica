# VM-INT-SCHEMA-007 — revisão 03 (29/12/2026)

Estado: qualificação técnica incremental; homologação não concluída. G3/G4 pendentes.
Base candidata: `feat/vm-integrated-baseline-v1` (PR #53), derivada de `codex/pe09-precisao-externa` (PR #52). Referência metrológica: PR #39.

## Escopo e premissas

V6 tem duas variantes incompatíveis: evidence_json e resource_scenarios. V7 garante ambas sem reescrever os registros históricos de migração. Verifica tipos, nulabilidade, PK, FK, índice e integridade SQLite. Bloqueia versões futuras.

Na VM-INT-07A, arquivos existentes com tabelas obrigatórias ausentes, histórico numérico de migrações descontínuo, backup vazio e SQLite alheio são rejeitados antes de completar/publicar o schema. A instalação realmente nova continua permitida. O backup original e o candidato são encaminhados juntos à operação de persistência atômica; falha de gravação não publica o candidato. Não há correção automática de registros históricos.

## Reconciliação

- schema.ts: V7 reconciliadora e verificação prévia de tabelas/versões.
- repository.ts: incorporar evidência preservando invalidateDerivedResults e cenários.
- StepAnalysis.tsx: preservar reconciliação e retirar substituições metrológicas sem evidência; hash versionado.
- migration.test.ts: fixtures simuladas V5/V6 e fixture binária V1; comparar todas as colunas originalmente existentes, incluindo identificação de execução, hashes, evidências, snapshots e assinaturas; confirmar reabertura e histórico anterior.
- repository.test.ts: testar evidência, isolamento e invalidação.
- db-persistence.test.ts: simular falha de gravação, retorno ao original e retry; bloquear operações concorrentes durante substituição.
- ci.yml: branch integrada, auditoria de dependências, TypeScript, referências PE, testes, build e Chromium.

## Evidência de baseline

CI #499 (commit 99eeb90fa121cfef007d8d35cb4e33f6550124bf): 652/652 unitários, 36/36 Chromium, 12 casos PE-06/PE-09 reproduzidos por igualdade exata, build e auditoria npm sem vulnerabilidades detectadas. Esta execução é anterior à VM-INT-07A.

https://github.com/keyzermoura/Estatistica/actions/runs/52295687886

## Evidência VM-INT-07A e 07B

CI #504 (commit c0098bdf1a696682b09a80c4cbf692489eaf1923): 661/661 unitários, 36/36 Chromium, 12 referências exatas; build, typecheck e auditoria npm bem-sucedidos.
https://github.com/keyzermoura/Estatistica/actions/runs/52324472831

CI #505 (commit 405bfeda4c3b208d5c3e7070470b7eab10cca783): 661/661 unitários e 38/38 Chromium. Em `e2e/v7-recovery.spec.ts`, abortos de transação no IndexedDB real preservaram o snapshot V5 e, em importação, as duas chaves (principal e backup anterior). Confirmados SHA-256, não publicação de candidato abortado, retry e reabertura. Dados sintéticos, não backups históricos representativos.
https://github.com/keyzermoura/Estatistica/actions/runs/52325197762

## VM-INT-07C — exclusividade no fluxo real

O teste A3 original qualificava a primitiva Web Locks isoladamente, mas o banco da aplicação ainda não a adquiria. O módulo `db.ts` passa a adquirir o lease exclusivo antes de ler/gravar o snapshot local, a mantê-lo durante a vida do documento e a liberá-lo quando a abertura falha. Importação sem banco inicializado também deve adquirir o lease. Sem Web Locks ou com outra aba detentora, a inicialização gravável falha de forma fechada. Não há modo concorrente de leitura nesta entrega; feche a outra aba e recarregue. O controle cobre abas cooperantes da mesma origem/partição, não processos externos nem mecanismos que escrevam diretamente no IndexedDB.

A3-E2E-01 continua verificando a primitiva em páginas isoladas; A3-E2E-02 verifica abertura/importação concorrente pelo fluxo real, preservação da alteração da primeira aba e acesso após fechamento; A3-E2E-03 verifica bloqueio sem Web Locks. Resultado do novo CI ainda pendente na revisão 02.

## Matriz de qualificação

As referências abaixo identificam a cobertura de teste disponível após a implementação da VM-INT-07A; não são declarações de execução. Resultado da nova CI e seu commit devem constar no PR antes do encerramento técnico.

| ID | Critério | Evidência automatizada prevista | Limite |
|---|---|---|---|
| T01 | Banco novo V7, sequência 1–7 | migration.test: cria banco novo com histórico completo | Inicialização lógica |
| T02 | V5 conserva todas as colunas existentes | migration.test: preserves records from v5 | Fixture simulada |
| T03 | V6 metrologia conserva evidência | migration.test: preserves records from v6-metrology | Fixture simulada; campo opaco |
| T04 | V6 recursos conserva cenário | migration.test: preserves records from v6-resources | Fixture simulada; payload opaco |
| T05 | V6 ambas conserva ambos | migration.test: preserves records from v6-both | Fixture simulada |
| T06 | Idempotência e histórico anterior intacto | migration.test: reabertura e comparação de histórico nos quatro casos | Não reproduz todos os backups históricos |
| T07 | Evidência de precisão persistida | repository.test: VM-SEFI persists structured uncertainty evidence and audit trail | Dado fictício |
| T08 | Cenários PE-05 persistidos/isolation | repository.test: PE-05 preserva o plano, isola estudos e audita snapshots | Premissas fictícias |
| T09 | Medições e planned_run_id intactos | migration.test: comparação integral das colunas originais | Identidade sintética |
| T10 | Planejamentos mantidos | migration.test: designs; repository.test: PE-05 preserva o plano | Não qualifica delineamento científico |
| T11 | Relatórios preservados | migration.test: reports em todas as origens, reabertura | Fixture antiga |
| T12 | Assinaturas preservadas | migration.test: campos de reports; repository.test: assinatura e invalidação | Não implica conformidade regulatória |
| T13 | Auditoria e hashes não reescritos | migration.test: campos originais e hashes sintéticos; repository.test: hash-chaining | Comparação de valores, não validação criptográfica dos hashes sintéticos |
| T14 | Integridade e FK | migration.test: PRAGMA foreign_key_check e rejeição de órfão; db-persistence.test: A1-FK | FKs declaradas |
| T15 | Índice V7 | migration.test: rejeita V7 sem índice | Não é auditoria completa de índices |
| T16 | Rollback V7 incompatível | migration.test: rolls back V7 | Migração individual |
| T17 | Versão futura rejeitada | migration.test: rejects future versions | Caso sintético |
| T18 | Estrutura incompatível rejeitada | migration.test: ausência de tabela V6/V7 e histórico com lacuna; db-persistence.test: SQLite alheio/vazio | Não certifica todas as DDLs |
| T19 | Exportação/reabertura e preservação | migration.test: reabertura de todas as origens; db-persistence.test: publishes candidate | SQLite e Chromium; origens ainda sintéticas |
| T20 | Original preservado e retry após falha | db-persistence.test: falha atômica em V5, backup byte a byte e retry | Abortos simulados em IndexedDB real e adaptador de teste |
| T21 | JSON inválido recusado | repository.test: rejects malformed evidence | Leitura/gravação de evidência; não valida todos os JSONs na importação |
| T22 | Isolamento entre estudos e operações | repository.test: PE-05 isolamento; db-persistence.test: bloqueia mutação/substituição concorrente | A3-E2E-02/03 previstos; não cobre todos os cenários multiaba |
| T23 | Invalidação de assinaturas/resultados | repository.test: invalida assinaturas; PE-08 revisões | Casos automatizados, não aceitação científica |
| T24 | V7 estruturalmente danificado rejeitado | migration.test: índice ausente, tabela ausente, histórico incompleto | Não é detecção de todos os possíveis danos |

## Critérios de aceitação e lacunas

- CI da cabeça do PR integralmente verde; novos testes não ignorados. Zero perda ou alteração indevida de registros/hashes comparados e zero novas violações referenciais nos casos simulados.
- A sequência 1–7 é obrigatória; descrições de V6 não são normalizadas. Tabelas nucleares ausentes exigem recuperação manual a partir de backup íntegro, não reparo silencioso. Um arquivo SQLite vazio ou alheio não é backup válido.
- Antes da homologação, obter backups representativos **autorizados, desidentificados ou sanitizados** de V5, V6 metrologia, V6 recursos e V6 ambas, ou registrar a indisponibilidade de cada origem. Executar em ambiente isolado, preservando original somente leitura, SHA-256 de entrada/saída, contagens, comparações de colunas e verificações de auditoria. Não utilizar banco de produção.
- Fixtures V5/V6 são derivadas do schema e não são backups de produção; a guarda estrutural não certifica todas as colunas, tipos, constraints, conteúdo JSON ou cadeia de assinaturas. Migrações individuais não equivalem a atomicidade global. Os abortos no IndexedDB real foram confirmados com fixtures sintéticas; ainda falta qualificar com backups representativos.
- Nenhuma conclusão de adequação normativa, metrológica ou científica decorrente dessa matriz; G3/G4 pendentes. Não alterar main nem realizar merge.

## VM-INT-07D — recuperação pelo usuário

**Baseline anterior:** CI #509, commit `053d9928573d2c09f952ee6cbb36e7a0a364c125`, 661 testes unitários, 40 fluxos Chromium, 12 referências PE-06/09, build/typecheck e auditoria npm sem vulnerabilidades. Qualificação incremental da interface nova: verificar CI da cabeça do PR antes do aceite técnico.

- Painel compartilhado entre Configurações e falha de abertura. Exportação bruta sob demanda de cópia gravada, backup pré-V7 e último pré-importação; sem tentar abrir SQLite. Distingue uma cópia ausente de uma cópia com zero bytes; SHA-256 real quando SubtleCrypto disponível, sem fallback não criptográfico. Hash não comprova validade estrutural.
- Restauração por seleção de arquivo e confirmação explícita. Substituição somente por importDatabase, mantendo exclusividade Web Locks e persistência atômica. Em falha permanece a possibilidade de resgatar os dados e tentar novamente.
- Preserva inclusive a cópia anterior com zero bytes. Cópias pré-importação são um único slot, não histórico versionado; recomenda-se baixar externamente antes de nova restauração. Arquivos podem conter dados laboratoriais: guardar em local controlado.
- A instalação realmente nova recebe demonstrações; após restauração de banco válido intencionalmente vazio, a abertura não injeta demonstrações. O reset explícito de Configurações continua sendo a ação de reiniciar com demonstrações.
- Evidência prevista: e2e/recovery-ui.spec.ts (resgate bruto na falha de abertura, hash/ausência, rejeição e recuperação, exportação exata do pré-import, cancelamento, confirmação, banco vazio). Permanecem os ensaios de falha atômica e bloqueio de escrita A3.
- Limites: a exportação bruta não inclui alterações ainda em memória; não recupera o que foi apagado do navegador nem certifica dados científicos. Backups representativos autorizados e homologação ainda pendentes. G3/G4 permanecem pendentes e main intocada.

**Primeira execução 07D (CI #516, commit `bbbccdb9ff4622c27f2f4736c3d278c36e24bd46`):** 661/661 unitários, 41/43 Chromium, incluindo 3/3 novos fluxos 07D; os dois fluxos PE-05 ainda esperavam importação automática e toast antigo. O gate integral falhou. Testes PE-05 foram adaptados para seleção, confirmação explícita, reabertura e comparação de evidência, sem retirar as verificações de isolamento, auditoria e persistência. Nova CI integral exigida. https://github.com/keyzermoura/Estatistica/actions/runs/52606236596
