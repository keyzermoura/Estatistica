# Planejamento experimental no ValidaMétodo

Entrega PE-01 a PE-03 em revisão. A base é o commit `17fe8f0001624391057e89253d00a1aa728d448c` do PR #20. A implementação cobre a geração do plano, a identificação do material, a coleta, a exportação e os limites de interpretação. A aceitação técnica de um método continua sob responsabilidade do laboratório.

## Como reproduzir o estudo

1. Em **Configurações**, preencha os dados fictícios do operador e salve.
2. Em **Nova validação**, cadastre um método físico destrutivo ou físico não destrutivo. Escolha a modalidade de validação ou verificação conforme o objetivo do estudo.
3. Abra **Delineamento** e informe os valores de um dos exemplos. Use **Recalcular** para manter a semente ou **Realeatorizar** para gerar outra. Confira as contagens e o último plano calculado.
4. Use **Exportar plano CSV** para obter todas as linhas com o campo **Valor** vazio. A tabela na tela mostra até 60 execuções. O botão de exportação fica indisponível quando há fatores pendentes de recálculo ou inválidos.
5. Salve o plano antes de registrar resultados. Em **Coleta**, use **Do plano** para criar as linhas com os vínculos originais, ou importe o arquivo preenchido. Confira o número de execuções vinculadas. A pesquisa aceita o ID e a coluna de ordem o exibe ao passar o cursor.
6. Confira os valores e salve a coleta. No caso de vários dias ou lotes, verifique o resumo descritivo e a limitação registrada no relatório.

## Casos fictícios e contagem do material

| Variável | Cruzado não destrutivo | Aninhado destrutivo |
|---|---:|---:|
| Semente de referência | 4821 | 7153 |
| Lotes L | 2 | 2 |
| Analistas A | 3 | 3 |
| Dias D | 2 | 3 |
| Réplicas R por condição e dia | 2 | 2 |
| S | 6 peças por lote | 4 amostras por lote e analista |
| Amostras de origem | 12 | 24 |
| Unidades físicas | 12 peças | 144 corpos de prova |
| Execuções por dia | 72 | 48 |
| Execuções no estudo | 144 | 144 |

O total é **L × A × S × D × R** nos dois modelos balanceados. O significado de S muda entre eles. A contagem exclui perdas, reservas, padrões e verificações auxiliares.

- **Cruzado.** Cada uma das L × S peças é compartilhada entre os analistas e medida em todos os dias e rodadas. O exemplo produz 12 leituras por peça. O laboratório precisa verificar a estabilidade, o reposicionamento e possíveis efeitos de memória. Leituras repetidas da mesma peça podem ser dependentes.
- **Aninhado.** Cada uma das L × A × S origens pertence a um par lote e analista. A mesma origem fornece D × R corpos de prova distintos, seis no exemplo. Esse plano só se aplica se houver material suficiente de cada origem para todos os dias. A variação entre corpos de prova pode se confundir com a repetibilidade. Verificar a homogeneidade é essencial. Com uma única origem por operador e lote, a variação entre origens dentro dessa combinação fica sem replicação.

Os dois exemplos têm a mesma carga total de trabalho e consumos diferentes. Nenhum total demonstra, por si só, poder suficiente, adequação ao uso ou conformidade normativa.

## PE-01 · Sorteio reproduzível

O gerador reconstrói as combinações a partir dos campos atuais e da semente. A ordem anterior não é uma entrada do próximo sorteio. Para os dois desenhos físicos, a versão **PE-1** mantém os dias em ordem cronológica, separa as rodadas de réplica e aplica Fisher–Yates com o gerador Mulberry32 dentro de cada bloco. Todos os operadores e lotes participam de cada rodada. A ordem é reproduzível com os mesmos fatores, versão e semente inteira de 0 a 4.294.967.295.

O sorteio não atribui pessoal real nem estabelece a disponibilidade de instrumentos. A ordem planejada pode diferir da executada. Registre e justifique os desvios do estudo. Outros desenhos mantêm os respectivos geradores, incluindo a restrição de parcelas subdivididas.

