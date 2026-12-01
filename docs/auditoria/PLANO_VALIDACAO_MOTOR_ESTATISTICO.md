# Plano de Validação do Motor Estatístico — ValidaMétodo

- **Versão:** 0.1
- **Data de elaboração:** 2026-12-01
- **Escopo inicial:** AN-05 (modelo dimensional aninhado por dia) e AN-01 (ANOVA com variância residual nula)
- **Estado:** especificado; testes ainda não executados
- **Regra de governança:** esta documentação não autoriza nem realiza alteração do código de produção.

## 1. Objetivo e princípios

Definir testes reproduzíveis para verificar dois riscos estatísticos identificados por inspeção estática. Cada teste deve ser executado contra um commit identificado e produzir evidência verificável.

Princípios:
1. Fixar dados e resultados esperados antes da execução.
2. Separar resultado matemático de referência de resultado efetivamente produzido pelo sistema.
3. Registrar comandos, ambiente, branch, commit e saída integral relevante.
4. Não declarar aprovação sem evidência.
5. Não alterar o motor durante a rodada de caracterização. Correções, se necessárias, serão propostas em etapa separada.
6. Um reteste após mudança de código recebe nova entrada no registro e novo commit de referência.

## 2. Estados oficiais

| Estado | Significado |
|---|---|
| Especificado | Caso e critério definidos, ainda sem execução |
| Aguardando execução | Pronto para ser executado no ambiente definido |
| Executado — aprovado | Execução concluída e todos os critérios atendidos |
| Executado — reprovado | Execução concluída e pelo menos um critério não atendido |
| Bloqueado | Não foi possível executar por dependência, ambiente ou pré-condição |
| Não aplicável | Justificativa documentada para não executar |

## 3. Identificação da versão examinada

A inspeção estática que motivou este plano consultou:
- `src/stats/designStructure.ts` — blob SHA `347a77a51880bbd306465baf1efafc74e37d167e`.
- `src/stats/anova.ts` — blob SHA `1b49517d12c4b97d3fb7c8a6e525358981ce615f`.
- `src/stats/parameters/dimensional.ts`.
- `src/stats/nested.ts`.
- `src/stats/__tests__/nested-dimensional.test.ts`.

**Atenção:** os SHAs acima identificam os blobs consultados, não necessariamente um único commit do repositório. Antes da execução, registrar o SHA do commit e confirmar que todos os arquivos correspondem à mesma revisão.

## 4. AN-05 — Separação entre analista e repetibilidade no modelo dimensional aninhado por dia

### 4.1 Hipótese sob teste

O fluxo `dimensionalNestedDayStudy` pode agrupar observações por dia e peça sem preservar a separação por analista. Nesse cenário, diferenças sistemáticas entre analistas podem compor o resíduo e ser interpretadas como repetibilidade.

A hipótese será considerada confirmada numericamente somente após execução com dados controlados. A inspeção estática prévia identificou o caminho de risco, mas não quantificou sua consequência no resultado.

### AN05-T01 — Diagnóstico da estrutura experimental

**Objetivo:** verificar se o diagnóstico identifica que cada peça pertence a um único dia, mas é medida por vários analistas.

**Dados:**
- 2 dias;
- 4 peças exclusivas por dia (8 peças no total);
- 3 analistas medindo cada peça;
- 2 repetições por analista;
- 48 medições válidas;
- identificadores de analista, dia e peça preenchidos em todas as observações.

**Procedimento:**
1. Construir as 48 observações com IDs únicos.
2. Executar `diagnoseDesignStructure`.
3. Capturar `classification`, `partCoverage`, `partAnalystIncidence`, `suggestedModel`, `warnings`, `canRunNestedAnova` e `canRunMixedAnova`.
4. Verificar se a classificação e a recomendação consideram a multiplicidade de analistas por peça.

**Resultado esperado:**
- cada peça deve ser reconhecida como pertencente a exatamente um dia;
- cada peça deve apresentar três analistas;
- o diagnóstico não deve tratar as seis observações da peça como seis réplicas independentes de repetibilidade;
- deve encaminhar a estrutura a um modelo que represente o analista ou bloquear o modelo simples incompatível.

**Aceitação:** o diagnóstico explicita a estrutura multi-analista e impede recomendação silenciosa de modelo que confunda analista com repetibilidade.

