import { analyzeBundle, assertFrozenOutputsMatch, assertReportAnalysisBinding, bindingLabel } from './analysisSnapshot';
import { appendEvidenceFiles, verifyOfficialEvidence } from './evidenceManifest';
/**
 * Exportações: XLSX/CSV, DOCX, PDF, pacote ZIP de evidências e banco SQLite.
 */

import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { ReportRecord, ValidationBundle } from './types';
import type { ValidationAnalysis } from '../stats/analysis';
import { fmt } from '../stats/distributions';

import {
  buildDesignTemplateXlsx,
  buildMeasurementsXlsx,
  measurementsToCsv,
  methodMetadataRows,
  parseSpreadsheetBuffer,
} from './spreadsheet';
import { downloadBlob, downloadText, downloadBytes, slugify } from './utils';
import { VERDICT_LABELS } from './report';

export { importedToMeasurements } from './spreadsheet';

const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const MIME_DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MIME_PDF = 'application/pdf';

function baseName(bundle: ValidationBundle): string {
  return `${slugify(bundle.method.code || 'metodo')}-v${bundle.validation.version}`;
}

export function downloadMeasurementsCsv(bundle: ValidationBundle) {
  downloadText(
    `\ufeff${measurementsToCsv(bundle.measurements, bundle)}`,
    `${baseName(bundle)}-dados.csv`,
    'text/csv;charset=utf-8',
  );
}

export function downloadMeasurementsXlsx(bundle: ValidationBundle) {
  const bytes = buildMeasurementsXlsx(bundle);
  downloadBytes(bytes, `${baseName(bundle)}-dados.xlsx`, MIME_XLSX);
}

export function downloadDesignTemplate(bundle: ValidationBundle) {
  const bytes = buildDesignTemplateXlsx(bundle);
  downloadBytes(bytes, `${baseName(bundle)}-modelo-coleta.xlsx`, MIME_XLSX);
}

export async function parseSpreadsheet(file: File) {
  return parseSpreadsheetBuffer(await file.arrayBuffer());
}

function formatMethodType(type: string): string {
  if (type === 'quantitative') return 'Quantitativo';
  if (type === 'qualitative') return 'Qualitativo';
  if (type === 'semiquantitative') return 'Semiquantitativo';
  return type || '—';
}

function formatValidationType(validationType: string): string {
  if (validationType === 'verification') return 'Verificação de método normalizado (ISO/IEC 17025 7.2.1.5)';
  if (validationType === 'full') return 'Validação completa (ISO/IEC 17025 7.2.2)';
  if (validationType === 'partial') return 'Validação parcial (ISO/IEC 17025 7.2.2)';
  if (validationType === 'revalidation') return 'Revalidação';
  return validationType || '—';
}

// ── DOCX ───────────────────────────────────────────────────────────────────

function heading(text: string, level: 1 | 2 = 1): Paragraph {
  return new Paragraph({
    text,
    heading: level === 1 ? HeadingLevel.HEADING_1 : HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120 },
  });
}

function para(text: string, opts: { bold?: boolean; size?: number; italics?: boolean } = {}): Paragraph {
  return new Paragraph({
    children: [
      new TextRun({
        text,
        bold: opts.bold,
        italics: opts.italics,
        size: opts.size ?? 22,
        font: 'Calibri',
      }),
    ],
    spacing: { after: 100 },
  });
}

function bullet(text: string): Paragraph {
  return new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 60 } });
}

function table(headers: string[], rows: string[][], widths?: number[]): Table {
  const border = {
    top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  };
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map(
          (h, i) =>
            new TableCell({
              children: [para(h, { bold: true, size: 18 })],
              shading: { fill: 'F0FDFA' },
              borders: border,
              width: widths ? { size: widths[i], type: WidthType.PERCENTAGE } : undefined,
            }),
        ),
      }),
      ...rows.map(
        (row) =>
          new TableRow({
            children: row.map(
              (cell, i) =>
                new TableCell({
                  children: [para(cell, { size: 18 })],
                  borders: border,
                  width: widths ? { size: widths[i], type: WidthType.PERCENTAGE } : undefined,
                }),
            ),
          }),
      ),
    ],
  });
}

