/** Minimal CSV writer (RFC 4180) that is safe to open in Excel, Google Sheets and Numbers. */

type Cell = string | number | null | undefined;

/**
 * Quote a cell and neutralise spreadsheet formulas: text that starts with = + - @ (or a tab / carriage
 * return) would run as a formula when the file is opened, so it gets a leading apostrophe.
 * Real numbers are written as-is so they stay numeric (negative numbers included).
 */
export const csvCell = (value: Cell): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : '';
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) || s !== s.trim() ? `"${s.replace(/"/g, '""')}"` : s;
};

export const toCsv = (header: string[], rows: Cell[][]): string =>
  [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\r\n');

/** Trigger a browser download. The BOM makes Excel read the file as UTF-8 (×, é, ñ…). */
export const downloadCsv = (filename: string, csv: string) => {
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
