# Especificação Teórica da Correção AN-05
## Modelos estatísticos para peças aninhadas em dias ou acompanhadas ao longo de vários dias

- **Projeto:** ValidaMétodo
- **Achado:** AN-05 — contaminação da repetibilidade por diferenças entre analistas
- **Defeito relacionado:** A-AN05-01
- **Estado:** especificação teórica e critérios de projeto; não representa correção implementada
- **Base de código examinada:** `main`, arquivos `src/stats/designStructure.ts`, `src/stats/parameters/dimensional.ts`, `src/stats/nested.ts` e `src/stats/mixedAnova.ts`
- **Teste de caracterização:** PR #3, branch `audit/an05-multi-analyst-tests`, commit `a56fe6e913870497467492d232f7f68002cb88d6`
- **Governança:** documento de especificação. Não autoriza alteração do motor de produção, aprovação metrológica ou merge do PR.

---

## 1. Objetivo e decisão central

Esta especificação estabelece a fundamentação metrológica, experimental e estatística para corrigir o achado AN-05 e delimita dois desenhos que não podem compartilhar automaticamente o mesmo modelo: (A) peças físicas distintas alocadas a um único dia, aninhadas em Dia; e (B) mesmas peças físicas acompanhadas em mais de um dia, cruzadas com Dia ou observadas em estrutura longitudinal/repetida. O caminho `nested_day` atual só pode ser candidato ao cenário A, e ainda assim não representa por si só o cruzamento com Analista.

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



### 4.3 Regra de classificação entre peças aninhadas e peças acompanhadas

A identidade física definida em AN05-D03 é persistente dentro da validação. O diagnóstico deve usar a incidência observada de `partId` por `day`, e não inferir a estrutura apenas pelo número de peças ou por nomes de campos:

| Evidência na matriz Peça × Dia | Classificação estrutural inicial | Encaminhamento |
|---|---|---|
| Cada `partId` aparece em exatamente um dia e os conjuntos de peças são distintos entre dias | Peças aninhadas em Dia | Candidato ao cenário A; ainda avaliar Analista, células e conectividade |
| O mesmo `partId` aparece em dois ou mais dias | Peça acompanhada em vários dias | Cenário B; modelar dependência/repetição por peça, não Peça(Dia) |
| Parte das peças aparece em mais de um dia e parte em apenas um | Cruzamento parcial/desbalanceado | Cenário B incompleto; avaliar estimabilidade por incidência e REML/método validado |
| Identificadores ausentes, duplicados ou ambíguos | Estrutura indeterminada | Bloquear classificação estatística automática e solicitar correção/revisão |

A presença do mesmo identificador em dias diferentes é evidência de acompanhamento da mesma peça conforme D03. Não se deve “corrigir” esse padrão criando cópias de identificadores por dia. Inversamente, dois identificadores distintos não devem ser fundidos por semelhança de descrição.

A classificação estrutural não garante identificabilidade. Devem ser examinadas também as incidências Peça×Analista, Analista×Dia e as células Peça×Analista×Dia, com suas repetições explícitas.

### 4.4 Condições mínimas para distinguir os cenários

- **Cenário A — Peça(Dia):** cada peça física pertence a um único dia; vários analistas podem medir a mesma peça; os analistas e suas conexões entre dias devem ser identificados. Repetições são feitas dentro de Dia×Peça×Analista.
- **Cenário B — Peça×Dia:** a mesma peça física é medida em mais de um dia. Se todas as peças forem medidas em todos os dias, há cruzamento completo Peça×Dia; se houver células ausentes, há cruzamento incompleto/desbalanceado. Repetições são feitas dentro de Dia×Peça×Analista.
- **Cenário não identificável:** falta de identidade física, ausência de Analista, falta de réplica explícita ou incidência desconectada/deficiente pode impedir a decomposição pretendida. O software deve bloquear a análise específica ou restringir explicitamente o escopo, sem selecionar silenciosamente outro modelo.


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



### 5.5 Cenário B — mesmas peças medidas em vários dias

Quando a mesma peça física é acompanhada em vários dias, a peça não é aninhada em Dia. Para o caso balanceado completo em que cada peça é medida em cada dia, pelos mesmos analistas, com réplicas em cada célula, um modelo misto fatorial de referência é:

```text
y_ijkr = μ + D_i + P_j + A_k
          + (DP)_ij + (DA)_ik + (PA)_jk
          + (DPA)_ijk + ε_ijkr

índices:
  i = dia
  j = peça física (mesmo ID entre dias)
  k = analista
  r = repetição explícita dentro de dia × peça × analista
```

Os termos representam efeitos principais e interações do arranjo Dia×Peça×Analista. A especificação não obriga que todos sejam aleatórios: natureza fixa/aleatória, restrições de parametrização e população de inferência devem ser declaradas. Se o protocolo não cruzar todos os analistas com todas as peças/dias, o modelo deve refletir a matriz de incidência efetiva; não se pode manter termos não estimáveis apenas porque aparecem na fórmula completa.

A repetibilidade estrita continua sendo a variação residual dentro da mesma célula Dia×Peça×Analista, sob condições constantes. Interações Dia×Peça, Dia×Analista, Peça×Analista e Dia×Peça×Analista não são repetibilidade; sua inclusão em precisão intermediária depende do objetivo metrológico e da interpretação do delineamento. A variação entre peças físicas não deve ser somada ao GRR como se fosse variação do sistema de medição.

