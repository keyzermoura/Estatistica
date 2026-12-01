# AN-05 — matriz de decisão D05: fatores, estimandos e generalização

- **Data:** 2026-12-01
- **Estado:** matriz técnica para deliberação; não aprovada como política final nem como critério de aceitação.
- **Vinculação:** AN05-D01 a D05; especificação teórica AN-05; protocolo C13.
- **Escopo:** distinguir (1) estrutura observacional das peças, (2) natureza fixa/aleatória dos fatores e (3) componentes que integram cada estimando metrológico.

## 1. Regra de leitura

Há três decisões independentes:

1. **Estrutura física:** peças distintas por dia (Cenário A: Peça(Dia)); mesmas peças acompanhadas em vários dias (Cenário B: Dia×Peça); ou estrutura parcial/incompleta.
2. **Natureza dos fatores:** fixo, aleatório ou estratégia mista, definida pela pergunta científica e pela população-alvo — não pelo formato da planilha.
3. **Estimando:** repetibilidade, efeito/contraste de fatores específicos, componentes de variância de precisão intermediária, variação entre peças ou estabilidade temporal.

A matriz Peça×Dia, formada a partir do `partId` persistente (D03), classifica a primeira decisão. Ela não decide automaticamente as outras duas.

## 2. Matriz de natureza dos fatores

| Fator | Tratamento fixo — quando faz sentido | Tratamento aleatório — quando faz sentido | Pergunta/estimando resultante | Cautela |
|---|---|---|---|---|
| Dia | Os dias específicos do estudo são os únicos níveis de interesse; deseja-se comparar ou ajustar diferenças entre esses dias | Os dias observados são amostra de uma população/período operacional mais amplo e deseja-se estimar variabilidade entre dias | Fixo: contrastes entre dias observados. Aleatório: componente de variância entre dias, condicionado ao plano de amostragem | Poucos dias limitam a estimação de variância e a generalização temporal |
| Analista | O interesse é comparar os analistas nominalmente participantes, sem generalizar além deles | Os participantes representam uma amostra defensável da população de analistas qualificados à qual se deseja generalizar | Fixo: diferenças/contrastes entre analistas nomeados. Aleatório: variância entre analistas da população-alvo | Não chamar um conjunto de conveniência de amostra representativa. Identidade ausente bloqueia a análise multi-analista (D01) |
| Peça | Peças de referência específicas são o alvo e os efeitos individuais dessas peças interessam | As peças são amostra de uma população de itens/dispositivos e se deseja caracterizar variação entre unidades | Efeito/contraste de peças ou variância entre peças | Variação entre peças é variação do produto; não compõe automaticamente GRR. A identidade física deve ser persistente (D03) |
| Equipamento | Comparar equipamentos específicos selecionados | Estimar variabilidade entre equipamentos de uma população amostrada | Contrastes entre equipamentos ou componente entre equipamentos | Por padrão é metadado/condição, não fator automático (D02). Só incluir com objetivo e incidência estimável |
| Interações | Estimar diferenças específicas entre combinações dos níveis observados | Estimar variabilidade de interação na população de fatores amostrados | Contrastes de interação ou componentes como Dia×Analista, Peça×Analista etc. | Só incluir componentes justificadas pelo modelo, delineamento e objetivo. Não estimar termos sem replicação/incidência suficiente |

## 3. Estratégias possíveis

### Estratégia F — fatores de interesse fixos

Usar quando a pergunta é restrita aos níveis deliberadamente escolhidos (por exemplo, os analistas A1, A2 e A3 que participaram do estudo).

- Estimandos principais: médias ajustadas e contrastes entre os níveis observados; repetibilidade residual.
- Não autoriza afirmar que a variância estimada representa todos os analistas ou todos os dias do laboratório.
- Para precisão intermediária, a conclusão fica condicionada aos níveis e condições incluídos; não extrapolar para outros níveis sem fundamento.
- Testes/IC de efeitos fixos exigem método inferencial compatível com a estrutura hierárquica e com as hipóteses efetivamente formuladas.

### Estratégia R — fatores aleatórios

Usar quando os níveis observados são amostra de uma população-alvo explicitamente definida (por exemplo, analistas qualificados elegíveis e dias de rotina dentro de um período definido).

- Estimandos principais: componentes de variância da população amostrada, além da repetibilidade residual.
- A generalização depende de um plano de amostragem defensável, representatividade, independência/estrutura de dependência e número de níveis adequado.
- Não basta declarar Analista ou Dia como aleatório para obter generalização. Conveniência, seleção dirigida ou poucos níveis podem limitar severamente a interpretação.
- Componentes na fronteira, não estimáveis ou instáveis devem ser reportados como tais, sem truncamento silencioso nem afirmação de ausência de efeito.

### Estratégia M — estratégia mista / dupla finalidade

Pode ser adequada quando se deseja, simultaneamente, (a) avaliar diferenças entre os participantes específicos e (b) estimar variabilidade para uma população operacional mais ampla.

- A especificação deve dizer quais fatores entram como efeitos fixos e quais como aleatórios, quais contrastes são de interesse e qual população cada componente representa.
- Uma possibilidade é tratar níveis específicos como efeitos fixos e outros fatores de amostragem como aleatórios; outra é modelar a população de analistas aleatoriamente e apresentar predições/BLUPs com suas incertezas. Essas abordagens não são intercambiáveis.
- Não duplicar o mesmo fator como fixo e aleatório sem uma parametrização identificável e um estimando explícito.
- “Dupla finalidade” pode exigir análises complementares previamente planejadas, em vez de forçar um único modelo a responder perguntas incompatíveis.
- Os resultados devem separar claramente contrastes dos participantes observados e inferências sobre a população-alvo.

