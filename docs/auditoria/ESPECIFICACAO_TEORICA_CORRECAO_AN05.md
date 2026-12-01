# Especificação Teórica da Correção AN-05
## Modelo estatístico para peças aninhadas em dias e cruzadas com analistas

- **Projeto:** ValidaMétodo
- **Achado:** AN-05 — contaminação da repetibilidade por diferenças entre analistas
- **Defeito relacionado:** A-AN05-01
- **Estado:** especificação teórica e critérios de projeto; não representa correção implementada
- **Base de código examinada:** `main`, arquivos `src/stats/designStructure.ts`, `src/stats/parameters/dimensional.ts`, `src/stats/nested.ts` e `src/stats/mixedAnova.ts`
- **Teste de caracterização:** PR #3, branch `audit/an05-multi-analyst-tests`, commit `a56fe6e913870497467492d232f7f68002cb88d6`
- **Governança:** documento de especificação. Não autoriza alteração do motor de produção, aprovação metrológica ou merge do PR.

---

## 1. Objetivo e decisão central

Esta especificação estabelece a fundamentação metrológica, experimental e estatística necessária para corrigir o caminho dimensional `nested_day` quando as mesmas peças são medidas por mais de um analista dentro do dia ao qual cada peça pertence.

O defeito não é simplesmente a presença de mais de um analista. O problema é a incompatibilidade entre a estrutura real das observações e o modelo de três níveis atualmente aplicado:

```
Dia > Peça > Réplica
```

No cenário AN-05, a estrutura efetiva é:

- dias distintos;
- peças diferentes alocadas a um único dia (Peça aninhada em Dia);
- vários analistas medindo cada peça (Analista cruzado com Peça(Dia));
- repetições feitas pelo mesmo analista na mesma peça.

O modelo atual agrupa todas as medições de uma peça, independentemente do analista, e as trata como réplicas intercambiáveis. Assim, diferenças sistemáticas entre analistas entram no quadrado médio residual e são reportadas como repetibilidade. Isso viola a definição operacional de repetibilidade sob condições constantes.

**Decisão teórica:** a repetibilidade deve ser estimada exclusivamente pela variação entre repetições realizadas sob a mesma combinação de peça, analista, dia e demais condições mantidas constantes. Os efeitos de analista e as interações que variam entre analistas devem ser modelados em termos separados ou o estudo deve ser bloqueado/encaminhado para um modelo que os represente.

Não se deve simplesmente acrescentar uma advertência e continuar calculando `σ_rep` pelo resíduo agrupado.

## 2. Evidência empírica que motiva a especificação

O caso sintético AN-05 contém 48 observações:

| Fator | Estrutura |
|---|---:|
| Dias | 2 |
| Peças por dia | 4 |
| Total de peças | 8 |
| Analistas que medem cada peça | 3 |
| Repetições por combinação peça × analista | 2 |
| Total | 2 × 4 × 3 × 2 = 48 |

Foram introduzidos deslocamentos conhecidos de analista (-0,04; 0; +0,04 mm) e duas repetições por combinação com desvios -0,01 e +0,01 mm.

A variância amostral intra-analista de cada combinação peça × analista é:

[
s^2_e = \frac{(-0,01)^2+(+0,01)^2}{2-1}=0,0002\;\text{mm}^2
]

Logo:

[
\sigma_{rep,ref}=\sqrt{0,0002}=0,0141421\;\text{mm}
]

Ao agrupar os seis resultados de três analistas como se fossem seis repetições equivalentes, a variância observada passa a 0,0014 mm² e o desvio-padrão a 0,0374166 mm. A variância fica sete vezes maior que a referência intra-analista.

Na CI E-004, os casos AN05-T01 e AN05-T03 falharam contra o comportamento atual. O diagnóstico autorizou `canRunNestedAnova = true`, e o adaptador retornou 0,0374166 mm para repetibilidade, em vez da referência de 0,0141421 mm. Isso confirma o defeito no cenário sintético definido; não é, isoladamente, validação de todos os desenhos possíveis.

## 3. Conceitos metrológicos fundamentais

### 3.1 Precisão, repetibilidade, reprodutibilidade e precisão intermediária

Precisão descreve a concordância entre resultados repetidos. Não é sinônimo de veracidade, tendência ou erro sistemático em relação a um valor de referência.

