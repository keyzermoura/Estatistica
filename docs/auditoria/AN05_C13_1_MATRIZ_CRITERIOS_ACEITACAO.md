# AN-05 — C13-1: matriz de critérios de aceitação da validação inferencial

- **Data:** 2026-12-02
- **Estado:** proposta técnica para aprovação; não executada.
- **Vinculação:** AN05_C13_1_ESPECIFICACAO_TESTES_PARTICIPANTES.md; AN05_C13_PROTOCOLO_VALIDACAO_INFERENCIAL.md; proposta D05 de finalidade dupla.
- **Escopo:** Trilha 1 — participantes e dias observados.
- **Fora do escopo:** inferência populacional C13-2, aprovação de D05, validação do motor de produção e liberação de AN-05.

## 1. Finalidade

Esta matriz estabelece como classificar os resultados dos casos C13-1-T01 a T18. Ela não escolhe limites metrológicos nem tolerâncias numéricas sem aprovação institucional. Define:
- o que deve ser medido;
- qual evidência sustenta a decisão;
- quando o resultado é aprovado, reprovado ou inconclusivo;
- quais bloqueios impedem a liberação de uma conclusão.

A unidade de decisão é **caso × estimando × método × cenário**. Não aprovar um método globalmente porque teve bom desempenho médio se falhou em uma condição crítica de uso.

## 2. Estados de decisão

| Estado | Regra geral |
|---|---|
| **Aprovado** | Todos os critérios obrigatórios previamente aprovados foram satisfeitos, com precisão Monte Carlo adequada, rastreabilidade completa e sem falha crítica não resolvida. |
| **Reprovado** | Evidência suficiente demonstra violação de pelo menos um critério obrigatório, erro estrutural ou inferência indevidamente liberada. |
| **Inconclusivo** | A evidência não permite decidir: intervalo Monte Carlo cruza o limite, precisão insuficiente, método não aplicável, estimando não identificável, execução incompleta ou falha não caracterizada. |
| **Não aplicável** | O teste não pertence ao cenário/estimando, com justificativa registrada e aprovada. Não equivale a aprovação. |

**Regra de precedência:** erro estrutural, contraste não estimável apresentado como estimável, uso de modelo incompatível com a identidade das peças ou ocultação de falhas determina reprovação do caso afetado, mesmo que métricas agregadas pareçam adequadas.

## 3. Regras estatísticas gerais

### 3.1 Incerteza Monte Carlo

Para proporções — cobertura, erro tipo I, poder, convergência e falhas — reportar numerador, denominador, estimativa e intervalo de confiança binomial (Wilson ou exato, método congelado no plano). O erro-padrão Monte Carlo pode ser apresentado como complemento.

A decisão não deve depender apenas da estimativa pontual:
- **Aprovado:** o intervalo Monte Carlo está inteiramente dentro da faixa de aceitação previamente aprovada.
- **Reprovado:** o intervalo Monte Carlo está inteiramente fora da faixa de aceitação, no sentido de violação.
- **Inconclusivo:** o intervalo cruza o limite, ou a precisão planejada não foi alcançada.

Para métricas em que valores menores são melhores, aplicar a mesma lógica com limite superior. Para poder/cobertura com mínimo requerido, o limite inferior do intervalo é a referência. A direção e a faixa devem estar registradas antes da execução.

### 3.2 Estimativas contínuas

Viés, RMSE e largura de IC devem ser comparados a limites pré-especificados e justificados pela escala e pelo uso metrológico. Quando o valor verdadeiro for zero, não calcular viés relativo; usar viés absoluto. A ausência de limite aprovado impede declarar aprovação metrológica, ainda que os resultados sejam descritivamente reportados.

### 3.3 Multiplicidade

A família de contrastes e o procedimento de controle devem ser definidos antes da execução. Avaliar erro familiar sob nulo global e nulos parciais. A aprovação exige que a regra de multiplicidade planejada seja aplicada integralmente, sem seleção pós-hoc de contrastes.

### 3.4 Falhas e denominadores

Cada réplica simulada deve permanecer rastreável. Relatar:
1. desempenho condicional aos ajustes válidos;
2. proporção de ajustes que geraram resultado válido;
3. desempenho operacional, considerando a política de não liberação quando há falha.

Não excluir silenciosamente não convergência, singularidade, avisos de Hessiana, fronteiras ou intervalos não produzidos. Não atribuir cobertura a uma réplica sem IC válido.

### 3.5 Estimabilidade

Estimabilidade é propriedade do desenho, da parametrização e do estimando, não um atributo de convergência do otimizador. Para cada contraste:
- declarar estimável/não estimável antes de interpretar teste/IC;
- documentar matriz de incidência, posto e confundimentos;
- bloquear p-valor e IC quando não estimável;
- permitir conclusões somente sobre contrastes efetivamente suportados.

## 4. Matriz de aceitação por caso