function dataUrlToUint8(dataUrl: string): { bytes: Uint8Array; type: 'png' | 'jpg' } | null {
  const match = /^data:image\/(png|jpe?g);base64,(.+)$/i.exec(dataUrl);
  if (!match) return null;
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return { bytes, type: match[1].toLowerCase().startsWith('jpg') ? 'jpg' : 'png' };
}

export async function buildReportDocx(
  bundle: ValidationBundle,
  analysis: ValidationAnalysis,
  report: ReportRecord,
): Promise<Uint8Array> {
  const content = report.content;
  const children: Array<Paragraph | Table> = [];
  const logo = content.laboratory.logoDataUrl ? dataUrlToUint8(content.laboratory.logoDataUrl) : null;
  if (logo) {
    children.push(
      new Paragraph({
        children: [
          new ImageRun({
            data: logo.bytes,
            transformation: { width: 110, height: 60 },
            type: logo.type,
          }),
        ],
        alignment: AlignmentType.CENTER,
      }),
    );
  }
  children.push(
    new Paragraph({
      children: [new TextRun({ text: content.laboratory.name || 'Laboratório', bold: true, size: 22 })],
      alignment: AlignmentType.CENTER,
    }),
    new Paragraph({
      children: [new TextRun({ text: content.laboratory.address, size: 18, color: '475569' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 220 },
    }),
    new Paragraph({
      children: [new TextRun({ text: content.title, bold: true, size: 34, color: '0F766E' })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
    }),
    new Paragraph({
      children: [new TextRun({ text: content.subtitle, size: 22, italics: true })],
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
    }),
  );
  if (content.laboratory.accreditation) {
    children.push(para(content.laboratory.accreditation, { italics: true, size: 18 }));
  }
  children.push(
    heading('1. Identificação'),
    table(
      ['Campo', 'Informação'],
      [
        ['Método', `${content.method.name} (${content.method.code})`],
        ['Tipo', formatMethodType(content.method.type)],
        ['Unidade', content.method.unit],
        ['Faixa', content.method.range],
        ['Equipamento', content.method.equipment],
        ['Norma de referência', content.method.referenceNorm],
        ['Tipo de validação', formatValidationType(content.method.validationType)],
        ['Versão do relatório', content.version],
        ['Gerado em', new Date(content.generatedAt).toLocaleString('pt-BR')],
        ['Hash de auditoria', content.auditHash.slice(0, 32)],
      ],
      [28, 72],
    ),
    heading('2. Objetivo'),
    para(content.objective || '—'),
    heading('3. Escopo'),
    para(content.scope || '—'),
    heading('4. Delineamento amostral e diagnóstico de graus de liberdade'),
    para(content.designSummary),
    para(content.dataSummary),
  );
  if (content.designRisk) {
    children.push(
      para(`Diagnóstico de Espaço Amostral / GL: ${content.designRisk.headline}`, { bold: true }),
    );
    if (content.designRisk.components.length) {
      children.push(
        table(
          ['Fonte de variação', 'Fórmula', 'GL (ν)', 'k (95%)', 'EP(s)/s', 'IC 95% de σ'],
          content.designRisk.components.map((c) => [
            c.label,
            c.formula,
            Number.isInteger(c.dof) ? String(c.dof) : c.dof.toFixed(1),
            c.kFactor !== null ? c.kFactor.toFixed(2) : '—',
            c.relativeSdErrorPct !== null ? `±${c.relativeSdErrorPct.toFixed(1)}%` : '—',
            c.sigmaCiText,
          ]),
          [28, 22, 10, 10, 12, 18],
        ),
      );
    }
    if (content.designRisk.notes) {
      children.push(para(`Justificativa / notas do delineamento: ${content.designRisk.notes}`, { italics: true }));
    }
  }
  children.push(
    heading('5. Resultados por parâmetro'),
  );
  for (const parameter of content.parameterResults) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: parameter.label, bold: true, size: 24, color: '0F766E' }),
          new TextRun({ text: `  — ${VERDICT_LABELS[parameter.verdict]}`, bold: true, size: 20 }),
        ],
        spacing: { before: 180, after: 80 },
      }),
      para(parameter.summary),
    );
    if (parameter.metrics.length) {
      children.push(
        table(
          ['Métrica', 'Valor', 'Critério', 'Veredito'],
          parameter.metrics.map((m) => [
            m.label,
            m.value,
            m.criterion,
            VERDICT_LABELS[m.verdict],
          ]),
          [33, 20, 27, 20],
        ),
      );
    }
    if (parameter.notes.length) {
      children.push(para('Observações:', { bold: true, size: 20 }));
      for (const note of parameter.notes) children.push(bullet(note));
    }
  }
  if (content.uncertainty) {
    children.push(heading('6. Incerteza de medição (GUM)'));
    children.push(para(content.uncertainty.summary));
    children.push(
      table(
        ['Fonte', 'Tipo', 'Valor', 'Divisor', 'c_i', 'u_i', 'ν'],
        content.uncertainty.items.map((i) => [
          i.source,
          i.type,
          fmt(i.value),
          fmt(i.divisor),
          fmt(i.sensitivity),
          fmt(i.stdUncertainty),
          i.dof === null ? '—' : fmt(i.dof),
        ]),
        [34, 8, 14, 10, 10, 14, 10],
      ),
    );
  }
  children.push(
    heading('7. Conclusão'),
    para(content.conclusion),
    heading('8. Limitações e pressupostos'),
  );
  for (const limitation of content.limitations) children.push(bullet(limitation));
  for (const assumption of content.assumptions) children.push(bullet(assumption));
  children.push(heading('9. Referências'));
  for (const reference of content.references) children.push(bullet(reference));
  children.push(heading('10. Assinaturas Eletrônicas (FDA 21 CFR Part 11)'));
  children.push(
    table(
      ['Papel', 'Signatário & Função', 'Data / Hora', 'Manifestação & Digest Criptográfico'],
      content.signatures.map((s) => [
        s.role === 'elaboration' ? 'Elaboração' : s.role === 'review' ? 'Revisão' : 'Aprovação',
        s.name ? (s.roleTitle ? `${s.name}\n${s.roleTitle}` : s.name) : '—',
        s.date ? new Date(s.date).toLocaleString('pt-BR') : '—',
        s.signed
          ? `Assinado eletronicamente (21 CFR Part 11)\n${s.meaning ? `"${s.meaning}"\n` : ''}${s.signatureDigest ? `SHA-256: ${s.signatureDigest.slice(0, 24)}...` : ''}`
          : 'Pendente',
      ]),
      [18, 28, 20, 34],
    ),
  );
  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: content.laboratory.name
            ? `Documento gerado por ValidaMétodo — ${content.laboratory.name}`
            : 'Documento gerado por ValidaMétodo',
          size: 16,
          color: '64748B',
        }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { before: 300 },
    }),
  );
  const doc = new Document({
    creator: 'ValidaMétodo',
    title: content.title,
    description: content.subtitle,
    sections: [
      {
        properties: {},
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: `${content.laboratory.name || 'Laboratório'} · ${content.method.code}`,
                    size: 16,
                    color: '64748B',
                  }),
                ],
                alignment: AlignmentType.RIGHT,
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                children: [
                  new TextRun({ text: 'Página ', size: 16, color: '64748B' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 16, color: '64748B' }),
                  new TextRun({ text: ' de ', size: 16, color: '64748B' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 16, color: '64748B' }),
                  new TextRun({
                    text: ` · hash ${content.auditHash.slice(0, 12)}`,
                    size: 16,
                    color: '64748B',
                  }),
                ],
                alignment: AlignmentType.CENTER,
              }),
            ],
          }),
        },
        children,
      },
    ],
  });
  const blob = await Packer.toBlob(doc);
  return new Uint8Array(await blob.arrayBuffer());
}

