# AN-05 — plano de correção dos lotes 1 e 2

- **Data:** 2026-12-01
- **Estado:** plano técnico proposto; aguardando aprovação antes de alterar código de produção.
- **Base de evidência:** auditoria de aderência D01–D04, decisões aprovadas D01–D04, matriz D05 e protocolo C13.
- **Restrição de governança:** nenhuma alteração de produção, migração, reclassificação de dados históricos ou mudança do motor estatístico está autorizada por este documento.

## 1. Objetivo e limites

Planejar a correção de integridade dos dados (Lote 1) e diagnóstico estrutural (Lote 2) que precedem qualquer adaptação do motor AN-05.

Este plano não escolhe o modelo final de efeitos fixos/aleatórios, não ratifica D05, não define critérios metrológicos de aceitação e não autoriza executar os lotes. O objetivo é converter as falhas observadas em requisitos verificáveis e testes rastreáveis.

## 2. Princípios obrigatórios

1. Analista é fator independente de Equipamento; nunca inferir um pelo outro (D01/D02).
2. Em análises que exigem Analista, identidade ausente/inválida gera bloqueio explicável, não um nível genérico.
3. `partId` identifica a mesma peça física através dos dias e é único dentro da validação; não contém o dia (D03).
4. Réplica é um número explícito dentro da célula experimental; não pode ser silenciosamente assumida como 1 (D04).
5. `runOrder` é sequência de execução/importação, não identificador de repetição.
6. Dados históricos não podem ser apagados, renumerados ou completados por inferência automática.
7. Validação contextual AN-05 não deve impor novas obrigatoriedades a métodos que não usam os fatores de AN-05.
8. Falha de elegibilidade deve indicar qual campo, célula, fator ou relação impediu a análise.

## 3. Lote 1 — integridade da coleta e importação

### 3.1 Requisitos funcionais propostos

| ID | Requisito | Regra verificável | Decisão |
|---|---|---|---|
| L1-RF-01 | Validar Analista no escopo AN-05 | Cada observação elegível deve possuir identificador de Analista não vazio após normalização de espaços | D01 |
| L1-RF-02 | Proibir fallback de fator | Campo Analista ausente não pode ser substituído por Equipamento, Operador ou valor padrão | D01/D02 |
| L1-RF-03 | Validar identidade da peça | Quando o delineamento usa Peça, cada observação deve possuir `partId` não vazio | D03 |
| L1-RF-04 | Unicidade contextual | A chave da peça é validação + `partId`; um mesmo ID não pode representar duas peças físicas na mesma validação | D03 |
| L1-RF-05 | Persistência da identidade | A mesma peça acompanhada em vários dias conserva o mesmo `partId` | D03 |
| L1-RF-06 | Réplica explícita | Réplica ausente não recebe automaticamente o valor 1 em importação AN-05 | D04 |
| L1-RF-07 | Domínio da réplica | Réplica deve ser inteiro positivo | D04 |
| L1-RF-08 | Unicidade da réplica na célula | Não pode haver duas observações com mesma chave de validação × peça × analista × dia × demais fatores do protocolo × réplica | D04 |
| L1-RF-09 | Diagnosticar lacunas | Numeração não consecutiva ou contagem desigual deve gerar alerta de desenho incompleto/desbalanceado, sem renumerar | D04 |
| L1-RF-10 | Separar ordem e réplica | Alterar `runOrder` não altera `replicate`, e vice-versa | D04 |
| L1-RF-11 | Preservar legado | Dados antigos sem Analista/Peça/Réplica permanecem preservados e recebem estado de incompletude, sem imputação automática | D01/D03/D04 |
| L1-RF-12 | Escopo contextual | Regras obrigatórias são ativadas apenas para métodos/análises que dependam desses fatores | governança |

### 3.2 Critérios de aceitação

