# AN-05 — proposta de formalização D05 para finalidade dupla

- **Data:** 2026-12-02
- **Estado:** proposta técnica para deliberação; não ratificada.
- **Vinculação:** D05, C13, AN05_MATRIZ_DECISAO_D05_FATORES_E_ESTIMANDOS.md e AN05_REVISAO_TECNICA_CENARIO_B_EMS.md.
- **Objetivo:** operacionalizar a finalidade dupla — caracterização dos participantes observados e avaliação da precisão intermediária da rotina — sem confundir estimandos nem presumir que a amostra permite generalização.

## 1. Proposta de decisão

Adotar a **finalidade dupla como arquitetura de avaliação**, composta por duas trilhas analíticas com perguntas, modelos e conclusões separados:

- **Trilha 1 — participantes observados:** descrever e, quando pertinente, estimar contrastes entre os analistas e dias efetivamente incluídos no estudo. Os níveis são tratados como fixos para essa pergunta.
- **Trilha 2 — rotina laboratorial:** estimar componentes de variância associados às condições de rotina que variam no estudo, somente quando houver população-alvo definida e plano de amostragem defensável para os fatores tratados como aleatórios.

A finalidade dupla não significa que todo fator deva ser simultaneamente fixo e aleatório no mesmo modelo. Para um mesmo fator e mesmo conjunto de dados, a escolha da parametrização deve ser explicitada; modelos complementares só serão usados quando cada um responder a um estimando distinto e estiver identificável.

**Recomendação:** aprovar a arquitetura de finalidade dupla, mas condicionar qualquer declaração populacional à documentação da população-alvo, seleção dos níveis, período de referência e suficiência do delineamento. Se essas condições não forem atendidas, a Trilha 2 será classificada como exploratória/descritiva, sem alegação de generalização.

## 2. Definição dos dois estimandos

### 2.1 Trilha 1 — participantes e condições observados

Pergunta: quais diferenças e dispersões são observadas entre os analistas e dias que participaram deste estudo?

Saídas mínimas:
- número e identidade dos analistas/dias efetivamente observados;
- estimativas/contrastes entre níveis observados, quando o modelo e o delineamento permitirem;
- incerteza dos contrastes e diagnóstico de confundimento;
- repetibilidade residual dentro da célula experimental definida;
- limitações decorrentes de poucos níveis, células ausentes ou incidência desconectada.

Não extrapolar os contrastes para analistas ou dias não observados. Não converter efeito fixo de analista em componente de variância populacional.

### 2.2 Trilha 2 — precisão intermediária da rotina

Pergunta: qual é a variabilidade esperada do resultado quando variam as condições rotineiras explicitamente incluídas no escopo?

A definição operacional deve nomear:
- população-alvo (por exemplo, analistas qualificados elegíveis do laboratório);
- período e condições operacionais representados pelos dias;
- processo de seleção dos analistas e dias;
- condições mantidas constantes (método, equipamento, ambiente, calibração, preparação);
- condições deliberadamente variadas;
- componentes que integram o estimando de precisão intermediária.

A variância de precisão intermediária será construída apenas com os componentes associados às condições que variam na população-alvo. A variação entre peças permanece separada. Dia×Peça pode representar estabilidade/mudança da peça e não será incorporado automaticamente à precisão intermediária.

## 3. Política provisória de fatores

| Fator | Trilha 1 | Trilha 2 | Condição/limite |
|---|---|---|---|
| Analista | Fixo, para contrastes entre participantes nomeados | Aleatório somente se os participantes forem amostra defensável da população-alvo | Se seleção por conveniência, restringir a conclusão populacional |
| Dia | Fixo, para contrastes entre dias observados | Aleatório somente se os dias representarem amostra do período/rotina definido | Poucos dias limitam a precisão da componente |
| Peça | Efeito/controle conforme objetivo e identidade | Em geral, separar variação entre peças da precisão do sistema | Peça deve ter identidade persistente; no Cenário B é acompanhada |
| Equipamento | Comparação apenas se for objetivo explícito | Componente apenas se houver amostragem/variação e incidência adequada | Por padrão, registrar como metadado e manter constante |
| Interações | Contrastes apenas se previstos e estimáveis | Incluir somente interações pertinentes às condições que variam na rotina | Não incluir todas as interações por automatismo |

Esta tabela é política provisória. A seleção final dos fatores aleatórios depende da evidência de amostragem e do protocolo aprovado.

## 4. Regra de elegibilidade para generalização

A Trilha 2 só poderá sustentar uma afirmação populacional quando todos os itens aplicáveis forem documentados:

1. População-alvo definida em termos operacionais, sem expressões vagas como “todos os analistas” sem delimitação.
2. Critérios de inclusão/exclusão dos níveis elegíveis.
3. Método de seleção dos analistas e dias, com justificativa de representatividade ou de amostragem probabilística/estratificada quando viável.
4. Quantidade de níveis e replicação compatíveis com os componentes pretendidos.
5. Estrutura de incidência que permita separar os efeitos relevantes.
6. Matriz do modelo e contrastes/componentes examinados quanto à estimabilidade.
7. Diagnósticos de convergência, fronteira, singularidade, condicionamento e sensibilidade.
8. Incerteza inferencial validada para os estimandos primários.

Se algum requisito essencial falhar, o resultado deve ser rotulado como não estimável, exploratório ou restrito aos níveis observados — conforme o caso. Convergência numérica, isoladamente, não satisfaz a regra.

