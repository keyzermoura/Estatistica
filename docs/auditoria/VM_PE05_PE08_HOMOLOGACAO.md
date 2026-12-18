# Homologação conjunta PE-05 e PE-08 · 17/12/2026

Versão candidata de engenharia. A base é o PR #33 (a464187), com as alterações de aplicação, documentação e testes do #34 (384ea21) desde 28fc071. O ponto de conflito nos imports do repositório SQLite foi resolvido preservando os dois conjuntos de funções. Os workflows da base foram mantidos. Sem publicação externa do aplicativo ou merge na main.

## Verificação funcional

No delineamento de um estudo físico, a estimativa rápida do comparador usa reserva absoluta, preparo por dia e preço por execução. A simulação do plano salvo usa reserva percentual, preparo por unidade e custos de material e execução. Dias mínimos por capacidade e duração mínima incluindo o plano são grandezas distintas. Em ambos os perfis, com reserva e preparo zero, custo unitário de material zero, R$ 2 por execução, cinco minutos de medição e capacidade dez, as duas rotinas concordaram em 36 execuções, R$ 72, 180 minutos e quatro dias de capacidade.

Em um mesmo estudo sintético, salvar o cenário, recarregar, recuperar premissas e alterar os dias simulados para quatro preservou um dia no plano oficial. A coleta cruzada completa com rótulo biunívoco permitiu congelar. No perfil destrutivo, trocar o corpo de prova bloqueou o congelamento. Os fluxos de 144 execuções verificaram também o diagnóstico na tela e no arquivo JSON.

## Qualificação estrutural dos desvios

O painel e o campo review.pairs do JSON de diagnóstico comparam analista × dia, analista × lote e dia × lote. Cada observação deve ter ID planejado único e resultado finito. Contagens usam o código planejado. O diagnóstico dos fatores observados permanece separado. O posto aditivo é a dimensão do espaço gerado pelos indicadores dos dois fatores. A perda é o posto planejado menos o restante. Os graus de liberdade residuais são o número de observações utilizáveis menos o posto restante nesse modelo aditivo.

| Grade de 3 analistas × 3 dias | Resultados | Grupos conectados | Posto | Perda | GL residuais |
|---|---:|---:|---:|---:|---:|
| Plano completo com 4 resultados por célula | 36 | 1 | 5 | 0 | 31 |
| Ciclo de 6 células com 2 resultados cada | 12 | 1 | 5 | 0 | 7 |
| Diagonal de 3 células com 4 resultados cada | 12 | 3 | 3 | 2 | 9 |
| Perda total | 0 | 0 | 0 | 5 | 0 |

As duas configurações com 12 resultados preservam quatro observações por analista e por dia. Na diagonal, analista e dia ficam confundidos. O maior número de graus de liberdade residuais nessa configuração não recupera os contrastes perdidos.

A referência independente [pe08_rank_reference.py](../../scripts/pe08_rank_reference.py) calcula os postos por eliminação inteira sem divisões. Para cada uma das 512 máscaras da grade 3 × 3, compara-se o posto antes e após incluir uma linha de contraste. [Teste](../../src/stats/__tests__/pe08-support.test.ts) com igualdade exata para posto aditivo, posto saturado, contraste entre analistas 1 e 2 e diferença entre células (1,1) e (3,3). As referências foram regeneradas com bytes idênticos. O código de produção usa conectividade de grafos.

O escopo é estrutural. Não quantifica viés por perdas informativas, poder, cobertura de intervalos ou estimabilidade do modelo multifatorial completo. Nenhuma conclusão normativa ou aprovação científica. A próxima etapa proposta é confrontar perdas aleatórias e dependentes do resultado com a mesma taxa, registrando viés e cobertura por desenho antes de deliberar sobre critérios de aceite.

## Reprodução local

Windows, Node 24, Python 3.9 e Chromium. Dados fictícios. Executar na raiz do projeto.

```text
python scripts/pe08_rank_reference.py
npm test
npm run build
npm run test:e2e -- --workers=1 --reporter=list
npm run preview -- --host localhost --port 5184 --strictPort
```

Resultados locais em 17/12/2026. 543 testes unitários em 62 arquivos e 34 testes Playwright aprovados. Build aprovado com aviso de pacote acima de 900 kB. A prévia respondeu HTTP 200 e abriu o painel com estudo de demonstração. A porta separada usa outro armazenamento do navegador. A validação ainda precisa de revisão técnica e aceite de G3/G4.
