/**
 * Diagrama Visual da Estrutura do Estudo (Study Diagram / Hasse Diagram — Cap. 4.6 & Cap. 5).
 *
 * Ilustra em SVG puro (exportável em SVG e PNG 300 DPI via ExportableChartCard):
 * - A hierarquia de fatores (cruzados `×` vs. aninhados `⊂`);
 * - Qual nível é a Unidade Experimental (UE) vs. Unidade Amostral / Réplica;
 * - Os Graus de Liberdade (ν) de cada fonte de variação coloridos pelo risco do DesignRiskAssessment.
 */

import type { DesignInput } from '../lib/types';
import type { DesignRiskAssessment, DofRiskLevel } from '../stats/designRisk';
import { ExportableChartCard } from './charts';
import { HelpTerm } from './StatisticalHelp';

interface DiagramNode {
  id: string;
  label: string;
  sublabel: string;
  dofText: string;
  risk: DofRiskLevel | 'neutral';
  x: number;
  y: number;
  width?: number;
  badge?: string;
}

interface DiagramEdge {
  from: string;
  to: string;
  relation?: 'nested' | 'crossed' | 'error';
  label?: string;
}

const RISK_COLORS: Record<
  DofRiskLevel | 'neutral',
  { fill: string; stroke: string; text: string; pill: string; pillText: string }
> = {
  critical: {
    fill: '#fff1f2',
    stroke: '#e11d48',
    text: '#881337',
    pill: '#ffe4e6',
    pillText: '#be123c',
  },
  warning: {
    fill: '#fffbeb',
    stroke: '#d97706',
    text: '#78350f',
    pill: '#fef3c7',
    pillText: '#b45309',
  },
  adequate: {
    fill: '#f0f9ff',
    stroke: '#0284c7',
    text: '#0c4a6e',
    pill: '#e0f2fe',
    pillText: '#0369a1',
  },
  robust: {
    fill: '#ecfdf5',
    stroke: '#059669',
    text: '#064e3b',
    pill: '#d1fae5',
    pillText: '#047857',
  },
  neutral: {
    fill: '#f8fafc',
    stroke: '#64748b',
    text: '#1e293b',
    pill: '#e2e8f0',
    pillText: '#334155',
  },
};

function findComp(assessment: DesignRiskAssessment, id: string) {
  return assessment.components.find((c) => c.id === id);
}

