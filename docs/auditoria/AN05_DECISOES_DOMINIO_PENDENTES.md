# AN-05 — decisões de domínio pendentes antes da implementação

- **Data:** 2026-12-01
- **Base de inspeção:** `src/lib/types.ts`, `src/stats/designStructure.ts`, `src/stats/parameters/dimensional.ts`
- **Estado:** decisão AN05-D03 ratificada pelo usuário em 2026-12-01; demais decisões permanecem pendentes

## 1. Fator Analista e Equipamento

O contrato `Measurement` declara campos separados e obrigatórios:
- `analyst: string`
- `equipment: string`

O tipo `RunRow` também declara os dois campos separadamente. Portanto, o domínio do produto já distingue analista e equipamento.

Entretanto, `designStructure.ts` usa a expressão `m.analyst || m.equipment || 'Operador'` ao formar as incidências e contar analistas. Isso pode fazer o equipamento assumir o lugar do analista quando o campo de analista estiver vazio.

**Proposta:** para AN-05, usar exclusivamente `analyst` como fator de operador; tratar `equipment` como fator distinto, se o desenho exigir estudar variação de equipamento. Não substituir analista por equipamento silenciosamente. Se `analyst` estiver vazio, emitir diagnóstico de dado inválido/incompleto ou aplicar uma política explícita, nunca inferir o operador a partir do equipamento.

**Pendência:** verificar como os formulários/importadores preenchem esses campos e se registros históricos permitem `analyst` vazio.

## 2. Identidade da peça

O contrato declara `partId?: string`, mas a interface não declara que o identificador é globalmente único dentro da validação. O diagnóstico agrega todas as observações em `Map<partId, ...>`, enquanto o adaptador Dia > Peça constrói as células usando Dia e Peça em conjunto.

**Decisão ratificada (AN05-D03):** cada peça física terá identificador único dentro da validação (`validationId + partId`). O identificador não inclui o dia. Se a mesma peça física for medida em dias diferentes, conserva o mesmo `partId`; peças físicas distintas devem receber identificadores distintos, ainda que sejam medidas no mesmo dia ou em dias diferentes.

**Regras decorrentes:**
- `partId` deverá ser obrigatório nos estudos que utilizem o fator Peça.
- A aplicação poderá gerar identificador automaticamente, desde que preserve unicidade dentro da validação.
- `day` será atributo independente de cada medição.
- A chave da peça no modelo estatístico será a identidade da peça dentro da validação; a estrutura hierárquica Dia > Peça só será aceita quando corresponder ao delineamento efetivamente registrado.
- Dados históricos com `partId` ausente ou ambíguo serão sinalizados para revisão, sem inferir identidade nem reatribuir medições automaticamente.

**Fundamento operacional:** o usuário informou que não existe padrão prévio definido e aprovou a adoção desta regra em 2026-12-01.

## 3. Réplica e repetição

`Measurement` também possui `runOrder` e `sample`; `RunRow` declara `replicate`. O adaptador atual não usa `analyst`, `runOrder` ou `replicate` para construir o vetor de repetições; ele simplesmente coleta os valores encontrados para Dia×Peça.

**Proposta detalhada (AN05-D04, ainda pendente de aprovação):**\n- Cada linha representa uma observação e mantém seu identificador próprio.\n- `replicate` é o número explícito da repetição dentro da célula experimental; para AN-05, a célula é definida por validação × peça × analista × dia (e por outros fatores se o modelo os incluir).\n- `replicate` deve ser inteiro positivo. A mesma peça pode ter repetição 1 para cada combinação analista × dia; isso não constitui duplicidade.\n- Duplicidade de `replicate` dentro da mesma célula deve ser bloqueada ou encaminhada para correção, pois duas linhas não podem ocupar a mesma posição de repetição sem explicação explícita. Lacunas (por exemplo, repetições 1 e 3 sem 2) devem ser sinalizadas como desbalanceamento, não corrigidas automaticamente.\n- `runOrder` representa a sequência de execução/registro no estudo e não substitui `replicate`. A ordem da linha no arquivo importado não deve ser apresentada como ordem real de execução sem essa informação ter sido fornecida.\n- A importação atual atribui `replicate = 1` quando a coluna está ausente; essa inferência silenciosa precisa ser removida ou explicitamente identificada como valor imputado antes de uma análise AN-05.\n\n**Evidência:** `MeasurementRow.tsx` permite editar `runOrder` e `replicate` separadamente; `spreadsheet.ts` usa o índice da linha como fallback de `runOrder` e 1 como fallback de `replicate`; `StepCollection.tsx` salva a sequência e importa as linhas antes da persistência. A chave de célula proposta é específica para AN-05, não uma regra universal para todos os métodos.

## 4. Decisões propostas para AN-05

| ID | Decisão proposta | Evidência / justificativa | Estado |
|---|---|---|---|
| AN05-D01 | Analista é fator próprio e não pode ser substituído por equipamento | `Measurement` e `RunRow` declaram ambos separadamente | Pendente |
| AN05-D02 | Equipamento deve permanecer como fator distinto, quando aplicável | Contrato de domínio possui campo próprio | Pendente |
| AN05-D03 | Cada peça física terá `partId` único dentro da validação; dia é atributo separado | `partId` é opcional no tipo atual; usuário aprovou o padrão em 2026-12-01 | **Aprovada** |
| AN05-D04 | Cada medição deve preservar identificador de repetição ou ordem de execução | Campos `runOrder` e `sample`; adaptador atual concatena valores | Pendente |
| AN05-D05 | Modelo AN-05 deve representar Analista e suas interações com Dia e Peça(Dia) | Modelo teórico aprovado para o achado | Pendente de contrato de integração |

## 5. Gate antes de implementar

Não iniciar a implementação estatística AN-05 até:
1. confirmar a regra operacional de identificação de peça;
2. confirmar a política para `analyst` ausente em dados existentes;
3. definir se equipamento entra no modelo ou apenas como metadado;
4. fechar a estrutura de observação e os identificadores de réplica;
5. definir o estimador para o caso balanceado e o método para desenhos desbalanceados.

Estas decisões não alteram o código, os dados ou o resultado da CI. Devem ser ratificadas antes da implementação.
## 6. Auditoria do contrato de coleta e importação

A análise da interface, planilha, validação e persistência foi registrada em [AN05_ANALISE_CONTRATO_COLETA_IMPORTACAO.md](./AN05_ANALISE_CONTRATO_COLETA_IMPORTACAO.md). O documento confirma que D03 está aprovada no domínio, mas ainda não está integralmente aplicada no produto. Nenhuma alteração de produção foi realizada.
