# AN-05 — revisão técnica da derivação do Cenário B (Dia × Peça × Analista)

- **Data:** 2026-12-02
- **Branch:** `docs/an05-revisao-cenario-b-ems`
- **Base documental:** `ESPECIFICACAO_TEORICA_CORRECAO_AN05.md`, seção 16.13; `AN05_MATRIZ_DECISAO_D05_FATORES_E_ESTIMANDOS.md`; `AN05_C13_PROTOCOLO_VALIDACAO_INFERENCIAL.md`.
- **Estado:** revisão técnica documental; não é ratificação de D05, validação inferencial C13 ou autorização de implementação.
- **Escopo:** verificar a coerência algébrica dos EMS e estimadores por momentos do Cenário B balanceado, explicitar hipóteses e delimitar o próximo trabalho.

## 1. Definição inequívoca do Cenário B

O Cenário B ocorre quando o mesmo identificador persistente de peça (`validationId + partId`) aparece em mais de um dia. Para o modelo balanceado desta revisão:

- (d) dias;
- (p) mesmas peças físicas, observadas em todos os dias;
- (a) mesmos analistas, medindo todas as peças em todos os dias;
- (r) repetições explícitas por célula Dia × Peça × Analista;
- (N=dpar) observações.

A peça é cruzada com Dia, não aninhada em Dia. Analista também está cruzado com Dia e Peça. O modelo não pode reutilizar os EMS de Peça(Dia) do Cenário A.

## 2. Modelo aleatório balanceado de referência

Sob efeitos aleatórios independentes, homocedasticidade e cruzamento completo:

[
y_{ijkr}=mu+D_i+P_j+A_k+(DP)_{ij}+(DA)_{ik}+(PA)_{jk}+(DPA)_{ijk}+arepsilon_{ijkr}.
]

As componentes são:

- (sigma_D^2): variação entre dias;
- (sigma_P^2): variação entre peças;
- (sigma_A^2): variação entre analistas;
- (sigma_{DP}^2): interação Dia × Peça;
- (sigma_{DA}^2): interação Dia × Analista;
- (sigma_{PA}^2): interação Peça × Analista;
- (sigma_{DPA}^2): interação Dia × Peça × Analista;
- (sigma_e^2): erro residual dentro da célula Dia × Peça × Analista.

Esta é uma parametrização inteiramente aleatória. Se algum fator for fixo, a interpretação e os EMS relevantes mudam; a tabela abaixo não deve ser aplicada automaticamente a modelos mistos ou fixos.

## 3. Graus de liberdade

| Fonte | GL |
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

A soma dos graus de liberdade das fontes é (dpar-1), como requerido pela decomposição fatorial balanceada.

## 4. Quadrados médios esperados (EMS)

| Fonte | EMS |
|---|---|
| Erro | (sigma_e^2) |
| D × P × A | (sigma_e^2+rsigma_{DPA}^2) |
| D × P | (sigma_e^2+rsigma_{DPA}^2+arsigma_{DP}^2) |
| D × A | (sigma_e^2+rsigma_{DPA}^2+prsigma_{DA}^2) |
| P × A | (sigma_e^2+rsigma_{DPA}^2+drsigma_{PA}^2) |
| D | (sigma_e^2+rsigma_{DPA}^2+arsigma_{DP}^2+prsigma_{DA}^2+aprsigma_D^2) |
| P | (sigma_e^2+rsigma_{DPA}^2+arsigma_{DP}^2+drsigma_{PA}^2+adrsigma_P^2) |
| A | (sigma_e^2+rsigma_{DPA}^2+prsigma_{DA}^2+drsigma_{PA}^2+dprsigma_A^2) |

**Resultado da revisão algébrica:** os EMS registrados na seção 16.13 da especificação teórica são coerentes com o modelo inteiramente aleatório, balanceado e completamente cruzado acima. A conclusão é restrita a essas hipóteses.

## 5. Estimadores por método dos momentos

A inversão dos EMS fornece:

[
egin{aligned}
widehat{sigma_e^2} &= MS_E,\
widehat{sigma_{DPA}^2} &= (MS_{DPA}-MS_E)/r,\
widehat{sigma_{DP}^2} &= (MS_{DP}-MS_{DPA})/(ar),\
widehat{sigma_{DA}^2} &= (MS_{DA}-MS_{DPA})/(pr),\
widehat{sigma_{PA}^2} &= (MS_{PA}-MS_{DPA})/(dr),\
widehat{sigma_D^2} &= (MS_D-MS_{DP}-MS_{DA}+MS_{DPA})/(apr),\
widehat{sigma_P^2} &= (MS_P-MS_{DP}-MS_{PA}+MS_{DPA})/(adr),\
widehat{sigma_A^2} &= (MS_A-MS_{DA}-MS_{PA}+MS_{DPA})/(dpr).
end{aligned}
]

A inversão é consistente com os EMS. Em particular, cada efeito principal exige subtrair as duas interações de segunda ordem que o contêm e adicionar novamente a interação tripla. Não se deve estimar uma componente de efeito principal por uma simples diferença entre seu quadrado médio e um único termo de interação.

