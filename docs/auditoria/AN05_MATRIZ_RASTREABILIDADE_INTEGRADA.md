# AN-05 — matriz integrada de rastreabilidade e prontidão

- **Natureza:** consolidação documental; não constitui aprovação do estudo, validação metrológica ou autorização de implementação.
- **Base:** PRs #4, #10, #11, #12 e #13, nas respectivas branches examinadas.
- **Regra de leitura:** decisão aprovada, requisito documentado, implementação parcial e evidência pendente são estados distintos.

## 1. Resultado executivo

A revisão identifica quatro estados que não podem ser confundidos:

1. **Decisões de domínio aprovadas:** D01–D04, conforme documentação anterior, e DEC-M01 a DEC-M05, aprovadas expressamente em 2026-12-01.
2. **Requisito documental aprovado:** RF-MENS-01 está registrado na PR #13; sua implementação no sistema ainda não foi demonstrada.
3. **Implementação parcial em revisão:** PR #4 descreve controles de integridade de coleta/importação e identidade de peças, mas a própria auditoria registra lacunas no diagnóstico/adaptador estatístico. A PR está aberta e Draft, não integrada à branch principal.
4. **Gates metrológicos pendentes:** característica física, fonte técnica, método/instrumento, uso/regra de decisão e aprovação da ficha ainda não foram demonstrados. Δ_A não possui valor aprovado; C13 confirmatório permanece bloqueado.

**Conclusão:** não liberar AN-05 para conclusão metrológica, equivalência entre analistas ou uso confirmatório. Esta matriz organiza evidências e pendências; não altera esse estado.

## 2. Matriz principal — decisão, requisito, processo e evidência

| ID / decisão | Estado da decisão | Requisito / regra | Processo afetado | Evidência relacionada | Critério de aceitação / fechamento | Estado atual |
|---|---|---|---|---|---|---|
| D01 — Analista independente e obrigatório | Aprovada no domínio | Analista não pode ser inferido de equipamento nem substituído por “Operador” | Cadastro, coleta, importação, diagnóstico e modelo | PR #4, auditoria D01–D04 | Toda observação elegível possui analista válido; ausência bloqueia análise; nenhum fallback semântico | **Parcial / não conforme no diagnóstico auditado** |
| D02 — Equipamento como metadado por padrão | Aprovada no domínio | Equipamento não substitui Analista | Coleta e análise | PR #4, auditoria D01–D04 e Lote 1 | Ausência de analista não é suprida pelo equipamento | **Regra documentada; reauditoria necessária** |
| D03 — Identidade persistente da peça | Aprovada no domínio | A mesma peça mantém identidade entre dias e analistas no desenho longitudinal | Cadastro, coleta, banco e adaptador | PR #4, T05/T15 e schema v5 | ID estável; vínculo preservado; legado não verificado não é promovido silenciosamente | **Implementação parcial documentada; integração e adaptador precisam de reauditoria** |
| D04 — Réplica explícita distinta de ordem | Aprovada no domínio | replicate identifica repetição dentro da célula; runOrder é ordem de execução | Coleta, importação e análise | PR #4, schema v5 e auditoria D01–D04 | Réplica explícita; duplicidade detectada; lacunas reportadas; não inferir réplica da ordem | **Coleta/persistência parcial; adaptador é lacuna reportada** |
| DEC-M01 — Mensurando antes da análise | **Aprovada em 2026-12-01** | Toda validação dimensional identifica o mensurando antes da análise | Definição da validação e gate de análise | PR #13, seções 2, 9 e 11 | Característica física inequívoca e definição controlada disponível antes da análise | **Requisito aprovado; mensurando concreto não identificado** |
| DEC-M02 — Um mensurando no AN-05 | **Aprovada em 2026-12-01** | AN-05 permanece restrito a um mensurando por validação | Escopo e coleta | PR #13, seções 2, 9 e 11 | Uma definição vinculada à validação AN-05 | **Regra aprovada; implementação não demonstrada** |
| DEC-M03 — Vínculo observação-versão | **Aprovada em 2026-12-01** | Cada observação preserva vínculo com a versão aplicável | Observação, persistência, exportação e relatório | PR #13, seções 4, 9 e 11.4 | Referência versionada por observação e exibida em exportações/relatórios | **Regra aprovada; implementação não demonstrada** |
| DEC-M04 — Imutabilidade semântica | **Aprovada em 2026-12-01** | Mudanças posteriores não alteram retroativamente o significado; devem ser versionadas e avaliadas | Gestão de versão e auditoria | PR #13, seções 4, 9 e 11.4 | Histórico preservado; revisão gera nova versão; comparabilidade avaliada | **Regra aprovada; implementação não demonstrada** |
| DEC-M05 — Múltiplos mensurandos como capacidade futura | **Aprovada em 2026-12-01** | Fora do escopo corrente; futura expansão exige vínculo individual por observação | Evolução do domínio | PR #13, seções 2, 4, 9 e 11.7 | AN-05 singular; expansão futura com vínculo inequívoco e versionado | **Regra aprovada; capacidade futura não autorizada para este estudo** |
| RF-MENS-01 — Identificação rastreável | **Aprovado no âmbito documental** | Definição controlada da característica medida é pré-condição para análise | Validação, coleta, análise e relatório | PR #13, seções 2–6 e 11 | Campos mínimos completos, fonte aplicável e aprovação registrada | **Documentado; não implementado/demonstrado** |
| C13-1 — Diferença estatística | Especificação documental; execução não realizada | Contrastes ajustados entre analistas observados, com plano e modelo apropriados | Plano estatístico e testes | PRs #7–#9 e matriz de aceitação | Plano congelado, modelo estimável, multiplicidade e desempenho inferencial avaliados | **Não executado; depende dos gates prévios** |
| C13-1 — Equivalência metrológica | Método proposto; margem não aprovada | TOST/IC somente com Δ_A justificada e aprovada previamente | Plano estatístico e decisão metrológica | PR #9, PR #10, PR #11 e PR #13 | Δ_A independente dos resultados e aprovada antes da confirmação | **Bloqueado: Δ_A não definido** |

