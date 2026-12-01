// Minimal RFC4180 writer with spreadsheet formula-injection protection.
function cell(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}
function toCSV(headers, rows) {
  const lines = [headers.map(cell).join(',')];
  rows.forEach((r) => lines.push(r.map(cell).join(',')));
  return '﻿' + lines.join('\r\n') + '\r\n';
}
module.exports = { toCSV };