| Caso | Evidência/métrica primária | Condição de aprovação | Condição de reprovação | Inconclusivo quando |
|---|---|---|---|---|
| T01 — Nulo de Analista | Taxa de erro tipo I e IC Monte Carlo | IC inteiramente dentro da faixa de erro tipo I aprovada; contraste/família corretamente especificados | IC inteiramente fora da faixa ou erro estrutural na hipótese/teste | IC cruza limite ou N insuficiente |
| T02 — Nulo de Dia | Taxa de erro tipo I e IC Monte Carlo | Mesmo critério de T01 para Dia | Mesmo critério de T01 | Mesmo critério de T01 |
| T03 — Contraste de Analista | Viés, RMSE, cobertura, poder e IC do efeito | Métricas atendem limites aprovados; estimativa e IC recuperam o contraste gerador dentro das tolerâncias pré-definidas | Violação demonstrada de limite obrigatório ou cobertura inadequada | Sem diferença relevante definida, precisão insuficiente ou IC cruza limite |
| T04 — Contraste de Dia | Viés, RMSE, cobertura e poder | Métricas atendem limites aprovados | Violação demonstrada | Limites ausentes ou precisão insuficiente |
| T05 — Família de Analista | Erro familiar, cobertura simultânea e ajuste de multiplicidade | Controle familiar atende limite aprovado e todos os contrastes planejados são tratados | Erro familiar acima do limite ou multiplicidade omitida | Precisão Monte Carlo insuficiente |
| T06 — Repetibilidade | Viés/RMSE de variância ou DP residual; cobertura do IC | Estimando residual correto e desempenho dentro dos limites; controle analítico simples reproduzido quando aplicável | Componente residual mistura efeitos sistemáticos ou cobertura/viés viola limite | Método de IC não validado ou limite de desempenho não definido |
| T07 — Cenário A | Identidade da peça, estrutura Peça(Dia), recuperação dos estimandos | Modelo respeita peças distintas por dia e estrutura de incidência; métricas atendem limites | Trata peças distintas como repetidas ou aplica estrutura incompatível | Identidade/estrutura física não documentada |
| T08 — Cenário B | Identidade persistente, dependência intrapeça, tratamento Dia×Peça | Modelo preserva acompanhamento das mesmas peças e separa estabilidade de repetibilidade | Ignora dependência intrapeça ou absorve indevidamente Dia×Peça no residual | Covariância apropriada não foi definida ou comparada |
| T09 — Desbalanceado conectado | Estimabilidade, cobertura, erro tipo I, viés e falhas | Contrastes identificados corretamente; método apropriado ao desbalanceamento atende limites | Usa EMS balanceados como se fossem válidos ou produz inferência errada | Matriz/estimandos não congelados ou baixa precisão |
| T10 — Desconectado | Diagnóstico de incidência e bloqueio de contrastes sem suporte | Contrastes não estimáveis são bloqueados; estimáveis são avaliados individualmente | Emite inferência para contraste não estimável ou classifica incorretamente a estrutura | Não há referência independente para confirmar classificação |
| T11 — Interação omitida | Viés, cobertura e erro tipo I sob interação geradora | Método final inclui/mitiga a interação conforme especificação aprovada e atende limites | Omissão causa violação de critério obrigatório sem salvaguarda | Relevância da interação ou limite de impacto não definido |
| T12 — Interação nula | Erro tipo I, estabilidade e comportamento do ajuste | Sem falso efeito além da faixa aprovada; método não introduz instabilidade crítica | Inflação de erro ou artefato sistemático demonstrado | Precisão Monte Carlo insuficiente |
| T13 — Não convergência | Taxa de falha, diagnóstico, regra de não liberação | Falhas detectadas, registradas e bloqueadas; disponibilidade atende limite aprovado | Falha silenciosa ou estimativa inválida liberada | Frequência/causa não reproduzível ou limite operacional pendente |
| T14 — Singularidade/fronteira | Taxa de fronteira/singularidade, cobertura e política de decisão | Diagnóstico correto; tratamento pré-especificado; inferência atende limites | Aviso ignorado ou resultado inadequado liberado | Política para fronteira ou limite não aprovado |
| T15 — Graus de liberdade | Cobertura/erro tipo I de Satterthwaite/KR quando aplicável | Método aplicável e calibrado nos cenários aprovados | Método usado fora das condições ou falha de calibração demonstrada | Método não suportado ou precisão insuficiente |
| T16 — Multiplicidade | Erro familiar sob nulo global/parcial | Controle familiar dentro da faixa aprovada | Erro familiar excede limite ou família incompleta | Número de réplicas insuficiente |
| T17 — Reprodutibilidade | Repetição com mesma semente, ambiente e configuração | Reproduz dados e resultados dentro de tolerâncias numéricas congeladas | Divergência não explicada ou configuração/seed não reproduzível | Dependências/ambiente não preservados |
| T18 — Não estimabilidade seletiva | Matriz de desenho, estimabilidade por contraste e bloqueios | Classificação contraste a contraste correta; nenhum resultado inferencial para contraste não estimável | Contraste não estimável recebe estimativa/teste/IC como se válido | Falta evidência suficiente para verificar a matriz ou o algoritmo |

