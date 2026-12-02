# AN-05 — C13-1: especificação dos testes de validação inferencial dos participantes observados

- **Data:** 2026-12-02
- **Estado:** especificação proposta; não executada nem aprovada como critério final.
- **Escopo:** Trilha 1 — inferência restrita aos analistas e dias efetivamente observados.
- **Vinculação:** D05, C13 e AN05_PROPOSTA_D05_FINALIDADE_DUPLA.md.
- **Fora do escopo:** generalização populacional (C13-2), validação do motor TypeScript e liberação de AN-05.

## 1. Objetivo e princípio de interpretação

C13-1 verificará se os métodos candidatos produzem inferência calibrada para: (a) contrastes entre analistas participantes; (b) contrastes entre dias observados, quando forem objeto de interesse; (c) repetibilidade residual dentro da célula experimental; e (d) dados balanceados, desbalanceados e incompletos.

A conclusão é condicionada aos níveis observados. Não se poderá afirmar que os resultados representam todos os analistas qualificados, todos os dias de rotina ou períodos futuros.

Analista e Dia serão efeitos fixos para as perguntas de contraste dos níveis observados. Outros termos, como Peça, poderão ser efeitos de controle ou aleatórios de nuisance somente se a estrutura física, o plano de amostragem e o estimando justificarem. A classificação deve ser declarada por fator e por modelo.

## 2. Perguntas e estimandos confirmatórios

| ID | Pergunta | Estimando | Resultado |
|---|---|---|---|
| Q01 | Há diferença entre analistas participantes? | Contrastes ajustados entre níveis fixos de Analista | Estimativas, IC e testes planejados |
| Q02 | Há diferença entre dias observados? | Contrastes ajustados entre níveis fixos de Dia | Estimativas, IC e testes planejados |
| Q03 | Qual a repetibilidade nas condições do estudo? | Variância residual intra-célula e desvio-padrão residual | Estimativa e IC |
| Q04 | A inferência mantém calibração sob ausência de efeito? | Erro tipo I de cada família de hipóteses | Taxa e incerteza Monte Carlo |
| Q05 | Detecta diferenças relevantes? | Poder para contrastes de magnitude pré-definida | Poder e incerteza Monte Carlo |
| Q06 | Mantém desempenho com dados incompletos? | Os mesmos estimandos, se estimáveis | Cobertura, erro tipo I, poder e falhas |
| Q07 | O que ocorre quando a incidência não sustenta o contraste? | Classificação de estimabilidade | Bloqueio correto de inferência não estimável |

## 3. Estrutura dos modelos

### 3.1 Regra geral

O modelo conterá média/intercepto, efeitos fixos de Analista e Dia conforme os contrastes planejados, estrutura de Peça coerente com o Cenário A/B/parcial, interações fixas apenas quando fizerem parte da pergunta e forem estimáveis, e termo residual compatível com a unidade de repetição.

Não existe uma fórmula única para todos os desenhos. A fórmula, matriz de desenho e estrutura de covariância devem ser versionadas por cenário.

### 3.2 Cenário A — peças distintas por dia

Peça é aninhada em Dia (Peça(Dia)). Analista pode estar cruzado com Dia e peças se todos os analistas medirem as peças correspondentes. Preservar a hierarquia. Não modelar como se fossem as mesmas peças acompanhadas ao longo dos dias.

### 3.3 Cenário B — mesmas peças acompanhadas

As mesmas peças físicas aparecem em mais de um dia. Preservar a correlação intrapeça. Dia×Peça pode representar mudança específica da peça e não deve ser absorvida automaticamente no erro residual. A covariância deve ser explicitada e sua adequação avaliada.

### 3.4 Desenhos parciais/incompletos

Antes do ajuste:
- construir matriz de incidência;
- verificar células, réplicas e níveis observados;
- examinar conectividade relevante;
- avaliar posto da matriz de efeitos fixos e estimabilidade de cada contraste;
- identificar confundimento estrutural.

