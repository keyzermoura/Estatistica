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

## PE-05.15 · 17/12/2026 · evidência local

Base 8d964f0 do PR #30, Windows e Chromium, dados fictícios. Reproduzido em 64d2439 o timeout de 60 s do perfil não destrutivo com ambos os botões de gravação desativados após recarga. A comparação por referência não reconhecia o plano reidratado. Com a comparação por conteúdo de 26210f4 e os diagnósticos de 8d964f0 os dois testes originais passaram. Não há assinatura canônica nova.

| Casos | Evidência em e2e/pe-resources.spec.ts |
|---|---|
| 01–04 | Dois perfis físicos, 144 execuções, edição independente, autor, versão, ID do plano e recuperação das premissas após recarga |
| 05 | Alterar dias, sortear e salvar novamente torna o registro anterior desatualizado e impede recuperação |
| 06 | Conferência de CSV com BOM, aspas, delimitador e prefixo de fórmula, JSON original, custos, execuções e identidade |
| 07 | Falha única em IndexedDB no perfil destrutivo, bloqueio, recuperação e um único registro com um evento de criação |
| 08–09 | Banco sintético isolado com segundo estudo e bloqueio do original. Lista vazia no segundo estudo e gravação desativada no primeiro. A recusa no repositório tem teste unitário próprio |
| 10 | Exportar SQLite, importar em novo contexto, reabrir e comparar o registro completo. Reexportar e conferir o evento de criação pelo ID |

Comandos executados na versão proposta. npm test passou em 459/459. npm run build passou. npm run test:e2e -- pe-resources.spec.ts pe-planning.spec.ts --workers=1 passou em 4/4. A suíte completa do navegador e a integração com outras branches permanecem pendentes.

A implementação SQLite do #30 difere da cópia local do #31. Nenhum dado local antigo foi migrado ou apagado. A restauração verifica a presença do evento, sem qualificar a cadeia inteira de auditoria. A comparação JSON ainda depende da ordem das chaves. Próxima revisão de integração deve decidir o tratamento das cópias antigas e confrontar PE-08 dos PRs #28 e #29. Sem aceite de CA05, G3 ou G4.

## PE-05.16 · Cópias do PR #31 · 17/12/2026

Sobre #32 (874e37d). Em um delineamento físico salvo e desbloqueado, escolha “Consultar cópia local anterior”. A leitura exige a mesma origem, perfil do navegador, estudo, versão, desenho, data de criação, semente e cronograma do formato PE05-local-1. O conjunto é validado e os resultados são recalculados. Escolha “Adicionar cenário local” e confira as premissas antes de usar “Salvar cenário”. Somente a gravação explícita cria um novo registro no SQLite, atribuído ao operador atual. A cópia original permanece disponível. Repetir a operação pode criar outro registro. Não constitui migração do histórico de auditoria.

Windows, dados fictícios. npm test passou em 465/465. npm run test:e2e -- pe-resources.spec.ts --workers=1 passou nos dois perfis. O cenário legado foi simulado no perfil destrutivo com a chave do PR #31, conferindo a contagem antes e depois de salvar, a reabertura e a preservação dos bytes originais. npm run build passou com aviso de tamanho. Sem migração de dados reais ou aceite G3/G4.
