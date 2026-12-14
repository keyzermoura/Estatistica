/**
 * Planilhas de coleta (XLSX/CSV) e conversão para o modelo de dados.
 *
 * A importação é orientada por cabeçalho e mantém compatibilidade com
 * planilhas antigas. A tela usa a conferência estrita de importReview.ts.
 * A leitura de compatibilidade é mantida para consumidores anteriores. A primeira aba é sempre a de
 * medições; uma aba "Método" é exportada como evidência e referência.
 */

import * as XLSX from 'xlsx';
import { sha256 } from './utils';
import type {
  DesignRecord,
  DesignPlan,
  Measurement,
  MeasurementCondition,
  Method,
  Validation,
} from './types';

export const EXCHANGE_VERSION = 'VM-PE/1';

export interface ExchangeContext {
  validation?: Pick<Validation, 'id' | 'version'>;
  method?: Method;
}

function metadata(context: ExchangeContext, content: 'Plano' | 'Modelo' | 'Resultados') {
  if (!context.validation || !context.method) return {};
  return {
    Contrato: EXCHANGE_VERSION, Conteúdo: content, Estudo: context.validation.id,
    'Versão do estudo': context.validation.version, Família: context.method.family,
    Unidade: context.method.unit.trim(),
  };
}

export interface MeasurementWorkbookInput extends ExchangeContext {
  measurements: Measurement[];
  design?: DesignRecord | null;
}

export interface ImportedRow {
  plannedRunId?: string;
  manufacturer?: string;
  runOrder: number;
  level: string;
  analyst: string;
  day: string;
  equipment: string;
  lot: string;
  sample: string;
  partId: string;
  specimen: string;
  destructive: boolean;
  replicate: number;
  value: number | null;
  referenceValue: number | null;
  refValue: number | null;
  refUncertainty: number | null;
  condition: MeasurementCondition | null;
  category: string;
  textValue: string;
  notes: string;
}

/** Linhas de medição com os cabeçalhos em português usados nos exports. */
export function measurementRows(measurements: Measurement[], context: ExchangeContext = {}) {
  return measurements.map((m) => ({
    'Ordem': m.runOrder,
    'ID da execução': m.plannedRunId ?? '',
    'Nível': m.level,
    'Analista/Lab': m.analyst,
    'Dia': m.day,
    'Equipamento': m.equipment,
    'Lote': m.lot,
    'Amostra': m.sample,
    'Parte': m.partId ?? '',
    'Corpo de prova': m.specimen ?? '',
    'Destrutivo (0/1)': m.destructive ? 1 : 0,
    'Réplica': m.replicate,
    'Valor': m.value ?? '',
    'Referência': m.referenceValue ?? '',
    'Valor de referência': m.refValue ?? '',
    'Incerteza da referência': m.refUncertainty ?? '',
    'Temperatura': m.condition?.temperature ?? '',
    'Umidade': m.condition?.humidity ?? '',
    'Velocidade de ensaio': m.condition?.testSpeed ?? '',
    'Outras condições': m.condition?.other ?? '',
    'Categoria': m.category ?? '',
    'Texto': m.textValue,
    'Notas': m.notes,
    'Fabricante': m.manufacturer ?? '',
    ...metadata(context, 'Resultados'),
  }));
}

/** Metadados do método exportados na aba "Método". */
export function methodMetadataRows(method: Method) {
  return [
    {
      'Código': method.code,
      'Nome': method.name,
      'Família': method.family,
      'Mensurando': method.measurand,
      'Unidade': method.unit,
      'Unidade da tolerância': method.toleranceUnit,
      'LSL': method.lsl ?? '',
      'USL': method.usl ?? '',
      'Resolução': method.resolution ?? '',
      'Faixa mínima': method.rangeMin ?? '',
      'Faixa máxima': method.rangeMax ?? '',
    },
  ];
}

export function measurementsToCsv(measurements: Measurement[], context: ExchangeContext = {}): string {
  const rows = measurementRows(measurements, context).map(row =>
    Object.fromEntries(Object.entries(row).map(([key,value]) =>
      [key, typeof value === 'number' ? String(value) : value])));
  const sheet = XLSX.utils.json_to_sheet(rows);
  return XLSX.utils.sheet_to_csv(sheet, { FS: ';' });
}

