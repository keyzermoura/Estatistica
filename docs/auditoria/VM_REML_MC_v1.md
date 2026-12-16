# PE-06/09 · Monte Carlo REML v1

Estudo exploratório de 15/12/2026 sobre o [motor 3a339f8](https://github.com/keyzermoura/Estatistica/blob/3a339f8881de78df1ccb23cd6295339fc6fe70a8/src/stats/experimentalReml.ts). [Resultados por cenário](VM_REML_MC_v1.csv) e [modelo de referência](VM_REML_EXPERIMENTAL.md). O ensaio não altera laudos, critérios, G3 ou G4.

## Leitura principal

Todos os 32.000 ajustes retornaram estimativas segundo os critérios internos. Isso não prova ótimo global ou precisão suficiente. Quando a variância verdadeira de grupo foi zero e a residual foi 1, sem perdas, o viés de grupo foi +0,073 no cruzado e +0,136 no aninhado. Em 20% de perdas subiu para +0,098 e +0,177. A restrição de variâncias não negativas favorece estimativas positivas em média perto de zero.

Com ambas as variâncias iguais a 1, as métricas abaixo descrevem o componente de grupo em unidades quadráticas fictícias. RMSE é a raiz da média dos erros quadráticos.

| Desenho | Perda | Viés | Erro Monte Carlo do viés | RMSE | Estimativas zero |
|---|---:|---:|---:|---:|---:|
| Cruzado | 0% | 0,0255 | 0,0283 | 0,8956 | 61/1000 |
| Cruzado | 5% | 0,0160 | 0,0285 | 0,9001 | 69/1000 |
| Cruzado | 10% | 0,0099 | 0,0286 | 0,9040 | 66/1000 |
| Cruzado | 20% | 0,0160 | 0,0302 | 0,9562 | 108/1000 |
| Aninhado | 0% | 0,0226 | 0,0236 | 0,7476 | 53/1000 |
| Aninhado | 5% | 0,0305 | 0,0244 | 0,7732 | 66/1000 |
| Aninhado | 10% | 0,0407 | 0,0256 | 0,8116 | 78/1000 |
| Aninhado | 20% | 0,0551 | 0,0273 | 0,8659 | 100/1000 |

A mudança entre os extremos descreve estes cenários pareados. Não estabelece um limite aceitável de perda. Os desenhos têm números diferentes de grupos e de unidades independentes. Não há ranking universal de desempenho.

## Protocolo e denominadores

Dois analistas, um dia e um lote. Cinco peças comuns no cruzado ou cinco origens exclusivas por analista no aninhado. Duas leituras por combinação ou dois corpos distintos por origem. Gerar y = 50 + 2a + b + e, com a igual a 0 ou 1, b normal por grupo e e normal independente. Pares de variâncias (grupo, residual) iguais a (0, 1), (0,01, 1), (1, 1) e (1, 0,01). No destrutivo, e pode agregar heterogeneidade entre corpos e erro de medição.

Mil repetições por desenho e par. Reutilizar cada estudo completo com remoção cumulativa de 0, 1, 2 ou 4 linhas de uma permutação uniforme independente do resultado. São 8.000 estudos-base e 32.000 ajustes correlacionados dentro de cada estudo. Semente NumPy [20261215, índice do desenho/par, repetição]. O conjunto sem perdas é balanceado. As remoções podem desbalancear as células. Não há perda informativa, dias adicionais, lotes múltiplos ou heterocedasticidade.

O CSV traz componentes verdadeiros, tamanho observado, tentativas, sucessos, causas de falha e contagens de fronteira. Viés = média de estimado menos verdadeiro. MCSE = desvio amostral do erro dividido pela raiz dos sucessos. Viés e RMSE incluem zeros e usam apenas ajustes com sucesso. Os intervalos usam todos os desenhos com pivôs disponíveis, independentemente do ajuste, e conjuntos vazios contam como não cobertura.

## Cobertura dos procedimentos auxiliares

No complemento ortonormal das médias fixas, diagonalizar a matriz de grupo projetada. Há q autovalores nulos e p positivos. Para variância residual r e de grupo g, as coordenadas são gaussianas independentes com variância r + λg. Usar S, a soma de quadrados nas q coordenadas nulas. Definir Q(r,g) como a soma de u²/(r + λg) nas p coordenadas positivas. Exigir p, q e S positivos.

- Residual. Inverter S/r com qui-quadrado de q graus de liberdade, caudas de 2,5%.
- Grupo. Inverter conjuntamente S/r e Q(r,g), cada qual com região central de 97,5%, e projetar em g ≥ 0 pela monotonicidade. Cobertura conjunta de pelo menos 95% pelo limite de Bonferroni. A projeção pode ser conservadora.
- Razão g/r. Inverter Q(1,g/r) dividido por p e por S/q usando F(p,q) central de 95%. Não confundir a razão com a fração g/(g+r).

| Parâmetro | Cobertura mínima a máxima entre cenários | Conjuntos vazios |
|---|---:|---:|
| Residual | 93,4% a 97,0% | 0 |
| Grupo | 97,7% a 100% | 55 |
| Razão | 93,7% a 96,1% | 417 |

Os intervalos vêm de pivôs sob o modelo gerador e não são intervalos de perfil do estimador REML. Com mil repetições e cobertura de 95%, o erro-padrão Monte Carlo é aproximadamente 0,69 ponto percentual por cenário. Extremos entre 32 cenários não constituem teste de aceite. A alta cobertura de grupo requer exame de largura antes de uso. Preservar conjuntos vazios como diagnóstico.

## Reprodução

Node 24.24.0, Python com NumPy 2.3.5 e SciPy 1.17.0. Na raiz, executar `OPENBLAS_NUM_THREADS=1 python3 scripts/vm_reml_mc.py > /tmp/VM_REML_MC_v1.csv` e comparar com a tabela versionada. Usar `python3 scripts/test_vm_reml_mc.py` para as verificações de intervalos, pareamento e integridade da tabela. O adaptador Node copia dois módulos para diretório temporário e ajusta apenas a extensão do import. A simulação completa roda localmente, fora da CI. A suíte Vitest inclui comparação do motor com a solução fechada para 128 estudos balanceados, com as tolerâncias computacionais de v1.

Pendentes estudos de maior porte, múltiplos dias e lotes, perdas estruturadas, larguras e viabilidade dos intervalos, revisão independente e critérios científicos por perfil. Não liberar inferência ou conformidade automática.
