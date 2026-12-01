# Dados Sintéticos de Referência — AN-05 e AN-01

- **Versão:** 0.1
- **Data:** 2026-12-01
- **Uso:** exclusivamente validação técnica do motor estatístico.
- **Situação:** especificações e referências calculadas; nenhum resultado do software foi produzido.

## 1. AN-05 — Estrutura do conjunto multi-analista

### 1.1 Delineamento

| Fator | Níveis |
|---|---:|
| Dia | 2 |
| Peças por dia | 4 |
| Peças totais | 8 |
| Analistas por peça | 3 |
| Repetições por analista | 2 |
| Total | 48 observações |

Identificadores:
- Dia 1: peças P01 a P04.
- Dia 2: peças P05 a P08.
- Analistas: A1, A2 e A3.
- Repetições: R1 e R2.

Todas as peças são exclusivas de um único dia; cada peça é medida pelos três analistas; cada combinação peça-analista tem duas observações.

### 1.2 Regra determinística de geração

Para cada observação:

```
valor = mu + efeito_dia + efeito_peca + efeito_analista + efeito_repeticao
```

Efeitos de analista:
| Analista | Efeito |
|---|---:|
| A1 | -0,04 mm |
| A2 | 0,00 mm |
| A3 | +0,04 mm |

Efeitos de repetição:
| Repetição | Efeito |
|---|---:|
| R1 | -0,01 mm |
| R2 | +0,01 mm |

Os efeitos de dia e peça podem ser definidos como valores determinísticos adicionais. Para validar as comparações dentro de cada peça, devem ser constantes entre os analistas e repetições dessa peça.

### 1.3 Referências numéricas por peça

Após remover o valor central comum à peça:
- observações: -0,05; -0,03; -0,01; +0,01; +0,03; +0,05 mm;
- média: 0 mm;
- soma dos quadrados total: 0,007 mm²;
- variância amostral agrupada: 0,007 / 5 = 0,0014 mm².

Dentro de cada analista:
- duas observações: efeito do analista - 0,01 e efeito do analista + 0,01;
- soma dos quadrados residual total dos três pares: 0,0006 mm²;
- graus de liberdade residuais: 3;
- quadrado médio residual: 0,0006 / 3 = 0,0002 mm².

**Interpretação:** a dispersão agrupada inclui tanto diferenças sistemáticas entre analistas quanto erro de repetição. Portanto, não pode ser interpretada como repetibilidade pura.

### 1.4 Formato de dados recomendado

| measurement_id | day | partId | analyst | replicate | value |
|---|---|---|---|---:|---:|
| M001 | Dia 1 | P01 | A1 | 1 | gerado pela regra |
| M002 | Dia 1 | P01 | A1 | 2 | gerado pela regra |
| M003 | Dia 1 | P01 | A2 | 1 | gerado pela regra |
| M004 | Dia 1 | P01 | A2 | 2 | gerado pela regra |
| M005 | Dia 1 | P01 | A3 | 1 | gerado pela regra |
| M006 | Dia 1 | P01 | A3 | 2 | gerado pela regra |

Aplicar o mesmo padrão a P02–P08, respeitando o dia de cada peça. Os valores absolutos devem incluir os efeitos fixos de dia e peça definidos no gerador, além dos efeitos de analista e repetição.

## 2. AN-01 — Conjuntos de dados da ANOVA

### AN01-T01 — Grupos constantes com médias diferentes

```typescript
const groups = [
  { name: 'Grupo A', values: [10, 10, 10] },
  { name: 'Grupo B', values: [12, 12, 12] },
];
```

Referência:
- média geral = 11;
- SQ entre grupos = 6;
- GL entre = 1;
- QM entre = 6;
- SQ residual = 0;
- GL residual = 4;
- QM residual = 0;
- F limite = +infinito;
- p limite = 0, com advertência de degeneração.

### AN01-T02 — Grupos constantes com médias iguais

```typescript
const groups = [
  { name: 'Grupo A', values: [10, 10, 10] },
  { name: 'Grupo B', values: [10, 10, 10] },
];
```

Referência:
- SQ entre = 0;
- SQ residual = 0;
- QM entre = 0;
- QM residual = 0;
- F = 0/0, indeterminado;
- inferência convencional não disponível.

### AN01-T03 — Controle positivo

```typescript
const groups = [
  { name: 'Grupo A', values: [9, 10, 11] },
  { name: 'Grupo B', values: [11, 12, 13] },
];
```

Referência:
- médias = 10 e 12;
- SQ entre = 6;
- SQ residual = 4;
- GL entre = 1;
- GL residual = 4;
- QM entre = 6;
- QM residual = 1;
- F = 6;
- p = P(F(1,4) >= 6), a ser conferido por cálculo independente.

### AN01-T04 — Variância residual positiva muito pequena

Criar casos parametrizados com ruído positivo decrescente. A rotina geradora deve assegurar que os valores não se tornem idênticos por arredondamento antes da chamada ao motor.

Registrar:
- amplitude do ruído;
- variância residual efetivamente calculada;
- F e p;
- precisão numérica;
- divergência em relação à referência independente.

A tolerância deve ser estabelecida antes da execução.

## 3. Reprodutibilidade

Cada conjunto de dados deve ser:
- determinístico;
- versionado junto à especificação ou gerado por função com parâmetros fixos;
- identificado por nome e hash quando salvo como arquivo;
- independente de dados reais de laboratório.