// A mesma lista do plano alimenta a coleta, a prévia e o arquivo completo.
export function physicalPlanCsv(plan: DesignPlan, context: ExchangeContext = {}): string {
  const meta = plan.physicalSchedule;
  if (!meta || plan.runs.length !== meta.runs) throw new Error('Plano físico incompleto.');
  const rows = plan.runs.map((r) => ({
    Ordem: r.runOrder, 'ID da execução': r.plannedRunId, Dia: r.day,
    Analista: r.analyst, Lote: r.lot, Amostra: r.sample, Parte: r.partId ?? '',
    'Corpo de prova': r.specimen ?? '', 'Destrutivo (0/1)': r.destructive ? 1 : 0,
    Réplica: r.replicate, Valor: '', Desenho: meta.destructive ? 'Aninhado' : 'Cruzado',
    Semente: plan.input.seed, 'Bloco de sorteio': 'Dia × réplica', 'Algoritmo': meta.version,
    ...metadata(context, 'Plano'),
  }));
  return XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(rows), { FS: ';', RS: '\r\n' });
}

export function buildMeasurementsXlsx(input: MeasurementWorkbookInput): Uint8Array {
  const workbook = XLSX.utils.book_new();
  const dataSheet = XLSX.utils.json_to_sheet(measurementRows(input.measurements, input));
  XLSX.utils.book_append_sheet(workbook, dataSheet, 'Medições');
  if (input.method) {
    const methodSheet = XLSX.utils.json_to_sheet(methodMetadataRows(input.method));
    XLSX.utils.book_append_sheet(workbook, methodSheet, 'Método');
  }
  const design = input.design;
  if (design) {
    const planSheet = XLSX.utils.json_to_sheet(
      design.plan.runs.map((r) => ({
        'Ordem': r.runOrder,
        'ID da execução': r.plannedRunId ?? '',
        'Nível': r.level,
        'Analista': r.analyst,
        'Dia': r.day,
        'Equipamento': r.equipment,
        'Lote': r.lot,
        'Amostra': r.sample,
        'Parte': r.partId ?? '',
        'Corpo de prova': r.specimen ?? '',
        'Destrutivo (0/1)':
          r.destructive === undefined ? '' : r.destructive ? 1 : 0,
        'Réplica': r.replicate,
        'Combinação': r.combination,
        ...metadata(input, 'Plano'),
      })),
    );
    XLSX.utils.book_append_sheet(workbook, planSheet, 'Plano');
    const paramSheet = XLSX.utils.json_to_sheet(
      design.plan.parameterPlans.map((p) => ({
        'Parâmetro': p.key,
        'Método': p.method,
        'n por grupo': p.nPerGroup ?? '',
        'Grupos': p.groups ?? '',
        'Total': p.total,
        'Poder': p.achievedPower ?? '',
        'Fórmula': p.formula,
        'Referência': p.reference,
      })),
    );
    XLSX.utils.book_append_sheet(workbook, paramSheet, 'Tamanho de amostra');
  }
  return new Uint8Array(
    XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer,
  );
}

