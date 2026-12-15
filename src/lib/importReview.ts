import { reconcileIds, type Observation } from './reconcileIds';
import * as XLSX from 'xlsx';
import type { ValidationBundle, Measurement } from './types';
import { createLinkCheck, assertMeasurementIdentities } from './validation';
import {
  EXCHANGE_VERSION,
  HEADER_ALIASES,
  mapImportRow,
  normalizeHeader,
  readDataSheet,
  validateImportBalance,
  type ImportedRow,
} from './spreadsheet';

export type DecimalMode = 'auto' | 'comma' | 'point';
type Target = Pick<ValidationBundle, 'validation' | 'method' | 'design'>;
interface ExchangeInfo {
  headers: string[];
  content: string;
  schedule?: { design: string; seed: string; algorithm: string; block: string };
}
export interface Review extends ExchangeInfo {
  balance?: ReturnType<typeof reconcileIds>;
  name: string;
  format: string;
  contract: string;
  mode: DecimalMode;
  total: number;
  rejected: number;
  pending: number;
  rows: ImportedRow[];
  lines: number[];
  errors: string[];
  warnings: string[];
}
export type ImportSource = ExchangeInfo & {
  fileName: string;
  sha256: string;
  sheet: string;
  format: string;
  contract: string;
  study: string;
  version: number;
  unit: string;
  mode: DecimalMode;
  total: number;
  pending: number;
  accepted: number;
  links: { line: number; measurementId: string }[];
};

export function importSource(
  review: Review,
  fileName: string,
  sha256: string,
  target: Target,
  measurements: Measurement[],
): ImportSource {
  if (review.errors.length || !review.rows.length || measurements.length !== review.rows.length)
    throw new Error('A prévia contém erros ou está incompleta.');
  return {
    fileName,
    sha256,
    headers: review.headers,
    content: review.content,
    ...(review.schedule ? { schedule: review.schedule } : {}),
    sheet: review.name,
    format: review.format,
    contract: review.contract,
    study: target.validation.id,
    version: target.validation.version,
    unit: target.method.unit,
    mode: review.mode,
    total: review.total,
    pending: review.pending,
    accepted: review.rows.length,
    links: measurements.map((m, i) => ({ line: review.lines[i], measurementId: m.id })),
  };
}

const aliases = new Map(
  Object.entries(HEADER_ALIASES).flatMap(([key, values]) => values.map((a) => [a, key] as const)),
);
const simulatorCounts = ['amostrasporloteporanalista', 'analistas', 'dias', 'lotes', 'repeticoes'];
const extras = new Set([
  ...simulatorCounts,
  'contrato',
  'conteudo',
  'estudo',
  'versaodoestudo',
  'familia',
  'unidade',
  'desenho',
  'semente',
  'blocodesorteio',
  'algoritmo',
  'natureza',
  'versaodosorteio',
]);
const quantities = new Set([
  'value',
  'referenceValue',
  'refValue',
  'refUncertainty',
  'temperature',
  'humidity',
  'testSpeed',
]);
const identifiers = new Set([
  'partId',
  'sample',
  'specimen',
  'lot',
  'analyst',
  'equipment',
  'manufacturer',
]);
const str = (v: unknown) => String(v ?? '').trim();

function parseDecimal(v: unknown, mode: DecimalMode, column: string) {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  let t = str(v);
  const fail = () => {
    throw new Error(
      `${column} contém um número inválido ou incompatível com o separador escolhido.`,
    );
  };
  if (mode === 'auto' && /^[+-]?[1-9]\d{0,2}[.,]\d{3}$/.test(t))
    throw new Error(`${column} ambíguo (${t}). Escolha o separador decimal do arquivo.`);
  if (/^[+-]?\d{1,3}(?:\.\d{3})+,\d+$/.test(t) && mode !== 'point') t = t.replace(/\./g, '');
  if ((mode === 'comma' && t.includes('.')) || (mode === 'point' && t.includes(','))) fail();
  t = t.replace(',', '.');
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(t) || !Number.isFinite(Number(t)))
    fail();
  return Number(t);
}

