# VM-INT-08 — Reconciliação PE-08 · revisão 02 (30/12/2026)

**Estado:** 08A verificada tecnicamente; 08B em verificação técnica, sem aceite científico. PR #53, branch `feat/vm-integrated-baseline-v1`, base PE-09 (#52). Main e G3/G4 preservados.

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
| 08A | Imutabilidade semântica e histórico de versão | CI #525 aprovada |
| 08B | Contrato de congelamento no repositório, entradas correntes e vínculo do relatório/evidência | CI #526 aprovada |
| 08C | Registro consistente de desvios em operações individuais e lote, autoria/motivo, revisão formal e histórico | Implementado; CI requerida |
| 08D | Revalidar CA-08/T08 com 144 execuções, perda/extra, duplicação, pendência, reordenação e substituições; impacto por desenho e comparação independente | Pendente |
| 08E | Estimabilidade multifatorial, efeito de perdas informativas vs aleatórias; qualificação independente e decisão científica | Pendente, sem habilitar inferência ampliada |

Testes 08A: `src/lib/__tests__/repository.test.ts` e `e2e/pe08-version-history.spec.ts`. Após execução CI, registrar hash/resultado no PR, inclusive qualquer falha. Dados sintéticos, nenhum banco de produção. Este bloco não certifica o motor estatístico, aprovação de desvios, adequação normativa ou G3/G4.

## Ocorrência de segurança durante qualificação

CI #522 (commit `46e5b2614a865efbfba2ea78a8cf5832418c0020`) interrompida antes de typecheck/testes pelo novo alerta npm moderado GHSA-p9q2-3w37-w9wr em minimatch 11.0.22 (intervalo informado: >=11.0.0 <11.0.25). `npm update minimatch --package-lock-only --ignore-scripts --no-audit --no-fund` regenerou o lockfile; apenas minimatch 11.0.22 → 11.0.31 e @isaacs/nonrecursive-glob-match 1.1.10 → 1.1.14 foram alterados. `npm audit --audit-level=low` local retornou 0 vulnerabilidades. Nenhuma alteração de package.json ou relaxamento do gate. Reexecutar CI integral após correção. Evidência anterior: https://github.com/keyzermoura/Estatistica/actions/runs/52755064803


## VM-INT-08B — contrato de congelamento e proveniência

