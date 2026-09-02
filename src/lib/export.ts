/** Export CSV/Excel (UTF-8 BOM + séparateur « ; » pour Excel FR). */

export type Column<T> = { header: string; value: (row: T) => string | number };

const cell = (v: string | number) => {
  const s = String(v ?? "").replace(/"/g, '""');
  return /[";\n]/.test(s) ? `"${s}"` : s;
};

export function toCsv<T>(rows: T[], columns: Column<T>[]) {
  const head = columns.map((c) => cell(c.header)).join(";");
  const body = rows.map((r) => columns.map((c) => cell(c.value(r))).join(";"));
  return [head, ...body].join("\r\n");
}

export function downloadFile(name: string, content: string, mime: string) {
  const blob = new Blob(["\uFEFF" + content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadCsv<T>(name: string, rows: T[], columns: Column<T>[]) {
  downloadFile(`${name}.csv`, toCsv(rows, columns), "text/csv");
}

/** Classeur Excel (SpreadsheetML) ouvrable directement par Excel / LibreOffice. */
export function downloadExcel<T>(name: string, sheet: string, rows: T[], columns: Column<T>[]) {
  const esc = (v: string | number) =>
    String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const cellXml = (v: string | number) =>
    typeof v === "number" && Number.isFinite(v)
      ? `<Cell><Data ss:Type="Number">${v}</Data></Cell>`
      : `<Cell><Data ss:Type="String">${esc(v)}</Data></Cell>`;

  const header = `<Row>${columns
    .map((c) => `<Cell ss:StyleID="h"><Data ss:Type="String">${esc(c.header)}</Data></Cell>`)
    .join("")}</Row>`;
  const body = rows.map((r) => `<Row>${columns.map((c) => cellXml(c.value(r))).join("")}</Row>`).join("");

  const xml = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles><Style ss:ID="h"><Font ss:Bold="1"/><Interior ss:Color="#E3E0D6" ss:Pattern="Solid"/></Style></Styles>
<Worksheet ss:Name="${esc(sheet).slice(0, 28)}"><Table>${header}${body}</Table></Worksheet>
</Workbook>`;
  downloadFile(`${name}.xls`, xml, "application/vnd.ms-excel");
}