### AN05-T02 — Inspeção do adaptador dimensional

**Objetivo:** determinar se o adaptador preserva o fator analista ao construir os dados do modelo.

**Arquivos-alvo:** `src/stats/parameters/dimensional.ts`, `src/stats/nested.ts` e `src/stats/designStructure.ts`.

**Procedimento:**
1. Rastrear a entrada do estudo dimensional configurado como `nested_day`.
2. Capturar a estrutura efetivamente enviada ao modelo aninhado.
3. Verificar se cada observação mantém sua identidade de analista.
4. Comparar o agrupamento utilizado pelo modelo com o agrupamento por dia, peça e analista.
5. Verificar se o fluxo bloqueia ou encaminha desenhos com mais de um analista por peça.

**Aceitação:** o analista é modelado separadamente ou a execução do modelo simples é impedida com justificativa clara. Não é aceitável absorver diferenças de analista no resíduo e rotulá-las como repetibilidade.

### AN05-T03 — Dados sintéticos com efeitos conhecidos

**Objetivo:** quantificar a diferença entre a dispersão de observações agrupadas e a repetibilidade dentro de analista.

**Modelo gerador:**

```
Y(d,p,a,r) = mu + D(d) + P(p dentro de d) + A(a) + e(d,p,a,r)
```

Para a comparação dentro de uma mesma peça, os efeitos de dia e peça são constantes e se cancelam.

**Efeitos controlados:**
- analista 1: -0,04 mm;
- analista 2: 0,00 mm;
- analista 3: +0,04 mm;
- repetição 1: -0,01 mm;
- repetição 2: +0,01 mm.

Cada analista realiza duas repetições em cada peça.

**Referências matemáticas para uma peça:**
- seis desvios agrupados: -0,05; -0,03; -0,01; +0,01; +0,03; +0,05 mm;
- variância amostral agrupada: 0,0014 mm²;
- soma de quadrados residual dentro dos pares de analista: 0,0006 mm²;
- graus de liberdade residuais dentro de analista: 3;
- quadrado médio residual dentro de analista: 0,0002 mm².

Esses números são referências derivadas do conjunto sintético definido, não resultados do ValidaMétodo.

**Procedimento:**
1. Gerar os dados determinísticos completos para 2 dias, 8 peças, 3 analistas por peça e 2 repetições por analista.
2. Executar o fluxo sob avaliação.
3. Extrair componentes de variância e graus de liberdade.
4. Calcular independentemente a dispersão agrupada e a dispersão intra-analista.
5. Registrar as diferenças.

**Aceitação:** o componente identificado como repetibilidade deve refletir a variação intra-analista; o efeito sistemático entre analistas deve permanecer identificável e não ser incorporado silenciosamente à repetibilidade.

### AN05-T04 — Controle positivo de compatibilidade

**Objetivo:** garantir que o tratamento de AN-05 não bloqueie o caso simples que satisfaz as premissas do modelo.

**Dados:** 2 dias; peças exclusivas por dia; 1 analista por peça; 3 repetições por peça; número de peças por dia balanceado.

**Procedimento:** executar diagnóstico e fluxo aninhado com os dados de controle.

**Aceitação:** o fluxo aceita o desenho compatível, calcula os resultados previstos e mantém as advertências apropriadas. A execução não deve ser bloqueada apenas por existir mais de um dia.

## 5. AN-01 — ANOVA de um fator com variância residual nula

### 5.1 Hipótese sob teste

Em `anovaOneWay`, a implementação define F como nulo quando `msWithin` não é maior que zero. Para grupos constantes com médias diferentes, isso pode omitir uma condição degenerada importante: a variância residual observada é zero, enquanto a diferença entre grupos é positiva.

A resposta estatística deve distinguir:
- erro residual positivo: teste F convencional;
- erro residual zero e efeito entre grupos positivo: F limite infinito, com p-valor limite zero sob interpretação matemática idealizada, acompanhado de advertência sobre degeneração;
- erro residual zero e efeito entre grupos zero: razão 0/0 indeterminada, sem inferência convencional.

### AN01-T01 — Grupos constantes com médias diferentes

**Entrada:**
```typescript
const groups = [
  { name: 'Grupo A', values: [10, 10, 10] },
  { name: 'Grupo B', values: [12, 12, 12] },
];
```

