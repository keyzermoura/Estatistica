# PE-05 e PE-06/09 · Revisão experimental

## Recursos

Em Delineamento, abra a comparação. O simulador usa a alternativa do perfil atual ou o exemplo X/N correspondente. A carga diária vem do desenho e se repete por dia. A alternativa inviável continua puramente teórica. Os campos são hipóteses locais do usuário. Reserva absoluta inicial zero, demais custos, tempos e capacidade desconhecidos até preenchimento. Valores monetários e minutos com até duas casas decimais. O preparo se aplica por dia experimental. O custo por execução exclui reservas e custos fixos. O mínimo de dias por capacidade é o teto da divisão de execuções pela capacidade, sem remanejar blocos. Não estima prazo de calendário, poder ou precisão. Duplicar A gera B independente. Nenhum cenário grava dados.

CA-05: X e N têm 144 execuções. A R$ 2 e cinco minutos por execução, resultam R$ 288 e 720 minutos de medição. Com preparo zero, o esforço é 720 minutos. N com 40 execuções/dia requer no mínimo quatro dias de capacidade e tem déficit de oito por dia experimental. Aumentar dias também aumenta execuções.

## Projeção auxiliar

Modelo proposto para diagnóstico apenas. Uma média fixa por célula observada de analista × dia × lote, intercepto aleatório independente de variância comum por peça no cruzado ou por origem dentro de analista e lote no destrutivo, mais erro homogêneo independente. Usar as linhas numéricas de ID previsto único. Não identifica separadamente a heterogeneidade de corpos consumidos e o erro instrumental.

K contém uma base de contrastes dentro das células. Avaliar o posto das duas colunas vetorizadas de K'ZZ'K e K'K, onde Z indica grupos. Os graus de liberdade residuais são n menos o número de células observadas. Sem contrastes o posto é zero. Pares internos do mesmo grupo e de grupos distintos produzem razões 0 e 1, provando independência quando ambas ocorrem. Só pares iguais anulam a primeira matriz. Só pares distintos produzem matrizes iguais, salvo se duas células com contrastes compartilham um grupo, quando existe covariância cruzada não nula. Células unitárias não produzem contrastes. O algoritmo evita matrizes quadráticas em n.

Confrontar com multiplicação direta por diferenças e menores 2 × 2 em cinco estruturas de células e todas as 729 atribuições de três rótulos para seis observações por estrutura. Executar `npx vitest run src/stats/__tests__/resources-projection.test.ts` e `npx playwright test e2e/pe-planning.spec.ts --project=chromium`. Comparação algébrica interna. Faltam revisão independente do modelo por perfil, estimação, fronteiras, intervalos, incerteza e qualificação integrada. Sem alteração de critérios, G3/G4 ou liberação de inferências.