- **Repetibilidade:** precisão sob condições de repetibilidade. Para este caso, devem permanecer constantes, no mínimo, método, equipamento, local, condições ambientais relevantes, analista e intervalo operacional definido. As observações que alimentam essa componente são as repetições dentro da mesma célula peça × analista × dia.
- **Reprodutibilidade:** precisão sob condições de reprodutibilidade, usualmente envolvendo laboratórios diferentes. Não deve ser usada como sinônimo automático de qualquer variação entre analistas dentro de um laboratório.
- **Precisão intermediária:** precisão dentro de um laboratório quando um ou mais fatores variam, como analista, dia, equipamento ou calibração. O relatório deve declarar expressamente quais fatores variaram e quais foram mantidos constantes.
- **Gage R&R:** avaliação combinada de repetibilidade e reprodutibilidade do sistema de medição. A definição operacional de cada parcela depende do desenho e dos fatores incluídos.

A ISO 5725-3:2023 trata fatores como tempo, operador, equipamento e calibração como fontes de variação que devem ser escolhidas em função do objetivo do estudo. Também alerta que interações, por exemplo operador × tempo, podem ser relevantes. Portanto, não existe uma única parcela universal de “reprodutibilidade” que possa ser atribuída sem declarar o conjunto de condições.

### 3.2 Variação do produto versus variação do sistema de medição

A variação entre peças representa diferenças reais entre os itens avaliados. Ela é necessária para caracterizar a faixa de peças do estudo, mas não deve ser confundida com erro de medição.

No cenário em questão, Peça está aninhada em Dia porque cada peça física pertence a um único dia. Analista, por sua vez, mede várias peças e mede as mesmas peças que os demais analistas. Portanto, Analista e Peça(Dia) são fatores cruzados dentro da hierarquia Dia > Peça.

### 3.3 Repetições não são apenas linhas adicionais

Duas medições só podem ser tratadas como repetições puras quando foram obtidas sob as mesmas condições relevantes. Se entre duas observações muda o analista, equipamento, dia, preparação ou condição operacional incluída no escopo, essa diferença não pode ser automaticamente incorporada ao erro de repetição.

A chave de agrupamento da repetibilidade deve conter, no mínimo:

```
dia + peça + analista + equipamento/condição (quando variável no estudo)
```

Dentro de cada chave devem existir repetições identificáveis. A coluna `replicate` deve identificar a ordem/ocorrência, mas não substituir a chave experimental.

## 4. Estrutura do delineamento

### 4.1 Hierarquia e cruzamento

O delineamento de referência é representado por:

```
Dia
 └── Peça(Dia)
      ├── Analista A1
      │    ├── Réplica 1
      │    └── Réplica 2
      ├── Analista A2
      │    ├── Réplica 1
      │    └── Réplica 2
      └── Analista A3
           ├── Réplica 1
           └── Réplica 2
```

A peça é exclusiva de um dia, mas cada peça é medida por múltiplos analistas. Portanto:

- Peça é aninhada em Dia;
- Analista é cruzado com Dia quando os mesmos analistas atuam em mais de um dia;
- Analista é cruzado com Peça(Dia) quando os analistas medem as mesmas peças;
- as repetições são aninhadas na combinação Dia × Peça(Dia) × Analista.

O diagnóstico deve ser feito a partir da matriz de incidência e dos identificadores reais. Não se deve inferir cruzamento apenas pelo número total de analistas.

### 4.2 Desenhos que não podem ser confundidos

| Situação | Estrutura | Consequência |
|---|---|---|
| Um analista por peça | Analista > Peça, ou Peça > Analista conforme a pergunta e alocação | Não permite estimar separadamente o efeito de analista e a repetibilidade se não houver repetição apropriada |
| Vários analistas por peça | Analista × Peça | Exige separar analista e interação analista × peça |
| Peças exclusivas de dias, vários analistas por peça | Peça(Dia) × Analista | Modelo misto hierárquico-cruzado; ANOVA aninhada simples não é suficiente |
| Mesmas peças em vários dias | Peça × Dia (e possivelmente Analista) | Desenho repetido/cruzado; não é o mesmo modelo de peça aninhada em dia |
| Analistas diferentes em cada dia | Analista aninhado em Dia | Efeito de analista pode ficar confundido com dia se não houver conexão entre grupos |
| Células peça × analista ausentes | Cruzamento incompleto | Requer análise de conectividade e método para dados desbalanceados; algumas componentes podem não ser identificáveis |

## 5. Modelo estatístico proposto

### 5.1 Modelo misto de referência

Para o desenho balanceado em que os mesmos analistas medem as peças de cada dia, o modelo conceitual é:

