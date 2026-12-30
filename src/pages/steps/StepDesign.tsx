import { criticalDatabase } from '../../lib/criticalDatabase';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Beaker,
  Calculator,
  Dices,
  Download,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react';
import type { DesignInput, DesignPlan } from '../../lib/types';
import { DEFAULT_DESIGN_INPUT } from '../../lib/types';
import { getProfileForMethod } from '../../profiles/index';
import {
  buildDesign,
  sigmaFromRange,
  sigmaFromTolerance,
} from '../../stats/design';
import { evaluateDesignRisk } from '../../stats/designRisk';
import { saveDesign, updateValidation } from '../../lib/repository';
import { fmt } from '../../stats/distributions';
import { PowerCurveChart } from '../../components/charts';
import { DesignRiskPanel } from '../../components/DesignRiskPanel';
import { LiveDecisionImpact } from '../../components/DecisionGuidePanel';
import { ResourceSimulation } from '../../components/ResourceSimulation';
import { PhysicalComparison } from '../../components/PhysicalComparison';
import { StudyDiagram } from '../../components/StudyDiagram';
import { HelpTerm } from '../../components/StatisticalHelp';
import { StepShell } from '../../components/wizard';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  Field,
  Input,
  Select,
  Stat,
  Switch,
  Textarea,
  useToast,
} from '../../components/ui';
import { downloadText, nowIso, uid } from '../../lib/utils';
import { physicalPlanCsv } from '../../lib/spreadsheet';
import {
  EXPANDED_MODEL_WARNING, isPhysicalDesign, physicalInputIssue, physicalSchedule,
} from '../../stats/physicalSchedule';
import type { StepProps } from './types';

