# PE-08 · Identidade na prévia física

Base #27 (28fc071), CA-08 e T08 do #25. Implementação parcial para revisão.

Com cabeçalho válido e coluna de ID, comparar o plano físico atual com todas as linhas lidas antes de aplicar o arquivo. A ordem não cria identidade. Um ID previsto aparece uma vez no total de presentes mesmo se repetido ou rejeitado. Ausentes + presentes = previstos. Externos são IDs distintos. Duplicidades podem também ser externas. Para IDs previstos únicos, distinguir preenchimento, pendência e rejeição. A contagem de presença é diagnóstica mesmo para arquivo de estudo incorreto. Não aceitar extras ou duplicações em linhas pendentes. Manter as restrições de PE-07. Uma importação parcial continua substituindo a edição pelas linhas aptas.

Executar `npx vitest run src/lib/__tests__/reconcileIds.test.ts src/lib/__tests__/pe07-import-review.test.ts`. Conferir também no navegador um modelo com uma resposta e 143 pendências, a troca por ID externo e o cancelamento sem alteração da coleta.

G3 aberto. Faltam reconciliação persistida após edição, ordem real, mapeamento dos fatores, tratamento auditável de desvios e substituições, consumo, invalidação e jornada dos cinco perfis na versão comum.
G4 aberto. Faltam G1/G2, estimabilidade após desvios, referências do motor, critérios científicos por perfil e decisão datada. Sem inferência normativa ou mudança na proteção descritiva.