[
y_{ijkr}=\mu+D_i+P_{j(i)}+A_k+(DA)_{ik}+(PA)_{j(i)k}+\varepsilon_{ijkr}
]

em que:

- (y_{ijkr}): resultado da réplica (r), do analista (k), na peça (j), pertencente ao dia (i);
- (mu): média geral;
- (D_i): efeito do dia;
- (P_{j(i)}): efeito da peça (j) aninhada no dia (i);
- (A_k): efeito do analista;
- ((DA)_{ik}): interação dia × analista;
- ((PA)_{j(i)k}): interação analista × peça dentro do dia;
- (arepsilon_{ijkr}): erro de repetição dentro da combinação dia × peça × analista.

O modelo acima é uma especificação de partida, não uma afirmação de que todos os efeitos devam ser aleatórios em qualquer aplicação. A natureza fixa ou aleatória dos fatores deve ser definida pela população à qual se pretende generalizar:

- **Analista fixo:** quando a conclusão se restringe aos analistas identificados no estudo.
- **Analista aleatório:** quando os analistas são considerados amostra de uma população de analistas e a inferência pretende generalizar além dos nomes incluídos.
- **Dia aleatório:** quando os dias representam uma amostra de condições temporais de operação.
- **Dia fixo:** quando o interesse é comparar apenas os dias específicos observados.

A decisão deve constar nos metadados do estudo e no relatório. Não é correto selecionar automaticamente “aleatório” apenas porque o fator tem vários níveis.

### 5.2 Pressupostos de efeitos aleatórios

Quando os fatores são tratados como aleatórios, uma formulação usual é:

[
D_i\sim N(0,\sigma_D^2),\quad
P_{j(i)}\sim N(0,\sigma_{P(D)}^2)
]

[
A_k\sim N(0,\sigma_A^2),\quad
(DA)_{ik}\sim N(0,\sigma_{DA}^2)
]

[
(PA)_{j(i)k}\sim N(0,\sigma_{PA(D)}^2),\quad
\varepsilon_{ijkr}\sim N(0,\sigma_e^2)
]

com independência entre termos aleatórios, salvo quando a estrutura física ou o plano experimental exigir covariâncias adicionais. A independência, homogeneidade de variâncias e distribuição residual devem ser avaliadas, e não presumidas como fatos observados.

Se analistas forem fixos, (A_k) é substituído por parâmetros fixos com restrição de identificabilidade (por exemplo, soma zero); a interação com fatores aleatórios exige especificação compatível. O motor não deve misturar interpretações fixas e aleatórias sem declarar a parametrização.

### 5.3 Matriz de componentes

No modelo aleatório completo acima, a variância de uma observação individual pode ser decomposta conceitualmente em:

[
\sigma^2_{obs}=
\sigma_D^2+
\sigma_{P(D)}^2+
\sigma_A^2+
\sigma_{DA}^2+
\sigma_{PA(D)}^2+
\sigma_e^2
]

Essa soma não é, por si só, a variância do sistema de medição. A parcela de peça, (sigma^2_{P(D)}), representa variação entre itens e deve ser separada. A definição do indicador de precisão deve dizer quais fatores variáveis entram na estimativa:

- **Repetibilidade estrita:** (sigma_{rep}^2=sigma_e^2).
- **Precisão intermediária com analista:** incluir componentes de analista e interações relevantes, por exemplo (sigma_A^2+sigma_{PA(D)}^2), e também (sigma_{DA}^2) quando a variação analista × dia fizer parte das condições de uso.
- **Precisão intermediária com dia:** incluir (sigma_D^2) somente quando o efeito de dia for identificável e fizer parte do escopo declarado.
- **Precisão intermediária combinada:** somar apenas as componentes aleatórias que correspondem às condições que se pretende variar na rotina.

A inclusão de (sigma_D^2), (sigma_{DA}^2) e (sigma_A^2) deve ser definida pela pergunta metrológica. O rótulo do resultado deve informar as condições, por exemplo: “precisão intermediária — analistas e dias variáveis”, e não apenas “GRR”.

### 5.4 Interação analista × peça

A interação analista × peça dentro do dia representa respostas diferentes dos analistas às peças. Ela não é repetibilidade pura. Em estudos Gage R&R cruzados, a interação peça × operador é parte relevante da reprodutibilidade do sistema e não deve desaparecer dentro do erro residual quando há réplicas suficientes para estimá-la.

Se não houver repetição por combinação peça × analista, a interação pode ficar confundida com o erro residual. O software deve informar essa limitação e não apresentar uma estimativa separada que o desenho não suporta.

## 6. Estimação das componentes de variância

