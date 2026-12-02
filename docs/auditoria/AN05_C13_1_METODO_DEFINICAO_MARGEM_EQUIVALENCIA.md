# AN-05 / C13-1 — Método para estabelecer a margem de equivalência entre analistas

**Identificador:** AN05-C13-1-MET-EQ  
**Estado:** proposta metodológica para decisão institucional  
**Escopo:** equivalência metrológica entre os analistas observados no estudo AN-05  
**Dependências:** `AN05_C13_1_ESPECIFICACAO_TESTES_PARTICIPANTES.md`; `AN05_C13_1_MATRIZ_CRITERIOS_ACEITACAO.md`; `AN05_C13_1_DIFERENCA_E_EQUIVALENCIA_ANALISTAS.md`

## 1. Objetivo e decisão ainda não tomada

Este documento estabelece um método rastreável para determinar a margem de equivalência metrológica, denotada por `Δ_A`, usada na comparação dos efeitos médios dos analistas observados.

A margem numérica permanece **PENDENTE**. Este documento não escolhe um percentual universal, não calcula uma margem sem os dados técnicos do mensurando e não declara equivalência entre analistas.

A margem deve ser definida e aprovada antes da análise confirmatória dos resultados de equivalência. Não é permitido estimá-la a partir dos próprios contrastes observados, ajustá-la após conhecer os resultados ou escolhê-la para obter aprovação.

## 2. O que a margem representa

Para cada par de analistas observados (i,j), o estimando é o contraste ajustado:

\[
\Delta_{A,ij}=\mu_{A_i}-\mu_{A_j}.
\]

A margem representa o maior deslocamento médio entre dois analistas que a instituição considera tecnicamente irrelevante para o uso pretendido do resultado, dentro das condições e da população de itens cobertas pelo estudo.

No caso simétrico:

\[
-\Delta_A < \Delta_{A,ij} < +\Delta_A.
\]

Se o requisito técnico for assimétrico, devem ser definidas margens direcionais distintas:

\[
-\Delta_A^- < \Delta_{A,ij} < +\Delta_A^+.
\]

A margem é aplicada ao **contraste de efeitos médios ajustados** entre analistas. Não é, por si só:

- a tolerância total do produto ou do mensurando;
- o desvio-padrão residual de repetibilidade;
- o desvio-padrão de uma população de analistas;
- a incerteza expandida do resultado;
- o erro máximo permitido do equipamento;
- uma estimativa de componente de variância aleatória.

A trilha C13-1 considera os analistas observados como efeitos fixos. Portanto, a conclusão não deve ser generalizada automaticamente para todos os analistas atuais ou futuros da instituição.

## 3. Princípio de derivação

A margem deve ser derivada de um requisito externo ao resultado do estudo: uso pretendido, especificação funcional/normativa/contratual, risco da decisão e orçamento metrológico.

O raciocínio recomendado é:

1. identificar a característica medida, unidade, faixa de trabalho e regra de decisão;
2. identificar a tolerância ou limite funcional aplicável ao mensurando;
3. determinar qual parcela dessa tolerância pode ser consumida pelo efeito sistemático entre analistas, sem comprometer a decisão;
4. verificar a compatibilidade dessa parcela com o orçamento de incerteza e com outras fontes de erro;
5. avaliar consequências de falsa aceitação e falsa rejeição;
6. documentar a justificativa, aprovar a margem e congelá-la no protocolo.

A margem deve ser suficientemente pequena para proteger o uso pretendido, mas suficientemente justificável e mensurável pelo desenho. Se o desenho não tiver capacidade para demonstrar a margem tecnicamente necessária, a solução é melhorar o desenho ou o processo de medição — não alargar a margem para facilitar a aprovação.

## 4. Método principal — alocação a partir da tolerância do mensurando

Quando existir tolerância funcional ou especificação válida para a característica, usar a tolerância como ponto de partida, não como margem automática.

Se os limites forem bilaterais, com limite inferior (L) e superior (U), a largura da tolerância é:

\[
T=U-L.
\]

A instituição deve estabelecer, por análise de risco e orçamento metrológico, um limite admissível específico para o contraste entre analistas, (B_A). Então:

\[
\Delta_A=B_A.
\]

Quando a justificativa for expressa como uma alocação de tolerância, pode-se documentar:

\[
B_A=q_A\,T,
\]

em que (q_A) é uma fração de alocação **específica e justificada para o processo**, e não um valor padrão. O documento de aprovação deve explicar de onde vem (q_A), quais outras fontes consomem a tolerância e por que a alocação não causa dupla contagem.

