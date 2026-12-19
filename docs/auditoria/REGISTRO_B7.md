# Registro B7 · 14/12/2026

[Roadmap Mestre](../ROADMAP_MESTRE.md) · Fonte histórica interna, conversa “Continuar avaliação Estatistica”, seções B.7.1 a B.7.11. As descrições retratam a inspeção original e precisam ser verificadas na versão candidata. A sequência encontrada salta de 06 para 11. Confirmar com o responsável se há outra fonte ou se a numeração foi reservada.

89 descrições em 93 posições (95,7% de cobertura documental). **V** indica revalidação pendente, **L** lacuna de origem e **S** integração suspensa. O traço indica severidade a confirmar. As ações e a alocação por entrega são propostas para revisão. Os registros de encerramento devem incluir SHA, evidência e aprovação conforme o roadmap. B7-54 e B7-68 compartilham o cenário de falha. Preservar ambos e verificar a propagação até a tela.

## Vínculos com VM-C/D em 14/12/2026

O [pacote PE-01 a PE-09](https://github.com/keyzermoura/Estatistica/blob/fe476f86566bfef31fe12947a009957feb000c78/docs/auditoria/VM_CD_PLANEJAMENTO_EXPERIMENTAL_INTEGRADO.md) e a [matriz de testes](https://github.com/keyzermoura/Estatistica/blob/fe476f86566bfef31fe12947a009957feb000c78/docs/auditoria/VM_CD_MATRIZ_PE.md) pertencem à proposta documental do [PR #25](https://github.com/keyzermoura/Estatistica/pull/25). A referência de implementação é o [PR #24](https://github.com/keyzermoura/Estatistica/pull/24), revisão [74a188c](https://github.com/keyzermoura/Estatistica/commit/74a188ce2556d3f762f38abad4ab50c754eebab9). O [PR #27](https://github.com/keyzermoura/Estatistica/pull/27) acrescenta os controles de PE-04 e PE-07 no [commit 28fc071](https://github.com/keyzermoura/Estatistica/commit/28fc07151722a7e91a4b095e73a8eb6d6e4f0969). [CI](https://github.com/keyzermoura/Estatistica/actions/runs/49301785206/job/151695709108) e [Chromium](https://github.com/keyzermoura/Estatistica/actions/runs/49301785199/job/151695709436) passaram nessa revisão. As relações abaixo orientam a revalidação. Preservam os IDs, a severidade, a alocação e o estado dos 93 registros.

| Achados históricos | Evidência disponível | Limite e próximo teste |
|---|---|---|
| Sorteio · B7-66 | PE-01 reconstrói a sequência por semente. Os casos de tela comparam o arquivo integral após reabertura | T01 deve repetir na versão comum e incluir gravação interrompida com B7-68 |
| Identidade · B7-06 e B7-62 | PE-02 e PE-03 vinculam IDs, distinguem origens e rejeitam colisões e reuso destrutivo | T02, T03 e T06 devem cobrir códigos locais, hierarquia real e separação dos efeitos estimáveis |
| Valores · B7-58 e B7-59 | [T07](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/src/lib/__tests__/pe07-import-review.test.ts) cobre CSV e XLSX, opção decimal, zeros, notação científica, unidade conflitante e texto residual | Repetir na versão comum e submeter os limites do formato à revisão por perfil |
| Origem · B7-60, B7-61, B7-63 e B7-67 | [Dicionário VM-PE/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE04_07_INTERCAMBIO.md). A prévia contabiliza linhas. A gravação registra o hash, a versão e a correspondência entre linha e medição | Revalidar cadeia e retenção do original. Confrontar todos os IDs e justificar substituições em T08 |
| Reprodução · B7-64 e B7-65 | PE-08 parcial. A ordem e o vínculo podem ser reproduzidos nos casos testados | T08 e T09 devem verificar validade da análise após mudanças e reprodução independente do resultado |
| Metrologia · B7-02 a B7-05, B7-33 a B7-35 e B7-37 a B7-49 | PE-04 compara o material e preserva a proteção de PE-03. [Referências VM-CD-ref/1](https://github.com/keyzermoura/Estatistica/blob/28fc07151722a7e91a4b095e73a8eb6d6e4f0969/docs/auditoria/VM_CD_PE06_09_REFERENCIAS.md) preparam os diagnósticos | T06 e T09 devem qualificar o modelo, o orçamento, a unidade e a decisão por perfil. A proteção descritiva não resolve esses achados |

A contagem documental permanece em 89 descrições localizadas e quatro lacunas de origem, B7-07 a B7-10. A aprovação de um pacote exige registro próprio no [Roadmap Mestre](../ROADMAP_MESTRE.md).

## B.7.1 · Precisão

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-01 | ANOVA de um fator: variância residual nula | — | 04 | V | Testar residual nulo e sinalizar inferência indefinida |
| B7-02 | Precisão intermediária: agregação de fatores | — | 04 | V | Comparar componentes por fator com referência independente |
| B7-03 | Componentes negativos truncados em zero | — | 04 | V | Exibir estimativa bruta e sinalizar truncamento |
| B7-04 | ANOVA de dois fatores: inferência e componentes de variância | — | 04 | V | Verificar modelo, balanceamento e denominador F |
| B7-05 | ANOVA mista aninhada-cruzada | — | 04 | V | Conferir EMS e estimandos com os cenários AN-05 |
| B7-06 | Modelo aninhado e ensaio destrutivo | — | 04 | V | Separar heterogeneidade do lote na interpretação do residual |
| B7-07 | Descrição não localizada | — | — | L | Conferir numeração na fonte |
| B7-08 | Descrição não localizada | — | — | L | Conferir numeração na fonte |
| B7-09 | Descrição não localizada | — | — | L | Conferir numeração na fonte |
| B7-10 | Descrição não localizada | — | — | L | Conferir numeração na fonte |

## B.7.2 · Exatidão e regressão

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-11 | Teste de tendência não demonstra equivalência | — | 04 | V | Exigir margem aprovada e testar equivalência |
| B7-12 | Recuperação: regra de aceitabilidade sem critério explícito | — | 04 | V | Versionar limites de recuperação antes do cálculo |
| B7-13 | Incerteza do valor de referência | — | 04 | V | Propagar a incerteza de cada referência |
| B7-14 | Perfil de exatidão e intervalo de tolerância | — | 04 | V | Conferir cobertura e intervalo por nível |
| B7-15 | Regressão linear: R² e p do declive | — | 04 | V | Testar resíduos, falta de ajuste e faixa |
| B7-16 | Ponderação da curva de calibração | — | 04 | V | Justificar pesos e comparar ajustes |
| B7-17 | Comparação de métodos | — | 04 | V | Conferir viés e limites de concordância independentes |
| B7-18 | Robustez confundida com diferenças entre grupos | — | 04 | V | Modelar fatores e interações do delineamento |

## B.7.3 · Atributos

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-19 | Kappa não representa sozinho o desempenho do método | — | 04 | V | Exibir matriz de erros e taxas por classe |
| B7-20 | Exclusão por lista pode ocultar padrões de ausência | — | 04 | V | Contabilizar ausências e avaliar sensibilidade |
| B7-21 | Seleção da réplica para concordância | — | 04 | V | Fixar regra de réplica e testar permutações |
| B7-22 | FAR e FRR dependem de classificação binária | — | 04 | V | Exigir mapeamento binário explícito |
| B7-23 | Sensibilidade e especificidade não cobrem adequadamente todas as categorias | — | 04 | V | Avaliar desempenho por classe e referência |
| B7-24 | Amostras limítrofes ainda não sustentam uma conclusão específica | — | 04 | V | Separar amostras próximas ao limite |
| B7-25 | Intervalos de confiança e tamanho amostral | — | 04 | V | Validar cobertura dos intervalos e tamanho amostral |
| B7-26 | Perfil de atributo não diferencia suficientemente os domínios qualitativos | — | 04 | V | Definir métricas aplicáveis por tipo de atributo |

## B.7.4 · Incerteza

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-27 | Fontes não finitas são descartadas por filtro | Crítica | 04 | V | Bloquear fonte não finita com diagnóstico |
| B7-28 | Graus de liberdade efetivos arredondados antes de calcular (k) | Alta | 04 | V | Conferir k com graus fracionários |
| B7-29 | Não há validação integral da matriz de correlação | Crítica | 04 | V | Testar simetria, diagonal e semidefinição positiva |
| B7-30 | Contribuição percentual ignora os termos de covariância | Alta | 04 | V | Reconciliar contribuições com covariâncias |
| B7-31 | Pareamento Top-Down trunca vetores ao menor tamanho | Alta | 04 | V | Rejeitar vetores sem pareamento por ID |
| B7-32 | Incertezas de referência combinadas por média quadrática | Alta | 04 | V | Rastrear cada referência e sua dependência |
| B7-33 | Delineamento duplicado de amostragem usa médias de tamanhos de grupos | Crítica | 04 | V | Conferir duplicatas por nível e unidade |
| B7-34 | Componentes negativos de variância são truncados em zero | Alta | 04 | V | Registrar componente bruto e tratamento de fronteira |
| B7-35 | Validação direta do motor é limitada nos testes identificados | Alta | 04 | V | Comparar com exemplos independentes e casos extremos |
| B7-36 | Funções auxiliares Tipo A não protegem suficientemente entradas de amostra | Média/Alta | 04 | V | Testar n insuficiente e valores inválidos |

## B.7.5 · Orçamentos por perfil

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-37 | Orçamento-modelo não é montado automaticamente pelo orquestrador | Crítica | 06 | V | Vincular orçamento aos resultados e revisar fontes |
| B7-38 | Valores inválidos podem ser convertidos em zero nos construtores de orçamento | Crítica | 06 | V | Rejeitar valores inválidos antes do cálculo |
| B7-39 | Graus de liberdade físicos são fixados em 30 e 15 | Crítica | 06 | V | Justificar graus por fonte física |
| B7-40 | Orçamento dimensional tem fallback de graus de liberdade | Alta | 06 | V | Exigir origem dos graus de liberdade |
| B7-41 | Componentes do orçamento podem ser duplicados | Crítica | 06 | V | Detectar duplicação por origem e componente |
| B7-42 | Correlações não chegam pelos parâmetros de análise | Alta | 06 | V | Propagar correlações até o resultado final |
| B7-43 | Unidade do mensurando é apenas informativa | Alta | 06 | V | Validar compatibilidade e conversões de unidade |
| B7-44 | Perfil físico reutiliza o adaptador dimensional | Alta | 06 | V | Qualificar adaptador físico em casos próprios |

## B.7.6 · Decisão e relatório

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-45 | `conformityDecision()` existe, mas a orquestração principal em `analysis.ts` não a chama no fluxo apresentado. | Crítica | 06 | V | Testar decisão de ponta a ponta nos limites |
| B7-46 | `ReportContent` não possui um bloco próprio de resultado de conformidade. `composeReport()` registra a regra configurada como pressuposto textual, mas não incorpora a decisão calculada, os limites efetivos e os riscos específicos desse motor. | Crítica | 06 | V | Incluir decisão, limites e regra no relatório |
| B7-47 | A regra probabilística aceita um limiar padrão de 95%, e a banda de guarda usa fator padrão 1. São valores configuráveis, mas o código não demonstra, por si só, justificativa técnica, aprovação ou aplicabilidade por método. | Alta | 06 | V | Exigir limiar aprovado e versionado |
| B7-48 | O fator de abrangência `k` assume 2 quando não informado. A função não recebe diretamente os graus de liberdade efetivos para determinar `k` conforme a distribuição e o nível de abrangência pretendido. | Alta | 06 | V | Exigir origem de k e registrar cobertura |
| B7-49 | O relatório conclui sobre adequação do método com base nos vereditos dos parâmetros selecionados. A regra de decisão de conformidade do item medido não aparece integrada a essa conclusão. | Alta | 06 | V | Separar adequação do método de conformidade |
| B7-50 | O `auditHash` é calculado sobre um subconjunto dos dados e resultados, não inclui explicitamente o orçamento de incerteza completo, o conteúdo integral do relatório nem as assinaturas. | Alta | 01 | V | Verificar adulteração de orçamento e assinaturas |

## B.7.7 · Auditoria

B7-54, B7-57 e B7-68 · Evidência parcial em [PR #23](https://github.com/keyzermoura/Estatistica/pull/23), commit 60d0094. O teste cobre falha de gravação da configuração e verificação do pacote pela tela. Limites e reprodução no [Roadmap Mestre](../ROADMAP_MESTRE.md). Sem encerramento.

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-51 | `verifyAuditChain()` aceita um registro sem `current_hash`: a verificação só compara o hash quando o campo está preenchido. Uma trilha incompleta pode, portanto, ser classificada como íntegra. | Crítica | 01 | V | Rejeitar elo ausente ou modificado |
| B7-52 | `deleteValidation()` apaga os registros de auditoria e versões anteriores antes de registrar o evento de exclusão. Isso destrói justamente o histórico que deveria permitir reconstruir a operação. | Crítica | 01 | V | Preservar histórico após exclusão lógica |
| B7-53 | A assinatura eletrônica coleta nome, cargo, significado e consentimento, mas não solicita autenticação individual ou reautenticação do signatário. O digest SHA-256 é calculado a partir desses dados e do horário, não prova, por si só, a identidade de quem assinou. | Crítica | 01 | V | Vincular assinatura à identidade autenticada |
| B7-54 | `persist()` captura erros de gravação no IndexedDB, muda o estado para `error`, mas não propaga a falha. Chamadores como `flush()` podem terminar sem informar ao fluxo chamador que a persistência falhou. | Alta | 01 | V | Simular falha de gravação e conferir retorno |
| B7-55 | A verificação com âncora externa compara o hash final ou procura o hash âncora em qualquer posição histórica. Não valida integralmente os demais campos do manifesto, como `totalLogs` e `logsChecksum`. | Alta | 01 | V | Testar alteração anterior à âncora |
| B7-56 | A cadeia é encadeada por validação, mas a consulta do elo anterior usa horário e `rowid`. A robustez depende da ordenação e da consistência dos registros locais, não há autoridade externa impondo essa sequência. | Alta | 01 | V | Verificar ordem por validação com eventos intercalados |
| B7-57 | A exportação do pacote de evidências inclui banco SQLite, CSV, JSON, documentos e hashes. Isso é positivo, mas o manifesto não equivale a uma assinatura digital confiável do pacote nem demonstra custódia externa. | Alta | 01 | V | Reabrir ZIP gerado pela tela e validar manifesto |

## B.7.8 · Coleta

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-58 | Conversão numérica permissiva na importação | Alta | 05 | V | Rejeitar números com texto residual |
| B7-59 | Ambiguidade de separador decimal/milhar | Alta | 05 | V | Fixar localidade e rejeitar ambiguidade |
| B7-60 | Perda silenciosa de colunas e linhas | Alta | 05 | V | Reconciliar contagem e rejeições por linha |
| B7-61 | Valores neutros para campos ausentes | Alta | 05 | V | Bloquear campos obrigatórios ausentes |
| B7-62 | Validação de identidade incompleta | Alta | 05 | V | Validar peça, analista e réplica por célula |
| B7-63 | Hash do arquivo sem vínculo demonstrado com o registro | Alta | 05 | V | Vincular hash de origem à versão importada |
| B7-64 | Reprodutibilidade estatística incompleta | Alta | 05 | V | Reproduzir resultado com versão, opções e dados |
| B7-65 | Persistência de análises sem controle de validade demonstrado | Alta | 05 | V | Invalidar análise após mudança de entrada |
| B7-66 | Randomização exige prova de reprodução | Média | 05 | V | Reproduzir ordem com semente registrada |
| B7-67 | Dados de proveniência operacional incompletos | Média/Alta | 05 | V | Registrar operador, instrumento e horário |

## B.7.9 · Persistência

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-68 | Falha de persistência não chega ao chamador | Crítica | 01 | V | Injetar falha e conferir ausência de falso sucesso |
| B7-69 | Descarregamento assíncrono no encerramento | Alta | 02 | V | Testar fechamento durante escrita e reabertura |
| B7-70 | Importação de banco sem validação prévia suficiente | Crítica | 02 | V | Validar esquema e integridade antes da troca |
| B7-71 | Ausência de recuperação transacional na importação | Alta | 02 | V | Restaurar estado anterior após falha induzida |
| B7-72 | Backup depende de ação manual | Alta | 02 | V | Testar lembrete e restauração de cópia |
| B7-73 | Armazenamento local sem garantia institucional | Alta | 02 | V | Definir retenção e limites do armazenamento local |
| B7-74 | Ausência de autenticação e segregação de usuários | Crítica para uso multiusuário | 07 | V | Testar isolamento por identidade e perfil |
| B7-75 | Controles de segurança de implantação não demonstrados | Alta | 07 | V | Verificar configuração do ambiente de destino |
| B7-76 | Pipeline de CI incompleto para garantia operacional | Alta | 07 | V | Exigir regressão de fluxos críticos na CI |
| B7-77 | Atualidade da evidência de CI insuficiente | Média/Alta | 07 | V | Vincular execução ao SHA candidato |
| B7-78 | Política de recuperação de desastre não demonstrada | Alta | 07 | V | Ensaiar recuperação e medir perda e prazo |

## B.7.10 · Arquitetura

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-79 | Arquitetura local não oferece governança institucional | Crítica | 08 | V | Definir titularidade e fronteiras de acesso |
| B7-80 | Integração com LIMS ainda é apenas documental | Alta | LIMS | S | Validar contrato antes de qualquer integração |
| B7-81 | Fonte de verdade não está operacionalmente definida | Alta | 08 | V | Definir autoridade por entidade e versão |
| B7-82 | Identidade institucional e assinatura ainda dependem de decisão externa | Crítica | 08 | V | Validar identidade, assinatura e segregação |
| B7-83 | Política de retenção e aprovação dupla pendentes | Alta | 08 | V | Aprovar retenção e testar dupla aprovação |
| B7-84 | Sincronização offline não está especificada | Alta | 08 | V | Especificar conflitos e reconciliação offline |
| B7-85 | Governança da versão do motor ainda precisa ser formalizada | Alta | 08 | V | Fixar versão do motor por resultado |
| B7-86 | Gates institucionais não podem depender do frontend | Crítica | 08 | V | Exigir autorização no servidor |

## B.7.11 · LIMS

| ID | Achado histórico | Severidade | ME | Estado | Ação proposta |
|---|---|---|---|---|---|
| B7-87 | Conflito de migração Alembic | — | LIMS | S | Reconciliar histórico de migrações |
| B7-88 | Modelo de autorização incompatível | — | LIMS | S | Mapear permissões e negativas de acesso |
| B7-89 | Método não possui versionamento imutável demonstrado | — | LIMS | S | Preservar versão imutável do método |
| B7-90 | Confusão entre validação de método e ensaio de rotina | — | LIMS | S | Separar ciclo do estudo e do ensaio |
| B7-91 | Orçamento de incerteza não é equivalente ao estudo de validação | — | LIMS | S | Mapear orçamento e estudo sem perda semântica |
| B7-92 | Relatório oficial não substitui relatório de validação | — | LIMS | S | Distinguir relatórios e aprovações |
| B7-93 | Motor estatístico ainda não é um pacote independente | — | LIMS | S | Definir contrato versionado e regressão do motor |
