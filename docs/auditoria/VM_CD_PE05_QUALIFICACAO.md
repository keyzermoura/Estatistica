# VM-C/D — PE-05: registro de qualificação parcial

Data: 17/12/2026. PR #30, branch feat/vm-pe05-resources. Baseline verificada: 8498ee1df68634c8db01244109e95d3e5d16cbc7.

## Evidências executadas
- CI https://github.com/keyzermoura/Estatistica/actions/runs/50149722021 — job 154643820398, 50 arquivos, 444 testes aprovados, build aprovado.
- CI https://github.com/keyzermoura/Estatistica/actions/runs/50149543562 — correção da identificação declarada aprovada.
- Migração v6 e reabertura SQLite: teste automatizado aprovado na suíte.
- Repositório: cálculo 144 execuções, 159 unidades, R$318, 1008 minutos; isolamento, auditoria, rejeição sem responsável, versão incorreta e plano obsoleto.
- Recuperação de premissas: código compilado; interação no navegador ainda não demonstrada.

## Critérios pendentes de execução (não aprovados)
| ID | Procedimento | Resultado esperado |
|---|---|---|
| PE05-E2E-01 | Criar estudo físico, salvar plano e configurar responsável | Botão salvar cenário disponível |
| PE05-E2E-02 | Duplicar cenário e alterar dias | Resultados recalculados sem modificar plano oficial |
| PE05-E2E-03 | Salvar, recarregar página e consultar | Registro recuperado com autor e versão |
| PE05-E2E-04 | Recuperar premissas | Nova simulação; original intacto |
| PE05-E2E-05 | Alterar plano oficial | Registro anterior obsoleto e recuperação bloqueada |
| PE05-E2E-06 | Exportar CSV e JSON | Identidade, premissas, unidades e resultados coerentes; testar conteúdo de fórmula |
| PE05-E2E-07 | Simular falha de flush após transação | Mensagem pendente, recuperação sem duplicação |
| PE05-E2E-08 | Abrir estudo distinto | Nenhum cenário de outro estudo exibido |
| PE05-E2E-09 | Estudo bloqueado | Gravação recusada |
| PE05-E2E-10 | Restaurar backup em ambiente isolado | Cenários e trilha preservados |

## Limites e riscos
A capacidade diária é agregada, não um cronograma de recursos. Custos ausentes não equivalem a zero. Reserva não implica preparação ou execução. Não há inferência de poder, precisão, conformidade ou aprovação científica. Identificação declarada não equivale a autenticação. Verificar identidade do plano na interface após salvar/recarregar, atualização da lista entre estudos, política de exclusão em cascata e proteção de CSV. A reabertura SQLite não demonstra recuperação IndexedDB em navegador.

## Disposição
PE-05 parcialmente qualificado. Não encerrar CA05 antes de executar os fluxos, resolver desvios e registrar evidências na mesma baseline. G3/G4 permanecem pendentes. Nenhum merge autorizado.
