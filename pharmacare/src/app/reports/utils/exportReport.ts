import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export interface ExportColumn {
  header: string;
  key: string;
}

export interface ExportSummaryItem {
  label: string;
  value: string;
}

export function exportReportToPDF(
  title: string,
  subtitle: string,
  summary: ExportSummaryItem[],
  columns: ExportColumn[],
  rows: Array<Record<string, any>>,
  filename: string
) {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait' });

  doc.setFontSize(16);
  doc.text(title, 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(subtitle, 14, 25);

  let startY = 32;
  if (summary.length > 0) {
    autoTable(doc, {
      startY,
      head: [['Metric', 'Value']],
      body: summary.map((s) => [s.label, s.value]),
      theme: 'grid',
      headStyles: { fillColor: [27, 67, 83] },
      styles: { fontSize: 9 },
      tableWidth: 110,
    });
    startY = (doc as any).lastAutoTable.finalY + 8;
  }

  if (columns.length > 0) {
    autoTable(doc, {
      startY,
      head: [columns.map((c) => c.header)],
      body: rows.map((r) => columns.map((c) => String(r[c.key] ?? '-'))),
      theme: 'striped',
      headStyles: { fillColor: [15, 118, 110] },
      styles: { fontSize: 8 },
    });
  }

  doc.save(`${filename}.pdf`);
}

export function exportReportToExcel(
  title: string,
  summary: ExportSummaryItem[],
  columns: ExportColumn[],
  rows: Array<Record<string, any>>,
  filename: string
) {
  const wb = XLSX.utils.book_new();

  if (summary.length > 0) {
    const summarySheet = XLSX.utils.json_to_sheet(
      summary.map((s) => ({ Metric: s.label, Value: s.value }))
    );
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');
  }

  const tableRows = rows.map((r) => {
    const obj: Record<string, any> = {};
    for (const c of columns) {
      obj[c.header] = r[c.key] ?? '';
    }
    return obj;
  });
  const dataSheet = XLSX.utils.json_to_sheet(tableRows.length > 0 ? tableRows : [{ Info: `No rows for ${title}` }]);
  XLSX.utils.book_append_sheet(wb, dataSheet, 'Data');

  XLSX.writeFile(wb, `${filename}.xlsx`);
}

