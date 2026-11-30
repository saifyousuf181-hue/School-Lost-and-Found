import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { LostFoundItem, ItemClaim, AuditLog } from '../types';

/**
 * Draws the vector Delhi Private School Sharjah Emblem directly on the PDF
 */
function drawDPSLogo(doc: jsPDF, x: number, y: number, size: number = 20) {
  doc.saveGraphicsState();

  // Outer crest shield (Dark Emerald Green)
  doc.setFillColor(6, 78, 59); // #064E3B
  doc.setDrawColor(110, 231, 183); // #6EE7B7
  doc.setLineWidth(0.6);

  // Shield path scaled to size
  const s = size / 100;
  doc.lines(
    [
      [36 * s, 12 * s],
      [0, 34 * s],
      [-12 * s, 26 * s],
      [-24 * s, 16 * s],
      [-24 * s, -16 * s],
      [-12 * s, -26 * s],
      [0, -34 * s],
      [36 * s, -12 * s]
    ],
    x + 50 * s,
    y + 6 * s,
    [1, 1],
    'FD',
    true
  );

  // Inner Crest (Lighter Emerald)
  doc.setFillColor(4, 120, 87); // #047857
  doc.setDrawColor(167, 243, 208); // #A7F3D0
  doc.setLineWidth(0.3);
  doc.lines(
    [
      [30 * s, 10 * s],
      [0, 27 * s],
      [-10 * s, 22 * s],
      [-20 * s, 14 * s],
      [-20 * s, -14 * s],
      [-10 * s, -22 * s],
      [0, -27 * s],
      [30 * s, -10 * s]
    ],
    x + 50 * s,
    y + 13 * s,
    [1, 1],
    'FD',
    true
  );

  // Torch / Flame of knowledge (Gold & Yellow)
  doc.setFillColor(245, 158, 11); // #F59E0B
  doc.circle(x + 50 * s, y + 32 * s, 7 * s, 'F');
  doc.setFillColor(254, 243, 199); // #FEF3C7
  doc.circle(x + 50 * s, y + 33 * s, 4 * s, 'F');

  // Torch stem
  doc.setFillColor(209, 250, 229);
  doc.rect(x + 47 * s, y + 44 * s, 6 * s, 12 * s, 'F');

  // Open Book (White with emerald lines)
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(6, 95, 70);
  doc.setLineWidth(0.3);
  doc.rect(x + 32 * s, y + 66 * s, 36 * s, 14 * s, 'FD');

  doc.setDrawColor(6, 95, 70);
  doc.line(x + 50 * s, y + 66 * s, x + 50 * s, y + 80 * s);

  doc.restoreGraphicsState();
}

