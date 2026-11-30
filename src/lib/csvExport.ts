import { LostFoundItem } from '../types';

/**
 * Exports an array of LostFoundItem records into a formatted CSV file
 * and triggers immediate browser download.
 */
export const exportItemsToCSV = (items: LostFoundItem[], filenamePrefix = 'DPS_Sharjah_Inventory'): void => {
  if (!items || items.length === 0) {
    throw new Error('No items to export.');
  }

  const headers = [
    'Document ID',
    'Barcode QR ID',
    'Item Name',
    'Type',
    'Status',
    'Category',
    'Campus Location',
    'Incident Date',
    'Reported By Email',
    'Reported By Role',
    'Created At',
    'Updated At',
    'Description',
  ];

  // Helper to escape CSV cell content
  const escapeCell = (val: unknown): string => {
    if (val === null || val === undefined) return '""';
    const str = String(val).replace(/"/g, '""');
    return `"${str}"`;
  };

  const rows = items.map((item) => [
    escapeCell(item.id),
    escapeCell(item.qrCodeId),
    escapeCell(item.name),
    escapeCell(item.type),
    escapeCell(item.status),
    escapeCell(item.category),
    escapeCell(item.location),
    escapeCell(item.date),
    escapeCell(item.reportedByEmail),
    escapeCell(item.reportedByRole),
    escapeCell(item.createdAt),
    escapeCell(item.updatedAt || item.createdAt),
    escapeCell(item.description),
  ]);

  const csvContent = [headers.join(','), ...rows.map((row) => row.join(','))].join('\r\n');

  // Include UTF-8 BOM (\uFEFF) for Excel compatibility
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  link.setAttribute('href', url);
  link.setAttribute('download', `${filenamePrefix}_${timestamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
