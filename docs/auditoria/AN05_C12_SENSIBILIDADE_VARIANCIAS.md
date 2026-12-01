# AN-05 — C12: sensibilidade das componentes de variância

**Data:** 2026-12-01  
**Natureza:** simulação REML externa, exploratória; não é validação do motor TypeScript de produção.

## Objetivo

Examinar a estabilidade do ajuste REML quando componentes de variância são nulas, pequenas em relação ao residual ou muito diferentes em magnitude. C12 usa dois padrões incompletos do cenário B: C10B (todas as células presentes, replicação desigual) e C10C (dois blocos Peça–Analista desconectados).

## Configurações geradoras

Todas as variâncias estão em mm².

| Configuração | Dia | Peça | Analista | D×P | D×A | P×A | D×P×A | Residual |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| C12A — Analista zero | 0,30 | 0,40 | **0** | 0,15 | 0,10 | 0,25 | 0,30 | 0,08 |
| C12B — interações zero | 0,30 | 0,40 | 0,20 | **0** | **0** | **0** | **0** | 0,08 |
| C12C — componentes pequenas | 0,30 | 0,40 | **0,005** | 0,15 | **0,005** | 0,25 | **0,005** | 0,08 |
| C12D — magnitudes desiguais | **1,20** | 0,02 | 0,01 | 0,005 | 0,005 | 0,005 | 0,005 | 0,08 |

C12A e C12B tiveram 20 realizações por padrão. C12C e C12D foram pilotos de 5 realizações por padrão. Total: **100 tentativas de ajuste REML**.

## Resultados de convergência e alertas

| Configuração | Padrão | Convergência | Fronteira/singularidade | Hessiana não definida positiva |
|---|---|---:|---:|---:|
| C12A | C10B | 20/20 | 13/20 | 4/20 |
| C12A | C10C | 19/20 | 17/20 | 10/20 |
| C12B | C10B | 8/20 | 20/20 | 20/20 |
| C12B | C10C | 12/20 | 19/20 | 18/20 |
| C12C | C10B | 5/5 | 5/5 | 2/5 |
| C12C | C10C | 3/5 | 5/5 | 3/5 |
| C12D | C10B | 3/5 | 5/5 | 5/5 |
| C12D | C10C | 3/5 | 5/5 | 4/5 |

As categorias de avisos podem se sobrepor. “Convergiu” significa que o otimizador reportou convergência numérica; não significa que a solução seja estável, que todas as componentes sejam estimáveis ou que inferências estejam validadas.

## Achados relevantes

1. **Componente Analista realmente nula (C12A):** a média estimada de Analista foi 0,0422 mm² em C10B (20 ajustes convergentes) e 0,0556 mm² em C10C (19 convergentes). A componente nula não foi sistematicamente estimada exatamente na fronteira zero. Em C10C, 17/20 ajustes tiveram alerta de fronteira/singularidade e 10/20 alerta de Hessiana.
2. **Quatro interações nulas (C12B):** o ajuste ficou especialmente instável. Em C10B, apenas 8/20 convergiram; todos os 20 ajustes emitiram avisos de fronteira/singularidade e de Hessiana. Em C10C, 12/20 convergiram, com 19/20 e 18/20 avisos, respectivamente. Entre os convergentes, a média da componente Analista foi 0,0712 mm² frente a 0,20 mm² geradora em C10B, e 0,0741 mm² em C10C.
3. **Componentes muito pequenas (C12C):** com apenas cinco réplicas, os resultados são estritamente piloto. A componente Analista gerada em 0,005 mm² teve média de 0,0137 mm² em C10B (5/5 convergentes) e 0,0689 mm² em C10C (3/5 convergentes). A magnitude relativa do erro é grande porque o valor verdadeiro é muito próximo de zero.
4. **Magnitudes muito desiguais (C12D):** somente 3/5 ajustes convergiram em cada padrão; todos os ajustes apresentaram alerta de fronteira/singularidade e 5/5 (C10B) ou 4/5 (C10C) alertas de Hessiana. A componente Analista gerada em 0,01 mm² teve médias de 0,0535 e 0,0445 mm² entre os convergentes. Amostras de cinco réplicas não permitem estimar com precisão viés ou frequência de falha.

