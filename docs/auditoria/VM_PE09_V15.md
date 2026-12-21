# PE-09 v15 · Confirmação do dimensionamento sob censura

20/12/2026 · [Matriz](VM_PE09_MATRIX_v15.csv) · [Calibrações e avaliações](VM_PE09_SIZE_v15.csv) · [Bootstrap](VM_PE09_| 24 × 120 | 0/20 | 15/20 | 50,90%–91,34% | 0 / 3 |
| 32 × 95 | 2/20 | 13/20 | 40,78%–84,61% | 0 / 1 |
| 24 × 135 | 2/20 | 16/20 | 56,34%–94,27% | 1 / 0 |
| 32 × 110 | 2/20 | 14/20 | 45,72%–88,11% | 0 / 1 |
| 24 × 165 | 1/20 | 20/20 | 83,16%–100,00% | 1 / 0 |
| 32 × 130 | 1/20 | 20/20 | 83,16%–100,00% | 0 / 0 |
| 24 × 190 | 1/20 | 19/20 | 75,13%–99,87% | 1 / 1 |
| 32 × 150 | 2/20 | 19/20 | 75,13%–99,87% | 0 / 1 |_v15.csv)

## Resultado de planejamento

Entre os oito desenhos, os menores totais que atenderam à triagem em ambas as rodadas foram **24 × 120 (2.880 leituras) para 80%** e **24 × 165 (3.960 leituras) para 90%**. O desenho 32 × 95 ficou inconclusivo para 80% e 32 × 130 para 90%. Em ambos, uma estimativa pontual acima da meta teve limite inferior abaixo dela. Os candidatos da v14, 24 × 190 e 32 × 150, voltaram a atingir as duas metas. Esses resultados orientam o planejamento, sem estabelecer um mínimo global ou substituir a confirmação do procedimento adaptativo.

| Grupos × leituras | Total | Erro I A / B | Potência A / B | Menor limite inferior | 80% | 90% |
|---|---:|---:|---:|---:|---|---|
| 24 × 120 | 2880 | 5,73% / 4,93% | 83,10% / 85,15% | 81,38% | atingida | insuficiente |
| 32 × 95 | 3040 | 5,13% / 5,13% | 82,25% / 81,15% | 79,37% | inconclusiva | insuficiente |
| 24 × 135 | 3240 | 4,53% / 4,40% | 88,30% / 86,55% | 84,98% | atingida | insuficiente |
| 32 × 110 | 3520 | 4,87% / 5,87% | 89,00% / 89,30% | 87,55% | atingida | inconclusiva |
| 24 × 165 | 3960 | 4,93% / 5,33% | 92,85% / 92,80% | 91,58% | atingida | atingida |
| 32 × 130 | 4160 | 4,87% / 4,07% | 91,65% / 91,00% | 89,66% | atingida | inconclusiva |
| 24 × 190 | 4560 | 4,93% / 5,27% | 95,05% / 96,00% | 94,01% | atingida | atingida |
| 32 × 150 | 4800 | 5,33% / 5,53% | 95,35% / 95,35% | 94,33% | atingida | atingida |

A campanha mantém o modelo da [v14](VM_PE09_V14.md), com intercepto aleatório gaussiano, variância total unitária, limite inferior fixo no quantil de 30% e teste da variância entre grupos igual a zero. A alternativa corresponde a correlação intraclasse de 1%. A e B usam sementes independentes entre rodadas, desenhos e fases. Cada rodada tem 1.999 estudos para o corte, 1.500 para verificar o nível de 5% e 2.000 para potência. No total são 87.984 avaliações. Os desenhos 24 × 120 e 32 × 95 foram acrescentados após observar os primeiros resultados. Esta busca discreta é exploratória.

A meta requer que nas duas rodadas o limite inferior do IC binomial exato de 95% alcance o alvo, o IC do erro tipo I inclua 5% e todos os ajustes da calibração e da avaliação sejam válidos. Se os resultados de potência diferem em classificação, a meta é inconclusiva. Os intervalos são pontuais e condicionais ao corte. A inclusão de 5% não prova equivalência. O menor limite entre rodadas não é um intervalo simultâneo. A matriz no painel de perdas mantém a v14 como histórico e não autoriza a análise de um estudo real.

## Diagnóstico e correção

A v15 calcula a razão entre densidade e função acumulada normal na cauda esquerda com erfcx, usa a expressão analítica no ponto de variância zero, reescala o componente de variância pelo tamanho médio dos grupos e inicia o ajuste livre no ajuste sob H0. Se a otimização com gradiente falha, o método de Powell reavalia as duas hipóteses sobre os mesmos dados, com a função de verossimilhança da v9. Se o ajuste livre de Powell não converge, chega ao limite de escala ou viola a ordenação das verossimilhanças, a rotina de referência da v10 tenta novamente. Falhas residuais ficam no denominador. Os geradores históricos permanecem disponíveis para reproduzir o problema.

Recriamos os [dez ajustes perdidos](VM_PE09_REPLAY_v15.csv) da v14 e os [11 reajustes internos](VM_PE09_RETRY_v15.csv) antes inválidos. Os 21 retornaram razão de verossimilhanças em escala de deviance igual a zero, na fronteira. No primeiro arquivo, phase 0, 1 e 2 indicam calibração, avaliação nula e alternativa. start e index contam a partir de zero. No bootstrap, m igual a zero marca os dois estudos históricos com 16 grupos alternados de 5 e 35 leituras. Ambos terminaram em retenção, sem evidência suficiente para rejeitar H0. Esses estudos não contam como validação independente.

## Verificação adaptativa independente

| Grupos × leituras | Rejeições H0 | Rejeições H1 | IC 95% em H1 | Sem decisão H0 / H1 |
|---|---:|---:|---:|---:|
BOOT

Nos 320 estudos novos houve 141.680 reajustes válidos em 141.680 tentativas. Registramos 147 rejeições, 163 retenções, 10 inconclusivos e 0 falhas numéricas. Em 24 × 120, as 15 rejeições em 20 sob H1 e os três inconclusivos recomendam ampliar a amostra externa antes de adotar esse desenho. Em 24 × 165, mesmo 20 rejeições em 20 não estabelecem potência de 90% pelo limite inferior do IC.

Cada célula contém 20 estudos novos por hipótese. Em cada um, ajustamos a média e a escala residual sob H0 e reaplicamos o limite instrumental absoluto aos novos sorteios. As decisões usam os cinco estágios da v12, de 49 a 4.999 tentativas, com ajuste de Bonferroni nas verificações e limites conservadores para falhas. Os ICs da tabela avaliam a proporção de rejeições entre estudos e incluem inconclusivos no denominador. Esse tamanho permite uma verificação inicial do procedimento, insuficiente para certificar isoladamente as metas ou o erro tipo I. A classificação usa apenas as duas campanhas de calibração.

## Reprodução

~~~sh
python scripts/vm_pe09_replay_v15.py
python scripts/vm_pe09_retry_v15.py
python scripts/vm_pe09_v15.py
python scripts/vm_pe09_boot_v15.py
python scripts/vm_pe09_matrix_v15.py
python -m unittest discover -s scripts -p "test_vm*.py"
npm test
npm run build
npm run test:e2e -- e2e/pe-planning.spec.ts --workers=1
~~~

As duas primeiras rotinas reproduzem as falhas históricas e podem emitir avisos numéricos do algoritmo antigo. A versão do otimizador e a plataforma podem alterar os casos que falham. O último script Python de geração atualiza o CSV e o JSON usados pela interface.