### 6.1 Princípio geral

A estimação deve respeitar a estrutura de covariância induzida pelo delineamento. Não se deve usar uma ANOVA aninhada de três níveis sobre valores agrupados se a unidade experimental real contém analista cruzado com peça.

Para observações em vetor (y), o modelo misto pode ser escrito:

[
y=X\beta+Zb+\varepsilon
]

em que (X\beta) representa efeitos fixos, (b) os efeitos aleatórios, (Z) a matriz de incidência e (arepsilon) o erro residual. A matriz de covariância é:

[
V=ZGZ^T+R
]

As componentes de variância são parâmetros de (G) e (R). O método de estimação deve ser adequado à presença de dados desbalanceados, células vazias e componentes próximas de zero.

### 6.2 REML como método geral para desenhos desbalanceados

A Máxima Verossimilhança Restrita (REML) estima componentes de variância usando a informação residual após considerar os efeitos fixos. Em termos gerais, a função objetivo (ignorando constantes) pode ser expressa por:

[
-2\ell_R(\theta)=
\log|V|+\log|X^TV^{-1}X|+
y^TPy
]

com:

[
P=V^{-1}-V^{-1}X(X^TV^{-1}X)^{-1}X^TV^{-1}
]

O vetor (	heta) contém as componentes de variância. A otimização deve impor (sigma^2\geq0), verificar convergência, identificar soluções na fronteira e registrar a matriz de covariância estimada.

REML é uma opção apropriada para a implementação geral quando o desenho é desbalanceado, desde que:
- o modelo esteja corretamente especificado;
- a matriz de desenho seja identificável;
- as conexões entre fatores sejam suficientes;
- o algoritmo de otimização e seus critérios de convergência sejam testados;
- os intervalos de confiança e graus de liberdade sejam calculados por método compatível.

REML não corrige um desenho desconectado nem cria informação para componentes confundidas. Convergência numérica não é prova de identificabilidade.

### 6.3 ANOVA balanceada e quadrados médios esperados

Em desenhos completos e balanceados, a ANOVA clássica pode fornecer estimadores por método dos momentos a partir dos quadrados médios esperados (EMS). Para o modelo proposto, a implementação deve derivar e documentar a esperança matemática de cada quadrado médio, respeitando:
- número de dias;
- peças por dia;
- analistas por dia/peça;
- repetições por célula;
- natureza fixa ou aleatória de cada fator;
- termos de interação incluídos.

Não se deve reutilizar as fórmulas de `gageRRNested` como se fossem EMS do modelo cruzado-aninhado. As fórmulas de um modelo Dia > Peça > Réplica pressupõem que as réplicas são intercambiáveis dentro da peça; isso não vale quando analistas distintos estão presentes e não modelados.

A derivação algébrica dos EMS e a implementação de um caminho ANOVA balanceado constituem entregáveis técnicos próprios. Devem ser conferidas por cálculo independente e por comparação com software estatístico de referência antes de habilitar o método no produto.

### 6.4 Truncamento de componentes negativas

Estimadores por método dos momentos podem produzir componentes negativas por variabilidade amostral. O truncamento em zero pode ser usado para apresentação de componentes não negativas, mas:
- o valor bruto anterior ao truncamento deve ser preservado;
- deve ser emitida advertência;
- deve ser informada a componente na fronteira;
- a incerteza/IC deve considerar a fronteira;
- não se deve interpretar componente truncada como prova de variância populacional exatamente nula.

Em REML, a solução na fronteira também deve ser reportada, incluindo convergência e parâmetros estimados.

## 7. Graus de liberdade e intervalos de confiança

### 7.1 Graus de liberdade

Os graus de liberdade do resíduo não podem ser automaticamente atribuídos a todas as componentes. Para um estimador de componente que seja combinação linear de quadrados médios, uma aproximação de Satterthwaite pode estimar graus de liberdade efetivos a partir da variância do estimador.

Para um estimador (hat\theta=\sum_i c_i MS_i), com quadrados médios independentes e variâncias conhecidas/estimadas de forma compatível, a aproximação geral é:

[
\nu_{eff}\approx
\frac{(\sum_i c_i E[MS_i])^2}
{\sum_i c_i^2\operatorname{Var}(MS_i)}
]

A forma operacional depende dos EMS específicos do modelo. Não se deve aplicar a fórmula sem estabelecer os coeficientes e as variâncias corretos.