export function buildDesignTemplateXlsx(
  input: Pick<MeasurementWorkbookInput, 'method' | 'design' | 'validation'>,
): Uint8Array {
  const workbook = XLSX.utils.book_new();
  const rows =
    input.design?.plan.runs.map((r) => ({
      'Ordem': r.runOrder,
      'ID da execução': r.plannedRunId ?? '',
      'Nível': r.level,
      'Analista/Lab': r.analyst,
      'Dia': r.day,
      'Equipamento': r.equipment,
      'Lote': r.lot,
      'Amostra': r.sample,
      'Parte': r.partId ?? '',
      'Corpo de prova': r.specimen ?? '',
      'Destrutivo (0/1)':
        r.destructive === undefined ? '' : r.destructive ? 1 : 0,
      'Réplica': r.replicate,
      'Valor': '',
      'Referência': '',
      'Valor de referência': '',
      'Incerteza da referência': '',
      'Temperatura': '',
      'Umidade': '',
      'Velocidade de ensaio': '',
      'Outras condições': '',
      'Categoria': '',
      'Texto': '',
      'Notas': '',
    })) ??
    Array.from({ length: 20 }, (_, i) => ({
      'Ordem': i + 1,
      'ID da execução': '',
      'Nível': '',
      'Analista/Lab': '',
      'Dia': '',
      'Equipamento': '',
      'Lote': '',
      'Amostra': '',
      'Parte': '',
      'Corpo de prova': '',
      'Destrutivo (0/1)': '',
      'Réplica': '',
      'Valor': '',
      'Referência': '',
      'Valor de referência': '',
      'Incerteza da referência': '',
      'Temperatura': '',
      'Umidade': '',
      'Velocidade de ensaio': '',
      'Outras condições': '',
      'Categoria': '',
      'Texto': '',
      'Notas': '',
    }));
  const physical = input.design?.plan.physicalSchedule;
  const sheet = XLSX.utils.json_to_sheet(rows.map(row => ({
    ...row, Fabricante: '', ...metadata(input, 'Modelo'),
    ...(physical && input.validation && input.method ? {
      Desenho: physical.destructive ? 'Aninhado' : 'Cruzado',
      Semente: input.design?.seed,
      'Bloco de sorteio': 'Dia × réplica',
      Algoritmo: physical.version,
    } : {}),
  })));
  XLSX.utils.book_append_sheet(workbook, sheet, 'Coleta');
  if (input.method) {
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(methodMetadataRows(input.method)),
      'Método',
    );
  }
  return new Uint8Array(
    XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer,
  );
}

export const normalizeHeader = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

export const HEADER_ALIASES: Record<string, string[]> = {
  manufacturer: ['fabricante', 'manufacturer'],
  plannedRunId: ['iddaexecucao', 'idexecucao', 'plannedrunid'],
  runOrder: ['ordem', 'ordemexecucao', 'run', 'runorder', 'sequencia'],
  level: ['nivel', 'nivelconcentracao', 'concentracao', 'level', 'concentration'],
  analyst: ['analista', 'analistalab', 'laboratorio', 'lab', 'analyst', 'operador', 'operator', 'avaliador'],
  day: ['dia', 'day', 'data', 'timestamp'],
  equipment: ['equipamento', 'equipment', 'instrumento', 'equip', 'device', 'maquina', 'celula', 'loadcell', 'instron', 'emic'],
  lot: ['lote', 'lot', 'batch'],
  sample: ['amostra', 'sample', 'id'],
  partId: ['parte', 'partid', 'peca', 'idpeca', 'identificacaopeca', 'part', 'componente'],
  specimen: ['corpodeprova', 'specimen', 'especime', 'provete', 'exemplar', 'cp', 'corpoprova', 'knot'],
  destructive: ['destrutivo', 'destrutivo01', 'destructive', 'ensaiodestrutivo'],
  replicate: ['replica', 'replicate', 'rep', 'repeticao'],
  value: ['valor', 'resultado', 'value', 'resposta', 'response', 'medicao', 'forca', 'force', 'load', 'peakload', 'peakforce', 'maxforce', 'tensile', 'leitura', 'reading', 'area'],
  referenceValue: ['referencia', 'reference', 'valoreferencia', 'nominal', 'fortificado', 'valornominal', 'padrao', 'target', 'crm'],
  refValue: [
    'valordereferencia',
    'valordereferenciapadrao',
    'referenciadopadrao',
    'refvalue',
    'valordopadrao',
    'valorpadrao',
  ],
  refUncertainty: [
    'incertezadareferencia',
    'incertezadopadrao',
    'refuncertainty',
    'uref',
    'ureferencia',
  ],
  temperature: ['temperatura', 'temperature', 'temp'],
  humidity: ['umidade', 'humidity', 'ur'],
  testSpeed: ['velocidadedeensaio', 'velocidade', 'testspeed', 'velocidadeensaio', 'speed', 'crosshead'],
  otherCondition: ['outrascondicoes', 'outras', 'otherconditions', 'condicoesadicionais'],
  category: ['categoria', 'category', 'classificacao', 'resultadocategorico'],
  textValue: ['texto', 'textvalue', 'resultadotexto', 'qualitativo'],
  notes: ['notas', 'notes', 'observacoes', 'observacao'],
};