Se as mesmas peças forem medidas em apenas alguns dias, o desenho é cruzado incompleto/longitudinal desbalanceado. A matriz de covariância deve respeitar a dependência das observações da mesma peça e as interações estimáveis. REML pode ser candidato, mas somente após verificar posto, conectividade, convergência, componentes na fronteira e desempenho por simulação e referência independente. Convergência não prova identificabilidade.

Não reutilizar os EMS, graus de liberdade ou estimadores derivados para Peça(Dia) no cenário B. A derivação do caso balanceado completo está registrada no Apêndice 16.13 e foi confrontada com ajuste REML independente no caso sintético C08. Essa evidência cobre somente a decomposição balanceada e uma realização simulada; não valida intervalos de confiança, testes, desempenho amostral, nem desenhos incompletos. Até validação ampliada, o cenário B desbalanceado deve permanecer bloqueado ou ser encaminhado a método misto validado.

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



### 8.4 Decisão automática entre cenário A e cenário B

1. Validar presença e unicidade de `partId` dentro da validação, conforme D03.
2. Construir a matriz binária Peça×Dia usando IDs físicos persistentes.
3. Se cada peça aparece em um único dia, classificar a relação Peça–Dia como aninhada (cenário A), sem ainda declarar o modelo elegível.
4. Se algum `partId` aparece em mais de um dia, classificar como acompanhamento/cruzamento (cenário B); se a matriz não for completa, marcar cruzamento incompleto/desbalanceado.
5. Se identidade estiver ausente/ambígua, não inferir cenário.
6. Em todos os cenários, avaliar Analista obrigatório, conectividade, células Peça×Analista×Dia e repetições explícitas D04.
7. Selecionar método estatístico somente após verificar a identificabilidade dos efeitos pretendidos. Não converter cenário B em A duplicando IDs ou particionando artificialmente peças por dia.

A classificação A/B é estrutural; a decisão de executar ANOVA balanceada, REML ou bloquear a análise é uma decisão posterior de elegibilidade matemática.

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

**Rastreio de materialização dos cenários (situação em 2026-12-01):**

| Caso | Fixture/dados versionados | Referência independente executada | Teste contra motor de produção |
|---|---|---|---|
| C01 | Sim | Sim — calculadora ANOVA por momentos | Parcial — E-004 caracteriza o defeito, não valida correção |
| C02 | Sim | Não — fixture estrutural | Não |
| C03 | Sim | Não — fixture estrutural | Não |
| C04 | Sim | Não — fixture estrutural | Não |
| C05 | Sim | Sim — momentos × REML exploratório | Não |
| C06 | Sim | Sim — momentos × REML exploratório, com fronteira | Não |
| C07 | Sim | Não — verificação de conectividade estrutural | Não |
| C08–C12 | Ainda não | Não | Não |

A materialização e os limites dos cenários C02–C07 estão descritos no [manifesto de fixtures](./EVIDENCIAS/AN05_FIXTURES_MANIFEST.json) e na [comparação independente REML](./AN05_COMPARACAO_INDEPENDENTE_REML.md). A existência de um CSV ou uma comparação externa não equivale a teste aprovado do motor ValidaMétodo.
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



---

## 16. Apêndice A — Derivação dos quadrados médios esperados (EMS)

### 16.1 Delineamento e notação

Considere o desenho balanceado:

- \(d\): número de dias;
- \(p\): número de peças distintas por dia;
- \(a\): número de analistas, os mesmos em todos os dias;
- \(r\): número de repetições por combinação dia × peça × analista;
- \(N=dpar\): número total de observações.

Os índices são \(i=1,\ldots,d\), \(j=1,\ldots,p\), \(k=1,\ldots,a\) e \(l=1,\ldots,r\). A notação \(P_{j(i)}\) identifica a peça \(j\) aninhada no dia \(i\).

Para esta derivação, dia, peça(dia), analista e as duas interações são tratados como efeitos aleatórios, mutuamente independentes, com média zero e variâncias constantes. Esta é uma hipótese de modelo, não uma propriedade automática dos dados. Se analistas ou dias forem fatores fixos, as equações de componentes e os testes precisam ser rederivados para esse modelo.

### 16.2 Modelo aleatório

\[
y_{ijkl}=\mu+D_i+P_{j(i)}+A_k+(DA)_{ik}+(PA)_{j(i)k}+\varepsilon_{ijkl}
\]

com:

\[
\begin{aligned}
D_i&\sim iid\;N(0,\sigma_D^2),\\
P_{j(i)}&\sim iid\;N(0,\sigma_{P(D)}^2),\\
A_k&\sim iid\;N(0,\sigma_A^2),\\
(DA)_{ik}&\sim iid\;N(0,\sigma_{DA}^2),\\
(PA)_{j(i)k}&\sim iid\;N(0,\sigma_{PA(D)}^2),\\
\varepsilon_{ijkl}&\sim iid\;N(0,\sigma_e^2).
\end{aligned}
\]