Para REML, podem ser considerados métodos como Satterthwaite ou Kenward–Roger para inferência de efeitos fixos; para intervalos de componentes, usar perfil de verossimilhança ou bootstrap paramétrico quando apropriado. O método efetivamente usado deve ser nomeado no relatório. “Satterthwaite” não é uma etiqueta suficiente sem informar a quantidade inferida e a aproximação empregada.

### 7.2 Intervalos de confiança

O sistema deve produzir, quando matematicamente suportado:
- IC da variância de repetibilidade;
- IC do desvio-padrão de repetibilidade;
- IC das demais componentes relevantes;
- IC da variância/desvio-padrão de precisão intermediária ou GRR definido;
- método, nível de confiança e graus de liberdade efetivos.

Componentes na fronteira zero, desenhos com poucos níveis e estimativas altamente assimétricas podem tornar aproximações normais inadequadas. Nesses casos, o software deve preferir método de perfil/bootstrapping validado ou marcar o IC como não estimável, explicando a razão. Não deve fabricar simetria em torno de zero nem ocultar limites de fronteira.

## 8. Diagnóstico de delineamento e regras de decisão

### 8.1 Campos mínimos por peça

O diagnóstico deve calcular, para cada peça:
- dias associados;
- analistas associados;
- contagem de observações por analista;
- quantidade de repetições por célula peça × analista × dia;
- equipamento e demais fatores relevantes, se presentes.

Também deve construir matrizes de incidência:
- peça × dia;
- peça × analista;
- analista × dia;
- célula peça × analista × dia.

A conectividade deve ser examinada para os fatores cujo efeito se pretende estimar. Um grafo conectado é necessário em diversas estruturas para comparações entre níveis, mas não garante sozinho que todas as componentes sejam identificáveis.

### 8.2 Regras obrigatórias

1. Se todas as peças pertencem a um único dia e cada peça é medida por apenas um analista, avaliar o modelo aninhado compatível com esse desenho; não presumir que o mesmo modelo se aplica a outros casos.
2. Se peças são exclusivas de dia e cada peça é medida por múltiplos analistas, **não autorizar** o modelo simples Dia > Peça > Réplica.
3. Se cada combinação peça × analista tem pelo menos duas repetições, a repetibilidade intra-célula pode ser estimada separadamente, desde que as demais condições estejam constantes.
4. Se houver apenas uma observação por combinação peça × analista, interação analista × peça e erro residual podem ficar confundidos; bloquear a decomposição que não é identificável.
5. Se analistas não forem compartilhados entre dias, avaliar se Analista está aninhado em Dia e se o efeito de dia pode ser separado. Se não houver conectividade suficiente, bloquear ou reduzir o escopo da inferência.
6. Se houver células ausentes ou números de repetições desiguais, não aplicar automaticamente fórmulas balanceadas. Encaminhar para REML ou outro método validado.
7. Se a matriz de desenho for deficiente em posto ou houver componentes estruturalmente confundidas, retornar “não avaliável” com motivo específico.
8. A seleção manual de `nested_day` não pode sobrepor uma incompatibilidade estrutural sem confirmação explícita e sem que o motor possua um modelo que represente todos os fatores relevantes.
9. O diagnóstico deve distinguir “modelo estatisticamente executável” de “modelo metrologicamente apropriado para a pergunta”.

### 8.3 Estados de saída

- **Apto:** estrutura e quantidade de dados atendem aos pressupostos do modelo selecionado.
- **Apto com ressalvas:** estimativa possível, mas há limitações documentadas (por exemplo, desequilíbrio tratado por REML).
- **Bloqueado:** desenho não permite estimar separadamente as componentes requeridas.
- **Não avaliável:** dados ou metadados insuficientes para classificar a estrutura.
- **Não convergiu:** o algoritmo numérico não encontrou solução aceitável.

Nenhum estado deve ser convertido automaticamente em aprovação de desempenho metrológico. O veredito de conformidade é uma etapa posterior e depende dos critérios previamente definidos.

## 9. Métricas e interpretação

### 9.1 Desvio-padrão de repetibilidade

[
\sigma_{rep}=\sqrt{\hat\sigma_e^2}
]

Deve representar apenas a variação dentro da mesma condição de repetição. É a métrica principal para testar a correção AN-05.

### 9.2 Precisão intermediária

Para um conjunto declarado de fatores aleatórios que variam na rotina, a variância de precisão intermediária é a soma das componentes correspondentes, sem incluir a variação entre peças:

[
\sigma_{IP}^2=\sum_{q\in Q_{variáveis}}\hat\sigma_q^2
]

