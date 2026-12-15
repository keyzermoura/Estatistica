# PE-08 · Identidade na prévia física

Base #27 (28fc071), CA-08 e T08 do #25. Implementação parcial para revisão.

Com cabeçalho válido e coluna de ID, comparar o plano físico atual com todas as linhas lidas antes de aplicar o arquivo. A ordem não cria identidade. Um ID previsto aparece uma vez no total de presentes mesmo se repetido ou rejeitado. Ausentes + presentes = previstos. Externos são IDs distintos. Duplicidades podem também ser externas. Para IDs previstos únicos, distinguir preenchimento, pendência e rejeição. A contagem de presença é diagnóstica mesmo para arquivo de estudo incorreto. Não aceitar extras ou duplicações em linhas pendentes. Manter as restrições de PE-07. Uma importação parcial continua substituindo a edição pelas linhas aptas.

Executar `npx vitest run src/lib/__tests__/reconcileIds.test.ts src/lib/__tests__/pe07-import-review.test.ts`. Conferir também no navegador um modelo com uma resposta e 143 pendências, a troca por ID externo e o cancelamento sem alteração da coleta.

G3 aberto. Faltam ordem real, mapeamento dos fatores, tratamento auditável de desvios e substituições, consumo, invalidação e jornada dos cinco perfis na versão comum.
G4 aberto. Faltam G1/G2, estimabilidade após desvios, referências do motor, critérios científicos por perfil e decisão datada. Sem inferência normativa ou mudança na proteção descritiva.

## Coleta salva e substituição

O balanço da tabela física é recalculado na leitura. Na gravação em lote também integra o evento de auditoria. Uma linha em branco no arquivo fica fora da tabela aplicada e pode aparecer como ausente na coleta salva. Um vínculo salvo com valor nulo aparece como pendência. Valor numérico não implica validade metrológica.

No perfil físico destrutivo, o histórico de resultados numéricos do estudo reserva o código do corpo para a execução (ou ID de medição livre). A mesma execução admite correção de valor. Trocar o corpo de uma execução com resultado exige gravação em lote com justificativa. O histórico conserva código anterior e novo, ordem, equipamento, responsável registrado e horário. A justificativa do lote cobre as trocas da gravação. A trilha pressupõe registros íntegros. O controle não detecta consumo sem resultado, entre estudos ou sob códigos diferentes para o mesmo corpo. A identificação do responsável segue o mecanismo atual da coleta.

Continuam abertas a declaração explícita de consumo, a revisão individual de impacto, o controle dos fatores e da ordem e a decisão científica. Repetir a qualificação antes de G3/G4.
