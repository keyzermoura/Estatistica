# PE-09 v17 · Precisão externa e impacto dos inconclusivos

20/12/2026 · [Plano](VM_PE09_PLAN_v17.csv) · [Estudos](VM_PE09_BOOT_v17.csv) · [Repetições](VM_PE09_RECHECK_v17.csv) · [Auditoria](VM_PE09_AUDIT_v17.csv) · [Projeções](VM_PE09_| 24 × 120 | 85% | Precisão | 350 | 295 | 67,83% |
| 24 × 120 | 85% | Precisão e chance ≥ 80% | 500 | 418 | 82,67% |
| 24 × 120 | 85% | Precisão e chance ≥ 90% | 625 | 520 | 90,45% |
| 24 × 165 | 92% | Precisão | 200 | 189 | 11,68% |
| 24 × 165 | 92% | Precisão e chance ≥ 80% | 1650 | 1509 | 80,66% |
| 24 × 165 | 92% | Precisão e chance ≥ 90% | 2200 | 2008 | 90,14% |_v17.csv)

## Resultado para planejamento

**As duas metas continuam inconclusivas.** A potência de 24 × 120 ficou abaixo de 80% nesta amostra, e a de 24 × 165 superou 90% na estimativa pontual. Em ambos os desenhos o intervalo inclui a meta. A precisão observada atendeu ao alvo sob H0, mas ficou fora dele sob H1. Não houve confirmação suficiente para recomendar automaticamente nenhum dos dois desenhos.

| Desenho | Meta | Potência (IC 95%) | Erro I (IC 95%) | Inconclusivos H0 / H1 | Decisão original |
|---|---:|---:|---:|---:|---|
| 24 × 120 | 80% | 78,86% (74,2%–83,02%) | 2,4% (0,89%–5,15%) | 4 / 4 | inconclusiva |
| 24 × 165 | 90% | 91% (86,15%–94,58%) | 4% (1,93%–7,23%) | 7 / 5 | inconclusiva |

Nos 1.050 estudos novos, houve 387.450 reajustes válidos em 387.450 tentativas, 20 inconclusivos e 0 falhas numéricas externas. A análise de sensibilidade acrescentou 99.980 reajustes válidos em 99.980 tentativas.

## Dimensionamento prospectivo

A referência é o mesmo intercepto aleatório gaussiano da [v16](VM_PE09_V16.md), variância total unitária e censura inferior fixa de 30%. O erro tipo I é a proporção de rejeições com correlação intraclasse zero. A potência é a proporção com correlação de 1%. Os tamanhos nesta página contam estudos simulados externos. Cada estudo contém 24 grupos de 120 ou 165 leituras.

Como escolha de planejamento, fixamos antes da execução a meia largura média do IC binomial exato bilateral de 95% em até 3 pontos percentuais para o erro tipo I e 4 para potência. Para cada tamanho n, calculamos a média de (limite superior − limite inferior) / 2 sobre todas as contagens de 0 a n, ponderadas pela probabilidade binomial da contagem. A busca usa blocos de 25. Selecionamos o primeiro bloco que atende ao alvo com taxa de referência de 5% sob H0 e de 85% ou 92% sob H1, conforme os pilotos da v16. Não usamos a largura observada para encerrar ou estender a campanha.

| Desenho | Hipótese | Estudos novos | Meia largura no bloco anterior | Esperada | Observada | Precisão observada |
|---|---|---:|---:|---:|---:|---|
| 24 × 120 | H0 | 250 | 3,05 p.p. | 2,89 p.p. | 2,13 p.p. | atingida |
| 24 × 120 | H1 | 350 | 4,02 p.p. | 3,87 p.p. | 4,41 p.p. | fora do alvo |
| 24 × 165 | H0 | 250 | 3,05 p.p. | 2,89 p.p. | 2,65 p.p. | atingida |
| 24 × 165 | H1 | 200 | 4,27 p.p. | 3,98 p.p. | 4,21 p.p. | fora do alvo |

Para planejar pela largura máxima, [enumeramos todas as contagens possíveis](VM_PE09_CONSERVATIVE_v17.csv) em cada bloco de 25. Sem depender da taxa piloto, **625 estudos sob H1 por desenho** limitam a meia largura a 3,992 pontos, e **1.100 sob H0** a 2,997 pontos. Esses tamanhos conservadores são projeções para campanhas futuras e não garantem que o limite inferior atinja a meta de potência.

