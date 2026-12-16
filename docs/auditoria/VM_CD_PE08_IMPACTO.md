# PE-08.4 · Suporte experimental e limites de PE-06/09

Proposta técnica em revisão no PR #28. Referências em [VM-CD-ref/1](VM_CD_PE06_09_REFERENCIAS.md).

## Dados usados

Na análise, cruzar IDs do plano com a tabela salva. Excluir IDs externos, duplicados, ausentes e valores não finitos do diagnóstico de suporte. O zero é válido. Para cada combinação planejada de analista, dia, lote e origem, contar resultados por réplica. Exibir células vazias, células com perda parcial e desigualdade de contagens. Uma perda uniforme pode preservar o equilíbrio. Os resumos descritivos do motor seguem o conjunto de medições de precisão e podem diferir do suporte por ID. A presença de um resultado não demonstra independência.

## Modelos auxiliares

Para analista × dia e analista × lote separadamente, usar os níveis observados. No grafo bipartido o posto aditivo é a soma dos números de níveis menos o número de componentes conexos. O posto com interação é o número de pares observados. Os graus de liberdade residuais algébricos são n menos o posto. Um contraste entre analistas requer conexão. O contraste entre médias de células no modelo aditivo exige saldo nulo em cada componente. Um contraste estimável pode coexistir com zero grau de liberdade residual. Não são graus de liberdade de um modelo misto.

Para unidade e erro, e para interação analista × lote, origem aninhada e erro no destrutivo, o posto antes da projeção é o número de partições distintas na cadeia de refinamento, incluindo a identidade. O teste rejeita grupos não aninhados. Posto completo não demonstra identificabilidade após projeção, estabilidade, homogeneidade ou precisão suficiente.

## Proteções e reprodução

Manter planos físicos ampliados descritivos. Quando o cronograma físico de bloco único acompanha a análise, exigir correspondência dos IDs numéricos com o conjunto gerado para o desenho, sem depender da ordem. Uma divergência restringe a análise e a conclusão do relatório. O controle não substitui a revisão das condições reais nem cobre chamadas sem cronograma. A restrição é conservadora, sujeita a revisão científica.

Executar `python3 scripts/vm_pe_referencias.py`, `npx vitest run src/stats/__tests__/physical-impact.test.ts src/lib/__tests__/repository.test.ts` e `npx playwright test e2e/pe-planning.spec.ts --project=chromium`. Quatro exemplos de efeitos fixos e dois de covariância confrontam funções do diagnóstico. Os quatro momentos são controles algébricos de teste, sem ajuste pelo motor. Os casos X e N continuam verificando IDs e contagens. Ainda faltam estimandos por perfil, ajuste conjunto, incerteza, intervalos, tolerâncias prévias e revisão independente. G3/G4 pendentes.