function buildTopology(
  input: DesignInput,
  assessment: DesignRiskAssessment,
): {
  title: string;
  subtitle: string;
  euLabel: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  height: number;
} {
  const a = Math.max(1, Math.round(input.nAnalysts));
  const b = Math.max(1, Math.round(input.nSamples));
  const n = Math.max(2, Math.round(input.nReplicates));
  const d = Math.max(1, Math.round(input.nDays));
  const labs = Math.max(2, Math.round(input.nLabs));
  const levels = Math.max(1, input.levels.length || input.nLevels || 1);

  if (input.designType === 'nested_destructive') {
    const cOp = findComp(assessment, 'operators');
    const cSam = findComp(assessment, 'samples_in_operator');
    const cRep = findComp(assessment, 'repeatability');
    return {
      title: 'Diagrama Hierárquico Aninhado (Destrutivo)',
      subtitle: 'Estrutura puramente aninhada (⊂): cada amostra pertence a um único operador; cada corpo de prova é consumido uma única vez.',
      euLabel: 'Unidade Experimental = Corpo de Prova (consumido)',
      height: 310,
      nodes: [
        {
          id: 'root',
          label: 'Média Global (μ)',
          sublabel: `N = ${Math.max(2, a) * b * n} corpos de prova`,
          dofText: 'ν = 1',
          risk: 'neutral',
          x: 340,
          y: 20,
          width: 220,
        },
        {
          id: 'op',
          label: `Operadores (A = ${Math.max(2, a)})`,
          sublabel: 'Reprodutibilidade entre operadores',
          dofText: `ν_A = ${cOp?.dof ?? Math.max(2, a) - 1}`,
          risk: cOp?.risk ?? 'critical',
          x: 340,
          y: 96,
          width: 240,
          badge: 'Estrato A',
        },
        {
          id: 'sample',
          label: `Amostras dentro de Operador — B(A)`,
          sublabel: `${b} amostra(s)/operador (aninhado ⊂)`,
          dofText: `ν_B(A) = ${cSam?.dof ?? Math.max(2, a) * (b - 1)}`,
          risk: cSam?.risk ?? 'warning',
          x: 340,
          y: 172,
          width: 280,
          badge: 'Aninhado ⊂',
        },
        {
          id: 'rep',
          label: `Corpos de Prova — Erro Interno`,
          sublabel: `${n} corpos/amostra (Repetibilidade + Lote)`,
          dofText: `ν_E = ${cRep?.dof ?? Math.max(2, a) * b * (n - 1)}`,
          risk: cRep?.risk ?? 'robust',
          x: 340,
          y: 248,
          width: 280,
          badge: 'UE / Erro',
        },
      ],
      edges: [
        { from: 'root', to: 'op', relation: 'nested' },
        { from: 'op', to: 'sample', relation: 'nested', label: '⊂ aninhado' },
        { from: 'sample', to: 'rep', relation: 'error', label: '⊂ consumido' },
      ],
    };
  }

  if (input.designType === 'gage_rr') {
    const cP = findComp(assessment, 'parts');
    const cA = findComp(assessment, 'operators');
    const cPA = findComp(assessment, 'interaction');
    const cE = findComp(assessment, 'repeatability');
    const p = Math.max(2, b);
    const ops = Math.max(2, a);
    return {
      title: 'Diagrama Cruzado — Gage R&R (Peças × Operadores)',
      subtitle: 'Estrutura fatorial cruzada (×): todos os operadores medem todas as peças, permitindo separar interação Peça × Operador.',
      euLabel: 'Unidade Experimental = Medição repetida da Peça × Operador',
      height: 310,
      nodes: [
        {
          id: 'root',
          label: 'Média Global (μ)',
          sublabel: `N = ${p * ops * n} medições não destrutivas`,
          dofText: 'ν = 1',
          risk: 'neutral',
          x: 340,
          y: 18,
          width: 230,
        },
        {
          id: 'parts',
          label: `Peças (p = ${p})`,
          sublabel: 'Variação Peça-a-Peça (PV)',
          dofText: `ν_P = ${cP?.dof ?? p - 1}`,
          risk: cP?.risk ?? 'adequate',
          x: 170,
          y: 96,
          width: 220,
          badge: 'Cruzado ×',
        },
        {
          id: 'ops',
          label: `Operadores (a = ${ops})`,
          sublabel: 'Reprodutibilidade (AV)',
          dofText: `ν_A = ${cA?.dof ?? ops - 1}`,
          risk: cA?.risk ?? 'critical',
          x: 510,
          y: 96,
          width: 220,
          badge: 'Cruzado ×',
        },
        {
          id: 'inter',
          label: 'Interação Peça × Operador (PA)',
          sublabel: 'Consistência relativa entre operadores',
          dofText: `ν_PA = ${cPA?.dof ?? (p - 1) * (ops - 1)}`,
          risk: cPA?.risk ?? 'robust',
          x: 340,
          y: 174,
          width: 270,
        },
        {
          id: 'rep',
          label: `Repetibilidade do Equipamento (EV)`,
          sublabel: `${n} réplicas/célula (Erro puro)`,
          dofText: `ν_E = ${cE?.dof ?? p * ops * (n - 1)}`,
          risk: cE?.risk ?? 'robust',
          x: 340,
          y: 250,
          width: 270,
          badge: 'UE / Erro',
        },
      ],
      edges: [
        { from: 'root', to: 'parts', relation: 'crossed' },
        { from: 'root', to: 'ops', relation: 'crossed' },
        { from: 'parts', to: 'inter', relation: 'crossed', label: '×' },
        { from: 'ops', to: 'inter', relation: 'crossed', label: '×' },
        { from: 'inter', to: 'rep', relation: 'error', label: '⊂ réplicas' },
      ],
    };
  }

  if ((input.designType as string) === 'split_plot') {
    const cWP = findComp(assessment, 'whole_plot_error');
    const cSP = findComp(assessment, 'sub_plot_error');
    const cBlk = findComp(assessment, 'blocks');
    const blocks = Math.max(2, d);
    const wpLevels = Math.max(2, input.factors.length >= 1 ? 2 : 2);
    const spLevels = Math.max(2, levels);
    const wpName = input.factors[0] || 'Fator A (Difícil)';
    const spName = input.factors[1] || 'Fator B (Fácil)';
    return {
      title: 'Diagrama Split-Plot (Parcela Principal vs. Subparcela — Cap. 8)',
      subtitle: 'Dois estratos de erro distintos: Erro A testa o fator difícil de alterar; Erro B testa o fator fácil e a interação A×B.',
      euLabel: '2 Unidades Experimentais: Parcela Principal (Fator A) e Subparcela (Fator B)',
      height: 315,
      nodes: [
        {
          id: 'root',
          label: `Blocos / Corridas (${blocks})`,
          sublabel: `N = ${blocks * wpLevels * spLevels * Math.max(1, n - 1)} ensaios`,
          dofText: `ν_Bloco = ${cBlk?.dof ?? blocks - 1}`,
          risk: cBlk?.risk ?? 'warning',
          x: 340,
          y: 18,
          width: 240,
        },
        {
          id: 'wp',
          label: `Parcela Principal: ${wpName}`,
          sublabel: 'Fator difícil de alterar (aleatorizado 1º)',
          dofText: `Erro A: ν_EA = ${cWP?.dof ?? (blocks - 1) * (wpLevels - 1)}`,
          risk: cWP?.risk ?? 'critical',
          x: 185,
          y: 108,
          width: 260,
          badge: 'UE 1 (Erro A)',
        },
        {
          id: 'sp',
          label: `Subparcela: ${spName}`,
          sublabel: 'Fator fácil de alterar dentro da parcela',
          dofText: `ν_B = ${spLevels - 1}`,
          risk: 'adequate',
          x: 495,
          y: 108,
          width: 250,
          badge: 'Fator B',
        },
        {
          id: 'ab',
          label: `Interação ${wpName} × ${spName}`,
          sublabel: 'Testada contra o Erro de Subparcela (MS_EB)',
          dofText: `ν_AB = ${(wpLevels - 1) * (spLevels - 1)}`,
          risk: 'adequate',
          x: 340,
          y: 184,
          width: 270,
        },
        {
          id: 'errb',
          label: 'Erro de Subparcela (MS_EB)',
          sublabel: 'Maior precisão para Fator B e interação A×B',
          dofText: `ν_EB = ${cSP?.dof ?? Math.max(2, blocks * wpLevels * (spLevels - 1))}`,
          risk: cSP?.risk ?? 'robust',
          x: 340,
          y: 256,
          width: 270,
          badge: 'UE 2 (Erro B)',
        },
      ],
      edges: [
        { from: 'root', to: 'wp', relation: 'nested', label: 'Erro A' },
        { from: 'root', to: 'sp', relation: 'crossed' },
        { from: 'wp', to: 'ab', relation: 'crossed', label: '×' },
        { from: 'sp', to: 'ab', relation: 'crossed', label: '×' },
        { from: 'ab', to: 'errb', relation: 'error', label: '⊂ subparcelas' },
      ],
    };
  }

  if (input.designType === 'iso5725') {
    const cL = findComp(assessment, 'between_labs');
    const cR = findComp(assessment, 'repeatability');
    return {
      title: 'Diagrama Colaborativo ISO 5725-2 (Laboratórios × Níveis)',
      subtitle: 'Reprodutibilidade interlaboratorial (s_R² = s_L² + s_r²): laboratórios aleatorizados com réplicas internas.',
      euLabel: 'Unidade Experimental = Réplica independente dentro de cada Laboratório × Nível',
      height: 290,
      nodes: [
        {
          id: 'root',
          label: `Níveis de Concentração (${levels})`,
          sublabel: `N = ${labs * levels * n} determinações`,
          dofText: `k = ${levels}`,
          risk: 'neutral',
          x: 340,
          y: 20,
          width: 240,
        },
        {
          id: 'labs',
          label: `Entre Laboratórios (p = ${labs})`,
          sublabel: 'Componente interlaboratorial s_L (ISO recomenda p ≥ 8)',
          dofText: `ν_L = ${cL?.dof ?? labs - 1}`,
          risk: cL?.risk ?? 'warning',
          x: 340,
          y: 112,
          width: 280,
          badge: 'Estrato Lab',
        },
        {
          id: 'rep',
          label: `Repetibilidade Intralaboratorial (s_r)`,
          sublabel: `${n} réplicas independentes/lab`,
          dofText: `ν_r = ${cR?.dof ?? labs * (n - 1)}`,
          risk: cR?.risk ?? 'robust',
          x: 340,
          y: 204,
          width: 280,
          badge: 'UE / Erro',
        },
      ],
      edges: [
        { from: 'root', to: 'labs', relation: 'crossed', label: '× por nível' },
        { from: 'labs', to: 'rep', relation: 'error', label: '⊂ réplicas' },
      ],
    };
  }

  if (input.designType === 'attribute_agreement') {
    const risk = assessment.attributeRisk?.risk ?? 'adequate';
    return {
      title: 'Diagrama de Concordância de Atributo (Itens × Avaliadores)',
      subtitle: 'Classificação cega cruzada: todos os avaliadores classificam os mesmos itens em réplicas separadas no tempo.',
      euLabel: 'Unidade Experimental = Item/Amostra avaliada às cegas',
      height: 260,
      nodes: [
        {
          id: 'root',
          label: `Itens / Amostras (N = ${Math.max(2, b)})`,
          sublabel: `${input.nBorderlineSamples ?? 0} itens limítrofes (borderline)`,
          dofText: `IC ±${assessment.attributeRisk ? assessment.attributeRisk.ciHalfWidthPct.toFixed(1) : '—'} p.p.`,
          risk,
          x: 185,
          y: 45,
          width: 250,
          badge: 'UE (Itens)',
        },
        {
          id: 'raters',
          label: `Avaliadores (${Math.max(2, a)})`,
          sublabel: 'Concordância Interavaliadores (κ Fleiss/Cohen)',
          dofText: `${Math.max(2, a)} avaliadores`,
          risk: a >= 3 ? 'robust' : 'warning',
          x: 495,
          y: 45,
          width: 250,
          badge: 'Cruzado ×',
        },
        {
          id: 'rep',
          label: `Classificações Repetidas (${n} réplicas)`,
          sublabel: 'Concordância Intra-avaliador e Eficácia vs. Referência',
          dofText: `Total = ${Math.max(2, b) * Math.max(2, a) * n}`,
          risk: 'adequate',
          x: 340,
          y: 165,
          width: 290,
          badge: 'Réplicas cegas',
        },
      ],
      edges: [
        { from: 'root', to: 'rep', relation: 'crossed', label: '×' },
        { from: 'raters', to: 'rep', relation: 'crossed', label: '×' },
      ],
    };
  }

  // Default: crossed, rbd, crd, factorial
  const cRep = findComp(assessment, 'repeatability_level');
  const cPool = findComp(assessment, 'repeatability_pooled');
  const cDays = findComp(assessment, 'between_days');
  const cAn = findComp(assessment, 'between_analysts');
  const isCrossed = input.designType === 'crossed';
  const isRbd = input.designType === 'rbd';
  return {
    title: isCrossed
      ? 'Diagrama Cruzado (Níveis × Analistas × Dias)'
      : isRbd
        ? 'Diagrama em Blocos Casualizados — RBD (Dias/Corridas × Níveis)'
        : input.designType === 'factorial'
          ? `Diagrama Fatorial 2^${Math.max(1, input.factors.length || 2)} (Robustez)`
          : 'Diagrama Inteiramente Casualizado — CRD (Níveis → Réplicas)',
    subtitle: isCrossed
      ? 'Precisão intermediária: separa variabilidade entre dias/analistas (s_entre) da repetibilidade pura (s_r).'
      : 'Alocação aleatorizada das unidades experimentais independentes com rastreio de GL por fonte.',
    euLabel: 'Unidade Experimental = Preparação / Medição independente (evite pseudorréplica)',
    height: 295,
    nodes: [
      {
        id: 'root',
        label: `Níveis Experimentais (${levels})`,
        sublabel: input.levels.slice(0, 4).join(', ') || 'Faixa de trabalho',
        dofText: `k = ${levels}`,
        risk: 'neutral',
        x: 340,
        y: 18,
        width: 250,
      },
      ...(cDays
        ? [
            {
              id: 'days',
              label: `Dias / Blocos (${d})`,
              sublabel: 'Precisão intermediária entre corridas',
              dofText: `ν_dias = ${cDays.dof}`,
              risk: cDays.risk,
              x: cAn ? 175 : 340,
              y: 110,
              width: 230,
              badge: isRbd ? 'Bloco' : 'Cruzado ×',
            } as DiagramNode,
          ]
        : []),
      ...(cAn
        ? [
            {
              id: 'analysts',
              label: `Analistas (${a})`,
              sublabel: 'Diferença entre operadores',
              dofText: `ν_an = ${cAn.dof}`,
              risk: cAn.risk,
              x: 505,
              y: 110,
              width: 230,
              badge: 'Cruzado ×',
            } as DiagramNode,
          ]
        : []),
      {
        id: 'rep',
        label: `Réplicas Independentes (${n}/célula)`,
        sublabel: cPool
          ? `Repetibilidade por nível (ν=${cRep?.dof ?? '—'}) · Pooled (ν=${cPool.dof})`
          : 'Repetibilidade pura (Erro residual)',
        dofText: `ν_r = ${cPool ? cPool.dof : (cRep?.dof ?? Math.max(1, n - 1))}`,
        risk: cPool?.risk ?? cRep?.risk ?? 'adequate',
        x: 340,
        y: cDays || cAn ? 210 : 145,
        width: 310,
        badge: 'UE / Erro',
      },
    ],
    edges: [
      ...(cDays ? [{ from: 'root', to: 'days', relation: 'crossed' as const }] : []),
      ...(cAn ? [{ from: 'root', to: 'analysts', relation: 'crossed' as const }] : []),
      ...(cDays ? [{ from: 'days', to: 'rep', relation: 'error' as const, label: '⊂ réplicas' }] : []),
      ...(cAn ? [{ from: 'analysts', to: 'rep', relation: 'error' as const, label: '⊂ réplicas' }] : []),
      ...(!cDays && !cAn
        ? [{ from: 'root', to: 'rep', relation: 'error' as const, label: '⊂ réplicas independentes' }]
        : []),
    ],
  };
}