- **L1-CA-01:** importação com Analista vazio e Equipamento preenchido não cria nível de Analista; a linha é sinalizada como incompleta para AN-05.
- **L1-CA-02:** valores de Analista com espaços laterais são normalizados de forma determinística; valor composto apenas por espaços é inválido.
- **L1-CA-03:** duas peças distintas na mesma validação não podem compartilhar `partId`; o mesmo `partId` pode aparecer em dias diferentes quando representa a mesma peça.
- **L1-CA-04:** ausência de coluna Réplica ou célula vazia não gera réplica 1; o usuário recebe diagnóstico e precisa corrigir ou declarar explicitamente a limitação do registro.
- **L1-CA-05:** Réplica 0, negativa, fracionária ou não numérica é rejeitada para análise AN-05.
- **L1-CA-06:** duplicidade de réplica na mesma célula é bloqueada ou encaminhada para correção; não é resolvida por renumeração automática.
- **L1-CA-07:** sequências 1,3 são preservadas e sinalizadas como lacuna; não são convertidas em 1,2.
- **L1-CA-08:** `runOrder` pode ser gerado como ordem técnica quando ausente, mas a interface/exportação identifica que se trata de ordem atribuída, não de registro comprovado da execução.
- **L1-CA-09:** dados históricos permanecem byte/valor-preservados; nenhuma atualização em massa preenche Analista, Peça ou Réplica.
- **L1-CA-10:** métodos que não exigem Analista/Peça/Réplica não passam a ser bloqueados por essas regras AN-05.
- **L1-CA-11:** mensagens identificam linhas/células afetadas e explicam como corrigir, sem revelar valores de outros registros fora do escopo do usuário.

### 3.3 Casos de teste mínimos do Lote 1

| Teste | Entrada | Resultado esperado |
|---|---|---|
| L1-T01 | Analista vazio, Equipamento preenchido | inválido/incompleto para AN-05; nenhum fallback |
| L1-T02 | Analista contendo apenas espaços | inválido |
| L1-T03 | Analista válido e Equipamento diferente | ambos preservados em campos distintos |
| L1-T04 | `partId` ausente em análise que usa Peça | bloqueio com diagnóstico |
| L1-T05 | dois IDs físicos distintos com mesmo `partId` na validação | duplicidade de identidade sinalizada |
| L1-T06 | mesma peça, mesmo `partId`, em dias distintos | identidade aceita; estrutura cruzada identificável |
| L1-T07 | réplica ausente na planilha | não preencher com 1 |
| L1-T08 | réplica 0, -1, 1.5 ou texto | rejeitar para AN-05 |
| L1-T09 | mesma réplica repetida na mesma célula | duplicidade detectada |
| L1-T10 | réplicas 1 e 3 na mesma célula | manter valores e sinalizar lacuna/desbalanceamento |
| L1-T11 | duas peças diferentes com réplica 1 | aceitas, pois pertencem a células diferentes |
| L1-T12 | mesma peça/analista/dia, réplica 1 em dois equipamentos | comportamento depende de equipamento no protocolo; não colapsar células se equipamento for fator explicitamente incluído |
| L1-T13 | runOrder muda mantendo replicate | réplica permanece inalterada |
| L1-T14 | método não-AN05 com campos ausentes | regras contextuais não bloqueiam indevidamente |
| L1-T15 | registros históricos sem Analista/Réplica | preservados e classificados como incompletos; sem preenchimento automático |

**Observação sobre L1-T12:** enquanto D02 mantiver Equipamento como metadado, múltiplos equipamentos no mesmo delineamento devem ser tratados como condição não planejada/alerta, não como fator inferencial automático. Se protocolo futuro incluir Equipamento como fator, a chave da célula deve incorporar esse fator de forma explícita.

## 4. Lote 2 — diagnóstico estrutural e elegibilidade

### 4.1 Requisitos funcionais propostos

| ID | Requisito | Regra verificável |
|---|---|---|
| L2-RF-01 | Construir incidência Peça×Dia | usar identidade persistente da peça, não concatenar Dia no ID |
| L2-RF-02 | Classificar estrutura física | distinguir peça observada em um único dia, peça acompanhada em vários dias e cruzamento parcial |
| L2-RF-03 | Construir incidência Peça×Analista | usar Analista real e validado; nunca Equipamento |
| L2-RF-04 | Construir incidência Dia×Analista | identificar quais analistas mediram em quais dias |
| L2-RF-05 | Verificar cobertura do plano | comparar incidência observada com plano esperado, se fornecido |
| L2-RF-06 | Detectar desconexão | identificar componentes desconectados em grafos de incidência relevantes |
| L2-RF-07 | Distinguir estrutura de elegibilidade | classificar A/B/parcial sem declarar automaticamente que o modelo é estimável |
| L2-RF-08 | Elegibilidade por estimando | fornecer status específico para repetibilidade, efeito de analista, variância entre analistas, estabilidade temporal etc., quando definidos |
| L2-RF-09 | Diagnóstico de replicação | detectar célula sem repetição, réplica duplicada, número desigual e lacuna |
| L2-RF-10 | Não presumir modelo | não liberar `nested_anova_3level` para desenho multi-analista só por haver peças aninhadas em dia |
| L2-RF-11 | Explicar não estimabilidade | indicar fator/termo e padrão de incidência responsável pelo bloqueio |
| L2-RF-12 | Preservar diagnóstico legado | não reclassificar nem alterar registros históricos automaticamente |