A independência entre os termos aleatórios e a homogeneidade das variâncias são pressupostos do modelo. Se houver heterocedasticidade, correlação temporal, deriva ou dependência por ordem de execução, a estrutura acima não é suficiente.

### 16.3 Decomposição ortogonal das somas de quadrados

Defina as médias:

- \(\bar y_{i...}\): média de todas as observações do dia \(i\);
- \(\bar y_{ij..}\): média da peça \(j\) no dia \(i\), sobre analistas e repetições;
- \(\bar y_{.k..}\): média do analista \(k\), sobre dias, peças e repetições;
- \(\bar y_{i.k.}\): média do analista \(k\) no dia \(i\), sobre peças e repetições;
- \(\bar y_{ijk.}\): média da célula dia × peça × analista, sobre repetições;
- \(\bar y_{....}\): média geral.

As somas de quadrados para o desenho balanceado são:

\[
SS_D=apr\sum_i(\bar y_{i...}-\bar y_{....})^2
\]

\[
SS_{P(D)}=ar\sum_i\sum_j(\bar y_{ij..}-\bar y_{i...})^2
\]

\[
SS_A=dpr\sum_k(\bar y_{.k..}-\bar y_{....})^2
\]

\[
SS_{DA}=pr\sum_i\sum_k
(\bar y_{i.k.}-\bar y_{i...}-\bar y_{.k..}+\bar y_{....})^2
\]

\[
SS_{PA(D)}=r\sum_i\sum_j\sum_k
(\bar y_{ijk.}-\bar y_{ij..}-\bar y_{i.k.}+\bar y_{i...})^2
\]

\[
SS_E=\sum_i\sum_j\sum_k\sum_l
(y_{ijkl}-\bar y_{ijk.})^2
\]

A soma dessas parcelas deve satisfazer a identidade:

\[
SS_T=SS_D+SS_{P(D)}+SS_A+SS_{DA}+SS_{PA(D)}+SS_E
\]

com \(SS_T=\sum(y_{ijkl}-\bar y_{....})^2\). Esta identidade é um teste obrigatório da implementação: diferença acima da tolerância numérica deve reprovar o cálculo.

### 16.4 Graus de liberdade

| Fonte | Graus de liberdade |
|---|---:|
| Dia (D) | \(d-1\) |
| Peça dentro de Dia, P(D) | \(d(p-1)\) |
| Analista (A) | \(a-1\) |
| Dia × Analista (DA) | \((d-1)(a-1)\) |
| Peça(Dia) × Analista, PA(D) | \(d(p-1)(a-1)\) |
| Erro de repetição (E) | \(dpa(r-1)\) |
| Total | \(dpar-1\) |

A soma dos graus de liberdade das seis fontes deve ser exatamente \(dpar-1\). Para o conjunto sintético AN-05 (\(d=2,p=4,a=3,r=2\)), os graus de liberdade são, respectivamente, 1, 6, 2, 2, 12 e 24, totalizando 47.

### 16.5 Quadrados médios esperados

Defina \(MS_q=SS_q/\nu_q\), em que \(\nu_q\) é o grau de liberdade da fonte \(q\).

| Fonte | Esperança do quadrado médio |
|---|---|
| Erro (E) | \(E[MS_E]=\sigma_e^2\) |
| PA(D) | \(E[MS_{PA(D)}]=\sigma_e^2+r\sigma_{PA(D)}^2\) |
| DA | \(E[MS_{DA}]=\sigma_e^2+r\sigma_{PA(D)}^2+pr\sigma_{DA}^2\) |
| P(D) | \(E[MS_{P(D)}]=\sigma_e^2+r\sigma_{PA(D)}^2+ar\sigma_{P(D)}^2\) |
| A | \(E[MS_A]=\sigma_e^2+r\sigma_{PA(D)}^2+pr\sigma_{DA}^2+dpr\sigma_A^2\) |
| D | \(E[MS_D]=\sigma_e^2+r\sigma_{PA(D)}^2+pr\sigma_{DA}^2+ar\sigma_{P(D)}^2+apr\sigma_D^2\) |

**Atenção à hierarquia:** o quadrado médio de dia também contém a contribuição de Peça(Dia), porque peças diferentes estão alocadas a cada dia. O quadrado médio de analista não contém Peça(Dia), pois os mesmos itens são avaliados por todos os analistas e essa contribuição se cancela nos contrastes entre analistas. Essas diferenças são essenciais para obter o estimador correto de \(\sigma_D^2\).

### 16.6 Estimadores por método dos momentos

Resolvendo o sistema de equações dos EMS, obtêm-se:

\[
\widehat{\sigma_e^2}=MS_E
\]

\[
\widehat{\sigma_{PA(D)}^2}=
\frac{MS_{PA(D)}-MS_E}{r}
\]

\[
\widehat{\sigma_{DA}^2}=
\frac{MS_{DA}-MS_{PA(D)}}{pr}
\]

\[
\widehat{\sigma_{P(D)}^2}=
\frac{MS_{P(D)}-MS_{PA(D)}}{ar}
\]

\[
\widehat{\sigma_A^2}=
\frac{MS_A-MS_{DA}}{dpr}
\]

\[
\widehat{\sigma_D^2}=
\frac{MS_D-MS_{DA}-MS_{P(D)}+MS_{PA(D)}}{apr}
\]

