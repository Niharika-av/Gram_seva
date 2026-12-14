import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Complaint } from '../types/database';

export function exportComplaintsToCSV(complaints: Complaint[], filename = 'gramseva-complaints.csv'): void {
  const headers = [
    'Reference ID',
    'Title',
    'Category',
    'Village',
    'Location',
    'Status',
    'Priority',
    'Submitted At',
    'Resolved At',
  ];

  const escapeCsv = (val: string | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = complaints.map((c) => [
    c.reference_id,
    c.title,
    c.category,
    c.village,
    c.location ?? '',
    c.status,
    c.priority,
    new Date(c.created_at).toLocaleDateString(),
    c.resolved_at ? new Date(c.resolved_at).toLocaleDateString() : '',
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportComplaintsToPDF(complaints: Complaint[], title = 'GramSeva Panchayat Report'): void {
  const doc = new jsPDF();
  doc.setFontSize(16);
  doc.setTextColor(20, 83, 45); // #14532D
  doc.text(title, 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`Generated on: ${new Date().toLocaleString()} | Total Records: ${complaints.length}`, 14, 25);

  autoTable(doc, {
    startY: 32,
    head: [['Ref ID', 'Title', 'Category', 'Village', 'Status', 'Priority', 'Submitted']],
    body: complaints.map((c) => [
      c.reference_id,
      c.title.slice(0, 36),
      c.category,
      c.village,
      c.status,
      c.priority,
      new Date(c.created_at).toLocaleDateString(),
    ]),
    headStyles: { fillColor: [20, 83, 45] },
    styles: { fontSize: 8.5 },
  });

  doc.save('gramseva-report.pdf');
}
