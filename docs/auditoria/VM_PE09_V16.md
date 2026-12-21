# PE-09 v16 · Confirmação adaptativa e sensibilidade à censura

20/12/2026 · [Estudos individuais](VM_PE09_BOOT_v16.csv) · [Matriz](VM_PE09_MATRIX_v16.csv) · [Novas calibrações](VM_PE09_SIZE_v16.csv) · [Contrastes pareados](VM_PE09_PAIRED_v16.csv)

## Conclusões de planejamento

Os candidatos **24 × 120 e 24 × 165** voltaram a apresentar estimativas de potência acima de 80% e 90%, respectivamente. Os limites inferiores adaptativos foram 76,47% e 84,84%. **Nenhum dos dez cenários obteve confirmação conjunta.** A incerteza não permite descartar nem certificar as metas com este protocolo.

Na grade, 32 × 95 e 32 × 130 atenderam às metas em 5%, 10% e 20% de censura e permaneceram inconclusivos a 30%. Não houve falhas nas novas calibrações e avaliações. No bootstrap de 32 × 130, os mesmos 37 de 40 estudos sob H1 rejeitaram H0 nas quatro taxas. Em 32 × 95, cada comparação com 30% trouxe duas rejeições adicionais entre os pares com decisão. Esses resultados não estabelecem invariância à censura.

A próxima etapa deve pré-especificar um tamanho externo para cada meta com base na precisão desejada, reservar novas sementes e quantificar o impacto dos inconclusivos antes de alterar qualquer recomendação automática.

## Candidatos com 24 grupos

Aumentamos de 20 para 100 estudos externos por hipótese e desenho, mantendo 30% de censura. Os 400 estudos desta etapa usam novas sementes. Os da [v15](VM_PE09_V15.md) ficam no histórico e não entram nas proporções abaixo. Cada linha tem 100 estudos para o erro tipo I e outros 100 para a potência.

| Desenho | Meta | Potência A / B da grade | Erro I adaptativo (IC 95%) | Potência adaptativa (IC 95%) | Sem decisão H0 / H1 | Meta adaptativa |
|---|---:|---:|---:|---:|---:|---|
| 24 × 120 | 80% | 83,1% / 85,15% | 2% (0,24%–7,04%) | 85% (76,47%–91,35%) | 1 / 4 | inconclusiva |
| 24 × 165 | 90% | 92,85% / 92,8% | 4% (1,1%–9,93%) | 92% (84,84%–96,48%) | 0 / 2 | inconclusiva |

Se todos os casos sem decisão sob H1 fossem rejeições, a proporção observada chegaria a 89% em 24 × 120 e 94% em 24 × 165. Essa conta mostra o impacto máximo desses casos sobre a estimativa pontual.

## Desenhos limítrofes

O desenho 32 × 95 tem meta de 80% e o desenho 32 × 130, de 90%. Cada combinação de desenho, taxa e hipótese usa 40 estudos externos. Ao mudar de taxa, preservamos a série latente de cada estudo e usamos outro fluxo aleatório para gerar o bootstrap. As 640 avaliações correspondem a 160 séries latentes. Os contrastes abaixo contam apenas pares com decisão em ambas as taxas.

| Desenho | Censura | Potência A / B | Meta na grade | Potência adaptativa (IC 95%) | Erro I adaptativo | Sem decisão H0 / H1 | Meta adaptativa |
|---|---:|---:|---|---:|---:|---:|---|
| 32 × 95 | 5% | 84,45% / 84,55% | atingida | 77,5% (61,55%–89,16%) | 5% | 2 / 0 | inconclusiva |
| 32 × 95 | 10% | 84,7% / 83,5% | atingida | 72,5% (56,11%–85,4%) | 5% | 2 / 4 | inconclusiva |
| 32 × 95 | 20% | 82,8% / 81,95% | atingida | 77,5% (61,55%–89,16%) | 7,5% | 1 / 3 | inconclusiva |
| 32 × 95 | 30% | 82,25% / 81,15% | inconclusiva | 70% (53,47%–83,44%) | 7,5% | 0 / 3 | inconclusiva |
| 32 × 130 | 5% | 93,95% / 93,35% | atingida | 92,5% (79,61%–98,43%) | 5% | 0 / 0 | inconclusiva |
| 32 × 130 | 10% | 93,85% / 93,55% | atingida | 92,5% (79,61%–98,43%) | 2,5% | 1 / 0 | inconclusiva |
| 32 × 130 | 20% | 93,8% / 93,15% | atingida | 92,5% (79,61%–98,43%) | 2,5% | 0 / 0 | inconclusiva |
| 32 × 130 | 30% | 91,65% / 91% | inconclusiva | 92,5% (79,61%–98,43%) | 2,5% | 1 / 0 | inconclusiva |