As estimativas brutas negativas devem permanecer visíveis na evidência e ser sinalizadas. Truncamento para zero, quando adotado para algum resumo operacional, não pode apagar a estimativa bruta nem ser confundido com prova de componente populacional nula.

## 6. Interpretação metrológica

### 6.1 Repetibilidade

Para esta parametrização, a repetibilidade estrita é:

[
sigma_{rep}^2=sigma_e^2=E(MS_E).
]

O erro residual compara réplicas da mesma combinação Dia × Peça × Analista. Portanto, deslocamentos entre analistas e interações envolvendo Dia/Peça/Analista não podem ser incorporados ao resíduo e rotulados como repetibilidade.

### 6.2 Componentes que não entram automaticamente no GRR

- (sigma_P^2) representa variação entre peças e não é componente do sistema de medição.
- (sigma_{DP}^2) pode representar mudança específica da peça entre dias; sua interpretação pode ser de estabilidade temporal/condição do item, não necessariamente variação do sistema.
- (sigma_A^2), (sigma_{DA}^2), (sigma_{PA}^2) e (sigma_{DPA}^2) só entram em uma medida de precisão intermediária conforme o conjunto de condições que o protocolo pretende variar e a população-alvo declarada.

Não existe uma soma universal de componentes chamada GRR que possa ser escolhida sem definição prévia do estimando.

## 7. Limites que permanecem abertos

A derivação não resolve as seguintes situações:

1. **Fatores fixos ou mistos:** requerem especificação e inferência compatíveis com os efeitos fixos e com a população-alvo.
2. **Cruzamento incompleto:** peças observadas em subconjuntos de dias, células ausentes ou analistas que não medem todas as combinações não admitem aplicação direta dos EMS balanceados.
3. **Replicação desigual:** não aplicar estimadores por momentos balanceados por aproximação.
4. **Dependência temporal adicional:** o modelo pressupõe independência dos termos residuais; se houver autocorrelação ou outra covariância entre observações repetidas da mesma peça ao longo dos dias, ela precisa ser especificada e validada.
5. **Identificabilidade:** conectividade do grafo não substitui análise do posto da matriz do modelo, estimabilidade de contrastes, fronteiras e condicionamento.
6. **Inferência:** a derivação de EMS não fornece, por si só, intervalos de confiança, testes, graus de liberdade aproximados, bootstrap ou cobertura nominal.

REML é um método candidato para estruturas incompletas, não uma autorização automática: convergência numérica isolada não prova identificabilidade nem validade inferencial.

## 8. Relação com evidências existentes

A documentação atual já contém:

- C08: fixture balanceada do Cenário B e comparação pontual com REML independente;
- C09: componente tripla gerada como zero e comportamento na fronteira;
- C10: padrões incompletos/desbalanceados;
- C11: simulação repetida dos padrões C10;
- C12: sensibilidade a componentes nulas, pequenas e magnitudes desiguais;
- C13: protocolo proposto de validação inferencial, ainda não executado.

Essas evidências são úteis para caracterização e pesquisa. C08 é uma comparação pontual; C09–C12 são estudos exploratórios com limitações de tamanho/configuração. Nenhuma delas valida cobertura de intervalos, erro tipo I, poder, métodos de graus de liberdade ou o motor TypeScript.

## 9. Deliberações ainda necessárias para D05

A derivação balanceada não determina as escolhas de domínio. Para ratificar D05, o protocolo institucional precisa declarar:

| Questão | Decisão necessária |
|---|---|
| Analistas | níveis fixos observados ou amostra de uma população de analistas qualificados? |
| Dias | dias específicos fixos ou amostra de dias da rotina operacional? |
| Peças | peças de referência específicas ou amostra de uma população de dispositivos? |
| Finalidade | comparar apenas os níveis observados, generalizar para a rotina ou apresentar estimandos separados? |
| Equipamento | permanecer constante/metadado ou ser fator de interesse com delineamento próprio? |
| Precisão intermediária | quais condições variam na rotina-alvo e quais componentes devem compor o estimando? |

**Recomendação de governança:** manter a classificação física A/B/parcial separada da escolha fixo/aleatório e da definição dos estimandos. Não selecionar a Estratégia F, R ou M em nome do usuário sem que a população-alvo e a finalidade da conclusão estejam formalizadas.

## 10. Próxima etapa técnica

1. Revisar esta checagem algébrica contra o script independente C08 e preservar a equivalência exata da parametrização.
2. Congelar, após deliberação D05, uma grade C13 confirmatória para o Cenário B balanceado.
3. Definir métricas primárias, número de simulações a partir da precisão Monte Carlo desejada e critérios de falha/não liberação antes de observar os resultados.
4. Estender a validação a desenhos incompletos apenas com modelos/covariâncias explicitamente definidos.
5. Somente depois da validação independente, especificar o contrato de saída e os testes TypeScript do motor.

**Conclusão:** a derivação EMS e os estimadores por momentos do Cenário B balanceado foram revisados e são algebricamente coerentes sob o modelo inteiramente aleatório e completamente cruzado. D05 continua parcialmente especificada; C13 continua como protocolo não executado; A-AN05-01 permanece aberto. Nenhum código de produção foi alterado e nenhum resultado metrológico foi liberado.