export function mapImportRow(raw: Record<string, unknown>, index: number): ImportedRow {
  const normalized = new Map<string, unknown>();
  for (const [key, value] of Object.entries(raw)) {
    normalized.set(normalizeHeader(key), value);
  }
  const pick = (field: keyof typeof HEADER_ALIASES): unknown => {
    for (const alias of HEADER_ALIASES[field]) {
      if (normalized.has(alias)) return normalized.get(alias);
    }
    return undefined;
  };
  const numeric = (v: unknown): number | null => {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return Number.isFinite(v) ? v : null;
    const text = String(v).trim();
    // Evite converter textos e códigos em números ou transformar células vazias em zero.
    const normalizedNumber = /^[+-]?\d{1,3}(?:\.\d{3})+,\d+$/.test(text)
      ? text.replace(/\./g, '').replace(',', '.')
      : text.replace(',', '.');
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(normalizedNumber)) return null;
    const parsed = Number(normalizedNumber);
    return Number.isFinite(parsed) ? parsed : null;
  };
  const text = (v: unknown): string => (v === null || v === undefined ? '' : String(v).trim());
  const booleanish = (v: unknown): boolean => {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v === 1;
    const value = text(v).toLowerCase();
    return ['1', 'sim', 's', 'true', 'verdadeiro', 'yes', 'y', 'x'].includes(value);
  };
  const explicitOrder = numeric(pick('runOrder'));
  const plannedRunId = text(pick('plannedRunId'));
  const nature = normalizeHeader(text(normalized.get('natureza')));
  const fromSimulator = normalized.has('versaodosorteio') && normalized.has('desenho');
  const destructive = fromSimulator && nature
    ? nature === 'destrutivo'
    : booleanish(pick('destructive'));
  const unit = text(pick('specimen'));
  const repeat = numeric(pick('replicate'));
  if ((plannedRunId || fromSimulator) &&
      (repeat === null || !Number.isSafeInteger(repeat) || repeat < 1)) {
    throw new Error(`Linha ${index + 1}: informe uma réplica inteira positiva.`);
  }
  if (fromSimulator && !['destrutivo', 'naodestrutivo'].includes(nature)) {
    throw new Error(`Linha ${index + 1}: natureza do ensaio desconhecida.`);
  }
  const temperature = numeric(pick('temperature'));
  const humidity = numeric(pick('humidity'));
  const testSpeed = numeric(pick('testSpeed'));
  const otherCondition = text(pick('otherCondition'));
  const hasCondition =
    temperature !== null ||
    humidity !== null ||
    testSpeed !== null ||
    otherCondition !== '';
  return {
    runOrder: explicitOrder ?? index + 1,
    level: text(pick('level')),
    analyst: text(pick('analyst')),
    day: text(pick('day')),
    equipment: text(pick('equipment')),
    lot: text(pick('lot')),
    sample: text(pick('sample')),
    ...(plannedRunId ? { plannedRunId } : {}),
    partId: text(pick('partId')) || (fromSimulator && !destructive ? unit : ''),
    specimen: fromSimulator && !destructive ? '' : unit,
    destructive,
    replicate: repeat ?? 1,
    value: numeric(pick('value')),
    referenceValue: numeric(pick('referenceValue')),
    refValue: numeric(pick('refValue')),
    refUncertainty: numeric(pick('refUncertainty')),
    condition: hasCondition ? { temperature, humidity, testSpeed, other: otherCondition } : null,
    category: text(pick('category')),
    textValue: text(pick('textValue')),
    notes: text(pick('notes')),
    ...(text(pick('manufacturer')) ? { manufacturer: text(pick('manufacturer')) } : {}),
  };
}

