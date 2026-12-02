# AN-05 — proposta de requisito para caracterização rastreável do mensurando

- **Natureza:** proposta técnica para deliberação; não aprovada.
- **Origem:** auditoria de rastreabilidade registrada no PR #12.
- **Escopo:** identificar o requisito documental e de sistema necessário para que um estudo dimensional declare inequivocamente o que foi medido.
- **Limite:** não seleciona a característica física do AN-05, não define tolerância ou Δ_A e não altera o código.

## 1. Problema demonstrado

O teste AN05-T03 contém valores em mm e o texto “Paquimetro”, mas não identifica a característica física, o local de medição, o nominal, a faixa, a tolerância ou a fonte técnica. O PR #4 fortalece a integridade dos fatores experimentais (Analista, Dia, Peça e Réplica) e a identidade controlada das peças, mas não demonstra um cadastro de mensurando associado à validação.

Logo, o sistema pode assegurar que uma observação possui analista, dia, peça e réplica sem assegurar que seja possível interpretar inequivocamente qual grandeza foi medida e segundo qual especificação.

## 2. Requisito funcional proposto

**RF-MENS-01 — Identificação do mensurando:** toda validação dimensional deve possuir ao menos uma definição controlada de característica medida antes de sua coleta ser considerada pronta para análise.

A definição deve permitir responder, sem inferência:
- O que está sendo medido?
- Em qual produto, componente, região ou ponto?
- Em qual unidade?
- Qual método/procedimento e instrumento são aplicáveis?
- Qual documento técnico estabelece nominal, faixa e limites, quando existentes?
- Qual versão dessa definição se aplicava às observações?

Para o estudo AN-05 atual, recomenda-se uma única característica por validação, salvo decisão explícita de ampliar o escopo. A arquitetura futura pode permitir múltiplas características por validação, desde que cada resultado esteja inequivocamente vinculado ao mensurando correspondente.

## 3. Conteúdo mínimo da ficha do mensurando

| Campo | Obrigatoriedade proposta | Regra |
|---|---|---|
| Código/ID do mensurando | Obrigatório | Identificador estável dentro da validação |
| Nome da característica | Obrigatório | Denominação física inequívoca; não aceitar somente “dimensional” ou “Y” |
| Produto/componente | Obrigatório | Identificar o objeto/parte avaliado |
| Região/ponto/orientação | Obrigatório quando aplicável | Descrever como localizar e orientar a medição |
| Unidade | Obrigatório | Unidade coerente com valores e limites |
| Método/procedimento | Obrigatório | Identificar documento e revisão ou procedimento controlado |
| Instrumento/tipo e resolução | Obrigatório para o protocolo de medição | Identificação suficiente para avaliar capacidade e adequação |
| Valor nominal | Condicional | Registrar quando definido pela especificação |
| Limite inferior/superior | Condicional | Registrar somente quando houver fonte aplicável; não inventar limites |
| Fonte da especificação | Obrigatório quando houver nominal/limites | Norma, desenho, contrato, especificação ou documento controlado, com revisão |
| Regra de decisão | Obrigatório quando houver declaração de conformidade | Definir tratamento da incerteza e risco de decisão |
| Uso pretendido | Obrigatório | Descrever a decisão que o resultado sustenta |
| Estado e aprovação | Obrigatório | Rascunho, aprovado, obsoleto; responsável e data de aprovação |

Campos condicionais não devem ser preenchidos com valores fictícios para satisfazer validação de formulário. Quando não houver limite de especificação, registrar explicitamente “não aplicável/não estabelecido”, com justificativa e aprovação técnica.

## 4. Vínculo com dados e imutabilidade

Proposta de regra de domínio:

1. A definição do mensurando deve estar vinculada à validação e possuir versão identificável.
2. Cada observação deve referenciar a definição/versão de mensurando aplicável.
3. Alteração de nome, unidade, método, ponto de medição ou especificação após início da coleta deve gerar nova versão ou revisão controlada; não reescrever silenciosamente o significado de dados já coletados.
4. Uma mudança que afete comparabilidade deve exigir avaliação documentada sobre separar séries, invalidar observações ou justificar a continuidade.
5. Exportações e relatórios devem apresentar o identificador/nome do mensurando, unidade e fonte/revisão aplicável.
6. Valores de especificação devem ser distintos de limites de controle estatístico e de parâmetros artificiais usados em dados sintéticos.
7. A validação não deve ser liberada para análise confirmatória quando a identificação física do mensurando estiver ausente ou ambígua.