O estimador de dia exige o contraste de quatro quadrados médios. A subtração simples \(MS_D-MS_{DA}\) não isola o componente de dia, pois ainda contém a variação de Peça(Dia).

Esses estimadores são não viesados sob o modelo aleatório balanceado e seus pressupostos. Podem, contudo, produzir estimativas negativas em amostras finitas. O valor bruto deve ser preservado para auditoria. Para apresentação de desvio-padrão, não se pode extrair raiz quadrada de variância negativa; qualquer truncamento em zero deve ser explicitamente identificado, sem apagar o valor bruto nem ocultar o diagnóstico.

### 16.7 Testes e inferência das componentes

Sob normalidade, independência e balanceamento, os testes F clássicos para as quatro fontes com estratos denominadores diretos são:

| Componente sob teste | Estatística F | GL do numerador | GL do denominador |
|---|---|---:|---:|
| \(\sigma_{P(D)}^2=0\) | \(MS_{P(D)}/MS_{PA(D)}\) | \(d(p-1)\) | \(d(p-1)(a-1)\) |
| \(\sigma_A^2=0\) | \(MS_A/MS_{DA}\) | \(a-1\) | \((d-1)(a-1)\) |
| \(\sigma_{DA}^2=0\) | \(MS_{DA}/MS_{PA(D)}\) | \((d-1)(a-1)\) | \(d(p-1)(a-1)\) |
| \(\sigma_{PA(D)}^2=0\) | \(MS_{PA(D)}/MS_E\) | \(d(p-1)(a-1)\) | \(dpa(r-1)\) |

Para o componente de dia, o estimador é o contraste:

\[
L_D=MS_D-MS_{DA}-MS_{P(D)}+MS_{PA(D)}
\]

Não se deve usar automaticamente \(MS_D/MS_{DA}\) como teste F exato para dia, pois \(MS_D\) contém também a componente de Peça(Dia). A inferência para \(\sigma_D^2\) deve usar método validado para componentes de variância, como perfil de verossimilhança ou bootstrap paramétrico. Uma aproximação de Satterthwaite para esse contraste exige derivação explícita e validação própria.

Os testes não substituem a avaliação da magnitude metrológica das componentes. Um efeito pode ser estatisticamente detectável e metrologicamente irrelevante, ou não ser detectado por falta de poder estatístico. O relatório deve apresentar estimativas e incertezas, não apenas valores-p. Componentes de variância nulas estão na fronteira do espaço paramétrico; a inferência convencional requer cuidado adicional.

### 16.8 Componentes para repetibilidade e precisão intermediária

Neste modelo:

\[
\sigma_{rep}^2=\sigma_e^2
\]

A repetibilidade estrita corresponde às repetições sob a mesma combinação dia × peça × analista.

Se o objetivo declarado for precisão intermediária com analistas e dias variáveis, e todos esses fatores forem aleatórios e representativos da rotina, uma composição possível é:

\[
\sigma_{IP}^2=
\sigma_e^2+
\sigma_A^2+
\sigma_D^2+
\sigma_{DA}^2+
\sigma_{PA(D)}^2
\]

A componente \(\sigma_{P(D)}^2\) fica fora dessa soma porque representa variação entre peças. A definição final de precisão intermediária deve, porém, declarar quais condições variam na rotina. Se dia não fizer parte do escopo, não incluir \(\sigma_D^2\) nem \(\sigma_{DA}^2\) sem justificativa. Se os analistas forem fixos, não reportar \(\sigma_A^2\) como variância populacional de analistas.

**Cuidado de interpretação:** como cada peça física aparece em um único dia, a interpretação de \(D\) como variação do processo de medição exige que a alocação das peças aos dias seja representativa/aleatória e que não haja mudança sistemática na composição dos itens entre dias. Sem isso, o efeito de dia pode refletir diferenças entre conjuntos de peças, e não apenas mudança temporal do processo de medição. Quando possível, incluir artefato ou peça de referência estável repetida ao longo dos dias fortalece a identificação da deriva temporal.

### 16.9 Condições de validade e limites

As equações desta seção somente são aplicáveis quando:

1. os mesmos \(a\) analistas participam de todos os \(d\) dias;
2. cada peça pertence a exatamente um dia;
3. cada dia contém exatamente \(p\) peças;
4. cada peça é medida por todos os \(a\) analistas;
5. cada combinação dia × peça × analista contém exatamente \(r\geq2\) repetições;
6. os identificadores de dia, peça, analista e réplica estão íntegros e não há duplicidade indevida;
7. as condições experimentais são compatíveis com o modelo e a independência das repetições é plausível;
8. não há confundimento estrutural entre os fatores;
9. os fatores tratados como aleatórios correspondem à população de condições sobre a qual se pretende inferir.

Se qualquer condição de balanceamento falhar, não aplicar estas fórmulas por aproximação. O caso deve ser encaminhado a um modelo geral validado (por exemplo, REML com matriz de covariância explicitamente definida) ou bloqueado com justificativa. Se os analistas não forem os mesmos entre dias, o fator analista pode estar aninhado em dia; estas EMS deixam de ser aplicáveis.

### 16.10 Verificações independentes obrigatórias da derivação

Antes de incorporar as equações ao motor, executar as verificações:

