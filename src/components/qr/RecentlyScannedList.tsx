import React from 'react';
import { LostFoundItem } from '../../types';
import { useToast } from '../../context/ToastContext';
import { 
  History, 
  Trash2, 
  ChevronRight, 
  Package, 
  MapPin, 
  Clock, 
  Tag, 
  ExternalLink,
  FileSpreadsheet,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export interface ScannedItemRecord extends LostFoundItem {
  scannedAt: number;
}

interface RecentlyScannedListProps {
  recentItems: ScannedItemRecord[];
  onSelectItem: (item: LostFoundItem) => void;
  onClearHistory: () => void;
}

export const RecentlyScannedList: React.FC<RecentlyScannedListProps> = ({
  recentItems,
  onSelectItem,
  onClearHistory,
}) => {
  const { success, error } = useToast();

  // Export scanned items history to CSV file for personal student records
  const handleExportCSV = () => {
    if (recentItems.length === 0) return;

    try {
      const headers = [
        'Item ID',
        'Item Name',
        'Type (LOST/FOUND)',
        'Category',
        'Last Seen Location',
        'Current Status',
        'DPS QR / Barcode ID',
        'Date Reported',
        'Scan Timestamp',
        'Description'
      ];

      const escapeCSV = (value: string | number | undefined | null) => {
        if (value === undefined || value === null) return '""';
        const str = String(value).replace(/"/g, '""');
        return `"${str}"`;
      };

      const rows = recentItems.map((item) => [
        escapeCSV(item.id),
        escapeCSV(item.name),
        escapeCSV(item.type),
        escapeCSV(item.category),
        escapeCSV(item.location),
        escapeCSV(item.status),
        escapeCSV(item.qrCodeId),
        escapeCSV(item.date),
        escapeCSV(new Date(item.scannedAt).toLocaleString()),
        escapeCSV(item.description)
      ]);

      const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `DPS_Sharjah_Scanned_Items_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      success('CSV Exported', `Downloaded history of ${recentItems.length} scanned items.`);
    } catch (err: unknown) {
      error('Export Failed', (err as Error)?.message || 'Could not export CSV file.');
    }
  };

  if (recentItems.length === 0) {
    return (
      <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-6 text-center space-y-2">
        <div className="inline-flex p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
          <History className="w-5 h-5" />
        </div>
        <h4 className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300">
          No Recently Scanned Items
        </h4>
        <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
          Scan any DPS barcode label above using your camera or image upload to quickly inspect items and track session history.
        </p>
      </div>
    );
  }

  // Format relative time helper
  const getRelativeTime = (timestamp: number) => {
    const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
    if (diffSeconds < 60) return 'Just now';
    const mins = Math.floor(diffSeconds / 60);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    return `${hours}h ago`;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
            <History className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-heading flex items-center gap-1.5">
              <span>Recently Scanned Items</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                {recentItems.length} of 5
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              Quick access shortcuts for barcodes scanned during this session
            </p>
          </div>
        </div>

        {/* Action Buttons: Export CSV & Clear */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/80 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer shadow-2xs"
            title="Export scanned items history to a CSV file for personal records"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export CSV</span>
          </motion.button>

          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 px-2.5 py-1.5 rounded-xl transition-colors cursor-pointer"
            title="Clear recent scans history"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* List of up to 5 items */}
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {recentItems.map((item, index) => (
            <motion.div
              key={`${item.id}-${item.scannedAt}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2, delay: index * 0.04 }}
              onClick={() => onSelectItem(item)}
              className="group flex items-center justify-between p-3 rounded-2xl border border-slate-100 dark:border-slate-800/80 hover:border-emerald-300 dark:hover:border-emerald-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-emerald-50/30 dark:hover:bg-emerald-950/20 transition-all cursor-pointer shadow-2xs"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                {/* Image / Icon */}
                {item.imageUri ? (
                  <img
                    src={item.imageUri}
                    alt={item.name}
                    className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0 text-emerald-600">
                    <Package className="w-5 h-5" />
                  </div>
                )}

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className={`px-1.5 py-0.2 rounded-md text-[9px] font-bold ${
                      item.type === 'LOST' 
                        ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300' 
                        : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                    }`}>
                      {item.type}
                    </span>
                    <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                      {item.name}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5 truncate">
                    <span>{item.category}</span>
                    <span>•</span>
                    <span className="truncate">{item.location}</span>
                  </div>
                </div>
              </div>

              {/* Status and Timestamp */}
              <div className="flex items-center gap-2 shrink-0 pl-2">
                <div className="text-right hidden sm:block">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-block ${
                    item.status === 'AVAILABLE'
                      ? 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300'
                      : item.status === 'PENDING'
                      ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      : item.status === 'CLAIMED'
                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                      : 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300'
                  }`}>
                    {item.status}
                  </span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">
                    {getRelativeTime(item.scannedAt)}
                  </span>
                </div>

                <div className="p-1.5 rounded-xl bg-white dark:bg-slate-800 text-slate-400 group-hover:text-emerald-600 transition-colors shadow-2xs">
                  <ChevronRight className="w-4 h-4" />
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