Os índices externos começam em 101 e não reutilizam os primeiros 100 estudos da v16. A meta de precisão vale em média sob a taxa assumida. O IC observado pode ser mais largo ou mais estreito. O protocolo de decisão da v16 exige limite inferior da potência pelo menos igual à meta, IC do erro tipo I contendo 5% e ausência de falhas numéricas externas. Incluir 5% no intervalo é uma triagem e não demonstra equivalência. Os intervalos são pontuais.

## Sensibilidade à falta de decisão

O protocolo principal usa 49, 199, 799, 1.999 e 4.999 tentativas acumuladas com verificação de Monte Carlo a 99% por etapa. Reajustamos o modelo sob H0 e reaplicamos o limite instrumental. Um caso sem decisão permanece no denominador e não conta como rejeição. A repetição mantém o estudo externo original e o limite, mas usa 4.999 novos sorteios sob H0 em um único ponto de avaliação a 99%. A hipótese extrema atribui rejeição a todos os inconclusivos originais sob as duas hipóteses. Os dois exercícios são análises de sensibilidade, sem substituir o resultado principal.

| Desenho | Hipótese | Inconclusivos iniciais | Viraram rejeição | Viraram retenção | Ainda sem decisão | Taxa original | Com repetição | Máximo hipotético |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 24 × 120 | H0 | 4 | 1 | 0 | 3 | 2,4% | 2,8% | 4% |
| 24 × 120 | H1 | 4 | 1 | 0 | 3 | 78,86% | 79,14% | 80% |
| 24 × 165 | H0 | 7 | 0 | 0 | 7 | 4% | 4% | 6,8% |
| 24 × 165 | H1 | 5 | 2 | 0 | 3 | 91% | 92% | 93,5% |

Das 20 repetições, quatro levaram à rejeição e 16 continuaram inconclusivas. Em 24 × 120 seriam necessárias 295 rejeições sob H1 e observamos 276. Mesmo atribuindo rejeição aos quatro inconclusivos, o total seria 280. Em 24 × 165 seriam necessárias 189 e observamos 182, com máximo hipotético de 187. Nenhuma das duas análises muda a classificação. O conjunto selecionado é condicionado à indecisão inicial e não constitui nova amostra externa independente.

## Precisão e chance de confirmar a potência

O menor número de rejeições necessário é o menor k para o qual o limite inferior exato alcança a meta. A projeção calcula a probabilidade binomial de obter pelo menos k rejeições se a taxa real for a referência da v16. Ela cobre apenas o requisito de potência. A classificação final depende também do erro tipo I e da estabilidade numérica.

| Desenho | Taxa assumida | Critério de planejamento | Estudos sob H1 | Rejeições necessárias | Chance projetada |
|---|---:|---|---:|---:|---:|
PROJECTION

A sensibilidade à taxa assumida é relevante. Para 24 × 165 com 1.650 estudos, a probabilidade de obter ao menos 1.509 rejeições cai de 80,66% para 27,60% se a taxa real passar de 92% para 91%. Para 24 × 120, a nova estimativa está abaixo da meta. Convém avaliar alternativas com mais leituras antes de investir apenas em mais simulações do mesmo desenho.

Os tamanhos projetados são os primeiros da grade de 25 que satisfazem a precisão e a probabilidade especificadas. Não são estudos já realizados nem garantem aprovação. As projeções dependem das taxas piloto e devem ser revistas se as estimativas mudarem. Uma nova campanha confirmatória deve fixar previamente o tamanho e usar séries independentes. Repetir até atingir a meta invalida a interpretação dos intervalos convencionais.

## Reprodução

~~~sh
python scripts/vm_pe09_v17.py
python scripts/vm_pe09_sensitivity_v17.py
python scripts/vm_pe09_summary_v17.py
python -m unittest discover -s scripts -p "test_vm*.py"
npm test
npm run build
npm run test:e2e -- e2e/pe-planning.spec.ts --workers=1
~~~

A interface permite alternar entre as três análises em **Potência para efeito pequeno**, com censura de 30%. O histórico continua disponível. Nenhum cenário modifica o parecer oficial.