## Interpretação técnica e decisões para o desenho futuro

- Não se deve interpretar estimativa positiva como prova de que uma componente geradora não é zero, nem estimativa próxima de zero como prova de ausência do efeito.
- Componentes nulas ou pequenas podem produzir fronteiras, Hessianas problemáticas e falhas de convergência. É necessário preservar diagnóstico, parâmetros, avisos e falhas, não apenas o booleano de convergência.
- Em C10C, as comparações entre blocos desconectados Peça–Analista não são sustentadas pela incidência observada. O REML não corrige a falta de cruzamento experimental.
- A sensibilidade observada sugere que o futuro motor deve separar diagnóstico estrutural/estimabilidade da etapa de otimização e deve expor componentes na fronteira, avisos e falhas como estados explícitos.
- Não foram definidos limites universais de taxa de convergência, viés ou proximidade de zero. A escolha de critérios requer objetivo metrológico, desenho e inferência pretendida.

## Limitações

- C12A/B: 20 realizações por configuração e padrão; C12C/D: apenas 5 por configuração e padrão.
- Um único tamanho de desenho e um único otimizador (lbfgs) nesta rodada.
- Não foram avaliados IC, cobertura, tamanho/poder de testes, Satterthwaite, Kenward–Roger, bootstrap, sensibilidade a inicialização/otimizador ou TypeScript de produção.
- C10C é estruturalmente desconectado; resultados de componentes não legitimam contrastes entre blocos.
- Não aplicar fórmulas EMS/momentos do desenho balanceado a estes desenhos incompletos.
- Nenhum código de produção foi alterado. D05 e A-AN05-01 permanecem abertos.

## Artefatos

- Script reproduzível: [an05_c12_sensitivity.py](./EVIDENCIAS/an05_c12_sensitivity.py)
- Resumo: [AN05_C12_SENSITIVITY_SUMMARY.json](./EVIDENCIAS/AN05_C12_SENSITIVITY_SUMMARY.json)
- O script gera CSV com as 100 tentativas, incluindo semente, tamanho amostral, convergência, avisos e estimativas, no diretório informado por `--output-dir`.


## Adendo de integridade da reprodução — 2026-12-01

Uma auditoria posterior identificou erro de sintaxe no script inicialmente versionado, na contagem de estimativas abaixo de `1e-6`. O script foi corrigido em commit posterior. A execução integral de 100 ajustes ainda não foi concluída após a correção: a tentativa de reprodução no ambiente disponível foi interrompida pelo limite de tempo durante o terceiro padrão. Portanto, os resultados numéricos e as taxas de convergência desta versão devem ser considerados **provisórios/não reproduzidos**, não evidência confirmada pelo script. A tabela e os achados ficam preservados para rastreabilidade, mas não devem sustentar decisões de aceitação ou especificação até a execução integral gerar novo JSON e CSV, com comparação dos resultados. Nenhum código de produção foi alterado.

### Achado adicional — reconciliação entre script e JSON

A inspeção comparativa identificou que o esquema do JSON versionado não corresponde ao esquema produzido pelo script corrigido: o script gera chaves por nome completo de configuração (`C12A_analyst_zero`, etc.), campos de resumo como `boundary_or_singular_warnings` e uma seção `components`; o JSON histórico usa chaves abreviadas (`C12A` etc.) e campos planos como `boundary_or_singular` e `analyst_mean_mm2`. Assim, além da falta de execução integral, o JSON não pode ser apresentado como saída direta do script atualmente versionado. É necessário regenerar JSON e CSV e reconciliar os valores, ou preservar o JSON histórico com identificação explícita de origem independente.
