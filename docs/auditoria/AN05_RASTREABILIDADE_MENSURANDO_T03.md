# AN-05 — auditoria de rastreabilidade do mensurando e da massa de dados T03

- **Escopo:** rastrear a definição operacional do mensurando usado em AN05-T03 e separar dados sintéticos, parâmetros de cenário e especificações metrológicas.
- **Base examinada:** patch do PR #3 (src/stats/__tests__/an05-multi-analyst.test.ts) e alterações do PR #4 relacionadas à coleta, ao cadastro de peças e ao schema dimensional.
- **Estado:** diagnóstico documental; não altera dados, motor estatístico ou código de produção.

## 1. Resultado executivo

A implementação de teste AN05-T03 não identifica uma característica dimensional física específica. O código constrói uma massa de dados sintética com unidade mm, equipamento textual “Paquimetro”, valor-base 10 e limites de contexto LSL=9 e USL=11. Não há indicação de que o mensurando seja diâmetro, comprimento, espessura, largura ou outra característica.

Consequentemente:

- o mensurando permanece operacionalmente genérico (Y);
- os valores de T03 são parâmetros artificiais de geração de dados, não observações de laboratório;
- LSL=9 e USL=11 pertencem ao contexto sintético do teste e não constituem tolerância normativa, contratual ou tecnicamente aprovada;
- não existe base rastreável para converter esses números em margem metrológica de equivalência Δ_A;
- não é possível concluir que o AN-05 representa uma medição dimensional real específica da rotina laboratorial.

## 2. Rastreabilidade direta de AN05-T03

No teste adicionado pelo PR #3, a função generateAn05Data() cria:

| Elemento | Definição no código | Interpretação |
|---|---|---|
| Dias | 2 (Dia-1, Dia-2) | Fator de cenário sintético |
| Peças | 4 por dia, 8 identificadores no total | Peças distintas por dia (Cenário A) |
| Analistas | A1, A2, A3 | Participantes artificiais |
| Repetições | 2 por combinação peça×analista | Repetições artificiais |
| Total | 48 observações | 2×4×3×2 |
| Unidade | mm | Unidade declarada no contexto do teste |
| Equipamento | Paquimetro | Texto de cenário, sem identificação/rastreabilidade do instrumento |
| Valor-base | 10 | Constante de geração |
| Efeito de dia | −0,05 / +0,05 mm | Efeito sintético |
| Efeito de peça | −0,03 / −0,01 / +0,01 / +0,03 mm por dia | Efeito sintético |
| Efeito de analista | −0,04 / 0 / +0,04 mm | Deslocamentos impostos pelo gerador |
| Efeito de repetição | −0,01 / +0,01 mm | Deslocamentos impostos pelo gerador |

A equação efetivamente codificada é:

Y = 10 + efeito_dia + efeito_peça + efeito_analista + efeito_repetição.

Não há componente aleatório sorteado nessa função: os valores são determinísticos e reproduzíveis. O teste espera que o desvio-padrão de repetibilidade seja sqrt(0,0002) mm, calculado a partir da variância residual artificial de 0,0002 mm². O valor 0,0014 mm² mencionado no comentário representa a variância que resulta do agrupamento dos valores de analistas distintos no exemplo, não uma tolerância do produto nem um resultado experimental real.

O contexto de análise do teste define lsl: 9, usl: 11 e unit: 'mm'. O código não associa esses limites a desenho técnico, especificação de produto, norma, certificado, método validado ou regra de decisão aprovada.

## 3. Cenário físico representado

Os identificadores de peça são gerados como P01 a P08, com numeração global entre os dois dias. Portanto, o teste representa quatro peças diferentes em cada dia, e não as mesmas quatro peças acompanhadas longitudinalmente nos dois dias.

Cada peça do cenário é medida pelos três analistas, com duas repetições por analista. Isso permite testar o efeito de analista dentro do cenário gerado, mas não identifica qual característica física foi medida.

A presença de equipment: 'Paquimetro' e unit: 'mm' não é suficiente para inferir a característica. Um paquímetro pode medir diferentes dimensões; a escolha entre diâmetro, comprimento, espessura, largura ou outra dimensão depende do procedimento e da especificação do item.

## 4. Cruzamento com a implementação de integridade do PR #4

O PR #4 introduz controles gerais para estudos dimensionais:

- analista, dia, peça e réplica obrigatórios na coleta dimensional corrente;
- cadastro controlado de peças e vínculo por identificador técnico;
- preservação de registros históricos incompletos, sem imputação automática;
- bloqueio de análise enquanto houver registros dimensionais legados não regularizados.

