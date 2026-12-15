import { describe, expect, it } from 'vitest';
import { importedToMeasurements, measurementsToCsv, parseSpreadsheetBuffer } from '../spreadsheet';

const parse = (text: string) => parseSpreadsheetBuffer(new TextEncoder().encode(text));
const header =
  'Ordem;Dia;Analista;Lote;Amostra;Corpo de prova;Repetição;Desenho;Natureza;Semente;Versão do sorteio';

describe('PE-02 • identidade e campos do MétodoLab', () => {
  it('preserva as 144 réplicas, a natureza e os códigos do CSV destrutivo preenchido', () => {
    const lines = Array.from(
      { length: 144 },
      (_, i) =>
        `${i + 1};D${1 + Math.floor(i / 48)};Op1;L01;AM-001;CP-${i + 1};${1 + (i % 2)};Aninhado;Destrutivo;7153;v1`,
    );
    expect(parse([header, ...lines].join('\r\n'))).toHaveLength(0);
    const rows = parse([header + ';Valor', ...lines.map((line) => line + ';37,25')].join('\r\n'));
    expect(rows).toHaveLength(144);
    expect(rows.every((row) => row.value === 37.25)).toBe(true);
    expect(rows.filter((row) => row.replicate === 2)).toHaveLength(72);
    expect(rows.every((r, i) => r.destructive && r.specimen === 'CP-' + (i + 1))).toBe(true);
  });

  it('preserva casas decimais, notação científica e zeros de identificadores no CSV', () => {
    const rows = parse('Amostra;Valor\n001;0,08\n002;3,125\n003;1.234,56\n004;-2,3e-3\n005;  ');
    expect(rows.map((r) => r.sample)).toEqual(['001', '002', '003', '004']);
    expect(rows.map((r) => r.value)).toEqual([0.08, 3.125, 1234.56, -0.0023]);
  });

  it('converte a unidade reutilizável para peça e mantém o vínculo na ida e volta', () => {
    const row = '1;D1;Op1;L01;AM-001;CP-001;2;Cruzado;Não destrutivo;4821;v1';
    const rows = parse(header + ';Valor\n' + row + ';5');
    expect(rows[0]).toMatchObject({
      partId: 'CP-001',
      specimen: '',
      destructive: false,
      replicate: 2,
    });
    const collected = importedToMeasurements(rows, 'ensaio');
    collected[0].plannedRunId = 'RR-D1-Op1-P1-R2';
    expect(parse(measurementsToCsv(collected))[0]).toMatchObject({
      plannedRunId: collected[0].plannedRunId,
      partId: 'CP-001',
      replicate: 2,
    });
    expect(() =>
      parse(header + ';Valor\n' + row.replace(';2;Cruzado', ';;Cruzado') + ';5'),
    ).toThrow(/réplica/);
  });
});
