# Proposta de correção AN-05 — separação entre hierarquia Dia > Peça e elegibilidade do modelo

- **Estado:** proposta técnica para revisão; não implementada
- **Achado relacionado:** A-AN05-01 (severidade alta)
- **Evidência de comportamento:** [E-008 — CI de caracterização estrutural](./EVIDENCIAS/AN05_E008_CI_CARACTERIZACAO_ESTRUTURAL.md)
- **Especificação matemática de referência:** [ESPECIFICACAO_TEORICA_CORRECAO_AN05.md](./ESPECIFICACAO_TEORICA_CORRECAO_AN05.md)

## 1. Problema a corrigir

A implementação atual trata a exclusividade de cada peça a um único dia como condição suficiente para retornar `classification = 'nested'` e `canRunNestedAnova = true`.

Essa regra confunde:
- a hierarquia física/experimental Peça(Dia), que pode ser verdadeira;
- a estrutura de cruzamento com Analista;
- a conectividade e a completude da matriz Peça×Analista;
- a igualdade do número de repetições por célula;
- a adequação do modelo estatístico ao componente que será chamado de repetibilidade.

A hierarquia Dia > Peça deve continuar reconhecida, mas não pode, sozinha, autorizar ANOVA aninhada de três níveis quando vários analistas medem as mesmas peças.

## 2. Separar diagnóstico estrutural de decisão do modelo

A rotina deve produzir dois resultados conceitualmente distintos:

1. **Estrutura observada:** fatores, hierarquias, incidências, células ausentes, repetições, componentes conexas e cruzamentos.
2. **Elegibilidade do método:** quais modelos são identificáveis e suportados, quais componentes podem ser estimados e quais métodos devem ser bloqueados.

Não reduzir a estrutura a uma única classificação mutuamente exclusiva antes de avaliar todas as incidências relevantes.

## 3. Taxonomia proposta

Preservar as categorias existentes para desenhos já suportados e acrescentar uma família explícita para o caso hierárquico-cruzado:

- `nested`: hierarquia Dia > Peça com um único analista por peça, desde que os demais requisitos do modelo aninhado simples sejam satisfeitos.
- `nested_crossed_balanced`: Peça(Dia), com os mesmos analistas cruzados com as peças/dias e número igual de repetições em cada célula necessária.
- `nested_crossed_unbalanced`: hierarquia Peça(Dia) preservada, mas com células Peça×Analista ausentes ou número desigual de repetições; encaminhar para modelo misto/REML se a identificabilidade for suficiente.
- `disconnected`: matriz/grafo relevante sem conectividade suficiente para separar os efeitos pretendidos; bloquear inferência de reprodutibilidade entre analistas.
- `partially_crossed`: manter para estruturas parciais que não se enquadrem nos casos anteriores, com regras explícitas e testadas.

Os nomes são proposta de API. Antes da implementação, verificar consumidores de `DesignClassification`, serialização, interface, relatórios e persistência para evitar quebra de compatibilidade.

## 4. Regras de precedência propostas

A ordem deve ser explícita e coberta por testes:

1. Filtrar e validar observações e fatores, preservando a política atual para valores inválidos.
2. Calcular incidências Peça×Dia, Peça×Analista e Analista×Dia e a hierarquia Peça(Dia).
3. Verificar conectividade do grafo necessário ao contraste de analistas. Se desconectado, retornar `disconnected` e não autorizar modelo cruzado/misto que dependa de comparações entre componentes.
4. Identificar a hierarquia Dia > Peça sem confundi-la com elegibilidade do método.
5. Se Peça(Dia) e mais de um analista estiver associado às peças, avaliar o desenho hierárquico-cruzado:
   - células completas e repetições iguais: candidato a `nested_crossed_balanced`;
   - células ausentes ou repetições desiguais: candidato a `nested_crossed_unbalanced`, condicionado à conectividade e à identificabilidade do modelo misto.
6. Somente selecionar `nested` simples quando a estrutura de analista for compatível com a hipótese do modelo e o adaptador separar corretamente os níveis de repetição.
7. Aplicar regras de cruzado convencional e parcialmente cruzado aos desenhos que não tenham a hierarquia Dia > Peça relevante.

A precedência de desconexão não deve ocultar o fato de que também existe hierarquia Dia > Peça; conservar essa informação em um campo estrutural separado, ainda que a classificação principal seja `disconnected`.

## 5. Encaminhamento dos cenários de caracterização

