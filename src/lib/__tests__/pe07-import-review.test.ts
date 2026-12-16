import { describe, expect, it } from 'vitest';
import * as XLSX from 'xlsx';
import { buildDesign } from '../../stats/design';
import { DEFAULT_DESIGN_INPUT, type DesignInput, type Method, type Validation } from '../types';
import {
  buildDesignTemplateXlsx,
  buildMeasurementsXlsx,
  importedToMeasurements,
  measurementsToCsv,
  physicalPlanCsv,
  readDataSheet,
} from '../spreadsheet';
import { importSource, reviewSpreadsheet } from '../importReview';

const csv = (text: string) => new TextEncoder().encode(text);
function target(destructive = false) {
  const family = destructive ? 'physical-destructive' : 'physical-nondestructive';
  const input: DesignInput = {
    ...DEFAULT_DESIGN_INPUT,
    designType: destructive ? 'nested_destructive' : 'gage_rr',
    nDays: destructive ? 3 : 2,
    nSamples: destructive ? 4 : 6,
    nAnalysts: 3,
    nLots: 2,
    nReplicates: 2,
    seed: destructive ? 7153 : 4821,
  };
  const plan = buildDesign(input, { profileId: family });
  return {
    method: { family, unit: destructive ? 'N' : 'mm' } as Method,
    validation: { id: 'estudo-01', version: 2 } as Validation,
    design: {
      id: 'plano',
      validationId: 'estudo-01',
      seed: input.seed,
      input,
      plan,
      createdAt: '2026-12-14',
    },
  };
}
const x = target();
const n = target(true);
function workbook(sheet: XLSX.WorkSheet) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Coleta');
  return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
}
const labHeader =
  'Ordem;Dia;Analista;Lote;Amostra;Corpo de prova;Repetição;Desenho;Natureza;Semente;Amostras por lote por analista;Analistas;Dias;Lotes;Repetições;Bloco de sorteio;Versão do sorteio';
const labRow =
  '1;1;Analista 1;L01;AM-001;CP-001;2;Cruzado;Não destrutivo;4821;6;3;2;2;2;Dia × repetição;v1';