## 5. Bloqueios transversais obrigatórios

Qualquer ocorrência abaixo bloqueia a aprovação do caso correspondente e pode reprovar a implementação do método:
- classificador A/B divergente da identidade persistente da peça;
- uso de EMS balanceados em desenho desbalanceado/incompleto;
- erro na matriz de incidência ou no posto/estimabilidade;
- contraste não estimável apresentado com p-valor ou IC;
- repetibilidade contaminada por diferenças de Analista, Dia ou Peça;
- falhas de ajuste omitidas dos denominadores;
- multiplicidade ignorada para família confirmatória;
- método de IC/teste não declarado ou alterado após observar resultados;
- semente, versão, configuração ou resultado bruto não rastreável.

A reprovação deve identificar o alcance: caso, cenário, estimando, método ou implementação. Não generalizar uma falha localizada para todos os cenários sem evidência.

## 6. Limites que precisam de aprovação institucional

| Parâmetro de aceitação | O que deve ser decidido | Justificativa necessária |
|---|---|---|
| Faixa de erro tipo I | Faixa aceitável ao redor do nível nominal, por família de hipóteses | Risco de falso positivo e precisão Monte Carlo |
| Cobertura de IC | Faixa aceitável para IC nominal de 95% | Consequência de sub/sobre cobertura e precisão Monte Carlo |
| Poder mínimo | Poder requerido para cada diferença relevante | Capacidade de detectar diferença metrologicamente importante |
| Diferença relevante de Analista | Escala/unidade e limite de contraste | Especificação técnica, risco do resultado e uso pretendido |
| Diferença relevante de Dia | Limite, se Dia for desfecho de interesse | Relevância operacional e estabilidade temporal |
| Viés/RMSE | Tolerâncias por estimando e escala | Impacto na interpretação e decisão |
| Disponibilidade do ajuste | Taxa mínima de resultado válido | Risco operacional de indisponibilidade |
| Fronteira/singularidade | Política de aceitação, método alternativo ou não liberação | Natureza do componente e comportamento inferencial |
| Precisão Monte Carlo | Largura máxima desejada do IC Monte Carlo | Poder de decisão e custo computacional |
| Reprodutibilidade numérica | Tolerância numérica e artefatos exigidos | Ambiente, otimizadores e precisão de ponto flutuante |

Não preencher esses limites por analogia automática com estudos publicados ou por conveniência computacional. A literatura pode fundamentar propostas, mas a decisão depende do uso metrológico, do risco e do escopo do método.

## 7. Protocolo de congelamento antes da simulação confirmatória

Antes de executar:
1. aprovar estimandos e contrastes primários;
2. definir os cenários e parâmetros geradores;
3. aprovar limites metrológicos e estatísticos;
4. aprovar método, covariância, IC, teste e multiplicidade;
5. definir política de falhas, fronteiras e não estimabilidade;
6. definir precisão Monte Carlo e N por métrica;
7. congelar código, dependências, sementes e plano;
8. produzir hash/versão do plano congelado.

Mudança posterior exige nova versão, justificativa e separação clara entre resultados anteriores e novos. Não reclassificar resultados confirmatórios com limites definidos após observá-los.

## 8. Relatório de decisão por execução

O relatório deverá conter, por caso/estimando/método:
- identificador e versão do plano congelado;
- parâmetros verdadeiros e cenário;
- total de simulações, válidas e falhas;
- estimativa da métrica e IC Monte Carlo;
- limite aprovado e sua justificativa;
- decisão aprovada/reprovada/inconclusiva/não aplicável;
- ocorrências de fronteira, singularidade, Hessiana e não estimabilidade;
- divergências com referência independente;
- responsável técnico, revisor e data da decisão.

## 9. Situação atual e próximos passos

| Elemento | Situação |
|---|---|
| Regras gerais de classificação | Propostas |
| Matriz T01–T18 | Elaborada |
| Limites estatísticos quantitativos | Pendentes de aprovação |
| Limites metrológicos | Dependem de decisão institucional |
| Contrastes primários | Pendentes |
| Plano numérico congelado | Não elaborado |
| Simulação confirmatória | Não executada |
| D05 | Pendente de ratificação |
| PR #7 / C13-1 | Especificação anterior em revisão; esta matriz é entrega separada |
| AN-05 | Não aprovado |

**Conclusão:** a matriz torna explícita a lógica de decisão sem antecipar tolerâncias não aprovadas. O próximo passo é obter as decisões institucionais sobre limites e contrastes; só então congelar o plano numérico C13-1. Esta entrega não executa simulações, não valida o motor e não altera produção.