- identidade da soma de quadrados e identidade dos graus de liberdade;
- recuperação dos EMS por geração de dados com componentes conhecidas e simulação Monte Carlo;
- comparação dos estimadores por método dos momentos com software independente usando exatamente a mesma estrutura aleatória;
- verificação dos denominadores F e graus de liberdade;
- cenários de componentes nulas, pequenas e dominantes;
- avaliação da frequência de estimativas negativas e da regra de apresentação/truncamento;
- comparação da repetibilidade calculada com a variância residual intra-célula;
- teste de sensibilidade quando o efeito de dia e a distribuição de peças por dia não forem intercambiáveis.

A implementação só poderá ser validada quando o código, a referência independente, o modelo e as opções de efeitos fixos/aleatórios forem equivalentes e as diferenças estiverem dentro de tolerâncias pré-registradas.


### 16.11 Checagem numérica preliminar dos EMS

Como controle independente da álgebra, foi executada uma simulação Monte Carlo fora da CI do repositório, com 20.000 conjuntos gerados sob o modelo aleatório balanceado desta seção. Foram usados \(d=3\), \(p=4\), \(a=3\), \(r=2\), semente pseudoaleatória 20261201 e componentes geradoras:

| Componente | Variância geradora |
|---|---:|
| Dia, \(\sigma_D^2\) | 0,70 |
| Peça(Dia), \(\sigma_{P(D)}^2\) | 0,50 |
| Analista, \(\sigma_A^2\) | 0,40 |
| Dia × Analista, \(\sigma_{DA}^2\) | 0,30 |
| Peça(Dia) × Analista, \(\sigma_{PA(D)}^2\) | 0,20 |
| Erro, \(\sigma_e^2\) | 0,10 |

A comparação entre a esperança teórica e a média empírica dos quadrados médios foi:

| Fonte | EMS teórico | Média simulada |
|---|---:|---:|
| D | 22,7000 | 22,7078 |
| P(D) | 3,5000 | 3,5077 |
| A | 12,5000 | 12,4944 |
| DA | 2,9000 | 2,9064 |
| PA(D) | 0,5000 | 0,4992 |
| E | 0,1000 | 0,1000 |

Aplicando os estimadores por momentos às médias simuladas, foram recuperados aproximadamente: \(\widehat{\sigma_D^2}=0,6997\), \(\widehat{\sigma_{P(D)}^2}=0,5014\), \(\widehat{\sigma_A^2}=0,3995\), \(\widehat{\sigma_{DA}^2}=0,3009\), \(\widehat{\sigma_{PA(D)}^2}=0,1996\) e \(\widehat{\sigma_e^2}=0,1000\).

Esta checagem dá suporte preliminar à consistência dos EMS e dos estimadores balanceados, inclusive à correção do contraste de dia. Ela **não** substitui um script de referência versionado, testes automatizados reproduzíveis, comparação com software estatístico independente nem validação da implementação TypeScript. Esses itens permanecem pendentes para a etapa de validação formal.


### 16.12 Conjunto de referência C01 — fixture balanceada multi-analista

Foi versionado o arquivo [AN05_C01_BALANCED_MULTI_ANALYST.csv](./EVIDENCIAS/AN05_C01_BALANCED_MULTI_ANALYST.csv), com 48 observações sintéticas em mm:

- 2 dias;
- 4 peças exclusivas por dia;
- 3 analistas medindo todas as peças;
- 2 repetições por combinação peça × analista;
- deslocamentos aditivos de dia, peça e analista;
- repetições em \(-0,01\) e \(+0,01\) mm dentro de cada célula.

A decomposição balanceada de referência produz:

| Fonte | GL | SQ (mm²) | QM (mm²) | Componente bruta por momentos (mm²) |
|---|---:|---:|---:|---:|
| Dia | 1 | 0,1200 | 0,1200 | 0,0048333 |
| Peça(Dia) | 6 | 0,0240 | 0,0040 | 0,0006667 |
| Analista | 2 | 0,0512 | 0,0256 | 0,0016000 |
| Dia × Analista | 2 | 0,0000 | 0,0000 | 0,0000000 |
| Peça(Dia) × Analista | 12 | 0,0000 | 0,0000 | -0,0001000 |
| Erro | 24 | 0,0048 | 0,0002 | 0,0002000 |
| Total | 47 | 0,2000 | — | — |

O resultado central para AN-05 é:

\[
MS_E=0,0002\;mm^2,\qquad
\sigma_{rep}=\sqrt{0,0002}=0,0141421\;mm
\]

A componente bruta negativa de Peça(Dia) × Analista é esperada neste conjunto de controle sem interação adicionada. O teste deve preservar o valor bruto \(-0,0001\;mm^2\), sinalizar a estimativa na fronteira e não convertê-la silenciosamente em evidência de variância exatamente nula.

Este conjunto é um **controle sintético de estrutura e repetibilidade**, não uma validação completa de todos os estimadores de componentes aleatórias. O desenho contém somente dois dias e não deve ser usado isoladamente para concluir desempenho geral do estimador de dia ou para validar REML. Seu uso principal é confirmar a decomposição das células, os graus de liberdade, a identidade das somas de quadrados e a recuperação da repetibilidade intra-célula no cenário A. C01 não valida o cenário B.



