# AN-05 — Comparação independente dos estimadores balanceados por REML

**Data:** 2026-12-01  
**Finalidade:** confrontar a decomposição ANOVA por momentos documentada para o desenho balanceado AN-05 com uma implementação estatística independente baseada em REML.  
**Natureza:** evidência auxiliar de auditoria, executada fora da CI e sem alteração do motor ValidaMétodo.

## 1. Modelo comparado

O desenho é hierárquico-cruzado:

- Dia (`D`);
- Peça aninhada em Dia (`P(D)`);
- Analista (`A)), cruzado com todas as peças;
- interação Dia×Analista (`DA`);
- interação Peça(Dia)×Analista (`PA(D)`);
- erro intra-célula (repetibilidade).

O modelo de efeitos aleatórios utilizado na simulação foi:

\[
y_{ijkl}=\mu+D_i+P_{j(i)}+A_k+(DA)_{ik}+(PA)_{j(i)k}+\varepsilon_{ijkl}.
\]

Os valores geradores de variância foram fixados em:

| Componente | Variância geradora (mm²) |
|---|---:|
| Dia | 0,70 |
| Peça(Dia) | 0,50 |
| Analista | 0,40 |
| Dia×Analista | 0,30 |
| Peça(Dia)×Analista | 0,20 |
| Repetibilidade | 0,10 |

## 2. Implementações confrontadas

1. **ANOVA por momentos:** fórmulas EMS e contrastes de quadrados médios descritos em [ESPECIFICACAO_TEORICA_CORRECAO_AN05.md](./ESPECIFICACAO_TEORICA_CORRECAO_AN05.md), calculados independentemente do motor de produção.
2. **REML:** `statsmodels.MixedLM` 0.14.6, com componentes de variância separados para Dia, Peça(Dia), Analista, Dia×Analista e Peça(Dia)×Analista; a variância residual foi estimada pelo modelo.

Em desenho completo, balanceado e ortogonal, os estimadores ANOVA por momentos e as estimativas REML correspondentes devem coincidir algebricamente, salvo tolerâncias numéricas do otimizador. A comparação verifica a parametrização e a alocação dos componentes no caso balanceado; não é uma comparação de cobertura inferencial ou de desempenho em desenhos desbalanceados.

## 3. Resultados

### CROSS-01

- Semente: `20261201`
- Desenho: 12 dias × 8 peças/dia × 5 analistas × 4 repetições
- N = 1.920
- REML: convergiu; o otimizador emitiu aviso de estimativa na fronteira.

| Componente | Gerador | ANOVA por momentos | REML | Diferença absoluta |
|---|---:|---:|---:|---:|
| Dia | 0,700000 | 1,206390 | 1,206872 | 0,000482 |
| Peça(Dia) | 0,500000 | 0,369110 | 0,369244 | 0,000134 |
| Analista | 0,400000 | 0,008255 | 0,008215 | 0,000040 |
| Dia×Analista | 0,300000 | 0,252307 | 0,252207 | 0,000099 |
| Peça(Dia)×Analista | 0,200000 | 0,247488 | 0,247467 | 0,000022 |
| Repetibilidade | 0,100000 | 0,097807 | 0,097808 | 0,000001 |

Diferença absoluta máxima: **0,00048183 mm²**. O componente de Analista ficou próximo de zero, embora a variância geradora fosse 0,40 mm². O aviso de fronteira foi preservado como limitação do ajuste; não se interpreta essa realização como recuperação satisfatória de todos os valores geradores.

### CROSS-02

- Semente: `20261202`
- Desenho: 10 dias × 6 peças/dia × 8 analistas × 3 repetições
- N = 1.440
- REML: convergiu sem avisos.

| Componente | Gerador | ANOVA por momentos | REML | Diferença absoluta |
|---|---:|---:|---:|---:|
| Dia | 0,700000 | 0,483425 | 0,483462 | 0,000038 |
| Peça(Dia) | 0,500000 | 0,556931 | 0,556858 | 0,000073 |
| Analista | 0,400000 | 0,289632 | 0,289652 | 0,000020 |
| Dia×Analista | 0,300000 | 0,316264 | 0,316305 | 0,000041 |
| Peça(Dia)×Analista | 0,200000 | 0,194644 | 0,194630 | 0,000013 |
| Repetibilidade | 0,100000 | 0,107211 | 0,107213 | 0,000002 |

Diferença absoluta máxima: **0,00007313 mm²**.

## 4. Interpretação e limites

- Nos dois desenhos balanceados, os estimadores por momentos concordaram com as estimativas REML até diferenças numéricas inferiores a 0,0005 mm².
- A concordância sustenta a decomposição dos quadrados médios e a correspondência dos seis componentes no caso balanceado.
- As diferenças entre estimativas e variâncias geradoras são esperadas em realizações finitas; CROSS-01 ilustra especialmente instabilidade/fronteira para o fator Analista.
- Esta evidência não valida intervalos de confiança, testes F, Satterthwaite, bootstrap, REML em desenhos desbalanceados, desenhos desconectados, componentes negativos por momentos ou a implementação TypeScript do ValidaMétodo.
- Não valida o diagnóstico `canRunNestedAnova` nem corrige a contaminação de repetibilidade demonstrada em E-004.
- O estudo não foi executado pela CI do repositório; não deve ser descrito como teste automatizado do produto.

## 5. Conclusão

**Resultado:** verificação independente balanceada aprovada, com ressalva de fronteira no CROSS-01. A decomposição por momentos e o ajuste REML independente produziram estimativas numericamente concordantes nos dois desenhos completos e balanceados.

**Estado do defeito AN-05:** permanece **aberto**. Antes de qualquer implementação corretiva, ainda são necessários casos de interação e componentes nulos, desenhos incompletos/desbalanceados e desconectados, validação das regras de inferência e testes automatizados no repositório. Nenhum código de produção foi modificado nesta etapa.


## 6. Casos adicionais de interação — C05 e C06

Foram executadas duas simulações adicionais com o mesmo modelo REML independente e a mesma decomposição por momentos. Ambas usaram 6 dias × 6 peças/dia × 4 analistas × 3 repetições (N = 432), Python 3.13.5, NumPy 2.3.5, pandas 2.2.3, SciPy 1.17.0 e statsmodels 0.14.6.

### C05 — interação Peça(Dia)×Analista dominante

- Semente: `20261205`
- Variâncias geradoras (mm²): Dia 0,20; Peça(Dia) 0,30; Analista 0,15; Dia×Analista 0,40; Peça(Dia)×Analista 0,80; repetibilidade 0,10.
- REML convergiu sem avisos.
- Estimativas por momentos / REML (mm²):

| Componente | Momentos | REML |
|---|---:|---:|
| Dia | 0,295344 | 0,295389 |
| Peça(Dia) | 0,228796 | 0,228807 |
| Analista | 0,211352 | 0,211397 |
| Dia×Analista | 0,237261 | 0,237342 |
| Peça(Dia)×Analista | 0,896062 | 0,895976 |
| Repetibilidade | 0,123691 | 0,123693 |

Diferença absoluta máxima: **0,00008556 mm²**. A interação Peça(Dia)×Analista foi recuperada como componente separado e dominante, sem ser absorvida pela repetibilidade.

### C06 — interação Peça(Dia)×Analista gerada como zero

- Semente: `20261206`
- Variâncias geradoras (mm²): Dia 0,20; Peça(Dia) 0,30; Analista 0,15; Dia×Analista 0,40; Peça(Dia)×Analista 0,00; repetibilidade 0,10.
- REML convergiu, mas emitiu aviso de possível estimativa na fronteira.
- Estimativas por momentos / REML (mm²):

| Componente | Momentos | REML |
|---|---:|---:|
| Dia | 0,765054 | 0,765121 |
| Peça(Dia) | 0,219539 | 0,219563 |
| Analista | 0,025447 | 0,025465 |
| Dia×Analista | 0,465090 | 0,465041 |
| Peça(Dia)×Analista | 0,004433 | 0,004433 |
| Repetibilidade | 0,095092 | 0,095091 |

Diferença absoluta máxima: **0,00006700 mm²**. A componente estimada para a interação gerada como zero ficou pequena e positiva (≈0,00443 mm²), ilustrando que uma realização finita não precisa produzir exatamente zero. O aviso de fronteira foi mantido no registro.

**Limite de evidência dos casos C05/C06:** os dados foram gerados deterministicamente em memória pelas sementes e pelos parâmetros acima; nesta rodada não foram versionados arquivos CSV individuais nem um script executável específico para regenerá-los. Portanto, estes resultados são uma comparação exploratória registrada, menos reprodutível que os artefatos C01. Não os tratar como fixtures formais aprovadas. A etapa seguinte deverá materializar os geradores e os dados antes de usá-los como critérios de aceitação.
