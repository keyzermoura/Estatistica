# AN-05 — análise do contrato de coleta e importação

- **Data:** 2026-12-01
- **Branch/base inspecionada:** `main`
- **Escopo:** auditoria documental e estática; nenhuma alteração no motor estatístico, interface, banco ou dados.
- **Decisão relacionada:** AN05-D03 — identidade única da peça dentro da validação (ratificada pelo usuário em 2026-12-01).

## 1. Conclusão executiva

O sistema já possui campos separados para peça, analista, dia, equipamento, ordem de execução e repetição. Entretanto, o contrato de coleta ainda não aplica integralmente a regra de identidade aprovada para AN05-D03.

A validação atual exige `partId` não vazio para métodos da família `dimensional` e `physical-nondestructive`, mas não verifica consistência da identidade da peça ao longo de toda a validação, nem valida o fator analista ou a chave de repetição. A interface permite edição manual do identificador; a planilha pode importar linhas sem a coluna Parte e preencher `partId` com string vazia. O banco aceita `part_id` nulo e mantém `analyst` com default vazio.

Portanto, D03 está registrada como regra de domínio aprovada, mas sua aplicação completa no produto ainda não está implementada.

## 2. Evidências do código

### 2.1 Modelo de dados

Em `src/lib/types.ts`:
- `Measurement` possui `validationId`, `runOrder`, `analyst`, `day`, `equipment`, `partId?` e `replicate`.
- `partId` é opcional no contrato TypeScript.
- `RunRow` também declara `partId?` e `replicate`.

Em `src/lib/schema.ts`, tabela `measurements`:
- `analyst TEXT DEFAULT ''`;
- `part_id TEXT` (nullable);
- `replicate INTEGER DEFAULT 1`;
- `run_order INTEGER DEFAULT 0`.

### 2.2 Interface de coleta

Em `src/pages/steps/collection/MeasurementRow.tsx`:
- analista, dia e equipamento são campos editáveis separados;
- Parte é campo editável quando `showPartColumn` está ativo;
- repetição é campo numérico editável;
- não há geração automática de `partId` observável neste componente.

O campo de peça usa placeholder `P-01`, mas placeholder não constitui geração nem validação de identidade.

### 2.3 Importação de planilhas

Em `src/lib/spreadsheet.ts`:
- `ImportedRow` contém `partId`, `analyst`, `equipment`, `day`, `runOrder` e `replicate`;
- `mapImportRow` converte `partId` ausente em string vazia;
- `runOrder` ausente recebe a posição da linha mais 1;
- `replicate` ausente recebe 1;
- `parseSpreadsheetBuffer` lê XLSX, XLS e CSV e não bloqueia a ausência da coluna Parte;
- o comentário do módulo confirma compatibilidade com planilhas antigas e defaults neutros para novas colunas.

O parser, isoladamente, preserva compatibilidade e pode produzir linhas sem identificação de peça ou sem distinção explícita de repetição. O fluxo de importação da tela bloqueia a ausência de `partId` para famílias que o exigem; entretanto, ainda não valida a unicidade semântica da identidade da peça nem impede o default de repetição 1.

### 2.4 Validação e persistência

Em `src/lib/validation.ts`:
- `validateMeasurementIdentities` exige `partId` não vazio para famílias dimensional e físico não destrutivo;
- a função não verifica duplicidade/ambiguidade de identidade no conjunto da validação;
- não verifica preenchimento de analista, dia ou equipamento;
- não verifica duplicidade de `replicate` por célula experimental.

Em `src/lib/repository.ts`:
- operações de adicionar/atualizar medição chamam `assertMeasurementIdentities` para a linha individual;
- substituição em lote também valida as medições;
- a validação por linha não consegue, isoladamente, verificar conflitos entre registros da mesma validação.

Em `validateImportBalance` de `src/lib/spreadsheet.ts`:
- para família dimensional, a contagem de células é feita por Analista × Parte;
- o dia não integra essa chave;
- a rotina emite avisos de balanceamento, não estabelece a identidade física única da peça;
- não é uma validação de unicidade global de `partId`.