export function downloadReportDocx(bytes: Uint8Array, bundle: ValidationBundle) {
  downloadBytes(bytes, `${baseName(bundle)}-relatorio.docx`, MIME_DOCX);
}

// ── PDF ────────────────────────────────────────────────────────────────────

/**
 * Converte símbolos matemáticos e letras gregas fora da tabela WinAnsi/CP1252
 * (suportada pela fonte Helvetica embutida do jsPDF) em notação metrológica
 * limpa e legível. Evita que o jsPDF ative fallback UTF-16 com espaçamento
 * quebrado, caracteres corrompidos ("d, "e, ½, Ã) e estouro de margem.
 */
export function sanitizePdfText(raw: string | number | null | undefined): string {
  const input = String(raw ?? '—');
  return (
    input
      .normalize('NFC')
      // Símbolos com barra superior combinante (x̄, X̄, MR̄)
      .replace(/([A-Za-z]+)\u0304/g, '$1_med')
      .replace(/\u0304/g, '')
      // Cabeçalhos e termos compostos comuns com letras gregas
      .replace(/GL\s*\(ν\)/g, 'GL')
      .replace(/ν_eff/g, 'gl_eff')
      .replace(/ν_([A-Za-z0-9()]+)/g, 'gl_$1')
      .replace(/\bν\b/g, 'gl')
      .replace(/ν/g, 'gl')
      // Letras gregas e constantes metrológicas
      .replace(/σ/g, 'sigma')
      .replace(/α/g, 'alfa')
      .replace(/β/g, 'beta')
      .replace(/γ/g, 'gama')
      .replace(/κ/g, 'kappa')
      .replace(/χ/g, 'chi')
      .replace(/Δ/g, 'Delta')
      .replace(/δ/g, 'delta')
      .replace(/μ/g, '\u00B5') // µ (micro) é suportado nativamente em WinAnsi
      .replace(/π/g, 'pi')
      .replace(/∂/g, 'd')
      .replace(/Σ|∑/g, 'Soma')
      // Operadores matemáticos fora de WinAnsi
      .replace(/≤/g, '<=')
      .replace(/≥/g, '>=')
      .replace(/≠/g, '!=')
      .replace(/≈/g, '~=')
      .replace(/−/g, '-') // Unicode minus U+2212 -> hífen ASCII
      .replace(/√/g, 'raiz')
      .replace(/→/g, '->')
      .replace(/←/g, '<-')
      .replace(/↔/g, '<->')
      .replace(/∞/g, 'inf')
      .replace(/…/g, '...')
      // Remove quaisquer marcas combinantes remanescentes
      .replace(/[\u0300-\u036f]/g, '')
      // Garantia final: mantém apenas caracteres seguros WinAnsi/CP1252 suportados pelo jsPDF
      .replace(/[^\u0009\u000A\u000D\u0020-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022]/g, '')
  );
}