| Caso | Estrutura | Diagnóstico proposto | Elegibilidade |
|---|---|---|---|
| AN05-T01 | 2 dias, peças exclusivas por dia, 3 analistas em cada peça, 2 repetições por analista | `nested_crossed_balanced` | Não executar adaptador `nested` simples; encaminhar ao modelo misto hierárquico-cruzado |
| C02 | Mesma estrutura, uma observação ausente em uma célula, sem célula vazia | `nested_crossed_unbalanced` | Modelo misto/REML, após validar estimabilidade |
| C03 | A04 ausente em todas as peças de D04; rede global ainda conectada | `nested_crossed_unbalanced` | Modelo misto/REML; registrar células vazias e confirmar estimabilidade |
| C04 | Repetições desiguais, incluindo célula com uma observação | `nested_crossed_unbalanced` | Não usar fórmulas balanceadas; modelo misto/REML ou bloqueio se insuficiente |
| C07 | Dois componentes no grafo Peça×Analista | `disconnected` | Bloquear contraste global de analistas; não autorizar Gage R&R cruzado ou modelo misto que dependa desse contraste |
| Controle positivo futuro | Peças exclusivas por dia e um único analista por peça, com replicação adequada | `nested` | Preservar ANOVA aninhada simples e seu adaptador, sujeito a validação |

**Importante:** C02/C03/C04 não devem ser rotulados apenas como `crossed_unbalanced` sem preservar a hierarquia Peça(Dia). O desenho não é o cruzado clássico plano: a peça é aninhada no dia e o analista é cruzado com as peças.

## 6. Contrato do adaptador e do motor

O adaptador `dimensionalNestedDayStudy` não deve agrupar observações de analistas diferentes em um único vetor de réplicas e chamar o resultado de repetibilidade.

Para o desenho AN-05, o motor precisa representar separadamente, conforme o modelo teórico aprovado:
- Dia;
- Peça(Dia);
- Analista;
- Dia×Analista;
- Peça(Dia)×Analista;
- erro intra-célula.

A repetibilidade estrita deve corresponder ao erro intra-célula (mesmo dia, peça e analista), não à dispersão agregada de medições feitas por diferentes analistas. A precisão intermediária deve ser calculada com os componentes definidos na especificação teórica, sem incluir a variação entre peças como componente do sistema de medição.

Não reutilizar o estimador ANOVA balanceado nos cenários C02–C04. A opção REML requer implementação ou integração específica, estratégia para componentes na fronteira, diagnóstico de convergência, matriz de covariância, intervalos de confiança e testes independentes.

## 7. Critérios de aceitação para a correção futura

- [ ] T01: o diagnóstico não autoriza `nested` simples com múltiplos analistas por peça.
- [ ] T03: repetibilidade coincide com a referência intra-analista do conjunto sintético, dentro da tolerância justificada.
- [ ] C02: identifica desenho hierárquico-cruzado desbalanceado sem célula vazia.
- [ ] C03: identifica células ausentes e mantém classificação hierárquico-cruzada desbalanceada quando o grafo é conectado.
- [ ] C04: identifica repetições desiguais e não aplica estimadores balanceados.
- [ ] C07: identifica duas componentes conexas e bloqueia o contraste global de analistas.
- [ ] Controle positivo: um desenho genuinamente aninhado continua selecionando o modelo aninhado simples.
- [ ] Testes para combinações de fatores ausentes, analista/equipamento substituto e IDs de peça repetidos entre dias.
- [ ] Typecheck, suíte completa e build aprovados na CI.
- [ ] Testes numéricos contra referência independente para componentes, estimabilidade, fronteira e incerteza.

## 8. Riscos e questões que exigem decisão antes da implementação

1. **Identidade da peça:** confirmar que `partId` é globalmente único entre dias. Se não for, a chave estrutural deve ser composta por dia + peça; colisões podem distorcer a incidência.
2. **Analista versus equipamento:** a regra atual usa `analyst || equipment || 'Operador'`. Confirmar se equipamento pode representar operador ou se deve ser fator separado.
3. **Desenhos com um único analista em cada peça, mas analistas diferentes entre peças:** isso continua sendo aninhamento destrutivo Operador > Peça, não o caso T01.
4. **Dados desbalanceados:** classificação estrutural não garante estimabilidade. A decisão de executar REML deve considerar posto/rank do desenho, conectividade e estimabilidade dos contrastes.
5. **Compatibilidade:** adicionar valores à união de tipos pode afetar páginas, relatórios, armazenamento e integrações; mapear todos os consumidores antes de codificar.

## 9. Limites de governança

Esta proposta não modifica código de produção, não muda o resultado dos testes e não fecha A-AN05-01. A implementação deve ocorrer em branch própria após revisão desta proposta e do contrato de API. O PR #3 continua destinado à caracterização e permanece draft, sem merge.
