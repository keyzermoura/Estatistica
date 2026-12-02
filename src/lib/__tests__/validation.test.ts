import { describe, expect, it } from 'vitest';
import {
  assertMeasurementIdentities,
  assertAn05MeasurementData,
  validateAn05MeasurementData,
  validateAn05ReplicateSequence,
  assertMethodTolerance,
  normalizeMethodFamily,
  validateMeasurementIdentities,
  validateMethodTolerance,
} from '../validation';

describe('validações do modelo de dados', () => {
  it('exige part_id nas famílias dimensional e physical-nondestructive', () => {
    const issues = validateMeasurementIdentities(
      [
        { runOrder: 1, partId: 'P-1', specimen: '', destructive: false },
        { runOrder: 2, partId: '  ', specimen: '', destructive: false },
      ],
      'dimensional',
    );
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain('part_id');
    expect(issues[0]).toContain('Linha 2');
    expect(() =>
      assertMeasurementIdentities([{ runOrder: 1, partId: '' }], 'dimensional'),
    ).toThrow(/part_id/);
    expect(() =>
      assertMeasurementIdentities([{ runOrder: 1, partId: '' }], 'physical-nondestructive'),
    ).toThrow(/part_id/);
    expect(() =>
      assertMeasurementIdentities([{ runOrder: 1, partId: '' }], 'analytical'),
    ).not.toThrow();
  });

  it('exige specimen quando destructive = 1', () => {
    const issues = validateMeasurementIdentities(
      [
        { runOrder: 1, partId: 'P-1', specimen: 'CP-1', destructive: true },
        { runOrder: 2, partId: 'P-2', specimen: '', destructive: 1 },
      ],
      'physical-destructive',
    );
    expect(issues).toHaveLength(1);
    expect(issues[0]).toContain('corpo de prova');
    expect(issues[0]).toContain('Linha 2');
    expect(() =>
      assertMeasurementIdentities(
        [{ runOrder: 1, specimen: 'CP-1', destructive: true }],
        'physical-destructive',
      ),
    ).not.toThrow();
  });

  it('exige LSL menor que USL quando ambos existem', () => {
    expect(validateMethodTolerance({ lsl: 1, usl: 2 })).toEqual([]);
    expect(validateMethodTolerance({ lsl: null, usl: 2 })).toEqual([]);
    expect(validateMethodTolerance({ lsl: 2, usl: 2 })[0]).toContain('LSL');
    expect(validateMethodTolerance({ lsl: 3, usl: 2 })[0]).toContain('USL');
    expect(() => assertMethodTolerance({ lsl: 10, usl: 9 })).toThrow(/LSL/);
  });

  it('normaliza famílias antigas/desconhecidas para analytical', () => {
    expect(normalizeMethodFamily(undefined)).toBe('analytical');
    expect(normalizeMethodFamily('')).toBe('analytical');
    expect(normalizeMethodFamily('DIMENSIONAL')).toBe('dimensional');
    expect(normalizeMethodFamily('physical-destructive')).toBe('physical-destructive');
    expect(normalizeMethodFamily('inexistente')).toBe('analytical');
  });
});