describe('PE-07 • conferência prévia, sem gravação parcial', () => {
  for (const t of [x, n]) {
    it(`distingue plano, modelo e resultados para ${t.method.family}`, () => {
      const plan = physicalPlanCsv(t.design.plan, t);
      const empty = reviewSpreadsheet(csv(plan), t);
      expect(empty).toMatchObject({ total: 144, pending: 144, rejected: 0, rows: [] });
      expect(empty.errors.join()).toMatch(/Sem resultados/);
      const template = buildDesignTemplateXlsx(t);
      const model = reviewSpreadsheet(template, t);
      expect(model).toMatchObject({ total: 144, pending: 144, rejected: 0, content: 'Modelo' });
      const sheet = readDataSheet(template).sheet;
      const values = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 })[0].indexOf('Valor');
      sheet[XLSX.utils.encode_cell({ r: 1, c: values })] = { t: 'n', v: 3.125 };
      const one = reviewSpreadsheet(workbook(sheet), t);
      expect(one.balance).toMatchObject({ matched: 144, filled: 1, missing: [] });
      expect(one.balance?.pending).toHaveLength(143);
      expect(one.errors).toEqual([]);
      expect(one).toMatchObject({ lines: [2], pending: 143 });
      expect(one.rows[0]).toMatchObject({
        value: 3.125,
        plannedRunId: t.design.plan.runs[0].plannedRunId,
      });
      const full = plan
        .split('\r\n')
        .map((row, i) => {
          if (!i) return row;
          const cells = row.split(';');
          cells[10] = i === 1 ? '0' : '-2,3e-3';
          return cells.join(';');
        })
        .join('\r\n');
      const completed = reviewSpreadsheet(csv(full), t);
      expect(completed.errors).toEqual([]);
      expect(completed).toMatchObject({
        pending: 0,
        total: 144,
        contract: 'VM-PE/1',
        content: 'Plano',
      });
      expect(completed.rows[0].value).toBe(0);
      expect(completed.rows[1].value).toBe(-0.0023);
      const measurements = importedToMeasurements(completed.rows, t.validation.id);
      measurements[0].manufacturer = 'Ação nº 01';
      measurements[0].notes = 'Medição; íntegra';
      measurements[1].value = 0.123456789012345;
      for (const bytes of [
        csv(measurementsToCsv(measurements, t)),
        buildMeasurementsXlsx({ ...t, measurements }),
      ]) {
        const out = reviewSpreadsheet(bytes, t);
        expect(out.errors).toEqual([]);
        expect(out.content).toBe('Resultados');
        expect(out.rows).toEqual(
          measurements.map(({ id: _id, validationId: _validationId, ...row }) => row),
        );
      }
    });
  }
  for (const format of ['CSV', 'XLSX']) {
    const file = (text: string) =>
      format === 'CSV'
        ? csv(text)
        : workbook(XLSX.utils.aoa_to_sheet(text.split('\n').map((s) => s.split(';'))));
    it(`${format} distingue ambiguidade, zeros, notação científica e linhas pendentes`, () => {
      const bytes = file(
        'Amostra;Parte;Valor;Unidade\n001;0001;3,125;mm\n002;0002;1.234,56;mm\n003;0003;;mm\n004;0004;-2,3e-3;mm',
      );
      const review = reviewSpreadsheet(bytes, x);
      expect(review).toMatchObject({ rejected: 1, pending: 1, total: 4, lines: [3, 5] });
      expect(review.errors[0]).toMatch(/Linha 2 .*ambíguo/);
      expect(() =>
        importSource(
          review,
          'teste',
          'a'.repeat(64),
          x,
          importedToMeasurements(review.rows, 'estudo-01'),
        ),
      ).toThrow(/prévia/);
      expect(reviewSpreadsheet(bytes, x, 'point').rejected).toBe(3);
      const accepted = reviewSpreadsheet(bytes, x, 'comma');
      expect(accepted.rows.map((r) => r.value)).toEqual([3.125, 1234.56, -0.0023]);
      expect(accepted.rows[0]).toMatchObject({ sample: '001', partId: '0001' });
      expect(accepted.rows[0].plannedRunId).toBeUndefined();
      expect(accepted.warnings.join()).toContain('sem vínculo');
    });
    it(`${format} bloqueia texto residual, unidade conflitante, campo ausente e colunas extras ou duplicadas`, () => {
      for (const [text, match] of [
        ['Parte;Valor\nP1;12 mg', /inválido/],
        ['Parte;Valor;Unidade\nP1;1;cm', /Unidade divergente/],
        ['Amostra;Valor\n001;1', /peça/],
        ['Parte;Valor;Extra\nP1;1;2', /inesperada/],
        ['Parte;Valor;Resultado\nP1;1;2', /duplicada/],
        ['Parte;Valor;Réplica\nP1;1;1.5', /inteiro/],
        ['Parte;Valor\nP1;1.234', /ambíguo/],
      ] as const) {
        const out = reviewSpreadsheet(file(text), x);
        expect(out.errors.join()).toMatch(match);
        expect(out).toMatchObject({ total: 1, rejected: 1, rows: [] });
      }
    });
  }
  it('exige estudo, versão, família, contrato, semente e execução do plano', () => {
    const text = physicalPlanCsv(x.design.plan, x)
      .split('\r\n')
      .slice(0, 2)
      .join('\r\n')
      .replace(';;Cruzado', ';7;Cruzado');
    const id = x.design.plan.runs[0].plannedRunId!;
    expect(reviewSpreadsheet(csv(text), x).rows).toHaveLength(1);
    for (const [from, to, match] of [
      ['VM-PE/1', 'VM-PE/2', /contrato/],
      ['estudo-01;2', 'estudo-01;3', /versão/],
      ['estudo-01', 'estudo-02', /Estudo/],
      ['physical-nondestructive', 'attribute', /Família/],
      [';4821;', ';4822;', /Semente/],
      [id, '', /ID/],
      [id, 'desconhecido', /ausente/],
      [';1;7;Cruzado', ';2;7;Cruzado', /incompatível/],
      [';Dia;', ';Notas;', /colunas/],
    ] as const)
      expect(reviewSpreadsheet(csv(text.replace(from, to)), x).errors.join()).toMatch(match);
    expect(reviewSpreadsheet(csv(text + '\r\n' + text.split('\r\n')[1]), x).errors.join()).toMatch(
      /duplicado/,
    );
  });
  it('reconhece o cabeçalho completo do MétodoLab v1, exige um valor e mantém o sorteio como referência', () => {
    expect(reviewSpreadsheet(csv(labHeader + '\n' + labRow), x).errors.join()).toMatch(
      /sem coluna/,
    );
    const file = '\ufeff' + labHeader + ';Valor\r\n' + labRow + ';12,25';
    const out = reviewSpreadsheet(csv(file), x);
    expect(out.errors).toEqual([]);
    expect(out.rows[0]).toMatchObject({ value: 12.25, partId: 'CP-001', replicate: 2 });
    expect(out.rows[0].plannedRunId).toBeUndefined();
    expect(out.schedule).toMatchObject({ algorithm: 'v1', seed: '4821', design: 'Cruzado' });
    expect(reviewSpreadsheet(csv(file.replace('v1', 'v2')), x).errors.join()).toMatch(
      /incompatível/,
    );
    expect(reviewSpreadsheet(csv(file), n).errors.join()).toMatch(/Natureza/);
    const destroyed = file.replace('Cruzado;Não destrutivo', 'Aninhado;Destrutivo');
    expect(
      reviewSpreadsheet(csv(destroyed + '\n' + destroyed.split('\n')[1]), n).errors.join(),
    ).toMatch(/já utilizado/);
  });
  it('conserva o sorteio do modelo, recusa semente trocada e admite um modelo avulso', () => {
    const bytes = buildDesignTemplateXlsx(x);
    expect(reviewSpreadsheet(bytes, x).schedule).toMatchObject({ seed: '4821', algorithm: 'PE-1' });
    const changed = { ...x, design: { ...x.design, seed: 7 } };
    expect(reviewSpreadsheet(bytes, changed).errors[0]).toMatch(/Semente/);
    const loose = { ...x, design: null };
    const sheet = readDataSheet(buildDesignTemplateXlsx(loose)).sheet;
    const keys = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 })[0];
    for (const [key, v] of Object.entries({
      Parte: '0001',
      'Destrutivo (0/1)': '0',
      Réplica: '1',
      Valor: '0,45',
    })) {
      sheet[XLSX.utils.encode_cell({ r: 1, c: keys.indexOf(key) })] = { t: 's', v };
    }
    const review = reviewSpreadsheet(workbook(sheet), loose);
    expect(review.errors).toEqual([]);
    expect(review.rows[0]).toMatchObject({ partId: '0001', value: 0.45 });
    expect(review.rows[0].plannedRunId).toBeUndefined();
  });
  it('recusa fórmulas com valor em cache e preserva o código formatado como 0001', () => {
    const sheet = XLSX.utils.aoa_to_sheet([
      ['Parte', 'Valor'],
      [1, 2],
    ]);
    sheet.A2.z = '0000';
    expect(reviewSpreadsheet(workbook(sheet), x).rows[0].partId).toBe('0001');
    sheet.B2.f = '1+1';
    expect(reviewSpreadsheet(workbook(sheet), x).errors.join()).toMatch(/fórmula/);
  });
});