## 3. Matriz dos gates do mensurando

| Gate | Evidência exigida | Documentos relacionados | Critério objetivo | Estado |
|---|---|---|---|---|
| G-M01 — Identidade física | Nome específico da característica, produto/componente e ponto/região/orientação | PR #12; PR #13, seção 11.1 | Grandeza identificável sem inferir a partir da unidade ou instrumento | **Pendente** |
| G-M02 — Método e sistema | Procedimento/revisão, condições, instrumento, resolução e calibração/verificação pertinente | PR #11, seção 4; PR #13, seção 11.2 | Método e sistema suficientemente definidos e adequados ao uso | **Pendente** |
| G-M03 — Especificação e fonte | Nominal/faixa/limites e fonte controlada, ou justificativa aprovada de não aplicabilidade | PR #10, seções 3–8; PR #11; PR #12; PR #13, seção 11.3 | Nenhum limite sintético tratado como tolerância real; valores aplicáveis têm fonte | **Pendente** |
| G-M04 — Uso, risco e decisão | Uso pretendido, população, consequência de erro e regra de decisão/tratamento da incerteza | PR #10, seção 6; PR #13, seção 11.3 | Diferença aceitável entre analistas relacionada à decisão sustentada | **Pendente** |
| G-M05 — Aprovação e congelamento | Ficha completa, revisada, aprovada, versionada e com anexos | PR #13, seções 9 e 11.4–11.5 | Responsáveis, aprovação, data e versão registrados antes da análise confirmatória | **Pendente** |
| G-M06 — Definição de Δ_A | Memória de derivação, justificativa de risco/uso, orçamento metrológico e aprovação | PR #10, seções 3–10; PR #11, seção 5; PR #13, seção 11.6 | Margem definida antes dos resultados e não escolhida para favorecer TOST | **Bloqueado até G-M01–G-M05** |

## 4. Matriz de aderência da implementação

| Elemento | Evidência atual | Lacuna não resolvida | Consequência |
|---|---|---|---|
| Identidade da peça | PR #4 descreve cadastro controlado, vínculo por ID e preservação de legado incompleto | Integração na branch principal e cobertura ponta a ponta no fluxo de análise | Não concluir prontidão integral de D03 |
| Integridade de coleta | PR #4 descreve analista, dia, peça e réplica obrigatórios na coleta corrente | Auditoria registra fallback indevido de Analista no diagnóstico | D01 não integralmente conforme |
| Ordem e réplica | Schema v5 separa réplica e ordem; ausência histórica não é imputada | Adaptador não demonstra uso correto da réplica e do fator Analista | Adaptador não prova o desenho AN-05 |
| Modelo estatístico | Documentação reconhece necessidade de modelo multi-analista e interações | Adaptador/motor não foram corrigidos e validados conforme modelo aprovado | C13 confirmatório bloqueado |
| Mensurando | RF-MENS-01 e ficha documental aprovados | Característica física concreta e persistência/versionamento não demonstrados | Não liberar análise confirmatória |
| Δ_A | Método de derivação documentado | Nenhum valor ou justificativa específica aprovada | Equivalência não pode ser declarada |
| C13 | Plano e critérios especificados em documentos próprios | Evidência confirmatória de cobertura, erro tipo I, poder, multiplicidade, singularidade e estimabilidade não demonstrada | Não declarar validação do método |