interface PdfContext {
  doc: jsPDF;
  y: number;
  margin: number;
  width: number;
  pageHeight: number;
}

function pdfEnsure(ctx: PdfContext, height: number): boolean {
  if (ctx.y + height > ctx.pageHeight - 20) {
    ctx.doc.addPage();
    ctx.y = ctx.margin;
    return true;
  }
  return false;
}

function pdfHeading(ctx: PdfContext, text: string, size = 12.5, minFollowHeight = 16) {
  pdfEnsure(ctx, size * 0.5 + 5 + minFollowHeight);
  ctx.doc.setFont('helvetica', 'bold');
  ctx.doc.setFontSize(size);
  ctx.doc.setTextColor(15, 118, 110);
  const lines = ctx.doc.splitTextToSize(sanitizePdfText(text), ctx.width);
  const lineH = size * 0.48 + 1;
  for (const line of lines) {
    ctx.doc.text(line, ctx.margin, ctx.y);
    ctx.y += lineH;
  }
  ctx.y += 2;
  ctx.doc.setTextColor(30, 41, 59);
}

function pdfText(ctx: PdfContext, text: string, size = 9.2, bold = false) {
  ctx.doc.setFont('helvetica', bold ? 'bold' : 'normal');
  ctx.doc.setFontSize(size);
  const safe = sanitizePdfText(text || '—');
  const lines = ctx.doc.splitTextToSize(safe, ctx.width);
  const lineH = size * 0.44 + 1.3;
  for (const line of lines) {
    pdfEnsure(ctx, lineH + 1);
    ctx.doc.text(line, ctx.margin, ctx.y);
    ctx.y += lineH;
  }
  ctx.y += 1.6;
}

