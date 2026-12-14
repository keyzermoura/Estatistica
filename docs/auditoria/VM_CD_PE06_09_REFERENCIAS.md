# VM-C/D · Referências de estimabilidade e qualificação

14/12/2026 · VM-CD-ref/1 · Preparação de T06 e T09 · Dados fictícios

[Critérios CA-06 e CA-09](https://github.com/keyzermoura/Estatistica/blob/377872c5e0113ca62839e520513cc1c63ce436b7/docs/auditoria/VM_CD_PLANEJAMENTO_EXPERIMENTAL_INTEGRADO.md) · [Casos X e N](VM_PE01_03_PLANEJAMENTO.md) · [Cálculo externo em Python](../../scripts/vm_pe_referencias.py) · [Valores congelados](VM_CD_PE06_09_v1.json) · [Confronto do gerador](../../src/stats/__tests__/pe03-physical-schedule.test.ts)

## Escopo do confronto

Executar `python3 scripts/vm_pe_referencias.py`, com a biblioteca padrão, e `npx vitest run src/stats/__tests__/pe03-physical-schedule.test.ts`. O script não importa código do ValidaMétodo. A opção `--show` imprime os resultados sem modificar os arquivos. A rotina padrão compara os valores com o JSON congelado e falha em caso de diferença.

**Regra de comparação v1.** Exigir igualdade exata de inteiros, respostas lógicas e números racionais nestas referências. Para X e N, verificar contagens e a impressão SHA-256 de todos os IDs em ordem lexicográfica, em UTF-8, com LF entre linhas e sem quebra final. Assim, o confronto independe da ordem sorteada. A reprodução do sorteio é verificada em T01, separadamente. Abrir divergências, conservar entradas e saídas e revisar a convenção antes de atualizar uma referência. Usar uma nova versão se a especificação mudar.

| Caso | Esperado por enumeração por origem | Observado no gerador PE-1 | Diferença |
|---|---|---|---|
| X · Diâmetro em mm | 144 execuções e IDs, 12 origens, 12 peças | 144, 12, 12 e resumo dos IDs coincidente | 0 nas contagens |
| N · Força em N | 144 execuções e IDs, 24 origens, 144 corpos | 144, 24, 144 e resumo dos IDs coincidente | 0 nas contagens |

Os dez casos seguintes são referências calculadas fora do sistema para o futuro diagnóstico. Não foram comparados com um novo ajuste no aplicativo. Uma segunda implementação do cálculo pelo mesmo processo de desenvolvimento ainda exige revisão independente por F02/F04.

## Efeitos fixos e células observadas

Considere uma resposta quantitativa de cada unidade, operadores A/B e blocos 1/2. O segundo fator é dia ou lote, com efeitos fixos neste exemplo. A linha do modelo aditivo é (1, indicador B, indicador 2). Para o modelo com interação, acrescentar o produto dos indicadores. Um contraste é estimável se acrescentar seu vetor como linha à matriz de delineamento preserva o posto. O script usa eliminação gaussiana com frações exatas. A avaliação é sobre o suporte observado, sem suposição de normalidade para o cálculo do posto.

| Caso | Células | Posto aditivo / interação | B menos A no aditivo | B2 menos A1 no aditivo | Média B2 com interação | Interação |
|---|---|---|---|---|---|---|
| Completo | A1, A2, B1, B2 | 3 / 4 | Sim | Sim | Sim | Sim |
| Falta B2 | A1, A2, B1 | 3 / 3 | Sim | Sim, sob aditividade | Não | Não |
| Operador exclusivo por dia | A1 e B2 duas vezes | 2 / 2 | Não | Sim | Sim | Não |
| Lote exclusivo por operador | A1 e B2 uma vez | 2 / 2 | Não | Sim | Sim | Não |

Repetir A1 e B2 não separa operador e bloco. No caso completo com uma observação por célula, o modelo saturado tem zero grau de liberdade residual. O contraste pode ser calculado sem haver erro estimável para um teste. Não selecionar o modelo aditivo apenas para recuperar um contraste.

## Componentes de variância e unidade experimental

No planejamento X, a peça está dentro do lote e é medida por vários operadores e dias. Em N, cada origem fica dentro de um par operador e lote e fornece corpos distintos. As réplicas formam blocos de execução dentro do dia. Para uma aplicação real, especificar se dia e operador representam níveis particulares ou amostras de uma população e justificar interações, independência entre origens e estrutura de correlação dentro da unidade. Prever estabilidade ou homogeneidade conforme o material.

Nos dois exercícios abaixo, a entrada (i,j) da matriz de um intercepto aleatório é 1 se as leituras compartilham o grupo e 0 nos demais pares. O erro independente tem matriz identidade. Verifica-se o posto das matrizes vetorizadas antes de projetar efeitos fixos.

- **Origem.** Dois operadores, dois lotes e duas observações por origem. Com uma origem por par, a matriz da interação aleatória operador × lote coincide com a da origem. O posto de interação, origem e erro é 2. Com duas origens por par o posto sobe para 3.
- **Unidade.** Leituras a,a,b,b têm posto 2 para unidade e erro. Em a,b,c,d, cada corpo consumido aparece uma vez. As matrizes coincidem e o posto é 1. O residual pode agregar heterogeneidade entre corpos e erro de medição. Não atribuir o total à repetibilidade instrumental.

A dependência linear já demonstra uma impossibilidade estrutural. O posto completo antes da projeção ainda requer conferir o espaço residual, graus de liberdade, estabilidade numérica e estimando do modelo efetivo, inclusive se for usado REML.

## Casos aritméticos de controle

Modelo auxiliar de intercepto aleatório por grupo e erro independente, com dois grupos de duas observações. Usar variância homogênea do erro e independência entre efeitos e erros. A referência usa o método dos momentos balanceado. A variância entre grupos é (QM entre − QM dentro) / 2, sem truncamento. As entradas têm unidade fictícia u e as saídas u².

| Dados por grupo | QM entre | QM dentro | Estimativa bruta | Interpretação |
|---|---:|---:|---:|---|
| (1,3) e (5,7) | 16 | 2 | 7 | Regular |
| (1,3) e (3,3) | 1 | 1 | 0 | Fronteira do parâmetro |
| (1,3) e (1,3) | 0 | 2 | −1 | Momento negativo, sem interpretação como variância física |
| (2,2) e (2,2) | 0 | 0 | 0 | Constante. Razão de quadrados médios indefinida |

Para qualquer estimador restrito, registrar a regra de fronteira e comparar com uma referência da mesma definição. Estes exemplos aritméticos não estabelecem equivalência com REML.

## Pendências científicas

Manter o resultado ampliado descritivo. Antes de confrontar estimativas, intervalos, incerteza ou regra de decisão, registrar SHA comum, versão de cada método de referência, estimando e unidade, parametrização, tratamento de faltantes e fronteiras, semente se aplicável e tolerâncias absoluta e relativa justificadas previamente. Conservar resultado esperado, observado, diferença, decisão e revisão do responsável. Permanecem abertas a qualificação dos modelos por perfil, as questões próprias de AN-05 D05 e C13, as decisões de G3/G4 e a autorização de uso.

### Leituras de apoio

- [Penn State STAT 502, lição 5](https://online.stat.psu.edu/stat502/Lesson05) e [lição 6](https://online.stat.psu.edu/stat502/Lesson06) para componentes de variância e efeitos mistos.
- [Lenth, estimability](https://cran.r-project.org/web/packages/estimability/estimability.pdf#page=2) para o critério de espaço de linhas.
- [NIST/SEMATECH, Gauge R&R](https://www.itl.nist.gov/div898/handbook/mpc/section4/mpc43.htm) para o planejamento do estudo de medição.

Essas fontes apoiam a fundamentação. Os critérios de aceitação do laboratório e a edição das normas aplicáveis devem ser definidos para cada método.
