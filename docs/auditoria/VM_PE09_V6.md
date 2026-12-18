# PE-09 v6 · Modelo misto censurado e elegibilidade aninhada

18/12/2026 · Estudo sintético para revisão técnica. O ajuste permanece em Python. O aplicativo recebe a triagem estrutural, sem mudança no parecer científico.

## Cobertura da média populacional

[Campanha completa](VM_PE09_MIXED_v6.csv) · 500 estudos por taxa. Intervalos bilaterais nominais de 95%. O denominador inclui os ajustes válidos de cada método.

| Censura alvo | Marginal normal | Misto normal | Misto t com 7 GL | Mistos válidos | Largura média t |
|---|---:|---:|---:|---:|---:|
| 5% | 42,0% | 89,6% | 94,6% | 500 | 1,096 |
| 10% | 41,8% | 89,6% | 94,8% | 500 | 1,098 |
| 20% | 43,2% | 89,8% | 94,8% | 500 | 1,105 |
| 25% | 42,8% | 90,2% | 94,4% | 500 | 1,109 |
| 30% | 44,0% | 90,6% | 95,0% | 499 | 1,112 |

A 30%, o intervalo t incluiu 50 em 474 de 499 ajustes válidos. Contando a falha como não cobertura, são 474/500 (94,8%). Todos os 2.500 ajustes marginais foram válidos. O erro padrão Monte Carlo da cobertura t foi de cerca de um ponto percentual por cenário. Os mesmos estudos serviram às cinco taxas, portanto as linhas são dependentes.

A 30%, o viés médio marginal foi −0,0105 e o misto −0,0095. A principal diferença está na incerteza. A largura média passou de 0,323 no marginal para 0,922 no misto normal e 1,112 no misto t. O desvio entre grupos estimado por máxima verossimilhança teve média 0,637 frente a 0,707 simulado. A campanha não qualifica intervalos para componentes de variância.

## Método e limites

Cada estudo tem oito grupos independentes de 20 leituras. Y = 50 + intercepto do grupo + erro individual, termos gaussianos independentes com variância 0,5 cada. O limite inferior conhecido é 50 mais o quantil normal padrão da taxa alvo. NaN representa exclusivamente censura documentada. A taxa efetiva consta no CSV.

O comparador marginal da v5 estima média e desvio ignorando a correlação. O modelo misto integra analiticamente a densidade das observações visíveis e calcula a esperança condicional da probabilidade de censura elevada à contagem censurada em cada grupo. Usa quadratura de Gauss–Hermite com 48 pontos e maximização L-BFGS-B sobre média e log dos desvios, limitados a [−6, 3] na escala log. Início na média visível e −0,35 para ambos os log desvios. São descartados ajustes sem convergência, na fronteira ou com informação sem fatoração positiva definida.

Os erros padrão vêm da inversa da informação observada por diferenças centrais. Os intervalos usam estimativa ± quantil × erro padrão. O quantil t com oito grupos menos um grau de liberdade é uma aproximação experimental. Faltam outros números de grupos, correlações, escalas, desequilíbrios e mecanismos de censura. O modelo com intercepto único não cobre a hierarquia completa de analista, lote, origem e dia.

[Verificação de quadratura](VM_PE09_QUADRATURE_v6.csv) · A 30% selecionamos 25 estudos pela maior contagem censurada em um grupo, com desempate pela ordem simulada. Frente a 192 pontos, as diferenças absolutas máximas em média e erro padrão foram 0,002431 e 0,002482 com 48 pontos e inferiores a 0,000017 e 0,000130 com 96 pontos. São limites observados nessa amostra. Testes adicionais usam integração direta sobre o efeito aleatório, solução analítica sem censura e translação da escala.

## Desenho destrutivo aninhado

A matriz usa IDs planejados com um único resultado numérico. Em cada combinação planejada de analista e lote, conta origens distintas e células origem × dia. Os GL internos somam max(n − 1, 0) nas células. São uma contagem local de repetições, sem ajuste por outros efeitos. O painel detalha cada grupo e o JSON inclui as origens perdidas.

- **Sem suporte** para a verificação local quando restam menos de duas origens ou nenhum GL interno. Reutilizar um corpo planejado ou atribuir a mesma origem a diferentes grupos invalida a estrutura.
- **Revisar** quando ainda há contraste e repetição, mas faltam resultados ou alguma célula tem uma só observação.
- **Observado** quando há suporte local completo. A matriz conserva o pior estado entre os grupos e mantém as demais verificações separadas.

A validação compara todas as 256 máscaras locais de duas origens × dois dias × duas réplicas com contagem independente de pares. A retirada de um grupo inteiro pode preservar o posto aditivo global e inviabilizar a comparação local. A triagem não comprova estimabilidade de todos os componentes ou independência física das origens.

## Reprodução

Python 3.9.1, NumPy 1.26.4, SciPy 1.13.1, semente 172611. Executar na raiz do projeto.

~~~sh
python scripts/vm_pe09_v6.py
python scripts/vm_pe09_quadrature_v6.py
python -m unittest discover -s scripts -p "test_vm*.py"
npm test
npm run build
npm run test:e2e -- --workers=1
~~~
