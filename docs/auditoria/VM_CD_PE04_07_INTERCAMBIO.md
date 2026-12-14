# VM-C/D · Comparação e importação do plano

14/12/2026 · PE-04 e PE-07 · ME-05 e ME-06 · Em revisão

[Critérios CA-04 e CA-07](https://github.com/keyzermoura/Estatistica/blob/377872c5e0113ca62839e520513cc1c63ce436b7/docs/auditoria/VM_CD_PLANEJAMENTO_EXPERIMENTAL_INTEGRADO.md) · [Base PE-01 a PE-03](VM_PE01_03_PLANEJAMENTO.md) · [Referências PE-06 e PE-09](VM_CD_PE06_09_REFERENCIAS.md)

## Comparar sem alterar o estudo

Em **Delineamento**, abra **Comparar desenhos experimentais** pelo mouse ou pela tecla Enter. Selecione os parâmetros atuais ou os exemplos X e N. Marque se a peça admite reuso e se há corpos equivalentes na mesma origem. Essas condições pertencem à simulação. A escolha não grava dados, muda o perfil, substitui o plano nem altera a semente.

| Caso fictício | Alocação de S | Lotes × analistas × S × dias × réplicas | Origens | Material | Execuções por dia |
|---|---|---|---:|---|---:|
| X · Diâmetro de peça estável | 6 peças por lote compartilhadas | 2 × 3 × 6 × 2 × 2 | 12 | 12 peças, cada uma medida 12 vezes | 72 |
| N · Tração de fio | 4 origens por operador e lote | 2 × 3 × 4 × 3 × 2 | 24 | 144 corpos distintos, 6 por origem | 48 |
| Misto, somente para estudo | Mesmo material de X | Mesma alocação de X | 12 | Peças dentro de lote e analistas cruzados com as peças | 72 |

O total de 144 execuções em cada exemplo depende dos fatores informados. Não inclui perdas, reservas ou padrões. Uma peça instável inviabiliza o reuso. No ensaio destrutivo o reuso fica desabilitado. A alternativa N exige corpos distintos e evidência de comparabilidade dentro da origem. O resíduo pode incluir heterogeneidade do material. O exemplo misto representa a hierarquia de X e precisa de mais de um lote para um contraste entre lotes. O simulador não disponibiliza um terceiro motor de análise. A proteção descritiva de PE-03 continua em vigor.

## Dicionário de dados VM-PE/1

O contrato identifica o intercâmbio. A versão do estudo, o algoritmo PE-1 e a versão v1 do sorteio do MétodoLab têm significados próprios.

| Campo exibido | Origem ou destino | Verificação |
|---|---|---|
| Contrato, Conteúdo | VM-PE/1 e Plano, Modelo ou Resultados | Uma versão reconhecida e um tipo de conteúdo por arquivo |
| Estudo, Versão do estudo | Identificador e versão da validação | Igualdade com o estudo aberto |
| Família, Unidade | Cadastro do método | Conferência textual da unidade, respeitando maiúsculas, sem conversão automática |
| Ordem | runOrder | Ordem executada, inteiro positivo para o contrato. Não serve de chave |
| ID da execução | plannedRunId | Chave do plano salvo. A ordem pode mudar. Linhas avulsas de resultados ficam sem vínculo |
| Analista ou Analista/Lab, Dia, Lote, Amostra | analyst, day, lot, sample | Exigidos nas linhas vinculadas. Rótulos de campo precisam manter correspondência unívoca com os códigos planejados |
| Parte | partId | Peça estável, obrigatória nos perfis dimensional e físico não destrutivo |
| Corpo de prova, Destrutivo (0/1) | specimen, destructive | Identificação individual e consumo único no destrutivo. A natureza precisa concordar com o perfil e a execução |
| Réplica ou Repetição | replicate | Inteiro positivo. Em vínculos, igualdade com o plano |
| Valor | value | Resultado numérico finito nos perfis físicos. Zero é um resultado |
| Categoria, Texto, Nível | category, textValue, level | Resposta qualitativa e identificação do nível ou gabarito conforme o perfil |
| Referência, Valor de referência, Incerteza da referência | referenceValue, refValue, refUncertainty | Campos quantitativos distintos. Ausência não vira zero |
| Temperatura, Umidade, Velocidade de ensaio, Outras condições | condition | Três quantidades e uma observação textual |
| Equipamento, Fabricante, Notas | equipment, manufacturer, notes | Códigos e texto. Manter identificadores como texto para preservar zeros |
| Desenho, Semente, Bloco de sorteio, Algoritmo | Plano físico CSV e modelo XLSX vinculado | Compatibilidade com o plano salvo e a versão do sorteio. No MétodoLab a coluna de versão se chama Versão do sorteio |

### Como testar a troca

1. Salve o plano. Exporte **Exportar plano CSV** ou abra **Coleta → Modelo** para obter o XLSX. Preencha Valor na primeira aba. O arquivo de resultados possui as medições na primeira aba e pode ter abas auxiliares com método, plano e dimensionamento.
2. Use **Importar**. Confira nome, SHA-256, contrato, unidade, aba, contagens, diagnósticos e a amostra de cinco resultados. Apenas a primeira aba é lida. A leitura CSV espera UTF-8. A exportação usa ponto e vírgula.
3. O balanço é **lidas = aptas + pendentes + rejeitadas**. Linhas totalmente vazias ficam fora da contagem. Linhas sem resultado são pendentes. Erro de cabeçalho rejeita o conjunto. A prévia recusa colunas inesperadas ou duplicadas, fórmulas, erros de célula, texto residual numérico, unidade diferente, versão divergente, réplica inválida, vínculo ausente no plano ou colisões. Um erro bloqueia toda a aplicação. Um arquivo sem resultados também fica bloqueado.
4. Texto como 3,125 ou 1.234 pode representar decimal ou milhar. Escolha **Vírgula** ou **Ponto** para informar o decimal, ou corrija a origem se for milhar. O modo automático aceita 0,08, 37.25, 1.234,56 e -2,3e-3. Células numéricas do Excel usam o valor interno. As opções valem para todos os campos quantitativos de texto.
5. **Aplicar à coleta** substitui a tabela em edição apenas pelas linhas aptas. **Cancelar** preserva a tabela. **Salvar dados** grava a coleta e o evento juntos. Antes de salvar, a edição pode ser descartada ao recarregar.
6. Reabra a coleta e expanda **Última importação salva**. Para investigar alterações posteriores consulte a trilha. O evento measurements/replace registra o estudo, versão, operador, arquivo, resumo SHA-256 dos bytes, aba, formato, cabeçalhos, contrato, modo decimal, unidade de destino, balanço, sorteio quando presente e os pares linha original e ID de medição. O campo retained conta IDs ainda presentes ao gravar, mesmo se houver edição manual. O conteúdo gravado consta no mesmo evento. A referência permite conferir o original conservado pelo laboratório. O banco não guarda os bytes do arquivo nem certifica sua autoria.

### Limites de uso

- O CSV MétodoLab v1 original contém o planejamento. Acrescente Valor e confira a unidade. O importador aceita o cruzado reutilizável e o aninhado destrutivo. As demais combinações exigem avaliação do perfil. Os totais, o bloco e a versão identificam a configuração. A importação não demonstra que todo o sorteio foi executado.
- Arquivos externos antigos podem não declarar unidade ou estudo. O sistema avisa sobre a conferência manual e não infere vínculo por posição. Nos formatos antigos sem vínculo, ordem e réplica ausentes ainda podem receber a posição e 1. Não usar isso para reconstruir um estudo planejado.
- O controle de área após a leitura limita a primeira aba a quatro milhões de células. Não houve ensaio de desempenho nessa fronteira nem qualificação de todas as variantes de XLS. Para rastreabilidade, use CSV ou XLSX testados e retenha o original.
- A conferência de importação cobre linhas e vínculos presentes. Faltas, substituições e justificativas no confronto integral com o plano pertencem a PE-08. A aprovação de G3 e G4, a validação do método e o parecer normativo dependem de revisão própria.

## Evidências reproduzíveis

| Caso | Verificação no repositório |
|---|---|
| T04 | [Contagens e restrições](../../src/stats/__tests__/pe04-comparison.test.ts) e [teclado, reabertura e identidade](../../e2e/pe-planning.spec.ts) |
| T07 | [Ida e volta, formatos e rejeições](../../src/lib/__tests__/pe07-import-review.test.ts), [SQLite e auditoria](../../src/lib/__tests__/repository.test.ts), [modelo, cancelamento e gravação](../../e2e/pe-import.spec.ts) e [coleta por atributo](../../e2e/attribute-gabarito.spec.ts) |

Executar `npm ci`, `npm test`, `npm run build` e, com Chromium instalado, `npx playwright test --project=chromium --workers=1 --retries=0`. Conferir falhas e diferenças no SHA em avaliação antes de qualquer decisão.