## 5. Separação de conceitos

| Conceito | Significado | Não confundir com |
|---|---|---|
| Mensurando | Grandeza específica a ser medida | Método, instrumento ou nome genérico “Y” |
| Unidade | Unidade de expressão do resultado | Identificação da característica |
| Valor nominal | Valor de referência definido pela especificação | Média observada |
| Limites de especificação | Critérios externos aplicáveis ao produto/processo | LSL/USL fictícios de teste ou limites de controle |
| Resolução | Menor incremento indicado pelo sistema de medição | Exatidão ou incerteza |
| Repetibilidade | Variação sob condições de repetibilidade | Diferença entre analistas |
| Margem Δ_A | Limite de diferença entre analistas considerado metrologicamente aceitável | Tolerância total do produto, sem derivação |

## 6. Critérios de aceitação propostos

- [ ] O mensurando tem nome físico inequívoco.
- [ ] Produto/componente e ponto de medição estão identificados.
- [ ] Unidade é compatível com os valores registrados.
- [ ] Método/procedimento e revisão estão identificados.
- [ ] Instrumento e resolução estão documentados.
- [ ] Nominal e limites são rastreáveis à fonte controlada, ou sua ausência está justificada.
- [ ] Uso pretendido e regra de decisão estão descritos.
- [ ] A definição foi aprovada antes da análise confirmatória.
- [ ] As observações e relatórios preservam o vínculo com a versão aplicável.
- [ ] A margem Δ_A, se necessária, possui derivação e aprovação próprias; não é inferida dos dados do ensaio.

## 7. Aplicação ao AN-05 atual

Estado constatado:
- característica física: não identificada;
- produto/componente: não identificado;
- ponto/região de medição: não identificado;
- unidade do cenário sintético: mm;
- instrumento no teste: texto genérico “Paquimetro”, sem identificação ou resolução;
- LSL/USL do teste: 9 e 11, sem fonte técnica; tratar exclusivamente como parâmetros sintéticos;
- nominal/faixa/tolerância reais: não documentados no teste;
- Δ_A: não definido.

Portanto, os campos acima não podem ser preenchidos por inferência. A seleção da característica e a indicação da fonte técnica são decisões do responsável técnico pelo estudo.

## 8. Gates e responsabilidades

| Gate | Evidência exigida | Responsável pela decisão | Estado |
|---|---|---|---|
| G-M01 | Característica física e objeto/componente identificados | Responsável técnico do AN-05 | Pendente |
| G-M02 | Método, ponto de medição, instrumento e resolução | Responsável técnico/metrologia | Pendente |
| G-M03 | Fonte controlada do nominal/faixa/limites, ou justificativa de não aplicabilidade | Responsável técnico | Pendente |
| G-M04 | Uso pretendido e regra de decisão | Responsável técnico/qualidade | Pendente |
| G-M05 | Ficha aprovada e versão congelada para o estudo | Autoridade técnica/institucional | Pendente |
| G-M06 | Derivação e aprovação de Δ_A, caso aplicável | Autoridade técnica/institucional | Bloqueado até G-M01–G-M05 |

## 9. Decisões solicitadas para deliberação

1. Aprovar ou revisar o RF-MENS-01: validação dimensional deve declarar o mensurando antes da análise.
2. Aprovar ou revisar a ficha mínima da seção 3.
3. Definir se AN-05 permanece restrito a um mensurando por validação.
4. Determinar o responsável técnico que fornecerá a característica física e a fonte de especificação do estudo atual.
5. Autorizar, em etapa futura e separada, a especificação de implementação no sistema.

## 10. Limites desta proposta

Este documento não escolhe a característica física do AN-05, não atribui tolerância, não estabelece Δ_A, não aprova a equivalência, não executa C13, não ratifica D05 e não altera código ou dados de produção. A aprovação deste requisito geral, se concedida, também não substitui a identificação concreta do mensurando do estudo atual.
