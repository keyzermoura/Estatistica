import { describe, expect, it } from 'vitest';
import { escapeHtml, buildReportHtmlString, sanitizePdfText } from '../export';
import type { ReportRecord } from '../types';

describe('XSS prevention in export.ts', () => {
  it('escapa caracteres especiais HTML (&, <, >, ", \')', () => {
    const malicious = '<script>alert("XSS")</script> & "teste" \'aspas\'';
    const escaped = escapeHtml(malicious);

    expect(escaped).toBe('&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt; &amp; &quot;teste&quot; &#039;aspas&#039;');
    expect(escaped).not.toContain('<script>');
    expect(escaped).not.toContain('& ');
  });

  it('protege o título do relatório gerado contra injeção de script no HTML exportado', () => {
    const fakeReport = {
      id: 'rep-1',
      validationId: 'val-1',
      version: 1,
      status: 'draft',
      content: {
        title: '<script>evil()</script> & Validação Final <img src=x onerror=alert(1)>',
        method: { code: 'M1', name: 'Metodo' },
        generatedAt: '2026-11-19T00:00:00Z',
        validation: { title: 'Val' },
        summary: {},
        parameters: [],
        auditHash: 'abc',
        signatures: [],
      },
      elaboratedBy: '',
      reviewedBy: '',
      approvedBy: '',
      elaboratedAt: null,
      reviewedAt: null,
      approvedAt: null,
      locked: false,
      createdAt: '2026-11-19T00:00:00Z',
      updatedAt: '2026-11-19T00:00:00Z',
    } as unknown as ReportRecord;

    const html = buildReportHtmlString(fakeReport, '<div>Conteúdo</div>');

    expect(html).toContain('<title>&lt;script&gt;evil()&lt;/script&gt; &amp; Validação Final &lt;img src=x onerror=alert(1)&gt;</title>');
    expect(html).not.toContain('<script>evil()</script>');
    expect(html).toContain('<div>Conteúdo</div>');
  });
});

describe('sanitizePdfText — compatibilidade WinAnsi para jsPDF', () => {
  it('converte letras gregas, operadores matemáticos e barras combinantes sem corromper acentos PT-BR', () => {
    const raw =
      'Diagnóstico: ν_eff = 75,1; σ²_GRR = σ²_e; α = 0,05; LSL + w ≤ x ≤ USL − w; ≥ 5; EP = √(s²/n); x̄ ± 2,66·MR̄; n = 2…10';
    const clean = sanitizePdfText(raw);

    expect(clean).toContain('Diagnóstico:');
    expect(clean).toContain('gl_eff = 75,1');
    expect(clean).toContain('sigma²_GRR = sigma²_e');
    expect(clean).toContain('alfa = 0,05');
    expect(clean).toContain('LSL + w <= x <= USL - w');
    expect(clean).toContain('>= 5');
    expect(clean).toContain('EP = raiz(s²/n)');
    expect(clean).toContain('x_med ± 2,66·MR_med');
    expect(clean).toContain('n = 2...10');
    // Nenhum caractere fora de WinAnsi seguro deve sobreviver
    expect(/[^\u0009\u000A\u000D\u0020-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2022]/.test(clean)).toBe(false);
  });
});