## PE-02 · Identidade, migração e planilha

A ordem pode mudar. O ID da execução permanece igual ao trocar a semente dentro da mesma estrutura. Ele contém o desenho, o lote, o operador, a origem, a unidade física, o dia e a réplica. O vínculo pertence ao estudo salvo. Os códigos sintéticos podem ser substituídos por códigos de campo, desde que a correspondência seja consistente nas linhas vinculadas. A reutilização de corpo de prova destrutivo, vínculos duplicados ou inexistentes e incompatibilidades de natureza ou réplica impedem a gravação.

A migração SQLite v5 acrescenta `measurements.planned_run_id` anulável e preserva dados anteriores. Abrir ou avançar em um plano histórico sem edição mantém a lista original. Confira os fatores e recalcule explicitamente antes de substituir esse plano. O sistema não deduz vínculos históricos pela posição. Com medições vinculadas, uma alteração da semente ou da sequência é rejeitada. Para outro desenho, crie um novo estudo.

O CSV usa UTF-8 e ponto e vírgula. Mantenha os identificadores e a coluna **Réplica**. O parser lê decimais com vírgula ou ponto e preserva códigos textuais como `001`. Linhas sem valor, texto ou categoria não são resultados. A compatibilidade com o CSV v1 do MétodoLab abrange **Natureza**, **Repetição** e os códigos de material. Acrescente **Valor** e preencha os resultados para importar medições. Um arquivo externo sem ID do ValidaMétodo permanece sem vínculo automático. A mesma semente em programas diferentes não garante a mesma ordem.

## PE-03 · Uso e limites estatísticos

Os modelos físicos iniciam com um dia e um lote para manter o cenário anterior de 90 execuções no exemplo de 10 × 3 × 3. Os dias e lotes são configuráveis. O gerador exige números inteiros, ao menos dois operadores, duas réplicas, um dia, um lote e duas peças no cruzado ou uma origem por operador e lote no aninhado. São limites da implementação. O limite operacional é de 100.000 execuções por plano físico. O gerador rejeita planos que excedam esse limite ou um teto explícito inferior, sem gravar listas parciais. O desempenho no limite depende do navegador e não foi qualificado.

Em mais de um dia ou lote, o plano permite coleta e descrição. O assistente exibe contagens e médias por dia, o motor registra **não avaliado** e o relatório explica a limitação. Também existe proteção quando os dados de precisão importados revelam vários dias ou lotes. Séries auxiliares de referência sem vínculo ficam fora da descrição da precisão. Nenhuma estimativa de poder conjunto ou componente adicional de variância foi qualificada aqui. Um futuro modelo precisa explicitar a estrutura de dependência, os efeitos de dia e lote e as interações pertinentes antes de sustentar inferência conjunta.

## Evidências reproduzíveis

| Verificação | Arquivo principal |
|---|---|
| Reconstrução da ordem em dez desenhos e limite explícito | `src/stats/__tests__/pe01-randomization.test.ts` |
| Migração, preservação de dados e idempotência | `src/lib/__tests__/migration.test.ts` |
| CSV do simulador, decimais e identificação | `src/lib/__tests__/pe02-import.test.ts` |
| Integridade SQLite, rejeição de colisões, trilha de auditoria e relatório | `src/lib/__tests__/repository.test.ts` |
| Células balanceadas, identificadores, contagens, limites e retorno do CSV | `src/stats/__tests__/pe03-physical-schedule.test.ts` |
| Criação, alteração dos dias, sorteio, reabertura, comparação integral de CSV, coleta e análise | `e2e/pe-planning.spec.ts` |

Para repetir em ambiente de desenvolvimento, instale as dependências do projeto com `npm ci`, instale o Chromium com `npx playwright install chromium` e execute `npm run typecheck`, `npm test`, `npm run build` e `npx playwright test --project=chromium --workers=1 --retries=0`. Os resultados desta revisão estão no pull request. Esses testes verificam a implementação e não constituem validação científica ou aprovação institucional.
