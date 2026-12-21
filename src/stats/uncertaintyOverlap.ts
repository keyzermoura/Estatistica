export interface ContributionCoverage {
  id: string;
  studyId: string;
  evidenceId: string;
  effects: string[];
}

export interface CoverageFinding {
  kind: 'duplicate_evidence' | 'possible_overlap' | 'unknown_coverage';
  ids: string[];
  effects: string[];
}

/** Screening only: matching effect labels do not establish statistical dependence. */
export function diagnoseContributionCoverage(items: ContributionCoverage[]): CoverageFinding[] {
  const findings: CoverageFinding[] = [];
  const normalize = (s: string) => s.trim();
  const ids = new Set<string>();
  for (const item of items) {
    if (!item.id.trim() || ids.has(item.id.trim())) throw new Error('Identificador de contribuição ausente ou duplicado.');
    ids.add(item.id.trim());
    if (!item.studyId.trim() || !item.evidenceId.trim() || !item.effects.some(e => e.trim())) {
      findings.push({kind:'unknown_coverage',ids:[item.id],effects:[]});
    }
  }
  for (let i=0;i<items.length;i++) {
    const a=items[i];
    for(let j=i+1;j<items.length;j++) {
      const b=items[j];
      const effects=[...new Set(a.effects.map(normalize).filter(e=>e && b.effects.map(normalize).includes(e)))];
      if (a.studyId.trim() && a.evidenceId.trim() && normalize(a.studyId)===normalize(b.studyId) && normalize(a.evidenceId)===normalize(b.evidenceId) && effects.length) {
        findings.push({kind:'duplicate_evidence',ids:[a.id,b.id],effects});
      } else if(effects.length) {
        findings.push({kind:'possible_overlap',ids:[a.id,b.id],effects});
      }
    }
  }
  return findings;
}