function pdfBullet(ctx: PdfContext, text: string, size = 8.4) {
  ctx.doc.setFont('helvetica', 'normal');
  ctx.doc.setFontSize(size);
  const indent = 3.5;
  const safe = sanitizePdfText(text);
  const lines = ctx.doc.splitTextToSize(safe, ctx.width - indent);
  const lineH = size * 0.44 + 1.1;
  for (let idx = 0; idx < lines.length; idx++) {
    pdfEnsure(ctx, lineH + 1);
    if (idx === 0) {
      ctx.doc.text('•', ctx.margin + 0.5, ctx.y);
    }
    ctx.doc.text(lines[idx], ctx.margin + indent, ctx.y);
    ctx.y += lineH;
  }
  ctx.y += 1.0;
}

function pdfTable(
  ctx: PdfContext,
  headers: string[],
  rows: string[][],
  widths: number[],
  options: { keepTogether?: boolean } = {},
) {
  const size = 7.8;
  const lineH = size * 0.46 + 0.6;
  const padTop = 3.8;
  const padBottom = 2.4;
  const cellPadX = 1.8;
  const total = widths.reduce((a, b) => a + b, 0);
  const colWidths = widths.map((w) => (w / total) * ctx.width);

  const measureRow = (cells: string[], header: boolean) => {
    ctx.doc.setFont('helvetica', header ? 'bold' : 'normal');
    ctx.doc.setFontSize(size);
    const wrapped = cells.map((cell, i) =>
      ctx.doc.splitTextToSize(sanitizePdfText(cell), Math.max(8, colWidths[i] - cellPadX * 2)),
    );
    const maxLines = Math.max(1, ...wrapped.map((lines) => lines.length));
    const height = maxLines * lineH + padTop + padBottom - 1.4;
    return { wrapped, height };
  };

  const measuredHeader = measureRow(headers, true);
  const measuredRows = rows.map((row) => measureRow(row, false));

  if (options.keepTogether) {
    const totalHeight =
      measuredHeader.height + measuredRows.reduce((sum, r) => sum + r.height, 0) + 4;
    pdfEnsure(ctx, totalHeight);
  } else {
    // Evita cabeçalho órfão no fim da página
    const firstRowH = measuredRows[0]?.height ?? 8;
    pdfEnsure(ctx, measuredHeader.height + firstRowH + 2);
  }

  const paintRow = (
    measured: { wrapped: string[][]; height: number },
    header: boolean,
  ) => {
    const topY = ctx.y - 3.2;
    if (header) {
      ctx.doc.setFillColor(240, 253, 250);
      ctx.doc.rect(ctx.margin, topY, ctx.width, measured.height, 'F');
    }
    ctx.doc.setFont('helvetica', header ? 'bold' : 'normal');
    ctx.doc.setFontSize(size);
    ctx.doc.setTextColor(header ? 15 : 30, header ? 60 : 41, header ? 58 : 59);
    let x = ctx.margin;
    measured.wrapped.forEach((lines, i) => {
      lines.forEach((line: string, lineIndex: number) => {
        ctx.doc.text(line, x + cellPadX, topY + padTop + lineIndex * lineH);
      });
      x += colWidths[i];
    });
    ctx.doc.setDrawColor(203, 213, 225);
    ctx.doc.line(
      ctx.margin,
      topY + measured.height,
      ctx.margin + ctx.width,
      topY + measured.height,
    );
    ctx.y = topY + measured.height + 3.2;
  };

  paintRow(measuredHeader, true);
  for (const measured of measuredRows) {
    const broke = pdfEnsure(ctx, measured.height + 2);
    if (broke) {
      // Repete o cabeçalho da tabela automaticamente no topo da nova página
      paintRow(measuredHeader, true);
    }
    paintRow(measured, false);
  }
  ctx.doc.setTextColor(30, 41, 59);
  ctx.y += 2.5;
}