Esses controles fortalecem a identidade e a completude dos registros, mas não acrescentam, por si só, a definição física do mensurando. A estrutura apresentada no patch não demonstra campos obrigatórios para característica medida, desenho/revisão, nominal, limites de especificação, método/procedimento ou regra de decisão associados a cada observação.

Assim, integridade de identidade da peça e completude dos fatores experimentais não devem ser confundidas com rastreabilidade metrológica do mensurando.

## 5. Lacunas que impedem a definição de Δ_A

Antes de definir numericamente a margem de equivalência entre analistas, é necessário identificar e aprovar, para a característica selecionada:

1. nome inequívoco da característica física (por exemplo, diâmetro externo, comprimento total ou espessura);
2. objeto/parte do produto e ponto ou região exata de medição;
3. unidade e resolução;
4. valor nominal, faixa de trabalho e limites de especificação aplicáveis;
5. fonte controlada dos limites (norma, desenho, especificação técnica, contrato ou método);
6. método de medição, procedimento e condições relevantes;
7. uso pretendido do resultado e risco de decisão incorreta;
8. regra de decisão e tratamento da incerteza;
9. população de peças e analistas à qual a conclusão será aplicável.

A margem Δ_A deve ser derivada e aprovada a partir desses elementos, considerando o orçamento de incerteza e o risco de uso. Não deve ser calculada a partir dos deslocamentos artificiais −0,04/0/+0,04 mm nem escolhida para fazer o TOST passar.

## 6. Classificação das evidências

| Evidência | Classificação | Uso permitido |
|---|---|---|
| Gerador de 48 observações em AN05-T03 | Sintética, determinística | Testar comportamento do algoritmo sob efeitos impostos |
| Unidade mm | Metadado do cenário | Identificar unidade do exemplo, não a característica |
| LSL=9 e USL=11 | Limites de contexto sintético | Não usar como tolerância metrológica |
| Efeitos de analista −0,04/0/+0,04 mm | Parâmetros artificiais | Testar separação de efeitos, não definir Δ_A |
| Efeitos de repetição ±0,01 mm | Parâmetros artificiais | Testar cálculo esperado de repetibilidade |
| Schema e fluxo de coleta do PR #4 | Implementação de integridade | Sustentar identidade/completude, não identificar mensurando |

## 7. Ações necessárias e gates

| ID | Ação | Responsável pela decisão | Situação |
|---|---|---|---|
| MENS-01 | Selecionar a característica física que AN-05 pretende avaliar | Responsável técnico do método/estudo | Pendente |
| MENS-02 | Anexar fonte controlada do nominal, faixa e tolerância | Responsável técnico | Pendente |
| MENS-03 | Confirmar método, ponto de medição, instrumento e resolução | Responsável técnico/metrologia | Pendente |
| MENS-04 | Definir uso pretendido, risco e regra de decisão | Responsável técnico/qualidade | Pendente |
| MENS-05 | Derivar e aprovar Δ_A antes da simulação confirmatória | Autoridade técnica/institucional | Bloqueado por MENS-01 a MENS-04 |
| MENS-06 | Atualizar os cenários sintéticos para espelhar a característica aprovada, mantendo rastreabilidade entre cenário e fonte | Equipe de validação | Pendente |

## 8. Conclusão e limites

A auditoria do material disponível localizou a origem dos números de AN05-T03 e confirmou que são valores sintéticos, mas **não identificou a característica dimensional física pretendida**. Não há evidência suficiente para afirmar que AN-05 trata de diâmetro, comprimento ou qualquer outra dimensão específica.

O próximo gate é uma decisão de domínio do estudo: selecionar e documentar a característica física e sua especificação controlada. Até essa decisão:

- Δ_A numérico permanece indefinido;
- a simulação confirmatória de equivalência permanece bloqueada;
- resultados de T03 permanecem evidência de teste sintético, não evidência metrológica;
- D05 não é ratificada por este documento;
- AN-05 não está aprovado;
- nenhuma fórmula ou rotina de produção foi alterada.

## Referências internas examinadas

- PR #3 — src/stats/__tests__/an05-multi-analyst.test.ts (gerador de dados e testes T01/T03).
- PR #4 — src/lib/schema.ts, src/lib/types.ts, src/pages/steps/StepCollection.tsx e docs/auditoria/AN05_IMPLEMENTACAO_T05_T15_SCHEMA_V5.md (integridade dimensional e identidade de peças).
- PR #9 — diferença estatística e equivalência entre analistas.
- PR #10 — método para definição da margem de equivalência.
- PR #11 — ficha de caracterização do mensurando e Δ_A.