// Nenhum valor é aplicado durante a leitura. Uma linha inválida bloqueia o lote inteiro.
export function reviewSpreadsheet(
  buffer: ArrayBuffer | Uint8Array,
  target: Target,
  mode: DecimalMode = 'auto',
): Review {
  const { sheet, name, format } = readDataSheet(buffer);
  if (!sheet['!ref']) throw new Error('A primeira aba está vazia.');
  const range = XLSX.utils.decode_range(sheet['!ref']);
  const { method, validation, design } = target;
  const review: Review = {
    name,
    format,
    headers: [],
    content: '',
    contract: 'Legado',
    mode,
    total: 0,
    rejected: 0,
    pending: 0,
    rows: [],
    lines: [],
    errors: [],
    warnings: [],
  };
  if ((range.e.r - range.s.r + 1) * (range.e.c - range.s.c + 1) > 4_000_000)
    throw new Error(
      'Área de dados muito grande. Remova células vazias formatadas e divida o arquivo.',
    );
  const keys = new Set<string>();
  const cols: { c: number; label: string; field: string; normal: string }[] = [];
  for (let c = range.s.c; c <= range.e.c; c++) {
    const header = sheet[XLSX.utils.encode_cell({ r: range.s.r, c })];
    const label = str(header?.v);
    const normal = normalizeHeader(label);
    const field = aliases.get(normal) ?? normal;
    if (!label || header?.f || (!aliases.has(normal) && !extras.has(normal)))
      review.errors.push(
        `Coluna ${XLSX.utils.encode_col(c)} inesperada ou sem título (${label || 'vazia'}).`,
      );
    else if (keys.has(field)) review.errors.push(`Coluna duplicada para ${label}.`);
    keys.add(field);
    cols.push({ c, label, field, normal });
  }
  review.headers = cols.map((c) => c.label);
  const simulator = keys.has('versaodosorteio') && keys.has('desenho');
  const vm = keys.has('contrato');
  const physical =
    method.family === 'physical-destructive' ||
    method.family === 'physical-nondestructive' ||
    method.family === 'dimensional';
  const declared = ['contrato', 'conteudo', 'estudo', 'versaodoestudo', 'familia', 'unidade'];
  if (vm) {
    review.contract = EXCHANGE_VERSION;
    if (!declared.every((k) => keys.has(k)))
      review.errors.push('Cabeçalho incompleto do contrato VM-PE/1.');
  } else if (declared.slice(1, -1).some((k) => keys.has(k))) {
    review.errors.push('Identificação do estudo sem coluna Contrato.');
  } else {
    review.contract = simulator ? 'MétodoLab v1' : 'Legado';
    review.content = simulator ? 'Plano preenchido' : 'Coleta externa';
    review.warnings.push(
      'Arquivo externo sem identificação completa do estudo. Confira a origem e a unidade antes de continuar.',
    );
  }
  if (simulator && (vm || !['natureza', 'semente', 'specimen'].every((k) => keys.has(k))))
    review.errors.push('Cabeçalho do MétodoLab incompleto ou misturado com o do ValidaMétodo.');
  if (simulator && (keys.has('destructive') || keys.has('partId') || keys.has('plannedRunId')))
    review.errors.push(
      'Use os campos Natureza e Corpo de prova do MétodoLab sem IDs locais adicionais.',
    );
  if (!simulator && (keys.has('versaodosorteio') || simulatorCounts.some((k) => keys.has(k))))
    review.errors.push('Configuração sem o cabeçalho do MétodoLab.');
  if (
    vm &&
    physical &&
    ![
      'runOrder',
      'replicate',
      'destructive',
      'plannedRunId',
      'sample',
      'lot',
      'analyst',
      'day',
      'value',
      method.family === 'physical-destructive' ? 'specimen' : 'partId',
    ].every((k) => keys.has(k))
  )
    review.errors.push('Faltam colunas de identificação ou resultado do perfil físico VM-PE/1.');
  if (!['value', 'textValue', 'category'].some((k) => keys.has(k)))
    review.errors.push(
      'Plano sem coluna de resultado. Preencha Valor, Texto ou Categoria para importar.',
    );
  if (!method.unit.trim() && method.family !== 'attribute')
    review.warnings.push(
      'Unidade não informada no cadastro. Verifique o mensurando antes de usar os dados.',
    );
  const checkLink = createLinkCheck(
    new Map(design?.plan.runs.map((run) => [run.plannedRunId, run])),
  );
  const seen = new Set<string>();
  const consumed = new Set<string>();
  const headerInvalid = review.errors.length > 0;
  let factors = '';
  const observations: Observation[] = [];
  let unlinked = 0;
  for (let r = range.s.r + 1; r <= range.e.r; r++) {
    const raw: Record<string, unknown> = Object.create(null);
    const fields = new Map<string, unknown>();
    let filled = false;
    let badCell = '';
    for (const { c, label, field, normal } of cols) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c })];
      const v = identifiers.has(field) && cell?.t === 'n' && cell.w ? cell.w : cell?.v;
      if (str(v)) filled = true;
      if (cell?.f || cell?.t === 'e') {
        filled = true;
        badCell = label;
      }
      raw[normal] = v ?? '';
      fields.set(field, v);
    }
    if (!filled) continue;
    review.total++;
    if (headerInvalid) {
      review.rejected++;
      continue;
    }
    const get = (key: string) => str(fields.get(key));
    const observation: Observation = {
      plannedRunId: get('plannedRunId'), line: r + 1, state: 'rejected',
    };
    observations.push(observation);
    try {
      if (badCell)
        throw new Error(`${badCell} contém fórmula ou erro. Importe valores verificados.`);
      if (vm) {
        if (get('contrato') !== EXCHANGE_VERSION)
          throw new Error('Versão do contrato incompatível.');
        if (get('estudo') !== validation.id || get('versaodoestudo') !== String(validation.version))
          throw new Error('Estudo ou versão diferente do destino.');
        if (get('familia') !== method.family)
          throw new Error('Família de ensaio diferente do método.');
        if (
          !['Plano', 'Modelo', 'Resultados'].includes(get('conteudo')) ||
          (review.content && get('conteudo') !== review.content)
        )
          throw new Error('Tipo de conteúdo desconhecido ou misturado.');
        review.content = get('conteudo');
      }
      const plannedTemplate = get('conteudo') === 'Modelo' && design?.plan.physicalSchedule;
      if (simulator || get('conteudo') === 'Plano' || plannedTemplate) {
        const schedule = {
          design: get('desenho'),
          seed: get('semente'),
          algorithm: simulator ? get('versaodosorteio') : get('algoritmo'),
          block: get('blocodesorteio'),
        };
        if (!['Cruzado', 'Aninhado'].includes(schedule.design) || !/^\d+$/.test(schedule.seed))
          throw new Error('Desenho ou semente inválidos.');
        if (simulator) {
          if (schedule.algorithm !== 'v1')
            throw new Error('Versão do sorteio do MétodoLab incompatível.');
          if (!['destrutivo', 'naodestrutivo'].includes(normalizeHeader(get('natureza'))))
            throw new Error('Natureza desconhecida no MétodoLab.');
          if (
            simulatorCounts.some(
              (k) => (keys.has(k) && !/^\d+$/.test(get(k))) || (keys.has(k) && Number(get(k)) < 1),
            )
          )
            throw new Error('Fator inválido no arquivo do MétodoLab.');
        } else {
          if (
            schedule.design !==
              (design?.plan.physicalSchedule?.destructive ? 'Aninhado' : 'Cruzado') ||
            schedule.block !== 'Dia × réplica' ||
            !schedule.algorithm
          )
            throw new Error('Desenho, bloco ou algoritmo diferente do plano salvo.');
        }
        const settings = JSON.stringify([schedule, get('natureza'), ...simulatorCounts.map(get)]);
        if (factors && factors !== settings)
          throw new Error('Configuração de sorteio diferente entre linhas.');
        factors = settings;
        review.schedule = schedule;
      }
      if (keys.has('unidade') && get('unidade') !== method.unit.trim())
        throw new Error(
          `Unidade divergente. Esperada ${method.unit.trim() || 'sem unidade'}, recebida ${get('unidade') || 'vazia'}.`,
        );
      if (get('plannedRunId') && keys.has('semente') && get('semente') !== String(design?.seed))
        throw new Error('Semente diferente da registrada no plano.');
      if (
        get('plannedRunId') &&
        keys.has('algoritmo') &&
        get('algoritmo') !== design?.plan.physicalSchedule?.version
      )
        throw new Error('Algoritmo diferente do plano salvo.');
      if (vm && (get('conteudo') === 'Plano' || plannedTemplate) && !get('plannedRunId'))
        throw new Error('Falta o ID da execução do plano físico.');
      if (get('natureza') && !simulator) throw new Error('Natureza sem o cabeçalho do MétodoLab.');
      if (
        get('destructive') &&
        ![
          '0',
          '1',
          'sim',
          'não',
          'nao',
          'true',
          'false',
          's',
          'n',
          'verdadeiro',
          'falso',
          'yes',
          'no',
          'y',
          'x',
        ].includes(get('destructive').toLowerCase())
      )
        throw new Error('Natureza destrutiva inválida.');
      for (const { field, label, normal } of cols) {
        const value = get(field);
        if (!value) continue;
        if (quantities.has(field)) raw[normal] = parseDecimal(fields.get(field), mode, label);
        if (
          (field === 'replicate' || field === 'runOrder') &&
          (!/^\d+$/.test(value) || Number(value) < 1 || !Number.isSafeInteger(Number(value)))
        )
          throw new Error(`${label} deve ser um inteiro positivo.`);
      }
      if (!get('value') && !get('textValue') && !get('category')) {
        observation.state = 'pending';
        review.pending++;
        continue;
      }
      if (physical && !get('value'))
        throw new Error('O ensaio físico exige resultado numérico em Valor.');
      if ((vm || simulator || get('plannedRunId')) && (!get('runOrder') || !get('replicate')))
        throw new Error('Informe a ordem e a réplica.');
      if (
        (get('plannedRunId') || simulator) &&
        ['sample', 'lot', 'day', 'analyst'].some((k) => !get(k))
      )
        throw new Error('Informe amostra, lote, dia e analista.');
      if (
        (get('plannedRunId') || (vm && physical) || method.family === 'physical-destructive') &&
        !simulator &&
        !get('destructive')
      )
        throw new Error('Informe a natureza destrutiva da medição.');
      const row = mapImportRow(raw, r - range.s.r - 1);
      if (simulator && !physical)
        throw new Error('O CSV do MétodoLab exige um perfil físico ou dimensional.');
      if (
        (!row.destructive && method.family === 'physical-destructive') ||
        (row.destructive &&
          (method.family === 'physical-nondestructive' || method.family === 'dimensional'))
      )
        throw new Error('Natureza incompatível com o ensaio de destino.');
      if (
        simulator &&
        (row.destructive ? get('desenho') !== 'Aninhado' : get('desenho') !== 'Cruzado')
      )
        throw new Error(
          'Essa combinação de natureza e desenho do MétodoLab ainda não possui perfil de análise correspondente.',
        );
      if (row.plannedRunId && seen.has(row.plannedRunId))
        throw new Error('ID da execução duplicado.');
      if (
        row.specimen &&
        (row.destructive || method.family === 'physical-destructive') &&
        consumed.has(row.specimen)
      )
        throw new Error('Corpo de prova já utilizado.');
      assertMeasurementIdentities([row], method.family);
      checkLink(row);
      if (row.plannedRunId) seen.add(row.plannedRunId);
      else unlinked++;
      if (row.specimen && (row.destructive || method.family === 'physical-destructive'))
        consumed.add(row.specimen);
      observation.state = 'filled';
      review.rows.push(row);
      review.lines.push(r + 1);
    } catch (e) {
      review.rejected++;
      review.errors.push(`Linha ${r + 1} · ${e instanceof Error ? e.message : 'Dados inválidos.'}`);
    }
  }
  if (!headerInvalid && design?.plan.physicalSchedule && keys.has('plannedRunId')) {
    const balance = reconcileIds(design.plan.runs, observations);
    review.balance = balance;
    if (balance.duplicates.length || balance.extras.length)
      review.errors.push('Revise os IDs externos ou duplicados, inclusive nas linhas sem resultado.');
  }
  if (!review.rows.length && !review.errors.length)
    review.errors.push(
      'Sem resultados preenchidos. Use “Do plano” para gerar a tabela ou preencha o arquivo.',
    );
  if (unlinked)
    review.warnings.push(
      `${unlinked} resultado(s) sem vínculo ao plano. A ordem não estabelece a identidade.`,
    );
  if (review.rows.length)
    review.warnings.push(...validateImportBalance(review.rows, method.family));
  return review;
}