A lista (Q_{variáveis}) deve ser registrada, por exemplo analista, dia e interações relevantes. Não incluir componentes fixas nessa soma como se fossem variâncias populacionais.

### 9.3 %GRR, %P/T e ndc

Essas métricas só devem ser calculadas quando a definição de (sigma_{GRR}), a variação total, a tolerância e a população de peças forem coerentes com o modelo e com a finalidade do estudo.

- (%GRR): razão entre a variação do sistema definida no protocolo e a variação total definida no protocolo.
- (%P/T): razão entre a largura de estudo do sistema e a tolerância especificada; a convenção de largura (por exemplo, 6σ) deve ser explícita.
- (ndc): número de categorias distintas, usualmente calculado por convenção AIAG a partir da razão entre variação peça e variação do sistema. Só apresentar quando as componentes necessárias forem estimáveis e a convenção estiver identificada.

Não reutilizar automaticamente as fórmulas do modelo aninhado atual, pois elas podem atribuir à repetibilidade componentes que pertencem a analista/interação.

## 10. Diagnósticos estatísticos e verificações

A validação do modelo deve incluir, conforme aplicável:

1. resíduos versus valores ajustados;
2. resíduos versus dia, analista e ordem de execução;
3. normalidade dos resíduos como diagnóstico, não como prova isolada de validade;
4. homogeneidade da variância entre células;
5. observações influentes e causas especiais;
6. tendência temporal, deriva e autocorrelação quando a ordem de execução importar;
7. análise de sensibilidade à inclusão/exclusão de interações;
8. estimativas na fronteira e correlações entre parâmetros;
9. posto da matriz de desenho e identificabilidade;
10. convergência, gradiente, Hessiana e estabilidade numérica no REML.

A ausência de rejeição em um teste de normalidade não demonstra normalidade. Com amostras pequenas, testes de normalidade têm baixo poder; gráficos e conhecimento do processo também são necessários.

## 11. Plano de validação numérica independente

A correção só poderá ser aceita após comparar o motor com uma referência independente (por exemplo, R com `lme4`/pacotes apropriados, SAS PROC MIXED ou outro software documentado). O modelo, codificação dos fatores, tipo de efeito, método de estimação e contrastes devem ser equivalentes. Comparar números sem equivalência de modelo não é uma validação.

### 11.1 Casos mínimos

| Caso | Estrutura | Resultado que deve ser demonstrado |
|---|---|---|
| C01 | Balanceado, analistas cruzados com peças dentro de dia | Recuperar componentes conhecidas e separar repetibilidade |
| C02 | Uma observação ausente em célula | Método desbalanceado válido ou bloqueio justificado |
| C03 | Ausências concentradas em um analista/dia | Detectar conectividade e perda de identificabilidade |
| C04 | Repetições desiguais por célula | Não usar EMS balanceado indevidamente |
| C05 | Interação analista × peça presente | Recuperar componente de interação separada do resíduo |
| C06 | Interação analista × peça ausente | Estimar próximo de zero sem falha indevida |
| C07 | Grafo desconectado | Bloquear comparação/estimativa não identificável |
| C08 | Componentes próximas de zero | Tratar fronteira e IC sem valores impossíveis |
| C09 | Poucos dias, peças ou analistas | Advertir baixa precisão/limites de estimação |
| C10 | Analistas diferentes em cada dia | Reconhecer confundimento Analista(Dia), quando existente |
| C11 | Mesmas peças em dias diferentes | Não classificar como Peça(Dia); selecionar desenho repetido |
| C12 | Um analista por peça | Manter caminho de ensaio destrutivo/aninhado apropriado, sem confundir com C01 |

### 11.2 Critérios quantitativos

Antes da execução, definir:
- conjunto de parâmetros geradores e sementes;
- estimadores de referência;
- tolerância absoluta e relativa por componente;
- tolerância para desvio-padrão, %GRR e IC;
- tratamento de soluções na fronteira;
- critério de convergência;
- critério para classificar “não identificável”.

A tolerância não deve ser escolhida depois de observar a divergência do motor. Para dados sintéticos balanceados com componentes conhecidas, exigir recuperação dentro da tolerância pré-registrada. Para REML em amostras finitas, comparar com a mesma referência e avaliar viés/distribuição por simulação Monte Carlo, não exigir igualdade exata em uma única amostra.

### 11.3 Regressão do defeito atual

AN05-T01 deve passar a exigir que o diagnóstico não autorize o modelo aninhado simples quando há múltiplos analistas por peça e estes não estão representados no modelo.

