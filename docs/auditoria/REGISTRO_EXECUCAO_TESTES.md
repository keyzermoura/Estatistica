# Registro de Execução dos Testes — ValidaMétodo

- **Versão:** 0.1
- **Data de abertura:** 2026-12-01
- **Plano relacionado:** [PLANO_VALIDACAO_MOTOR_ESTATISTICO.md](./PLANO_VALIDACAO_MOTOR_ESTATISTICO.md)
- **Estado geral:** testes especificados; nenhuma execução registrada nesta versão.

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

| ID | Achado | Caso | Estado inicial | Resultado observado |
|---|---|---|---|---|
| AN05-T01 | AN-05 | Diagnóstico da estrutura experimental | Especificado | Ainda não executado |
| AN05-T02 | AN-05 | Inspeção do adaptador dimensional | Especificado | Ainda não executado |
| AN05-T03 | AN-05 | Dados sintéticos com efeitos conhecidos | Especificado | Ainda não executado |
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
- Evidências devem ser identificadas por caso e execução, por exemplo: `E-001/AN05-T01`.
- Não armazenar dados laboratoriais identificáveis ou confidenciais neste repositório sem autorização e avaliação de segurança.
