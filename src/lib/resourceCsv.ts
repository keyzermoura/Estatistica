/** CSV de cenários operacionais; JSON permanece a representação sem escape de planilha. */
export function resourceCsv(entries: readonly (readonly [string, unknown])[]): string {
  const cell = (value: unknown): string => {
    let text = value == null ? '' : String(value);
    if (typeof value === 'string' && /^(?:[\s\uFEFF]*[=+@＝＋＠－-]|[\t\r\n])/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  };
  return '\uFEFF' + entries.map(([key, value]) => cell(key) + ';' + cell(value)).join('\r\n');
}