**Referência matemática:**
- média A = 10;
- média B = 12;
- SQ entre grupos = 6;
- GL entre grupos = 1;
- QM entre grupos = 6;
- SQ dentro dos grupos = 0;
- GL residual = 4;
- QM residual = 0;
- F limite = +infinito;
- p-valor limite = 0.

**Procedimento:** executar `anovaOneWay`; capturar tabela ANOVA, F, p, interpretação e advertências.

**Aceitação:** o sistema identifica explicitamente variância residual nula com diferença entre grupos; não comunica simplesmente que o teste não pôde ser calculado sem explicar a degeneração. A representação numérica deve ser coerente e documentada, sem serialização ambígua de infinito.

### AN01-T02 — Grupos constantes com médias iguais

**Entrada:**
```typescript
const groups = [
  { name: 'Grupo A', values: [10, 10, 10] },
  { name: 'Grupo B', values: [10, 10, 10] },
];
```

**Referência matemática:**
- SQ entre grupos = 0;
- SQ residual = 0;
- QM entre grupos = 0;
- QM residual = 0;
- F é indeterminado (0/0).

**Aceitação:** o sistema informa ausência total de variação observada e impossibilidade de inferência convencional; não apresenta p=1 como prova de igualdade ou equivalência.

### AN01-T03 — Controle positivo com variância residual positiva

**Entrada:**
```typescript
const groups = [
  { name: 'Grupo A', values: [9, 10, 11] },
  { name: 'Grupo B', values: [11, 12, 13] },
];
```

**Referência matemática:**
- média A = 10;
- média B = 12;
- SQ entre grupos = 6;
- SQ residual = 4;
- GL entre grupos = 1;
- GL residual = 4;
- QM entre grupos = 6;
- QM residual = 1;
- F = 6.

**Aceitação:** F = 6, com p-valor coerente com a distribuição F(1,4), tolerância numérica definida no teste e interpretação consistente com alpha = 0,05.

### AN01-T04 — Variância residual positiva muito pequena

**Objetivo:** verificar estabilidade numérica quando a variância residual é positiva, mas muito pequena.

**Procedimento:**
1. Criar uma sequência de conjuntos de dados com dispersão intragrupo progressivamente menor.
2. Garantir que a variância residual seja positiva em aritmética de ponto flutuante.
3. Comparar F e p com cálculo independente em precisão adequada.
4. Verificar se o sistema distingue variância positiva pequena de variância exatamente nula.

**Aceitação:** resultados finitos quando matematicamente finitos, sem classificação indevida de variância positiva como zero. A tolerância será fixada antes da execução e registrada.

## 6. Critérios gerais de execução e aprovação

- Registrar branch, SHA do commit, data/hora, versão do runtime, comando e ambiente.
- Salvar entrada completa e saída relevante.
- Comparar resultados com cálculo independente.
- Definir tolerâncias antes de observar o resultado.
- Não substituir resultados ausentes por valores presumidos.
- Registrar falhas e bloqueios sem alterar retroativamente o histórico.
- Toda correção posterior exige novo teste e referência ao novo commit.

## 7. Dependências para execução

Antes da execução, confirmar:
1. ambiente de desenvolvimento e dependências instaladas;
2. comando de testes configurado no projeto;
3. disponibilidade de harness para os módulos estatísticos;
4. commit exato a ser testado;
5. forma de guardar logs e dados sintéticos sem incluir dados laboratoriais reais.

## 8. Referências de código

- `src/stats/designStructure.ts`
- `src/stats/parameters/dimensional.ts`
- `src/stats/nested.ts`
- `src/stats/__tests__/nested-dimensional.test.ts`
- `src/stats/anova.ts`

Este plano não afirma que os testes foram executados e não constitui homologação do motor estatístico.


## Referência teórica AN-05

A fundamentação metrológica, o modelo misto hierárquico-cruzado, as componentes de variância, os métodos de estimação, graus de liberdade, intervalos de confiança, regras de diagnóstico e critérios de validação da correção AN-05 estão consolidados em [ESPECIFICACAO_TEORICA_CORRECAO_AN05.md](./ESPECIFICACAO_TEORICA_CORRECAO_AN05.md). Este documento é uma especificação teórica; não registra correção implementada nem altera o estado dos testes.
