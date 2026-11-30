import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LostFoundItem } from '../../types';
import { 
  MapPin, 
  Calendar, 
  Tag, 
  QrCode, 
  User, 
  CheckCircle2, 
  Clock, 
  Trash2,
  HandMetal,
  Share2,
  Check,
  AlertCircle,
  Compass
} from 'lucide-react';
import { ClaimSubmitModal } from '../claims/ClaimSubmitModal';
import { CampusLocationMiniMap } from '../common/CampusLocationMiniMap';
import { motion, AnimatePresence } from 'motion/react';

interface ItemCardProps {
  item: LostFoundItem;
  onItemClick?: (item: LostFoundItem) => void;
  onDelete?: (itemId: string) => void;
  isScannedView?: boolean;
}

export const ItemCard: React.FC<ItemCardProps> = ({ 
  item, 
  onItemClick, 
  onDelete,
  isScannedView = false 
}) => {
  const { role, currentUser } = useAuth();
  const { success, info } = useToast();
  const [showClaimModal, setShowClaimModal] = useState<boolean>(false);
  const [showQRPreview, setShowQRPreview] = useState<boolean>(false);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [showLocationMap, setShowLocationMap] = useState<boolean>(isScannedView);

  const canDelete = role === 'ADMIN';

  // Web Share API handler for students to easily share lost item details via mobile apps or social platforms
  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();

    const isLost = item.type === 'LOST';
    const typeLabel = isLost ? '🔴 LOST ITEM' : '🟢 FOUND ITEM';
    const shareTitle = `[DPS Sharjah] ${typeLabel}: ${item.name}`;
    const shareText = `${typeLabel} REPORTED AT DPS SHARJAH:
• Item: ${item.name}
• Category: ${item.category}
• Campus Location: ${item.location}
• Date Reported: ${item.date}
• Status: ${item.status}
${item.description ? `• Details: "${item.description}"` : ''}

Please view or claim at DPS Sharjah Smart Lost & Found:`;

    const shareUrl = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        success('Shared Successfully', 'Lost item details opened in your sharing menu.');
      } catch (err: unknown) {
        if ((err as Error)?.name !== 'AbortError') {
          await copyToClipboard(shareTitle + '\n\n' + shareText + '\n' + shareUrl);
        }
      }
    } else {
      await copyToClipboard(shareTitle + '\n\n' + shareText + '\n' + shareUrl);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
      success('Copied to Clipboard', 'Lost item details copied! Ready to paste into WhatsApp, Teams, or social media.');
    } catch {
      info('Item Share Info', text);
    }
  };

  // Color-coded status badge: Yellow for Pending, Green for Available/Found, Blue for Claimed, Gray for Returned
  const renderStatusBadge = () => {
    switch (item.status) {
      case 'PENDING':
        // High-visibility Yellow for Pending
        return (
          <span 
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-400 text-amber-950 border border-amber-300 shadow-md shadow-amber-400/20 ring-1 ring-amber-500/30"
            title="A claim has been submitted and is pending administrative review"
          >
            <Clock className="w-3 h-3 text-amber-950 animate-spin" style={{ animationDuration: '6s' }} />
            <span>Pending</span>
          </span>
        );
      case 'AVAILABLE':
        return item.type === 'FOUND' ? (
          // Green for Found Available
          <span 
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/90 text-white shadow-xs"
            title="Item is safely stored and available to be claimed"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span>Available</span>
          </span>
        ) : (
          // Red-tinted for Still Missing
          <span 
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-700/80 text-white shadow-xs"
            title="Item is currently still missing on campus"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            <span>Still Missing</span>
          </span>
        );
      case 'CLAIMED':
        return (
          <span 
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-600 text-white shadow-xs"
            title="Claim has been verified by administration"
          >
            <CheckCircle2 className="w-3 h-3 text-white" />
            <span>Claimed</span>
          </span>
        );
      case 'RETURNED':
        return (
          <span 
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-700 text-white shadow-xs"
            title="Handed over to verified owner"
          >
            <span>Handed Over</span>
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <motion.div 
        whileHover={{ y: -4, transition: { duration: 0.2 } }}
        className="bg-white dark:bg-slate-900 border border-emerald-100/80 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:shadow-emerald-950/5 transition-all flex flex-col group"
      >
        {/* Media banner: photo or sketch */}
        <div className="relative h-44 sm:h-48 w-full bg-slate-100 dark:bg-slate-800/60 overflow-hidden flex items-center justify-center">
          {item.imageUri ? (
            <img
              src={item.imageUri}
              alt={item.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          ) : item.sketchUri ? (
            <div className="w-full h-full bg-emerald-50/40 dark:bg-slate-800 flex flex-col items-center justify-center p-2">
              <img
                src={item.sketchUri}
                alt="Item sketch drawing"
                className="max-h-36 object-contain"
              />
              <span className="text-[10px] font-mono text-slate-400 mt-1">Item Sketch Drawing</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 dark:text-slate-500">
              <Tag className="w-10 h-10 mb-1 opacity-50 text-emerald-600/40" />
              <span className="text-xs font-medium">No Image Provided</span>
            </div>
          )}

          {/* Color-Coded Status Badges: Red for Lost, Green for Found, Yellow for Pending */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 z-10">
            {/* Primary Type Badge: Red for LOST, Green for FOUND */}
            <span
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black tracking-wide shadow-md ${
                item.type === 'LOST'
                  ? 'bg-rose-600 text-white ring-2 ring-white/20'
                  : 'bg-emerald-600 text-white ring-2 ring-white/20'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
              {item.type}
            </span>

            {/* Status Badge: Yellow for Pending, etc. */}
            {renderStatusBadge()}
          </div>

          {/* Top-Right Quick Actions: Share Button & QR Button */}
          <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
            {/* Quick Share Icon */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={handleShare}
              className="p-1.5 rounded-xl bg-black/50 hover:bg-black/70 text-white backdrop-blur-xs transition-colors cursor-pointer shadow-sm"
              title="Share item details"
            >
              {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            </motion.button>

            {/* QR preview button */}
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowQRPreview(true);
              }}
              className="p-1.5 rounded-xl bg-black/50 hover:bg-black/70 text-white backdrop-blur-xs transition-colors cursor-pointer shadow-sm"
              title="View QR Code"
            >
              <QrCode className="w-4 h-4" />
            </motion.button>
          </div>
        </div>

        {/* Content details */}
        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-2">
              <h3 
                onClick={() => onItemClick?.(item)}
                className="font-heading font-bold text-slate-900 dark:text-white text-base hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer line-clamp-1 transition-colors"
              >
                {item.name}
              </h3>
            </div>

            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
              {item.description}
            </p>

            <div className="mt-4 space-y-1.5 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80 pt-3">
              <div className="flex items-center gap-2">
                <Tag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate">{item.category}</span>
              </div>
              {/* Last Seen Location Indicator & Interactive Campus Map */}
              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowLocationMap(!showLocationMap);
                }}
                className={`flex items-center justify-between gap-2 p-1.5 -mx-1 rounded-xl transition-all cursor-pointer ${
                  showLocationMap
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
                title="Click to view Last Seen campus schematic indicator"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                    Last Seen: {item.location}
                  </span>
                </div>
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 shrink-0 flex items-center gap-1">
                  <Compass className="w-3 h-3" />
                  <span>{showLocationMap ? 'Hide Map' : 'Campus Map'}</span>
                </span>
              </div>

              {/* Visual Indicator / Map Component displaying general Last Seen location */}
              <AnimatePresence>
                {showLocationMap && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden pt-1 pb-1"
                  >
                    <CampusLocationMiniMap
                      location={item.location}
                      itemType={item.type}
                      itemName={item.name}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
              <div className="flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Date: {item.date}</span>
              </div>
            </div>
          </div>

          {/* Actions Bar */}
          <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate" title={item.qrCodeId}>
              {item.qrCodeId.slice(0, 14)}...
            </span>

            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              {/* Share button using Web Share API */}
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer shadow-2xs"
                title="Share via WhatsApp, Teams, or social platforms"
              >
                {isCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>Share</span>
                  </>
                )}
              </motion.button>

              {/* Claim button: visible for FOUND and AVAILABLE items to students/teachers */}
              {item.type === 'FOUND' && item.status === 'AVAILABLE' && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => setShowClaimModal(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-xs cursor-pointer"
                >
                  <HandMetal className="w-3.5 h-3.5" />
                  Claim
                </motion.button>
              )}

              {/* Admin delete */}
              {canDelete && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Are you sure you want to permanently delete "${item.name}" from lost & found records?`)) {
                      onDelete?.(item.id);
                    }
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  title="Admin: Delete record"
                >
                  <Trash2 className="w-4 h-4" />
                </motion.button>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Claim Submission Modal */}
      {showClaimModal && (
        <ClaimSubmitModal
          item={item}
          isOpen={showClaimModal}
          onClose={() => setShowClaimModal(false)}
        />
      )}

      {/* QR Code Quick Dialog */}
      {showQRPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-slate-800 rounded-3xl p-6 max-w-xs w-full text-center shadow-2xl"
          >
            <h4 className="font-heading font-bold text-slate-900 dark:text-white text-base">
              Item QR Identifier
            </h4>
            <p className="text-xs text-slate-500 mt-1 mb-4 truncate">{item.name}</p>

            <div className="bg-white p-4 rounded-2xl border border-emerald-100 inline-block shadow-inner">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(item.qrCodeId)}`}
                alt="QR Identifier"
                className="w-40 h-40 mx-auto"
              />
            </div>

            <p className="font-mono text-xs font-bold text-emerald-800 dark:text-emerald-300 mt-3">
              {item.qrCodeId}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Affix this QR code to the physical item at Main Reception.
            </p>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setShowQRPreview(false)}
              className="mt-5 w-full py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Close
            </motion.button>
          </motion.div>
        </div>
      )}
    </>
  );
};
