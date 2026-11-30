import React from 'react';
import { SchoolAnnouncement, AnnouncementRead } from '../../types';
import { useAnnouncements } from '../../context/AnnouncementContext';
import { X, Users, CheckCircle2, Clock, ShieldCheck, Mail, Calendar } from 'lucide-react';
import { motion } from 'motion/react';

interface AnnouncementReceiptsModalProps {
  announcement: SchoolAnnouncement;
  totalUsersCount: number;
  onClose: () => void;
}

export const AnnouncementReceiptsModal: React.FC<AnnouncementReceiptsModalProps> = ({
  announcement,
  totalUsersCount,
  onClose,
}) => {
  const { readsMap } = useAnnouncements();
  const reads: AnnouncementRead[] = readsMap[announcement.id] || [];

  const readCount = reads.length;
  const targetCount = totalUsersCount > 0 ? totalUsersCount : Math.max(readCount, 1);
  const unreadCount = Math.max(0, targetCount - readCount);
  const percentage = Math.min(100, Math.round((readCount / targetCount) * 100));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-7 space-y-5 my-8"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              <Users className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                Read Receipts & Engagement
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Audience acknowledgment for "{announcement.title}"
              </p>
            </div>
          </div>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </motion.button>
        </div>

        {/* Analytics Stats Overview */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 text-center">
            <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300 block">
              Read Count
            </span>
            <span className="text-xl font-black text-emerald-700 dark:text-emerald-300">
              {readCount}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-center">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 block">
              Unread Est.
            </span>
            <span className="text-xl font-black text-slate-700 dark:text-slate-300">
              {unreadCount}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800 text-center">
            <span className="text-[11px] font-semibold text-blue-800 dark:text-blue-300 block">
              Read Rate
            </span>
            <span className="text-xl font-black text-blue-700 dark:text-blue-300">
              {percentage}%
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px] text-slate-500 font-medium">
            <span>Overall Engagement Rate</span>
            <span>{percentage}% acknowledged</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-emerald-500 to-green-600 transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        {/* Receipts List */}
        <div>
          <h4 className="text-xs font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Verified Student & Faculty Read Receipts ({reads.length})
          </h4>

          {reads.length === 0 ? (
            <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
              No students or faculty have marked this announcement as read yet.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-800">
              {reads.map((r) => (
                <div key={r.id || r.userId} className="p-3 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <div>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                        {r.userEmail}
                      </span>
                      <span className="text-[10px] text-slate-400 capitalize">
                        Role: {r.userRole.toLowerCase()}
                      </span>
                    </div>
                  </div>

                  <span className="text-[11px] text-slate-500 font-mono">
                    {new Date(r.readAt).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            Close
          </motion.button>
        </div>

      </motion.div>
    </div>
  );
};