Não aplicar EMS balanceados. Desconexão não implica automaticamente que todos os parâmetros sejam não estimáveis: a conclusão é específica ao contraste e à parametrização. Contraste não estimável não recebe p-valor ou IC.

## 4. Hipóteses estatísticas

### 4.1 Contrastes de Analista

Para cada contraste planejado entre analistas i e j:

\[
\Delta_{A,ij}=\mu_{A_i}-\mu_{A_j}
\]

\[
H_0: \Delta_{A,ij}=0
\qquad
H_1: \Delta_{A,ij}\ne 0
\]

Definir a família de contrastes antes da análise. Se todos os pares forem examinados, controlar multiplicidade (por exemplo, Holm) e apresentar IC ajustados coerentes com a família. Não selecionar pares após observar os resultados.

### 4.2 Contrastes de Dia

\[
\Delta_{D,ij}=\mu_{D_i}-\mu_{D_j}
\]

Aplicar a mesma lógica de pré-especificação e multiplicidade. Se Dia for somente bloco de controle, sem pergunta científica sobre diferenças, não o transformar em desfecho primário exploratório.

### 4.3 Repetibilidade

\[
\sigma^2_{rep}=\sigma^2_{residual}
\qquad
s_{rep}=\sqrt{\sigma^2_{rep}}
\]

Representa a dispersão entre réplicas na mesma célula experimental, mantendo constantes peça, analista, dia e condições relevantes. Não incorporar diferenças sistemáticas entre analistas, dias ou peças.

Avaliar IC da variância/desvio-padrão por método cuja cobertura seja simulada. Em casos gaussianos simples e balanceados, usar a distribuição qui-quadrado como controle analítico. Em modelos mistos gerais, avaliar perfil de verossimilhança e/ou bootstrap paramétrico.

### 4.4 Relevância metrológica

Diferença estatística diferente de zero não equivale automaticamente a diferença metrologicamente relevante. Antes da simulação confirmatória, o laboratório deve definir:
- diferença máxima aceitável ou diferença metrologicamente relevante para Analista;
- limite equivalente para Dia, se aplicável;
- unidade, escala e justificativa técnica;
- se a decisão será de diferença, equivalência ou não inferioridade.

Não inventar limites numéricos. Sem limite aprovado, será possível avaliar calibração estatística e poder em uma grade sintética, mas não concluir equivalência metrológica.

## 5. Métodos candidatos

| Método | Uso candidato | Condição/limitação |
|---|---|---|
| Modelo linear/misto com Analista/Dia fixos | Contrastes dos níveis observados | Covariância de nuisance deve refletir o desenho |
| REML | Componentes de covariância | Não comparar modelos com diferentes efeitos fixos por razão de verossimilhança REML |
| ML | Comparar estruturas de efeitos fixos, quando apropriado | Mesmos dados e estrutura de covariância compatível |
| Satterthwaite | Graus de liberdade aproximados | Validar por cenário e implementação |
| Kenward–Roger | Ajuste de covariância e graus de liberdade | Validar disponibilidade, condições e cobertura |
| Bootstrap paramétrico | Calibração de IC/testes | Reajustar o modelo completo; falhas permanecem no denominador |
| Controle analítico balanceado | Casos gaussianos com fórmulas conhecidas | Não extrapolar a desenhos incompletos |

Uma referência em R poderá utilizar lme4/lmerTest/pbkrtest quando o modelo e as funções forem suportados. Versões, opções e limitações deverão ser registradas. A escolha definitiva depende do modelo congelado e da comparação independente. Não alegar independência plena entre pacotes que compartilhem o mesmo núcleo numérico.

## 6. Grade mínima de cenários sintéticos

Os valores numéricos de variâncias, efeitos e níveis serão congelados em configuração versionada antes da execução confirmatória.