export const generateItemsReportPDF = (
  items: LostFoundItem[],
  reportTitle: string = 'Lost & Found Inventory Report',
  filterDescription?: string
) => {
  const doc = new jsPDF();

  // Official DPS Sharjah Green Brand Color Palette
  const primaryGreen: [number, number, number] = [21, 128, 61]; // #15803D
  const darkGreen: [number, number, number] = [6, 78, 59]; // #064E3B
  const lightBg: [number, number, number] = [240, 253, 244]; // #F0FDF4

  // Top header banner
  doc.setFillColor(...primaryGreen);
  doc.rect(0, 0, 210, 32, 'F');

  // Draw DPS Logo Emblem
  drawDPSLogo(doc, 10, 6, 20);

  // School Header text
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('DELHI PRIVATE SCHOOL SHARJAH', 34, 14);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Smart Lost & Found Hub • Official Administrative Records', 34, 21);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 34, 27);

  // Report Subtitle
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(reportTitle, 14, 42);

  if (filterDescription) {
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(71, 85, 105);
    doc.text(`Applied Filters / Scope: ${filterDescription}`, 14, 48);
  }

  // Summary Statistics Box
  const total = items.length;
  const lostCount = items.filter((i) => i.type === 'LOST').length;
  const foundCount = items.filter((i) => i.type === 'FOUND').length;
  const availableCount = items.filter((i) => i.status === 'AVAILABLE').length;
  const claimedCount = items.filter((i) => i.status === 'CLAIMED' || i.status === 'RETURNED').length;
  const pendingCount = items.filter((i) => i.status === 'PENDING').length;

  const summaryY = filterDescription ? 52 : 46;

  doc.setDrawColor(187, 247, 208);
  doc.setFillColor(...lightBg);
  doc.roundedRect(14, summaryY, 182, 17, 2.5, 2.5, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(21, 128, 61);
  doc.text('Executive Summary Statistics:', 18, summaryY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Total: ${total} Items   |   Lost: ${lostCount}   |   Found: ${foundCount}   |   Available: ${availableCount}   |   Pending: ${pendingCount}   |   Restored: ${claimedCount}`,
    18,
    summaryY + 12
  );

  // Items table
  const tableData = items.map((item, index) => [
    index + 1,
    item.name,
    item.type,
    item.category,
    item.location,
    item.status,
    item.date,
    item.qrCodeId ? item.qrCodeId.slice(0, 16) : 'N/A',
  ]);

  autoTable(doc, {
    startY: summaryY + 22,
    head: [['#', 'Item Name', 'Type', 'Category', 'Location', 'Status', 'Date', 'QR Identifier']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: darkGreen,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 40, fontStyle: 'bold' },
      2: { cellWidth: 16 },
      3: { cellWidth: 30 },
      4: { cellWidth: 32 },
      5: { cellWidth: 20 },
      6: { cellWidth: 18 },
      7: { cellWidth: 26, fontStyle: 'italic' },
    },
    didDrawPage: () => {
      const pageStr = `Page ${doc.getNumberOfPages()} • Delhi Private School Sharjah Smart Lost & Found Hub`;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(pageStr, 14, 287);
    },
  });

  doc.save(`DPS_LostAndFound_Report_${Date.now()}.pdf`);
};

export const generateClaimsReportPDF = (
  claims: ItemClaim[],
  reportTitle: string = 'Ownership Claims Report'
) => {
  const doc = new jsPDF();
  const primaryGreen: [number, number, number] = [21, 128, 61];
  const darkGreen: [number, number, number] = [6, 78, 59];
  const lightBg: [number, number, number] = [240, 253, 244];

  doc.setFillColor(...primaryGreen);
  doc.rect(0, 0, 210, 32, 'F');

  drawDPSLogo(doc, 10, 6, 20);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('DELHI PRIVATE SCHOOL SHARJAH', 34, 14);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Smart Lost & Found Hub • Ownership Claim Verification Log', 34, 21);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 34, 27);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(reportTitle, 14, 42);

  const pending = claims.filter((c) => c.status === 'PENDING').length;
  const approved = claims.filter((c) => c.status === 'APPROVED').length;
  const rejected = claims.filter((c) => c.status === 'REJECTED').length;

  doc.setDrawColor(187, 247, 208);
  doc.setFillColor(...lightBg);
  doc.roundedRect(14, 48, 182, 16, 2, 2, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(21, 128, 61);
  doc.text(
    `Total Claims: ${claims.length}   |   Pending Review: ${pending}   |   Approved: ${approved}   |   Rejected: ${rejected}`,
    18,
    58
  );

  const tableData = claims.map((c, index) => [
    index + 1,
    c.itemName || c.itemId.slice(0, 8),
    c.studentName,
    c.studentEmail,
    c.distinguishingMarks || 'N/A',
    c.status,
    new Date(c.createdAt).toLocaleDateString(),
    c.reviewedBy ? c.reviewedBy.split('@')[0] : 'Pending',
  ]);

  autoTable(doc, {
    startY: 70,
    head: [['#', 'Item', 'Student', 'Email', 'Marks / Details', 'Status', 'Date', 'Reviewer']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: darkGreen,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 26, fontStyle: 'bold' },
      2: { cellWidth: 26 },
      3: { cellWidth: 35 },
      4: { cellWidth: 35 },
      5: { cellWidth: 18 },
      6: { cellWidth: 18 },
      7: { cellWidth: 16 },
    },
    didDrawPage: () => {
      const str = `Page ${doc.getNumberOfPages()} • DPS Sharjah Administrative Claims Record`;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(str, 14, 287);
    },
  });

  doc.save(`DPS_Claims_Report_${Date.now()}.pdf`);
};

export const generateAuditLogsReportPDF = (
  logs: AuditLog[],
  reportTitle: string = 'Security & Administrative Audit Log Report'
) => {
  const doc = new jsPDF();
  const primaryGreen: [number, number, number] = [21, 128, 61];
  const darkGreen: [number, number, number] = [6, 78, 59];
  const lightBg: [number, number, number] = [240, 253, 244];

  doc.setFillColor(...primaryGreen);
  doc.rect(0, 0, 210, 32, 'F');

  drawDPSLogo(doc, 10, 6, 20);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('DELHI PRIVATE SCHOOL SHARJAH', 34, 14);

  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text('Smart Lost & Found Hub • System Audit & Security Trail', 34, 21);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 34, 27);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(reportTitle, 14, 42);

  const totalLogs = logs.length;
  const successCount = logs.filter((l) => l.result === 'SUCCESS').length;
  const failureCount = logs.filter((l) => l.result === 'FAILURE').length;
  const adminCount = logs.filter((l) => l.role === 'ADMIN').length;

  doc.setDrawColor(187, 247, 208);
  doc.setFillColor(...lightBg);
  doc.roundedRect(14, 47, 182, 16, 2, 2, 'FD');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(21, 128, 61);
  doc.text('Audit Trail Summary Statistics:', 18, 53);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Total Events: ${totalLogs}   |   Successful: ${successCount}   |   Failed/Flagged: ${failureCount}   |   Admin Operations: ${adminCount}`,
    18,
    59
  );

  const tableData = logs.map((log, index) => [
    index + 1,
    new Date(log.timestamp).toLocaleString([], { hour12: true }),
    log.userEmail,
    log.role,
    log.action,
    log.result,
    (log.details || log.recordId || '-').slice(0, 50),
  ]);

  autoTable(doc, {
    startY: 68,
    head: [['#', 'Timestamp', 'User Email', 'Role', 'Action', 'Outcome', 'Event Details']],
    body: tableData,
    theme: 'grid',
    headStyles: {
      fillColor: darkGreen,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: {
      fontSize: 7.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 28 },
      2: { cellWidth: 38 },
      3: { cellWidth: 18 },
      4: { cellWidth: 26, fontStyle: 'bold' },
      5: { cellWidth: 18 },
      6: { cellWidth: 46 },
    },
    didDrawPage: () => {
      const pageStr = `Page ${doc.getNumberOfPages()} • DPS Sharjah Administrative Security Records`;
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(pageStr, 14, 287);
    },
  });

  doc.save(`DPS_AuditLogs_Report_${Date.now()}.pdf`);
};
