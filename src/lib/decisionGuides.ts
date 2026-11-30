/**
 * Catálogo de Guias Teóricos de Decisão por Etapa e Sub-aba do ValidaMétodo.
 *
 * Em cada nível de decisão do fluxo (Etapas 1 a 7 + 5 abas de Análise), fornece:
 * - O objetivo técnico e teórico da etapa;
 * - Cada decisão crítica tomada pelo usuário;
 * - O fundamento teórico de cada escolha;
 * - O impacto prático no estudo caso a decisão seja inadequada;
 * - A recomendação normativa acionável e o link direto (?) ao glossário completo.
 */

import type { GlossaryTopicId } from './statisticalGlossary';

export type DecisionGuideId =
  | 'step_method'
  | 'step_parameters'
  | 'step_design'
  | 'step_collection'
  | 'analysis_parameters'
  | 'analysis_qc'
  | 'analysis_uncertainty'
  | 'analysis_conformity'
  | 'analysis_assumptions'
  | 'step_report'
  | 'step_audit';

export interface DecisionItem {
  id: string;
  decision: string;
  theory: string;
  impactIfWrong: string;
  recommendation: string;
  helpTopic?: GlossaryTopicId;
}

export interface DecisionGuide {
  id: DecisionGuideId;
  stageBadge: string;
  title: string;
  purpose: string;
  normativeBasis: string;
  decisions: DecisionItem[];
  quickTopics: GlossaryTopicId[];
}

