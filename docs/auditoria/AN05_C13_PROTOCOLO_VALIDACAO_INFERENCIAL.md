# AN-05 — C13: protocolo proposto de validação inferencial

**Estado:** protocolo de trabalho para revisão; ainda não executado nem aprovado como critério de aceitação.  
**Data:** 2026-12-01  
**Escopo:** inferência sobre componentes de variância e efeitos do desenho AN-05, com separação entre Cenário A (Peça(Dia)) e Cenário B (mesmas peças acompanhadas em dias).

## 1. Objetivo

Avaliar se os procedimentos candidatos fornecem inferência estatística calibrada em condições balanceadas, desbalanceadas, próximas da fronteira e com componentes nulas ou pequenas. C13 deve responder separadamente:

1. Cobertura real de intervalos nominais de 95% para cada componente estimável.
2. Erro tipo I de testes sob hipóteses nulas e poder sob alternativas definidas.
3. Comportamento de métodos de graus de liberdade e aproximações (quando aplicáveis).
4. Desempenho de bootstrap paramétrico e perfil de verossimilhança em fronteiras.
5. Frequência de não convergência, singularidade, Hessiana problemática e resultados não estimáveis.
6. Consequências do desenho desconectado: quais contrastes e componentes não podem ser inferidos a partir da incidência.

C13 não deve ser reduzido a uma comparação de estimativas pontuais ou à taxa de convergência do otimizador.

## 2. Pré-condições — decisões que não podem ser presumidas

Antes de gerar resultados considerados conclusivos, fechar:

- **D05:** classificador do desenho por identidade persistente de peça; Cenário A ou B; regra para desenhos parcialmente cruzados.
- **Natureza dos fatores:** definir, por protocolo e objetivo metrológico, quais fatores são fixos e quais são aleatórios. As simulações de componentes aleatórias não autorizam tratar todo fator como aleatório em qualquer aplicação.
- **Estimandos:** separar repetibilidade residual, componentes de precisão intermediária e efeitos de peça/estabilidade. Não incluir automaticamente componente de peça no GRR.
- **População-alvo:** analistas, dias, peças e equipamentos aos quais a inferência pretende generalizar.
- **Método candidato:** especificar REML/ML, parametrização, covariâncias, método de IC e teste, política de fronteira e graus de liberdade.
- **Elegibilidade:** definir estruturas de incidência que permitem cada estimando e contraste.

Enquanto essas decisões não forem fechadas, C13 é um protocolo de pesquisa, não validação do produto.

## 3. Cenários experimentais a cobrir

### 3.1 Cenário A — peças distintas por dia

Peça(Dia), com Analista cruzado com Dia e peças, conforme a estrutura já derivada na especificação teórica. Incluir desenhos balanceados e padrões de ausência/desbalanceamento. Não aplicar o modelo A a peças que reaparecem em mais de um dia.

### 3.2 Cenário B — mesmas peças acompanhadas

Dia×Peça×Analista, com identidade física persistente. Incluir:
- cruzamento completo balanceado;
- células ausentes com grafo de incidência conectado;
- replicação desigual;
- incidência desconectada, como controle negativo para contrastes não suportados;
- peças observadas em subconjuntos de dias.

### 3.3 Grade de variâncias

Usar cenários fatoriais pré-definidos, não uma única configuração:
- todas as componentes positivas em magnitudes comparáveis;
- componente de Analista igual a zero;
- cada interação relevante igual a zero, isoladamente e em combinações;
- componentes pequenas em relação ao residual;
- magnitudes fortemente desiguais;
- mais de uma componente simultaneamente na fronteira;
- variância residual pequena e grande em relação às demais.

Os valores numéricos finais e a grade de cenários deverão ser versionados antes de executar o estudo, com sementes determinísticas.

## 4. Métodos candidatos e comparação independente

Comparar, quando matematicamente aplicáveis:
- estimadores por momentos/EMS para desenhos balanceados, apenas como referência nesse domínio;
- REML com intervalos por perfil de verossimilhança;
- bootstrap paramétrico com reestimação integral em cada réplica;
- aproximações de graus de liberdade (Satterthwaite e Kenward–Roger) somente para contrastes e parametrizações em que sua implementação seja validada;
- ML versus REML quando a hipótese/teste exigir comparação de modelos com efeitos fixos.

A referência independente deve ser implementada em ambiente/ferramenta separado da futura implementação TypeScript. Registrar versões, opções do otimizador, critérios de convergência, parametrização e avisos. Não considerar duas bibliotecas que compartilham o mesmo núcleo algorítmico como independência plena sem justificar.

## 5. Métricas

Para cada cenário, componente e método:
- viés, viés relativo (quando o valor verdadeiro não for zero), RMSE e dispersão;
- cobertura empírica dos IC nominais de 95% e largura dos intervalos;
- frequência de limites na fronteira e intervalos degenerados;
- erro tipo I sob nulo e poder sob alternativas;
- taxa de convergência, falhas, avisos e soluções singulares;
- taxa de estimativas ausentes/inconclusivas;
- cobertura condicional entre ajustes convergentes e cobertura incondicional considerando falhas como não liberação;
- estabilidade por semente, inicialização e otimizador;
- desempenho estratificado por estrutura de incidência/conectividade.

Não resumir resultados apenas entre modelos que convergiram: apresentar também o denominador total e a regra aplicada às falhas.

## 6. Número de simulações e precisão Monte Carlo

O número de réplicas será escolhido para que a incerteza Monte Carlo das métricas primárias seja suficientemente pequena para a decisão pretendida. Para cobertura próxima de 95%, apresentar erro-padrão Monte Carlo e intervalo binomial da taxa estimada. Para erro tipo I próximo de 5%, fazer o mesmo. Não fixar um número arbitrário de réplicas como evidência suficiente sem examinar essa precisão.

Uma fase piloto poderá estimar custo computacional e estabilidade, mas não será misturada com a amostra confirmatória. Sementes, dados sintéticos e resultados brutos devem ser preservados.

## 7. Critérios de aceitação — não pré-fixados

Não estabelecer limites universais antes de:
1. definir estimandos e uso metrológico;
2. escolher métodos e população-alvo;
3. calcular a precisão Monte Carlo;
4. avaliar impacto de falhas na decisão laboratorial.

A proposta de limites deverá ser apresentada em matriz por estimando e método, com justificativa estatística e metrológica, para aprovação explícita. Não transformar resultados exploratórios C08–C12 em tolerâncias de aceitação.

## 8. Saídas obrigatórias

- plano de simulação versionado e sementes;
- código de geração e referência independente;
- dados e resultados por réplica;
- relatório de métricas com incerteza Monte Carlo;
- relatório de falhas, fronteiras e não estimabilidade;
- comparação com casos analíticos conhecidos;
- matriz de rastreabilidade: cenário → estimando → método → métrica → resultado → conclusão;
- parecer de limitações e decisão de elegibilidade;
- testes TypeScript equivalentes somente em fase posterior, depois da aprovação do modelo.

## 9. Relação com C12 e estado atual

C12 mostrou que componentes nulas/pequenas e magnitudes desiguais podem gerar estimativas positivas, alertas de fronteira/Hessiana e falhas de convergência. C12 teve 20 realizações por padrão em C12A/B e apenas cinco em C12C/D; é evidência exploratória, não inferencial.

**Estado:** C13 protocolado para orientar a próxima validação; não executado. D05 continua parcialmente especificada e A-AN05-01 permanece aberto. Nenhuma alteração de produção foi autorizada ou realizada.