AN05-T03 deve demonstrar que a repetibilidade estimada é baseada nas diferenças entre repetições dentro de cada célula peça × analista (e dia), sem absorver os deslocamentos entre analistas.

Adicionar controles positivos para:
- desenho aninhado de um analista por peça;
- desenho cruzado clássico;
- desenho hierárquico-cruzado com efeitos conhecidos;
- ausência de repetição suficiente para separar interação e erro.

## 12. Arquitetura de software: implicações observadas

A inspeção do código identificou:

- `diagnoseDesignStructure` reconhece Peça(Dia), mas o ramo atual retorna `canRunNestedAnova = true` sem verificar se cada peça é medida por um único analista.
- `dimensionalNestedDayStudy` filtra por dia e peça, monta um vetor com todas as medições da peça e envia esses valores a `gageRRNested`; o analista não é usado para formar as células de repetição.
- `gageRRNested` implementa um modelo de três níveis balanceado (Operador > Amostra(Operador) > Réplica), cujas réplicas são tratadas como observações dentro da amostra.
- `mixedAnova.ts` implementa um modelo misto aninhado-cruzado especializado para Fabricante > Agulha × Analista × Dia. Esse código pode servir como referência arquitetural de componentes, EMS, graus de liberdade e relatórios, mas não deve ser reutilizado como se sua estrutura de fatores fosse idêntica ao modelo AN-05.

### 12.1 Estratégia de implementação recomendada

1. Separar diagnóstico estrutural de seleção do estimador.
2. Criar um modelo de dados explícito para Dia, Peça(Dia), Analista, interações e Réplica.
3. Implementar inicialmente bloqueio seguro para estruturas multi-analista não suportadas.
4. Implementar o modelo balanceado com EMS derivados e testes independentes, se houver justificativa para um caminho ANOVA específico.
5. Implementar REML para desenhos desbalanceados somente após definir e validar a matriz de covariância, otimização, fronteiras e inferência.
6. Manter a rota atual Dia > Peça > Réplica apenas para desenhos em que a estrutura de réplica corresponda aos pressupostos (por exemplo, um analista por peça, conforme escopo).
7. Registrar no resultado o modelo, fatores fixos/aleatórios, componentes incluídas, método de estimação, método de IC/GL, advertências e versão do motor.

### 12.2 O que não fazer

- Não tratar analista como réplica.
- Não calcular (sigma_{rep}) com o desvio agrupado de analistas.
- Não presumir que todos os fatores são aleatórios.
- Não usar fórmulas de EMS de outro modelo apenas porque os nomes dos fatores parecem semelhantes.
- Não aplicar fórmula balanceada a dados desbalanceados.
- Não afirmar que REML resolveu confundimento ou falta de conectividade.
- Não ocultar componentes negativas brutas, fronteiras, falhas de convergência ou IC não estimáveis.
- Não transformar “o código executou” em “o modelo é válido”.

## 13. Decisões ainda necessárias antes da implementação

| ID | Decisão | Alternativas / informação necessária |
|---|---|---|
| AN05-D01 | Escopo do resultado | Repetibilidade estrita; precisão intermediária com analistas; precisão intermediária com analistas e dias |
| AN05-D02 | Natureza dos fatores | Analista/dia fixos ou aleatórios, conforme população-alvo |
| AN05-D03 | Interações | Inclusão de Dia×Analista e Analista×Peça(Dia); justificativa física e identificabilidade |
| AN05-D04 | Método balanceado | EMS/ANOVA derivado e validado ou REML único |
| AN05-D05 | Método desbalanceado | REML, método de IC e tratamento de componentes na fronteira |
| AN05-D06 | Inferência | Satterthwaite, Kenward–Roger, perfil de verossimilhança ou bootstrap, conforme parâmetro |
| AN05-D07 | Critérios de bloqueio | Quantidade mínima de níveis, repetições e conectividade |
| AN05-D08 | Métricas | Definição formal de GRR, %P/T e ndc para cada escopo de precisão |

A recomendação é manter como requisito imediato a estimativa válida de repetibilidade estrita e o bloqueio de desenhos que não possam separar analista. A ampliação para precisão intermediária deve ser tratada como escopo explicitamente configurado, não como efeito colateral do cálculo.

## 14. Referências técnicas