## 5. Regra de repetibilidade e precisão intermediária

- **Repetibilidade:** variação residual entre réplicas sob a mesma peça, analista, dia e demais condições controladas. No modelo balanceado B de referência, corresponde a σ²e.
- **Precisão intermediária:** variação sob condições intralaboratoriais que o protocolo declara variáveis e representativas da rotina.
- **Variação entre peças:** resultado do produto/amostra; reportar separadamente.
- **Estabilidade temporal:** mudança da mesma peça ao longo dos dias; analisar separadamente quando Dia×Peça ou covariância temporal forem relevantes.

Não publicar um único “GRR” ou “precisão intermediária” sem lista explícita das componentes incluídas e justificativa de cada inclusão.

## 6. Consequências para C13

C13 deve ser dividido em blocos, sem misturar evidência exploratória com confirmação:

- **C13-1 — Trilha 1:** cenários de fatores fixos, contrastes dos níveis observados, controle de erro tipo I/poder quando houver hipóteses formais, cobertura de IC e casos de confundimento/não estimabilidade.
- **C13-2 — Trilha 2:** simulações de componentes aleatórias somente para populações e planos de amostragem formalizados; viés, RMSE, cobertura, fronteiras, falhas, erro tipo I e poder conforme o estimando.
- **C13-3 — fronteiras e estruturas incompletas:** padrões balanceados, desbalanceados, parcialmente cruzados e desconectados; distinguir estimabilidade de convergência.
- **C13-4 — robustez operacional:** sensibilidade a sementes, inicializações, otimizadores, parametrizações e política de falhas.

Cada bloco deve congelar previamente cenário, estimando, modelo, método, métrica primária, precisão Monte Carlo e regra de não liberação. C08–C12 continuam exploratórios e não substituem os blocos confirmatórios.

## 7. Campos obrigatórios no protocolo do estudo

Antes de executar C13 confirmatório ou aplicar o modelo a dados laboratoriais, registrar:

| Campo | Conteúdo obrigatório |
|---|---|
| Finalidade | Dupla, com trilhas separadas |
| Cenário físico | A, B ou parcial/incompleto, derivado da identidade persistente da peça |
| População de analistas | Definição, elegibilidade, seleção e níveis observados |
| População de dias | Período de referência, definição de dia elegível e seleção |
| População de peças | Peças de referência ou amostra de itens; objetivo da variação entre peças |
| Equipamento | Constante/metadado ou fator estudado, com justificativa |
| Estimandos | Repetibilidade, contrastes observados, precisão intermediária e estabilidade, conforme aplicável |
| Modelo | Efeitos fixos/aleatórios, interações, covariância e parametrização |
| Inferência | REML/ML conforme a pergunta, método de IC/teste e graus de liberdade |
| Elegibilidade | Regras de estimabilidade, conectividade e tratamento de células ausentes |
| Falhas | Fronteira, singularidade, não convergência, Hessiana e resultados inconclusivos |
| Evidência | Sementes, dados sintéticos, scripts, versões e resultados por réplica |

## 8. Proposta de texto para D05

> **D05 — finalidade e classificação dos fatores:** o estudo adotará finalidade dupla, com resultados separados para (i) caracterização/contrastes dos analistas e dias efetivamente observados e (ii) estimativa de precisão intermediária da rotina laboratorial. Na primeira trilha, os níveis observados serão tratados como fixos para os contrastes planejados. Na segunda, fatores como Analista e Dia somente serão tratados como aleatórios quando representarem amostra defensável de populações operacionais explicitamente delimitadas. A ausência de amostragem adequada restringe a conclusão aos níveis observados e impede declaração populacional. A repetibilidade será estimada dentro da célula experimental sob condições constantes; variação entre peças e estabilidade temporal serão relatadas separadamente. Equipamento permanecerá metadado, salvo objetivo específico aprovado. A inclusão de interações na precisão intermediária dependerá da definição prévia das condições variáveis e da estimabilidade. A finalidade dupla não autoriza duplicar fatores como fixos e aleatórios no mesmo modelo sem parametrização identificável e estimando explícito.

## 9. Pontos ainda dependentes de confirmação institucional

Esta proposta não inventa características do processo de amostragem. Permanecem pendentes de informação do laboratório:

- se os analistas foram selecionados aleatoriamente, por escala, disponibilidade ou conveniência;
- se os dias foram sorteados/selecionados ou apenas definidos pela agenda;
- qual população e período de rotina a conclusão deve representar;
- se as peças são padrões de referência ou amostra de dispositivos;
- quais condições operacionais variam de fato na rotina e devem compor a precisão intermediária.

Esses pontos não impedem aprovar a arquitetura de finalidade dupla, mas impedem declarar que a inferência populacional está validada.

## 10. Estado e encaminhamento

- **Proposta D05:** elaborada, pendente de ratificação institucional.
- **C13:** protocolo deve ser revisado para duas trilhas; ainda não executado como validação confirmatória.
- **A-AN05-01:** permanece aberto.
- **Produção:** nenhuma alteração autorizada ou realizada.
- **Próximo passo:** revisar a matriz D05 para apontar esta proposta, obter confirmação dos campos de amostragem e então congelar os estimandos e cenários C13.

**Conclusão:** a finalidade dupla é tecnicamente viável como arquitetura de avaliação, desde que os resultados sejam separados e a generalização seja condicionada ao plano de amostragem. Não se ratifica D05 nem se declara AN-05 aprovado por este documento.