Baseline 08A: [CI #525](https://github.com/keyzermoura/Estatistica/actions/runs/52755502567), commit `c063a0e9f20a52891ccb209943b8c27718cb0e17`: 664/664 unitários, 44/44 Chromium, 12/12 referências exatas; typecheck/build/lockfile OK, npm audit 0 vulnerabilidades detectadas.

- `analysisSnapshot.ts` centraliza a configuração de analyzeValidation, antes exclusiva de ValidationWizard. V3 (VM-AN-INPUT/3) vincula estudo e versão, método, parâmetros e critérios, plano, medições, incerteza e configuração e identificação do relatório. Exclui horário/etapa de navegação, estado de persistência e trilha de auditoria. SHA-256 síncrono real (auditChain); a serialização canônica estrita mantém o comportamento V2 sem alterar hashes antigos. Array order preservada. Hash por parâmetro e hash da representação JSON persistida do resultado. Juntos, identificam entradas e conteúdo, não autenticam autoria ou validade científica.
- `freezeAnalyses` recebe somente identidade, hash do snapshot exibido e ator; confronta o hash das entradas vigentes **dentro** da transação e recalcula pelo mesmo motor. Recusa estudo inexistente/bloqueado, hash divergente, reconciliação física pendente, modelo apenas descritivo e seleção vazia. Arquiva análises anteriores, invalida assinaturas, grava conjunto novo e audit log de congelamento em uma única transação. O helper de inserção/remoção de análises fica privado; fixtures legadas são inseridas explicitamente em testes.
- Revisão de parâmetros, delineamento, medições, incerteza e método já invalidava resultados. Mudança de configuração/identificação do relatório também invalida em transação, conservadoramente mesmo se não afetar o estimador. Mudança de versão preserva histórico (08A).
- Binding VM-AN-BIND/1 classifica `frozen`, `preview` ou `unverified` mediante identidade do estudo/versão, snapshot, cobertura de parâmetros e integridade dos resultados. Relatório calculado novamente a partir de configuração efetivamente salva; quando vinculado a congelamento, compara as saídas recalculadas com os campos persistidos, excluindo apenas o horário do cálculo. Relatório, assinatura e exportação oficiais novos requerem binding corrente. Evidência ZIP distingue recálculo e registros congelados, registra vínculo e SHA-256. Relatórios antigos não são reescritos; relatório sem binding não pode ser assinado/exportado pelo fluxo corrente sem regeneração. Versões bloqueadas históricas permanecem nos snapshots, sem migração ou desbloqueio.
- A prévia atual pode ser registrada e assinada como prévia (política existente), explicitamente sem congelamento quando aplicável; nenhum aceite G3/G4 é produzido. Não é decisão de liberar inferência ampliada nem mecanismo de aprovação formal de desvios. Proteger contra alteração maliciosa do navegador requer controles externos e não é contemplado aqui.

Critérios 08B: rejeitar snapshot anterior/outro estudo/versão sem alteração do banco; reproduzir resultados a partir do repositório, testar transação e rollback; impedir congelamento incompleto/expandido; distinguir prévia e congelamento, detectar manipulação simulada dos resultados, recusar relatório desatualizado e recálculo divergente; verificar reabertura e ZIP no Chromium. Testes em `repository.test.ts` e `e2e/pe08-freeze-binding.spec.ts`. Resultado de CI integral a registrar no PR. Permanecem 08C–08E, backups representativos autorizados e revisão científica.


## VM-INT-08C — Registro formal de desvios operacionais

Baseline 08B: CI #526, commit `7bc192f26a5c82d22f54d7ffe14635701aaecbfa`: 669 unitários, 45 Chromium, 12 referências reproduzidas; audit npm sem vulnerabilidades detectadas.

- Esquema lógico PE08-DEV/1 na trilha de auditoria (sem migração SQLite): estudo/versão, plano e hash, chave da execução, origem da operação, campo, valores anterior e novo, equipamento, motivo, autoria declarada, horário. Registra substituição, mudança de fator, baixa sem resultado, remoção e diferença inicial de ordem ou corpo frente ao plano. Mudanças de analista, dia, lote, ordem, equipamento, amostra, peça ou corpo em execução vinculada exigem motivo por execução; individual e lote usam o mesmo contrato. O registro de códigos biunívocos iniciais permanece permitido; ausências iniciais da coleta em andamento são computadas pela reconciliação e não são presumidas como perda.
- Uma remoção explícita previamente vinculada ou com valor numérico gera evento; motivo ausente fica nulo, nunca inventado. A exclusão individual verifica o estudo e usa o registro efetivamente persistido, não a cópia fornecida pelo solicitante. Eventos negados/rollback não são registrados como ocorrências aceitas.
- PE08-REVIEW/1: revisão documental por identificador declarado diferente do autor (sem autenticação de identidade), fundamento obrigatório e resultado documentado ou escalado. Escalonamento pode receber nova revisão; documentação final não é sobrescrita. Pendências sobrevivem à nova versão; revisão posterior registra a versão corrente. Histórico anterior a 08C permanece visível, sem migração, aprovação retroativa ou atribuição de motivos.
- Pendências ou escalonamentos impedem congelamento; documentação apenas retira esse impedimento administrativo, sem superar reconciliação estrutural ou modelo descritivo. Registro e revisão incluem scientificApproval=false; não habilitam G3/G4. A revisão não muda medições; invalida resultados/assinaturas por mudança de evidência. Hash V3 inclui a projeção do registro formal quando existente, preservando o hash anterior de estudos sem eventos novos; resultado congelado e limitações do relatório trazem contexto documental. A separação de identidades é declaratória; não constitui RBAC ou assinatura eletrônica autenticada.
- Interface na coleta: lista/contagem, histórico, revisão e escalonamento, impedimento de revisão com edição não salva, alerta de impacto e estado. Mantém histórico legado.
- Critérios: motivo por execução; dados anteriores e novos; rejeição de exclusão cruzada, autorrevisão e revisões vacias; preservação de escalonamento entre versões; invalidação com alteração de evidência; revisão não contorna bloqueios físicos; trilha íntegra; persistência Chromium. Testes em repository.test.ts e pe-planning.spec.ts. CI integral a verificar, sem aprovação científica. Próximos: 08D (reconciliação CA-08/T08 independente e casos de 144 execuções), 08E (estimabilidade/qualificação).
