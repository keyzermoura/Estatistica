# Evidências de Execução

Esta pasta armazena evidências reproduzíveis dos testes do motor estatístico.

Estrutura recomendada:
```
EVIDENCIAS/
├── AN-05/
│   └── E-001/
└── AN-01/
    └── E-001/
```

Para cada execução, preservar:
- log integral do comando;
- saída estruturada do teste;
- dados de entrada ou identificador/hash;
- branch e commit testado;
- ambiente e versões;
- relatório de comparação com os resultados de referência;
- conclusão assinada ou identificada pelo executor.

Não incluir dados laboratoriais pessoais, confidenciais ou identificáveis sem autorização e controles apropriados.

A criação desta pasta não representa execução de testes. As evidências serão adicionadas quando os casos forem efetivamente executados.


## Referência matemática AN-05 — caso C01 balanceado

Arquivos versionados:

- \`AN05_C01_BALANCED_MULTI_ANALYST.csv\`: 48 observações sintéticas.
- \`an05_ems_reference.py\`: calculadora independente de referência, implementada somente com biblioteca padrão do Python; não faz parte do motor de produção.
- \`AN05_C01_REFERENCE_OUTPUT.json\`: saída preservada da execução de referência.

Execução, a partir desta pasta:

\`\`\`bash
python an05_ems_reference.py AN05_C01_BALANCED_MULTI_ANALYST.csv
\`\`\`

A referência verifica a estrutura balanceada, calcula as somas de quadrados, graus de liberdade, quadrados médios e componentes brutas, e confirma a identidade da soma de quadrados. Para C01, devem ser observados 48 resultados, 47 graus de liberdade totais, erro residual \(MS_E=0,0002\;mm^2\) e repetibilidade \(s_{rep}=0,0141421\;mm\). A componente bruta negativa de PA(D) deve permanecer visível como resultado de método dos momentos.

**Limite:** a calculadora cobre somente o desenho balanceado definido no Apêndice A. Não calcula REML, intervalos de confiança, testes de hipóteses nem desenhos desbalanceados. Sua finalidade é fornecer uma referência transparente para a decomposição ANOVA e a repetibilidade do caso C01.



## Fixtures estruturais e de interação AN-05 — C02 a C07

Arquivos versionados:

- `gerar_fixtures_an05.py`: gerador determinístico em Python padrão (xorshift32 + Box-Muller).
- `AN05_FIXTURES_MANIFEST.json`: sementes, desenho, tamanho e limitações de cada caso.
- `AN05_C02_UMA_OBSERVACAO_AUSENTE.csv`: uma observação ausente em célula.
- `AN05_C03_AUSENCIA_ANALISTA_DIA.csv`: ausência completa de um analista em um dia.
- `AN05_C04_REPETICOES_DESIGUAIS.csv`: células com 3, 2 e 1 repetições.
- `AN05_C05_INTERACAO_FORTE.csv`: interação Peça(Dia)×Analista dominante.
- `AN05_C06_INTERACAO_ZERO.csv`: interação Peça(Dia)×Analista gerada com variância zero.
- `AN05_C07_DESENHO_DESCONECTADO.csv`: grafo peça–analista com duas componentes conexas.

Regeneração dos CSVs a partir desta pasta:

```bash
python gerar_fixtures_an05.py --output-dir .
```

Para executar a referência ANOVA por momentos nos casos balanceados C05 e C06:

```bash
python an05_ems_reference.py AN05_C05_INTERACAO_FORTE.csv
python an05_ems_reference.py AN05_C06_INTERACAO_ZERO.csv
```

A comparação REML independente de C05/C06 está documentada em [AN05_COMPARACAO_INDEPENDENTE_REML.md](../AN05_COMPARACAO_INDEPENDENTE_REML.md). C02–C04 e C07 são dados estruturais para testes futuros; não devem ser submetidos às fórmulas balanceadas da referência. Nenhum desses arquivos representa dados laboratoriais reais ou execução automatizada do motor de produção.


## Cenário B — referência balanceada Dia × Peça × Analista (C08)

- `an05_crossed_reference.py`: gera C08 e calcula somas de quadrados, graus de liberdade, quadrados médios e componentes brutas por momentos.
- `AN05_C08_REFERENCE_OUTPUT.json`: saída reproduzível da referência.
- CSV gerado: `AN05_C08_PECAS_CRUZADAS_DIA.csv`.

Para gerar o CSV e a saída JSON:

```bash
python an05_crossed_reference.py --output-dir .
```

C08 representa as mesmas peças identificadas em todos os dias, com todos os analistas medindo todas as peças e três repetições por célula. É uma referência de ANOVA balanceada do cenário B; não cobre desenhos incompletos/desbalanceados, IC, testes inferenciais ou o motor de produção. A comparação externa por REML está na seção 8 de [AN05_COMPARACAO_INDEPENDENTE_REML.md](../AN05_COMPARACAO_INDEPENDENTE_REML.md).

A checagem Monte Carlo dos EMS é reproduzida por `an05_crossed_ems_monte_carlo.py` (requer NumPy):

```bash
python an05_crossed_ems_monte_carlo.py
```


## Cenário B — interação tripla na fronteira (C09)

- `an05_crossed_boundary_reference.py`: gera C09 com variância geradora D×P×A igual a zero e calcula os estimadores balanceados por momentos.
- `AN05_C09_REFERENCE_OUTPUT.json`: saída dos momentos e comparação REML independente.
- CSV gerado: `AN05_C09_INTERACAO_TRIPLA_ZERO.csv`.

Execução:

```bash
python an05_crossed_boundary_reference.py --output-dir .
```
