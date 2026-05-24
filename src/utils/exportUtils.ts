import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';

interface ComplaintRow {
  id: string;
  description: string;
  status?: string;
  priority?: string;
  department_name?: string;
  unit_name?: string;
  submitted_at: string;
  admin_comment?: string | null;
}

const formatDate = (value: string) => new Date(value).toLocaleDateString();
const formatTime = (value: string) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const safe = (value?: string | null) => value || '-';

const parseAttachmentImages = (attachment?: string | null): string[] => {
  if (!attachment) return [];
  let urls: string[] = [];
  try { urls = JSON.parse(attachment); } catch { urls = [attachment]; }
  return urls.filter(u => typeof u === 'string' && !u.startsWith('[voice]'));
};

const fetchImageAsDataUrl = async (url: string): Promise<{ dataUrl: string; w: number; h: number } | null> => {
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    const dataUrl: string = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result as string);
      r.onerror = reject;
      r.readAsDataURL(blob);
    });
    const dims = await new Promise<{ w: number; h: number }>((resolve) => {
      const img = new Image();
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => resolve({ w: 200, h: 200 });
      img.src = dataUrl;
    });
    return { dataUrl, w: dims.w, h: dims.h };
  } catch { return null; }
};

const getUnitTitle = (data: ComplaintRow[]): string => {
  const units = Array.from(new Set(data.map(d => d.unit_name).filter(Boolean)));
  if (units.length === 0) return '';
  if (units.length === 1) return units[0] as string;
  return units.join(', ');
};

export function exportToExcel(data: ComplaintRow[], filename: string, options?: { hideDepartment?: boolean; hideStatus?: boolean; hidePriority?: boolean; minimal?: boolean }) {
  const rows = data.map((obj, i) => {
    const imgs = parseAttachmentImages((obj as any).attachment);
    const imageUrls = imgs.join(' | ');
    if (options?.minimal) {
      return {
        '#': i + 1,
        'Complaint': obj.description,
        'Date': formatDate(obj.submitted_at),
        'Time': formatTime(obj.submitted_at),
        'Images': imageUrls,
      } as Record<string, string | number>;
    }
    const row: Record<string, string | number> = {
      '#': i + 1,
      'ID': obj.id,
      'Employee DB ID': (obj as any).employee_db_id || '',
      'Employee ID': (obj as any).employee_id || '',
      'Employee Name': (obj as any).employee_name || '',
      'Unit/Office': safe(obj.unit_name),
      'Description': obj.description,
      'Date': formatDate(obj.submitted_at),
      'Submitted At': obj.submitted_at,
      'Attachment': (obj as any).attachment || '',
      'Images': imageUrls,
      'Admin Comment': obj.admin_comment || '',
    };
    if (!options?.hideDepartment) row.Department = safe(obj.department_name);
    if (!options?.hideStatus) row.Status = safe(obj.status);
    if (!options?.hidePriority) row.Priority = safe(obj.priority);
    return row;
  });

  const unitTitle = getUnitTitle(data);
  const ws = XLSX.utils.aoa_to_sheet([
    ['MNR Group'],
    [unitTitle ? `Unit/Office: ${unitTitle}` : ''],
    [`Generated: ${new Date().toLocaleString()}`],
    [],
  ]);
  XLSX.utils.sheet_add_json(ws, rows, { origin: 'A5' });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Complaints');
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export async function importComplaintsFromExcel(file: File): Promise<Partial<ComplaintRow>[]> {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);
  return rows.map((row) => ({
    employee_db_id: row['Employee DB ID'],
    employee_id: row['Employee ID'] || '',
    employee_name: row['Employee Name'] || '',
    unit_name: row['Unit/Office'] || row['Unit'] || '',
    department_name: row['Department'] || '',
    description: row['Description'] || '',
    submitted_at: row['Submitted At'] || new Date().toISOString(),
    attachment: row['Attachment'] || null,
    admin_comment: row['Admin Comment'] || null,
    status: row['Status'] || 'মুলতুবি',
    priority: row['Priority'] || 'মাঝারি',
  } as any)).filter((row) => row.employee_db_id && row.unit_name && row.department_name && row.description);
}

