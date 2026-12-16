# PE-08 · Perdas, orçamento e estudo de precisão intermediária

## Uso na análise

Abrir Análise depois de salvar a coleta física vinculada. Em Cobertura do plano por fator, selecionar analista, dia, lote ou origem. O numerador inclui IDs planejados com um único registro numérico finito, inclusive zero. A classificação segue os códigos do planejamento. Os modelos de suporte anteriores usam os rótulos da coleta. Em caso de remapeamento, verificar a correspondência no histórico antes da interpretação.

As barras contam observações, sem percentual mínimo de aceite. Células incompletas distingue ausência, valor pendente e ID duplicado. Células com um resultado não oferecem replicação interna. Desconexão de pares é uma limitação estrutural. Conexão não comprova estimabilidade conjunta. A perda de um nível limita o contraste original mesmo quando se conseguem estimativas com os dados restantes.

Exportar diagnóstico JSON produz VM-PE08-impact/1 com estudo, versão, plano, semente, data, contagens, IDs afetados, alertas, referências a eventos de baixa, trocas e alterações. Contém justificativas que podem identificar pessoas. Tratar como registro técnico do estudo. Os eventos referem-se ao histórico do estudo e podem preceder o plano corrente. A exportação não substitui a trilha íntegra nem o laudo. O relatório gerado inclui os alertas no campo de limitações.

## Revisão de incerteza

A triagem lexical indica nomes repetidos, possível sobreposição da precisão intermediária com componentes individuais e, no destrutivo, heterogeneidade possivelmente incluída no residual. Os números indicam posições na tabela. A aba de incerteza usa as linhas editadas. Exportação e relatório usam a versão salva. Alertas não excluem parcelas, não quantificam correlações e podem ter falsos positivos ou omissões. Conferir certificados, mensurando e fonte de cada parcela. A síntese Top-Down sinaliza a origem substituta quando não há sd de precisão intermediária. Essa identificação vale para novas sínteses. A regra numérica anterior permanece e requer revisão antes do uso.

## Modelo candidato isolado

O módulo experimentalPrecision é importado somente nos testes. Unidades independentes em um nível e lote, desenho completo analista × dia com r réplicas por célula. Assumir efeitos aleatórios independentes normais para analista A, dia D, interação AD e erro E. Não aplicar a leituras correlacionadas da mesma peça. Para destrutivos, o residual pode incorporar heterogeneidade do material.

Para a analistas e d dias, as estimativas de momentos são (QM_A − QM_AD)/(dr), (QM_D − QM_AD)/(ar), (QM_AD − QM_E)/r e QM_E. Preservar momentos negativos e suspender a estimativa nesse caso ou se o residual for nulo. A precisão intermediária de uma determinação é a raiz da soma das quatro variâncias. Não é a incerteza da média de qualquer desenho.

O intervalo conservador usa limites qui-quadrado centrais de 98,75% para cada esperança de quadrado médio e soma ponderada com pesos 1/(dr), 1/(ar), (1−1/a−1/d)/r e 1−1/r. O limite simultâneo nominal de pelo menos 95% pressupõe o modelo completo. A cobertura condicional após suprimir casos com momentos negativos não foi qualificada. Não houve integração desse modelo ao orçamento operacional.

Referência numérica independente por NumPy e SciPy para os 18 dados fictícios do teste com GL 2, 2, 4 e 9. Quadrados médios 1352/9, 1352/9, 68/9 e 2. Desvio 7,234178 e limites 3,257166 e 89,517339. O intervalo amplo reflete a escassez de graus de liberdade. Pendentes comparação externa ampliada, precisão por perfil, tratamento de fronteiras e G3/G4.
