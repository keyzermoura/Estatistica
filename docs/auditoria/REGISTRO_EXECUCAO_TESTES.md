# Registro de Execução dos Testes — ValidaMétodo

- **Versão:** 0.2
- **Data de abertura:** 2026-12-01
- **Plano relacionado:** [PLANO_VALIDACAO_MOTOR_ESTATISTICO.md](./PLANO_VALIDACAO_MOTOR_ESTATISTICO.md)
- **Estado geral:** suíte existente executada pela CI com sucesso; casos específicos AN05-T01 e AN05-T03 ainda não executados.

## 1. Regras de registro

Este documento é histórico cumulativo. Não apagar nem reescrever resultados de execuções anteriores para refletir retestes. Cada nova execução deve ser acrescentada como nova entrada, com seu próprio commit e evidências.

Estados permitidos:
- **Especificado**
- **Aguardando execução**
- **Executado — aprovado**
- **Executado — reprovado**
- **Bloqueado**
- **Não aplicável**

Um caso somente poderá ser marcado como aprovado ou reprovado após execução real. Inspeção estática, cálculo manual e expectativa teórica não são resultados de execução do software.

## 2. Sumário dos casos

| ID | Achado | Caso | Estado | Resultado observado |
|---|---|---|---|---|
| AN05-T01 | AN-05 | Diagnóstico da estrutura experimental | Aguardando execução | Não executado isoladamente; revisão estática preliminar registrada em E-002 |
| AN05-T02 | AN-05 | Inspeção do adaptador dimensional | Aguardando execução | Revisão estática preliminar registrada em E-002; sem teste dinâmico |
| AN05-T03 | AN-05 | Dados sintéticos com efeitos conhecidos | Aguardando execução | Não executado |
| AN05-T04 | AN-05 | Controle positivo de compatibilidade | Especificado | Ainda não executado |
| AN01-T01 | AN-01 | Variância residual zero e médias diferentes | Especificado | Ainda não executado |
| AN01-T02 | AN-01 | Variância residual zero e médias iguais | Especificado | Ainda não executado |
| AN01-T03 | AN-01 | Controle com variância residual positiva | Especificado | Ainda não executado |
| AN01-T04 | AN-01 | Variância residual positiva muito pequena | Especificado | Ainda não executado |

## 3. Registro de execução

### Execução E-000 — Abertura do registro

- **Data:** 2026-12-01
- **Tipo:** preparação documental
- **Branch:** não aplicável
- **Commit testado:** nenhum
- **Comandos executados:** nenhum comando de teste
- **Casos executados:** nenhum
- **Resultado:** documentação inicial criada; testes permanecem não executados.
- **Conclusão:** não há aprovação nem reprovação de software nesta entrada.
- **Evidência:** arquivos de plano, dados sintéticos e este registro no repositório.

### Execução E-001 — CI de referência da suíte existente