export async function exportToPdf(data: ComplaintRow[], filename: string, title = 'Complaints', options?: { minimal?: boolean }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let y = 48;

  const unitTitle = getUnitTitle(data);
  doc.setFontSize(16);
  doc.text(title, 40, y);
  y += 20;
  if (unitTitle) {
    doc.setFontSize(12);
    doc.text(`Unit/Office: ${unitTitle}`, 40, y);
    y += 18;
  }
  doc.setFontSize(10);
  doc.text(`Total: ${data.length}`, 40, y);
  y += 20;

  for (let index = 0; index < data.length; index++) {
    const obj = data[index];
    if (y > pageHeight - 90) { doc.addPage(); y = 48; }
    doc.setFontSize(11);
    const header = options?.minimal
      ? `${index + 1}. ${formatDate(obj.submitted_at)} ${formatTime(obj.submitted_at)}`
      : `${index + 1}. ${formatDate(obj.submitted_at)} — ${safe(obj.unit_name)}`;
    doc.text(header, 40, y);
    y += 16;
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(obj.description, pageWidth - 80);
    doc.text(lines, 52, y);
    y += lines.length * 13 + 8;

    // Embed attachment images
    const imgs = parseAttachmentImages((obj as any).attachment);
    for (const url of imgs) {
      const data = await fetchImageAsDataUrl(url);
      if (!data) continue;
      const maxW = 160;
      const maxH = 120;
      const ratio = Math.min(maxW / data.w, maxH / data.h, 1);
      const w = data.w * ratio;
      const h = data.h * ratio;
      if (y + h > pageHeight - 40) { doc.addPage(); y = 48; }
      try {
        const fmt = data.dataUrl.includes('image/png') ? 'PNG' : 'JPEG';
        doc.addImage(data.dataUrl, fmt, 52, y, w, h);
        y += h + 8;
      } catch { /* ignore */ }
    }
    y += 8;
  }

  doc.save(`${filename}.pdf`);
}

export function printComplaint(obj: ComplaintRow, options?: { minimal?: boolean }) {
  printComplaints([obj], 'Complaint', { minimal: options?.minimal });
}

export function printComplaints(complaints: ComplaintRow[], title = 'Complaints', options?: { hideDepartment?: boolean; minimal?: boolean }) {
  const minimal = options?.minimal;
  const unitTitle = getUnitTitle(complaints);
  const imagesCellHtml = (obj: ComplaintRow) => {
    const imgs = parseAttachmentImages((obj as any).attachment);
    if (!imgs.length) return '<span style="color:#999">-</span>';
    return imgs.map(u => `<img src="${u}" style="max-width:120px;max-height:90px;margin:2px;border:1px solid #ddd;border-radius:4px;object-fit:cover;" />`).join('');
  };
  const rows = complaints.map((obj, i) => minimal ? `
    <tr>
      <td>${i + 1}</td>
      <td>${obj.description}</td>
      <td>${imagesCellHtml(obj)}</td>
      <td>${formatDate(obj.submitted_at)}</td>
      <td>${formatTime(obj.submitted_at)}</td>
    </tr>` : `
    <tr>
      <td>${i + 1}</td>
      <td>${obj.description}</td>
      <td>${imagesCellHtml(obj)}</td>
      ${options?.hideDepartment ? '' : `<td>${safe(obj.department_name)}</td>`}
      <td>${safe(obj.unit_name)}</td>
      <td>${formatDate(obj.submitted_at)}</td>
    </tr>`).join('');

  const headRow = minimal
    ? `<tr><th>#</th><th>Complaint</th><th>Images</th><th>Date</th><th>Time</th></tr>`
    : `<tr><th>#</th><th>Complaint</th><th>Images</th>${options?.hideDepartment ? '' : '<th>Department</th>'}<th>Unit/Office</th><th>Date</th></tr>`;

  const html = `
    <html><head><title>${title}</title>
    <style>
      body { font-family: 'Noto Sans Bengali', Arial, sans-serif; padding: 20px; }
      h2 { color: #1e3a6b; margin-bottom: 6px; }
      .unit-title { color: #1e3a6b; font-size: 15px; font-weight: 600; margin: 4px 0 10px; }
      table { width: 100%; border-collapse: collapse; margin-top: 16px; }
      th, td { border: 1px solid #ddd; padding: 8px; text-align: left; vertical-align: top; font-size: 13px; }
      th { background: #1e3a6b; color: white; }
      tr:nth-child(even) { background: #f9f9f9; }
    </style></head><body>
    <h2>MNR Group — ${title}</h2>
    ${unitTitle ? `<div class="unit-title">Unit/Office: ${unitTitle}</div>` : ''}
    <p><strong>Total:</strong> ${complaints.length}</p>
    <table><thead>${headRow}</thead>
    <tbody>${rows}</tbody></table>
    </body></html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.write(html);
    win.document.close();
    const triggerPrint = () => setTimeout(() => win.print(), 800);
    if (win.document.readyState === 'complete') triggerPrint();
    else win.addEventListener('load', triggerPrint);
  }
}

export function printDepartmentComplaints(deptName: string, unitName: string, complaints: ComplaintRow[]) {
  printComplaints(complaints, `${unitName} — ${deptName}`, { hideDepartment: true });
}