export async function buildReportPdf(
  bundle: ValidationBundle,
  analysis: ValidationAnalysis,
  report: ReportRecord,
): Promise<Uint8Array> {
  const content = report.content;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const ctx: PdfContext = {
    doc,
    y: 18,
    margin: 18,
    width: 174,
    pageHeight: 297,
  };
  const logo = content.laboratory.logoDataUrl;
  if (logo && /^data:image\/(png|jpe?g)/i.test(logo)) {
    try {
      const format = logo.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(logo, format, 18, 12, 24, 14);
      ctx.y = 30;
    } catch {
      ctx.y = 18;
    }
  }

  // Cabeçalho da capa com altura dinâmica (sem sobreposição em títulos longos)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.setTextColor(15, 118, 110);
  const titleLines = doc.splitTextToSize(sanitizePdfText(content.title), 170);
  for (const line of titleLines) {
    doc.text(line, 105, ctx.y, { align: 'center' });
    ctx.y += 6.5;
  }
  ctx.y += 1;

  if (content.subtitle) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(71, 85, 105);
    const subLines = doc.splitTextToSize(sanitizePdfText(content.subtitle), 170);
    for (const line of subLines) {
      doc.text(line, 105, ctx.y, { align: 'center' });
      ctx.y += 4.8;
    }
    ctx.y += 1;
  }

  const labParts = [content.laboratory.name || 'Laboratório', content.laboratory.address]
    .filter(Boolean)
    .join(' · ');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(100, 116, 139);
  const labLines = doc.splitTextToSize(sanitizePdfText(labParts), 170);
  for (const line of labLines) {
    doc.text(line, 105, ctx.y, { align: 'center' });
    ctx.y += 4.2;
  }
  if (content.laboratory.accreditation) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(7.8);
    doc.text(sanitizePdfText(content.laboratory.accreditation), 105, ctx.y, { align: 'center' });
    ctx.y += 4.2;
  }

  // Linha divisória elegante sob o cabeçalho
  doc.setDrawColor(15, 118, 110);
  doc.setLineWidth(0.4);
  doc.line(ctx.margin, ctx.y + 1, ctx.margin + ctx.width, ctx.y + 1);
  doc.setLineWidth(0.2);
  ctx.y += 7;
  doc.setTextColor(30, 41, 59);

  pdfHeading(ctx, '1. Identificação');
  pdfTable(
    ctx,
    ['Campo', 'Informação'],
    [
      ['Método', `${content.method.name} (${content.method.code})`],
      ['Tipo / unidade', `${formatMethodType(content.method.type)} · ${content.method.unit}`],
      ['Faixa', content.method.range],
      ['Equipamento', content.method.equipment],
      ['Norma de referência', content.method.referenceNorm],
      ['Tipo de estudo', formatValidationType(content.method.validationType)],
      ['Versão', content.version],
      ['Gerado em', new Date(content.generatedAt).toLocaleString('pt-BR')],
      ['Hash de auditoria', content.auditHash],
    ],
    [30, 70],
  );
  pdfHeading(ctx, '2. Objetivo');
  pdfText(ctx, content.objective);
  pdfHeading(ctx, '3. Escopo');
  pdfText(ctx, content.scope);
  pdfHeading(ctx, '4. Delineamento amostral e diagnóstico de graus de liberdade');
  pdfText(ctx, content.designSummary);
  pdfText(ctx, content.dataSummary);
  if (content.designRisk) {
    pdfText(ctx, `Diagnóstico de GL: ${content.designRisk.headline}`, 8.6, true);
    if (content.designRisk.components.length) {
      pdfTable(
        ctx,
        ['Fonte de variação', 'GL', 'k (95%)', 'EP(s)/s', 'IC 95% de sigma'],
        content.designRisk.components.map((c) => [
          c.label,
          Number.isInteger(c.dof) ? String(c.dof) : c.dof.toFixed(1),
          c.kFactor !== null ? c.kFactor.toFixed(2) : '—',
          c.relativeSdErrorPct !== null ? `±${c.relativeSdErrorPct.toFixed(1)}%` : '—',
          c.sigmaCiText,
        ]),
        [45, 11, 12, 14, 18],
      );
    }
    if (content.designRisk.notes) {
      pdfText(ctx, `Justificativa / notas do delineamento: ${content.designRisk.notes}`, 8.2);
    }
  }
  pdfHeading(ctx, '5. Resultados por parâmetro');
  for (const parameter of content.parameterResults) {
    pdfEnsure(ctx, 28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 118, 110);
    doc.text(
      sanitizePdfText(`${parameter.label} — ${VERDICT_LABELS[parameter.verdict]}`),
      ctx.margin,
      ctx.y,
    );
    ctx.y += 5.2;
    doc.setTextColor(30, 41, 59);
    pdfText(ctx, parameter.summary);
    if (parameter.metrics.length) {
      pdfTable(
        ctx,
        ['Métrica', 'Valor', 'Critério', 'Veredito'],
        parameter.metrics.map((m) => [
          m.label,
          m.value,
          m.criterion,
          VERDICT_LABELS[m.verdict],
        ]),
        [33, 18, 33, 16],
      );
    }
    for (const note of parameter.notes) pdfBullet(ctx, note, 8.3);
    ctx.y += 1.5;
  }
  if (content.uncertainty) {
    pdfHeading(ctx, '6. Incerteza de medição (GUM)');
    pdfText(ctx, content.uncertainty.summary);
    pdfTable(
      ctx,
      ['Fonte', 'Tipo', 'Valor', 'Divisor', 'c_i', 'u_i', 'GL'],
      content.uncertainty.items.map((i) => [
        i.source,
        i.type,
        fmt(i.value),
        fmt(i.divisor),
        fmt(i.sensitivity),
        fmt(i.stdUncertainty),
        i.dof === null ? '—' : fmt(i.dof),
      ]),
      [38, 8, 13, 10, 8, 14, 9],
    );
  }
  pdfHeading(ctx, '7. Conclusão');
  pdfText(ctx, content.conclusion);
  pdfHeading(ctx, '8. Limitações e pressupostos');
  for (const limitation of content.limitations) pdfBullet(ctx, limitation, 8.3);
  for (const assumption of content.assumptions) pdfBullet(ctx, assumption, 8.3);
  pdfHeading(ctx, '9. Referências');
  for (const reference of content.references) pdfBullet(ctx, reference, 8.3);

  // Mantém a seção de Assinaturas unida na mesma página (sem linha órfã na última página)
  const estSigHeight = 18 + (content.signatures.length + 1) * 11;
  pdfEnsure(ctx, Math.min(estSigHeight, 95));
  pdfHeading(ctx, '10. Assinaturas Eletrônicas (FDA 21 CFR Part 11)');
  pdfTable(
    ctx,
    ['Papel', 'Signatário / Cargo', 'Data / Hora', 'Status & Digest Criptográfico'],
    content.signatures.map((s) => [
      s.role === 'elaboration' ? 'Elaboração' : s.role === 'review' ? 'Revisão' : 'Aprovação',
      s.name ? (s.roleTitle ? `${s.name} (${s.roleTitle})` : s.name) : '—',
      s.date ? new Date(s.date).toLocaleString('pt-BR') : '—',
      s.signed
        ? `21 CFR Part 11: ${s.signatureDigest ? s.signatureDigest.slice(0, 16) + '...' : 'Válida'}`
        : 'Pendente',
    ]),
    [18, 34, 22, 26],
    { keepTogether: true },
  );
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(
      sanitizePdfText(
        `ValidaMétodo · ${content.method.code} · v${content.version} · página ${i} de ${pages} · hash ${content.auditHash.slice(0, 12)}`,
      ),
      105,
      290,
      { align: 'center' },
    );
  }
  return new Uint8Array(doc.output('arraybuffer') as ArrayBuffer);
}