- **Data/hora:** 2026-12-01, início às 12:17:31 UTC
- **Tipo:** execução automatizada de referência (GitHub Actions)
- **Branch:** `main`
- **Commit SHA:** `5ee98666b3077003f1808466923a8500ba9de738`
- **Workflow:** `CI`, execução nº 10, run ID `46644668157`
- **Ambiente:** Ubuntu; Node.js `20.20.2`; npm `10.8.2`
- **Comandos executados:** `npm ci`; `npx tsc -b`; `npx vitest run`; `npm run build`
- **Resultado bruto:** instalação concluída; TypeScript concluído; Vitest reportou 34 arquivos de teste aprovados e 314 testes aprovados; build Vite concluído.
- **Resultado obtido:** todos os passos do job `build-and-test` concluídos com `success`.
- **Estado final:** Executado — aprovado (somente para a suíte existente e para os comandos desta CI).
- **Evidência:** [GitHub Actions — execução 46644668157](https://github.com/keyzermoura/Estatistica/actions/runs/46644668157); [commit testado](https://github.com/keyzermoura/Estatistica/commit/5ee98666b3077003f1808466923a8500ba9de738).
- **Limite de interpretação:** esta CI não contém os casos específicos AN05-T01 e AN05-T03 definidos no plano. A aprovação da suíte existente não aprova esses casos nem invalida AN-05.
- **Observações de ambiente:** `npm ci` reportou uma vulnerabilidade crítica no conjunto de dependências e aviso `EBADENGINE` para `nanoid@6.0.2` (requer Node ^22, enquanto a CI usa Node 20). Durante um teste de perfil dimensional houve mensagem de erro de persistência IndexedDB em ambiente sem `indexedDB`, embora o teste e o job tenham terminado com sucesso. O build também emitiu aviso de chunk JavaScript acima de 900 kB. Esses avisos não foram investigados nesta rodada.

### Execução E-002 — Revisão estática direcionada AN-05

- **Data:** 2026-12-01
- **Tipo:** inspeção estática de código; não é execução de teste automatizado
- **Branch/commit de referência:** `main` / `5ee98666b3077003f1808466923a8500ba9de738`
- **Arquivos e blobs examinados:**
  - `src/stats/designStructure.ts` — `347a77a51880bbd306465baf1efafc74e37d167e`
  - `src/stats/parameters/dimensional.ts` — `bf13f9097498231e568970d02199309826e02d51`
  - `src/stats/__tests__/nested-dimensional.test.ts` — `c59f11a53adb9e47eadd8253357b87c013e1164c`
- **Observações verificadas:**
  1. O diagnóstico identifica o aninhamento Dia > Peça por exclusividade de dia, mas o ramo que classifica esse caso não exige exclusividade de analista por peça nem altera a recomendação em função de múltiplos analistas.
  2. O diagnóstico disponibiliza analistas em `partCoverage` e `partAnalystIncidence`, mas sua recomendação para esse ramo continua sendo ANOVA aninhada Dia > Peça > Réplica, descrevendo repetibilidade como variação intra-peça.
  3. O adaptador `dimensionalNestedDayStudy` constrói cada vetor de peça filtrando por dia e peça, sem separar por analista, e envia esses valores como réplicas ao `gageRRNested`.
  4. O teste existente `nested-dimensional.test.ts` caracteriza o desenho aninhado com um único analista (`Op-1`) na função geradora examinada; não cobre a estrutura multi-analista de AN05-T01/T03.
- **Conclusão estática:** o caminho de risco descrito em AN-05 permanece plausível e está localizado no código. A revisão não quantifica o efeito nos componentes de variância e não substitui AN05-T01/T03.
- **Estado dos casos:** AN05-T01 e AN05-T03 continuam não executados. Não declarar aprovação/reprovação dinâmica com base nesta inspeção.
- **Evidência:** blobs e linhas consultados no commit acima; plano de validação AN-05.

## 4. Modelo obrigatório para novas execuções

Copiar este bloco para cada rodada:

### Execução E-NNN — [descrição]

- **Data/hora e fuso:**
- **Executor:**
- **Branch:**
- **Commit SHA:**
- **Versão do Node/runtime:**
- **Sistema operacional:**
- **Comando executado:**
- **Arquivos de teste:**
- **IDs dos casos:**
- **Dados de entrada / identificador do conjunto:**
- **Resultado bruto / log:**
- **Resultado esperado:**
- **Resultado obtido:**
- **Diferença / tolerância aplicada:**
- **Evidência (caminho ou URL):**
- **Estado final:**
- **Conclusão técnica:**
- **Defeito aberto / referência:**
- **Reteste relacionado:**

## 5. Registro de desvios e defeitos

| ID | Caso relacionado | Descrição | Severidade | Evidência | Situação |
|---|---|---|---|---|---|
| A preencher | A preencher | A preencher | A definir | A anexar | Não aberto |

## 6. Integridade e rastreabilidade

- Não alterar uma entrada histórica após sua publicação; registrar correções em adendo.
- Todo resultado deve apontar para um commit imutável.
- Se o commit testado mudar, iniciar nova execução.
- Evidências devem ser identificadas por caso e execução, por exemplo: `E-003/AN05-T01`.
- Não armazenar dados laboratoriais identificáveis ou confidenciais neste repositório sem autorização e avaliação de segurança.
