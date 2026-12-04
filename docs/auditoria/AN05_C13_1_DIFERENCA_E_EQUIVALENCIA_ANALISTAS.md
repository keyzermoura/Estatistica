# AN-05 — C13-1: especificação conjunta de diferença estatística e equivalência metrológica entre analistas

- **Data:** 2026-12-02
- **Estado:** decisão de escopo confirmada pelo responsável; especificação técnica proposta; limite metrológico ainda pendente.
- **Decisão registrada:** avaliar **ambas** as dimensões — diferença estatística e equivalência metrológica — em análises distintas e complementares.
- **Limite de equivalência:** pendente de definição e aprovação institucional.
- **Escopo:** analistas efetivamente participantes do estudo (efeitos fixos).
- **Fora do escopo:** generalização para população de analistas, aprovação final de D05, execução confirmatória C13 e alteração do motor de produção.

## 1. Decisão e interpretação

A avaliação de Analista terá dois objetivos que não podem ser confundidos:

1. **Diferença estatística:** detectar evidência de que o contraste entre dois analistas observados é diferente de zero.
2. **Equivalência metrológica:** demonstrar que a diferença entre os analistas está contida em uma faixa de equivalência tecnicamente aceitável, previamente definida.

A decisão de avaliar ambas as dimensões foi confirmada. Isso não define que os analistas são equivalentes, nem que existe diferença relevante. O limite de equivalência permanece pendente.

A análise é restrita aos níveis observados. Analista será tratado como efeito fixo para estimar contrastes entre os participantes. Não se estimará, nesta trilha, uma variância populacional de analistas nem se generalizará o resultado para analistas não incluídos.

## 2. Estimando

Para cada par planejado de analistas (i,j), definir o contraste ajustado:

\[
\Delta_{A,ij}=\mu_{A_i}-\mu_{A_j}
\]

O contraste deve ser calculado na escala da característica medida e nas condições do modelo congelado, com ajuste para Dia, Peça e demais termos que efetivamente pertençam ao desenho. A interpretação deve informar unidade, escala, referência e população de itens/condições sobre a qual o contraste é ajustado.

A matriz de contrastes deve ser congelada antes de observar os resultados. Se todos os pares forem relevantes, declarar previamente a família de todos os pares. Se houver comparações específicas planejadas, justificá-las antes da análise.

## 3. Trilha A — teste de diferença estatística

Para cada contraste:

\[
H_{0,D}:\Delta_{A,ij}=0
\qquad
H_{1,D}:\Delta_{A,ij}\ne 0
\]

O resultado será reportado com estimativa, erro-padrão, intervalo de confiança, estatística de teste, graus de liberdade, valor-p e método de ajuste de multiplicidade.

### Interpretação

- Rejeitar (H_{0,D}): há evidência de diferença estatística entre os analistas observados.
- Não rejeitar (H_{0,D}): não foi demonstrada diferença estatística; isso **não** demonstra equivalência.
- A magnitude do contraste e seu intervalo devem sempre acompanhar o valor-p.

Para uma família de comparações entre pares, aplicar controle de multiplicidade previamente especificado (por exemplo, Holm) ou procedimento simultâneo validado. O nível nominal α e a família confirmatória ainda devem ser congelados no plano C13-1; não se presume um valor final nesta entrega.

## 4. Trilha B — teste de equivalência metrológica

### 4.1 Margem de equivalência

Definir uma margem simétrica Δ_A > 0, expressa na mesma unidade do mensurando:

\[
-\Delta_A < \Delta_{A,ij} < +\Delta_A
\]

A margem representa a maior diferença entre analistas considerada metrologicamente aceitável para o uso pretendido. Ela não é estimada a partir dos dados do estudo, não deve ser escolhida para fazer os resultados passarem e não pode ser confundida com desvio-padrão residual ou componente de variância.

A margem pode ser assimétrica se houver justificativa física/metrológica; nesse caso, a hipótese e o procedimento devem ser reespecificados antes da execução. A proposta atual considera margem simétrica apenas como estrutura inicial.

### 4.2 Como estabelecer a margem

A equipe técnica deverá produzir justificativa documentada considerando:
- requisito normativo, regulatório, contratual ou especificação aplicável ao resultado;
- tolerância do produto ou faixa de especificação do mensurando, quando pertinente;
- finalidade do ensaio e consequências de uma diferença entre analistas;
- contribuição máxima admissível do efeito de Analista para o risco de decisão;
- orçamento de incerteza e desempenho requerido do método, sem contar duas vezes componentes já incluídos;
- resolução, faixa de trabalho, unidade e comportamento do método;
- capacidade de detectar a margem com o desenho e número de réplicas disponíveis.