### 4.2 Critérios de aceitação

- **L2-CA-01:** se cada `partId` ocorre em apenas um dia, classificar estrutura física como candidata ao Cenário A (Peça(Dia)).
- **L2-CA-02:** se o mesmo `partId` ocorre em mais de um dia, classificar como candidata ao Cenário B (peça acompanhada).
- **L2-CA-03:** se parte das peças reaparece e parte não, classificar como cruzamento parcial/incompleto; não forçar A ou B balanceado.
- **L2-CA-04:** se `partId` está ausente/ambíguo, estrutura indeterminada e análise bloqueada quando peça for fator necessário.
- **L2-CA-05:** ausência de Analista válido impede elegibilidade multi-analista mesmo quando Equipamento está preenchido.
- **L2-CA-06:** incidências de Analista são calculadas apenas com identificadores de Analista válidos.
- **L2-CA-07:** o diagnóstico diferencia conectividade do grafo, balanceamento e identificabilidade; nenhuma dessas propriedades substitui as outras.
- **L2-CA-08:** presença de dois ou mais analistas não basta para declarar estimáveis todos os efeitos/interações.
- **L2-CA-09:** o booleano genérico `canRunNestedAnova` não é usado como autorização geral de qualquer desenho AN-05 multi-analista.
- **L2-CA-10:** estrutura física e status de elegibilidade são retornados com códigos/mensagens determinísticos e testáveis.
- **L2-CA-11:** cenários A/B só podem ser associados aos modelos e estimandos após ratificação D05 e validação C13.

### 4.3 Casos de teste mínimos do Lote 2

| Teste | Padrão de incidência | Resultado esperado |
|---|---|---|
| L2-T01 | peças exclusivas por dia; todos analistas cruzados | candidato Cenário A; elegibilidade avaliada separadamente |
| L2-T02 | mesmas peças em todos os dias | candidato Cenário B |
| L2-T03 | algumas peças reaparecem, outras não | cruzamento parcial |
| L2-T04 | partId ausente/ambíguo | estrutura indeterminada |
| L2-T05 | Analista vazio com equipamento preenchido | multi-analista inelegível |
| L2-T06 | cada peça medida por vários analistas | incidência Peça×Analista correta |
| L2-T07 | analistas diferentes por blocos de peças sem conexão | desconexão sinalizada; não declarar contrastes globais estimáveis |
| L2-T08 | analista não cruza todos os dias | cobertura incompleta identificada |
| L2-T09 | todas as células presentes, réplicas desiguais | desenho incompleto/desbalanceado; não classificar como balanceado |
| L2-T10 | peça aninhada em dia, múltiplos analistas por peça | não liberar modelo simples Dia>Peça>Réplica como Gage R&R multi-analista |
| L2-T11 | mesmo partId em vários dias, mas sem replicação intra-célula | estrutura B, mas estimandos dependentes de replicação/modelo; não presumir repetibilidade estimável |
| L2-T12 | grafo conectado com célula vazia | conectividade não equivale a balanceamento; reportar ambos |
| L2-T13 | grafo desconectado | listar blocos e estimandos/contrastes afetados |
| L2-T14 | equipamento varia mas não foi declarado fator | alerta de condição; não incluir efeito de equipamento automaticamente |
| L2-T15 | mesmos dados com rótulo de equipamento alterado, Analista intacto | incidência de Analista permanece invariável |

## 5. Contratos de saída sugeridos para o diagnóstico

Os nomes abaixo são conceituais, não uma decisão de API final:

- `physicalStructure`: `nested_by_day` | `repeated_piece_across_days` | `partial_crossing` | `indeterminate`.
- `dataIntegrity`: lista de achados por linha/célula, com código, severidade e ação corretiva.
- `incidence`: relações Dia×Peça, Peça×Analista e Dia×Analista, com contagens.
- `balanceStatus`: balanceado, desbalanceado, incompleto ou não avaliado.
- `connectivityStatus`: conectado, desconectado ou não avaliável.
- `estimandEligibility`: status individual por estimando (elegível, não elegível, não estimado, aguardando definição).
- `modelEligibility`: lista de modelos efetivamente aprovados e aplicáveis, não um booleano genérico.

