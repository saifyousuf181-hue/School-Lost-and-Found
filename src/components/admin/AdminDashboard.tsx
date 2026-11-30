import React, { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, query, orderBy, limit, getDocs, writeBatch, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LostFoundItem, ItemClaim, AuditLog, ItemStatus } from '../../types';
import { ClaimReviewModal } from '../claims/ClaimReviewModal';
import { AuditLogs } from './AuditLogs';
import { AdminBroadcasts } from './AdminBroadcasts';
import { PrintableQRLabelsModal } from './PrintableQRLabelsModal';
import { BulkQRGeneratorModal } from './BulkQRGeneratorModal';
import { LossStatistics } from './LossStatistics';
import { AdminFeedbackReview } from './AdminFeedbackReview';
import { useAnnouncements } from '../../context/AnnouncementContext';
import { generateItemsReportPDF, generateClaimsReportPDF } from '../../lib/pdfExport';
import { exportItemsToCSV } from '../../lib/csvExport';
import { logAuditEvent } from '../../lib/audit';
import { 
  Users, 
  Package, 
  HelpCircle, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Download, 
  ShieldCheck, 
  Activity, 
  Database, 
  Search, 
  ExternalLink, 
  ChevronRight, 
  Radio, 
  QrCode, 
  FileSpreadsheet, 
  CheckSquare, 
  Square, 
  Layers, 
  Loader2,
  Filter,
  BarChart2,
  TrendingDown,
  Tag,
  MessageSquarePlus
} from 'lucide-react';
import { motion } from 'motion/react';