1. **ISO 5725-1:2023.** Accuracy (trueness and precision) of measurement methods and results — Part 1: General principles and definitions. Usar para terminologia e princípios gerais de precisão.
2. **ISO 5725-2:2019.** Accuracy (trueness and precision) of measurement methods and results — Part 2: Basic method for the determination of repeatability and reproducibility of a standard measurement method. Referência para estudos de precisão em condições definidas.
3. **ISO 5725-3:2023.** Accuracy (trueness and precision) of measurement methods and results — Part 3: Intermediate precision and alternative designs for collaborative studies. Referência central para fatores de precisão intermediária, seleção de fatores e desenhos alternativos.
4. **AIAG. (2010).** Measurement Systems Analysis (MSA), 4th Edition. Referência para Gage R&R, repetibilidade, reprodutibilidade, interação peça × operador e interpretação de sistema de medição. Consultar a edição licenciada para aplicação normativa.
5. **Montgomery, D. C. (2020).** Design and Analysis of Experiments, 10th Edition. Wiley. Referência para modelos fatoriais, aninhados, efeitos aleatórios, quadrados médios esperados e componentes de variância.
6. **Searle, S. R., Casella, G., & McCulloch, C. E. (1992).** Variance Components. Wiley. Referência para componentes de variância, modelos mistos e estimação.
7. **Satterthwaite, F. E. (1946).** An Approximate Distribution of Estimates of Variance Components. Biometrics Bulletin, 2(6), 110–114. DOI: 10.2307/3002019.
8. **Kenward, M. G., & Roger, J. H. (1997).** Small Sample Inference for Fixed Effects from Restricted Maximum Likelihood. Biometrics, 53(3), 983–997. DOI: 10.2307/2533558.
9. **NIST/SEMATECH e-Handbook of Statistical Methods.** Seções de ANOVA e modelos de efeitos aleatórios. Referência de apoio para conferência independente dos conceitos e cálculos.
10. **ISO 22514-7:2021.** Statistical methods in process management — Capability and performance — Part 7: Capability of measurement processes. Referência complementar para capacidade de processos de medição.

### 14.1 Limites de uso das referências

- Normas ISO e manuais AIAG são documentos controlados/licenciados; esta especificação resume fundamentos e não reproduz seu conteúdo integral.
- A edição vigente e as cláusulas aplicáveis devem ser confirmadas no catálogo oficial antes de qualquer declaração de conformidade.
- Livros e artigos sustentam a teoria estatística, mas não substituem validação do código nem decisão metrológica sobre quais fatores representam as condições reais do laboratório.
- A ISO 5725-3 orienta a seleção de fatores de precisão intermediária; ela não prescreve automaticamente o modelo específico desta aplicação.

## 15. Critério de encerramento do AN-05

AN-05 somente poderá ser encerrado quando todos os itens abaixo estiverem comprovados:

- [ ] diagnóstico distingue Peça(Dia) × Analista de Dia > Peça > Réplica simples;
- [ ] caminho incompatível é bloqueado ou encaminhado;
- [ ] modelo escolhido tem efeitos fixos/aleatórios documentados;
- [ ] EMS balanceados derivados ou REML especificado matematicamente;
- [ ] componentes de repetibilidade e precisão intermediária são separadas;
- [ ] graus de liberdade e IC são adequados a cada estimador;
- [ ] casos C01–C12 executados contra referência independente;
- [ ] AN05-T01, AN05-T03 e controles positivos aprovados;
- [ ] CI completa (TypeScript, testes e build) aprovada;
- [ ] resultados, logs, commit e versão de referência registrados;
- [ ] revisão técnica e autorização de merge obtidas.

**Conclusão:** a correção não deve consistir em uma alteração pontual do agrupamento. É necessário reconhecer que o desenho contém fatores aninhados e cruzados simultaneamente. Até que o modelo correspondente seja implementado e validado, a conduta segura é impedir que a variação entre analistas seja apresentada como repetibilidade.


### 14.2 Links bibliográficos para conferência

- ISO — [ISO 5725-3:2023, página oficial do catálogo](https://www.iso.org/standard/69420.html).
- NIST — [Aviles, Ankenman e Pinheiro (2005), Assembled Designs for Estimation of Location, Dispersion, and Random Effects](https://www.nist.gov/publications/assembled-designs-estimation-location-dispersion-and-random-effects).
- AIAG MSA — [prévia editorial da 4ª edição no catálogo ANSI](https://webstore.ansi.org/preview-pages/AIAG/preview_AIAG%2BMSA-4-2010.pdf). A prévia não substitui o manual licenciado.
- Satterthwaite (1946) — [DOI: 10.2307/3002019](https://doi.org/10.2307/3002019).
- Kenward e Roger (1997) — [DOI: 10.2307/2533558](https://doi.org/10.2307/2533558).