Não se deve presumir que a margem adequada seja 10%, 20%, 30% ou qualquer outra fração fixa de (T). Um percentual só é aceitável se resultar de uma justificativa técnica documentada e aprovada.

### 4.1 Exemplo meramente didático

Suponha, apenas para ilustrar a operação matemática, uma característica com tolerância bilateral de largura (T=0{,}40\,\text{mm}). Se uma análise institucional independente justificasse reservar (B_A=0{,}04\,\text{mm}) para o contraste médio entre analistas, a margem seria:

\[
\Delta_A=0{,}04\,\text{mm}.
\]

Os valores são hipotéticos e **não constituem recomendação nem limite aprovado para o AN-05**. O exemplo não autoriza adotar 10% da tolerância como regra geral.

### 4.2 Limites unilaterais ou assimétricos

Para uma característica com apenas limite superior ou inferior, não se deve inventar uma tolerância bilateral. A margem deve ser derivada da distância funcional relevante, do risco de ultrapassar o limite e da direção em que o viés entre analistas pode alterar a decisão.

Se a consequência de um deslocamento positivo for diferente da consequência de um deslocamento negativo, aprovar margens distintas `Δ_A+` e `Δ_A−`. O protocolo estatístico deve refletir essa assimetria, inclusive nas hipóteses unilaterais do TOST.

## 5. Método complementar — orçamento de incerteza e capacidade de medição

A alocação deve ser confrontada com o orçamento de incerteza aplicável ao método. A análise deve considerar, conforme pertinente:

- repetibilidade;
- efeitos de dia e condições ambientais;
- efeitos de analista;
- equipamento, resolução e calibração;
- preparação, posicionamento e fixação da amostra;
- método, algoritmo e processamento;
- heterogeneidade ou estabilidade do item;
- outras fontes relevantes para o uso pretendido.

O efeito entre analistas não deve ser contado duas vezes. Se a contribuição de analista já estiver incluída em uma estimativa de incerteza ou em uma regra de decisão, a instituição deve explicitar como a margem de equivalência se relaciona com esse tratamento.

A incerteza expandida não deve ser simplesmente adotada como `Δ_A`. A margem é um limite de aceitabilidade para o contraste médio; a incerteza caracteriza a dispersão associada ao resultado/estimativa. São conceitos diferentes.

A comparação deve verificar se o estudo tem precisão suficiente para avaliar a margem aprovada. A margem não deve ser ampliada apenas porque o intervalo de confiança obtido é largo.

## 6. Método baseado no risco da decisão

Quando a tolerância não for suficiente para definir a margem, ou quando o risco de decisão for o principal determinante, elaborar análise de risco documentada.

A análise deve identificar:

- decisão que utiliza o resultado (conformidade, classificação, liberação, investigação ou outra);
- proximidade típica dos resultados aos limites de decisão;
- consequência de deslocamento sistemático entre analistas;
- gravidade e probabilidade de decisões incorretas;
- possibilidade de confirmação, repetição ou revisão independente;
- controles compensatórios existentes;
- risco residual aceitável e autoridade responsável por aceitá-lo.

A margem deve ser escolhida para que o deslocamento médio entre analistas, dentro do intervalo aceito, não comprometa a finalidade da medição. Se isso não puder ser demonstrado, deve-se adotar margem mais restritiva, alterar o processo ou definir controles adicionais.

## 7. Hierarquia de evidências para justificar a margem

Usar, preferencialmente, nesta ordem:

1. requisito normativo, regulatório, contratual ou especificação funcional aplicável à característica;
2. requisito validado de uso pretendido e regra de decisão institucional;
3. análise de risco aprovada para a decisão suportada pela medição;
4. orçamento de incerteza e alocação metrológica aprovada;
5. estudos históricos independentes, desde que pertinentes, rastreáveis e não selecionados para favorecer o resultado;
6. julgamento técnico documentado, quando as fontes anteriores não determinarem um valor, com justificativa, limitações e aprovação formal.

Literatura ou práticas de outros laboratórios podem apoiar a justificativa, mas não substituem a avaliação do mensurando, método, faixa e uso específicos da FUNED.

## 8. Requisitos mínimos do registro de definição de Δ_A

Antes de executar a simulação confirmatória de equivalência, preencher e aprovar um registro contendo:

| Campo | Conteúdo requerido |
|---|---|
| Mensurando/característica | Nome inequívoco da característica |
| Método e procedimento | Identificação e versão |
| Unidade e faixa | Unidade, faixa de trabalho e condições |
| Uso pretendido | Decisão suportada pelo resultado |
| Especificação | Limites funcionais/normativos/contratuais e fonte |
| Regra de decisão | Como o resultado é interpretado |
| Risco | Consequências de falsa aceitação/rejeição |
| Orçamento metrológico | Fontes consideradas e prevenção de dupla contagem |
| Margem | `Δ_A` ou margens direcionais, com unidade |
| Justificativa | Derivação reproduzível e fontes |
| Escopo | Analistas, dias, itens e condições abrangidos |
| Aprovação | Responsável técnico, qualidade e autoridade institucional definida |
| Vigência | Data, versão e gatilhos para reavaliação |

Se houver mais de uma característica, faixa ou método, não presumir que uma única margem se aplique a todos. A margem deve ser definida por mensurando e condição, salvo justificativa formal para agrupamento.

## 9. Regras estatísticas após a aprovação da margem

Para cada contraste entre analistas:

- teste de diferença: (H_0:\Delta_{A,ij}=0) versus (H_1:\Delta_{A,ij}\ne0);
- equivalência simétrica: (H_{0,L}:\Delta_{A,ij}\le-\Delta_A) e (H_{0,U}:\Delta_{A,ij}\ge+\Delta_A);
- equivalência assimétrica: usar os limites aprovados (-\Delta_A^-) e (+\Delta_A^+).

Para um contraste isolado, com TOST a `α=0,05`, a demonstração convencional de equivalência corresponde a um intervalo bilateral de 90% inteiramente contido na margem simétrica. A política final de significância e multiplicidade deve ser congelada no protocolo.

Para múltiplos pares, definir previamente a família de inferências e o controle de multiplicidade. Não interpretar intervalos não ajustados como simultâneos quando a decisão exige controle familiar. A correção deve ser coerente com os testes e intervalos reportados.

A não rejeição do teste de diferença não demonstra equivalência. A equivalência só é demonstrada se os dois testes unilaterais forem aprovados conforme o plano predefinido.

## 10. Portão de decisão antes da simulação confirmatória

| Etapa | Condição | Resultado se não atendida |
|---|---|---|
| G1 — Mensurando | Característica, unidade, faixa e método identificados | Bloquear |
| G2 — Uso | Uso pretendido e regra de decisão documentados | Bloquear |
| G3 — Base técnica | Tolerância, risco e/ou orçamento avaliados | Bloquear |
| G4 — Margem | Valor numérico e unidade justificados | Bloquear |
| G5 — Aprovação | Aprovação institucional registrada | Bloquear |
| G6 — Plano estatístico | α, multiplicidade, IC e cenários congelados | Bloquear |
| G7 — Capacidade | Desenho e precisão Monte Carlo adequados à margem | Reavaliar desenho |

Somente após todos os portões aplicáveis serem atendidos poderá ser executada a etapa confirmatória de simulação de equivalência (EQ02–EQ06 e cenários adicionais definidos no protocolo). Simulações exploratórias anteriores devem ser identificadas como exploratórias e não podem ser usadas como evidência confirmatória.

## 11. Dados ainda necessários para obter um valor numérico

Para cada característica do AN-05, ainda são necessários:

1. nome do mensurando e unidade;
2. faixa de trabalho;
3. tolerância ou limites de especificação, se existirem;
4. norma, requisito ou documento que fundamenta os limites;
5. uso pretendido do resultado e regra de decisão;
6. orçamento de incerteza disponível ou fontes metrológicas relevantes;
7. risco associado a deslocamentos entre analistas;
8. identificação de quem tem autoridade para aprovar a margem.

Sem esses elementos, qualquer valor numérico seria arbitrário.

## 12. Relação com as decisões e entregas existentes

Este documento complementa a especificação C13-1 e a matriz de critérios de aceitação. Ele formaliza o método para estabelecer a margem, mas não substitui:

- a decisão institucional sobre os fatores e estimandos de D05;
- a aprovação do valor numérico de `Δ_A`;
- o congelamento integral do protocolo confirmatório;
- a execução de C13;
- a revisão e aprovação dos resultados de AN-05.

## 13. Conclusão e estado

**Estado da margem:** PENDENTE — nenhum valor numérico aprovado.  
**Estado da equivalência:** NÃO AVALIADA — não há declaração de equivalência.  
**Estado de C13:** NÃO EXECUTADO — simulação confirmatória bloqueada até aprovação dos critérios.  
**Estado de AN-05:** NÃO APROVADO.  
**Produção:** nenhuma alteração no motor de análise.

A próxima decisão institucional necessária é fornecer os dados do mensurando e do uso pretendido para cada característica, permitindo elaborar uma proposta de margem fundamentada, sem presumir percentuais universais.