A execução reproduzível é feita pela calculadora independente [an05_ems_reference.py](./EVIDENCIAS/an05_ems_reference.py), usando somente a biblioteca padrão do Python. O resultado preservado está em [AN05_C01_REFERENCE_OUTPUT.json](./EVIDENCIAS/AN05_C01_REFERENCE_OUTPUT.json). Comando:

\`\`\`bash
python an05_ems_reference.py AN05_C01_BALANCED_MULTI_ANALYST.csv
\`\`\`

A execução confirmou \(N=48\), \(GL_T=47\), identidade da soma de quadrados com erro numérico absoluto de aproximadamente \(8,52\\times10^{-15}\;mm^2\), \(MS_E=0,0002\;mm^2\) e \(\sigma_{rep}=0,0141421\;mm\). A componente bruta PA(D) foi \(-0,0001\;mm^2\), mantida sem truncamento na saída. A referência é deliberadamente limitada ao desenho balanceado C01; não implementa REML nem inferência por intervalos de confiança.



### 16.13 Cenário B — ANOVA fatorial balanceada Dia × Peça × Analista

#### 16.13.1 Delineamento e modelo aleatório

Considere:
- (d) dias;
- (p) mesmas peças físicas, identificadas de forma persistente e medidas em todos os dias;
- (a) mesmos analistas, medindo todas as peças em todos os dias;
- (r) repetições em cada célula Dia × Peça × Analista.

O total é (N=dpar). Para componentes aleatórias independentes, o modelo é:

\[
y_{ijkr}=\mu+D_i+P_j+A_k+(DP)_{ij}+(DA)_{ik}+(PA)_{jk}+(DPA)_{ijk}+\varepsilon_{ijkr}.
\]

A formulação pressupõe cruzamento completo, balanceamento, homogeneidade das variâncias e independência entre os efeitos aleatórios. Se Dia, Peça ou Analista forem fatores fixos, os efeitos correspondentes são parâmetros e esta tabela de componentes aleatórias não deve ser aplicada sem nova derivação compatível.

#### 16.13.2 Graus de liberdade

| Fonte | Graus de liberdade |
|---|---:|
| Dia (D) | (d-1) |
| Peça (P) | (p-1) |
| Analista (A) | (a-1) |
| D × P | ((d-1)(p-1)) |
| D × A | ((d-1)(a-1)) |
| P × A | ((p-1)(a-1)) |
| D × P × A | ((d-1)(p-1)(a-1)) |
| Erro | (dpa(r-1)) |
| Total | (dpar-1) |

#### 16.13.3 Quadrados médios esperados (EMS)

Denotando as componentes por \(\sigma_D^2,\sigma_P^2,\sigma_A^2,\sigma_{DP}^2,\sigma_{DA}^2,\sigma_{PA}^2,\sigma_{DPA}^2,\sigma_e^2\):

| Fonte | Esperança do quadrado médio |
|---|---|
| Erro | \(\sigma_e^2\) |
| D × P × A | \(\sigma_e^2+r\sigma_{DPA}^2\) |
| D × P | \(\sigma_e^2+r\sigma_{DPA}^2+ar\sigma_{DP}^2\) |
| D × A | \(\sigma_e^2+r\sigma_{DPA}^2+pr\sigma_{DA}^2\) |
| P × A | \(\sigma_e^2+r\sigma_{DPA}^2+dr\sigma_{PA}^2\) |
| D | \(\sigma_e^2+r\sigma_{DPA}^2+ar\sigma_{DP}^2+pr\sigma_{DA}^2+apr\sigma_D^2\) |
| P | \(\sigma_e^2+r\sigma_{DPA}^2+ar\sigma_{DP}^2+dr\sigma_{PA}^2+adr\sigma_P^2\) |
| A | \(\sigma_e^2+r\sigma_{DPA}^2+pr\sigma_{DA}^2+dr\sigma_{PA}^2+dpr\sigma_A^2\) |

#### 16.13.4 Estimadores por método dos momentos

Para o modelo inteiramente aleatório e balanceado, os estimadores brutos são:

\[
\begin{aligned}
\hat\sigma_e^2 &= MS_E,\\
\hat\sigma_{DPA}^2 &= (MS_{DPA}-MS_E)/r,\\
\hat\sigma_{DP}^2 &= (MS_{DP}-MS_{DPA})/(ar),\\
\hat\sigma_{DA}^2 &= (MS_{DA}-MS_{DPA})/(pr),\\
\hat\sigma_{PA}^2 &= (MS_{PA}-MS_{DPA})/(dr),\\
\hat\sigma_D^2 &= (MS_D-MS_{DP}-MS_{DA}+MS_{DPA})/(apr),\\
\hat\sigma_P^2 &= (MS_P-MS_{DP}-MS_{PA}+MS_{DPA})/(adr),\\
\hat\sigma_A^2 &= (MS_A-MS_{DA}-MS_{PA}+MS_{DPA})/(dpr).
\end{aligned}
\]

Os valores brutos negativos devem ser preservados e sinalizados. Não truncar silenciosamente para zero nem interpretar estimativa negativa como prova de componente populacional nula.

#### 16.13.5 Interpretação metrológica

A repetibilidade estrita é \(\sigma_{rep}^2=\sigma_e^2\), pois o erro residual compara repetições sob a mesma célula Dia × Peça × Analista. A componente Peça é variação entre itens e não deve ser somada ao GRR. A interação Dia × Peça pode representar mudança específica da peça ao longo do tempo (estabilidade/condição do item), não necessariamente variação do sistema de medição. A inclusão de Dia, Analista, D×A, P×A e D×P×A em precisão intermediária depende do objetivo metrológico, do protocolo e da população de condições à qual se deseja generalizar; deve ser declarada, não inferida automaticamente.

#### 16.13.6 Limites

A derivação vale somente para o desenho completamente cruzado e balanceado descrito. Não se aplica a peças observadas em subconjuntos de dias, analistas que não medem todas as peças, células ausentes, repetições desiguais, covariâncias adicionais ou componentes confundidas. Nesses casos, a matriz de incidência e a matriz de desenho devem ser examinadas; REML é candidato, não garantia de identificabilidade. Os intervalos de confiança e testes das componentes ainda exigem método específico e validação independente.

#### 16.13.7 Referência reproduzível C08

O script [an05_crossed_reference.py](./EVIDENCIAS/an05_crossed_reference.py) gera o caso sintético C08 e calcula a ANOVA fatorial por momentos usando somente a biblioteca padrão do Python. O desenho é 5 dias × 8 mesmas peças × 4 analistas × 3 repetições (480 observações), semente 20261208. O resultado está em [AN05_C08_REFERENCE_OUTPUT.json](./EVIDENCIAS/AN05_C08_REFERENCE_OUTPUT.json).

Na execução registrada, a identidade da soma de quadrados teve erro absoluto de aproximadamente \(2,27\times10^{-13}\). O estimador de repetibilidade foi \(0,0832147343\;mm^2\). A comparação independente com statsmodels MixedLM REML 0.14.6 convergiu por lbfgs, sem avisos; a maior diferença absoluta entre os oito componentes por momentos e REML foi \(0,0003805520\;mm^2\). Isso é uma verificação numérica da parametrização para esta realização, não validação de cobertura inferencial, IC, testes, dados desbalanceados ou motor de produção.


#### 16.13.8 Verificação Monte Carlo preliminar dos EMS

Foi realizada simulação independente com 20.000 realizações, semente 20261201, desenho 3 dias × 4 peças × 3 analistas × 2 repetições e componentes geradoras D=0,30; P=0,40; A=0,20; D×P=0,15; D×A=0,10; P×A=0,25; D×P×A=0,30; erro=0,08 mm². As médias simuladas dos quadrados médios ficaram próximas das esperanças teóricas:

| Fonte | MS médio simulado (mm²) | EMS teórico (mm²) |
|---|---:|---:|
| Dia | 9,556850 | 9,580000 |
| Peça | 10,281782 | 10,280000 |
| Analista | 7,766744 | 7,780000 |
| Dia × Peça | 1,585468 | 1,580000 |
| Dia × Analista | 1,476660 | 1,480000 |
| Peça × Analista | 2,171881 | 2,180000 |
| Dia × Peça × Analista | 0,675407 | 0,680000 |
| Erro | 0,079913 | 0,080000 |

A concordância é compatível com a derivação dos EMS para o cenário balanceado. Trata-se de checagem algébrica/numérica preliminar; não substitui validação inferencial, comparação em múltiplas configurações, análise de cobertura de intervalos ou validação do motor de produção. Os valores e condições estão preservados no JSON C08.


A simulação Monte Carlo é reproduzível por [an05_crossed_ems_monte_carlo.py](./EVIDENCIAS/an05_crossed_ems_monte_carlo.py), que requer NumPy e preserva a semente, as variâncias geradoras, as médias simuladas e os EMS teóricos.


### 16.14 Cenário B — componente de interação tripla gerada como zero (C09)

O caso C09 usa o mesmo desenho balanceado de C08 (5 dias × 8 peças × 4 analistas × 3 repetições; 480 observações), com variância geradora de Dia×Peça×Analista igual a zero e as demais componentes iguais às de C08. A referência está em [AN05_C09_REFERENCE_OUTPUT.json](./EVIDENCIAS/AN05_C09_REFERENCE_OUTPUT.json), gerada por [an05_crossed_boundary_reference.py](./EVIDENCIAS/an05_crossed_boundary_reference.py).

A estimativa bruta por momentos de Dia×Peça×Analista foi −0,0045033726 mm². O ajuste independente statsmodels MixedLM REML com Powell convergiu na fronteira (estimativa aproximada (6,57\times10^{-11}\;mm^2)) e emitiu aviso explícito de possível solução na fronteira. Excluída a componente na fronteira, a maior diferença remanescente foi 0,00280912 mm² (repetibilidade); a maior diferença global foi a própria componente na fronteira, 0,00450337 mm². A repetibilidade estimada foi 0,08723770 mm² por momentos e 0,08442858 mm² por REML.

**Interpretação:** o caso demonstra por que estimativas brutas negativas devem ser preservadas e por que a solução REML na fronteira deve ser reportada com aviso. Uma única realização não demonstra propriedades gerais do estimador, nem valida IC, testes ou implementação de produção.

## 16.15 C10 — desenhos cruzados incompletos/desbalanceados

A evidência C10 está documentada em [AN05_C10_DESENHOS_INCOMPLETOS.md](./AN05_C10_DESENHOS_INCOMPLETOS.md), com gerador/calculadora REML [an05_c10_unbalanced_reml.py](./EVIDENCIAS/an05_c10_unbalanced_reml.py) e saída [AN05_C10_REML_OUTPUT.json](./EVIDENCIAS/AN05_C10_REML_OUTPUT.json).

Foram examinados três padrões sintéticos no Cenário B: (C10A) quatro células Dia×Peça×Analista ausentes, com grafo Peça–Analista conectado; (C10B) 160 células presentes, mas com 22 células de uma repetição, 27 de duas e 111 de três; (C10C) dois componentes desconectados no grafo bipartido Peça–Analista.

REML convergiu sem avisos em C10A e C10B. Em C10C convergiu numericamente com aviso de fronteira e componente de Analista aproximadamente igual a zero. O caso demonstra que `converged=true` isoladamente não libera uma análise. Ao mesmo tempo, a desconexão não autoriza afirmar, sem análise adicional, que todos os componentes de variância sejam matematicamente não estimáveis: contrastes entre blocos não são sustentados pela incidência observada, e a estimabilidade deve ser examinada na parametrização completa.

**Conclusão limitada:** a especificação futura deve separar validação de células e réplicas, conectividade, posto/estimabilidade, convergência, fronteiras e condicionamento. Não aplicar EMS ou estimadores por momentos do desenho balanceado a estes casos. C10 é uma realização sintética por padrão; não valida IC, testes, cobertura, métodos de graus de liberdade, bootstrap ou produção. D05 permanece parcialmente especificada.

## 16.16 C11 — simulação repetida dos padrões incompletos

O estudo C11 está registrado em [AN05_C11_SIMULACAO_REPETIDA.md](./AN05_C11_SIMULACAO_REPETIDA.md), com script reproduzível [an05_c11_monte_carlo.py](./EVIDENCIAS/an05_c11_monte_carlo.py) e resumo numérico [AN05_C11_MONTE_CARLO_SUMMARY.json](./EVIDENCIAS/AN05_C11_MONTE_CARLO_SUMMARY.json).

Foram feitas 50 realizações por padrão C10A, C10B e C10C (150 ajustes REML). Convergiram 50/50, 50/50 e 47/50, respectivamente. Avisos de fronteira/singularidade ocorreram em 20/50, 10/50 e 22/50; avisos de Hessiana não definida positiva em 4/50, 2/50 e 10/50. C10C teve três falhas de convergência.

Os vieses relativos médios dos componentes variaram por cenário; em particular, o componente Analista apresentou −12,5% em C10A, +18,5% em C10B e +45,9% em C10C. O estudo reforça que convergência numérica não basta para validar estimativas nem liberar inferências.

**Limite:** 50 realizações por padrão e uma configuração geradora não sustentam critérios universais nem validação inferencial. Não foram avaliados cobertura de IC, testes, métodos de graus de liberdade, bootstrap, grade de variâncias ou implementação de produção.


## 16.17 C12 — sensibilidade a componentes nulas, pequenas e de magnitudes desiguais

O estudo exploratório C12 está registrado em [AN05_C12_SENSIBILIDADE_VARIANCIAS.md](./AN05_C12_SENSIBILIDADE_VARIANCIAS.md), com script [an05_c12_sensitivity.py](./EVIDENCIAS/an05_c12_sensitivity.py) e resumo [AN05_C12_SENSITIVITY_SUMMARY.json](./EVIDENCIAS/AN05_C12_SENSITIVITY_SUMMARY.json).

Foram comparados dois padrões incompletos do cenário B: C10B (células presentes com replicação desigual) e C10C (incidência Peça–Analista desconectada). C12A anulou a componente Analista; C12B anulou as quatro interações; C12C tornou Analista, Dia×Analista e Dia×Peça×Analista muito pequenas; C12D estabeleceu magnitudes muito desiguais entre componentes. Houve 20 realizações por padrão em C12A/B e cinco por padrão em C12C/D, totalizando 100 tentativas REML.

O C12B apresentou instabilidade acentuada: apenas 8/20 ajustes C10B e 12/20 C10C convergiram; todos os 20 ajustes C10B e 19/20 C10C apresentaram avisos de fronteira/singularidade. Em C12A, embora a variância geradora de Analista fosse zero, a média estimada permaneceu positiva (0,0422 mm² em C10B e 0,0556 mm² em C10C). C12C/D são pilotos de cinco realizações e não permitem conclusões quantitativas estáveis.

**Implicação para a especificação:** a solução futura não pode tratar componente estimada positiva como prova de componente verdadeira não nula, nem convergência como critério suficiente. Deve preservar avisos de fronteira, Hessiana, falhas e estimativas; avaliar estimabilidade e estrutura antes da inferência; e não autorizar contrastes entre blocos desconectados. Não foram definidos limites universais de aceitação.

**Limites:** um único tamanho de desenho e otimizador; sem IC, cobertura, testes, bootstrap, Satterthwaite/Kenward–Roger, sensibilidade a otimizadores ou validação TypeScript. C12 é evidência externa exploratória, não validação do motor de produção.
