/**
 * Base de Conhecimento Estatístico e Metrológico Contextual (Ajuda "?").
 *
 * Fornece teoria rigorosa, fórmulas, impacto prático no estudo, exemplos numéricos
 * (com foco em ensaios destrutivos, dimensionais, analíticos e de atributo) e
 * estratégias de mitigação normativa.
 */

export type GlossaryTopicId =
  | 'degrees_of_freedom'
  | 'welch_satterthwaite'
  | 'coverage_factor_k'
  | 'chi2_sigma_ci'
  | 'nested_destructive'
  | 'gage_rr_crossed'
  | 'fixed_vs_random'
  | 'variance_pooling'
  | 'power_alpha_beta'
  | 'monte_carlo_jcgm101'
  | 'verification_vs_validation'
  | 'homogeneity_lot'
  | 'attribute_kappa_ci'
  | 'tost_equivalence'
  | 'post_hoc_tukey_dunnett'
  | 'pseudoreplication'
  | 'carryover_order_effect'
  | 'split_plot_ancova';

export interface GlossaryEntry {
  id: GlossaryTopicId;
  title: string;
  symbol?: string;
  category:
    | 'Delineamento'
    | 'Incerteza & GL'
    | 'Destrutivos & Dimensionais'
    | 'Testes & Decisão';
  summary: string;
  theory: string;
  formula?: string;
  impactOnStudy: string;
  practicalExample: string;
  whatToDo: string[];
  references: string[];
  relatedTopics?: GlossaryTopicId[];
}