export function downloadReportPdf(bytes: Uint8Array, bundle: ValidationBundle) {
  downloadBytes(bytes, `${baseName(bundle)}-relatorio.pdf`, MIME_PDF);
}

// ── ZIP de evidências ──────────────────────────────────────────────────────

export async function buildEvidenceZip(
  bundle: ValidationBundle,
  _analysis: ValidationAnalysis,
  report: ReportRecord,
  confirmedSqlite?: Uint8Array,
): Promise<Uint8Array> {
  if (!confirmedSqlite?.byteLength) throw new Error('Snapshot SQLite confirmado obrigatório para o pacote de evidências.');
  assertReportAnalysisBinding(bundle, report);
  const analysis = analyzeBundle(bundle);
  assertFrozenOutputsMatch(bundle, analysis);
  const sqlite = confirmedSqlite.slice();
  const zip = new JSZip();
  const folder = zip.folder(baseName(bundle)) ?? zip;
  const csv = measurementsToCsv(bundle.measurements, bundle);
  const methodJson = JSON.stringify(
    {
      ...methodMetadataRows(bundle.method)[0],
      tipo: bundle.method.type,
      equipamento: bundle.method.equipment,
      norma: bundle.method.referenceNorm,
      tipoValidacao: bundle.method.validationType,
    },
    null,
    2,
  );
  const docx = await buildReportDocx(bundle, analysis, report);
  const pdf = await buildReportPdf(bundle, analysis, report);

  const analysisJson = JSON.stringify(
    {
      analysisBinding: report.content.analysisBinding,
      recalculation: 'live',
      frozenRecords: report.content.analysisBinding?.state === 'frozen' ? bundle.analyses : [],
      generatedAt: analysis.generatedAt,
      overallVerdict: analysis.overallVerdict,
      nTotal: analysis.nTotal,
      nUsed: analysis.nUsed,
      parameters: analysis.parameters,
      qc: analysis.qc,
      warnings: analysis.warnings,
      assumptions: analysis.assumptions,
    },
    null,
    2,
  );
  const files: Array<[string, Uint8Array | string]> = [
    ['dados.csv', `\ufeff${csv}`],
    ['metodo.json', methodJson],
    ['resultados.json', analysisJson],
    ['relatorio.docx', docx],
    ['relatorio.pdf', pdf],
    ['banco.sqlite', sqlite],
  ];
  const manifestLines = [
    `ValidaMétodo — pacote de evidências`,
    `Método: ${bundle.method.code} — ${bundle.method.name}`,
    `Validação: ${bundle.validation.title}`,
    `Versão: ${bundle.validation.version}`,
    `Gerado em: ${new Date().toISOString()}`,
    `Hash do relatório: ${report.content.auditHash}`,
    `Vínculo da análise: ${bindingLabel(report.content.analysisBinding)}`,
    `Hash das entradas V3: ${report.content.analysisBinding?.snapshotHash ?? '—'}`,
    `Assinaturas 21 CFR Part 11: ${
      report.content.signatures
        .filter((s) => s.signed)
        .map((s) => `${s.role}:${s.name} [${s.signatureDigest?.slice(0, 16)}...]`)
        .join('; ') || 'Nenhuma assinatura registrada'
    }`,
    '',
    'Arquivos e hashes SHA-256:',
  ];
  await appendEvidenceFiles(folder, files, manifestLines);
  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const reopened = await JSZip.loadAsync(bytes);
  const verifiedFolder = reopened.folder(baseName(bundle));
  if (!verifiedFolder) throw new Error('Pasta de evidências ausente.');
  await verifyOfficialEvidence(verifiedFolder);
  return bytes;
}