## 4. Matriz dos estimandos metrológicos

| Estimando | Definição operacional proposta | Componentes/fatores que podem contribuir | O que excluir ou separar |
|---|---|---|---|
| Repetibilidade | Variância entre repetições dentro da mesma célula experimental, mantendo constantes peça, analista, dia e demais condições relevantes | Erro residual dentro de peça×analista×dia (e equipamento/condição se variar dentro da célula, o que normalmente não deveria ocorrer) | Diferenças entre analistas, dias, peças ou interações entre essas condições |
| Precisão intermediária | Variabilidade de resultados no laboratório sob o conjunto de condições rotineiras que o protocolo pretende representar | Componentes de Dia, Analista e interações relevantes; equipamento/calibração/ambiente apenas se estiverem no escopo e forem amostrados/variados de forma apropriada | Variação entre peças como componente de GRR; efeitos não estudados ou não identificáveis |
| Reprodutibilidade entre laboratórios | Variabilidade sob condições de laboratórios diferentes, se o estudo incluir laboratórios e delineamento apropriado | Laboratório e interações pertinentes, segundo protocolo próprio | Não inferir de diferenças entre analistas dentro de um único laboratório |
| Variação entre peças | Dispersão real entre unidades da população de itens | Peça (e estrutura Dia×Peça, quando acompanhada) | Não somar automaticamente ao erro do sistema de medição |
| Estabilidade temporal da peça | Mudança/variabilidade da resposta da mesma peça ao longo do tempo | Dia×Peça e estrutura de repetição/covariância temporal pertinente | Não confundir automaticamente com repetibilidade nem com componente de operador |
| Efeito de analista | Diferença sistemática entre analistas específicos ou dispersão na população de analistas | Analista e interações com Dia/Peça, conforme fixo/aleatório e estimabilidade | Não substituir por equipamento; não interpretar efeito fixo como variância populacional |

**Regra conservadora:** precisão intermediária não é uma soma universal de todos os componentes não residuais. A inclusão deve corresponder às condições que variam na rotina-alvo e à definição prévia do mensurando/estimando. No Cenário B, Dia×Peça pode representar evolução/estabilidade da peça, não necessariamente variação do sistema de medição.

## 5. Relação entre estrutura física e fatores

| Padrão observado de `partId` | Classificação física | Consequência |
|---|---|---|
| Cada `partId` aparece em exatamente um dia | Cenário A: Peça(Dia) | Candidato ao modelo hierárquico A, com Analista cruzado; não usar modelo Dia>Peça>Réplica simples |
| O mesmo `partId` aparece em mais de um dia | Cenário B: Peça acompanhada / Dia×Peça | Candidato ao modelo fatorial/repetido B; preservar dependência da mesma peça ao longo do tempo |
| Parte das peças reaparece e parte não, ou há dias/células ausentes | Cruzamento parcial/incompleto | Não forçar A ou B balanceado; avaliar matriz de incidência, conectividade, covariância e estimabilidade |
| `partId` ausente, duplicado de forma ambígua ou inconsistente | Estrutura indeterminada | Bloquear classificação automática e encaminhar para correção baseada em fonte confiável |

A classificação deve ser calculada por validação e identidade persistente `validationId + partId`. O dia não integra a identidade da peça (D03).

## 6. Perguntas que precisam ser respondidas para ratificar D05

1. **População-alvo de analistas:** os analistas participantes são os únicos sobre os quais se deseja concluir, ou representam uma amostra da população de analistas qualificados do laboratório?
2. **População-alvo de dias:** os dias específicos são condições fixas do estudo, ou representam dias de rotina de um período operacional mais amplo?
3. **Peças:** são peças de referência específicas ou amostra de uma população de dispositivos? A variação entre peças será descrita separadamente da precisão do sistema?
4. **Finalidade da conclusão:** pretende-se apenas caracterizar os participantes observados, generalizar para a rotina do laboratório, ou produzir ambas as saídas com estimandos separados?
5. **Equipamento:** será mantido constante/documentado ou existe objetivo explícito de estimar efeito/variabilidade entre equipamentos?

As respostas devem ser documentadas no protocolo do estudo; não podem ser inferidas apenas dos dados disponíveis.

## 7. Recomendação técnica provisória (não é decisão ratificada)

Não selecionar um único tratamento fixo/aleatório sem a definição da população-alvo. Se a finalidade institucional combinar avaliação dos analistas participantes com uma declaração de precisão intermediária para a rotina, considerar a Estratégia M, desde que o plano de seleção dos analistas/dias sustente a generalização. Se não houver amostragem representativa, restringir a inferência aos níveis observados e declarar essa limitação.

Manter equipamento como metadado por padrão (D02). Definir repetibilidade estritamente dentro da célula peça×analista×dia. Relatar variação entre peças e estabilidade temporal separadamente. Não incluir automaticamente todas as interações na precisão intermediária.

## 8. Consequências para C13 e implementação

Antes de executar C13 como validação inferencial confirmatória, congelar:
- cenário físico A/B/parcial;
- natureza fixa/aleatória de cada fator;
- população-alvo e plano de amostragem;
- estimandos primários e secundários;
- modelo/covariância e método inferencial candidatos;
- critérios de elegibilidade para cada estimando;
- política de resultados negativos, fronteira, não convergência e não estimabilidade.

C08–C12 continuam evidências exploratórias limitadas. A matriz não valida cobertura, testes, IC, método REML em todos os desenhos nem código TypeScript.

**Estado final deste artefato:** matriz documental produzida para apoiar a deliberação D05. D05 continua pendente; A-AN05-01 continua aberto. Nenhuma alteração de código de produção, dado ou configuração estatística foi realizada.