## 3. Interpretação correta de D03

A unicidade não significa que `partId` deva aparecer uma única vez na tabela de medições. A mesma peça física pode e normalmente deverá aparecer em várias linhas, uma por observação/repetição e eventualmente por analista ou dia, conforme o delineamento.

A regra é:
- a combinação `validationId + partId` identifica uma peça física;
- linhas que representam medições da mesma peça reutilizam o mesmo `partId`;
- peças físicas distintas não podem compartilhar o mesmo `partId` dentro da mesma validação;
- `day` é atributo da observação e não integra a chave de identidade da peça;
- o sistema não deve inferir que códigos iguais em registros históricos representam a mesma peça quando a origem não permite comprovar isso.

A aplicação não pode detectar, apenas olhando linhas com o mesmo código, se o usuário atribuiu erroneamente o mesmo código a duas peças físicas diferentes. Isso exige geração/atribuição controlada de identificadores e uma regra de uso explícita.

## 4. Recomendações de implementação — ainda não executadas

### Fase A — contrato e validação de domínio
1. Formalizar um identificador de peça gerado no escopo da validação, estável durante todo o estudo.
2. Para estudos dimensionais, exigir `partId` em todas as medições elegíveis.
3. Validar analista não vazio quando o modelo estatístico exigir o fator Analista; nunca substituir analista por equipamento.
4. Validar `replicate` como inteiro positivo e verificar duplicidade da chave observacional adequada ao delineamento (por exemplo, validação × peça × analista × dia × repetição), sem presumir que essa chave seja universal para outros tipos de estudo.
5. Validar o conjunto completo da validação em operações em lote, além da validação individual por linha.

### Fase B — interface e importação
1. Disponibilizar geração controlada de identificadores para novas peças, com opção de manter identificador existente ao registrar nova medição da mesma peça.
2. Na importação dimensional, detectar `partId` ausente e apresentar erro bloqueante antes da persistência; não criar identificadores automaticamente para linhas antigas sem confirmação de correspondência física.
3. Exibir um relatório de pré-validação com linhas afetadas, analista, dia, peça e repetição.
4. Manter os campos Analista e Equipamento separados na tela e no modelo de importação.
5. Não atribuir repetição 1 silenciosamente quando a ausência de `replicate` tornar ambígua a identificação das observações; solicitar revisão ou marcar a repetição como não informada, após decisão de compatibilidade.

### Fase C — dados históricos
1. Não migrar automaticamente `part_id` vazio para identificadores gerados sem confirmação.
2. Classificar registros antigos em identificados, incompletos e ambíguos.
3. Preservar valores originais, trilha de auditoria e arquivo bruto de importação.
4. Bloquear apenas análises que dependam de identidade não resolvida; não impedir consulta/exportação dos dados históricos.

### Fase D — testes
- medição dimensional sem `partId`: bloqueada;
- mesma peça repetida em várias linhas: aceita;
- mesma peça observada em dias diferentes: mantém o mesmo identificador;
- duas peças físicas distintas com identificadores distintos: aceitas;
- importação sem coluna Parte em método dimensional: pré-validação bloqueia, sem persistir;
- equipamento diferente não substitui analista ausente;
- repetição duplicada na mesma célula experimental: sinalizada/bloqueada conforme contrato ratificado;
- regressão para famílias não dimensionais e ensaios destrutivos.

## 5. Limites e pendências

Esta auditoria não inspecionou dados reais de usuários nem estabeleceu se registros históricos contêm identificadores vazios ou reutilizados. Também não define ainda a chave observacional final para todos os delineamentos; essa decisão depende do fechamento de AN05-D04 e do contrato específico de cada modelo.

**Status:** D03 aprovada e documentada; implementação da regra pendente. D01, D02, D04 e D05 continuam pendentes. Nenhuma alteração de produção foi realizada.