export const DECISION_GUIDES: Record<DecisionGuideId, DecisionGuide> = {
  step_method: {
    id: 'step_method',
    stageBadge: 'Etapa 1 · Definição do Método',
    title: 'Guia de Decisão: Escopo, Família Estatística e Limites do Método',
    purpose:
      'As escolhas feitas nesta etapa definem toda a arquitetura estatística do estudo: qual motor ANOVA será usado, quais parâmetros são sugeridos, como a incerteza será propagada e quais critérios governam o veredito final.',
    normativeBasis: 'ABNT NBR ISO/IEC 17025:2017 §7.2.2 · AIAG MSA 4ª Ed. · ICH Q2(R2)',
    decisions: [
      {
        id: 'method-family',
        decision: 'Família de Ensaio (Analítico, Dimensional, Físico Destrutivo/Não Destrutivo, Atributo)',
        theory:
          'Define a estrutura física dos dados: se as peças são reutilizadas (Gage R&R cruzado), consumidas uma única vez (ANOVA aninhada destrutiva), quantificadas em curva analítica (ISO 5725 / ICH Q2) ou classificadas em categorias (Kappa).',
        impactIfWrong:
          'Selecionar a família errada aplica o modelo matemático incorreto — por exemplo, misturar variação de lote com repetibilidade em ensaios destrutivos ou omitir %P/T e ndc em ensaios dimensionais.',
        recommendation:
          'Use "Físico Destrutivo" sempre que o corpo de prova não puder ser medido duas vezes; "Dimensional" ou "Físico Não Destrutivo" quando a mesma peça passa por todos os operadores; "Atributo" para inspeções categóricas.',
        helpTopic: 'method_family_selection',
      },
      {
        id: 'validation-type',
        decision: 'Tipo de Estudo (Validação Completa, Parcial ou Verificação)',
        theory:
          'Validação completa demonstra adequação de um método novo ou modificado do zero; Verificação confirma que o laboratório atinge o desempenho de um método normalizado (ISO, ABNT, ASTM, USP) sob suas condições reais.',
        impactIfWrong:
          'Tratar uma verificação como validação completa gera excesso de ensaios desnecessários; inversamente, fazer apenas verificação para método modificado ou fora de escopo gera não conformidade em auditoria 17025.',
        recommendation:
          'Selecione "Verificação" apenas quando seguir integralmente uma norma publicada sem alterações; qualquer modificação de matriz, faixa ou preparo exige validação parcial ou completa.',
        helpTopic: 'verification_vs_validation',
      },
      {
        id: 'tolerance-resolution',
        decision: 'Limites de Tolerância (LSL / USL), Faixa e Resolução do Instrumento',
        theory:
          'A tolerância T = USL − LSL define o denominador de %GRR (%P/T), a incerteza-alvo e a regra de decisão. Pela regra 10:1 da MSA, a resolução do instrumento deve ser ≤ 10% da variação do processo ou da tolerância.',
        impactIfWrong:
          'Resolução grosseira gera empates artificiais (células com variância zero / falsa repetibilidade), derruba ndc e impede distinguir peças conformes de não conformes.',
        recommendation:
          'Informe LSL, USL e Resolução na mesma unidade exata das medições. Se o instrumento mostrar poucos dígitos, confirme que a resolução é ≤ T/10.',
        helpTopic: 'gage_rr_crossed',
      },
      {
        id: 'global-criteria',
        decision: 'Critérios Globais de Aceitação do Método',
        theory:
          'Critérios pré-definidos antes da coleta garantem objetividade científica e eliminam viés de confirmação (ISO/IEC 17025 §7.2.2.3).',
        impactIfWrong:
          'Sem critério cadastrado, o sistema não pode emitir aprovação e exibe o parâmetro como "Não avaliado".',
        recommendation:
          'Cadastre os limites exigidos pela norma ou cliente (ou clique em "Adicionar sugeridos" e ajuste para o uso pretendido).',
        helpTopic: 'acceptance_criteria_hierarchy',
      },
    ],
    quickTopics: [
      'method_family_selection',
      'verification_vs_validation',
      'acceptance_criteria_hierarchy',
    ],
  },

  step_parameters: {
    id: 'step_parameters',
    stageBadge: 'Etapa 2 · Parâmetros & Critérios',
    title: 'Guia de Decisão: Seleção de Parâmetros e Hierarquia de Critérios',
    purpose:
      'Aqui você define o que o estudo precisa provar cientificamente e sob quais limites de aceitação. Cada parâmetro marcado também influencia o cálculo do tamanho amostral na etapa seguinte.',
    normativeBasis: 'ISO/IEC 17025:2017 §7.2.2.3–4 · ICH Q2(R2) · Eurachem (2014)',
    decisions: [
      {
        id: 'param-selection',
        decision: 'Quais parâmetros selecionar (e por que excluir os demais)',
        theory:
          'Cada parâmetro prova uma propriedade metrológica distinta (ex.: Repetibilidade prova precisão de curto prazo; Precisão Intermediária/Reprodutibilidade captura dias e operadores; Exatidão/Tendência prova ausência de viés sistemático).',
        impactIfWrong:
          'Omitir um parâmetro essencial sem justificativa deixa lacunas técnicas (ex.: aprovar um método preciso porém enviesado); incluir parâmetros sem necessidade infla o N experimental.',
        recommendation:
          'Comece pelo botão "Usar sugestão", revise o escopo e preencha o campo "Justificativa / decisão" para todo parâmetro mantido ou descartado — o texto vai direto para o relatório.',
        helpTopic: 'verification_vs_validation',
      },
      {
        id: 'criteria-override',
        decision: 'Critérios Específicos da Validação vs. Critérios Globais do Método',
        theory:
          'Para a mesma métrica, um critério específico desta validação substitui o critério global do método. Métricas sem substituição continuam herdando o global.',
        impactIfWrong:
          'Afrouxar critérios específicos sem base técnica normativa compromete a defensabilidade da validação em auditorias.',
        recommendation:
          'Mantenha os critérios globais sempre que possível; crie critérios específicos apenas quando esta matriz/faixa tiver requisito próprio e registre a fonte normativa.',
        helpTopic: 'acceptance_criteria_hierarchy',
      },
    ],
    quickTopics: [
      'acceptance_criteria_hierarchy',
      'verification_vs_validation',
      'tost_equivalence',
    ],
  },

  step_design: {
    id: 'step_design',
    stageBadge: 'Etapa 3 · Delineamento & Graus de Liberdade',
    title: 'Guia de Decisão: Estrutura Experimental, GL (ν) e Riscos α / β',
    purpose:
      'Esta é a etapa de maior alavancagem do estudo: decisões aqui evitam o colapso de Graus de Liberdade (ν), impedem a inflação do fator k de abrangência e garantem poder estatístico antes de gastar amostras na bancada.',
    normativeBasis: 'Montgomery (2020) · PSU STAT 502 · JCGM 100 (GUM) · ISO 5725-2',
    decisions: [
      {
        id: 'design-structure',
        decision: 'Tipo de Delineamento (Cruzado, Aninhado Destrutivo, Gage R&R, Split-Plot, ISO 5725)',
        theory:
          'O delineamento define quais fatores são cruzados (×), aninhados (⊂) ou restritos em parcelas (Split-Plot), determinando a Unidade Experimental e os denominadores exatos da ANOVA.',
        impactIfWrong:
          'Usar estrutura errada cria falsos positivos (ex.: ignorar restrição Split-Plot), confunde efeitos ou torna componentes de variância inestimáveis (ν = 0).',
        recommendation:
          'Confira o "Diagrama da Estrutura do Estudo" logo abaixo para validar visualmente a hierarquia, a Unidade Experimental e os GL (ν) de cada nó.',
        helpTopic: 'degrees_of_freedom',
      },
      {
        id: 'dof-allocation',
        decision: 'Alocação de Operadores, Dias, Amostras/Peças e Réplicas (Anti-Colapso de GL)',
        theory:
          'Um N total alto NÃO protege contra GL baixos: pela equação de Welch–Satterthwaite, se o componente dominante tiver ν ≤ 3 (ex.: 2 dias ou 2 operadores), ν_eff desaba e k salta de ~2,0 para > 3,18.',
        impactIfWrong:
          'GL baixos inflam U = k·u_c em +50% a +120%, alargam ICs de %GRR e podem reprovar um método tecnicamente excelente apenas por desenho subdimensionado.',
        recommendation:
          'Use o "Diagnóstico de GL & Otimizador Automático" abaixo: distribua ensaios em mais grupos independentes (dias/amostras/peças) e mire ν_eff ≥ 10 (ou ≥ 15 para estudos críticos).',
        helpTopic: 'welch_satterthwaite',
      },
      {
        id: 'alpha-beta-sigma',
        decision: 'Confiança (1 − α), Poder (1 − β), σ Esperado e Efeito Mínimo',
        theory:
          'α é o risco do produtor (rejeitar método bom — falso positivo); β é o risco do consumidor (aprovar método ruim — falso negativo, Poder = 1 − β ≥ 80%). σ esperado dimensiona o tamanho amostral.',
        impactIfWrong:
          'Subestimar σ gera N pequeno demais (poder baixo, alto risco β); escolher efeito mínimo irreal gera planos inviáveis na bancada.',
        recommendation:
          'Use σ de dado piloto real; na ausência de piloto, utilize os botões "σ = faixa/6" ou "σ = T/6" — a suposição fica automaticamente documentada no relatório.',
        helpTopic: 'power_alpha_beta',
      },
      {
        id: 'seed-randomization',
        decision: 'Aleatorização e Semente Reprodutível (Seed)',
        theory:
          'Permuta a ordem de execução (e gera códigos cegos em atributo) para neutralizar deriva térmica, fadiga e efeito de ordem, mantendo rastreabilidade exata pela semente.',
        impactIfWrong:
          'Ignorar a ordem aleatorizada contamina a ANOVA com autocorrelação e efeito de arraste (carry-over).',
        recommendation:
          'Salve o delineamento antes da coleta para travar a semente e exporte a planilha de coleta na ordem gerada.',
        helpTopic: 'randomization_blinding',
      },
    ],
    quickTopics: [
      'degrees_of_freedom',
      'welch_satterthwaite',
      'nested_destructive',
      'gage_rr_crossed',
      'split_plot_ancova',
      'randomization_blinding',
    ],
  },

  step_collection: {
    id: 'step_collection',
    stageBadge: 'Etapa 4 · Coleta & Integridade',
    title: 'Guia de Decisão: Execução em Bancada, Rastreabilidade e Integridade (ALCOA+)',
    purpose:
      'A qualidade estatística depende de que cada linha coletada represente uma Unidade Experimental genuína, na ordem aleatorizada planejada e com registro fiel das condições reais.',
    normativeBasis: 'ISO/IEC 17025 §7.5 · ALCOA+ · PSU STAT 502 Cap. 7.1 & Cap. 12',
    decisions: [
      {
        id: 'eu-vs-su',
        decision: 'Garantir Réplicas Independentes (Evitar Pseudorréplica)',
        theory:
          'Réplicas verdadeiras repetem todo o procedimento experimental de forma independente; leituras repetidas do mesmo frasco/preparo são apenas subamostras (Unidade Amostral).',
        impactIfWrong:
          'Tratar subamostras como réplicas infla artificialmente os GL, subestima a repetibilidade s_r e gera falsos positivos na ANOVA e na incerteza.',
        recommendation:
          'Prepare/posicione cada réplica de forma independente. Em ensaios destrutivos, atribua um código único de Corpo de Prova (CP-001, CP-002...) a cada linha.',
        helpTopic: 'pseudoreplication',
      },
      {
        id: 'order-and-conditions',
        decision: 'Preservar Ordem Real de Execução e Condições Ambientais (Covariáveis)',
        theory:
          'Manter o número real de corrida (`#`) permite auditar deriva temporal e carry-over na Etapa 5. Registrar temperatura/umidade/velocidade habilita redução de ruído via ANCOVA.',
        impactIfWrong:
          'Reordenar dados por nível/operador antes de digitar destrói a evidência temporal e impede detectar contaminação ou aquecimento.',
        recommendation:
          'Importe a planilha-modelo preenchida na ordem executada e registre desvios operacionais na coluna Observações (jamais apague pontos silenciosamente).',
        helpTopic: 'outliers_data_integrity',
      },
      {
        id: 'reference-blinding',
        decision: 'Valores de Referência (Padrão/MRC) e Cegamento em Atributo',
        theory:
          'A exatidão/tendência e a recuperação dependem do valor aceito de referência (e de sua incerteza do certificado). Em atributo, a referência deve ficar oculta durante a classificação.',
        impactIfWrong:
          'Sem valor de referência, tendência/recuperação/En e eficácia de atributo não podem ser avaliados; sem cegamento, o índice Kappa fica artificialmente inflacionado.',
        recommendation:
          'Preencha Ref. (e u_ref quando houver certificado MRC/padrão). Em atributo, use a folha de referência separada após concluir as classificações cegas.',
        helpTopic: 'randomization_blinding',
      },
    ],
    quickTopics: [
      'pseudoreplication',
      'randomization_blinding',
      'outliers_data_integrity',
      'carryover_order_effect',
    ],
  },

  analysis_parameters: {
    id: 'analysis_parameters',
    stageBadge: 'Etapa 5 · Aba Parâmetros',
    title: 'Guia de Decisão: Interpretação de Parâmetros e Modelagem Destrutiva',
    purpose:
      'Avalie cada parâmetro contra os critérios cadastrados, inspecione os graus de liberdade efetivos e — em ensaios destrutivos com poucos GL — ajuste a modelagem ANOVA com justificativa técnica.',
    normativeBasis: 'ISO/IEC 17025 §7.2.2 · AIAG MSA · Burdick & Graybill · Bancroft/Montgomery',
    decisions: [
      {
        id: 'read-verdict',
        decision: 'Interpretar Veredito (Conforme, Atenção, Não conforme, Não avaliado)',
        theory:
          'Cada cartão apresenta métrica calculada, fórmula, limite aplicado e intervalo de confiança. Um veredito "Não avaliado" indica ausência de critério cadastrado, não aprovação.',
        impactIfWrong:
          'Concluir aprovação ignorando intervalos de confiança muito largos (GL baixos) ou parâmetros "Não avaliado" compromete o parecer técnico.',
        recommendation:
          'Clique em "Explicar cálculo" ou nos ícones ? quando um resultado ficar próximo do limite e verifique os GL de cada componente.',
        helpTopic: 'acceptance_criteria_hierarchy',
      },
      {
        id: 'destructive-mitigations',
        decision: 'Mitigações de GL em Ensaios Destrutivos (Pooling B(A), Operador Fixo, IC MLS)',
        theory:
          '(1) Pooling condicional une B(A) ao erro se p > 0,25 (recupera GL); (2) Operador Fixo avalia equipe fechada de 2–3 técnicos via teste F + Tukey HSD sem injetar ν_A = 1–2 em σ²_GRR; (3) IC MLS (Burdick & Graybill) mantém cobertura de 95% mesmo com ν = 2–3.',
        impactIfWrong:
          'Manter Operador Aleatório quando a equipe só possui 2 técnicos reais produz ICs gigantescos para %P/T; inversamente, usar Operador Fixo se o método for operado por muitos técnicos futuros subestima a reprodutibilidade.',
        recommendation:
          'Ative MLS sempre que ν_eff < 10; use Operador Fixo somente para equipe fechada (registrado automaticamente nas premissas do relatório) e Pooling condicional apenas quando não houver heterogeneidade física esperada entre amostras.',
        helpTopic: 'nested_destructive',
      },
      {
        id: 'freeze-results',
        decision: 'Congelar Resultados antes do Relatório',
        theory:
          'Grava no banco o snapshot dos cálculos com hash criptográfico de entrada (medições + parâmetros + critérios), garantindo integridade entre a análise revisada e o relatório emitido.',
        impactIfWrong:
          'Sem congelamento, a trilha de auditoria não registra a fotografia formal da análise antes da emissão do relatório.',
        recommendation:
          'Após revisar todas as 5 abas da Análise, clique em "Congelar resultados" antes de avançar para o Relatório.',
        helpTopic: 'electronic_signature_audit',
      },
    ],
    quickTopics: [
      'nested_destructive',
      'fixed_vs_random',
      'variance_pooling',
      'post_hoc_tukey_dunnett',
    ],
  },

  analysis_qc: {
    id: 'analysis_qc',
    stageBadge: 'Etapa 5 · Aba Controle de Qualidade & DOE',
    title: 'Guia de Decisão: Diagnósticos de Premissas, Pós-ANOVA e DOE Avançado',
    purpose:
      'Antes de confiar em médias, ANOVA ou regressão, audite as 4 premissas clássicas (outliers, normalidade, homocedasticidade e independência sequencial), identifique quais grupos diferem (Tukey/Dunnett) e explore ANCOVA ou Split-Plot.',
    normativeBasis: 'ISO 5725-2 · PSU STAT 502 Caps. 2, 7, 8–10, 12 · ASTM E178',
    decisions: [
      {
        id: 'qc-outliers-normality',
        decision: 'Outliers (Grubbs), Normalidade (Shapiro–Wilk / Q-Q) e Homogeneidade (Levene/Cochran)',
        theory:
          'A ANOVA e o fator k assumem resíduos aproximadamente normais e variâncias homogêneas entre níveis. O Q-Q plot mostra visualmente desvios de cauda ou assimetria.',
        impactIfWrong:
          'Agrupar variâncias heterogêneas (pooling indevido) distorce o desvio-padrão em toda a faixa; ignorar outliers reais infla s e mascara efeitos.',
        recommendation:
          'Se Grubbs sinalizar outlier, investigue causa técnica (nunca exclua sem registro). Se variâncias forem heterogêneas, avalie precisão por nível isolado em vez de agrupada.',
        helpTopic: 'outliers_data_integrity',
      },
      {
        id: 'qc-posthoc',
        decision: 'Comparações Múltiplas Pós-ANOVA: Tukey HSD vs. Dunnett',
        theory:
          'Quando a ANOVA F é significativa (p < 0,05), ela apenas diz que "nem todos são iguais". Tukey–Kramer compara TODOS os pares controlando erro familiar (FWER = 5%) com letras CLD; Dunnett compara todos contra UM controle/referência com maior poder.',
        impactIfWrong:
          'Fazer vários testes t isolados sem correção infla a taxa de falso positivo de 5% para > 40% com 5 grupos.',
        recommendation:
          'Use Tukey HSD para comparar todos os níveis/operadores entre si; use Dunnett quando houver um padrão, lote controle ou operador referência.',
        helpTopic: 'post_hoc_tukey_dunnett',
      },
      {
        id: 'qc-carryover-pseudorep',
        decision: 'Auditar Pseudorréplica e Efeito de Ordem / Carry-Over',
        theory:
          'Células com variância zero sugerem baixa resolução ou subamostragem; deriva com `runOrder` ou correlação com `y(t−1)` (Durbin–Watson d < 1,45) revela aquecimento ou contaminação entre corridas.',
        impactIfWrong:
          'Carry-over cria viés sistemático em níveis baixos medidos após níveis altos, distorcendo LQ e linearidade.',
        recommendation:
          'Se Carry-Over ou deriva for significativo, revise tempo de lavagem/estabilização (wash-out) ou intercale brancos no protocolo.',
        helpTopic: 'carryover_order_effect',
      },
      {
        id: 'qc-doe-lab',
        decision: 'Laboratório DOE Avançado (ANCOVA & Split-Plot)',
        theory:
          'ANCOVA remove o ruído de uma covariável contínua (ex.: temperatura, espessura) verificando inclinações paralelas; Split-Plot separa Erro A (fator difícil) de Erro B (fator fácil).',
        impactIfWrong:
          'Usar ANOVA comum em experimento Split-Plot usa o denominador errado (Erro B) para o fator difícil, gerando falsos positivos severos.',
        recommendation:
          'Na ANCOVA, confirme primeiro p ≥ 0,05 na Homogeneidade de Inclinações; no Split-Plot, verifique sempre ν_EA (Erro A) e compare F_A correto vs. ingênuo.',
        helpTopic: 'split_plot_ancova',
      },
    ],
    quickTopics: [
      'post_hoc_tukey_dunnett',
      'pseudoreplication',
      'carryover_order_effect',
      'split_plot_ancova',
      'outliers_data_integrity',
    ],
  },

  analysis_uncertainty: {
    id: 'analysis_uncertainty',
    stageBadge: 'Etapa 5 · Aba Incerteza GUM & Monte Carlo',
    title: 'Guia de Decisão: Orçamento de Incerteza, Distribuições e Validação Monte Carlo',
    purpose:
      'Construa o orçamento de incerteza combinada (u_c) e expandida (U = k·u_c) conforme JCGM 100 (GUM) e valide o intervalo por Simulação de Monte Carlo (JCGM 101) sempre que ν_eff for baixo ou o modelo for não linear.',
    normativeBasis: 'JCGM 100:2008 (GUM) · JCGM 101:2008 (Monte Carlo) · Eurachem/CITAC (2012)',
    decisions: [
      {
        id: 'topdown-vs-bottomup',
        decision: 'Abordagem Top-Down (Eurachem) vs. Bottom-Up (Modelagem GUM)',
        theory:
          'Top-Down combina a precisão intermediária u(Rw) com a incerteza da tendência u(bias) obtidas na validação; Bottom-Up soma cada fonte física isolada (calibração, resolução, repetibilidade, temperatura) via derivadas parciais c_i = ∂Y/∂X_i.',
        impactIfWrong:
          'Contar a mesma fonte duas vezes (ex.: somar repetibilidade separada quando ela já está dentro de u(Rw)) superestima U; omitir calibração/resolução subestima U.',
        recommendation:
          'Para métodos analíticos validados, comece por "Sintetizar Top-Down (Eurachem)" e adicione apenas fontes não cobertas. Para dimensionais/físicos, use "Carregar orçamento-modelo" e atualize pelos certificados reais.',
        helpTopic: 'welch_satterthwaite',
      },
      {
        id: 'distribution-dof',
        decision: 'Distribuição (Normal, Retangular, Triangular) e Graus de Liberdade (ν_i) por Fonte',
        theory:
          'Fontes Tipo A (estatísticas) têm ν_i finito e distribuição t; fontes Tipo B de certificados (U com k=2) usam Normal (divisor 2) e limites de resolução/especificação usam Retangular (divisor √3).',
        impactIfWrong:
          'Deixar ν_i em branco ou superestimado assume ν = ∞ e mascara a inflação de k; informar divisor errado distorce u_i em até 2×.',
        recommendation:
          'Sempre preencha os GL reais das fontes Tipo A (repetibilidade, operador, dia) para que Welch–Satterthwaite calcule ν_eff e k corretamente.',
        helpTopic: 'coverage_factor_k',
      },
      {
        id: 'monte-carlo-check',
        decision: 'Quando executar Simulação de Monte Carlo (JCGM 101)',
        theory:
          'Propaga numericamente as distribuições reais (incluindo t de Student com caudas pesadas e equações não lineares) sem depender da linearização de Welch–Satterthwaite.',
        impactIfWrong:
          'Com ν_eff < 10 ou uma fonte retangular dominante, o método GUM linear pode superestimar ou subestimar o intervalo de 95%.',
        recommendation:
          'Execute Monte Carlo (≥ 20.000 iterações) sempre que ν_eff < 10, houver equação não linear do mensurando ou predominância de fonte Tipo B retangular.',
        helpTopic: 'monte_carlo_jcgm101',
      },
    ],
    quickTopics: [
      'welch_satterthwaite',
      'coverage_factor_k',
      'monte_carlo_jcgm101',
      'chi2_sigma_ci',
    ],
  },

  analysis_conformity: {
    id: 'analysis_conformity',
    stageBadge: 'Etapa 5 · Aba Conformidade & Regra de Decisão',
    title: 'Guia de Decisão: Regra de Decisão (ILAC G8) e Incerteza-Alvo',
    purpose:
      'Escolha formalmente como a incerteza expandida U interage com LSL/USL para declarar conformidade, equilibrando o risco do produtor (falsa rejeição) e o risco do consumidor (falsa aceitação).',
    normativeBasis: 'ISO/IEC 17025:2017 §7.8.6 · ILAC-G8:09/2019 · JCGM 106:2012 · Eurachem (2021)',
    decisions: [
      {
        id: 'decision-rule-choice',
        decision: 'Regra de Decisão: Aceitação Simples vs. Banda de Guarda vs. Probabilidade',
        theory:
          'Aceitação Simples (w = 0) divide o risco igualmente (PFA até 50% na fronteira); Banda de Guarda (w = g·U, típico g = 1) protege o consumidor garantindo PFA ≤ 2,5%; Limiar de Probabilidade avalia diretamente P(LSL ≤ Y ≤ USL) ≥ p*.',
        impactIfWrong:
          'Usar Aceitação Simples quando o cliente ou norma exige guarda gera risco legal/técnico de liberar produto fora de especificação; usar guarda rígida com U inflacionada rejeita lotes conformes.',
        recommendation:
          'Alinhe a regra previamente com o cliente/norma. Salve a escolha nesta aba para que a declaração de conformidade e o gráfico de densidade constem no relatório final.',
        helpTopic: 'decision_rules_ilac_g8',
      },
      {
        id: 'target-uncertainty',
        decision: 'Comparar U Atual com Incerteza-Alvo (TUR / Horwitz)',
        theory:
          'Uma regra de guarda só funciona operacionalmente se a incerteza U for suficientemente pequena frente à tolerância T (ex.: U ≤ T/6 ou razão tolerância/incerteza adequada).',
        impactIfWrong:
          'Se U consumir grande parte da tolerância, quase todas as peças cairão na zona indeterminada (banda de guarda).',
        recommendation:
          'Verifique o indicador de Incerteza-Alvo; se U estiver acima da meta, identifique na aba Incerteza qual fonte (ou GL baixo) está dominando u_c.',
        helpTopic: 'coverage_factor_k',
      },
    ],
    quickTopics: ['decision_rules_ilac_g8', 'coverage_factor_k', 'power_alpha_beta'],
  },

  analysis_assumptions: {
    id: 'analysis_assumptions',
    stageBadge: 'Etapa 5 · Aba Pressupostos',
    title: 'Guia de Decisão: Revisão Crítica das Premissas do Modelo',
    purpose:
      'Todo modelo estatístico só é válido sob as premissas em que foi construído. Revise cada pressuposto registrado automaticamente antes de emitir o relatório oficial.',
    normativeBasis: 'ISO/IEC 17025 §7.2.2.4 · JCGM 100 · Montgomery (2020)',
    decisions: [
      {
        id: 'audit-assumptions',
        decision: 'Validar que cada premissa listada é verdadeira na prática laboratorial',
        theory:
          'Premissas como homogeneidade do lote (destrutivo), equipe fechada (operador fixo), σ estimado por T/6 ou pooling de variâncias alteram diretamente a validade externa da conclusão.',
        impactIfWrong:
          'Aprovar um relatório contendo uma premissa falsa na bancada (ex.: lote heterogêneo tratado como homogêneo) invalida a conclusão perante auditoria técnica.',
        recommendation:
          'Leia cada item listado abaixo e use os atalhos ? para revisar a teoria de qualquer premissa em dúvida; registre restrições reais no relatório.',
        helpTopic: 'homogeneity_lot',
      },
    ],
    quickTopics: [
      'degrees_of_freedom',
      'fixed_vs_random',
      'homogeneity_lot',
      'variance_pooling',
      'pseudoreplication',
    ],
  },

  step_report: {
    id: 'step_report',
    stageBadge: 'Etapa 6 · Relatório & Assinaturas',
    title: 'Guia de Decisão: Emissão do Relatório Técnico, Assinaturas e Evidências',
    purpose:
      'Monte o relatório rastreável da validação (PDF, DOCX, HTML, JSON, ZIP), revise o texto conclusivo e execute o fluxo de assinaturas eletrônicas segregadas (21 CFR Part 11).',
    normativeBasis: 'ISO/IEC 17025:2017 §7.8 · FDA 21 CFR Part 11',
    decisions: [
      {
        id: 'report-completeness',
        decision: 'Quais seções incluir (Dados Brutos, Fórmulas, Gráficos)',
        theory:
          'Relatórios de validação auditáveis devem permitir que um revisor independente reconstrói os cálculos e confirme os critérios aplicados.',
        impactIfWrong:
          'Omitir fórmulas ou dados brutos sem anexar o Pacote de Evidências (ZIP) dificulta a reprodutibilidade exigida pela ISO/IEC 17025 §7.5.',
        recommendation:
          'Mantenha Fórmulas e Gráficos ativados no PDF/DOCX e exporte também o Pacote de Evidências (ZIP) contendo dados brutos e JSON.',
        helpTopic: 'electronic_signature_audit',
      },
      {
        id: 'signature-segregation',
        decision: 'Fluxo de Assinaturas (Elaboração → Revisão → Aprovação)',
        theory:
          'A segregação de funções garante revisão técnica independente antes da liberação do método para rotina. Qualquer edição posterior invalida automaticamente as assinaturas da versão.',
        impactIfWrong:
          'Assinar sem revisar pendências ("Não avaliado" ou avisos críticos de GL) transfere responsabilidade técnica sem respaldo estatístico.',
        recommendation:
          'Gere a prévia final, confira veredito global e avisos de GL, e colete as 3 assinaturas em ordem (Elaboração → Revisão → Aprovação) antes de bloquear na Etapa 7.',
        helpTopic: 'electronic_signature_audit',
      },
    ],
    quickTopics: ['electronic_signature_audit', 'acceptance_criteria_hierarchy', 'decision_rules_ilac_g8'],
  },

  step_audit: {
    id: 'step_audit',
    stageBadge: 'Etapa 7 · Auditoria, Versões & Bloqueio',
    title: 'Guia de Decisão: Aprovação Formal, Bloqueio de Versão e Custódia',
    purpose:
      'Valide a integridade criptográfica (hash-chain) de todo o histórico da validação, aprove e bloqueie a versão vigente ou abra uma nova revisão controlada quando houver mudanças.',
    normativeBasis: 'ISO/IEC 17025 §7.5 & §7.11 · FDA 21 CFR Part 11 · ALCOA+',
    decisions: [
      {
        id: 'approve-lock',
        decision: 'Aprovar e Bloquear Versão Vigente',
        theory:
          'O bloqueio torna medições, critérios, delineamento e relatório imutáveis na versão aprovada, preservando o registro técnico congelado para inspeções futuras.',
        impactIfWrong:
          'Deixar validações aprovadas em aberto permite edições acidentais que quebram a coerência entre o PDF entregue e o banco de dados.',
        recommendation:
          'Confirme os 7 itens do checklist de prontidão e a cadeia de auditoria íntegra antes de aprovar e bloquear.',
        helpTopic: 'electronic_signature_audit',
      },
      {
        id: 'new-version-anchor',
        decision: 'Criar Nova Versão vs. Exportar Manifesto Âncora (Custódia Externa)',
        theory:
          'Se houver recalibração, nova matriz ou revalidação, cria-se uma nova versão (v2, v3...) preservando integralmente o snapshot da versão anterior. O Manifesto Âncora grava o hash raiz para verificação externa.',
        impactIfWrong:
          'Sobrescrever estudos antigos apaga o histórico regulatório; depender apenas do armazenamento local do navegador expõe a perda de dados.',
        recommendation:
          'Exporte sempre o Manifesto Âncora (JSON) e o Backup/ZIP de evidências após cada aprovação.',
        helpTopic: 'electronic_signature_audit',
      },
    ],
    quickTopics: ['electronic_signature_audit', 'outliers_data_integrity'],
  },
};