export const STATISTICAL_GLOSSARY: Record<GlossaryTopicId, GlossaryEntry> = {
  degrees_of_freedom: {
    id: 'degrees_of_freedom',
    title: 'Graus de Liberdade (GL)',
    symbol: 'ν (ou df)',
    category: 'Incerteza & GL',
    summary:
      'Número de informações independentes disponíveis para estimar uma variância ou desvio-padrão após estimar as médias do modelo.',
    theory:
      'Cada vez que calculamos uma média a partir de n observações, perdemos 1 grau de liberdade porque o último desvio fica matematicamente determinado pela soma zero dos resíduos. Em delineamentos multifatoriais (ANOVA cruzada ou aninhada), cada fonte de variação — repetibilidade, dias, operadores, amostras ou peças — possui seu próprio grau de liberdade independente. Um N total grande NÃO garante graus de liberdade altos em todos os componentes.',
    formula: 'ν_simples = n − 1  |  ν_repet = grupos · (n − 1)  |  EP(s)/s ≈ 1 / √(2·ν)',
    impactOnStudy:
      'Graus de liberdade baixos (ν ≤ 3) são frequentemente o maior detrator em validações destrutivas e dimensionais: eles tornam o desvio-padrão amostral altamente instável, explodem o fator de abrangência k (t de Student), alargam os intervalos de confiança de %GRR e podem reprovar métodos tecnicamente bons ou mascarar falhas reais.',
    practicalExample:
      'Um laboratório executa 30 medições como 2 dias × 15 réplicas: ν_repet = 28 (ótimo), mas ν_dias = 1 (crítico!). Se a variação entre dias for relevante, o modelo inteiro perde estabilidade. Já 6 dias × 2 réplicas usa apenas 12 medições (60% mais barato) e entrega ν_repet = 6 e ν_dias = 5.',
    whatToDo: [
      'Priorize distribuir ensaios em mais grupos independentes (dias, lotes, amostras ou peças) em vez de acumular réplicas no mesmo bloco.',
      'Busque ν ≥ 10 (e idealmente ≥ 15) nos componentes dominantes da variância.',
      'Se não for possível ampliar N por custo ou destruição da amostra, documente a restrição e combine estratégias: pooling de variâncias, fator fixo, histórico Tipo B ou Monte Carlo (JCGM 101).',
    ],
    references: [
      'JCGM 100:2008 (GUM), Anexo G',
      'Montgomery, D. C. (2020) — Design and Analysis of Experiments',
      'ISO 5725-2:2019 — Precisão de métodos de medição',
    ],
    relatedTopics: ['welch_satterthwaite', 'chi2_sigma_ci', 'coverage_factor_k'],
  },

  welch_satterthwaite: {
    id: 'welch_satterthwaite',
    title: 'Graus de Liberdade Efetivos (Welch–Satterthwaite)',
    symbol: 'ν_eff',
    category: 'Incerteza & GL',
    summary:
      'Equação que combina os graus de liberdade de várias fontes de variância/incerteza em um único grau de liberdade efetivo para a incerteza combinada.',
    theory:
      'Quando a variância total é uma soma ou combinação linear de múltiplos componentes (como u_c² = u₁² + u₂² ou σ²_GRR = σ²_EV + σ²_AV), cada fonte tem um ν_i diferente. A aproximação de Welch–Satterthwaite pondera cada ν_i pela 4ª potência da contribuição daquela fonte. Consequentemente, se a fonte dominante tiver ν pequeno (ex.: ν_operador = 2), ela "puxa" o ν_eff inteiro para baixo.',
    formula: 'ν_eff = u_c⁴ / Σ (u_i⁴ / ν_i)',
    impactOnStudy:
      'É exatamente por causa de Welch–Satterthwaite que modelos de Gage R&R e ANOVA aninhada falham ou geram incertezas gigantescas: mesmo com 90 medições (ν_repet = 60), se a diferença entre 3 operadores (ν_A = 2) dominar a variância, ν_eff desaba para perto de 2 ou 3, fazendo k saltar de 2,0 para > 3,18.',
    practicalExample:
      'Se u_repet = 0,20 (ν = 30) e u_operador = 0,40 (ν = 2), então u_c = 0,447 e ν_eff = 0,447⁴ / (0,20⁴/30 + 0,40⁴/2) ≈ 3,1! O fator k a 95% sobe de 2,00 para 3,18 (+59% na incerteza expandida).',
    whatToDo: [
      'Identifique na decomposição de variância qual componente domina u_c² — aumente os GL justamente daquele componente.',
      'Se ν_eff < 10, execute a Simulação de Monte Carlo (JCGM 101) na aba Análise → Incerteza, pois a aproximação de Welch–Satterthwaite pode superestimar ou distorcer o intervalo de abrangência.',
      'Em fontes Tipo B (certificados/histórico robusto), informe ν adequadamente (ou ∞ quando a incerteza da incerteza for desprezível).',
    ],
    references: [
      'JCGM 100:2008 (GUM), Cláusula G.4',
      'JCGM 101:2008 (GUM Suplemento 1 — Monte Carlo)',
      'Burdick, Borror & Montgomery (2005) — Design and Analysis of Gauge R&R Studies',
    ],
    relatedTopics: ['degrees_of_freedom', 'coverage_factor_k', 'monte_carlo_jcgm101'],
  },

  coverage_factor_k: {
    id: 'coverage_factor_k',
    title: 'Fator de Abrangência (k) e Inflação da Incerteza',
    symbol: 'k = t(1 − α/2, ν_eff)',
    category: 'Incerteza & GL',
    summary:
      'Multiplicador aplicado à incerteza padrão combinada (u_c) para obter a incerteza expandida (U = k·u_c) no nível de confiança desejado (ex.: 95%).',
    theory:
      'Muitos profissionais assumem k = 2 automaticamente. Porém, k = 1,96 (≈ 2,0) só vale quando a distribuição resultante é normal com ν_eff muito alto (ν ≥ 30 a ∞). Com poucos graus de liberdade, as caudas da distribuição t de Student ficam muito mais pesadas para compensar a incerteza da própria estimativa do desvio-padrão.',
    formula: 'U = k · u_c  |  ν=2 → k=4,30 (+119%) | ν=5 → k=2,57 (+31%) | ν=10 → k=2,23 (+14%) | ν=30 → k=2,04',
    impactOnStudy:
      'Um k inflacionado aumenta diretamente a zona de guarda (guard band) na regra de decisão ISO/IEC 17025 (ILAC G8). Isso pode fazer um método com boa precisão ser reprovado contra a tolerância ou exigir especificações irreais de equipamento.',
    practicalExample:
      'Um método dimensional tem u_c = 0,010 mm e tolerância ±0,025 mm. Com ν_eff = 20 (k = 2,09), U = 0,021 mm (APROVADO). Se o mesmo método for validado com apenas ν_eff = 3 (k = 3,18), U sobe para 0,032 mm (REPROVADO por falta de dados, não por defeito do instrumento!).',
    whatToDo: [
      'Planeje o delineamento para atingir ν_eff ≥ 10 (mantendo a penalidade em k abaixo de ~14%).',
      'Quando ν_eff < 10 for inevitável, compare o intervalo analítico GUM com a Simulação de Monte Carlo (JCGM 101).',
      'Avalie se dados históricos estáveis (cartas de controle) podem complementar a estimativa de repetibilidade.',
    ],
    references: [
      'JCGM 100:2008 (GUM), Cláusula 6 e Tabela G.2',
      'ILAC-G8:09/2019 — Guidelines on Decision Rules and Statements of Conformity',
    ],
    relatedTopics: ['welch_satterthwaite', 'degrees_of_freedom', 'monte_carlo_jcgm101'],
  },

  chi2_sigma_ci: {
    id: 'chi2_sigma_ci',
    title: 'Incerteza do Desvio-Padrão (IC via χ²) e Erro Relativo',
    symbol: 'IC 95% (σ) & EP(s)/s',
    category: 'Incerteza & GL',
    summary:
      'Mostra o quanto o desvio-padrão real do método (σ) pode divergir do desvio-padrão amostral (s) medido no experimento.',
    theory:
      'A variância amostral s² segue uma distribuição Qui-Quadrado escalada: ν·s²/σ² ~ χ²(ν). Como a curva χ² é fortemente assimétrica à direita quando ν é pequeno, o limite superior para o verdadeiro σ é muito maior do que s. Além disso, o erro relativo padrão da estimativa de s é aproximado por 1/√(2ν).',
    formula: '√(ν / χ²_{0,975; ν}) · s  ≤  σ  ≤  √(ν / χ²_{0,025; ν}) · s',
    impactOnStudy:
      'É a tradução mais honesta do risco amostral: com poucos GL, você pode ter "sorte" na validação (medir s pequeno) e o método falhar na rotina, ou ter "azar" (medir s grande) e reprovar um método ótimo.',
    practicalExample:
      'Com ν = 2 (n = 3 réplicas), o IC 95% de σ vai de 0,52·s até 6,28·s — o desvio real pode ser mais de 6× maior do que o observado! Com ν = 10, a faixa cai para [0,70·s ; 1,75·s]. Com ν = 30, estabiliza em [0,80·s ; 1,34·s].',
    whatToDo: [
      'Antes de ir à bancada, observe os multiplicadores [mín× ; máx×] exibidos no Painel de Risco de Delineamento.',
      'Defina um erro relativo aceitável para s (em geral ≤ 20% a 25%, o que exige ν ≥ 8 a 13).',
      'Em ensaios repetitivos de baixo custo, busque ν ≥ 15 para estreitar a faixa de σ.',
    ],
    references: [
      'ISO 5725-2:2019 — Precisão das estimativas de repetibilidade e reprodutibilidade',
      'Eurachem / CITAC Guide (2014) — The Fitness for Purpose of Analytical Methods',
    ],
    relatedTopics: ['degrees_of_freedom', 'variance_pooling'],
  },

  nested_destructive: {
    id: 'nested_destructive',
    title: 'Delineamento Aninhado em Ensaios Destrutivos',
    symbol: 'ANOVA Aninhada: A → B(A) → E',
    category: 'Destrutivos & Dimensionais',
    summary:
      'Estrutura experimental obrigatória quando cada corpo de prova é destruído ou alterado na medição, impedindo repetir o ensaio na mesma peça.',
    theory:
      'Diferente do Gage R&R cruzado (onde todos os operadores medem as mesmas peças), em ensaios destrutivos (tração, resistência de fio de sutura, compressão, dissolução, teores por abertura total) cada operador recebe amostras/corpos de prova exclusivos: B está aninhado em A — notação B(A). O erro residual E engloba simultaneamente a repetibilidade do equipamento e a variação intrínseca entre corpos de prova da mesma amostra.',
    formula: 'ν_E = a·b·(n − 1)  |  ν_B(A) = a·(b − 1)  |  ν_A = a − 1',
    impactOnStudy:
      'É o cenário que mais sofre com colapso de graus de liberdade: (1) se b = 1 amostra/operador, ν_B(A) = 0 e o componente entre amostras torna-se inestimável; (2) com poucos operadores (a = 2 ou 3) e poucas amostras por operador (b = 2), o denominador do teste F e a equação de Satterthwaite perdem potência, gerando variâncias negativas truncadas em zero ou ICs enormes.',
    practicalExample:
      'Em um ensaio destrutivo com 2 operadores × 2 amostras × 2 corpos de prova (N = 8): ν_E = 4, ν_B(A) = 2 e ν_A = 1. Apenas subindo para 3 operadores × 4 amostras × 3 corpos de prova (N = 36), ν_E salta para 24 e ν_B(A) para 9, estabilizando o modelo.',
    whatToDo: [
      'No Delineamento, priorize aumentar amostras por operador (b ≥ 5–6) com n = 2–3 CPs (use o Otimizador Automático de GL em 1 clique).',
      'Na etapa Análise → Parâmetros (card Modelagem Estatística Destrutiva), habilite o Pooling condicional de B(A) (p > 0,25) quando o lote for homogêneo para multiplicar os GL do denominador do teste F.',
      'Se a equipe for fechada (2–3 técnicos fixos), selecione Efeito de Operador = Fixo para testar viés sistemático via ANOVA F sem inflar σ²_GRR por ν_A = 1–2.',
      'Ative o método de IC MLS (Burdick & Graybill / Ting et al.) para intervalos de confiança robustos com GL baixos e valide a incerteza final via Monte Carlo (JCGM 101).',
    ],
    references: [
      'Montgomery, D. C. (2020) — Cap. 14: Nested and Split-Plot Designs',
      'AIAG MSA 4th Ed. (2010) — Seção de Estudos Destrutivos Aninhados',
      'Burdick, Borror & Montgomery (2005)',
    ],
    relatedTopics: ['homogeneity_lot', 'fixed_vs_random', 'welch_satterthwaite'],
  },

  gage_rr_crossed: {
    id: 'gage_rr_crossed',
    title: 'Gage R&R Cruzado (Dimensional / Não Destrutivo)',
    symbol: 'p peças × a operadores × n réplicas',
    category: 'Destrutivos & Dimensionais',
    summary:
      'Delineamento clássico para ensaios dimensionais e físicos não destrutivos onde todas as peças são medidas por todos os operadores em múltiplas réplicas.',
    theory:
      'O modelo ANOVA de dois fatores com interação decompõe a variância total em: Equipamento/Repetibilidade (EV), Operador (AV), Interação Peça×Operador (PA) e Peça-a-Peça (PV). Embora gere muitos graus de liberdade para repetibilidade (ν_E = p·a·(n−1)), os graus de liberdade de Peças (ν_P = p−1) e sobretudo de Operadores (ν_A = a−1) são estruturalmente pequenos.',
    formula: 'ν_E = p·a·(n−1)  |  ν_PA = (p−1)(a−1)  |  ν_P = p−1  |  ν_A = a−1',
    impactOnStudy:
      'Dois problemas críticos ocorrem quando GL é ignorado no Gage R&R: (1) com poucas peças (p < 10), ν_P é baixo e a estimativa de PV oscila muito, distorcendo %GRR sobre Variação Total e o número de categorias distintas (ndc); (2) mesmo no padrão ouro AIAG (10×3×3 = 90 medições), ν_A = 2! Se houver diferença significativa entre operadores, a estimativa de reprodutibilidade (AV) terá incerteza gigantesca.',
    practicalExample:
      'Com 5 peças × 2 operadores × 2 réplicas (20 leituras): ν_E = 10, mas ν_P = 4 (erro de 35% em PV) e ν_A = 1 (erro de 71% em AV!). Subindo para 10 peças × 3 operadores × 3 réplicas (90 leituras), ν_E = 60, ν_PA = 18 e ν_P = 9 — porém ν_A continua sendo 2.',
    whatToDo: [
      'Mantenha p ≥ 10 peças cobrindo a variação real do processo (incluindo peças perto dos limites de tolerância) para estabilizar %GRR e ndc.',
      'Para ensaios de conformidade a uma especificação, priorize avaliar %GRR sobre Tolerância (%Tol = 6·σ_GRR / Tol), que não sofre a instabilidade de ν_P.',
      'Se a interação Peça×Operador não for significativa (p > 0,25), o modelo ANOVA reduzido faz o pooling da interação com o erro residual, ganhando GL.',
      'Quando o laboratório possui apenas 2–3 operadores fixos, interprete a diferença entre eles como efeito fixo (treinamento/padronização) em vez de extrapolar para uma população infinita.',
    ],
    references: [
      'AIAG MSA 4th Edition (2010) — Measurement Systems Analysis',
      'ISO 22514-7:2021 — Capability of Measurement Processes',
      'Burdick, Borror & Montgomery (2005)',
    ],
    relatedTopics: ['fixed_vs_random', 'welch_satterthwaite', 'degrees_of_freedom'],
  },

  fixed_vs_random: {
    id: 'fixed_vs_random',
    title: 'Fator Fixo vs. Fator Aleatório (ex.: 2 ou 3 Operadores)',
    symbol: 'Efeito Fixo vs. Componente Aleatório',
    category: 'Destrutivos & Dimensionais',
    summary:
      'Escolha de modelagem que define se os níveis testados (ex.: os 2 analistas do laboratório) representam todo o universo existente ou uma amostra de uma população infinita.',
    theory:
      'Na ANOVA de efeitos aleatórios, assume-se que os operadores testados são uma amostra sorteada de uma grande população de operadores futuros; logo, estima-se uma variância populacional σ²_A com ν_A = a − 1 graus de liberdade. Com apenas 2 ou 3 operadores (ν_A = 1 ou 2), essa extrapolação gera intervalos de confiança absurdamente largos. Já em um modelo de efeito fixo (quando TODOS os técnicos qualificados da bancada participam do estudo), você compara diretamente o viés/diferença entre aqueles operadores específicos sem inflar a variância com ν_A = 1.',
    formula: 'Aleatório: σ²_A com ν = a − 1  |  Fixo: compara médias μ₁, μ₂, ..., μ_a diretamente (teste F contra MS_E)',
    impactOnStudy:
      'Tratar 2 operadores como "fator aleatório" quando o laboratório só tem aqueles 2 analistas é uma das maiores causas de reprovação artificial de métodos por colapso de ν_eff.',
    practicalExample:
      'Um laboratório dimensional possui exatamente 2 metrologistas certificados. Se modelados como fator aleatório, ν_A = 1 e k pode saltar para 12,7. Tratando como fator fixo, testa-se se há viés sistemático entre o Operador 1 e o Operador 2 (usando ν_E alto); se não houver diferença significativa, ambos operam de forma equivalente; se houver, corrige-se via treinamento ou calibração de procedimento.',
    whatToDo: [
      'Se todos os operadores/equipamentos do laboratório participam da validação, documente no protocolo que o fator é FIXO.',
      'Se o método será transferido para dezenas de operadores desconhecidos no futuro, o fator é ALEATÓRIO — nesse caso, inclua mais operadores (a ≥ 4–5) ou substitua/combine com múltiplos dias/corridas.',
      'Registre essa justificativa explicitamente na seção de pressupostos do relatório ISO/IEC 17025.',
    ],
    references: [
      'Montgomery, D. C. (2020) — Cap. 13: Experiments with Random Factors',
      'ISO 5725-3:2023 — Medidas intermediárias de precisão',
    ],
    relatedTopics: ['gage_rr_crossed', 'nested_destructive', 'welch_satterthwaite'],
  },

  variance_pooling: {
    id: 'variance_pooling',
    title: 'Variância Agrupada (Pooled Variance)',
    symbol: 's²_pool & ν_pool = N − k',
    category: 'Incerteza & GL',
    summary:
      'Técnica estatística que combina as variâncias de múltiplos níveis ou grupos homogêneos para multiplicar os graus de liberdade.',
    theory:
      'Quando um método é avaliado em k níveis de concentração ou faixa (ex.: baixo, médio, alto) e a dispersão é constante ao longo da faixa (homocedasticidade verificada por Cochran ou Levene), cada nível fornece uma estimativa independente da mesma variância σ². Combinando as somas de quadrados ponderadas pelos graus de liberdade individuais, os GL se somam diretamente.',
    formula: 's²_pool = Σ[(n_i − 1)·s_i²] / Σ(n_i − 1)  |  ν_pool = Σ(n_i − 1) = N − k',
    impactOnStudy:
      'Permite transformar um experimento aparentemente "pobre" por nível (ex.: 3 réplicas → ν = 2) em uma estimativa altamente estável sem fazer nenhum ensaio adicional!',
    practicalExample:
      'Um método analítico avalia 5 níveis com 3 réplicas cada (N = 15). Isoladamente, cada nível tem ν = 2 (k = 4,30; erro de 50% em s). Com homocedasticidade confirmada, o pooling gera ν_pool = 5 × 2 = 10 (k cai para 2,23 e o erro em s cai para 22%).',
    whatToDo: [
      'Verifique primeiro o teste de homogeneidade de variâncias (Cochran / Levene) na aba Controle de Qualidade.',
      'Se a variância crescer proporcionalmente à concentração (CV% constante / heterocedástico), aplique o pooling sobre o desvio-padrão relativo (CV_pool) ou em escala logarítmica, e não sobre o desvio absoluto.',
    ],
    references: [
      'Eurachem / CITAC Guide (2014) — Precision estimation across concentration levels',
      'ICH Q2(R2) (2023) — Validation of Analytical Procedures',
    ],
    relatedTopics: ['degrees_of_freedom', 'chi2_sigma_ci'],
  },

  power_alpha_beta: {
    id: 'power_alpha_beta',
    title: 'Poder Estatístico (1 − β) e Riscos α e β',
    symbol: 'α (Produtor) | β (Consumidor) | 1 − β (Poder)',
    category: 'Testes & Decisão',
    summary:
      'Quantifica as duas probabilidades de erro ao decidir se um método é válido: reprovar um método bom (α) ou aprovar um método com erro real (β).',
    theory:
      'Em todo teste de hipótese (como teste t de viés/recuperação, ANOVA ou equivalência TOST): α é o nível de significância (usualmente 5%), que representa o risco de rejeitar um método na verdade conforme. Já β é o erro Tipo II: a chance de o experimento NÃO detectar um erro real igual ao efeito mínimo relevante (Δ). O Poder Estatístico é 1 − β (padrão mínimo recomendado: 80%, ideal: 90%).',
    formula: 'Poder = 1 − β = P(Rejeitar H₀ | H₁ verdadeira para efeito Δ e desvio σ)',
    impactOnStudy:
      'Um delineamento com poucos dados e poder baixo (ex.: 35%) é perigoso para a qualidade: significa que há 65% de probabilidade de o laboratório APROVAR um método que possui viés real (risco do consumidor β = 65%), simplesmente porque o teste não teve força estatística para enxergar o desvio.',
    practicalExample:
      'Para detectar um viés de 1,0×σ com α = 5% e poder de 80%, são necessários cerca de n = 10 ensaios. Se o laboratório fizer apenas n = 3, o poder despenca para ~20% — ou seja, 80% de chance de deixar passar um método enviesado!',
    whatToDo: [
      'Configure um efeito mínimo detectável (Δ) tecnicamente realista (ligado ao Erro Máximo Admissível da norma, não um número arbitrário).',
      'Garanta Poder ≥ 80% (β ≤ 20%) na Curva de Poder antes de iniciar a coleta.',
      'Para provar que um método NÃO tem viés relevante (em vez de apenas "não provar que tem viés"), prefira o critério de equivalência TOST.',
    ],
    references: [
      'Chow, Shao & Wang (2008) — Sample Size Calculations in Clinical Research',
      'Montgomery, D. C. (2020) — Power and Sample Size Determination',
      'JCGM 106:2012 — Role of measurement uncertainty in conformity assessment',
    ],
    relatedTopics: ['tost_equivalence', 'degrees_of_freedom'],
  },

  monte_carlo_jcgm101: {
    id: 'monte_carlo_jcgm101',
    title: 'Simulação de Monte Carlo (GUM Suplemento 1)',
    symbol: 'JCGM 101 (MCM)',
    category: 'Incerteza & GL',
    summary:
      'Método numérico que propaga distribuições de probabilidade exatas (incluindo t de Student com ν baixo) sem depender da aproximação linear de Welch–Satterthwaite.',
    theory:
      'A abordagem clássica do GUM (JCGM 100) aproxima o modelo de medição por série de Taylor de 1ª ordem e presume que a grandeza de saída segue uma distribuição Normal ou t com ν_eff aproximado por Welch–Satterthwaite. Quando existem poucos graus de liberdade (ν < 10), fontes assimétricas ou não linearidades, o JCGM 101 (Suplemento 1 do GUM) sorteia milhares de realizações aleatórias diretamente das distribuições reais de cada fonte (t de Student com ν exato para Tipo A; retangular/triangular/normal para Tipo B) e obtém o menor intervalo de abrangência de 95%.',
    formula: 'Y^(r) = f(X₁^(r), X₂^(r), ..., X_m^(r)), para r = 1..M (M ≥ 10.000)',
    impactOnStudy:
      'É o recurso normativo oficial (aceito por ISO/IEC 17025, INMETRO e FDA) para evitar distorções e superestimações causadas por Welch–Satterthwaite quando ν é baixo em ensaios caros ou destrutivos.',
    practicalExample:
      'Em um orçamento com repetibilidade Tipo A (ν = 4) combinada com resolução retangular dominante do instrumento, Welch–Satterthwaite pode gerar k artificialmente alto ou impreciso. A simulação de Monte Carlo (já disponível no ValidaMétodo na aba Análise → Incerteza) valida numericamente se o intervalo GUM atende à tolerância d_I.',
    whatToDo: [
      'Sempre que ν_eff < 10 no orçamento de incerteza, execute o botão "Simular GUM Suplemento 1 (Monte Carlo)" na etapa de Análise.',
      'Se o intervalo GUM falhar na validação numérica (|Δ| > d_I), reporte oficialmente o intervalo de abrangência obtido por Monte Carlo.',
    ],
    references: [
      'JCGM 101:2008 — Evaluation of measurement data — Supplement 1 to the GUM: Propagation of distributions using a Monte Carlo method',
    ],
    relatedTopics: ['welch_satterthwaite', 'coverage_factor_k', 'nested_destructive'],
  },

  verification_vs_validation: {
    id: 'verification_vs_validation',
    title: 'Verificação (7.2.1.5) vs. Validação (7.2.2)',
    symbol: 'ISO/IEC 17025',
    category: 'Testes & Decisão',
    summary:
      'Define o rigor amostral exigido: validar um método novo exige estimar a precisão do zero (ν alto); verificar um método normalizado permite espaços amostrais mais enxutos.',
    theory:
      'Na Validação completa (método desenvolvido internamente, modificado ou fora de escopo — ISO 17025 §7.2.2), o laboratório precisa caracterizar todas as características de desempenho do zero, o que exige mais graus de liberdade (ex.: CLSI EP05 com 20 dias). Na Verificação de método normalizado (ISO 17025 §7.2.1.5), o desempenho já foi demonstrado pela norma ou fabricante; o laboratório apenas comprova que consegue atingir aquele desempenho sob suas condições (ex.: CLSI EP15 com 5 dias × 5 réplicas), testando a variância obtida contra a variância declarada via Qui-Quadrado.',
    impactOnStudy:
      'Aplicar critérios de validação completa a uma verificação simples pode inflar custos sem necessidade; inversamente, usar um espaço amostral enxuto de verificação em um método novo/modificado gera alto risco de auditoria e falhas de modelo.',
    practicalExample:
      'Na verificação CLSI EP15-A3 (5 dias × 5 réplicas), ν_dias = 4 é normativamente aceito porque se calcula o limite superior de verificação (UVL) a partir do desvio-padrão declarado pelo fabricante/norma.',
    whatToDo: [
      'Confirme na Etapa 1 (Método) se o estudo é "Validação" ou "Verificação de método normalizado".',
      'Em verificações, registre os valores de referência da norma/fabricante nos critérios de aceitação.',
    ],
    references: [
      'ABNT NBR ISO/IEC 17025:2017 — Cláusulas 7.2.1.5 e 7.2.2',
      'CLSI EP15-A3 (Verificação) vs. CLSI EP05-A3 (Validação)',
    ],
    relatedTopics: ['degrees_of_freedom', 'power_alpha_beta'],
  },

  homogeneity_lot: {
    id: 'homogeneity_lot',
    title: 'Homogeneidade de Lote em Ensaios Destrutivos',
    symbol: 'σ²_lote vs. σ²_método',
    category: 'Destrutivos & Dimensionais',
    summary:
      'Condição crítica em ensaios destrutivos: se os corpos de prova não forem homogêneos, a variação do material é confundida com imprecisão do método.',
    theory:
      'Como não se pode medir o mesmo corpo de prova duas vezes em um ensaio destrutivo, a variância residual observada é na verdade σ²_observado = σ²_repetibilidade + σ²_corpo_de_prova. Se o lote utilizado na validação tiver alta heterogeneidade, o método parecerá impreciso mesmo sendo excelente, além de exigir mais amostras por operador para separar sublotes.',
    formula: 's²_E(destrutivo) ≈ σ²_equipamento + σ²_entre_corpos_de_prova',
    impactOnStudy:
      'Muitos modelos destrutivos falham na validação não por deficiência do equipamento, mas porque a variação intrínseca dos corpos de prova consumiu toda a tolerância e distorceu a ANOVA aninhada.',
    practicalExample:
      'Em ensaios de tração de fios cirúrgicos ou resistência mecânica de lotes industriais, retirar corpos de prova consecutivos de uma única bobina/lote homogêneo (e aleatorizá-los entre os operadores) evita atribuir variação entre bobinas à reprodutibilidade dos operadores.',
    whatToDo: [
      'Selecione um lote comprovadamente homogêneo (ou material de referência) para o estudo de precisão destrutiva.',
      'Aleatorize rigorosamente a distribuição dos corpos de prova entre operadores (usando a ordem gerada pela semente do plano).',
      'Documente a evidência de homogeneidade do lote na aba de relatório (ISO 13528 / Guia ISO 35).',
    ],
    references: [
      'ISO 13528:2022 — Anexo B (Testes de homogeneidade)',
      'ABNT NBR ISO 17034 / Guia ISO 35 — Materiais de referência',
    ],
    relatedTopics: ['nested_destructive', 'degrees_of_freedom'],
  },

  attribute_kappa_ci: {
    id: 'attribute_kappa_ci',
    title: 'Precisão em Estudos de Atributo (Kappa e Limítrofes)',
    symbol: 'κ & IC Clopper–Pearson',
    category: 'Testes & Decisão',
    summary:
      'Em inspeções qualitativas (passa/falha, presença/ausência), o tamanho amostral controla a largura do intervalo de confiança da taxa de acerto e do índice Kappa.',
    theory:
      'Dados de atributo carregam muito menos informação por observação do que dados contínuos. Por isso, enquanto 15 medições contínuas podem dar boa precisão, 15 itens qualitativos produzem intervalos de confiança binomiais (Clopper–Pearson) extremamente largos. Além disso, a composição da amostra precisa incluir itens limítrofes (próximos à fronteira de aceitação) para testar a real capacidade discriminatória dos avaliadores.',
    formula: 'IC exato binomial (Clopper–Pearson) para p = acertos / N_itens',
    impactOnStudy:
      'Com apenas 10 ou 15 itens, mesmo acertando 90% na amostra, o limite inferior do IC 95% cai para ~55–68% — inviabilizando aprovar o método qualitativo com segurança.',
    practicalExample:
      'Para 90% de concordância observada: com N = 10 itens, o IC 95% é [55,5% ; 99,7%]; com N = 30 itens, estreita para [73,5% ; 97,9%]; com N = 50 itens (padrão ouro AIAG MSA), chega a [78,2% ; 96,7%].',
    whatToDo: [
      'Use ao menos 30 itens (idealmente 50, conforme AIAG MSA) com 2 a 3 avaliadores e 2 a 3 réplicas cegas.',
      'Inclua entre 20% e 30% de amostras limítrofes (borderline) e garanta cegamento completo da referência.',
    ],
    references: [
      'AIAG MSA 4th Ed. (2010) — Attribute Measurement Systems Analysis',
      'Fleiss, Levin & Paik (2003) — Statistical Methods for Rates and Proportions',
    ],
    relatedTopics: ['power_alpha_beta'],
  },

  tost_equivalence: {
    id: 'tost_equivalence',
    title: 'Teste de Equivalência (TOST) vs. Teste de Diferença',
    symbol: 'TOST (−Δ , +Δ)',
    category: 'Testes & Decisão',
    summary:
      'Inverte o ônus da prova estatística: em vez de assumir que o método é bom até provar erro, exige evidência positiva de que o viés está dentro da margem aceitável ±Δ.',
    theory:
      'No teste t tradicional (H₀: viés = 0), um experimento com poucos dados (GL baixos e poder fraco) raramente rejeita H₀ — premiando estudos mal planejados! No TOST (Two One-Sided Tests), a hipótese nula é que o método é NÃO equivalente (|viés| ≥ Δ). Só se aprova o método se o IC de 90% do viés estiver inteiramente contido dentro de (−Δ, +Δ).',
    formula: 'Aprova se:  −Δ  <  IC_90%(viés)  <  +Δ',
    impactOnStudy:
      'No TOST, ter graus de liberdade baixos alarga o IC de 90% (via t de Student), tornando impossível aprovar o método se o espaço amostral for pequeno demais — protegendo o laboratório contra falsas aprovações.',
    practicalExample:
      'Se a margem de equivalência é ±2,0% e o viés observado é +0,4% com s = 0,8%: com n = 3 (ν = 2), o IC 90% vai de −0,95% a +1,75% (quase estoura); com n = 10 (ν = 9), estreita para [−0,06% ; +0,86%], aprovando com folga.',
    whatToDo: [
      'Defina a margem de equivalência Δ baseada na tolerância analítica/normativa antes da coleta.',
      'Use o cálculo de tamanho amostral TOST no planejamento para garantir poder ≥ 80% de comprovar a equivalência.',
    ],
    references: [
      'Schuirmann, D. J. (1987) — A comparison of the Two One-Sided Tests Procedure',
      'USP <1220> / <1033> — Analytical Procedure Lifecycle & Equivalence Testing',
    ],
    relatedTopics: ['power_alpha_beta', 'degrees_of_freedom'],
  },

  post_hoc_tukey_dunnett: {
    id: 'post_hoc_tukey_dunnett',
    title: 'Comparações Múltiplas Pós-ANOVA (Tukey HSD & Dunnett)',
    symbol: 'q(k, ν) & d(m, ν)',
    category: 'Testes & Decisão',
    summary:
      'Quando a ANOVA indica diferença entre grupos (p < 0,05), identifica exatamente QUAIS operadores, lotes ou níveis diferem entre si sem inflar o erro Tipo I.',
    theory:
      'Executar vários testes t par-a-par após a ANOVA infla rapidamente a taxa de falso positivo global (com 5 grupos há 10 pares e o erro global sobe para ~40%). O teste de Tukey–Kramer HSD usa a distribuição da Amplitude Estudentizada Q(k, ν) para controlar o erro familiar em α para TODOS os pares (e gera letras de agrupamento CLD: A, B, AB). Já o teste de Dunnett compara vários grupos exclusivamente contra um controle/padrão de referência, sendo mais poderoso do que Tukey quando o objetivo é validar lotes ou modificações frente a uma referência.',
    formula: 'Tukey: q = |x̄_i − x̄_j| / √[(MS_E/2)·(1/n_i + 1/n_j)]  |  Dunnett: t = |x̄_i − x̄_0| / √[MS_E·(1/n_i + 1/n_0)]',
    impactOnStudy:
      'Em vez de apenas saber "existe diferença entre operadores", você descobre objetivamente que "Op1 e Op2 são equivalentes (grupo A), enquanto Op3 apresenta viés positivo (grupo B)", direcionando treinamento ou ajuste de equipamento com precisão.',
    practicalExample:
      'Em um ensaio com 3 operadores (n = 5 cada), a ANOVA acusa p = 0,002. O Tukey HSD revela: Op3 vs Op1 (p < 0,001, dif = +2,1), Op3 vs Op2 (p < 0,001, dif = +2,0) e Op1 vs Op2 (p = 0,89, equivalentes). Letras: Op3 = A; Op1 = B; Op2 = B.',
    whatToDo: [
      'Consulte a tabela Tukey HSD e as letras de agrupamento na aba Controle de Qualidade sempre que a ANOVA for significativa.',
      'Use o seletor de controle do teste de Dunnett quando quiser comparar novos lotes, analistas ou ajustes contra um grupo padrão/controle.',
      'No ensaio destrutivo com Operador = Fator Fixo, use o pós-ANOVA para documentar qual técnico divergiu.',
    ],
    references: [
      'Penn State STAT 502 (LibreTexts) — Cap. 2 (2.3 Tukey Test; 2.4 Dunnett & Multiple Comparisons)',
      'Tukey (1953); Kramer (1956); Dunnett (1955); Piepho (2004)',
    ],
    relatedTopics: ['fixed_vs_random', 'degrees_of_freedom'],
  },

  pseudoreplication: {
    id: 'pseudoreplication',
    title: 'Pseudorréplica (Unidade Experimental vs. Unidade Amostral)',
    symbol: 'Unidade Experimental ≠ Subamostra',
    category: 'Delineamento',
    summary:
      'Ocorre quando múltiplas leituras ou subamostras da MESMA preparação são tratadas como réplicas independentes, inflando artificialmente os graus de liberdade.',
    theory:
      'Na teoria de delineamento experimental (PSU STAT 502 Cap. 7.1), a Unidade Experimental é a menor entidade que recebe o tratamento de forma independente (ex.: um preparo de amostra independente ou um corpo de prova distinto). Fazer 3 leituras consecutivas do mesmo frasco ou da mesma peça sem refazer o preparo gera Unidades Amostrais (subamostragem), que medem apenas ruído instrumental e NÃO repetibilidade completa do método.',
    formula: 'Pseudorréplica subestima MS_E e infla ν_E de (u − 1) para (u·m − 1) → falsos positivos e U subestimada',
    impactOnStudy:
      'Tratar subamostras como réplicas independentes faz a incerteza expandida parecer artificialmente pequena e faz a ANOVA rejeitar hipóteses falsamente — uma das falhas mais apontadas em auditorias ISO/IEC 17025.',
    practicalExample:
      'Um analista prepara 1 única solução e injeta 6 vezes no HPLC, reportando repetibilidade com ν = 5. Na realidade, o preparo teve n = 1 (ν = 0)! O correto é realizar 6 preparos independentes (ou modelar preparo como fator aninhado acima das injeções).',
    whatToDo: [
      'Confirme no Diagrama do Estudo qual é a sua Unidade Experimental real antes de iniciar a coleta.',
      'Se fizer múltiplas leituras instrumentais por preparo, tire a média por preparo ou modele "Preparo" como nível aninhado.',
      'Fique atento ao alerta automático quando a maioria das células apresenta valores idênticos ou variância interna degenerada.',
    ],
    references: [
      'Penn State STAT 502 (LibreTexts) — Cap. 7.1 (Experimental Unit and Replication)',
      'Hurlbert, S. H. (1984) — Pseudoreplication and the design of ecological field experiments',
    ],
    relatedTopics: ['degrees_of_freedom', 'nested_destructive', 'homogeneity_lot'],
  },

  carryover_order_effect: {
    id: 'carryover_order_effect',
    title: 'Efeito de Ordem e Arraste (Carry-Over)',
    symbol: 'y_t vs. y_{t−1} & Durbin–Watson (d)',
    category: 'Testes & Decisão',
    summary:
      'Verifica se a ordem cronológica das corridas (deriva/aquecimento) ou o valor da amostra anterior (contaminação/arraste) influencia sistematicamente a medição atual.',
    theory:
      'Todos os modelos ANOVA e GUM pressupõem erros independentes ao longo do tempo. Na prática laboratorial (HPLC, espectrometria, ensaios mecânicos cíclicos), pode haver deriva progressiva (tendência linear com a ordem de corrida) ou efeito de arraste (carry-over — Cap. 12), onde uma amostra de concentração/força elevada deixa resíduo ou deformação que desloca positivamente a amostra seguinte. A estatística de Durbin–Watson (d ≈ 2 indica independência; d < 1,5 indica autocorrelação positiva) e a regressão dos resíduos contra y_{t−1} detectam ambos os desvios.',
    formula: 'd = Σ(e_t − e_{t−1})² / Σe_t²  |  e_t = β₀ + β₁·y_{t−1} (arraste)  |  e_t = γ₀ + γ₁·ordem (deriva)',
    impactOnStudy:
      'Se existir carry-over ou deriva não detectada, amostras baixas medidas logo após amostras altas apresentarão viés positivo artificial, distorcendo linearidade, LQ e repetibilidade.',
    practicalExample:
      'Em uma sequência aleatorizada de 30 corridas, o diagnóstico aponta correlação positiva significativa entre o resíduo atual e o valor anterior (p = 0,008) e Durbin–Watson d = 1,18. A causa era tempo de lavagem (wash-out) insuficiente entre injeções.',
    whatToDo: [
      'Execute as corridas rigorosamente na ordem aleatorizada gerada pela semente do delineamento.',
      'Se o teste de Carry-Over for significativo (p < 0,05), aumente o ciclo de lavagem/estabilização (wash-out) ou intercale brancos após níveis altos.',
      'Se houver efeito de ordem (deriva), verifique estabilização térmica do equipamento ou recalibração intermediária.',
    ],
    references: [
      'Penn State STAT 502 (LibreTexts) — Cap. 12 (Cross-over Designs & Carry-over Effects)',
      'Durbin & Watson (1950/1951); ICH M10 (Bioanalytical Method Validation — Carry-over)',
    ],
    relatedTopics: ['degrees_of_freedom', 'power_alpha_beta'],
  },

  split_plot_ancova: {
    id: 'split_plot_ancova',
    title: 'Split-Plot (Parcelas Subdivididas) & ANCOVA',
    symbol: 'MS_EA vs. MS_EB  |  y_ij = μ + τ_i + β(x_ij − x̄) + ε_ij',
    category: 'Delineamento',
    summary:
      'Técnicas avançadas de DOE: Split-Plot lida com fatores difíceis de alterar (ex.: temperatura/lote); ANCOVA remove o ruído de uma covariável contínua medida no ensaio.',
    theory:
      'No delineamento Split-Plot (Cap. 8), fatores difíceis/caros de mudar (Fator A — Whole-Plot, ex.: temperatura de forno ou lote de reagente) são mantidos fixos enquanto se aleatorizam fatores fáceis (Fator B — Sub-Plot, ex.: velocidade ou operador). Isso cria DOIS estratos de erro distintos: A é testado contra o Erro da Parcela Principal (MS_EA), enquanto B e A×B são testados contra o Erro da Subparcela (MS_EB). Já na ANCOVA (Caps. 9–10), uma variável contínua concomitante X (ex.: temperatura ambiente, umidade ou espessura inicial do corpo de prova) entra como regressor linear para ajustar as médias dos grupos (LS-Means) e reduzir drasticamente o erro residual MS_E.',
    formula: 'Split-Plot: F_A = MS_A/MS_EA ; F_B = MS_B/MS_EB  |  ANCOVA: ȳ_{i,adj} = ȳ_i − β̂·(x̄_i − x̄_..)',
    impactOnStudy:
      'Analisar um experimento Split-Plot como fatorial comum usa o erro errado para o fator A (gerando falsos positivos graves). E ignorar uma covariável contínua que varia durante o ensaio infla MS_E e faz perder poder estatístico sem necessidade.',
    practicalExample:
      'Em um ensaio de tração com 3 lotes, a espessura inicial do fio varia entre 0,30 e 0,34 mm. Sem ANCOVA, MS_E = 1,80 e o teste não detecta diferença. Com ANCOVA ajustando pela espessura (p_inclinações = 0,62 — paralelas), MS_E cai 74% para 0,46, recuperando poder estatístico sem gastar nenhum corpo de prova extra.',
    whatToDo: [
      'Em estudos de robustez com fatores difíceis de alterar, escolha o tipo de delineamento "Split-Plot" na Etapa 3 (Delineamento).',
      'Use o Laboratório ANCOVA na aba Controle de Qualidade para testar se uma covariável contínua (temperatura, espessura, referência) explica o ruído residual e verificar a premissa de inclinações paralelas.',
    ],
    references: [
      'Penn State STAT 502 (LibreTexts) — Cap. 8 (Split-Plot) e Caps. 9–10 (ANCOVA Part I & II)',
      'Montgomery, D. C. (2020) — Caps. 14 e 15 (Split-Plot e ANCOVA)',
    ],
    relatedTopics: ['degrees_of_freedom', 'pseudoreplication', 'nested_destructive'],
  },
};
