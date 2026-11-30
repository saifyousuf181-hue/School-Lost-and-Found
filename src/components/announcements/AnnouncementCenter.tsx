import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAnnouncements } from '../../context/AnnouncementContext';
import { useToast } from '../../context/ToastContext';
import { SchoolAnnouncement } from '../../types';
import { AnnouncementCard } from './AnnouncementCard';
import { AnnouncementModal } from './AnnouncementModal';
import { AnnouncementReceiptsModal } from './AnnouncementReceiptsModal';
import { 
  Bell, 
  Search, 
  PlusCircle, 
  CheckCheck, 
  Filter, 
  ShieldAlert, 
  Radio, 
  Clock, 
  Loader2,
  Inbox,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface AnnouncementCenterProps {
  onNavigateToAdminBroadcasts?: () => void;
}

export const AnnouncementCenter: React.FC<AnnouncementCenterProps> = ({
  onNavigateToAdminBroadcasts,
}) => {
  const { role } = useAuth();
  const { 
    announcements, 
    unreadCount, 
    unreadIds, 
    loading, 
    error, 
    markAllAsRead 
  } = useAnnouncements();
  const { success, error: toastError } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'unread' | 'important'>('all');
  const [isMarkingAll, setIsMarkingAll] = useState(false);

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<SchoolAnnouncement | null>(null);
  const [inspectingAnnouncement, setInspectingAnnouncement] = useState<SchoolAnnouncement | null>(null);

  const isAdmin = role === 'ADMIN';

  // Filtered list
  const filteredAnnouncements = useMemo(() => {
    return announcements.filter((item) => {
      // Filter tab
      if (filterMode === 'unread' && !unreadIds.has(item.id)) return false;
      if (filterMode === 'important' && item.priority === 'NORMAL') return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesMsg = item.message.toLowerCase().includes(q);
        const matchesSender = item.createdByEmail.toLowerCase().includes(q);
        return matchesTitle || matchesMsg || matchesSender;
      }

      return true;
    });
  }, [announcements, filterMode, unreadIds, searchQuery]);

  const handleMarkAll = async () => {
    if (unreadCount === 0) return;
    setIsMarkingAll(true);
    try {
      await markAllAsRead();
      success('All Announcements Read', 'Your notification feed is all caught up.');
    } catch {
      toastError('Action Failed', 'Could not mark all announcements as read.');
    } finally {
      setIsMarkingAll(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-emerald-600 text-white shadow-xs">
              <Radio className="w-4 h-4 text-white" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Campus Communications
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-heading">
            School Broadcasts & Announcements
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Official circulars, urgent lost property alerts, and administrative updates from Delhi Private School Sharjah Administration.
          </p>
        </div>

        {/* Top actions: Mark All Read & Admin Create */}
        <div className="flex flex-wrap items-center gap-2.5">
          {unreadCount > 0 && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              disabled={isMarkingAll}
              onClick={handleMarkAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
            >
              {isMarkingAll ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Marking...
                </>
              ) : (
                <>
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Mark All as Read ({unreadCount})
                </>
              )}
            </motion.button>
          )}

          {isAdmin && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              New Broadcast
            </motion.button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-3 shadow-xs">
        
        {/* Category Pills */}
        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              filterMode === 'all'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            All Broadcasts ({announcements.length})
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('unread')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
              filterMode === 'unread'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span>Unread</span>
            {unreadCount > 0 && (
              <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                filterMode === 'unread' ? 'bg-white text-emerald-700' : 'bg-rose-600 text-white'
              }`}>
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setFilterMode('important')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              filterMode === 'important'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Important & Urgent
          </button>
        </div>

        {/* Search input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search circulars, alerts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
          />
        </div>

      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <div>
            <strong className="block font-bold">Network Connection Warning</strong>
            {error}
          </div>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 animate-pulse"
            >
              <div className="flex items-center justify-between">
                <div className="h-5 w-24 bg-slate-200 dark:bg-slate-800 rounded-full" />
                <div className="h-4 w-16 bg-slate-200 dark:bg-slate-800 rounded-full" />
              </div>
              <div className="h-6 w-3/4 bg-slate-200 dark:bg-slate-800 rounded-md" />
              <div className="h-4 w-full bg-slate-200 dark:bg-slate-800 rounded-md" />
              <div className="h-4 w-2/3 bg-slate-200 dark:bg-slate-800 rounded-md" />
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && filteredAnnouncements.length === 0 && (
        <div className="p-12 text-center rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 space-y-3">
          <div className="inline-flex p-3 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400">
            <Inbox className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">
            {searchQuery ? 'No Announcements Match Your Search' : 'No Broadcasts Found'}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery 
              ? 'Try adjusting your search keywords or clear your search term.' 
              : filterMode === 'unread' 
                ? 'You have read all school announcements. Outstanding!' 
                : 'There are no active school-wide announcements posted at this time.'}
          </p>

          {isAdmin && (
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-xs"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Create First Announcement
              </button>
            </div>
          )}
        </div>
      )}

      {/* List of Announcements */}
      {!loading && filteredAnnouncements.length > 0 && (
        <div className="space-y-4">
          {filteredAnnouncements.map((announcement) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              onEdit={(a) => setEditingAnnouncement(a)}
              onInspectAnalytics={(a) => setInspectingAnnouncement(a)}
            />
          ))}
        </div>
      )}

      {/* Create Modal */}
      {showCreateModal && (
        <AnnouncementModal
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {/* Edit Modal */}
      {editingAnnouncement && (
        <AnnouncementModal
          initialData={editingAnnouncement}
          onClose={() => setEditingAnnouncement(null)}
        />
      )}

      {/* Analytics Receipts Modal */}
      {inspectingAnnouncement && (
        <AnnouncementReceiptsModal
          announcement={inspectingAnnouncement}
          totalUsersCount={50} // approximate student & teacher demographic
          onClose={() => setInspectingAnnouncement(null)}
        />
      )}

    </div>
  );
};
