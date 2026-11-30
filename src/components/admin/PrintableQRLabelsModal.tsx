import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import jsPDF from 'jspdf';
import { LostFoundItem } from '../../types';
import { useToast } from '../../context/ToastContext';
import { 
  X, 
  Printer, 
  Download, 
  QrCode as QrCodeIcon, 
  CheckSquare, 
  Square, 
  Search, 
  FileText, 
  Layers,
  Sparkles
} from 'lucide-react';
import { motion } from 'motion/react';

interface PrintableQRLabelsModalProps {
  items: LostFoundItem[];
  preSelectedIds?: string[];
  onClose: () => void;
}

interface ItemWithQR extends LostFoundItem {
  qrDataUrl?: string;
}

export const PrintableQRLabelsModal: React.FC<PrintableQRLabelsModalProps> = ({
  items,
  preSelectedIds = [],
  onClose,
}) => {
  const { success, error } = useToast();

  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(preSelectedIds.length > 0 ? preSelectedIds : items.slice(0, 8).map((i) => i.id))
  );
  const [filterQuery, setFilterQuery] = useState('');
  const [itemsWithQR, setItemsWithQR] = useState<ItemWithQR[]>([]);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [filterNewOnly, setFilterNewOnly] = useState(false);

  // Generate QR codes for all items linked directly to their unique Firestore Document IDs
  useEffect(() => {
    let isMounted = true;

    const generateQRs = async () => {
      const results: ItemWithQR[] = await Promise.all(
        items.map(async (item) => {
          try {
            // Encode the unique Firestore Document ID so scanner locates it immediately
            const qrData = item.id;
            const url = await QRCode.toDataURL(qrData, {
              width: 300,
              margin: 1,
              color: {
                dark: '#0f172a',
                light: '#ffffff',
              },
            });
            return { ...item, qrDataUrl: url };
          } catch (e) {
            return { ...item };
          }
        })
      );

      if (isMounted) {
        setItemsWithQR(results);
      }
    };

    generateQRs();

    return () => {
      isMounted = false;
    };
  }, [items]);

  // Filter items
  const filteredItems = itemsWithQR.filter((item) => {
    if (filterNewOnly && item.status !== 'AVAILABLE') return false;
    if (!filterQuery.trim()) return true;
    const q = filterQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    );
  });

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    setSelectedIds(new Set(filteredItems.map((i) => i.id)));
  };

  const deselectAll = () => {
    setSelectedIds(new Set());
  };

  const selectedItemsToPrint = itemsWithQR.filter((i) => selectedIds.has(i.id));

  // Export printable multi-label PDF (2x4 sheet on A4 paper)
  const handleDownloadPDF = async () => {
    if (selectedItemsToPrint.length === 0) {
      error('Selection Required', 'Please select at least one item to generate printable labels.');
      return;
    }

    setIsGeneratingPDF(true);

    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      // Grid specifications (2 columns x 4 rows per A4 page)
      const cols = 2;
      const rows = 4;
      const labelWidth = (pageWidth - 25) / cols; // ~92.5 mm
      const labelHeight = (pageHeight - 30) / rows; // ~66 mm
      const startX = 12.5;
      const startY = 15;

      let currentItemIndex = 0;

      while (currentItemIndex < selectedItemsToPrint.length) {
        if (currentItemIndex > 0 && currentItemIndex % (cols * rows) === 0) {
          pdf.addPage();
        }

        const slotIndex = currentItemIndex % (cols * rows);
        const col = slotIndex % cols;
        const row = Math.floor(slotIndex / cols);

        const x = startX + col * (labelWidth + 3);
        const y = startY + row * (labelHeight + 3);

        const item = selectedItemsToPrint[currentItemIndex];

        // Label outer border
        pdf.setDrawColor(200, 210, 220);
        pdf.setFillColor(255, 255, 255);
        pdf.roundedRect(x, y, labelWidth, labelHeight, 3, 3, 'FD');

        // Top Header banner
        pdf.setFillColor(5, 150, 105); // DPS emerald green
        pdf.rect(x, y, labelWidth, 8, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.5);
        pdf.setTextColor(255, 255, 255);
        pdf.text('DELHI PRIVATE SCHOOL SHARJAH', x + labelWidth / 2, y + 4.5, { align: 'center' });
        pdf.setFontSize(5.5);
        pdf.text('SMART LOST & FOUND HUB - ASSET LABEL', x + labelWidth / 2, y + 7, { align: 'center' });

        // Insert QR Code image
        if (item.qrDataUrl) {
          const qrSize = 30;
          pdf.addImage(item.qrDataUrl, 'PNG', x + 3, y + 11, qrSize, qrSize);
        }

        // Details text (right side of QR code)
        const textX = x + 36;
        pdf.setTextColor(15, 23, 42); // slate-900
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.5);
        const truncatedTitle = item.name.length > 22 ? item.name.substring(0, 20) + '...' : item.name;
        pdf.text(truncatedTitle, textX, y + 14);

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7);
        pdf.setTextColor(71, 85, 105);
        pdf.text(`Cat: ${item.category}`, textX, y + 19);
        pdf.text(`Loc: ${item.location}`, textX, y + 23);
        pdf.text(`Date: ${item.date}`, textX, y + 27);
        pdf.text(`Type: ${item.type}`, textX, y + 31);

        // Unique Firestore Document ID Box
        pdf.setFillColor(241, 245, 249);
        pdf.rect(x + 3, y + 43, labelWidth - 6, 8, 'F');
        pdf.setFont('courier', 'bold');
        pdf.setFontSize(6.5);
        pdf.setTextColor(15, 23, 42);
        pdf.text(`DOC ID: ${item.id}`, x + 5, y + 47.5);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(5.5);
        pdf.setTextColor(100, 116, 139);
        pdf.text(`Bar: ${item.qrCodeId}`, x + 5, y + 50);

        // Footer instructions
        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(5.5);
        pdf.setTextColor(100, 116, 139);
        pdf.text('If found, scan with phone camera or handover to DPS Sharjah Reception', x + labelWidth / 2, y + 55, { align: 'center' });

        currentItemIndex++;
      }

      pdf.save(`DPS_Sharjah_QR_Labels_${Date.now()}.pdf`);
      success('PDF Labels Generated', `Downloaded printable sheet with ${selectedItemsToPrint.length} item labels.`);
    } catch (err: unknown) {
      console.error('PDF generation error:', err);
      error('Failed to generate PDF', (err as Error)?.message || 'PDF library error.');
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  // Direct Browser Print
  const handleDirectPrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto print:static print:p-0 print:bg-white print-modal-container">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="relative w-full max-w-4xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl shadow-2xl p-5 sm:p-6 space-y-5 my-6 max-h-[92vh] flex flex-col print:border-none print:shadow-none print:p-0 print:m-0 print:max-h-none print:w-full print:max-w-none print:bg-white"
      >
        {/* Modal Header (Hidden on print) */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 shrink-0 no-print print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <QrCodeIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                Printable QR Code Labels Generator
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official DPS Sharjah item tags linked directly to unique Firestore Document IDs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Control toolbar (Hidden on print) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shrink-0 no-print print:hidden">
          
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Filter items..."
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white w-48 sm:w-56 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => setFilterNewOnly(!filterNewOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                filterNewOnly
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
              }`}
            >
              New & Available Only
            </button>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={selectAll}
              className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
            >
              Select All ({filteredItems.length})
            </button>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <button
              type="button"
              onClick={deselectAll}
              className="text-xs text-slate-500 hover:underline cursor-pointer"
            >
              Deselect All
            </button>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 ml-1">
              {selectedIds.size} Selected
            </span>
          </div>

        </div>

        {/* Print-Only Sheet Header (Shown only during browser print) */}
        <div className="hidden print:block text-center border-b-2 border-slate-900 pb-3 mb-6">
          <h2 className="text-lg font-black uppercase tracking-wider text-slate-900">
            Delhi Private School Sharjah — Property & Found QR Labels
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Official 2x2 Sheet Layout (4 Labels per Page) • Smart Lost & Found Asset Management
          </p>
        </div>

        {/* Labels Preview Grid (Scrollable on screen, 2x2 Grid when printed) */}
        <div className="overflow-y-auto flex-1 p-1 space-y-3 print:overflow-visible print:p-0">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 qr-print-grid">
            {filteredItems.map((item) => {
              const isSelected = selectedIds.has(item.id);
              // When printing, only render selected items
              const printVisibilityClass = isSelected ? '' : 'print:hidden';

              return (
                <div
                  key={item.id}
                  onClick={() => toggleSelect(item.id)}
                  className={`relative p-4 rounded-2xl border transition-all cursor-pointer select-none qr-print-card print:border-2 print:border-dashed print:border-slate-800 print:rounded-2xl print:p-5 print:bg-white print:text-black print:break-inside-avoid ${printVisibilityClass} ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800/90 border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                      : 'bg-slate-50/70 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 opacity-60 hover:opacity-100'
                  }`}
                >
                  {/* Select Checkbox (Hidden when printing) */}
                  <div className="absolute top-3 right-3 no-print print:hidden">
                    {isSelected ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400" />
                    )}
                  </div>

                  {/* Label Card Mockup */}
                  <div className="flex items-start gap-4">
                    
                    {/* QR Code */}
                    <div className="p-1 rounded-xl bg-white border border-slate-200 shrink-0 shadow-xs print:border-none print:p-0">
                      {item.qrDataUrl ? (
                        <img
                          src={item.qrDataUrl}
                          alt="QR Label"
                          className="w-20 h-20 sm:w-24 sm:h-24 print:w-32 print:h-32 object-contain"
                        />
                      ) : (
                        <div className="w-20 h-20 bg-slate-100 flex items-center justify-center">
                          <QrCodeIcon className="w-6 h-6 text-slate-400 animate-pulse" />
                        </div>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="min-w-0 pr-6 space-y-1 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 uppercase tracking-wider print:bg-slate-200 print:text-black">
                          DPS Sharjah
                        </span>
                        <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-bold ${
                          item.type === 'LOST' 
                            ? 'bg-rose-100 text-rose-800 print:bg-slate-200 print:text-black' 
                            : 'bg-green-100 text-green-800 print:bg-slate-200 print:text-black'
                        }`}>
                          {item.type}
                        </span>
                      </div>

                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white print:text-black truncate">
                        {item.name}
                      </h4>

                      <p className="text-[11px] text-slate-500 dark:text-slate-400 print:text-slate-700">
                        {item.category} • {item.location}
                      </p>

                      <div className="pt-1 space-y-0.5">
                        <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-700/60 print:bg-slate-100 print:text-black px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300 block truncate">
                          ID: {item.id}
                        </span>
                        <span className="font-mono text-[9px] text-slate-400 print:text-slate-600 block truncate">
                          Barcode: {item.qrCodeId}
                        </span>
                      </div>

                      <p className="hidden print:block text-[9px] italic text-slate-600 pt-2 border-t border-slate-200 mt-2">
                        If found, scan with camera or handover to DPS Sharjah Reception.
                      </p>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Actions Footer (Hidden when printing) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 shrink-0 no-print print:hidden">
          <p className="text-xs text-slate-500">
            Generates 2x2 grid ready-to-print labels with DPS Sharjah asset headers.
          </p>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleDirectPrint}
              disabled={selectedItemsToPrint.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
              title="Print directly to connected printer in a 2x2 grid"
            >
              <Printer className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Print 2x2 Grid ({selectedItemsToPrint.length})</span>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleDownloadPDF}
              disabled={isGeneratingPDF || selectedItemsToPrint.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 transition-all shadow-md shadow-emerald-600/20 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              <span>{isGeneratingPDF ? 'Generating Sheet...' : `Download PDF Sheet (${selectedItemsToPrint.length})`}</span>
            </motion.button>
          </div>
        </div>

      </motion.div>
    </div>
  );
};