export function downloadEvidenceZip(bytes: Uint8Array, bundle: ValidationBundle) {
  downloadBytes(bytes, `${baseName(bundle)}-evidencias.zip`, 'application/zip');
}

export function downloadAnalysisJson(analysis: ValidationAnalysis, bundle: ValidationBundle) {
  downloadText(
    JSON.stringify(analysis, null, 2),
    `${baseName(bundle)}-resultados.json`,
    'application/json',
  );
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function buildReportHtmlString(
  report: ReportRecord,
  bodyHtml: string,
): string {
  const safeTitle = escapeHtml(report.content?.title || 'Relatório de Validação');
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${safeTitle}</title><style>body{font-family:Segoe UI,Arial,sans-serif;margin:24px;color:#1e293b}table{border-collapse:collapse;width:100%;margin:10px 0}th,td{border:1px solid #cbd5e1;padding:6px;font-size:12px;text-align:left}h1{color:#0f766e}</style></head><body>${bodyHtml}</body></html>`;
}

export function downloadReportHtml(
  bundle: ValidationBundle,
  report: ReportRecord,
  element: HTMLElement | null,
) {
  if (!element) throw new Error('Visualização do relatório indisponível. Recarregue antes de exportar.');
  const html = buildReportHtmlString(report, element.innerHTML);
  downloadText(html, `${baseName(bundle)}-relatorio.html`, 'text/html;charset=utf-8');
}

export function downloadBlobFile(blob: Blob, filename: string) {
  downloadBlob(blob, filename);
}

export {
  computeBufferSha256,
  parseSpreadsheetBuffer,
  validateImportBalance,
} from './spreadsheet';
