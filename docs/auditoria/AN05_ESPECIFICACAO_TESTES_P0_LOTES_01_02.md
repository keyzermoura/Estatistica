# AN-05 — especificação dos testes prioritários P0 (Lotes 1 e 2)

- **Data:** 2026-12-01
- **Estado:** especificação proposta; não executada; aguarda aprovação do plano E-017.
- **Rastreabilidade:** D01–D04, E-016, E-017 e E-018.
- **Restrição:** documento não autoriza alteração do código de produção nem aprova o modelo inferencial AN-05.

## 1. Objetivo

Converter os riscos críticos observados na auditoria de implementação em testes automatizados reproduzíveis. Os testes P0 devem falhar na implementação atual quando a falha correspondente estiver presente e, depois da correção, passar sem relaxar as regras de domínio.

Os P0 aqui especificados são testes de integridade/segurança do fluxo, não testes de aceitação metrológica dos componentes de variância.

## 2. Convenções de fixture

Usar fixtures pequenas e explícitas, sem dependência de datas do sistema, números aleatórios ou ordem incidental de objetos.

| Campo | Convenção |
|---|---|
| validationId | `VAL-P0-001` |
| days | `D1`, `D2` |
| analysts | `A1`, `A2` |
| equipment | `EQ1`, `EQ2` |
| parts | `P01`, `P02` |
| replicates | inteiros positivos explicitamente informados |
| value | valores numéricos fixos e determinísticos |
| runOrder | sequência explícita independente da réplica |

Toda fixture deve conter metadados mínimos para reproduzir a condição. Quando um campo for omitido, a omissão deve ser intencional e identificada no nome do caso.

## 3. P0-01 — Analista não pode ser inferido de Equipamento

**Rastreabilidade:** D01, D02; L1-RF-01/L1-RF-02; L1-CA-01/L1-CA-02; L1-T01/L1-T02.

### Fixture

| Linha | Dia | Peça | Analista | Equipamento | Réplica | Valor |
|---|---|---|---|---|---:|---:|
| 1 | D1 | P01 | vazio | EQ1 | 1 | 10.00 |
| 2 | D1 | P01 | vazio | EQ2 | 2 | 10.02 |
| 3 | D1 | P02 | A1 | EQ1 | 1 | 11.00 |
| 4 | D1 | P02 | A2 | EQ2 | 1 | 11.01 |

Criar também variante em que Analista contém somente espaços.

### Asserções obrigatórias

1. As linhas sem Analista válido são apontadas como incompletas/inválidas para análise multi-analista.
2. Nenhum nível de Analista é criado a partir de EQ1/EQ2, nem de rótulo genérico.
3. A incidência Peça×Analista não contabiliza as linhas inválidas como observações de um operador.
4. O Equipamento permanece preservado no próprio campo.
5. A mensagem identifica as linhas afetadas e o campo a corrigir.

### Regressão

Trocar EQ1 por EQ-OUTRO, mantendo Analista vazio. O resultado de validade e a incidência de Analista devem permanecer iguais. Isso prova que Equipamento não influencia a identidade de Analista.

## 4. P0-02 — Réplica ausente não pode virar 1

**Rastreabilidade:** D04; L1-RF-06; L1-CA-04; L1-T07.

### Fixture

Importar duas variantes de arquivo:
- Variante A: não possui coluna `Réplica`.
- Variante B: possui coluna `Réplica`, mas uma célula está vazia.

As demais colunas identificam validação, dia, peça, analista, equipamento e resultado.

### Asserções obrigatórias

1. A observação não recebe `replicate=1` silenciosamente.
2. O importador produz achado de integridade explícito associado à linha/campo.
3. A linha original e os demais valores importados são preservados para correção.
4. A análise que depende de réplica não é liberada enquanto o dado estiver pendente.
5. Arquivos com réplica explicitamente informada continuam importáveis.

### Regressão

Testar um arquivo legado sem a coluna e outro com valor explícito 1. O primeiro deve ser marcado incompleto; o segundo pode ser aceito, desde que os demais requisitos estejam satisfeitos.

## 5. P0-03 — Unicidade e domínio da réplica na célula

**Rastreabilidade:** D04; L1-RF-07/L1-RF-08; L1-CA-05/L1-CA-06; L1-T08/L1-T09.

### Fixtures

**Caso válido:** mesma célula (VAL-P0-001, P01, A1, D1) com réplicas 1 e 2.

**Duplicidade:** mesma célula com duas observações de réplica 1.

**Domínio inválido:** réplicas 0, -1, 1.5 e valor textual não numérico.

**Células diferentes:** P01/A1/D1/réplica 1 e P01/A2/D1/réplica 1.

### Asserções obrigatórias

1. O caso válido é aceito.
2. Duplicidade dentro da mesma célula é bloqueada ou encaminhada para correção com diagnóstico explícito.
3. Valores não inteiros positivos são rejeitados para AN-05.
4. Réplica 1 em células diferentes é aceita; a validação não usa unicidade global de réplica.
5. Nenhuma correção automática renumera ou elimina observações.

### Nota de chave

A célula é definida pelo protocolo do estudo. Na configuração-base D04, inclui validação × peça × analista × dia; qualquer fator adicional só integra a chave quando estiver declarado no protocolo. Não incluir Equipamento implicitamente enquanto D02 o tratar como metadado.