export const AdminDashboard: React.FC = () => {
  const { currentUser, role } = useAuth();
  const { success, error } = useToast();
  const { allAdminAnnouncements } = useAnnouncements();

  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [claims, setClaims] = useState<ItemClaim[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [userCount, setUserCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  // Claim review modal
  const [selectedClaimForReview, setSelectedClaimForReview] = useState<ItemClaim | null>(null);

  // Printable QR Labels Modal
  const [showQRLabelsModal, setShowQRLabelsModal] = useState<boolean>(false);

  // Bulk QR Generator for Found Items
  const [showBulkQRModal, setShowBulkQRModal] = useState<boolean>(false);

  // Multi-select & Bulk Status Update
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [bulkStatusTarget, setBulkStatusTarget] = useState<ItemStatus>('CLAIMED');
  const [isBulkUpdating, setIsBulkUpdating] = useState<boolean>(false);
  const [inventorySearchQuery, setInventorySearchQuery] = useState<string>('');
  const [inventoryStatusFilter, setInventoryStatusFilter] = useState<'ALL' | ItemStatus>('ALL');

  // Active admin sub-tab
  const [adminTab, setAdminTab] = useState<'claims' | 'items' | 'statistics' | 'broadcasts' | 'audit' | 'analytics' | 'feedback'>('claims');

  // Real-time listener for items
  useEffect(() => {
    const unsubItems = onSnapshot(collection(db, 'items'), (snap) => {
      const list: LostFoundItem[] = [];
      snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<LostFoundItem, 'id'>) }));
      setItems(list);
    });

    const claimsQuery = query(collection(db, 'claims'), orderBy('createdAt', 'desc'));
    const unsubClaims = onSnapshot(claimsQuery, (snap) => {
      const list: ItemClaim[] = [];
      snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<ItemClaim, 'id'>) }));
      setClaims(list);
    });

    const auditQuery = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(50));
    const unsubAudit = onSnapshot(auditQuery, (snap) => {
      const list: AuditLog[] = [];
      snap.forEach((d) => list.push({ id: d.id, ...(d.data() as Omit<AuditLog, 'id'>) }));
      setAuditLogs(list);
      setLoading(false);
    });

    // Count registered users
    getDocs(collection(db, 'users')).then((snap) => {
      setUserCount(snap.size);
    }).catch(() => {});

    return () => {
      unsubItems();
      unsubClaims();
      unsubAudit();
    };
  }, []);

  // Compute real metrics
  const totalLost = items.filter((i) => i.type === 'LOST').length;
  const totalFound = items.filter((i) => i.type === 'FOUND').length;
  const availableItems = items.filter((i) => i.status === 'AVAILABLE').length;
  const pendingClaims = claims.filter((c) => c.status === 'PENDING').length;
  const approvedClaims = claims.filter((c) => c.status === 'APPROVED').length;
  const rejectedClaims = claims.filter((c) => c.status === 'REJECTED').length;
  const claimedItems = items.filter((i) => i.status === 'CLAIMED').length;
  const returnedItems = items.filter((i) => i.status === 'RETURNED').length;
  const unlabelledFoundCount = items.filter((i) => i.type === 'FOUND' && !i.hasPhysicalLabel).length;

  const handleExportItemsReport = () => {
    generateItemsReportPDF(items, 'DPS Sharjah Complete Inventory Audit Report');
    success('Inventory Report Exported', `Generated PDF for ${items.length} records.`);
  };

  const handleExportClaimsReport = () => {
    generateClaimsReportPDF(claims, 'DPS Sharjah Official Ownership Claims Report');
    success('Claims Report Exported', `Generated PDF for ${claims.length} claims.`);
  };

  const handleExportCSV = () => {
    try {
      exportItemsToCSV(items);
      success('Inventory CSV Exported', `Downloaded spreadsheet containing ${items.length} item records.`);
    } catch (err: unknown) {
      error('Export Failed', (err as Error)?.message || 'Failed to export CSV file.');
    }
  };

  // Filtered items in inventory table
  const filteredInventoryItems = useMemo(() => {
    return items.filter((item) => {
      if (inventoryStatusFilter !== 'ALL' && item.status !== inventoryStatusFilter) {
        return false;
      }
      if (inventorySearchQuery.trim()) {
        const q = inventorySearchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.location.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          item.qrCodeId.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, inventoryStatusFilter, inventorySearchQuery]);

  const handleToggleSelectItem = (id: string) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleSelectAll = () => {
    if (selectedItemIds.size === filteredInventoryItems.length && filteredInventoryItems.length > 0) {
      setSelectedItemIds(new Set());
    } else {
      setSelectedItemIds(new Set(filteredInventoryItems.map((i) => i.id)));
    }
  };

  const handleBulkStatusUpdate = async () => {
    if (selectedItemIds.size === 0 || !currentUser) {
      error('No Items Selected', 'Select at least one item from the table to update status.');
      return;
    }

    setIsBulkUpdating(true);
    try {
      const batch = writeBatch(db);
      const nowIso = new Date().toISOString();

      selectedItemIds.forEach((id) => {
        const itemRef = doc(db, 'items', id);
        batch.update(itemRef, {
          status: bulkStatusTarget,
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
        `Admin bulk updated status to "${bulkStatusTarget}" on ${selectedItemIds.size} items.`
      );

      success(
        'Bulk Status Update Applied',
        `Successfully changed status of ${selectedItemIds.size} items to "${bulkStatusTarget}".`
      );
      setSelectedItemIds(new Set());
    } catch (err: unknown) {
      console.error('Bulk update error:', err);
      error('Bulk Update Failed', (err as Error)?.message || 'Database error occurred.');
    } finally {
      setIsBulkUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-4 gap-4">
        <motion.div whileHover={{ y: -2 }} className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Total Lost Items</span>
            <Package className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-2">
            {totalLost}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Reported missing on campus</span>
        </motion.div>

        <motion.div whileHover={{ y: -2 }} className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Total Found Items</span>
            <Package className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-2">
            {totalFound}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Deposited at Reception</span>
        </motion.div>

        <motion.div whileHover={{ y: -2 }} className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Pending Claims</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-2">
            {pendingClaims}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Awaiting admin verification</span>
        </motion.div>

        <motion.div whileHover={{ y: -2 }} className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Resolved / Claimed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-2">
            {approvedClaims}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Items restored to students</span>
        </motion.div>
      </div>

      {/* Second Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold">Available for Claims</span>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
            {availableItems}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold">Rejected Claims</span>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
            {rejectedClaims}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold">Total Handed Over</span>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
            {claimedItems + returnedItems}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <span className="text-xs text-slate-500 font-semibold">Registered Accounts</span>
          <p className="text-xl font-bold font-mono text-slate-900 dark:text-white mt-1">
            {userCount || 'Active'}
          </p>
        </div>
      </div>

      {/* Admin navigation tabs & Report Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-emerald-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setAdminTab('claims')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              adminTab === 'claims'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            Claims Queue ({pendingClaims} Pending)
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setAdminTab('items')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
              adminTab === 'items'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Inventory & Bulk Action ({items.length})</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setAdminTab('statistics')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
              adminTab === 'statistics'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>Loss Statistics (30d)</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setAdminTab('broadcasts')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
              adminTab === 'broadcasts'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Broadcasts & Alerts ({allAdminAnnouncements.length})</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setAdminTab('audit')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              adminTab === 'audit'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            Security Audit Trail
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setAdminTab('analytics')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              adminTab === 'analytics'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            Analytics & Distribution
          </motion.button>
        </div>

        {/* Global Action Export & QR Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Bulk QR Generator for Unlabelled Found Items */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setShowBulkQRModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-800 dark:text-amber-300 shadow-xs cursor-pointer"
            title="Bulk QR Generator: Generate & download printable high-res QR codes for all Found items awaiting physical labels"
          >
            <QrCode className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>Bulk QR Generator</span>
            {unlabelledFoundCount > 0 && (
              <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-amber-500 text-white leading-none">
                {unlabelledFoundCount}
              </span>
            )}
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setShowQRLabelsModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 shadow-xs cursor-pointer"
            title="Generate and download printable QR code labels for items"
          >
            <QrCode className="w-3.5 h-3.5 text-emerald-600" />
            <span>Print QR Labels</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 hover:bg-emerald-50/50 text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer"
            title="Export items registry to CSV spreadsheet"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>Export CSV</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleExportItemsReport}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 hover:bg-emerald-50/50 text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer"
            title="Export items audit report PDF"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600" />
            <span>PDF</span>
          </motion.button>
        </div>
      </div>

      {/* Tab: Broadcasts & Announcements */}
      {adminTab === 'broadcasts' && (
        <AdminBroadcasts userCount={userCount} />
      )}

      {/* Tab: Inventory & Multi-Action */}
      {adminTab === 'items' && (
        <div className="space-y-4">
          
          {/* Inventory Controls Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-4 shadow-xs">
            <div className="flex items-center gap-2 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter inventory by name, category, location, or document ID..."
                  value={inventorySearchQuery}
                  onChange={(e) => setInventorySearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />
              </div>

              <select
                value={inventoryStatusFilter}
                onChange={(e) => setInventoryStatusFilter(e.target.value as 'ALL' | ItemStatus)}
                className="px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="ALL">All Statuses</option>
                <option value="AVAILABLE">Available</option>
                <option value="PENDING">Pending Claim</option>
                <option value="CLAIMED">Claimed</option>
                <option value="RETURNED">Returned</option>
              </select>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => setShowBulkQRModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 text-amber-800 dark:text-amber-300 transition-colors shadow-xs cursor-pointer"
                title="Bulk generate printable labels for Found items not yet labelled"
              >
                <Tag className="w-3.5 h-3.5 text-amber-600" />
                <span>Bulk Found QR ({unlabelledFoundCount})</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => setShowQRLabelsModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 transition-colors shadow-xs cursor-pointer"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                <span>QR Labels ({selectedItemIds.size > 0 ? selectedItemIds.size : 'All'})</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 text-slate-700 dark:text-slate-200 transition-colors shadow-xs cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Export CSV</span>
              </motion.button>
            </div>
          </div>

          {/* Floating/Prominent Bulk Status Update Action Bar */}
          {selectedItemIds.size > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 text-white shadow-lg shadow-emerald-700/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-white/20">
                  <Layers className="w-4 h-4 text-white" />
                </span>
                <span className="text-xs font-bold">
                  {selectedItemIds.size} {selectedItemIds.size === 1 ? 'item selected' : 'items selected'} for bulk action
                </span>
              </div>

              <div className="flex items-center gap-2 flex-wrap justify-end">
                <div className="flex items-center gap-1.5 bg-white/10 p-1 rounded-xl">
                  <span className="text-[11px] font-medium pl-1 text-emerald-100">Set Status:</span>
                  <select
                    value={bulkStatusTarget}
                    onChange={(e) => setBulkStatusTarget(e.target.value as ItemStatus)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-white text-slate-900 border-none focus:outline-hidden"
                  >
                    <option value="CLAIMED">Claimed by Student</option>
                    <option value="RETURNED">Returned / Restored</option>
                    <option value="AVAILABLE">Available for Claims</option>
                    <option value="PENDING">Pending Verification</option>
                  </select>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  disabled={isBulkUpdating}
                  onClick={handleBulkStatusUpdate}
                  className="px-4 py-1.5 rounded-xl text-xs font-bold bg-white text-emerald-800 hover:bg-emerald-50 transition-colors shadow-xs cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                >
                  {isBulkUpdating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    'Apply Bulk Status'
                  )}
                </motion.button>

                <button
                  type="button"
                  onClick={() => setSelectedItemIds(new Set())}
                  className="px-2.5 py-1 rounded-lg text-xs text-emerald-100 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Clear Selection
                </button>
              </div>
            </motion.div>
          )}

          {/* Inventory Items Multi-Select Table */}
          <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-4 w-10">
                      <button
                        type="button"
                        onClick={handleToggleSelectAll}
                        className="cursor-pointer text-slate-400 hover:text-emerald-600"
                        title={selectedItemIds.size === filteredInventoryItems.length ? 'Deselect all' : 'Select all'}
                      >
                        {selectedItemIds.size === filteredInventoryItems.length && filteredInventoryItems.length > 0 ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </th>
                    <th className="p-4">Item & Document ID</th>
                    <th className="p-4">Type</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Category & Location</th>
                    <th className="p-4">Reported By</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {filteredInventoryItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-12 text-center text-slate-400 text-xs">
                        No inventory items found matching your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredInventoryItems.map((item) => {
                      const isSelected = selectedItemIds.has(item.id);

                      return (
                        <tr
                          key={item.id}
                          className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors ${
                            isSelected ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''
                          }`}
                        >
                          <td className="p-4">
                            <button
                              type="button"
                              onClick={() => handleToggleSelectItem(item.id)}
                              className="cursor-pointer text-slate-400 hover:text-emerald-600"
                            >
                              {isSelected ? (
                                <CheckSquare className="w-4 h-4 text-emerald-600" />
                              ) : (
                                <Square className="w-4 h-4" />
                              )}
                            </button>
                          </td>

                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              {item.imageUri ? (
                                <img
                                  src={item.imageUri}
                                  alt={item.name}
                                  className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                                  <Package className="w-5 h-5 text-slate-400" />
                                </div>
                              )}
                              <div className="min-w-0 max-w-xs">
                                <span className="font-bold text-slate-900 dark:text-white block truncate">
                                  {item.name}
                                </span>
                                <span className="font-mono text-[10px] text-slate-400 block truncate" title={`Firestore ID: ${item.id}`}>
                                  ID: {item.id}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td className="p-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              item.type === 'LOST' 
                                ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300' 
                                : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300'
                            }`}>
                              {item.type}
                            </span>
                          </td>

                          <td className="p-4">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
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
                          </td>

                          <td className="p-4">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 block truncate max-w-[160px]">
                              {item.category}
                            </span>
                            <span className="text-[11px] text-slate-400 block truncate max-w-[160px]">
                              {item.location}
                            </span>
                          </td>

                          <td className="p-4">
                            <span className="text-slate-700 dark:text-slate-300 block truncate max-w-[130px]">
                              {item.reportedByEmail.split('@')[0]}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {new Date(item.date).toLocaleDateString()}
                            </span>
                          </td>

                          <td className="p-4 text-right">
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              type="button"
                              onClick={() => {
                                setSelectedItemIds(new Set([item.id]));
                                setShowQRLabelsModal(true);
                              }}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-300 transition-colors inline-flex items-center gap-1 cursor-pointer"
                              title="Print QR code label for this item"
                            >
                              <QrCode className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Label</span>
                            </motion.button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* Tab: Claims Queue */}
      {adminTab === 'claims' && (
        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl shadow-xs overflow-hidden">
          <div className="p-4 border-b border-emerald-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="font-heading font-bold text-slate-900 dark:text-white text-sm">
              Student Ownership Verification Queue
            </h3>
            <span className="text-xs text-slate-500">
              Total {claims.length} claims on file
            </span>
          </div>

          {claims.length === 0 ? (
            <div className="p-12 text-center text-slate-500 text-xs">
              No claims submitted by students yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Item Claimed</th>
                    <th className="px-4 py-3 font-semibold">Student Name</th>
                    <th className="px-4 py-3 font-semibold">Email</th>
                    <th className="px-4 py-3 font-semibold">Distinguishing Marks</th>
                    <th className="px-4 py-3 font-semibold">Date Filed</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {claims.map((claim) => (
                    <tr 
                      key={claim.id}
                      className="hover:bg-emerald-50/40 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            claim.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : claim.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {claim.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200 max-w-[150px] truncate">
                        {claim.itemName || claim.itemId}
                      </td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{claim.studentName}</td>
                      <td className="px-4 py-3 text-slate-500 font-mono text-[11px] truncate max-w-[140px]">
                        {claim.studentEmail}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-[200px] truncate">
                        {claim.distinguishingMarks || 'N/A'}
                      </td>
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                        {new Date(claim.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={() => setSelectedClaimForReview(claim)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          {claim.status === 'PENDING' ? 'Verify Claim' : 'Inspect'}
                        </motion.button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab: Security Audit Trail */}
      {adminTab === 'audit' && (
        <div className="pt-2">
          <AuditLogs />
        </div>
      )}

      {/* Tab: Loss Statistics (30-day Category Frequency with Recharts) */}
      {adminTab === 'statistics' && (
        <LossStatistics items={items} />
      )}

      {/* Tab: Analytics */}
      {adminTab === 'analytics' && (
        <div className="space-y-6">
          <LossStatistics items={items} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Distribution by Category */}
            <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
              <h3 className="font-heading font-bold text-slate-900 dark:text-white text-sm mb-4">
                Overall Items Breakdown by Category
              </h3>
              <div className="space-y-3">
                {[
                  'Books & Notebooks',
                  'Bags & Backpacks',
                  'Water Bottles & Lunchboxes',
                  'Electronics',
                  'Accessories',
                  'Sports Equipment',
                  'Clothing & Jackets',
                  'Other',
                ].map((cat) => {
                  const count = items.filter((i) => i.category === cat).length;
                  const percentage = items.length ? Math.round((count / items.length) * 100) : 0;
                  return (
                    <div key={cat} className="text-xs">
                      <div className="flex justify-between text-slate-600 dark:text-slate-300 mb-1">
                        <span className="truncate">{cat}</span>
                        <span className="font-mono font-semibold">{count} ({percentage}%)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Distribution by Campus Location */}
            <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
              <h3 className="font-heading font-bold text-slate-900 dark:text-white text-sm mb-4">
                High Incident Locations in DPS Sharjah
              </h3>
              <div className="space-y-3">
                {[
                  'Classroom Block A',
                  'Classroom Block B',
                  'Classroom Block C',
                  'Library',
                  'Science Labs',
                  'Computer Labs',
                  'Main Reception',
                  'School Bus Yard',
                  'Sports Ground',
                  'Cafeteria',
                ].map((loc) => {
                  const count = items.filter((i) => i.location === loc).length;
                  const percentage = items.length ? Math.round((count / items.length) * 100) : 0;
                  return (
                    <div key={loc} className="text-xs">
                      <div className="flex justify-between text-slate-600 dark:text-slate-300 mb-1">
                        <span className="truncate">{loc}</span>
                        <span className="font-mono font-semibold">{count}</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-600 rounded-full"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {selectedClaimForReview && (
        <ClaimReviewModal
          claim={selectedClaimForReview}
          isOpen={!!selectedClaimForReview}
          onClose={() => setSelectedClaimForReview(null)}
        />
      )}

      {/* Printable QR Code Labels Modal */}
      {showQRLabelsModal && (
        <PrintableQRLabelsModal
          items={items}
          preSelectedIds={Array.from(selectedItemIds)}
          onClose={() => setShowQRLabelsModal(false)}
        />
      )}

      {/* Bulk QR Generator for Found Items Modal */}
      {showBulkQRModal && (
        <BulkQRGeneratorModal
          items={items}
          isOpen={showBulkQRModal}
          onClose={() => setShowBulkQRModal(false)}
        />
      )}
    </div>
  );
};
