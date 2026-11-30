import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAnnouncements } from '../../context/AnnouncementContext';
import { useToast } from '../../context/ToastContext';
import { logAuditEvent } from '../../lib/audit';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { SchoolAnnouncement } from '../../types';
import { AnnouncementModal } from '../announcements/AnnouncementModal';
import { AnnouncementReceiptsModal } from '../announcements/AnnouncementReceiptsModal';
import { 
  Radio, 
  PlusCircle, 
  Search, 
  Calendar, 
  Clock, 
  ShieldAlert, 
  Eye, 
  EyeOff, 
  Edit3, 
  Trash2, 
  BarChart3, 
  CheckCircle2, 
  AlertCircle,
  Users,
  Paperclip,
  Loader2,
  Inbox
} from 'lucide-react';
import { motion } from 'motion/react';

interface AdminBroadcastsProps {
  userCount?: number;
}

export const AdminBroadcasts: React.FC<AdminBroadcastsProps> = ({ userCount = 50 }) => {
  const { currentUser, role } = useAuth();
  const { allAdminAnnouncements, readsMap, loading } = useAnnouncements();
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<'active' | 'scheduled' | 'expired' | 'history' | 'analytics'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState<SchoolAnnouncement | null>(null);
  const [inspectingAnnouncement, setInspectingAnnouncement] = useState<SchoolAnnouncement | null>(null);

  const [operatingId, setOperatingId] = useState<string | null>(null);

  const now = new Date().getTime();

  // Categorize announcements
  const categorized = useMemo(() => {
    const active: SchoolAnnouncement[] = [];
    const scheduled: SchoolAnnouncement[] = [];
    const expired: SchoolAnnouncement[] = [];
    const history: SchoolAnnouncement[] = [...allAdminAnnouncements];

    allAdminAnnouncements.forEach((a) => {
      const isExp = a.expiresAt && new Date(a.expiresAt).getTime() <= now;
      const isSched = a.scheduledFor && new Date(a.scheduledFor).getTime() > now;

      if (isExp) {
        expired.push(a);
      } else if (isSched || !a.isPublished) {
        scheduled.push(a);
      } else if (a.isPublished) {
        active.push(a);
      }
    });

    return { active, scheduled, expired, history };
  }, [allAdminAnnouncements, now]);

  // Current list based on active tab
  const currentList = useMemo(() => {
    let list: SchoolAnnouncement[] = [];
    if (activeTab === 'active') list = categorized.active;
    else if (activeTab === 'scheduled') list = categorized.scheduled;
    else if (activeTab === 'expired') list = categorized.expired;
    else list = categorized.history;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (a) => a.title.toLowerCase().includes(q) || a.message.toLowerCase().includes(q)
      );
    }

    return list;
  }, [activeTab, categorized, searchQuery]);

  // Actions
  const handleTogglePublish = async (announcement: SchoolAnnouncement) => {
    if (!currentUser || role !== 'ADMIN') return;
    setOperatingId(announcement.id);
    try {
      const newStatus = !announcement.isPublished;
      const docRef = doc(db, 'announcements', announcement.id);
      await updateDoc(docRef, {
        isPublished: newStatus,
        publishedAt: newStatus ? new Date().toISOString() : announcement.publishedAt,
        updatedAt: new Date().toISOString(),
      });

      await logAuditEvent(
        currentUser.uid,
        currentUser.email || 'admin@msdpssharjah.com',
        'ADMIN',
        newStatus ? 'ANNOUNCEMENT_PUBLISHED' : 'ANNOUNCEMENT_UNPUBLISHED',
        'SUCCESS',
        announcement.id,
        `${newStatus ? 'Published' : 'Unpublished'} announcement: "${announcement.title}"`
      );

      success(
        newStatus ? 'Announcement Published' : 'Announcement Set to Draft',
        newStatus ? 'Broadcast is now active for students/faculty.' : 'Broadcast hidden.'
      );
    } catch (err: unknown) {
      error('Operation Failed', (err as Error)?.message || 'Firestore connection issue.');
    } finally {
      setOperatingId(null);
    }
  };

  const handleDelete = async (announcement: SchoolAnnouncement) => {
    if (!currentUser || role !== 'ADMIN') return;
    if (!window.confirm(`Permanently remove announcement "${announcement.title}" from the hub?`)) return;

    setOperatingId(announcement.id);
    try {
      const docRef = doc(db, 'announcements', announcement.id);
      await updateDoc(docRef, {
        isDeleted: true,
        updatedAt: new Date().toISOString(),
      });

      await logAuditEvent(
        currentUser.uid,
        currentUser.email || 'admin@msdpssharjah.com',
        'ADMIN',
        'ANNOUNCEMENT_DELETED',
        'SUCCESS',
        announcement.id,
        `Deleted announcement: "${announcement.title}"`
      );

      success('Announcement Deleted', 'Record has been removed from broadcasts.');
    } catch (err: unknown) {
      error('Delete Failed', (err as Error)?.message || 'Firestore connection issue.');
    } finally {
      setOperatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner and Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">
              <Radio className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Administrative Control
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-heading">
            Manage School Broadcasts & Alerts
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create, schedule, publish, and track read receipts across students and teachers.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 transition-all shadow-md shadow-emerald-600/20 cursor-pointer self-start sm:self-auto shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          Create Broadcast
        </motion.button>
      </div>

      {/* Analytics KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Total Broadcasts</span>
            <Radio className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 dark:text-white mt-2">
            {allAdminAnnouncements.length}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Live / Active</span>
            <CheckCircle2 className="w-4 h-4 text-green-600" />
          </div>
          <div className="text-2xl font-black text-green-600 dark:text-green-400 mt-2">
            {categorized.active.length}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Scheduled</span>
            <Calendar className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-2">
            {categorized.scheduled.length}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Expired / Archived</span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-600 dark:text-slate-400 mt-2">
            {categorized.expired.length}
          </div>
        </div>
      </div>

      {/* Tabs & Search controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-emerald-100 dark:border-slate-800 pb-3">
        
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === 'active'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            Active ({categorized.active.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('scheduled')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === 'scheduled'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            Scheduled ({categorized.scheduled.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('expired')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === 'expired'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            Expired ({categorized.expired.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            All Broadcasts ({categorized.history.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'analytics'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-slate-800'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Read Analytics</span>
          </button>
        </div>

        {activeTab !== 'analytics' && (
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search announcements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>
        )}

      </div>

      {/* Analytics Dashboard View */}
      {activeTab === 'analytics' ? (
        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              School Acknowledgment & Read Receipt Analytics
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live read receipts per broadcast showing engagement across campus demographics.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-semibold border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Announcement</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Target Audience</th>
                  <th className="px-4 py-3 text-center">Reads</th>
                  <th className="px-4 py-3 text-center">Unread Est.</th>
                  <th className="px-4 py-3">Engagement Rate</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {allAdminAnnouncements.map((a) => {
                  const reads = readsMap[a.id] || [];
                  const readCount = reads.length;
                  const targetCount = userCount > 0 ? userCount : Math.max(readCount, 1);
                  const unreadCount = Math.max(0, targetCount - readCount);
                  const rate = Math.min(100, Math.round((readCount / targetCount) * 100));

                  return (
                    <tr key={a.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-bold text-slate-900 dark:text-white block max-w-xs truncate">
                          {a.title}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(a.publishedAt || a.createdAt).toLocaleDateString()}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          a.priority === 'URGENT' 
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300' 
                            : (a.priority === 'IMPORTANT' 
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300' 
                                : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300')
                        }`}>
                          {a.priority}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 capitalize">
                        {a.audience.toLowerCase()}
                      </td>

                      <td className="px-4 py-3 text-center font-bold text-emerald-600 dark:text-emerald-400">
                        {readCount}
                      </td>

                      <td className="px-4 py-3 text-center text-slate-500">
                        {unreadCount}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-emerald-600"
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-slate-600 dark:text-slate-400">{rate}%</span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectingAnnouncement(a)}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          Inspect List
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Regular Management Cards List */
        <div className="space-y-3">
          {currentList.length === 0 ? (
            <div className="p-12 text-center rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 space-y-2">
              <Inbox className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                No Announcements in {activeTab}
              </h3>
              <p className="text-xs text-slate-400">
                You can create a new broadcast using the button above.
              </p>
            </div>
          ) : (
            currentList.map((item) => {
              const reads = readsMap[item.id] || [];
              const isOperating = operatingId === item.id;

              return (
                <div
                  key={item.id}
                  className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.priority === 'URGENT' 
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300' 
                          : (item.priority === 'IMPORTANT' 
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300' 
                              : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300')
                      }`}>
                        {item.priority}
                      </span>

                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {item.audience}
                      </span>

                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.isPublished 
                          ? 'bg-green-100 dark:bg-green-950/80 text-green-800 dark:text-green-300' 
                          : (item.scheduledFor 
                              ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300' 
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500')
                      }`}>
                        {item.isPublished ? 'PUBLISHED' : (item.scheduledFor ? 'SCHEDULED' : 'DRAFT')}
                      </span>
                    </div>

                    <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-heading">
                      {item.title}
                    </h4>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                      {item.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 pt-1">
                      <span>Created: {new Date(item.createdAt).toLocaleDateString()}</span>
                      {item.scheduledFor && (
                        <span className="text-blue-600">
                          Scheduled: {new Date(item.scheduledFor).toLocaleString()}
                        </span>
                      )}
                      {item.expiresAt && (
                        <span className="text-rose-600">
                          Expires: {new Date(item.expiresAt).toLocaleDateString()}
                        </span>
                      )}
                      <span className="text-emerald-600 font-semibold">
                        {reads.length} read receipts
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end md:self-center">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={() => setInspectingAnnouncement(item)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 transition-colors cursor-pointer inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Receipts</span>
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      disabled={isOperating}
                      onClick={() => handleTogglePublish(item)}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer inline-flex items-center gap-1 disabled:opacity-40"
                    >
                      {isOperating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : item.isPublished ? (
                        <>
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Unpublish</span>
                        </>
                      ) : (
                        <>
                          <Radio className="w-3.5 h-3.5 text-green-600" />
                          <span>Publish</span>
                        </>
                      )}
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={() => setEditingAnnouncement(item)}
                      className="p-2 rounded-xl text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Edit broadcast"
                    >
                      <Edit3 className="w-4 h-4" />
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      disabled={isOperating}
                      onClick={() => handleDelete(item)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-40"
                      title="Delete broadcast"
                    >
                      <Trash2 className="w-4 h-4" />
                    </motion.button>
                  </div>
                </div>
              );
            })
          )}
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

      {/* Receipts Modal */}
      {inspectingAnnouncement && (
        <AnnouncementReceiptsModal
          announcement={inspectingAnnouncement}
          totalUsersCount={userCount}
          onClose={() => setInspectingAnnouncement(null)}
        />
      )}

    </div>
  );
};