Não criar esses campos como API definitiva sem revisão de compatibilidade, consumo na UI e testes de contrato.

## 6. Estratégia de implementação e segurança

1. Criar branch de correção isolada após autorização.
2. Implementar primeiro validadores puros e testes unitários, sem alterar o motor.
3. Integrar validação ao importador e à coleta sem reescrever dados existentes.
4. Introduzir diagnóstico estrutural separado do cálculo estatístico.
5. Manter o caminho antigo explicitamente bloqueado para AN-05 multi-analista enquanto não houver adaptador aprovado.
6. Executar testes de regressão de todos os métodos não-AN05.
7. Executar testes de integração de importação → validação → diagnóstico.
8. Revisar efeitos em arquivos de exportação, persistência local e relatórios.
9. Não habilitar o motor multi-analista até ratificação D05, C13 e validação independente.
10. Não mesclar sem revisão dos resultados e aprovação explícita.

## 7. Gates de aceite dos lotes

### Gate L1 — integridade
Aprovar somente se todos os L1-T01…L1-T15 passarem, sem regressão em métodos fora de AN-05, com evidência reproduzível e preservação de dados legados.

### Gate L2 — diagnóstico
Aprovar somente se todos os L2-T01…L2-T15 passarem e a saída distinguir estrutura, conectividade, balanceamento e elegibilidade por estimando.

Falha em qualquer caso crítico mantém o lote bloqueado; não compensar falhas por aumento de cobertura de testes não relacionados.

## 8. Dependências e questões ainda abertas

- D05: natureza fixa/aleatória, população-alvo, estimandos e objetivo de generalização.
- C13: validação inferencial de IC/testes, fronteiras, estimabilidade e métodos para desenhos incompletos.
- Definição de como o plano experimental esperado é informado (necessário para distinguir ausência planejada de ausência acidental).
- Compatibilidade com dados legados e estratégia de apresentação de registros incompletos.
- Contrato definitivo da saída do diagnóstico e seu consumo na UI.

## 9. Estado e próximo passo

**Estado:** plano dos Lotes 1 e 2 documentado. Os requisitos e testes aqui propostos ainda não foram aprovados como critérios finais e não foram executados.

**Próximo gate:** revisão/aprovação deste plano. Após aprovação, executar Lote 1 em branch isolada, sem alterações estatísticas, preservando dados históricos. O Lote 2 deve depender dos validadores e contratos aprovados no Lote 1.

**Não realizado:** nenhuma alteração de código de produção; nenhum teste novo executado; nenhuma migração; nenhuma mudança em registros históricos; nenhuma liberação do AN-05 multi-analista.


## 10. Atualização de execução — Lote 1 (E-020)

O plano e a especificação P0 foram aprovados para execução do Lote 1. A primeira implementação foi realizada na branch `fix/an05-lote-1-integridade-dados`, PR #4 em rascunho e não mesclado.

**Evidência de CI no commit avaliado `4516b72becf7461db19b7c17387b6d0366e21254`:** execução `46773695047` concluída com sucesso (Typecheck, 34 arquivos de teste, build).

Foram integrados validadores de Analista/Peça/Dia/Réplica, importação dimensional estrita, alerta de lacunas, bloqueio no limite de persistência e preservação de registros históricos incompletos inalterados. Os critérios L1-T01…L1-T15 ainda precisam de revisão item a item; portanto, o Lote 1 não é declarado formalmente encerrado.

**Não incluído:** alteração do diagnóstico estatístico, adaptador Gage R&R, motor estatístico, migração ou reclassificação automática de dados. Lote 2 permanece a próxima atividade após fechamento do Lote 1. D05/C13 continuam gates independentes.


## 11. Encerramento técnico do Lote 1 — E-022

Com a aprovação e implementação de T05/T15 (schema v5), o Lote 1 encontra-se tecnicamente implementado e testado na branch #4. A evidência final é a CI `46776948571` no commit `5f2227de06feb55908ece6bf34f711e445fcf9e4`: Typecheck, 34 arquivos de teste, 351 testes e build aprovados.

O encerramento é técnico em branch; o PR não foi mesclado. O Lote 2 continua como próxima frente de correção após revisão/decisão de merge. D05 e C13 permanecem gates independentes.