export function StudyDiagram({
  input,
  assessment,
}: {
  input: DesignInput;
  assessment: DesignRiskAssessment;
}) {
  const topo = buildTopology(input, assessment);
  const nodeMap = new Map(topo.nodes.map((node) => [node.id, node]));
  const nodeHeight = 58;

  return (
    <ExportableChartCard
      title={topo.title}
      subtitle={topo.subtitle}
      filenameBase={`diagrama-estudo-${input.designType}`}
    >
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-500">
          <span className="inline-flex items-center gap-1.5 font-medium text-ink-700 dark:text-ink-200">
            <span className="inline-block h-2 w-2 rounded-full bg-brand-500" />
            {topo.euLabel}
            <HelpTerm topic="pseudoreplication" />
          </span>
          <div className="flex flex-wrap items-center gap-2 text-[10px]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-rose-500 bg-rose-100" /> Crítico (ν ≤ 3)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-amber-500 bg-amber-100" /> Atenção (4–9)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-sky-500 bg-sky-100" /> Adequado (10–14)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-sm border border-emerald-500 bg-emerald-100" /> Robusto (≥ 15)
            </span>
          </div>
        </div>

        <svg
          viewBox={`0 0 680 ${topo.height}`}
          className="w-full max-w-3xl mx-auto overflow-visible"
          role="img"
          aria-label={topo.title}
        >
          <defs>
            <marker
              id="study-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#64748b" />
            </marker>
          </defs>

          {/* Arestas */}
          {topo.edges.map((edge, idx) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;
            const x1 = from.x;
            const y1 = from.y + nodeHeight;
            const x2 = to.x;
            const y2 = to.y;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            return (
              <g key={`${edge.from}-${edge.to}-${idx}`}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2 - 3}
                  stroke="#94a3b8"
                  strokeWidth={1.6}
                  strokeDasharray={edge.relation === 'error' ? '4 3' : undefined}
                  markerEnd="url(#study-arrow)"
                />
                {edge.label ? (
                  <text
                    x={mx + 6}
                    y={my + 3}
                    fontSize="10"
                    fontWeight="600"
                    fill="#475569"
                  >
                    {edge.label}
                  </text>
                ) : null}
              </g>
            );
          })}

          {/* Nós */}
          {topo.nodes.map((node) => {
            const w = node.width ?? 230;
            const x0 = node.x - w / 2;
            const palette = RISK_COLORS[node.risk];
            return (
              <g key={node.id}>
                <rect
                  x={x0}
                  y={node.y}
                  width={w}
                  height={nodeHeight}
                  rx={12}
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth={1.8}
                />
                {node.badge ? (
                  <g>
                    <rect
                      x={x0 + w - 82}
                      y={node.y - 9}
                      width={74}
                      height={17}
                      rx={8}
                      fill={palette.stroke}
                    />
                    <text
                      x={x0 + w - 45}
                      y={node.y + 3}
                      textAnchor="middle"
                      fontSize="9"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      {node.badge}
                    </text>
                  </g>
                ) : null}
                <text
                  x={x0 + 12}
                  y={node.y + 21}
                  fontSize="11.5"
                  fontWeight="700"
                  fill={palette.text}
                >
                  {node.label}
                </text>
                <text
                  x={x0 + 12}
                  y={node.y + 37}
                  fontSize="9.5"
                  fill="#475569"
                >
                  {node.sublabel}
                </text>
                <rect
                  x={x0 + 12}
                  y={node.y + 42}
                  width={Math.min(w - 24, Math.max(66, node.dofText.length * 6.5 + 14))}
                  height={13}
                  rx={6}
                  fill={palette.pill}
                />
                <text
                  x={x0 + 18}
                  y={node.y + 51.5}
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fill={palette.pillText}
                >
                  {node.dofText}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </ExportableChartCard>
  );
}
