# PE-05.3 · Cenários de recursos · 16/12/2026

Base #30 (9fec1ad), derivada de #27. Escopo CA-05/T05 do #25. Proposta para revisão, sem aceite G3/G4.

## Uso e limites

No delineamento físico salvo, informe a fonte das premissas. Duplique e edite até quatro cenários. Salvar substitui o conjunto local. Recuperar substitui o conteúdo em tela após verificar o contexto e recalcular cada cenário. O navegador guarda uma cópia por origem, estudo, versão da validação, ID e criação do desenho, semente e cronograma físico PE-1. A mesma combinação reutiliza a cópia. O registro PE05-local-1 contém horário de gravação e premissas. O JSON individual e o CSV comparativo registram contexto, horário de exportação e resultados.

O armazenamento local é compartilhado no mesmo perfil e origem, sem segregação por operador, histórico imutável ou sincronização. Limpar o navegador pode apagar os cenários. O backup SQLite não os inclui. Usar dados fictícios. A exportação não assina nem aprova o estudo.

## Cálculo

Execuções = dias × lotes × amostras × analistas × repetições. Unidades físicas correspondem às execuções no destrutivo e a lotes × amostras no reutilizável. Reserva = teto de unidades × percentual / 100. Custo direto = (unidades + reserva) × preço unitário + execuções × custo de execução. Esforço = unidades × minutos de preparação + execuções × minutos de medição. Dias mínimos = maior entre dias previstos e teto de execuções / capacidade diária. Capacidade agregada não garante calendário. Ausência de custo ou tempo mantém o total correspondente indeterminado e a célula CSV vazia. Zero explícito permanece zero.

Referência T05 com 144 execuções destrutivas, reserva zero, material de R$ 2 por unidade, execução gratuita, preparação zero e cinco minutos por execução resulta em R$ 288 e 720 minutos. Sem inferência de poder ou precisão.

## Verificação local

Windows, Node 24, npm test (448/448), npm run build aprovado com aviso de tamanho, npm run test:e2e -- pe05.spec.ts --repeat-each=2 --workers=1 (2/2 Chromium). Exercitados duplicação, reserva ausente, recuperação após recarga e leitura de CSV com aspas e prefixo de fórmula. Não foi executada a suíte completa de navegador.

| Frente verificada separadamente | Commit | Testes unitários | TypeScript |
|---|---|---|---|
| Operações críticas #20 | 31d0df9 | 395 | passou |
| Reconciliação e estudos exploratórios #28 | a7a82a4 | 495 | passou |
| Reconciliação de identidade #29 | 30bf940 | 437 | passou |
| Recursos #30 antes desta entrega | 9fec1ad | 442 | verificado no build desta entrega |

As contagens compartilham testes e não devem ser somadas. Mesmas dependências locais, sem requalificação de vulnerabilidades. #23 permanece separado. Antes da integração, comparar ResourceStudy do #28 com ResourceSimulation do #30 e reconciliar a identidade de execução de #28 e #29 com casos comuns de faltas, extras, duplicatas, substituições e congelamento. Conferir conflito de critérios antes de reunir telas. Não houve integração das branches.
