# VM-C / VM-D — Preparação funcional e metrológica

Escopo inicial: perfis analítico, dimensional, físico destrutivo, físico não destrutivo e atributo. Casos sintéticos a preparar: fio cirúrgico destrutivo, dimensão repetida de dispositivo, método analítico quantitativo, atributo conforme/não conforme. Cada caso deve registrar mensurando, unidade, amostragem, fatores, identidade de corpo de prova, referência normativa aplicável, critérios versionados, dados brutos, análise, incerteza quando aplicável, regra de decisão, relatório, assinatura, aprovação, versão e auditoria. Não presumir que todos os parâmetros são aplicáveis a todos os métodos. Verificar requisitos normativos por edição e escopo; sem alegação de acreditação. Preparação iniciada. A qualificação completa e a aprovação permanecem pendentes.

## Casos de qualificação do pacote VM-C/D

[Planejamento Experimental Integrado](VM_CD_PLANEJAMENTO_EXPERIMENTAL_INTEGRADO.md) · [Rastreabilidade PE-01 a PE-09](VM_CD_MATRIZ_PE.md) · [Roadmap V1](VM_ROADMAP_V1.md)

**14/12/2026.** Os quatro casos originais abrangem cinco perfis. O caso de dimensão repetida tem duas aplicações para verificar separadamente o perfil dimensional e o físico não destrutivo. As descrições a seguir são propostas com dados fictícios. A referência do método, sua edição, a modalidade de validação ou verificação, os limites e a regra de decisão exigem justificativa por aplicação.

| Caso e perfil | Mensurando ou resposta | ME-05 · percurso a demonstrar | ME-06 · avaliação a documentar |
|---|---|---|---|
| 1 · Físico destrutivo | Força de ruptura de fio cirúrgico em N | Lote, origem, operador, dia e corpo consumido. Rejeitar reuso e registrar substituição | Homogeneidade, efeitos confundidos, variabilidade do material e fontes de incerteza |
| 2A · Dimensional | Diâmetro externo em mm | Reidentificar a peça após reposicionamento e rastrear instrumento e referência | Resolução, repetição na mesma peça, faixa, calibração e unidade |
| 2B · Físico não destrutivo | Diâmetro externo em mm no mesmo caso repetido | Repetir o fluxo no perfil físico e conferir que os vínculos de uma peça persistem | Justificar estabilidade e comparabilidade entre operadores. Verificar a aplicação do modelo ao perfil |
| 3 · Analítico quantitativo | Concentração em mg/L | Separar preparo independente, leitura repetida, nível, analista, dia e padrão | Avaliar faixa, referência, precisão e tendência conforme o objetivo. Justificar cada exclusão |
| 4 · Atributo binário | Presença ou ausência de uma característica visual | Manter item, avaliador, rodada e referência cega. Tratar leitura ausente ou inconclusiva | Definir categorias, referência e erros por classe. Justificar métricas e a aplicabilidade da incerteza |

### Como registrar uma execução

1. **Planejamento.** Identificar caso, versão, objetivo, matriz, unidade experimental, natureza do ensaio, fatores, códigos e critérios previamente definidos. Documentar parâmetros sem aplicação. A contagem dos dois desenhos físicos não se estende automaticamente ao analítico ou ao atributo.
2. **Execução e desvio.** Conservar os dados de origem e o identificador de execução. Comparar previsão e coleta, conferir instrumento, condição e ordem e registrar exclusões ou substituições justificadas. Relacionar PE-01 a PE-08 conforme a matriz.
3. **Revisão técnica.** Verificar o suporte do modelo e os resultados independentes de PE-09. Registrar a incerteza e a regra de decisão quando aplicáveis. Distinguir adequação do método da decisão sobre um item medido.
4. **Registro final.** Na versão comum, recuperar a análise e o relatório a partir da coleta. Conferir assinatura, revisão, aprovação, histórico e invalidação após mudança de dados ou critérios. Associar evidência e pendências às decisões de G3 e G4.

O [PR #24](https://github.com/keyzermoura/Estatistica/pull/24) comprova partes dos fluxos físicos em cenários sintéticos. Os casos X e N da matriz são referências de contagem e rastreabilidade. A conclusão de cada caso acima depende da demonstração do percurso completo, incluindo revisão funcional e metrológica. O [PR #27](https://github.com/keyzermoura/Estatistica/pull/27) estende os testes de X e N à comparação, ao CSV e ao XLSX e verifica a prévia na coleta de atributos. A suíte ainda não demonstra o ciclo de todos os perfis. Consultar o [Dicionário VM-PE/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE04_07_INTERCAMBIO.md) e as [Referências VM-CD-ref/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE06_09_REFERENCIAS.md).
