import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import jsPDF from 'jspdf';
import { LostFoundItem } from '../../types';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { writeBatch, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { logAuditEvent } from '../../lib/audit';
import { 
  X, 
  Download, 
  Printer, 
  QrCode, 
  Tag, 
  CheckCircle2, 
  AlertCircle, 
  CheckSquare, 
  Square, 
  Search, 
  Loader2, 
  Layers, 
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BulkQRGeneratorModalProps {
  items: LostFoundItem[];
  isOpen: boolean;
  onClose: () => void;
  onItemsUpdated?: () => void;
}

interface ItemWithHighResQR extends LostFoundItem {
  highResQRDataUrl?: string;
}

export const BulkQRGeneratorModal: React.FC<BulkQRGeneratorModalProps> = ({
  items,
  isOpen,
  onClose,
  onItemsUpdated,
}) => {
  const { currentUser } = useAuth();
  const { success, error, info } = useToast();

  // Mode: unlabelled found items vs all found items
  const [filterUnlabelledOnly, setFilterUnlabelledOnly] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [itemsWithQR, setItemsWithQR] = useState<ItemWithHighResQR[]>([]);
  const [isGeneratingCodes, setIsGeneratingCodes] = useState<boolean>(false);
  const [isDownloadingPDF, setIsDownloadingPDF] = useState<boolean>(false);
  const [isMarkingLabelled, setIsMarkingLabelled] = useState<boolean>(false);

  // All found items
  const allFoundItems = items.filter((i) => i.type === 'FOUND');
  
  // Unlabelled found items (not yet associated with a physical label)
  const unlabelledFoundItems = allFoundItems.filter((i) => !i.hasPhysicalLabel);

  // Active candidate list based on toggle
  const candidateItems = filterUnlabelledOnly ? unlabelledFoundItems : allFoundItems;

  // Filtered by search query
  const filteredCandidates = candidateItems.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    );
  });

  // Automatically select all candidate items when candidate list changes
  useEffect(() => {
    setSelectedIds(new Set(filteredCandidates.map((i) => i.id)));
  }, [filterUnlabelledOnly, items.length]);

  // Generate high-resolution QR codes (width 600px for print sharpness)
  useEffect(() => {
    let isCancelled = false;

    const generateHighResCodes = async () => {
      if (filteredCandidates.length === 0) {
        setItemsWithQR([]);
        return;
      }

      setIsGeneratingCodes(true);
      try {
        const generated = await Promise.all(
          filteredCandidates.map(async (item) => {
            try {
              // High resolution QR encoding unique Firestore Document ID
              const qrDataUrl = await QRCode.toDataURL(item.id, {
                width: 600,
                margin: 1,
                errorCorrectionLevel: 'H', // High error correction for printed sticker labels
                color: {
                  dark: '#0f172a',
                  light: '#ffffff',
                },
              });
              return { ...item, highResQRDataUrl: qrDataUrl };
            } catch {
              return { ...item };
            }
          })
        );

        if (!isCancelled) {
          setItemsWithQR(generated);
        }
      } catch (err) {
        console.warn('QR code generation notice:', err);
      } finally {
        if (!isCancelled) {
          setIsGeneratingCodes(false);
        }
      }
    };

    generateHighResCodes();

    return () => {
      isCancelled = true;
    };
  }, [filterUnlabelledOnly, searchQuery, items]);

  if (!isOpen) return null;

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    setSelectedIds(new Set(filteredCandidates.map((i) => i.id)));
  };

  const handleDeselectAll = () => {
    setSelectedIds(new Set());
  };

  const selectedItemsToExport = itemsWithQR.filter((i) => selectedIds.has(i.id));

  // Generate and Download single combined PDF containing all printable labels
  const handleDownloadSinglePDF = async (autoMarkLabelled = false) => {
    if (selectedItemsToExport.length === 0) {
      error('Selection Required', 'Please select at least one found item to generate printable QR labels.');
      return;
    }

    setIsDownloadingPDF(true);

    try {
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      // Layout: 2 columns x 4 rows = 8 sticker labels per A4 page
      const cols = 2;
      const rows = 4;
      const marginX = 12;
      const marginY = 14;
      const gapX = 4;
      const gapY = 4;

      const labelWidth = (pageWidth - marginX * 2 - gapX * (cols - 1)) / cols; // ~91 mm
      const labelHeight = (pageHeight - marginY * 2 - gapY * (rows - 1)) / rows; // ~63 mm

      for (let i = 0; i < selectedItemsToExport.length; i++) {
        const item = selectedItemsToExport[i];

        if (i > 0 && i % (cols * rows) === 0) {
          pdf.addPage();
        }

        const slotIndex = i % (cols * rows);
        const col = slotIndex % cols;
        const row = Math.floor(slotIndex / cols);

        const x = marginX + col * (labelWidth + gapX);
        const y = marginY + row * (labelHeight + gapY);

        // Label Container border
        pdf.setDrawColor(215, 225, 235);
        pdf.setFillColor(255, 255, 255);
        pdf.roundedRect(x, y, labelWidth, labelHeight, 2.5, 2.5, 'FD');

        // DPS School Green Header Stripe
        pdf.setFillColor(5, 150, 105); // #059669
        pdf.rect(x, y, labelWidth, 8, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(7.5);
        pdf.setTextColor(255, 255, 255);
        pdf.text('DELHI PRIVATE SCHOOL SHARJAH', x + labelWidth / 2, y + 4.5, { align: 'center' });
        pdf.setFontSize(5);
        pdf.text('LOST & FOUND HUB • OFFICIAL ASSET TAG', x + labelWidth / 2, y + 7, { align: 'center' });

        // High-resolution QR code
        if (item.highResQRDataUrl) {
          const qrSize = 30;
          pdf.addImage(item.highResQRDataUrl, 'PNG', x + 3.5, y + 10.5, qrSize, qrSize);
        }

        // Details next to QR code
        const textX = x + 36;
        pdf.setTextColor(15, 23, 42); // slate-900
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8.5);
        const title = item.name.length > 22 ? item.name.substring(0, 20) + '...' : item.name;
        pdf.text(title, textX, y + 14);

        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(6.5);
        pdf.setTextColor(71, 85, 105);
        pdf.text(`Cat: ${item.category}`, textX, y + 19);
        pdf.text(`Found at: ${item.location}`, textX, y + 23);
        pdf.text(`Date: ${item.date}`, textX, y + 27);
        pdf.text(`Type: FOUND ASSET`, textX, y + 31);

        // Unique Firestore Document ID Badge Box
        pdf.setFillColor(241, 245, 249);
        pdf.rect(x + 3.5, y + 42, labelWidth - 7, 8, 'F');
        pdf.setFont('courier', 'bold');
        pdf.setFontSize(6);
        pdf.setTextColor(15, 23, 42);
        pdf.text(`DOC ID: ${item.id}`, x + 5, y + 46.5);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(5);
        pdf.setTextColor(100, 116, 139);
        pdf.text(`QR BARCODE: ${item.qrCodeId}`, x + 5, y + 49);

        // Footer instructions
        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(5);
        pdf.setTextColor(100, 116, 139);
        pdf.text('Scan with camera or handover to DPS Sharjah Hub Reception', x + labelWidth / 2, y + 54.5, { align: 'center' });
      }

      pdf.save(`DPS_Sharjah_Found_Labels_Bulk_${Date.now()}.pdf`);
      success(
        'Bulk Labels PDF Downloaded',
        `Successfully generated high-resolution PDF with ${selectedItemsToExport.length} labels.`
      );

      // Auto mark items as physically labelled if requested
      if (autoMarkLabelled) {
        await handleMarkAsLabelled();
      }
    } catch (err: unknown) {
      console.error('PDF bulk export error:', err);
      error('Failed to generate PDF', (err as Error)?.message || 'PDF generator error.');
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  // Mark all selected items as physically labelled in Firestore
  const handleMarkAsLabelled = async () => {
    if (selectedItemsToExport.length === 0 || !currentUser) return;

    setIsMarkingLabelled(true);
    try {
      const batch = writeBatch(db);
      const nowIso = new Date().toISOString();

      selectedItemsToExport.forEach((item) => {
        const itemRef = doc(db, 'items', item.id);
        batch.update(itemRef, {
          hasPhysicalLabel: true,
          labelPrintedAt: nowIso,
          updatedAt: nowIso,
        });
      });

      await batch.commit();

      await logAuditEvent(
        currentUser.uid,
        currentUser.email || 'admin@msdpssharjah.com',
        'ADMIN',
        'ITEM_UPDATED',
        'SUCCESS',
        undefined,
        `Generated and associated physical QR labels for ${selectedItemsToExport.length} found items.`
      );

      success(
        'Associated with Physical Labels',
        `Updated ${selectedItemsToExport.length} found items as physically labelled in database.`
      );

      if (onItemsUpdated) {
        onItemsUpdated();
      }
    } catch (err: unknown) {
      console.error('Label status update error:', err);
      error('Update Failed', (err as Error)?.message || 'Database error occurred.');
    } finally {
      setIsMarkingLabelled(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.96 }}
        className="relative w-full max-w-4xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4 my-6 max-h-[92vh] flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
                <span>Bulk QR Generator for Found Items</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                  {unlabelledFoundItems.length} Unlabelled
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate high-resolution printable QR labels for items marked as 'Found' awaiting physical tagging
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

        {/* Toolbar & Filter Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shrink-0">
          
          <div className="flex items-center gap-2 flex-wrap">
            {/* Filter Mode Toggle */}
            <div className="flex items-center bg-white dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setFilterUnlabelledOnly(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  filterUnlabelledOnly
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                Unlabelled Found ({unlabelledFoundItems.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterUnlabelledOnly(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  !filterUnlabelledOnly
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                }`}
              >
                All Found ({allFoundItems.length})
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search found items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white w-44 sm:w-52 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>
          </div>

          {/* Selection Controls */}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
            >
              Select All ({filteredCandidates.length})
            </button>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <button
              type="button"
              onClick={handleDeselectAll}
              className="text-xs text-slate-500 hover:underline cursor-pointer"
            >
              Deselect All
            </button>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 ml-1">
              {selectedIds.size} Selected
            </span>
          </div>

        </div>

        {/* Labels Preview Grid (Scrollable) */}
        <div className="overflow-y-auto flex-1 p-1 space-y-3">
          {isGeneratingCodes ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs space-y-2">
              <Loader2 className="w-7 h-7 text-emerald-600 animate-spin" />
              <span>Rendering high-resolution vector QR codes...</span>
            </div>
          ) : filteredCandidates.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
              <span className="font-bold text-slate-700 dark:text-slate-300">
                All Found Items are Labelled!
              </span>
              <p className="text-[11px] text-slate-400 max-w-xs text-center">
                There are currently no items marked as 'Found' without a physical label. You can toggle "All Found" above to reprint existing labels.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {itemsWithQR.map((item) => {
                const isSelected = selectedIds.has(item.id);

                return (
                  <div
                    key={item.id}
                    onClick={() => toggleSelect(item.id)}
                    className={`relative p-4 rounded-2xl border transition-all cursor-pointer select-none ${
                      isSelected
                        ? 'bg-white dark:bg-slate-800/90 border-emerald-500 ring-2 ring-emerald-500/20 shadow-md'
                        : 'bg-slate-50/70 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    {/* Checkbox */}
                    <div className="absolute top-3 right-3">
                      {isSelected ? (
                        <CheckSquare className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400" />
                      )}
                    </div>

                    {/* Card Content */}
                    <div className="flex items-start gap-3.5">
                      {/* High-res QR Thumbnail */}
                      <div className="p-1 rounded-xl bg-white border border-slate-200 shrink-0 shadow-xs">
                        {item.highResQRDataUrl ? (
                          <img
                            src={item.highResQRDataUrl}
                            alt="QR Label"
                            className="w-20 h-20 object-contain"
                          />
                        ) : (
                          <div className="w-20 h-20 bg-slate-100 flex items-center justify-center">
                            <QrCode className="w-6 h-6 text-slate-400 animate-pulse" />
                          </div>
                        )}
                      </div>

                      {/* Item Details */}
                      <div className="min-w-0 pr-6 space-y-1">
                        <div className="flex items-center gap-1.5">
                          <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">
                            DPS Found Asset
                          </span>
                          {item.hasPhysicalLabel ? (
                            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-blue-100 text-blue-800">
                              Already Labelled
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold bg-amber-100 text-amber-800">
                              Awaiting Label
                            </span>
                          )}
                        </div>

                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {item.name}
                        </h4>

                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.category} • {item.location}
                        </p>

                        <div className="pt-1">
                          <span className="font-mono text-[10px] bg-slate-100 dark:bg-slate-700/60 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-300 block truncate" title={item.id}>
                            ID: {item.id}
                          </span>
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Modal Action Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <p className="text-xs text-slate-500">
            Prints standard peel-and-stick labels with DPS Sharjah official header and unique Firestore IDs.
          </p>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end flex-wrap">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Close
            </button>

            {/* Mark as Labelled manually */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              disabled={isMarkingLabelled || selectedItemsToExport.length === 0}
              onClick={handleMarkAsLabelled}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
              title="Mark selected items as physically labelled without downloading PDF"
            >
              {isMarkingLabelled ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <>
                  <Tag className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Mark as Labelled ({selectedItemsToExport.length})</span>
                </>
              )}
            </motion.button>

            {/* Download PDF & Mark as Labelled */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              disabled={isDownloadingPDF || selectedItemsToExport.length === 0}
              onClick={() => handleDownloadSinglePDF(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 transition-all shadow-md shadow-emerald-600/20 cursor-pointer disabled:opacity-50"
            >
              {isDownloadingPDF ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generating Single PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF & Mark Labelled ({selectedItemsToExport.length})</span>
                </>
              )}
            </motion.button>
          </div>
        </div>

      </motion.div>
    </div>
  );
};