function parseList(value: string): string[] {
  return value
    .split(/[,;\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function StepDesign({ bundle, goTo, reload }: StepProps) {
  const toast = useToast();
  const locked = bundle.validation.locked;
  const profile = getProfileForMethod(bundle.method);
  const attribute = profile.id === 'attribute';
  const physicalDestructive = profile.id === 'physical-destructive';
  const physicalNonDestructive = profile.id === 'physical-nondestructive';
  const physical = physicalDestructive || physicalNonDestructive;
  const defaultInput = (): DesignInput => {
    const template = profile.defaultDesignType
      ? profile.designTemplates.find(
          (candidate) => candidate.designType === profile.defaultDesignType,
        )
      : undefined;
    return {
      ...DEFAULT_DESIGN_INPUT,
      ...(template?.defaults ?? {}),
      ...(profile.defaultDesignType
        ? { designType: profile.defaultDesignType }
        : {}),
      confidence: profile.defaultAssumptions.confidence,
      power: profile.defaultAssumptions.power,
      alpha: profile.defaultAssumptions.alpha,
      sigma: profile.defaultAssumptions.sigma,
      effect: profile.defaultAssumptions.minimumEffect,
      margin: profile.defaultAssumptions.tostMargin,
      seed: Date.now() % 1000000,
    };
  };
  const storedInput = (): DesignInput => {
    const stored = bundle.design?.input;
    return stored ? { ...DEFAULT_DESIGN_INPUT, ...stored } : defaultInput();
  };
  const [input, setInput] = useState<DesignInput>(storedInput);
  const [levelsText, setLevelsText] = useState(() => input.levels.join(', '));
  const [factorsText, setFactorsText] = useState(() => input.factors.join(', '));
  const [plan, setPlan] = useState<DesignPlan>(
    () =>
      bundle.design?.plan ??
      buildDesign(input, {
        selected: bundle.parameters.filter((parameter) => parameter.selected).map((parameter) => parameter.key),
        profileId: profile.id,
      }),
  );
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  // A tela é remontada ao trocar de estudo. Recarregar o bundle após a
  // navegação não deve redefinir o rascunho nem substituir a semente inicial.
  const selectedKeys = useMemo(
    () => bundle.parameters.filter((parameter) => parameter.selected).map((parameter) => parameter.key),
    [bundle.parameters],
  );

  const isPhysical = isPhysicalDesign(input);
  const issue = physicalInputIssue(input);
  const draft = isPhysical && !issue ? physicalSchedule(input) : null;
  const schedule = plan.physicalSchedule;
  const showModel = !issue && !draft?.expanded;
  const stale = dirty && (input.designType !== plan.input.designType ||
    ['nDays', 'nLots', 'nSamples', 'nAnalysts', 'nReplicates', 'seed'].some(
      key => input[key as keyof DesignInput] !== plan.input[key as keyof DesignInput]
    ));
  const riskAssessment = useMemo(
    () =>
      !showModel ? null : evaluateDesignRisk(
        {
          ...input,
          levels: parseList(levelsText),
          factors: parseList(factorsText),
        },
        profile.id,
      ),
    [input, levelsText, factorsText, profile.id, showModel],
  );

  const update = <K extends keyof DesignInput>(key: K, value: DesignInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  };

  const changeDesignType = (designType: DesignInput['designType']) => {
    const template = profile.designTemplates.find(
      (candidate) => candidate.designType === designType,
    );
    const defaults = template?.defaults ?? {};
    setInput((prev) => ({ ...prev, designType, ...defaults }));
    if (defaults.levels) setLevelsText(defaults.levels.join(', '));
    if (defaults.factors) setFactorsText(defaults.factors.join(', '));
    setDirty(true);
  };

  const normalizedInput = (): DesignInput => {
    const levels = parseList(levelsText);
    const factors = parseList(factorsText);
    return {
      ...input,
      levels: levels.length ? levels : ['baixo', 'médio', 'alto'],
      factors: factors.length ? factors : ['analista', 'dia'],
      nLevels: levels.length || input.nLevels,
    };
  };

  // Prévia, sorteio e gravação passam pelo mesmo gerador e pelos campos atuais.
  const generate = (normalized: DesignInput): DesignPlan | null => {
    try {
      return buildDesign(normalized, { selected: selectedKeys, profileId: profile.id });
    } catch (error) {
      toast.push(error instanceof Error ? error.message : 'Revise o delineamento.', 'danger');
      return null;
    }
  };

  const preview = (patch: Partial<DesignInput>, message: string) => {
    if (locked || saving) return;
    const normalized = { ...normalizedInput(), ...patch };
    const next = generate(normalized);
    if (!next) return;
    setInput(normalized);
    setPlan(next);
    setDirty(true);
    toast.push(message);
  };

  const recalculate = () => preview({}, 'Plano recalculado. Salve para registrar esta versão.');
  const applyOptimizedPatch = (patch: Partial<DesignInput>, scenarioTitle: string) =>
    preview(patch, `Delineamento otimizado aplicado (${scenarioTitle}). Clique em Salvar para confirmar.`);

  const applyRangeSigma = () => {
    const divisor = profile.defaultAssumptions.sigmaFromRangeDivisor;
    const sigma = sigmaFromRange(
      bundle.method.rangeMin,
      bundle.method.rangeMax,
      divisor,
    );
    if (sigma === null) {
      toast.push('Informe a faixa mínima e máxima do método para estimar σ.', 'danger');
      return;
    }
    setInput((prev) => ({
      ...prev,
      sigma: Number(sigma.toPrecision(4)),
      sigmaSource: `faixa/${divisor} (${fmt(bundle.method.rangeMin)} – ${fmt(bundle.method.rangeMax)} ${bundle.method.unit})`,
    }));
    setDirty(true);
    toast.push(`σ estimado pela faixa: ${fmt(sigma)}. Recalcule o plano.`);
  };

  const applyToleranceSigma = () => {
    const divisor = profile.sigmaFromToleranceDivisor ?? 6;
    const sigma = sigmaFromTolerance(bundle.method.lsl, bundle.method.usl, divisor);
    if (sigma === null) {
      toast.push('Informe LSL e USL (com USL > LSL) para estimar σ = T/6.', 'danger');
      return;
    }
    setInput((prev) => ({
      ...prev,
      sigma: Number(sigma.toPrecision(4)),
      sigmaSource: `T/${divisor} (T = ${fmt((bundle.method.usl ?? 0) - (bundle.method.lsl ?? 0))} ${bundle.method.unit})`,
    }));
    setDirty(true);
    toast.push(`σ estimado pela tolerância: ${fmt(sigma)}. Recalcule o plano.`);
  };

  const persist = async (): Promise<boolean> => {
    if (locked) return false;
    const normalized = normalizedInput();
    // Não reinterprete um plano salvo por outra versão ao simplesmente avançar.
    if (bundle.design && !dirty) return true;
    if (bundle.design && isPhysical && !schedule) {
      toast.push('Recalcule e confira o novo plano antes de substituir o delineamento histórico.', 'info');
      return false;
    }
    const nextPlan = generate(normalized);
    if (!nextPlan) return false;
    setSaving(true);
    try {
      const actor = bundle.validation.responsible.trim() || 'sistema';
      const persisted = await criticalDatabase.execute(() => {
        const savedDesign = saveDesign(
          {
            id: bundle.design?.id ?? uid('design'),
            validationId: bundle.validation.id,
            input: normalized,
            plan: nextPlan,
            seed: normalized.seed,
            createdAt: bundle.design?.createdAt ?? nowIso(),
          },
          actor,
          'Delineamento atualizado',
        );
        if (bundle.validation.status === 'draft') {
          updateValidation({ ...bundle.validation, status: 'in_progress' }, actor);
        }
        return savedDesign;
      });
      // A gravação equivalente de plano já vinculado devolve o registro original.
      setInput(persisted.input);
      setPlan(persisted.plan);
      setDirty(false);
      toast.push('Delineamento salvo.');
      reload();
      return true;
    } catch (error) {
      toast.push(error instanceof Error ? error.message : 'Falha ao salvar delineamento.', 'danger');
      return false;
    } finally {
      setSaving(false);
    }
  };

  return (
    <StepShell
      step={2}
      title="Delineamento e tamanho de amostra"
      decisionGuideId="step_design"
      description={
        attribute
          ? 'Defina itens, avaliadores, réplicas e categorias de referência; a ordem e os códigos das amostras são aleatorizados por uma semente reproduzível.'
          : physicalDestructive
            ? 'Planeje operadores, amostras por operador e corpos de prova por amostra; cada corpo de prova é consumido uma única vez e a ordem é aleatorizada por uma semente reproduzível.'
            : physicalNonDestructive
              ? 'Planeje peças, operadores e réplicas do Gage R&R cruzado; as peças são reutilizadas e a ordem é aleatorizada por uma semente reproduzível.'
              : 'Converta o objetivo estatístico em um plano executável: confiança, poder, σ, efeito mínimo, margem, fatores, níveis e aleatorização reprodutível.'
      }
      locked={locked}
      help={
        profile.id === 'dimensional' ? (
          <>
            <p>
              O delineamento recomendado é o <strong>Gage R&amp;R cruzado</strong>: as mesmas peças
              são medidas por todos os operadores, com reposicionamento entre réplicas e ordem
              aleatorizada pela semente.
            </p>
            <p className="mt-1">
              Use <strong>10 peças</strong> cobrindo a variação real do processo, 3 operadores e
              2–3 réplicas. Se ainda não houver dado piloto, estime σ por{' '}
              <strong>T/6</strong> — a suposição fica registrada no relatório.
            </p>
          </>
        ) : attribute ? (
          <>
            <p>
              O delineamento recomendado é o de <strong>concordância de atributo</strong>: todos os
              avaliadores classificam os mesmos itens, sem conhecer a referência, em réplicas
              independentes. A ordem e os códigos das amostras são aleatorizados pela semente.
            </p>
            <p className="mt-1">
              O padrão AIAG MSA sugere <strong>30 itens</strong>, <strong>3 avaliadores</strong> e
              2–3 réplicas, incluindo itens limítrofes. O total é o produto
              itens × avaliadores × réplicas; a precisão do κ depende também da prevalência das
              categorias.
            </p>
          </>
        ) : physicalDestructive ? (
          <>
            <p>
              O delineamento recomendado é o <strong>estudo aninhado destrutivo</strong>:
              cada operador recebe amostras exclusivas de cada lote. Cada réplica diária
              consome um corpo de prova da amostra atribuída ao operador.
            </p>
            <p className="mt-1">
              Em um dia e um lote, <strong>3 operadores × 10 amostras × 3 réplicas</strong>
              exigem 90 corpos de prova. Verifique a homogeneidade do material, pois sua
              variação entre corpos de prova pode se confundir com o erro de medição.
            </p>
          </>
        ) : physicalNonDestructive ? (
          <>
            <p>
              O delineamento recomendado é o <strong>Gage R&amp;R cruzado</strong>: as mesmas
              peças são medidas por todos os operadores, com reposicionamento entre réplicas e ordem
              aleatorizada pela semente. Não há consumo de corpos de prova.
            </p>
            <p className="mt-1">
              Use <strong>10 peças</strong> cobrindo a variação real do processo, 3 operadores e
              2–3 réplicas. Se ainda não houver dado piloto, estime σ por <strong>T/6</strong>.
            </p>
          </>
        ) : (
          <>
            <p>
              σ é o desvio-padrão esperado do método. Se ainda não houver dado piloto, use
              faixa/6 e registre essa suposição no relatório.
            </p>
            <p className="mt-1">
              O cálculo usa poder para teste t bilateral, precisão do IC da média, TOST, razão de
              variâncias e ISO 5725-2, conforme o parâmetro.
            </p>
          </>
        )
      }
      aside={
        <div className="flex flex-wrap gap-2">
          <Badge tone="brand">
            {schedule?.expanded ? "Plano operacional" : plan.recommended.total} {schedule?.expanded ? "" : attribute ? 'classificações' : 'medições'}
          </Badge>
          <Badge tone="outline">{plan.runs.length} execuções</Badge>
          {plan.specimenConsumption ? (
            <Badge tone="warning">
              {plan.specimenConsumption.total} corpos de prova
            </Badge>
          ) : null}
          {dirty ? <Badge tone="warning">não salvo</Badge> : null}
        </div>
      }
      footer={
        <>
          <Button variant="ghost" onClick={() => goTo(1)}>
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={locked || saving} onClick={recalculate}>
              <RefreshCw className="h-4 w-4" /> Recalcular
            </Button>
            <Button variant="outline" onClick={persist} disabled={locked} loading={saving}>
              <Save className="h-4 w-4" /> Salvar
            </Button>
            <Button
              onClick={async () => {
                if (await persist()) goTo(3);
              }}
              disabled={locked}
              loading={saving}
            >
              Salvar e continuar <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </>
      }
    >
      {issue && <Alert tone="danger" title="Revise os parâmetros">{issue}</Alert>}
      {isPhysical && !schedule && bundle.design && (
        <Alert tone="warning" title="Delineamento histórico">
          A ordem salva foi preservada. Confira dias e lotes antes de recalcular. Os novos planos
          incluem cada dia e lote na contagem e vinculam as execuções às medições.
        </Alert>
      )}
      {stale && <Alert tone="warning" title="Parâmetros alterados">Recalcule para atualizar a sequência exibida.</Alert>}
      {draft && (
        <Card>
          <CardHeader title="Distribuição do material" description="Estimativa operacional com os parâmetros atuais, sem reservas para perdas." />
          <CardBody>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-live="polite" data-testid="physical-counts">
              <Stat label="Amostras de origem" value={draft.origins} hint={draft.destructive ? 'exclusivas por analista e lote' : 'compartilhadas entre analistas'} />
              <Stat label={draft.destructive ? 'Corpos de prova' : 'Peças reutilizáveis'} value={draft.units} hint={draft.destructive ? 'uma peça por execução' : 'a mesma peça em todos os dias'} />
              <Stat label="Execuções por dia" value={draft.runsPerDay} hint={`${draft.analysts} analistas × ${draft.lots} ${draft.lots === 1 ? 'lote' : 'lotes'} × ${draft.samples} amostras × ${draft.repeats} réplicas`} />
              <Stat label="Execuções no estudo" value={draft.runs} hint={`${draft.days} ${draft.days === 1 ? 'dia' : 'dias'} × ${draft.runsPerDay} execuções`} />
            </div>
            <p className="mt-3 text-sm">A ordem é sorteada dentro de cada dia e rodada de réplica.
              A semente altera a sequência e preserva a identidade das unidades.</p>
            <p className="mt-2 text-sm">{draft.destructive
              ? 'Reserve material homogêneo de cada origem para todos os dias. A variação entre corpos de prova pode se confundir com a repetibilidade.'
              : 'Verifique se as peças permanecem estáveis entre leituras. Reposicione cada peça e controle efeitos de memória e desgaste.'}</p>
          </CardBody>
        </Card>
      )}
      {isPhysical && <PhysicalComparison input={input} />}
      {draft?.expanded && <Alert tone="warning" title="Planejamento e coleta">{EXPANDED_MODEL_WARNING}</Alert>}
      {!isPhysical && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {attribute ? (
          <>
            <Stat
              label="Classificações"
              value={plan.recommended.total}
              hint="itens × avaliadores × réplicas"
              icon={<Calculator className="h-5 w-5" />}
            />
            <Stat
              label="Itens"
              value={plan.recommended.samples}
              hint={`${plan.recommended.borderlineSamples ?? 0} limítrofes`}
              icon={<Beaker className="h-5 w-5" />}
              tone="neutral"
            />
            <Stat
              label="Avaliadores"
              value={plan.recommended.analysts}
              hint={`${plan.recommended.replicates} réplicas por avaliador`}
              icon={<Dices className="h-5 w-5" />}
              tone="neutral"
            />
            <Stat
              label="Semente"
              value={<span className="font-mono text-lg">{plan.input.seed}</span>}
              hint="reproduz códigos e ordem"
              icon={<Sparkles className="h-5 w-5" />}
              tone="warning"
            />
          </>
        ) : (
          <>
            <Stat label="Total recomendado" value={plan.recommended.total} hint="maior exigência entre parâmetros" icon={<Calculator className="h-5 w-5" />} />
            <Stat label="Execuções" value={plan.runs.length} hint="ordem aleatorizada" icon={<Dices className="h-5 w-5" />} tone="neutral" />
            <Stat label="Níveis" value={plan.recommended.levels} hint={levelsText || '—'} icon={<Beaker className="h-5 w-5" />} />
            <Stat label="Semente" value={<span className="font-mono text-lg">{plan.input.seed}</span>} hint="reproduz a ordem de execução" icon={<Sparkles className="h-5 w-5" />} tone="warning" />
          </>
        )}
      </div>}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Parâmetros do delineamento"
            description="Os padrões são recomendações; qualquer alteração fica registrada."
            icon={<Calculator className="h-4 w-4" />}
            action={
              attribute || draft?.expanded ? undefined : (
                <div className="flex flex-wrap gap-1.5">
                  <Button variant="outline" size="sm" onClick={applyRangeSigma}>
                    σ = faixa/{profile.defaultAssumptions.sigmaFromRangeDivisor}
                  </Button>
                  {profile.sigmaFromToleranceDivisor ? (
                    <Button variant="outline" size="sm" onClick={applyToleranceSigma}>
                      σ = T/{profile.sigmaFromToleranceDivisor}
                    </Button>
                  ) : null}
                </div>
              )
            }
          />
          <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Field
              label={
                <span className="inline-flex items-center gap-1">
                  <span>Tipo de delineamento</span>
                  <HelpTerm
                    topic={
                      input.designType === 'nested_destructive'
                        ? 'nested_destructive'
                        : input.designType === 'gage_rr'
                          ? 'gage_rr_crossed'
                          : input.designType === 'attribute_agreement'
                            ? 'attribute_kappa_ci'
                            : input.designType === 'split_plot'
                              ? 'split_plot_ancova'
                              : 'degrees_of_freedom'
                    }
                  />
                </span>
              }
              className="sm:col-span-2"
            >
              <Select
                value={input.designType}
                disabled={locked}
                onChange={(e) =>
                  changeDesignType(e.target.value as DesignInput['designType'])
                }
              >
                {profile.designTemplates.map((template) => (
                  <option key={template.id} value={template.designType}>
                    {template.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Input label="Semente" type="number" value={input.seed} disabled={locked} onChange={(e) => update('seed', Number(e.target.value))} />
            {riskAssessment && <div className="sm:col-span-2 lg:col-span-3">
              <LiveDecisionImpact
                title={
                  profile.designTemplates.find((t) => t.designType === input.designType)?.label ??
                  input.designType
                }
                theory={
                  input.designType === 'nested_destructive'
                    ? 'Modelo puramente aninhado: Operador > Amostra(Operador) > Corpo de Prova. Cada CP é consumido uma única vez; repetibilidade e homogeneidade do lote ficam combinadas no erro interno.'
                    : input.designType === 'gage_rr'
                      ? 'Modelo fatorial cruzado (Peças × Operadores × Réplicas): mede as mesmas peças em todos os operadores, permitindo isolar repetibilidade (EV), reprodutibilidade (AV), interação Peça×Operador e variação Peça-a-Peça (PV).'
                      : input.designType === 'split_plot'
                        ? 'Modelo de 2 estratos de erro (Parcela Principal vs. Subparcela): aleatoriza o fator difícil por bloco (testado contra Erro A) e o fator fácil dentro de cada parcela (testado contra Erro B).'
                        : input.designType === 'attribute_agreement'
                          ? 'Modelo categórico cego (Itens × Avaliadores × Réplicas): gera códigos aleatorizados para ocultar a referência e avalia concordância intra/interavaliador (Kappa) e taxas de erro FAR/FRR.'
                          : input.designType === 'iso5725'
                            ? 'Estudo colaborativo interlaboratorial (ISO 5725-2): decompõe a variância total de reprodutibilidade em repetibilidade interna (s_r) e variância entre laboratórios (s_L), com cartas de consistência de Mandel h e k.'
                            : 'Modelo para precisão e calibração: separa variabilidade entre dias/analistas/blocos da repetibilidade interna (s_r) e permite agrupamento (pooling) entre níveis homogêneos.'
                }
                impact={
                  input.designType === 'nested_destructive'
                    ? 'Principal risco de GL: b = 1 amostra/op zera ν_B(A) e poucos operadores (a = 2–3) restringem ν_A = a − 1. Use o Otimizador abaixo ou as mitigações (Pooling / Operador Fixo / MLS) na Análise.'
                    : input.designType === 'gage_rr'
                      ? 'Mesmo com 90 medições (10×3×3), ν_operador = 2. Garanta p ≥ 10 peças representativas do processo para estabilizar %GRR e ndc.'
                      : input.designType === 'split_plot'
                        ? 'O teste do fator difícil depende dos GL do Erro A: ν_EA = (blocos − 1)·(níveis_A − 1). Planeje ≥ 4 blocos para evitar baixa potência no fator principal.'
                        : input.designType === 'attribute_agreement'
                          ? 'A largura do IC do Kappa depende do nº de itens (N ≥ 30 recomendado) e da inclusão de 20–30% de amostras limítrofes (borderline).'
                          : 'Evite acumular muitas réplicas em apenas 1–2 dias: distribuir o mesmo esforço em mais dias/blocos eleva ν_eff e reduz drasticamente o fator k de incerteza.'
                }
                tone={
                  riskAssessment.overallRisk === 'critical'
                    ? 'warning'
                    : riskAssessment.overallRisk === 'robust'
                      ? 'success'
                      : 'info'
                }
                helpTopic={
                  input.designType === 'nested_destructive'
                    ? 'nested_destructive'
                    : input.designType === 'gage_rr'
                      ? 'gage_rr_crossed'
                      : input.designType === 'split_plot'
                        ? 'split_plot_ancova'
                        : input.designType === 'attribute_agreement'
                          ? 'attribute_kappa_ci'
                          : 'degrees_of_freedom'
                }
              />
            </div>}
            {!draft?.expanded && <Input
              label={
                <span className="inline-flex items-center gap-1">
                  <span>Confiança</span>
                  <HelpTerm topic={attribute ? 'attribute_kappa_ci' : 'coverage_factor_k'} />
                </span>
              }
              type="number"
              step="0.01"
              min="0.5"
              max="0.999"
              value={input.confidence}
              disabled={locked}
              onChange={(e) => update('confidence', Number(e.target.value))}
              hint={attribute ? 'Usada nos intervalos de κ.' : undefined}
            />}
            {attribute ? (
              <>
                <Input label="Avaliadores" type="number" min="2" value={input.nAnalysts} disabled={locked} onChange={(e) => update('nAnalysts', Number(e.target.value))} hint="AIAG MSA recomenda pelo menos 3." />
                <Input label="Réplicas por avaliador" type="number" min="2" value={input.nReplicates} disabled={locked} onChange={(e) => update('nReplicates', Number(e.target.value))} hint="Permite estimar a concordância intra-avaliador." />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>Itens (amostras)</span>
                      <HelpTerm topic="attribute_kappa_ci" />
                    </span>
                  }
                  type="number"
                  min="2"
                  value={input.nSamples}
                  disabled={locked}
                  onChange={(e) => update('nSamples', Number(e.target.value))}
                  hint="Inclua casos claros de cada categoria e itens limítrofes."
                />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>Itens limítrofes (incluídos no total)</span>
                      <HelpTerm topic="attribute_kappa_ci" />
                    </span>
                  }
                  type="number"
                  min="0"
                  max={input.nSamples}
                  value={input.nBorderlineSamples}
                  disabled={locked}
                  onChange={(e) => update('nBorderlineSamples', Number(e.target.value))}
                  hint="Itens próximos do limite entre categorias."
                />
                <Textarea
                  label="Categorias de referência"
                  className="min-h-[64px]"
                  value={levelsText}
                  disabled={locked}
                  onChange={(e) => {
                    setLevelsText(e.target.value);
                    setDirty(true);
                  }}
                  hint="Separe por vírgula. Ex.: conforme, não conforme. A referência de cada item será registrada na coleta."
                />
              </>
            ) : (
              <>
                {(!isPhysical || (input.nDays <= 1 && input.nLots <= 1)) && <>
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>Poder (1 − β)</span>
                      <HelpTerm topic="power_alpha_beta" />
                    </span>
                  }
                  type="number"
                  step="0.01"
                  min="0.5"
                  max="0.99"
                  value={input.power}
                  disabled={locked}
                  onChange={(e) => update('power', Number(e.target.value))}
                />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>α (bilateral)</span>
                      <HelpTerm topic="power_alpha_beta" />
                    </span>
                  }
                  type="number"
                  step="0.01"
                  min="0.001"
                  max="0.2"
                  value={input.alpha}
                  disabled={locked}
                  onChange={(e) => update('alpha', Number(e.target.value))}
                />
                <Input label="σ esperado" type="number" step="any" value={input.sigma} disabled={locked} onChange={(e) => update('sigma', Number(e.target.value))} hint={input.sigmaSource ? `Origem: ${input.sigmaSource}` : 'Dado piloto; sem piloto use T/6 ou faixa/6 e registre.'} />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>Efeito mínimo detectável</span>
                      <HelpTerm topic="power_alpha_beta" />
                    </span>
                  }
                  type="number"
                  step="any"
                  value={input.effect}
                  disabled={locked}
                  onChange={(e) => update('effect', Number(e.target.value))}
                />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>Margem de equivalência (TOST)</span>
                      <HelpTerm topic="tost_equivalence" />
                    </span>
                  }
                  type="number"
                  step="any"
                  value={input.margin}
                  disabled={locked}
                  onChange={(e) => update('margin', Number(e.target.value))}
                />
                <Input label="Precisão alvo (semi-amplitude)" type="number" step="any" value={input.targetPrecision} disabled={locked} onChange={(e) => update('targetPrecision', Number(e.target.value))} />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>Erro relativo admitido em s</span>
                      <HelpTerm topic="chi2_sigma_ci" />
                    </span>
                  }
                  type="number"
                  step="0.01"
                  value={input.relativeSdError}
                  disabled={locked}
                  onChange={(e) => update('relativeSdError', Number(e.target.value))}
                />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>Razão de variâncias</span>
                      <HelpTerm topic="welch_satterthwaite" />
                    </span>
                  }
                  type="number"
                  step="0.1"
                  value={input.varianceRatio}
                  disabled={locked}
                  onChange={(e) => update('varianceRatio', Number(e.target.value))}
                />
                <Input label="Razão entre laboratórios" type="number" step="0.1" value={input.betweenLabRatio} disabled={locked} onChange={(e) => update('betweenLabRatio', Number(e.target.value))} />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>Níveis (n)</span>
                      <HelpTerm topic="variance_pooling" />
                    </span>
                  }
                  type="number"
                  min="2"
                  value={input.nLevels}
                  disabled={locked}
                  onChange={(e) => update('nLevels', Number(e.target.value))}
                />
                </>}
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>{physical ? 'Operadores' : 'Analistas'}</span>
                      <HelpTerm topic="fixed_vs_random" />
                    </span>
                  }
                  type="number"
                  min={isPhysical ? 2 : 1}
                  value={input.nAnalysts}
                  disabled={locked}
                  onChange={(e) => update('nAnalysts', Number(e.target.value))}
                  hint={physical ? 'O estudo de precisão exige pelo menos 2 operadores.' : undefined}
                />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>Dias</span>
                      <HelpTerm topic="degrees_of_freedom" />
                    </span>
                  }
                  type="number"
                  min="1"
                  value={input.nDays}
                  disabled={locked}
                  onChange={(e) => update('nDays', Number(e.target.value))}
                />
                {!isPhysical && <Input label="Equipamentos" type="number" min="1" value={input.nEquipments} disabled={locked} onChange={(e) => update('nEquipments', Number(e.target.value))} />}
                <Input label="Lotes" type="number" min="1" value={input.nLots} disabled={locked} onChange={(e) => update('nLots', Number(e.target.value))} />
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>{isPhysical ? 'Réplicas por amostra e dia' : 'Réplicas'}</span>
                      <HelpTerm topic={physicalDestructive ? 'nested_destructive' : 'degrees_of_freedom'} />
                    </span>
                  }
                  type="number"
                  min="2"
                  value={input.nReplicates}
                  disabled={locked}
                  onChange={(e) => update('nReplicates', Number(e.target.value))}
                  hint={physicalDestructive ? 'Cada corpo de prova é consumido uma única vez.' : undefined}
                />
                {!isPhysical && <Input label="Laboratórios" type="number" min="2" value={input.nLabs} disabled={locked} onChange={(e) => update('nLabs', Number(e.target.value))} />}
                <Input
                  label={
                    <span className="inline-flex items-center gap-1">
                      <span>
                        {input.designType === 'nested_destructive'
                          ? 'Amostras por lote e operador'
                          : input.designType === 'gage_rr'
                            ? 'Peças por lote'
                            : 'Amostras (aninhado)'}
                      </span>
                      <HelpTerm
                        topic={
                          physicalDestructive
                            ? 'homogeneity_lot'
                            : input.designType === 'gage_rr'
                              ? 'gage_rr_crossed'
                              : 'degrees_of_freedom'
                        }
                      />
                    </span>
                  }
                  type="number"
                  min={input.designType === 'nested_destructive' ? '1' : '2'}
                  value={input.nSamples}
                  disabled={locked}
                  onChange={(e) => update('nSamples', Number(e.target.value))}
                  hint={
                    physicalDestructive
                      ? 'Cada operador avalia o mesmo número de amostras; cada amostra gera vários corpos de prova.'
                      : input.designType === 'gage_rr'
                        ? 'Use 10 peças cobrindo a variação real do processo, não só a tolerância.'
                        : undefined
                  }
                />
                {!isPhysical && <>
                <Textarea
                  label="Níveis experimentais"
                  className="min-h-[64px]"
                  value={levelsText}
                  disabled={locked}
                  onChange={(e) => {
                    setLevelsText(e.target.value);
                    setDirty(true);
                  }}
                  hint="Separe por vírgula. Use valores numéricos quando o parâmetro exigir níveis quantitativos."
                />
                <Textarea
                  label="Fatores (fatorial)"
                  className="min-h-[64px]"
                  value={factorsText}
                  disabled={locked}
                  onChange={(e) => {
                    setFactorsText(e.target.value);
                    setDirty(true);
                  }}
                  hint="Ex.: temperatura, pH, fluxo."
                />
                </>}
              </>
            )}
            <Textarea
              label="Notas do delineamento"
              className="min-h-[64px] sm:col-span-2 lg:col-span-3"
              value={input.notes}
              disabled={locked}
              onChange={(e) => update('notes', e.target.value)}
              placeholder="Restrições práticas, equipamentos disponíveis, cronograma…"
            />
            {!isPhysical && <div className="space-y-2 sm:col-span-2 lg:col-span-3">
              <Switch
                checked={input.manualOverride}
                disabled={locked}
                onChange={(checked) => update('manualOverride', checked)}
                label="Sobrescrever o total calculado"
                description="Use somente com justificativa; o relatório registra o total manual."
              />
              {input.manualOverride ? (
                <Input
                  label={attribute ? 'Total manual de classificações' : 'Total manual de medições'}
                  type="number"
                  min="2"
                  value={input.manualTotal ?? ''}
                  disabled={locked}
                  onChange={(e) => update('manualTotal', e.target.value ? Number(e.target.value) : null)}
                />
              ) : null}
            </div>}
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Resumo leigo" icon={<Sparkles className="h-4 w-4" />} />
            <CardBody className="space-y-3 text-sm text-ink-600 dark:text-ink-300">
              {stale && <Badge tone="warning">Último plano calculado</Badge>}
              <p>{plan.summary}</p>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {attribute ? (
                  <>
                    <div className="rounded-xl bg-ink-50 p-2.5 dark:bg-ink-800/60">
                      <p className="text-ink-400">Avaliadores</p>
                      <p className="font-semibold">{plan.recommended.analysts}</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 p-2.5 dark:bg-ink-800/60">
                      <p className="text-ink-400">Itens</p>
                      <p className="font-semibold">{plan.recommended.samples}</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 p-2.5 dark:bg-ink-800/60">
                      <p className="text-ink-400">Limítrofes</p>
                      <p className="font-semibold">{plan.recommended.borderlineSamples ?? 0}</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 p-2.5 dark:bg-ink-800/60">
                      <p className="text-ink-400">Réplicas</p>
                      <p className="font-semibold">{plan.recommended.replicates}</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 p-2.5 dark:bg-ink-800/60 col-span-2">
                      <p className="text-ink-400">Categorias de referência</p>
                      <p className="font-semibold">{levelsText || '—'}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="rounded-xl bg-ink-50 p-2.5 dark:bg-ink-800/60">
                      <p className="text-ink-400">Analistas</p>
                      <p className="font-semibold">{plan.recommended.analysts}</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 p-2.5 dark:bg-ink-800/60">
                      <p className="text-ink-400">Dias</p>
                      <p className="font-semibold">{plan.recommended.days}</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 p-2.5 dark:bg-ink-800/60">
                      <p className="text-ink-400">Réplicas</p>
                      <p className="font-semibold">{plan.recommended.replicates}</p>
                    </div>
                    <div className="rounded-xl bg-ink-50 p-2.5 dark:bg-ink-800/60">
                      <p className="text-ink-400">{schedule ? 'Lotes' : 'Laboratórios'}</p>
                      <p className="font-semibold">{schedule?.lots ?? plan.recommended.labs}</p>
                    </div>
                  </>
                )}
              </div>
              <Button variant="outline" size="sm" className="w-full" disabled={locked || saving} onClick={recalculate}>
                <RefreshCw className="h-3.5 w-3.5" /> Recalcular plano
              </Button>
            </CardBody>
          </Card>

          {plan.warnings.length ? (
            <Alert tone="warning" title="Avisos do delineamento">
              <ul className="list-disc space-y-1 pl-4">
                {plan.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </Alert>
          ) : null}

          <Card>
            <CardHeader title="Pressupostos registrados" />
            <CardBody>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-ink-500">
                {plan.assumptions.map((assumption) => (
                  <li key={assumption}>{assumption}</li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </div>
      </div>

      {riskAssessment && <>
      <DesignRiskPanel
        assessment={riskAssessment}
        input={{
          ...input,
          levels: parseList(levelsText),
          factors: parseList(factorsText),
        }}
        profileId={profile.id}
        locked={locked}
        onApplyOptimization={applyOptimizedPatch}
      />

      <StudyDiagram
        input={{
          ...input,
          levels: parseList(levelsText),
          factors: parseList(factorsText),
        }}
        assessment={riskAssessment}
      />
      </>}

      <Card>
        <CardHeader
          title={
            !showModel ? 'Aleatorização do plano' : attribute ? (
              'Aleatorização e cegamento'
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span>Curva de poder</span>
                <HelpTerm topic="power_alpha_beta" />
              </span>
            )
          }
          description={
            !showModel ? 'Sorteio por dia e rodada de réplica.' : attribute
              ? 'A semente reproduz os códigos das amostras e a ordem de apresentação. O avaliador não deve ver a referência.'
              : 'Probabilidade de detectar o efeito mínimo em função do n por grupo.'
          }
          action={
            <Button
              variant="outline"
              size="sm"
              disabled={locked || saving}
              onClick={() => {
                const draw = Math.floor(Math.random() * 1_000_000);
                const seed = draw === input.seed ? (draw + 1) % 1_000_000 : draw;
                preview({ seed }, `Nova ordem aleatorizada com semente ${seed}.`);
              }}
            >
              <Dices className="h-3.5 w-3.5" /> Realeatorizar
            </Button>
          }
        />
        <CardBody>
          {!showModel || schedule?.expanded ? (
            <p className="text-sm">A quantidade de execuções dimensiona o material. O poder estatístico depende do modelo de análise.</p>
          ) : attribute ? (
            <div className="space-y-2 text-sm text-ink-600 dark:text-ink-300">
              <p>
                Cada avaliador recebe os itens em ordem aleatória, identificados apenas pelo
                código cego. A referência de cada item é registrada separadamente pelo
                responsável pelo estudo e não é exibida durante a classificação.
              </p>
              <ul className="list-disc space-y-1 pl-5 text-xs text-ink-500">
                <li>Não use o mesmo código para itens diferentes entre avaliadores.</li>
                <li>Mantenha as réplicas do mesmo avaliador separadas no tempo.</li>
                <li>Registre a categoria observada sem consultar a referência.</li>
                <li>Se a semente mudar, salve o delineamento para preservar a rastreabilidade.</li>
              </ul>
            </div>
          ) : (
            <PowerCurveChart data={plan.powerCurve} targetPower={input.power} recommended={input.nReplicates} />
          )}
        </CardBody>
      </Card>

      {showModel && !schedule?.expanded && <Card>
        <CardHeader title="Cálculo por parâmetro" description="O maior total define o n recomendado do estudo." />
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Parâmetro</th>
                <th>Método</th>
                <th className="text-right">{attribute ? 'Itens' : 'n / grupo'}</th>
                <th className="text-right">{attribute ? 'Avaliadores × réplicas' : 'Grupos'}</th>
                <th className="text-right">Total</th>
                {!attribute ? (
                  <>
                    <th className="text-right">Poder</th>
                    <th className="text-right">Precisão</th>
                  </>
                ) : null}
                <th>Fórmula</th>
              </tr>
            </thead>
            <tbody>
              {plan.parameterPlans.map((parameter) => {
                const label =
                  profile.parameters.find((definition) => definition.key === parameter.key)?.label ??
                  parameter.key;
                return (
                  <tr key={parameter.key}>
                    <td className="font-medium">{label}</td>
                    <td className="text-xs text-ink-500">
                      {parameter.method === 'attribute_agreement'
                        ? 'concordância de atributo'
                        : parameter.method}
                    </td>
                    <td className="text-right font-mono text-xs">{parameter.nPerGroup ?? '—'}</td>
                    <td className="text-right font-mono text-xs">{parameter.groups ?? '—'}</td>
                    <td className="text-right font-mono text-xs font-semibold">{parameter.total}</td>
                    {!attribute ? (
                      <>
                        <td className="text-right font-mono text-xs">{parameter.achievedPower === null ? '—' : `${(parameter.achievedPower * 100).toFixed(1)}%`}</td>
                        <td className="text-right font-mono text-xs">{parameter.achievedPrecision === null ? '—' : fmt(parameter.achievedPrecision)}</td>
                      </>
                    ) : null}
                    <td className="max-w-[260px] font-mono text-[10px] text-ink-500">{parameter.formula}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>}

      {schedule && !issue && !stale && <ResourceSimulation locked={locked} created={bundle.design?.createdAt} seed={input.seed} key={JSON.stringify([bundle.validation.id,bundle.validation.version,bundle.design?.id,bundle.design?.createdAt,input.seed,schedule])} schedule={schedule} studyId={bundle.validation.id} studyVersion={String(bundle.validation.version)} designId={bundle.design && JSON.stringify(bundle.design.plan) === JSON.stringify(plan) ? bundle.design.id : null} />}
      <Card>
        <CardHeader
          title="Plano de execução"
          description={`Primeiras ${Math.min(plan.runs.length, 60)} de ${plan.runs.length} execuções na ordem aleatorizada.`}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="outline">semente {plan.input.seed}</Badge>
              {schedule && (
                <Button variant="outline" size="sm" disabled={!!issue || stale}
                  onClick={() => downloadText('\uFEFF' + physicalPlanCsv(plan, bundle),
                    `plano-${plan.input.designType}-${plan.input.seed}.csv`, 'text/csv;charset=utf-8')}>
                  <Download className="h-4 w-4" /> Exportar plano CSV
                </Button>
              )}
            </div>
          }
        />
        <div className="max-h-[420px] overflow-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                {schedule && <th>ID da execução</th>}
                {!attribute ? (
                  <>
                    <th>Nível</th>
                    <th>Analista</th>
                    <th>Dia</th>
                    <th>Equipamento</th>
                    <th>Lote</th>
                  </>
                ) : null}
                <th>Amostra</th>
                {attribute ? <th>Avaliador</th> : null}
                {plan.runs.some((run) => run.partId) ? <th>Peça</th> : null}
                {plan.runs.some((run) => run.specimen) ? <th>Corpo de prova</th> : null}
                <th>Réplica</th>
                <th>Combinação</th>
              </tr>
            </thead>
            <tbody>
              {plan.runs.slice(0, 60).map((run) => (
                <tr key={run.runOrder}>
                  <td className="font-mono text-xs">{run.runOrder}</td>
                  {schedule && <td className="whitespace-nowrap font-mono text-xs">{run.plannedRunId}</td>}
                  {!attribute ? (
                    <>
                      <td>{run.level || '—'}</td>
                      <td>{run.analyst || '—'}</td>
                      <td>{run.day || '—'}</td>
                      <td>{run.equipment || '—'}</td>
                      <td>{run.lot || '—'}</td>
                    </>
                  ) : null}
                  <td>{run.sample || '—'}</td>
                  {attribute ? <td>{run.analyst || '—'}</td> : null}
                  {plan.runs.some((item) => item.partId) ? (
                    <td className="font-mono text-xs">{run.partId || '—'}</td>
                  ) : null}
                  {plan.runs.some((item) => item.specimen) ? (
                    <td className="font-mono text-xs">{run.specimen || '—'}</td>
                  ) : null}
                  <td className="text-center font-mono text-xs">{run.replicate || '—'}</td>
                  <td className="max-w-[360px] truncate text-xs text-ink-500" title={run.combination}>{run.combination}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </StepShell>
  );
}
