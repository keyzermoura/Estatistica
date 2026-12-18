# A1 — Matriz de aplicabilidade e especificação científica V0.2
Estado: proposta, não qualificada. Referência institucional: minuta MET-0032, seções 6.3 e 6.8; não reproduzida integralmente.
## Aplicabilidade
| Característica | Quantitativo repetível | Destrutivo | Atributo |
|---|---|---|---|
| Precisão | componentes de variância | dispersão composta, explicitar confundimento | concordância intra/inter |
| Viés | referência compatível | referência ou comparação adequada | classificação frente à referência |
| Faixa | níveis relevantes | níveis relevantes | classes e defeitos limítrofes |
| Robustez | fatores controláveis | unidades independentes por condição | alterações de condições de inspeção |
| Incerteza | modelo de medição | modelo ou dados de desempenho | avaliar incerteza de classificação quando pertinente |
Ausência de referência exige justificativa e limita alegações de veracidade. Não transformar aplicabilidade em obrigação universal.
## Modelos e identificabilidade
Para cruzado simples P x A com r réplicas, efeitos aleatórios independentes e balanceamento: E(MS_e)=sigma_e²; E(MS_PA)=sigma_e²+r sigma_PA²; E(MS_A)=sigma_e²+r sigma_PA²+pr sigma_A²; E(MS_P)=sigma_e²+r sigma_PA²+ar sigma_P². Estimadores por diferenças correspondentes; negativos exigem política explícita, não truncamento silencioso. Precisão intermediária depende dos efeitos que variam no uso pretendido.
Para destrutivo com A x D e n unidades independentes por célula, resíduo combina unidade e medição; interação A:D estimável com replicação, mas não separa essas duas fontes. Lotes devem ser distribuídos entre condições para evitar confundimento.
Modelo misto: y=Xb+Zu+e. Verificar posto de X, independência linear das matrizes de covariância projetadas no complemento de X, replicação e conectividade. Convergência não prova identificabilidade; variância de fronteira não prova ausência do efeito.
## Dimensionamento
Cruzado completo: P*A*D*r observações, P unidades se estáveis e reutilizáveis. Destrutivo completo: A*D*n unidades por lote se cada unidade produz uma observação; multiplicar por L somente se todos os lotes atravessarem todas as células. Exemplo fictício: 10*3*3*2=180 leituras e 10 unidades estáveis; destrutivo 3*3*10=90 unidades por lote. Não confundir pontos com unidades.
Para variância normal iid, IC bilateral: [nu*s²/chi²_(1-alpha/2,nu), nu*s²/chi²_(alpha/2,nu)]. Não aplicar diretamente a componentes REML. Dimensionar por precisão alvo, simulação e recursos; não fixar n universal.
## Critérios de aceitação
Pré-especificar estimando, unidade, limite, direção, método de IC e regra de decisão. Robustez: margem prática e IC de efeito; ausência de significância não demonstra equivalência. CV apenas quando escala de razão e média adequada; 6s/T apenas com tolerância bilateral e componente pertinente. Separar aprovação do método da conformidade do produto.
## Casos de qualificação propostos
T-A1: cruzado balanceado, comparar EMS e referência independente; T-A2: uma réplica por célula, bloquear separação PA/resíduo; T-A3: destrutivo, sinalizar confundimento; T-A4: lote confundido com analista, bloquear inferência separada; T-A5: desbalanceado, comparar REML e diagnóstico; T-A6: unilateral, impedir cálculo de T artificial. Dados e tolerâncias ainda a fixar; testes não executados.
## Revisão normativa
ISO/IEC 17025, ISO 5725, ISO 21748, JCGM 100, DOQ-CGCRE-008: referências candidatas, edições e cláusulas a confirmar em fontes oficiais. Não declarar conformidade.
