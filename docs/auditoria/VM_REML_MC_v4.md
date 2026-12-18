# PE-09 · Taxas de perda e elegibilidade estatística

17/12/2026 · Campanha v4 · Base 3b13c61 · [Taxas fixas](VM_REML_MC_v4.csv) · [Limite inferior](VM_REML_LIMITS_v4.csv) · [Campanha anterior](VM_REML_MC_v3.md)

## Decisão proposta

Investigar o mecanismo da perda antes de interpretar a variância. No cruzado, perder a maior das 20 réplicas em cada célula manteve a cobertura da média em 94,88%, mas reduziu a cobertura da variância residual para 70,88%. A preservação da média ou do posto, isoladamente, não garante a qualidade do estudo. Nenhuma das quatro taxas foi adotada como limite institucional.

## Experimento com perda exata por célula

Cada linha compara três mecanismos para a cobertura do intervalo de 95% da variância residual. As quatro últimas colunas referem-se apenas ao descarte dos maiores valores em todas as células. O viés é a média das estimativas menos o alvo original. H adiciona uma unidade de variância entre corpos individuais.

| Desenho | Perda | n | Cob. residual sorteio | Cob. residual mista | Cob. residual maiores | Cob. média | Viés média | Viés var. grupo | Viés var. residual |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Cruzado | 5% | 152 | 94,94% | 88,88% | 70,88% | 94,88% | -0,0958 | 0,0115 | -0,1574 |
| Cruzado | 10% | 144 | 95,08% | 78,62% | 34,92% | 94,22% | -0,1795 | 0,0135 | -0,2546 |
| Cruzado | 20% | 128 | 95,02% | 63,96% | 4,98% | 92,60% | -0,3305 | 0,0156 | -0,3850 |
| Cruzado | 30% | 112 | 95,26% | 56,74% | 0,58% | 89,48% | -0,4736 | 0,0175 | -0,4759 |
| Aninhado | 5% | 152 | 94,70% | 88,66% | 69,72% | 94,24% | -0,0969 | -0,0078 | -0,1630 |
| Aninhado | 10% | 144 | 94,94% | 77,78% | 32,42% | 92,46% | -0,1804 | -0,0037 | -0,2617 |
| Aninhado | 20% | 128 | 95,14% | 60,16% | 3,92% | 87,42% | -0,3312 | 0,0026 | -0,3941 |
| Aninhado | 30% | 112 | 95,18% | 50,30% | 0,36% | 79,64% | -0,4740 | 0,0072 | -0,4866 |
| Aninhado + H | 5% | 152 | 94,96% | 88,70% | 70,36% | 93,64% | -0,1395 | 0,0045 | -0,3194 |
| Aninhado + H | 10% | 144 | 95,00% | 78,12% | 34,34% | 90,18% | -0,2579 | 0,0131 | -0,5176 |
| Aninhado + H | 20% | 128 | 95,16% | 59,84% | 4,46% | 81,00% | -0,4718 | 0,0251 | -0,7843 |
| Aninhado + H | 30% | 112 | 95,00% | 50,26% | 0,54% | 66,36% | -0,6744 | 0,0345 | -0,9712 |

Foram geradas 5.000 realizações por configuração. Cada base de 160 observações gerou um controle completo e 16 condições com perda. Total de 255.000 ajustes espectrais em 51 cenários pareados. Os aninhados compartilham efeitos e erros básicos entre as duas configurações. As condições sobre a mesma base são dependentes.

- Dois analistas, um dia, um lote, quatro peças compartilhadas no cruzado ou quatro origens por analista no aninhado. Cada combinação analista × peça ou origem tem 20 réplicas. Quantidades escolhidas para evitar arredondamento e respeitar o limite de 160 linhas do motor. A v3 usava outro desenho. Comparações entre campanhas não isolam o efeito da taxa.
- Média 50, efeito de grupo normal com variância 1 e erro independente normal com variância 1 ou 2 com H. No aninhado, a variância residual combina a medição e a heterogeneidade entre corpos. Os fatores fixos dos dois analistas têm a mesma média na geração.
- A cada taxa, retirar 1, 2, 4 ou 6 réplicas por célula. No sorteio, posições aleatórias sem reposição. Na seleção extrema, descartar os maiores ou os menores. Na seleção mista, cada célula tem probabilidade de 50% de descartar os maiores e, caso contrário, segue o sorteio. Máscaras aninhadas entre taxas. O CSV inclui também a perda dos menores.
- REML espectral com restrição de não negatividade e intervalos da [v2](VM_REML_MC_v2.md). Intervalo t de 95% da média com variância entre médias de grupo centradas dentro de estrato, dividida pelo número de grupos. Três graus de liberdade no cruzado e seis no aninhado. Intervalo residual por qui-quadrado, grupo pela projeção de Bonferroni e razão por F. A cobertura compara com o parâmetro anterior à seleção. A seleção por valor compromete os pressupostos desses intervalos.
- O CSV inclui RMSE, frequência na fronteira, larguras e cobertura. delta indica diferença contra sorteio à mesma taxa, se_delta o erro-padrão da diferença pareada. Para 5.000 repetições, o erro-padrão de Monte Carlo de cada cobertura é no máximo 0,71 ponto percentual. Os contrastes não são testes de decisão regulatória.

