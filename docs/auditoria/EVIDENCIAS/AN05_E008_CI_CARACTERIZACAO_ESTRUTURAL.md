# Adendo de Execução E-008 — Caracterização estrutural AN-05

- **Data:** 2026-12-01
- **Tipo:** execução automatizada de testes de caracterização em GitHub Actions
- **Repositório:** `keyzermoura/Estatistica`
- **Branch:** `audit/an05-multi-analyst-tests`
- **Commit testado:** `31911860379cab0f14efb9f23e0c8724da3a7ca0`
- **Pull request:** [#3 — Testes AN-05 multi-analista](https://github.com/keyzermoura/Estatistica/pull/3), ainda draft e não mesclado
- **Workflow:** [CI run 46698296428](https://github.com/keyzermoura/Estatistica/actions/runs/46698296428)
- **Job:** `build-and-test`, ID `142824362946`
- **Ambiente:** Ubuntu; Node.js 20; instalação de dependências concluída
- **Etapas:** Typecheck aprovado; Vitest executado; build ignorado porque a etapa Vitest falhou.
- **Resultado:** 35 arquivos de teste; 314 testes aprovados e 6 reprovados. Typecheck passou. A falha é de comportamento/assertivas, não de compilação TypeScript.

## Resultados observados

| Caso | Critério exercitado | Resultado efetivo | Estado |
|---|---|---|---|
| AN05-T01 | Não autorizar ANOVA aninhada simples quando cada peça é medida por três analistas | `canRunNestedAnova = true`, quando o teste exige `false` | Executado — reprovado |
| AN05-T03 | Separar repetibilidade intra-analista dos offsets entre analistas | Desvio-padrão calculado = 0,03741657386773862 mm; referência = 0,01414213562373095 mm | Executado — reprovado |
| C02 | Uma observação ausente em desenho peça×analista | Classificação retornada = `nested`; esperada = `crossed_unbalanced` | Executado — reprovado |
| C03 | Ausência do analista A04 em todas as peças do dia D04 | Classificação retornada = `nested`; esperada = `crossed_unbalanced` | Executado — reprovado |
| C04 | Repetições desiguais por célula peça×analista | Classificação retornada = `nested`; esperada = `crossed_unbalanced` | Executado — reprovado |
| C07 | Grafo peça×analista com duas componentes conexas | Classificação retornada = `nested`; esperada = `disconnected` | Executado — reprovado |

**Contagem da CI:** 6 falhas no arquivo `src/stats/__tests__/an05-multi-analyst.test.ts`; 34 outros arquivos e 314 testes passaram. Em C02–C04/C07, a primeira asserção de cada teste falhou na classificação; portanto, as asserções posteriores de cada teste não foram executadas e não devem ser apresentadas como resultados observados nesta rodada.

## Diagnóstico técnico confirmado por inspeção do código

Em `src/stats/designStructure.ts`, a regra `isNestedInDay` considera suficiente que cada peça pertença a um único dia. O ramo `if (isNestedInDay)` retorna imediatamente a classificação `nested` e `canRunNestedAnova: true`, antes das verificações posteriores de conectividade do grafo peça×analista e de cruzamento desbalanceado.

Isso confunde duas propriedades distintas:

1. **Peça aninhada em dia:** cada peça foi observada em um único dia.
2. **Adequação do modelo aninhado de três níveis:** a estrutura de analistas e repetições também precisa ser compatível com a interpretação do resíduo como repetibilidade.

A primeira propriedade, isoladamente, não autoriza a segunda. O defeito de precedência também mascara desenhos peça×analista desconectados e cruzados desbalanceados.

## Próxima correção a especificar — sem implementação nesta execução

A correção deve separar a detecção da hierarquia Dia > Peça da decisão de elegibilidade do modelo estatístico. Antes de autorizar a ANOVA aninhada simples, o diagnóstico precisa avaliar, no mínimo:

- se existe mais de um analista por peça;
- se a matriz peça×analista está completa ou possui células ausentes;
- se há desigualdade de repetições;
- se o grafo bipartido peça×analista é conexo;
- se o desenho é identificável para o modelo proposto e se a repetibilidade pode ser interpretada como variação intra-analista.

O algoritmo deve priorizar bloqueios por desconexão e incompatibilidade estrutural, e só então selecionar o modelo apropriado. Não se deve simplesmente remover a regra Dia > Peça: desenhos genuinamente aninhados, com estrutura de analista compatível, precisam continuar cobertos por controle positivo.

## Limites e decisão de governança

- Os testes são caracterização do comportamento atual e falham intencionalmente diante do defeito; não são prova de correção.
- Nenhum código de produção foi modificado nesta execução.
- A especificação matemática e as comparações externas REML continuam sendo evidências distintas; não substituem os testes do motor TypeScript.
- A-AN05-01 permanece **aberto — severidade alta**.
- PR #3 permanece draft, aberta e não mesclada.
- Build de produção não foi validado neste run porque foi ignorado após a falha do Vitest.
