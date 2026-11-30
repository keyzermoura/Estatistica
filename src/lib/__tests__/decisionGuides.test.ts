import { describe, expect, it } from 'vitest';
import { DECISION_GUIDES, type DecisionGuideId } from '../decisionGuides';
import { STATISTICAL_GLOSSARY } from '../statisticalGlossary';

describe('DECISION_GUIDES & STATISTICAL_GLOSSARY — integridade da teoria orientativa', () => {
  const expectedGuideIds: DecisionGuideId[] = [
    'step_method',
    'step_parameters',
    'step_design',
    'step_collection',
    'analysis_parameters',
    'analysis_qc',
    'analysis_uncertainty',
    'analysis_conformity',
    'analysis_assumptions',
    'step_report',
    'step_audit',
  ];

  it('cobre todas as 7 etapas do wizard e todas as 5 abas de análise', () => {
    for (const id of expectedGuideIds) {
      const guide = DECISION_GUIDES[id];
      expect(guide).toBeDefined();
      expect(guide.title.length).toBeGreaterThan(10);
      expect(guide.purpose.length).toBeGreaterThan(20);
      expect(guide.decisions.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('garante que todos os tópicos ? referenciados existem no glossário', () => {
    for (const guide of Object.values(DECISION_GUIDES)) {
      for (const topic of guide.quickTopics) {
        expect(STATISTICAL_GLOSSARY[topic]).toBeDefined();
      }
      for (const dec of guide.decisions) {
        expect(dec.theory.length).toBeGreaterThan(15);
        expect(dec.impactIfWrong.length).toBeGreaterThan(15);
        expect(dec.recommendation.length).toBeGreaterThan(15);
        if (dec.helpTopic) {
          expect(STATISTICAL_GLOSSARY[dec.helpTopic]).toBeDefined();
        }
      }
    }
  });

  it('garante que todos os relatedTopics do glossário apontam para entradas válidas', () => {
    const entries = Object.values(STATISTICAL_GLOSSARY);
    expect(entries.length).toBeGreaterThanOrEqual(24);
    for (const entry of entries) {
      for (const rel of entry.relatedTopics ?? []) {
        expect(STATISTICAL_GLOSSARY[rel]).toBeDefined();
      }
    }
  });
});
