import { useState } from 'react';
import { Save, SlidersHorizontal } from 'lucide-react';
import type { ReportConfig } from '../../../lib/types';
import { HelpTerm } from '../../../components/StatisticalHelp';
import { LiveDecisionImpact } from '../../../components/DecisionGuidePanel';
import { Badge, Button, Card, CardBody, CardHeader, Field, Select, Switch } from '../../../components/ui';

export function DestructiveModelCard({
  reportConfig,
  locked,
  onSave,
}: {
  reportConfig: ReportConfig;
  locked: boolean;
  onSave: (patch: Partial<ReportConfig>) => void;
}) {
  const [poolNonSignificant, setPoolNonSignificant] = useState(
    reportConfig.nestedPoolNonSignificant === true,
  );
  const [operatorEffect, setOperatorEffect] = useState<'random' | 'fixed'>(
    reportConfig.nestedOperatorEffect ?? 'random',
  );
  const [ciMethod, setCiMethod] = useState<'satterthwaite' | 'mls'>(
    reportConfig.nestedCiMethod ?? 'satterthwaite',
  );

  const dirty =
    poolNonSignificant !== (reportConfig.nestedPoolNonSignificant === true) ||
    operatorEffect !== (reportConfig.nestedOperatorEffect ?? 'random') ||
    ciMethod !== (reportConfig.nestedCiMethod ?? 'satterthwaite');

  const handleApply = () => {
    onSave({
      nestedPoolNonSignificant: poolNonSignificant,
      nestedOperatorEffect: operatorEffect,
      nestedCiMethod: ciMethod,
    });
  };

  return (
    <Card>
      <CardHeader
        title={
          <span className="inline-flex items-center gap-1.5">
            <span>Modelagem Estatística Destrutiva (Mitigação de GL Baixos)</span>
            <HelpTerm topic="nested_destructive" />
          </span>
        }
        description="Ajuste o modelo ANOVA aninhado quando poucos operadores (a = 2–3) ou amostras (b = 2) degradam os graus de liberdade."
        icon={<SlidersHorizontal className="h-4 w-4" />}
        action={
          <div className="flex items-center gap-2">
            {dirty ? <Badge tone="warning">não salvo</Badge> : null}
            <Button
              size="sm"
              variant={dirty ? 'primary' : 'outline'}
              disabled={locked || !dirty}
              onClick={handleApply}
            >
              <Save className="h-3.5 w-3.5" /> Aplicar modelagem
            </Button>
          </div>
        }
      />
      <CardBody className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-800 dark:text-ink-100">
              1. Pooling condicional de B(A)
            </span>
            <HelpTerm topic="variance_pooling" />
          </div>
          <Switch
            checked={poolNonSignificant}
            disabled={locked}
            onChange={setPoolNonSignificant}
            label="Agrupar amostras se p > 0,25"
            description="Quando não há variação entre amostras (Bancroft/Montgomery), une B(A) ao erro residual para ampliar os GL do teste F."
          />
        </div>

        <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
          <Field
            label={
              <span className="inline-flex items-center gap-1">
                <span>2. Efeito de Operador</span>
                <HelpTerm topic="fixed_vs_random" />
              </span>
            }
            hint={
              operatorEffect === 'fixed'
                ? 'Equipe fechada: testa viés sistemático via ANOVA F sem injetar ν_A = a−1 em σ²_GRR.'
                : 'População aberta: σ²_oper entra como componente aleatório em σ²_GRR.'
            }
          >
            <Select
              value={operatorEffect}
              disabled={locked}
              onChange={(e) => setOperatorEffect(e.target.value as 'random' | 'fixed')}
            >
              <option value="random">Aleatório (extrapola p/ novos operadores)</option>
              <option value="fixed">Fixo (equipe fechada de 2–3 técnicos)</option>
            </Select>
          </Field>
        </div>

        <div className="rounded-xl border border-ink-200 p-3 dark:border-ink-800">
          <Field
            label={
              <span className="inline-flex items-center gap-1">
                <span>3. Método de IC (σ_GRR e %P/T)</span>
                <HelpTerm topic="welch_satterthwaite" />
              </span>
            }
            hint={
              ciMethod === 'mls'
                ? 'Modified Large Sample (Burdick & Graybill / Ting et al.): cobertura robusta mesmo com ν = 2–3.'
                : 'Aproximação clássica de Welch–Satterthwaite (comparativo MLS exibido na tabela).'
            }
          >
            <Select
              value={ciMethod}
              disabled={locked}
              onChange={(e) => setCiMethod(e.target.value as 'satterthwaite' | 'mls')}
            >
              <option value="satterthwaite">Welch–Satterthwaite (clássico)</option>
              <option value="mls">MLS — Burdick & Graybill (robusto p/ GL baixos)</option>
            </Select>
          </Field>
        </div>

        <div className="md:col-span-3">
          <LiveDecisionImpact
            title={`Pooling B(A): ${poolNonSignificant ? 'Ativado (p > 0,25)' : 'Desativado'} · Operador: ${operatorEffect === 'fixed' ? 'Fixo' : 'Aleatório'} · IC: ${ciMethod === 'mls' ? 'MLS (Burdick & Graybill)' : 'Satterthwaite'}`}
            theory={
              `${operatorEffect === 'fixed' ? 'Operadores são tratados como equipe fechada (avaliados via teste F + comparações múltiplas Tukey HSD, sem somar σ²_oper à variância aleatória de GRR).' : 'Operadores são tratados como amostra aleatória da população (σ²_oper entra em σ²_GRR com ν_A = a − 1).'} ${poolNonSignificant ? 'Se p_B(A) > 0,25, a variação entre amostras é agrupada ao erro interno para elevar os GL.' : 'Amostras dentro de operador B(A) permanecem separadas do erro interno.'}`
            }
            impact={
              ciMethod === 'mls'
                ? 'O intervalo de confiança MLS preserva cobertura real de 95% mesmo com ν = 2–3, evitando subestimar ou explodir %P/T; todas as escolhas acima são registradas automaticamente nos Pressupostos do Relatório.'
                : 'Com Welch–Satterthwaite clássico, poucos operadores (a = 2–3) podem produzir ICs largos se σ_oper for relevante — compare sempre com a coluna MLS ou ative MLS quando ν_eff < 10.'
            }
            tone={operatorEffect === 'fixed' || ciMethod === 'mls' ? 'success' : 'info'}
            helpTopic="nested_destructive"
          />
        </div>
      </CardBody>
    </Card>
  );
}