**Limite da PR #4:** a PR está aberta e Draft. Seus documentos e patches são evidência de trabalho em revisão, não de integração em main ou conformidade implantada. A própria auditoria registra pendências técnicas; CI do Lote 1 não equivale à aprovação do AN-05.

## 5. Catálogo de evidências e PRs

| PR | Conteúdo | Estado observado | Uso nesta matriz |
|---|---|---|---|
| #4 | Lote 1, T05/T15, schema v5 e auditoria D01–D04 | Aberta, Draft, não mesclada | Implementação parcial e lacunas |
| #10 | Método para estabelecer Δ_A | Aberta, Draft, não mesclada | Método proposto; margem numérica pendente |
| #11 | Ficha de caracterização do mensurando e Δ_A | Aberta, Draft, não mesclada | Campos técnicos não caracterizados |
| #12 | Auditoria de rastreabilidade T03 | Aberta, Draft, não mesclada | T03 sintético e sem característica física identificada |
| #13 | RF-MENS-01, DEC-M01 a DEC-M05 e ficha de coleta | Aberta, Draft, não mesclada | Decisões aprovadas e coleta de evidências |

Os estados foram conferidos nos metadados das PRs durante esta revisão; devem ser atualizados antes de qualquer decisão de merge ou liberação.

## 6. Regras de aceitação e bloqueio global

AN-05 somente poderá avançar para análise confirmatória quando:

1. D01–D04 estiverem demonstradas no fluxo completo de coleta, importação, diagnóstico e adaptador, com testes específicos.
2. O mensurando concreto estiver identificado e aprovado conforme RF-MENS-01 e G-M01 a G-M05.
3. Os registros preservarem identidade da peça, analista, dia, réplica e versão do mensurando sem imputação silenciosa.
4. Desenho e modelo estatístico forem coerentes, estimáveis e implementados no adaptador correto; conectividade ou convergência isoladas não bastam.
5. Δ_A estiver justificada e aprovada antes da análise confirmatória de equivalência.
6. C13 e critérios de aceitação forem executados e avaliados com evidência reprodutível.
7. PRs e documentos forem revisados e integrados conforme governança, sem tratar Draft como aprovação.

Não usar como fundamento de conclusão metrológica: unidade mm isolada; texto “Paquimetro” como identificação suficiente; LSL=9 e USL=11 sintéticos como especificação real; efeitos artificiais como estimativas experimentais; ausência de significância como prova de equivalência; convergência REML isolada como prova de validade; ou aprovação do RF-MENS-01 como autorização de código.

## 7. Próximas atividades recomendadas

| Ordem | Atividade | Saída | Condição para iniciar |
|---|---|---|---|
| 1 | Preencher e revisar ficha do mensurando | Evidências G-M01 a G-M05 e decisão registrada | Responsável técnico fornece dados e documentos reais |
| 2 | Reauditar D01–D04 após correções do diagnóstico/adaptador | Matriz de aderência e testes rastreáveis | Correções em branch de trabalho e autorização própria |
| 3 | Definir e aprovar Δ_A | Memória técnica de Δ_A | G-M01 a G-M05 concluídos |
| 4 | Congelar plano C13 e executar confirmação | Relatório de testes e critérios avaliados | Modelo, desenho, estimandos e Δ_A aprovados |
| 5 | Revisão integrada e decisão de merge | Registro de revisão e decisão explícita | Evidências e CI conferidas; autorização específica |

## 8. Limites e governança

- Esta matriz não altera DEC-M01 a DEC-M05.
- Não ratifica D05 ou decisão estatística pendente.
- Não define característica física, nominal, tolerância ou Δ_A.
- Não declara C13 executado, AN-05 validado ou sistema conforme.
- Não altera código, banco, dados ou motor estatístico.
- Não autoriza merge das PRs #4, #10, #11, #12 ou #13.
- Qualquer mudança de estado exige evidência nova, revisão documental e deliberação correspondente.

## 9. Referências internas

- PR #4 — auditoria D01–D04, implementação T05/T15 e schema v5.
- PR #10 — método de definição de Δ_A.
- PR #11 — ficha de caracterização do mensurando e Δ_A.
- PR #12 — auditoria de rastreabilidade do mensurando e dados sintéticos T03.
- PR #13 — RF-MENS-01, DEC-M01 a DEC-M05 e ficha de coleta.