/** Lê a primeira aba (Medições/Coleta) de um XLSX, XLS ou CSV. */
export function readDataSheet(buffer: ArrayBuffer | Uint8Array) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  const isOle = bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0;
  // CSV é texto: decodificar explicitamente como UTF-8 preserva acentos.
  const workbook =
    isZip || isOle
      ? XLSX.read(bytes, { type: 'array' })
      // Sem raw, o leitor converte 37,25 em 3725 antes de o parser pt-BR receber o valor.
      : XLSX.read(new TextDecoder('utf-8').decode(bytes), { type: 'string', raw: true });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('A planilha não possui abas.');
  return {sheet: workbook.Sheets[sheetName], name:sheetName, format:isZip?'XLSX':isOle?'XLS':'CSV'};
}

export function parseSpreadsheetBuffer(buffer: ArrayBuffer | Uint8Array): ImportedRow[] {
  const { sheet } = readDataSheet(buffer);
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });
  return raw
    .map(mapImportRow)
    .filter((r) => r.value !== null || r.textValue !== '' || r.category !== '');
}

export function importedToMeasurements(
  imported: ImportedRow[],
  validationId: string,
): Measurement[] {
  let id = 0;
  return imported.map((row) => {
    id += 1;
    return {
      id: `imp_${Date.now().toString(36)}_${id}`,
      validationId,
      ...row,
    };
  });
}

/** Calcula o digest SHA-256 hexadecimal do buffer bruto importado (ALCOA+ / 21 CFR Part 11). */
export async function computeBufferSha256(
  buffer: ArrayBuffer | Uint8Array,
): Promise<string> {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return sha256(bytes);
}

/**
 * Verifica consistência e balanceamento básico das linhas importadas,
 * retornando avisos não bloqueantes para orientar a revisão do analista.
 */
export function validateImportBalance(
  rows: ReadonlyArray<{
    analyst?: string;
    level?: string;
    sample?: string;
    partId?: string;
    specimen?: string;
    value?: number | null;
  }>,
  family?: string,
): string[] {
  if (!rows.length) {
    return ['Nenhuma medição válida encontrada para verificar balanceamento.'];
  }
  const warnings: string[] = [];
  const cells = new Map<string, number>();

  if (family === 'physical-destructive') {
    const seenSpecimens = new Set<string>();
    const dupSpecimens = new Set<string>();
    for (const row of rows) {
      const specimen = (row.specimen ?? '').trim();
      if (specimen) {
        if (seenSpecimens.has(specimen)) dupSpecimens.add(specimen);
        seenSpecimens.add(specimen);
      }
      if (specimen && (row.sample ?? '').trim() && (row.analyst ?? '').trim()) {
        const key = `${row.analyst!.trim()}\u0000${row.sample!.trim()}`;
        cells.set(key, (cells.get(key) ?? 0) + 1);
      }
    }
    if (dupSpecimens.size > 0) {
      warnings.push(
        `Corpos de prova duplicados detectados (${dupSpecimens.size}): ${[...dupSpecimens].slice(0, 5).join(', ')}.`,
      );
    }
  } else if (family === 'dimensional') {
    for (const row of rows) {
      const part = (row.partId ?? '').trim();
      const analyst = (row.analyst ?? '').trim();
      if (part && analyst) {
        const key = `${analyst}\u0000${part}`;
        cells.set(key, (cells.get(key) ?? 0) + 1);
      }
    }
  } else {
    for (const row of rows) {
      if (row.value !== null && row.value !== undefined) {
        const key = `${(row.level ?? '').trim()}\u0000${(row.analyst ?? '').trim()}`;
        cells.set(key, (cells.get(key) ?? 0) + 1);
      }
    }
  }

  if (cells.size > 1) {
    const counts = [...cells.values()];
    const distinct = new Set(counts);
    if (distinct.size > 1) {
      warnings.push(
        `Delineamento desbalanceado na importação: contagem de réplicas por célula varia de ${Math.min(...counts)} a ${Math.max(...counts)}.`,
      );
    }
    if (Math.min(...counts) < 2) {
      warnings.push('Há células com apenas 1 réplica; repetibilidade requer pelo menos 2 réplicas.');
    }
  }

  return warnings;
}