| Grupo | Cenário | Verdade geradora | Objetivo |
|---|---|---|---|
| S1 | Balanceado, efeitos fixos nulos | Contrastes de Analista/Dia iguais a zero | Erro tipo I |
| S2 | Efeito de Analista | Contraste(s) não nulo(s) pré-definido(s) | Poder, viés e cobertura |
| S3 | Efeito de Dia | Contraste(s) não nulo(s) | Poder, viés e cobertura |
| S4 | Efeitos seletivos | Analista nulo/Dia não nulo e vice-versa | Atribuição correta dos efeitos |
| S5 | Escala residual | Variância residual pequena, média e grande | IC e estabilidade de escala |
| S6 | Desbalanceamento | Réplicas/células em quantidades desiguais | Robustez à alocação |
| S7 | Ausências conectadas | Células ausentes, contrastes estimáveis | Cobertura e erro tipo I |
| S8 | Incidência desconectada | Contraste entre blocos sem suporte | Bloqueio de contraste não estimável |
| S9 | Poucos níveis | Poucos dias/analistas fixos | Incerteza e graus de liberdade |
| S10 | Interação | Analista×Dia presente e ausente | Especificação e omissão |
| S11 | Cenário A | Peças distintas por dia | Hierarquia Peça(Dia) |
| S12 | Cenário B | Mesmas peças em vários dias | Dependência intrapeça |

Racionalizar a grade para identificar efeitos principais e interações críticas; não combinar indiscriminadamente todas as condições em uma grade inviável.

## 7. Casos de teste C13-1

| ID | Caso | Resultado esperado |
|---|---|---|
| T01 | Nulo global de Analista | Erro tipo I calibrado dentro da faixa Monte Carlo aprovada |
| T02 | Nulo global de Dia | Erro tipo I calibrado |
| T03 | Contraste conhecido de Analista | Estimativa, IC e poder avaliados contra verdade geradora |
| T04 | Contraste conhecido de Dia | Estimativa, IC e poder avaliados |
| T05 | Família de contrastes de Analista | Controle de multiplicidade conforme método declarado |
| T06 | Repetibilidade conhecida | Recuperação da escala e cobertura do IC avaliadas |
| T07 | Cenário A balanceado | Hierarquia e graus de liberdade recuperados |
| T08 | Cenário B balanceado | Dependência intrapeça preservada; Dia×Peça não absorvida no erro |
| T09 | Desbalanceado conectado | Inferência sem aplicação indevida de EMS balanceados |
| T10 | Desconectado | Contraste não estimável identificado e bloqueado |
| T11 | Interação relevante omitida | Impacto sobre viés, cobertura e erro tipo I quantificado |
| T12 | Interação nula | Ausência de falso efeito sistemático e estabilidade avaliadas |
| T13 | Não convergência | Falha registrada; estimativa não liberada como válida |
| T14 | Singularidade/fronteira | Aviso preservado; impacto inferencial avaliado |
| T15 | Graus de liberdade | Satterthwaite/KR comparados quando aplicáveis |
| T16 | Multiplicidade | Erro familiar avaliado sob nulo global e parcial |
| T17 | Reprodutibilidade | Mesma semente/configuração reproduz resultados dentro da tolerância |
| T18 | Não estimabilidade seletiva | Apenas contrastes estimáveis calculados; demais bloqueados |

## 8. Métricas e denominadores

Para cada caso, estimando, contraste e método:
- viés absoluto e relativo (relativo somente quando a verdade não for zero);
- RMSE;
- cobertura empírica de IC nominais de 95% e largura dos intervalos;
- erro tipo I, poder e erro familiar;
- taxas de convergência, singularidade, fronteira, avisos de Hessiana e falhas;
- taxa de estimandos não estimáveis;
- cobertura condicional entre ajustes válidos e disponibilidade operacional de resultados válidos.

Sempre apresentar o total de réplicas simuladas e o número de resultados válidos. Falhas não podem desaparecer do denominador. Não imputar cobertura como sucesso quando o IC não foi produzido. Apresentar separadamente desempenho condicionado a ajuste válido, disponibilidade de resultado e regra operacional de liberação.

