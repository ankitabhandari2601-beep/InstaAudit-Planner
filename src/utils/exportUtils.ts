import Papa from 'papaparse';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { AuditReport, CalendarEntry, ProjectProfile } from '../types/instagram';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportCalendarCSV(entries: CalendarEntry[], handle: string) {
  const rows = entries.map((e) => ({
    Date: e.date,
    Day: e.dayOfWeek,
    Time: e.suggestedTime,
    Status: e.status,
    Pillar: e.pillar,
    Format: e.format,
    FunnelStage: e.funnelStage,
    Title: e.title,
    Hook: e.hook,
    TalkingPoints: e.talkingPointsOrSlides.join(' | '),
    ScriptOrShotList: e.reelScriptOrShotList,
    OnScreenText: e.onScreenText,
    AudioDirection: e.audioDirection,
    Caption: e.fullCaption,
    CTA: e.cta,
    Hashtags: e.hashtags.join(' '),
    AltText: e.altText,
    CreativeBrief: e.creativeBrief,
    StoryIdeas: e.storyIdeas.map((s) => `${s.type}: ${s.prompt}`).join(' | '),
    GoalKPI: e.goalKpi,
  }));

  const csv = Papa.unparse(rows);
  const bom = '\uFEFF';
  const blob = new Blob([bom + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${handle || 'instagram'}-content-calendar.csv`);
}

export function exportCalendarExcel(entries: CalendarEntry[], handle: string) {
  const escapeHtml = (val: string) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const headers = [
    'Date',
    'Day',
    'Time',
    'Status',
    'Pillar',
    'Format',
    'Funnel',
    'Title',
    'Hook',
    'Talking Points / Slides',
    'Script / Shot List',
    'Caption',
    'CTA',
    'Hashtags',
    'Goal / KPI',
  ];

  const rowsHtml = entries
    .map(
      (e) => `<tr>
      <td>${escapeHtml(e.date)}</td>
      <td>${escapeHtml(e.dayOfWeek)}</td>
      <td>${escapeHtml(e.suggestedTime)}</td>
      <td>${escapeHtml(e.status)}</td>
      <td>${escapeHtml(e.pillar)}</td>
      <td>${escapeHtml(e.format)}</td>
      <td>${escapeHtml(e.funnelStage)}</td>
      <td>${escapeHtml(e.title)}</td>
      <td>${escapeHtml(e.hook)}</td>
      <td>${escapeHtml(e.talkingPointsOrSlides.join('\n'))}</td>
      <td>${escapeHtml(e.reelScriptOrShotList)}</td>
      <td>${escapeHtml(e.fullCaption)}</td>
      <td>${escapeHtml(e.cta)}</td>
      <td>${escapeHtml(e.hashtags.join(' '))}</td>
      <td>${escapeHtml(e.goalKpi)}</td>
    </tr>`
    )
    .join('');

  const html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
    <head><meta charset="UTF-8" /></head>
    <body>
      <table border="1">
        <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </body>
    </html>`;

  const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  triggerDownload(blob, `${handle || 'instagram'}-content-calendar.xls`);
}

export function exportCalendarICS(entries: CalendarEntry[], handle: string) {
  const escapeIcs = (str: string) =>
    String(str ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/\n/g, '\\n')
      .replace(/,/g, '\\,')
      .replace(/;/g, '\\;');

  const parseHour = (timeStr: string): string => {
    const m = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
    if (!m) return '180000';
    let h = parseInt(m[1], 10);
    const min = m[2];
    const ampm = (m[3] || '').toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}${min}00`;
  };

  const events = entries
    .map((e) => {
      const compactDate = e.date.replace(/-/g, '');
      const startTime = parseHour(e.suggestedTime);
      const endHour = String((parseInt(startTime.slice(0, 2), 10) + 1) % 24).padStart(2, '0');
      const endTime = `${endHour}${startTime.slice(2)}`;
      const desc = `Pillar: ${e.pillar}\nFormat: ${e.format}\nHook: ${e.hook}\n\nCaption:\n${e.fullCaption}\n\nHashtags:\n${e.hashtags.join(' ')}`;

      return [
        'BEGIN:VEVENT',
        `UID:${e.id}@instaaudit.local`,
        `DTSTAMP:${compactDate}T000000Z`,
        `DTSTART:${compactDate}T${startTime}`,
        `DTEND:${compactDate}T${endTime}`,
        `SUMMARY:${escapeIcs(`[IG ${e.format}] ${e.title}`)}`,
        `DESCRIPTION:${escapeIcs(desc)}`,
        'END:VEVENT',
      ].join('\r\n');
    })
    .join('\r\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//InstaAudit Planner//${handle || 'Account'}//EN`,
    events,
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8;' });
  triggerDownload(blob, `${handle || 'instagram'}-calendar.ics`);
}

export function exportCalendarPDF(entries: CalendarEntry[], handle: string) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(`Instagram Content Calendar — @${handle || 'account'}`, 40, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated via InstaAudit & Planner · ${entries.length} planned entries`, 40, y);
  doc.setTextColor(15, 23, 42);
  y += 24;

  entries.forEach((entry, index) => {
    if (y > 720) {
      doc.addPage();
      y = 48;
    }

    doc.setDrawColor(226, 232, 240);
    doc.line(40, y, pageWidth - 40, y);
    y += 16;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`${index + 1}. ${entry.date} (${entry.dayOfWeek}) · ${entry.suggestedTime} · ${entry.format}`, 40, y);
    y += 15;

    doc.setFontSize(11);
    const titleLines = doc.splitTextToSize(`${entry.title} [${entry.pillar}]`, pageWidth - 80);
    doc.text(titleLines, 40, y);
    y += titleLines.length * 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const hookLines = doc.splitTextToSize(`Hook: ${entry.hook}`, pageWidth - 80);
    doc.text(hookLines, 40, y);
    y += hookLines.length * 13;

    const captionLines = doc.splitTextToSize(`Caption: ${entry.fullCaption}`, pageWidth - 80);
    doc.text(captionLines, 40, y);
    y += captionLines.length * 12 + 12;
  });

  doc.save(`${handle || 'instagram'}-content-calendar.pdf`);
}

export async function exportElementOrAuditPDF(
  element: HTMLElement | null,
  report: AuditReport,
  handle: string
) {
  if (element) {
    try {
      const canvas = await html2canvas(element, {
        scale: 1.5,
        useCORS: true,
        backgroundColor: '#ffffff',
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'pt', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgProps = pdf.getImageProperties(imgData);
      const ratio = pdfWidth / imgProps.width;
      const totalImgHeight = imgProps.height * ratio;

      let heightLeft = totalImgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, totalImgHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 0) {
        position = heightLeft - totalImgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, totalImgHeight);
        heightLeft -= pdfHeight;
      }

      pdf.save(`${handle || 'instagram'}-audit-report.pdf`);
      return;
    } catch {
      // Fallback to structured text PDF if html2canvas encounters unsupported CSS colors
    }
  }

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 48;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(`Instagram Audit Report — @${handle || 'account'}`, 40, y);
  y += 24;

  doc.setFontSize(13);
  doc.text(`Overall Health Score: ${report.overallScore} / 100`, 40, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const summaryLines = doc.splitTextToSize(report.executiveSummary, pageWidth - 80);
  doc.text(summaryLines, 40, y);
  y += summaryLines.length * 14 + 16;

  doc.setFont('helvetica', 'bold');
  doc.text('Sub-Scores', 40, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  Object.entries(report.subScores).forEach(([k, v]) => {
    doc.text(`${k}: ${v}/100`, 50, y);
    y += 14;
  });

  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.text('Top Quick Wins', 40, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  report.actionPlan.quickWins.forEach((item) => {
    const lines = doc.splitTextToSize(`• ${item.title}: ${item.description}`, pageWidth - 80);
    doc.text(lines, 40, y);
    y += lines.length * 13 + 6;
  });

  doc.save(`${handle || 'instagram'}-audit-report.pdf`);
}

export function exportProjectJSON(project: ProjectProfile) {
  const blob = new Blob([JSON.stringify(project, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  triggerDownload(
    blob,
    `${project.accountSetup.handle || project.name || 'instaaudit-project'}.json`
  );
}
