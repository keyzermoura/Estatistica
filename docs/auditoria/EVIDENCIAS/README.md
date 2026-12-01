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