## Censura por limite instrumental sintético

Para cada taxa alvo p, fixou-se L = 50 + √(2 + H) Φ⁻¹(p), com H igual a zero ou um. Valores abaixo de L foram excluídos. O número retido varia por estudo porque há dependência dentro do grupo. Este cenário descreve a média bruta dos valores visíveis e não ajusta REML balanceado aos dados censurados. O limite é ilustrativo, sem equivalência automática com LD ou LQ do laboratório.

| Desenho | Alvo | Perda média | P5 | P95 | Estudos com célula vazia | Viés da média visível |
|---|---:|---:|---:|---:|---:|---:|
| Cruzado | 5% | 5,01% | 0,00% | 15,63% | 0,04% | 0,1449 |
| Cruzado | 10% | 9,98% | 0,63% | 25,00% | 0,24% | 0,2600 |
| Cruzado | 20% | 19,97% | 4,38% | 40,00% | 1,94% | 0,4692 |
| Cruzado | 30% | 30,04% | 10,00% | 52,53% | 6,64% | 0,6697 |
| Aninhado | 5% | 4,91% | 0,63% | 11,88% | 0,04% | 0,1462 |
| Aninhado | 10% | 9,89% | 2,50% | 20,00% | 0,30% | 0,2642 |
| Aninhado | 20% | 19,92% | 8,13% | 34,38% | 1,96% | 0,4790 |
| Aninhado | 30% | 30,02% | 14,37% | 46,25% | 7,06% | 0,6847 |
| Aninhado + H | 5% | 4,98% | 1,25% | 10,63% | 0,00% | 0,1816 |
| Aninhado + H | 10% | 9,97% | 3,75% | 18,13% | 0,00% | 0,3278 |
| Aninhado + H | 20% | 20,03% | 10,00% | 31,87% | 0,12% | 0,5937 |
| Aninhado + H | 30% | 30,03% | 17,50% | 43,16% | 0,98% | 0,8451 |

## Matriz de elegibilidade · proposta PE09-screening-1

A tela de perdas e o JSON exibem o mesmo diagnóstico. A taxa apresentada é a fração de IDs planejados sem um único resultado numérico utilizável. Inclui duplicidades e pendências, portanto pode diferir da taxa de exclusão deliberada do experimento. Uma linha externa não aumenta o denominador. A triagem usa códigos planejados e exige consulta adicional à reconciliação e às justificativas.

| Condição | Tratamento recomendado | Evidência para reavaliação |
|---|---|---|
| ID externo, repetido ou sem vínculo | Reconciliar antes de interpretar | Arquivo bruto, ID e trilha |
| Perda com posto preservado | Investigar o motivo e comparar sensibilidades | Regra de exclusão, ordem das réplicas, limites do instrumento |
| Posto reduzido ou grupos desconectados | Restringir os contrastes sem suporte | Matriz do modelo e estimabilidade por contraste |
| Célula com uma leitura ou GL residual zero | Rever repetibilidade e modelo de variância | Réplicas, origem e decomposição do erro |
| Censura ou seleção plausível | Submeter o método de análise à revisão científica | Dados censurados, hipóteses, sensibilidade e validação independente |
| Sem resultados utilizáveis | Não inferir desempenho | Coleta recuperada ou novo estudo |

“Observado” registra a condição verificada. “Revisar” exige investigação. “Sem suporte” delimita o critério ou contraste afetado. A matriz não aprova estudos, não substitui os bloqueios oficiais e não identifica o mecanismo de perda por inspeção dos valores.

## Reprodução e controles

[Gerador](../../scripts/vm_reml_mc_v4.py) · [Testes](../../scripts/test_vm_reml_mc_v4.py). Python 3.9.1, NumPy 1.26.4, SciPy 1.13.1, Node 24.21.0, Windows. Semente 20261218 combinada com o indicador do desenho.

```text
python scripts/vm_reml_mc_v4.py
python -m unittest discover -s scripts -p "test_vm_reml_mc*.py"
npm test
npm run build
npm run test:e2e -- --workers=1 --reporter=list
```

Todos os ajustes foram confrontados com somas de quadrados balanceadas. Os primeiros cinco por cenário foram verificados no motor TypeScript experimental (255 confrontos, diferença absoluta máxima 5,12 × 10⁻⁷, tolerância 10⁻⁶ + 10⁻⁵ vezes o módulo da referência). O viés médio esperado dos valores retidos foi calculado separadamente por integração da densidade normal ponderada pela probabilidade binomial de retenção entre 20 réplicas. A tolerância de cinco erros-padrão nos controles estocásticos é de regressão numérica. A repetição local produziu arquivos idênticos em bytes.

Limitações adicionais incluem apenas um lote e um dia, poucos grupos, erros gaussianos independentes e taxas estratificadas. A próxima investigação proposta deve variar os grupos afetados e avaliar censura com modelo explícito antes de definir critérios científicos.

Verificação da candidata em 17/12/2026. Passaram os 12 testes científicos Python, 547 unitários e 34 testes Chromium, incluindo a matriz nos dois perfis físicos e no JSON. Build aprovado com aviso de pacote acima de 900 kB. G2, G3 e G4 permanecem pendentes de aceite integral.
