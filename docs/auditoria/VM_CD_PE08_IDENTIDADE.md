# PE-08 · Identidade na prévia física

Base #27 (28fc071), CA-08 e T08 do #25. Implementação parcial para revisão.

Com cabeçalho válido e coluna de ID, comparar o plano físico atual com todas as linhas lidas antes de aplicar o arquivo. A ordem não cria identidade. Um ID previsto aparece uma vez no total de presentes mesmo se repetido ou rejeitado. Ausentes + presentes = previstos. Externos são IDs distintos. Duplicidades podem também ser externas. Para IDs previstos únicos, distinguir preenchimento, pendência e rejeição. A contagem de presença é diagnóstica mesmo para arquivo de estudo incorreto. Não aceitar extras ou duplicações em linhas pendentes. Manter as restrições de PE-07. Uma importação parcial continua substituindo a edição pelas linhas aptas.

Executar `npx vitest run src/lib/__tests__/reconcileIds.test.ts src/lib/__tests__/pe07-import-review.test.ts`. Conferir também no navegador um modelo com uma resposta e 143 pendências, a troca por ID externo e o cancelamento sem alteração da coleta.

G3 aberto. Faltam ordem real, mapeamento dos fatores, tratamento auditável de desvios e substituições, consumo, invalidação e jornada dos cinco perfis na versão comum.
G4 aberto. Faltam G1/G2, estimabilidade após desvios, referências do motor, critérios científicos por perfil e decisão datada. Sem inferência normativa ou mudança na proteção descritiva.

## Coleta salva e substituição

O balanço da tabela física é recalculado na leitura. Na gravação em lote também integra o evento de auditoria. Uma linha em branco no arquivo fica fora da tabela aplicada e pode aparecer como ausente na coleta salva. Um vínculo salvo com valor nulo aparece como pendência. Valor numérico não implica validade metrológica.

No perfil físico destrutivo, o histórico de resultados numéricos do estudo reserva o código do corpo para a execução (ou ID de medição livre). A mesma execução admite correção de valor. Trocar o corpo de uma execução com resultado exige gravação em lote com justificativa. O histórico conserva código anterior e novo, ordem, equipamento, responsável registrado e horário. Uma justificativa por execução cobre as alterações registradas no mesmo salvamento. Na API de gravação em lote, o motivo textual legado atende apenas uma execução afetada.

## Baixa e controle de alterações

No perfil físico destrutivo, salvar a linha sem resultado e selecionar a execução em Desvios por execução. Informar consumo sem resultado, perda ou descarte, responsável declarado e motivo. Confirmar a baixa. O evento preserva o vínculo, equipamento e ordem. A linha permanece sem resultado e o código não pode receber valor nem ser usado em outra execução deste estudo. A baixa não confirma que o ensaio foi concluído. Não há reversão pela tela. Códigos alternativos e outros estudos ficam fora do controle. A responsabilidade declarada não equivale a autenticação.

Para ambos os perfis físicos, o sistema compara analista, dia, lote e ordem com o último registro do ID, inclusive após remoção da linha. Mudanças estruturalmente compatíveis exigem motivo antes de salvar. Conflitos com a correspondência entre fatores continuam bloqueados. A primeira gravação estabelece a referência observada e não comprova que a sequência planejada foi seguida. O campo de ordem é declarado, sem medição automática de tempo.

Nas operações da coleta, baixa, método, parâmetros, delineamento e incerteza que invalidam o relatório, o sistema arquiva os registros congelados no evento analyses/invalidate e limpa a lista corrente na mesma transação, mesmo sem relatório assinado. A política conservadora também se aplica ao salvar novamente dados idênticos. Não substitui a qualificação do motor nem avalia o impacto do desvio. Revisar as saídas recalculadas antes de decidir.

Testes em src/lib/__tests__/repository.test.ts e e2e/pe-planning.spec.ts. G3/G4 seguem pendentes, incluindo revisão individual do impacto e verificação integrada dos cinco perfis.