## 6. P0-04 — Bloquear caminho nested de multi-analista que mistura analistas como réplicas

**Rastreabilidade:** D01/D02/D04; achado crítico E-016; L2-RF-03/L2-RF-10; L2-CA-05/L2-CA-09; L2-T10.

### Fixture de caracterização

Um dia, duas peças, dois analistas e duas réplicas por combinação peça×analista. Introduzir deslocamentos fixos distintos entre A1 e A2, mantendo pequena variação entre réplicas dentro de cada analista.

| Peça | Analista | Réplica 1 | Réplica 2 |
|---|---|---:|---:|
| P01 | A1 | 10.00 | 10.02 |
| P01 | A2 | 10.40 | 10.42 |
| P02 | A1 | 11.00 | 11.02 |
| P02 | A2 | 11.40 | 11.42 |

O teste deve ser implementado em duas fases:

**Fase de caracterização da falha atual**
- Registrar que a implementação atual seleciona o caminho nested e agrega valores por dia+peça, sem separar Analista.
- Registrar que o desvio entre analistas é incorporado ao conjunto usado como repetição.
- Não transformar esse resultado em valor de referência aceitável.

**Fase de aceite após correção**
- O diagnóstico não pode declarar esse desenho elegível para o modelo de três níveis Dia>Peça>Réplica.
- O sistema deve bloquear esse adaptador ou encaminhar para modelo multi-fator explicitamente aprovado.
- A saída deve explicar que há múltiplos analistas por peça/dia e que o modelo disponível não representa essa estrutura.
- Não exigir um estimador alternativo até D05/C13 definirem o modelo e seus critérios.

## 7. P0-05 — Peça persistente entre dias deve conservar identidade

**Rastreabilidade:** D03; L1-RF-04/L1-RF-05; L1-CA-03; L1-T06; L2-RF-01/L2-RF-02; L2-CA-02; L2-T02.

### Fixture

| Dia | Peça | Analista | Réplica | Valor |
|---|---|---|---:|---:|
| D1 | P01 | A1 | 1 | 10.00 |
| D1 | P01 | A1 | 2 | 10.01 |
| D2 | P01 | A1 | 1 | 10.02 |
| D2 | P01 | A1 | 2 | 10.03 |
| D1 | P02 | A1 | 1 | 11.00 |
| D2 | P03 | A1 | 1 | 12.00 |

P01 é a mesma peça física nos dois dias. P02 e P03 são peças distintas.

### Asserções obrigatórias

1. P01 permanece uma única identidade em D1 e D2.
2. O diagnóstico classifica a estrutura como candidata a peça acompanhada entre dias, não como peças exclusivas por dia.
3. P02 e P03 permanecem IDs distintos.
4. O diagnóstico não conclui automaticamente que um modelo inferencial específico é estimável.
5. Não é permitido compor o identificador físico concatenando o dia.

## 8. P0-06 — Classificação física não equivale a elegibilidade estatística

**Rastreabilidade:** D03/D05 pendente; L2-RF-02/L2-RF-07/L2-RF-08; L2-CA-01 a L2-CA-03/L2-CA-07/L2-CA-11.

### Três fixtures

- **A — aninhamento físico:** P01/P02 somente em D1 e P03/P04 somente em D2.
- **B — peça repetida:** P01/P02 aparecem em D1 e D2.
- **Parcial:** P01 aparece em D1 e D2; P02 apenas em D1; P03 apenas em D2.

### Asserções obrigatórias

1. A estrutura A é classificada como candidata a Peça(Dia).
2. A estrutura B é classificada como candidata a peça acompanhada entre dias.
3. A estrutura parcial não é forçada para A ou B balanceado.
4. As três classificações são estruturais; nenhuma libera automaticamente o modelo estatístico.
5. Elegibilidade inferencial fica como pendente/não avaliada enquanto D05/C13 não estiverem fechados.

## 9. Execução e evidências exigidas quando autorizado

Para cada teste:
- nome determinístico e ID de rastreabilidade;
- fixture salva no repositório ou criada por helper versionado;
- resultado esperado explícito;
- teste negativo que falhe na implementação defeituosa;
- teste positivo após correção;
- evidência de execução Vitest com resumo de arquivos/testes;
- Typecheck e Build em CI;
- referência ao commit exato;
- confirmação de que dados legados e métodos fora de AN-05 não sofreram regressão.

Não basta alterar o teste para aceitar o comportamento atual. Testes de caracterização da falha devem ser separados dos testes finais de aceite.

## 10. Ordem sugerida de implementação após autorização

1. P0-01 e P0-02: validação Analista e Réplica na importação/coleta.
2. P0-03: domínio e unicidade contextual de Réplica.
3. P0-05: identidade persistente da Peça.
4. P0-04 e P0-06: diagnóstico estrutural e bloqueio de adaptador inadequado.
5. Regressão dos métodos não-AN05.

A ordem é técnica; não significa que os critérios estejam aprovados.

## 11. Gate

Este documento está **proposto e não executado**. Antes de iniciar implementação, é necessária aprovação explícita do plano E-017 e desta especificação P0. D05/C13 continuam sendo gates separados para qualquer liberação do cálculo multi-analista.

**Não realizado:** nenhuma alteração de produção, nenhuma execução dos testes descritos, nenhuma migração ou modificação de registros históricos.
