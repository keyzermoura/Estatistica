# VM-INT-08 — Reconciliação PE-08 · revisão 01 (30/12/2026)

**Estado:** entrega incremental 08A em verificação técnica, sem aceite científico. PR #53, branch `feat/vm-integrated-baseline-v1`, base PE-09 (#52). Main e G3/G4 preservados.

## Baseline verificada e referências

- [CI #518](https://github.com/keyzermoura/Estatistica/actions/runs/52606915201), commit `897439d63728ec94752c644199fc5f7bf71e78bf`: 661 unitários, 43 Chromium, 12 casos de referência exatos; build/typecheck e npm audit OK.
- Critérios CA-08/T08: [PR #25](https://github.com/keyzermoura/Estatistica/pull/25); implementação de identidade/consumo [PR #33](https://github.com/keyzermoura/Estatistica/pull/33); posto por pares [PR #35](https://github.com/keyzermoura/Estatistica/pull/35).
- Documentos anteriores: [VM_PE08_INTEGRIDADE](../VM_PE08_INTEGRIDADE.md) e [VM_PE05_PE08_HOMOLOGACAO](../VM_PE05_PE08_HOMOLOGACAO.md).

## Diagnóstico e implementação 08A

| ID | Lacuna observada | Controle novo | Critério de verificação |
|---|---|---|---|
| 08A-01 | saveDesign comparava apenas seed e sequência de IDs quando havia coleta vinculada | Comparação canônica da representação persistida do delineamento, incluindo estrutura, premissas, fatores, ordem e ID; exceção apenas timestamp de geração de plan | Mesmo seed/IDs, alteração de fator, ordem, corpo, ID ou entrada rejeitada; gravação equivalente não altera hash/evento |
| 08A-02 | Exclusão de toda coleta liberava a substituição de planejamento anteriormente usado | Consultar histórico de linhas e lotes (antes/depois) além da coleta corrente | Excluir linha e lote, preservar plano e impedir substituição; reabrir SQLite e reproduzir bloqueio |
| 08A-03 | newVersion mantinha análises congeladas da versão anterior como ativas | Snapshot + incremento de versão + arquivo na auditoria + remoção das análises ativas em transação única | Snapshot mantém análise/relatório anteriores; versão nova sem análise ativa; reabertura |
| 08A-04 | signReport buscava o relatório mais recente independentemente da versão corrente; saveReport aceitava identidade histórica | Buscar relatório da versão corrente; recusar escrita em versão anterior e reutilização de ID histórico/de outro estudo | Tentativa de assinar sem relatório atual não altera anterior; tentativa direta falha; novo relatório é assinável |
| 08A-05 | updateValidation permitia alterar o número da versão sem passar pela operação de transição | Proibir alteração direta da versão | Exigir newVersion; auditoria íntegra |

A proteção de delineamento é deliberadamente conservadora: o plano de um estudo que já recebeu medições associadas a IDs não pode ser reescrito, inclusive após apagar as linhas ou abrir nova versão. Uma mudança de estrutura exige novo estudo; uma alteração equivalente devolve o plano original. Não é um mecanismo geral de aprovação de desvios. Sem migração de schema, sem reescrever hashes/relatórios históricos. A criação de nova versão mantém a coleta e o delineamento; exige recongelar as análises quando cabível.

## Próximos blocos

| Bloco | Entrega | Situação |
|---|---|---|
| 08A | Imutabilidade semântica e histórico de versão | Implementado; CI requerida |
| 08B | Contrato de congelamento no repositório, conferir entradas correntes após cálculo assíncrono, vincular relatório/evidência à análise válida | Pendente |
| 08C | Registro consistente de desvios em operações individuais e lote, autoria/motivo, revisão formal e histórico | Pendente |
| 08D | Revalidar CA-08/T08 com 144 execuções, perda/extra, duplicação, pendência, reordenação e substituições; impacto por desenho e comparação independente | Pendente |
| 08E | Estimabilidade multifatorial, efeito de perdas informativas vs aleatórias; qualificação independente e decisão científica | Pendente, sem habilitar inferência ampliada |

Testes 08A: `src/lib/__tests__/repository.test.ts` e `e2e/pe08-version-history.spec.ts`. Após execução CI, registrar hash/resultado no PR, inclusive qualquer falha. Dados sintéticos, nenhum banco de produção. Este bloco não certifica o motor estatístico, aprovação de desvios, adequação normativa ou G3/G4.

## Ocorrência de segurança durante qualificação

CI #522 (commit `46e5b2614a865efbfba2ea78a8cf5832418c0020`) interrompida antes de typecheck/testes pelo novo alerta npm moderado GHSA-p9q2-3w37-w9wr em minimatch 11.0.22 (intervalo informado: >=11.0.0 <11.0.25). `npm update minimatch --package-lock-only --ignore-scripts --no-audit --no-fund` regenerou o lockfile; apenas minimatch 11.0.22 → 11.0.31 e @isaacs/nonrecursive-glob-match 1.1.10 → 1.1.14 foram alterados. `npm audit --audit-level=low` local retornou 0 vulnerabilidades. Nenhuma alteração de package.json ou relaxamento do gate. Reexecutar CI integral após correção. Evidência anterior: https://github.com/keyzermoura/Estatistica/actions/runs/52755064803