Não adotar automaticamente uma fração fixa da tolerância do produto. Qualquer alocação de parcela da tolerância ao efeito de Analista deve ser justificada por risco, uso pretendido e orçamento de incerteza. Não usar estimativas observadas no próprio estudo para escolher retrospectivamente Δ_A.

### 4.3 Hipóteses TOST

Para margem simétrica Δ_A, o procedimento de dois testes unilaterais (TOST) corresponde a:

\[
H_{0,L}:\Delta_{A,ij}\le -\Delta_A
\qquad
H_{1,L}:\Delta_{A,ij}>-\Delta_A
\]

\[
H_{0,U}:\Delta_{A,ij}\ge +\Delta_A
\qquad
H_{1,U}:\Delta_{A,ij}<+\Delta_A
\]

A equivalência só é concluída quando ambos os testes unilaterais rejeitam suas respectivas hipóteses nulas no nível previamente definido.

Para um único contraste, com α=0,05, a formulação TOST usual equivale a verificar se o IC bilateral de 90% está inteiramente dentro de [-Δ_A,+Δ_A]. Esse exemplo descreve a relação matemática convencional; o nível nominal final e a política para a família de contrastes devem ser aprovados e congelados no protocolo.

### 4.4 Multiplicidade na equivalência

Quando houver vários pares:
- calcular um p-valor TOST por contraste, definido como o maior dos dois p-valores unilaterais;
- controlar a multiplicidade entre os contrastes por procedimento pré-especificado (por exemplo, Holm), ou utilizar procedimento simultâneo validado;
- apresentar intervalos compatíveis com o procedimento familiar escolhido;
- não concluir equivalência geral de todos os analistas com base em um subconjunto de pares selecionado após observar os dados.

Se a pergunta institucional for apenas a afirmação global “todos os pares planejados são equivalentes”, a estrutura de hipótese global e a regra de decisão deverão ser explicitadas como tal. Se forem feitas afirmações individuais sobre pares, o controle de multiplicidade deve proteger essas afirmações individuais.

## 5. Como combinar os resultados sem confundir as conclusões

As duas trilhas devem ser reportadas lado a lado, nunca substituídas uma pela outra.

| Teste de diferença | Teste de equivalência | Interpretação permitida |
|---|---|---|
| Diferença detectada | Equivalência demonstrada | Diferença estatística detectável, mas de magnitude contida na faixa metrologicamente aceitável |
| Diferença detectada | Equivalência não demonstrada | Diferença detectável; aceitabilidade metrológica não demonstrada |
| Diferença não detectada | Equivalência demonstrada | Não foi detectada diferença e há evidência positiva de equivalência |
| Diferença não detectada | Equivalência não demonstrada | Resultado inconclusivo quanto à equivalência; ausência de significância não é prova de igualdade |

A primeira linha é possível: com amostra suficientemente informativa, uma diferença pequena pode ser estatisticamente diferente de zero e, simultaneamente, estar dentro da margem metrológica. Isso não é contradição.

“Equivalência não demonstrada” não significa necessariamente “não equivalente”. Pode decorrer de diferença fora da margem ou de incerteza excessiva. O relatório deverá distinguir estimativa incompatível com a margem de intervalo demasiado amplo para decidir.

## 6. Relação com repetibilidade e precisão intermediária

- A diferença entre analistas é um contraste de efeitos fixos nesta trilha.
- A repetibilidade continua sendo a dispersão residual intra-célula, condicionada às mesmas condições experimentais.
- Diferenças entre analistas não devem ser absorvidas no erro residual para melhorar artificialmente a estimativa de repetibilidade.
- Equivalência entre os analistas observados não elimina a variabilidade residual.
- Esta trilha não estima uma componente populacional de variância de Analista e não sustenta generalização para outros analistas.
- A conclusão de equivalência não deve ser usada isoladamente como declaração de adequação global do sistema de medição.

## 7. Requisitos para desenho e modelo

Antes da execução:
1. identificar nominalmente os analistas participantes por códigos estáveis;
2. definir quais peças/amostras são comuns aos analistas e como a alocação foi feita;
3. definir Cenário A, B ou parcial com base na identidade persistente da peça;
4. congelar o modelo e os termos de ajuste;
5. definir contrastes primários e família de comparações;
6. verificar posto, conectividade e estimabilidade dos contrastes;
7. avaliar se o número de réplicas fornece precisão adequada para a margem Δ_A;
8. especificar tratamento de dados ausentes, falhas, fronteiras e multiplicidade.

O modelo não deve usar apenas uma comparação de médias brutas se o desenho exigir ajuste por dia, peça ou estrutura de medidas repetidas. Contrastes não estimáveis não recebem teste de diferença ou equivalência.

## 8. Ampliação dos cenários de simulação C13-1

Além dos casos gerais T01–T18, acrescentar cenários específicos para diferença e equivalência:

| ID | Verdade geradora | Finalidade | Resultado esperado a avaliar |
|---|---|---|---|
| EQ01 | Δ verdadeira = 0 | Nulo central | Erro tipo I do teste de diferença e comportamento TOST |
| EQ02 | Diferença pequena, diferente de zero e dentro da margem | Diferença estatística e equivalência simultâneas | Poder de detectar diferença e poder de demonstrar equivalência |
| EQ03 | Diferença próxima ao limite interno da margem | Zona limítrofe | Calibração e probabilidade de decisão inconclusiva |
| EQ04 | Diferença exatamente no limite de equivalência | Fronteira da hipótese nula TOST | Controle do erro tipo I de equivalência |
| EQ05 | Diferença fora da margem | Não equivalência | Probabilidade de concluir equivalência indevidamente controlada |
| EQ06 | Diferença muito além da margem | Não equivalência clara | Poder para não demonstrar equivalência e desempenho do teste de diferença |
| EQ07 | Variância residual elevada | Incerteza grande | Aumento adequado de inconclusivos; não declarar equivalência por falta de poder |
| EQ08 | Desbalanceamento e dados ausentes | Estrutura irregular | Cobertura, calibração e estimabilidade preservadas |
| EQ09 | Múltiplos analistas/pares | Família de contrastes | Controle familiar para diferença e equivalência |
| EQ10 | Analista×Dia | Efeito dependente do dia | Robustez do contraste ajustado e impacto sobre equivalência |

Os cenários EQ02–EQ06 só podem ser numericamente congelados após aprovação de Δ_A. Antes disso, podem ser executados apenas como piloto de engenharia, sem decisão confirmatória.

## 9. Critérios de aceitação específicos

| Dimensão | Aprovado | Reprovado | Inconclusivo |
|---|---|---|---|
| Diferença estatística | Erro tipo I, cobertura e multiplicidade atendem aos limites aprovados; estimabilidade correta | Calibração ou estrutura inferencial viola critério obrigatório | Precisão Monte Carlo insuficiente ou limites pendentes |
| Equivalência | TOST e multiplicidade corretamente aplicados; desempenho simulado atende critérios; IC compatível inteiramente dentro da margem aprovada para o contraste | Evidência suficiente de violação dos critérios de calibração, ou contraste fora da margem quando a decisão for sobre equivalência do par | Margem não aprovada, IC cruza a margem, desenho não informativo ou precisão insuficiente |
| Classificação conjunta | As duas conclusões são reportadas independentemente e interpretadas pela tabela da Seção 5 | Uma trilha é omitida ou interpretada como substituta da outra | Uma das trilhas não pode ser avaliada por pendência de parâmetro essencial |

A aceitação do **método** por simulação e a conclusão de **equivalência dos analistas na amostra real** são decisões distintas. A primeira avalia desempenho do procedimento; a segunda aplica o procedimento validado aos dados observados.

## 10. Informação institucional ainda necessária

O limite Δ_A permanece pendente. Para defini-lo, o laboratório deve fornecer ou aprovar:
- característica/mensurando e unidade;
- faixa de trabalho e tolerância/especificação aplicável;
- finalidade e consequência de diferenças entre analistas;
- critério técnico para parcela admissível da tolerância atribuível a Analista;
- eventual requisito normativo ou contratual;
- responsável pela justificativa e autoridade aprovadora.

Sem esses dados, não é tecnicamente defensável propor um valor numérico. Não interrompe a elaboração documental: a arquitetura estatística está definida, mas a simulação confirmatória de equivalência e a conclusão de equivalência permanecem bloqueadas.

## 11. Rastreabilidade e situação

| Elemento | Situação |
|---|---|
| Decisão de avaliar diferença e equivalência | Confirmada pelo responsável nesta interação |
| Analista como efeito fixo dos níveis observados | Proposta para Trilha 1 |
| Estimando de contraste | Definido simbolicamente |
| Teste de diferença | Especificado |
| TOST para equivalência | Especificado |
| Controle de multiplicidade | Requisito definido; método final pendente de congelamento |
| Margem Δ_A | Pendente de definição/aprovação institucional |
| Nível nominal α | Pendente de congelamento no plano |
| Cenários adicionais EQ01–EQ10 | Especificados; grade numérica pendente |
| Simulação confirmatória | Não executada |
| D05 | Não ratificada integralmente |
| C13-1 | Em especificação |
| AN-05 | Não aprovado |

**Conclusão:** C13-1 deverá avaliar simultaneamente, mas em trilhas inferenciais separadas, a existência de diferenças estatísticas e a equivalência metrológica entre os analistas participantes. A escolha foi registrada; a margem metrológica continua pendente. Esta especificação não declara equivalência, não executa a simulação confirmatória, não valida o motor e não altera produção.