describe('integridade dos dados AN-05 (Lote 1)', () => {
  const validRows = [
    { validationId: 'V1', runOrder: 1, analyst: 'A1', equipment: 'EQ1', day: 'D1', partId: 'P1', replicate: 1 },
    { validationId: 'V1', runOrder: 2, analyst: 'A1', equipment: 'EQ1', day: 'D1', partId: 'P1', replicate: 2 },
    { validationId: 'V1', runOrder: 3, analyst: 'A2', equipment: 'EQ2', day: 'D1', partId: 'P1', replicate: 1 },
  ];

  it('aceita réplicas positivas e repetidas em células diferentes', () => {
    expect(validateAn05MeasurementData(validRows)).toEqual([]);
  });
  it('rejeita Analista contendo apenas espaços', () => {
    const issues = validateAn05MeasurementData([
      { ...validRows[0], analyst: '   ' },
    ]);
    expect(issues.join(' ')).toMatch(/Analista obrigatório/);
  });

  it('preserva Analista e Equipamento como atributos independentes', () => {
    const row = { ...validRows[0], analyst: 'A1', equipment: 'EQ-2' };
    expect(validateAn05MeasurementData([row])).toEqual([]);
    expect(row.analyst).toBe('A1');
    expect(row.equipment).toBe('EQ-2');
  });

  it('aceita a mesma peça identificada em dias distintos', () => {
    expect(
      validateAn05MeasurementData([
        { ...validRows[0], day: 'D1', replicate: 1 },
        { ...validRows[0], day: 'D2', replicate: 1, runOrder: 2 },
      ]),
    ).toEqual([]);
  });

  it('aceita réplica 1 em peças diferentes da mesma célula Analista × Dia', () => {
    expect(
      validateAn05MeasurementData([
        { ...validRows[0], partId: 'P1', replicate: 1 },
        { ...validRows[0], partId: 'P2', replicate: 1, runOrder: 2 },
      ]),
    ).toEqual([]);
  });


  it('não infere Analista a partir de Equipamento', () => {
    const issues = validateAn05MeasurementData([
      { ...validRows[0], analyst: '', equipment: 'EQ1' },
    ]);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatch(/Analista obrigatório/);
    expect(issues[0]).toMatch(/Equipamento.*não substitui Analista/);
  });

  it('exige peça e dia identificados', () => {
    const issues = validateAn05MeasurementData([
      { ...validRows[0], partId: '  ', day: '' },
    ]);
    expect(issues.join(' ')).toMatch(/partId\) obrigatório/);
    expect(issues.join(' ')).toMatch(/Dia obrigatório/);
  });

  it.each([0, -1, 1.5, null, undefined])('rejeita réplica inválida: %s', (replicate) => {
    const issues = validateAn05MeasurementData([
      { ...validRows[0], replicate },
    ]);
    expect(issues.join(' ')).toMatch(/inteiro positivo explicitamente informado/);
  });

  it('detecta réplica duplicada na mesma célula sem confundir analistas', () => {
    const issues = validateAn05MeasurementData([
      validRows[0],
      { ...validRows[0], runOrder: 4, equipment: 'EQ2' },
    ]);
    expect(issues.join(' ')).toMatch(/Réplica 1 duplicada/);
    expect(() => assertAn05MeasurementData([validRows[0], validRows[0]])).toThrow(/duplicada/);
  });

  it('não inclui Equipamento na chave da célula', () => {
    const issues = validateAn05MeasurementData([
      validRows[0],
      { ...validRows[0], runOrder: 4, equipment: 'EQ-ALTERADO' },
    ]);
    expect(issues.join(' ')).toMatch(/Réplica 1 duplicada/);
  });

  it.each(['', '2', NaN] as const)('rejeita réplica não numérica no limite de validação: %s', (replicate) => {
    const issues = validateAn05MeasurementData([
      { ...validRows[0], replicate: replicate as unknown as number },
    ]);
    expect(issues.join(' ')).toMatch(/inteiro positivo explicitamente informado/);
  });

  it('aceita a mesma réplica em dias diferentes e em peças diferentes', () => {
    expect(validateAn05MeasurementData([
      { ...validRows[0], partId: 'P1', day: 'D1', replicate: 1 },
      { ...validRows[0], partId: 'P1', day: 'D2', replicate: 1, runOrder: 2 },
      { ...validRows[0], partId: 'P2', day: 'D1', replicate: 1, runOrder: 3 },
    ])).toEqual([]);
  });

});


describe('sequência de réplicas AN-05', () => {
  const row = (analyst: string, replicate: number) => ({
    validationId: 'V1',
    runOrder: replicate,
    analyst,
    equipment: 'EQ1',
    day: 'D1',
    partId: 'P1',
    replicate,
  });

  it('sinaliza lacunas sem renumerar as réplicas', () => {
    const warnings = validateAn05ReplicateSequence([
      row('A1', 1),
      row('A1', 3),
    ]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/2 ausente/);
    expect(warnings[0]).toMatch(/Nenhuma réplica foi renumerada/);
  });

  it('não confunde sequências de analistas diferentes', () => {
    expect(
      validateAn05ReplicateSequence([
        row('A1', 1),
        row('A2', 1),
      ]),
    ).toEqual([]);
  });

  it('não emite alerta para sequência completa', () => {
    expect(
      validateAn05ReplicateSequence([
        row('A1', 1),
        row('A1', 2),
        row('A1', 3),
      ]),
    ).toEqual([]);
  });
});
