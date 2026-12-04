# AN-05 / C13-1 — Ficha de caracterização do mensurando e definição de Δ_A

**Identificador:** AN05-C13-1-FICHA-MENSURANDO  
**Estado:** ficha técnica preparatória — preenchimento institucional pendente  
**Vinculação:** PR #10 — método para definição da margem de equivalência  
**Finalidade:** preparar a definição documentada da margem de equivalência entre analistas sem atribuir limites não aprovados.

## 1. Resultado da análise documental disponível

A documentação e os registros de planejamento recuperados para AN-05 permitem afirmar:

| Elemento | Situação identificada | Consequência |
|---|---|---|
| Natureza da medição | Dimensional | A margem deverá ser expressa em unidade dimensional compatível |
| Unidade indicada | mm | Unidade de referência preliminar |
| Identificação do mensurando | Símbolo genérico (Y) | Não permite ainda vincular a margem a uma característica física específica |
| Característica física | Não identificada na especificação consultada | Pendente |
| Valor nominal | Não identificado | Pendente |
| Faixa de trabalho | Não identificada | Pendente |
| Limites/tolerância aplicável | Não identificados | Pendente |
| Uso pretendido/regra de decisão | Não suficientemente caracterizados | Pendente |
| Margem numérica Δ_A | Não aprovada | Não executar confirmação de equivalência |

**Conclusão:** não há base documental suficiente para atribuir valor numérico a Δ_A. A unidade mm, isoladamente, não define uma margem tecnicamente válida.

## 2. Valores de cenários simulados — interpretação correta

O planejamento anterior do cenário AN05-T03 registrou deslocamentos de analista de −0,04 mm, 0 mm e +0,04 mm, além de repetição de ±0,01 mm. Também foram mencionadas variâncias de referência de 0,0014 mm² e 0,0002 mm².

Esses números devem ser tratados exclusivamente como parâmetros de cenário/planejamento, conforme a origem de cada registro. Não são:

- tolerância do mensurando;
- erro máximo permitido;
- margem de equivalência aprovada;
- estimativa empírica confirmada de efeito de analista;
- estimativa de repetibilidade validada.

Não converter os deslocamentos simulados em Δ_A, nem usar a dispersão planejada para justificar uma margem que torne o cenário aprovado.

## 3. Primeiro estimando a caracterizar

Para a trilha de equivalência entre analistas observados, manter como estimando primário o contraste de efeitos médios ajustados entre cada par de analistas, sob o modelo e o desenho considerados estimáveis:

\[
\Delta_{A,ij}=\mu_{A_i}-\mu_{A_j}.
\]

A comparação deve controlar os fatores previstos no desenho (por exemplo, dia e peça, quando aplicáveis e estimáveis). O efeito de analista não deve ser absorvido pelo erro residual.

A repetibilidade permanece associada à variação residual intra-célula definida pelo protocolo. A margem Δ_A não deve ser confundida com o desvio-padrão de repetibilidade.

## 4. Ficha a preencher para cada característica

Uma ficha independente deve ser preenchida para cada característica física ou grupo tecnicamente justificável.

| Campo | Preenchimento requerido |
|---|---|
| Código da característica | Identificador inequívoco |
| Nome físico do mensurando | Ex.: dimensão efetivamente medida, sem usar apenas “Y” |
| Definição operacional | Como o mensurando é materialmente definido |
| Unidade | mm ou outra unidade aplicável |
| Valor nominal | Valor nominal e fonte |
| Faixa de trabalho | Limites inferior e superior efetivamente cobertos |
| Resolução | Resolução do sistema de medição |
| Método/procedimento | Código, versão e condições |
| Especificação aplicável | Norma, requisito funcional ou contrato |
| Limite inferior/superior | Valores e natureza dos limites |
| Regra de decisão | Como o resultado é usado para concluir |
| Uso pretendido | Decisão técnica que depende da medição |
| Consequência do deslocamento | Risco de deslocamento positivo e negativo |
| Fontes de incerteza | Componentes relevantes e evidências |
| Orçamento disponível | Documento, versão e premissas |
| Proposta de Δ_A | Valor e unidade, somente após justificativa |
| Aprovação | Responsáveis e registro formal |

## 5. Método de decisão para preencher Δ_A

Aplicar a sequência:

1. **Identificar a especificação:** localizar o requisito que limita a característica, sem presumir que todo valor nominal tenha tolerância bilateral.
2. **Definir o uso:** identificar qual decisão depende do resultado e como o deslocamento entre analistas poderia alterá-la.
3. **Analisar risco:** avaliar consequências de falsa aceitação/rejeição e a proximidade esperada dos resultados aos limites.
4. **Alocar contribuição admissível:** estabelecer, com justificativa, o maior contraste médio entre analistas que não compromete o uso pretendido.
5. **Confrontar o orçamento de incerteza:** verificar coerência e evitar dupla contagem do efeito de analista.
6. **Verificar capacidade do estudo:** confirmar que o desenho e a precisão estatística podem demonstrar a margem necessária.
7. **Aprovar e congelar:** registrar valor, unidade, justificativa, autoridade, versão e data antes da análise confirmatória.

A margem deve resultar de requisitos técnicos e risco, não da amplitude dos efeitos observados ou simulados.

## 6. Regras para mais de uma característica

Não usar uma única margem em mm para características distintas apenas porque compartilham a mesma unidade. Dimensões diferentes podem ter tolerâncias, escalas, usos e riscos diferentes.

Quando houver várias características:

- definir Δ_A por característica;
- avaliar separadamente faixa e condição de medição;
- justificar formalmente qualquer agrupamento;
- considerar multiplicidade estatística quando várias características/contrastes compuserem a mesma família de inferências;
- não selecionar apenas a característica que produza resultado mais favorável.

## 7. Critérios de bloqueio

A definição numérica e a simulação confirmatória permanecem bloqueadas se qualquer condição essencial estiver ausente:

- característica física não identificada;
- unidade ou faixa não definida;
- requisito/tolerância sem fonte ou justificativa de uso;
- regra de decisão não descrita;
- risco e orçamento metrológico não avaliados;
- margem sem justificativa ex ante;
- aprovação institucional não registrada;
- plano estatístico e multiplicidade não congelados.

A falta de tolerância formal não autoriza inventá-la. Nesse caso, a instituição deverá estabelecer requisito de desempenho a partir do uso pretendido e da análise de risco, com aprovação documentada.

## 8. Registro de decisão

| Decisão | Estado atual |
|---|---|
| Unidade dimensional de referência | mm — identificada no planejamento |
| Mensurando físico específico | Pendente |
| Nominal e faixa | Pendentes |
| Tolerância/requisito funcional | Pendente |
| Uso pretendido e regra de decisão | Pendente |
| Orçamento de incerteza aplicável | Pendente |
| Δ_A numérico | Pendente |
| Aprovação institucional | Pendente |
| Simulação confirmatória de equivalência | Bloqueada |

## 9. Encaminhamento

O próximo trabalho técnico é vincular o símbolo genérico (Y) à característica física efetivamente medida no AN-05 e completar a ficha com sua especificação e uso pretendido.

Até que isso ocorra, manter os cenários T03 e demais cenários com seus valores de planejamento, sem reinterpretá-los como limites de aceitação. Após a caracterização, elaborar uma proposta de Δ_A específica para a característica, submetê-la à aprovação e somente então congelar os cenários confirmatórios de equivalência.

**Estado do AN-05:** não aprovado.  
**Estado de C13:** não executado.  
**Estado da equivalência entre analistas:** não avaliada.  
**Produção:** nenhuma alteração no motor de análise.