## 9. Precisão Monte Carlo e número de réplicas

Para uma proporção simulada p estimada em N repetições:

\[
SE_{MC}(\hat p)=\sqrt{\frac{\hat p(1-\hat p)}{N}}
\]

Como referência de planejamento, N=20.000 produz erro-padrão Monte Carlo aproximado de 0,00154 para p=0,95 ou p=0,05 e 0,00354 para p=0,50. São valores ilustrativos, não critérios de aceitação. O N final deverá decorrer da precisão desejada para a decisão, do intervalo binomial (exato ou Wilson) e do custo computacional.

Piloto para depuração/custo não integra a amostra confirmatória. Congelar sementes, grade geradora e código antes da execução definitiva.

## 10. Critérios de aceitação — estrutura proposta, limites pendentes

Não fixar tolerâncias universais nesta etapa. A matriz de aceitação será aprovada após congelar estimandos/contrastes, diferenças metrologicamente relevantes, métodos, precisão Monte Carlo e política operacional para falhas.

Para cada caso, registrar: métrica primária, limite aprovado, intervalo/precisão Monte Carlo, tratamento de falhas, justificativa estatística/metrológica e decisão (aprovado, reprovado ou inconclusivo).

Uma taxa estimada de erro tipo I dentro do limite, mas com intervalo Monte Carlo largo, não é evidência suficiente. Poder só é interpretável em relação a uma diferença definida como relevante.

## 11. Comparação independente

A referência deverá ser independente do futuro código TypeScript e registrar linguagem, sistema, versões, dependências, opções, sementes, dados gerados, parâmetros verdadeiros, ajustes e avisos. Incluir caso analítico balanceado conhecido, comparação alternativa quando possível e verificação da matriz de desenho/estimando. Tolerâncias numéricas devem ser justificadas e pré-registradas.

Divergências devem ser investigadas, não resolvidas escolhendo arbitrariamente o resultado mais conveniente.

## 12. Artefatos previstos para execução

- AN05_C13_1_PLAN.json — grade, parâmetros, sementes, versões e estimandos;
- scripts de geração e execução;
- dados sintéticos ou gerador determinístico versionado;
- resultados por réplica, incluindo falhas/avisos;
- resumos de cobertura, erro tipo I, poder, viés, RMSE e precisão Monte Carlo;
- relatório de estimabilidade/conectividade;
- relatório de convergência/fronteira/singularidade;
- matriz caso → hipótese → estimando → método → métrica → resultado → decisão;
- parecer independente.

Os nomes são propostas e podem ser adequados à convenção do repositório antes da implementação.

## 13. Dependências e bloqueios

A execução confirmatória depende de:
1. D05 ratificada ou autorização formal da análise restrita aos níveis observados;
2. contrastes primários definidos;
3. papel de Peça e cenário A/B/parcial definidos pela identidade persistente;
4. limites metrologicamente relevantes aprovados, se houver alegação de equivalência/aceitabilidade;
5. modelo, covariância e método congelados;
6. política de falhas e precisão Monte Carlo aprovadas.

Uma simulação exploratória de depuração pode ocorrer antes, mas será rotulada como piloto e não como evidência confirmatória.

## 14. Rastreabilidade e estado

| Elemento | Situação |
|---|---|
| Escopo Trilha 1 | Especificado |
| Estimandos | Propostos; contrastes primários pendentes |
| Casos T01–T18 | Especificados |
| Grade numérica | Pendente de congelamento |
| Critérios quantitativos | Pendentes de aprovação |
| Execução Monte Carlo | Não executada |
| Referência independente | Não implementada nesta entrega |
| Validação TypeScript | Fora do escopo |
| D05 | Pendente de ratificação |
| AN-05 | Não aprovado |

**Conclusão:** esta especificação define o plano de validação inferencial para participantes observados. Não demonstra desempenho estatístico, não valida o motor e não autoriza generalização populacional.