| Desenho | Censura comparada a 30% | Pares com decisão sob H1 | Rejeição só na taxa indicada | Rejeição só a 30% | Pares sem decisão completa |
|---|---:|---:|---:|---:|---:|
| 32 × 95 | 5% | 37 | 2 | 0 | 3 |
| 32 × 95 | 10% | 34 | 2 | 0 | 6 |
| 32 × 95 | 20% | 35 | 2 | 0 | 5 |
| 32 × 130 | 5% | 40 | 0 | 0 | 0 |
| 32 × 130 | 10% | 40 | 0 | 0 | 0 |
| 32 × 130 | 20% | 40 | 0 | 0 | 0 |

Os contrastes são descritivos. Uma mudança de decisão pode refletir tanto a censura quanto a variabilidade interna do bootstrap. A exclusão dos pares sem decisão completa vale apenas para esses contrastes. A matriz considera todos os estudos.

## Critérios e limites

O modelo gaussiano tem intercepto aleatório por grupo, média zero, variância total unitária e correlação intraclasse zero em H0 ou 1% em H1. O limite inferior é o quantil marginal normal da taxa indicada. As taxas são alvos e a quantidade de leituras censuradas varia por estudo. Não simulamos perdas de coleta.

- **Grade.** Mantivemos os [resultados de 30%](VM_PE09_SIZE_v15.csv) e estendemos as duas rodadas independentes A e B a 5%, 10% e 20% nos desenhos de 32 grupos. São 65.988 avaliações adicionais. Cada rodada usa 1.999 estudos para o corte, 1.500 para erro tipo I e 2.000 para potência. Reutilizamos as sementes entre taxas dentro de cada rodada. Para atingir a meta, ambas devem cumprir os critérios da v15, inclusive ausência de falhas na calibração e na avaliação.
- **Bootstrap adaptativo.** Para cada conjunto externo, estimamos média e escala residual sob H0, geramos novos dados e reaplicamos o limite absoluto. Usamos a razão de verossimilhanças da v15 e os cinco estágios da v12, com 49, 199, 799, 1.999 e 4.999 tentativas acumuladas. O ajuste de Bonferroni controla as cinco verificações internas. Ele não ajusta os intervalos entre desenhos.
- **Decisão.** As taxas externas são rejeições divididas pelo total planejado. Exigimos ausência de falhas numéricas externas, IC binomial exato de 95% do erro tipo I contendo 5% e limite inferior do IC de potência pelo menos igual à meta. A inclusão de 5% é uma triagem e não prova equivalência. Só classificamos como insuficiente quando o limite superior continua abaixo do alvo mesmo atribuindo rejeição a todos os casos sem decisão sob H1. Nos demais casos sem evidência suficiente, a meta é inconclusiva.
- **Interpretação.** A confirmação conjunta requer aprovação na grade e no bootstrap. Os intervalos são pontuais e, na grade, condicionais ao corte. As simulações não determinam o mínimo global nem autorizam automaticamente um desenho. A interface preserva o parecer oficial.

Para superar o critério do limite inferior de potência, são necessárias pelo menos 89 rejeições em 100 para 80% e 96 em 100 para 90%. Com 40 estudos, os mínimos são 38 e 40 rejeições, respectivamente. Essa resolução limitada explica por que uma taxa observada alta ainda pode ser inconclusiva.

Nas 1.040 avaliações adaptativas, houve 421.010 reajustes válidos em 421.010 tentativas. Registramos 465 rejeições, 551 retenções, 24 inconclusivos e 0 falhas numéricas externas.

## Reprodução

~~~sh
python scripts/vm_pe09_v16.py
python scripts/vm_pe09_size_v16.py
python scripts/vm_pe09_matrix_v16.py
python -m unittest discover -s scripts -p "test_vm*.py"
npm test
npm run build
npm run test:e2e -- e2e/pe-planning.spec.ts --workers=1
~~~

O terceiro script combina os resultados com a grade versionada da v15, produz a matriz e os contrastes e atualiza o JSON do painel de perdas.
