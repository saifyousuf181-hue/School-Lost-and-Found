import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useAnnouncements } from '../../context/AnnouncementContext';
import { useToast } from '../../context/ToastContext';
import { logAuditEvent } from '../../lib/audit';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { SchoolAnnouncement } from '../../types';
import { 
  Calendar, 
  Clock, 
  Paperclip, 
  Users, 
  ShieldAlert, 
  Check, 
  ExternalLink, 
  Edit3, 
  Trash2, 
  Eye, 
  EyeOff, 
  ChevronDown, 
  ChevronUp,
  AlertTriangle,
  Loader2,
  BookmarkCheck,
  Radio
} from 'lucide-react';
import { motion } from 'motion/react';

interface AnnouncementCardProps {
  announcement: SchoolAnnouncement;
  onEdit?: (announcement: SchoolAnnouncement) => void;
  onInspectAnalytics?: (announcement: SchoolAnnouncement) => void;
}

export const AnnouncementCard: React.FC<AnnouncementCardProps> = ({
  announcement,
  onEdit,
  onInspectAnalytics,
}) => {
  const { currentUser, role } = useAuth();
  const { isRead, markAsRead, readsMap } = useAnnouncements();
  const { success, error } = useToast();

  const [expanded, setExpanded] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isTogglingPublish, setIsTogglingPublish] = useState(false);

  const read = isRead(announcement.id);
  const isAdmin = role === 'ADMIN';

  // Read count for admin
  const readCount = readsMap[announcement.id]?.length || 0;

  // Priority visual styling
  const priorityConfig = {
    NORMAL: {
      badgeBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      accentBorder: 'border-l-emerald-600',
      icon: <Radio className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />,
      label: 'Normal',
    },
    IMPORTANT: {
      badgeBg: 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800',
      accentBorder: 'border-l-blue-600',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />,
      label: 'Important',
    },
    URGENT: {
      badgeBg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800',
      accentBorder: 'border-l-rose-600',
      icon: <ShieldAlert className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 animate-pulse" />,
      label: 'Urgent Alert',
    },
  }[announcement.priority];

  // Audience label mapping
  const audienceLabel = {
    EVERYONE: 'School-Wide (Everyone)',
    STUDENTS: 'Students',
    TEACHERS: 'Teachers & Faculty',
    ADMINS: 'Administrators Only',
  }[announcement.audience];

  // Handle Mark as Read
  const handleMarkAsRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await markAsRead(announcement.id);
      success('Marked as Read', 'Announcement status updated.');
    } catch {
      error('Failed to update status', 'Could not save read receipt.');
    }
  };

  // Admin: Toggle Publish/Unpublish
  const handleTogglePublish = async () => {
    if (!currentUser || !isAdmin) return;
    setIsTogglingPublish(true);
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
        newStatus ? 'Announcement Published' : 'Announcement Unpublished',
        newStatus ? 'Broadcast is now live.' : 'Broadcast moved back to drafts.'
      );
    } catch (err: unknown) {
      error('Failed to change publish status', (err as Error)?.message || 'Firestore error.');
    } finally {
      setIsTogglingPublish(false);
    }
  };

  // Admin: Soft Delete
  const handleDelete = async () => {
    if (!currentUser || !isAdmin) return;
    if (!window.confirm(`Are you sure you want to delete "${announcement.title}"?`)) return;

    setIsDeleting(true);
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

      success('Announcement Deleted', 'Broadcast removed from system.');
    } catch (err: unknown) {
      error('Failed to delete announcement', (err as Error)?.message || 'Firestore error.');
    } finally {
      setIsDeleting(false);
    }
  };

  // Card click automatically marks as read and expands
  const handleCardClick = () => {
    if (!read) {
      markAsRead(announcement.id);
    }
    setExpanded(!expanded);
  };

  return (
    <motion.div
      whileHover={{ y: -2 }}
      onClick={handleCardClick}
      className={`relative rounded-2xl border transition-all cursor-pointer shadow-xs overflow-hidden ${
        read 
          ? 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-200' 
          : 'bg-emerald-50/20 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/80 ring-1 ring-emerald-500/20 shadow-md'
      } border-l-4 ${priorityConfig.accentBorder}`}
    >
      <div className="p-5 sm:p-6 space-y-3.5">
        
        {/* Top meta row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          
          <div className="flex items-center gap-2 flex-wrap">
            {/* Priority Badge */}
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${priorityConfig.badgeBg}`}>
              {priorityConfig.icon}
              <span>{priorityConfig.label}</span>
            </span>

            {/* Target Audience Badge */}
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              <Users className="w-3 h-3 text-slate-500" />
              <span>{audienceLabel}</span>
            </span>

            {/* Status (Published / Draft / Scheduled / Expired) */}
            {isAdmin && (
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                announcement.isPublished 
                  ? 'bg-green-100 dark:bg-green-950/80 text-green-800 dark:text-green-300' 
                  : (announcement.scheduledFor 
                      ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-400')
              }`}>
                {announcement.isPublished ? 'LIVE' : (announcement.scheduledFor ? 'SCHEDULED' : 'DRAFT')}
              </span>
            )}
          </div>

          {/* Read / Unread Indicator */}
          <div className="flex items-center gap-2">
            {!read ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black tracking-wider uppercase bg-emerald-600 text-white shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                NEW
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600" />
                Read
              </span>
            )}
          </div>

        </div>

        {/* Title & Preview */}
        <div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading leading-snug">
            {announcement.title}
          </h3>
          <p className={`text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1.5 whitespace-pre-wrap ${
            !expanded ? 'line-clamp-2' : ''
          }`}>
            {announcement.message}
          </p>
        </div>

        {/* Attachment if present */}
        {announcement.attachmentUrl && (
          <div 
            onClick={(e) => e.stopPropagation()} 
            className="pt-1"
          >
            <a
              href={announcement.attachmentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 transition-colors shadow-xs"
            >
              <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
              <span>{announcement.attachmentName || 'View Attachment / Circular'}</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
          </div>
        )}

        {/* Footer Meta & Timestamps */}
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
          
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Published: {new Date(announcement.publishedAt || announcement.createdAt).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>

            {announcement.expiresAt && (
              <span className="flex items-center gap-1 text-slate-400">
                <Clock className="w-3.5 h-3.5 text-rose-500" />
                Expires: {new Date(announcement.expiresAt).toLocaleDateString()}
              </span>
            )}

            <span className="text-slate-400">
              Sender: <strong className="text-slate-600 dark:text-slate-300 font-semibold">{announcement.createdByEmail.split('@')[0]}</strong>
            </span>
          </div>

          {/* Action buttons */}
          <div 
            onClick={(e) => e.stopPropagation()}
            className="flex items-center gap-2 ml-auto"
          >
            {!read && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={handleMarkAsRead}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors shadow-xs cursor-pointer"
              >
                <Check className="w-3 h-3" />
                Mark as read
              </motion.button>
            )}

            {/* Admin Controls */}
            {isAdmin && (
              <div className="flex items-center gap-1 pl-2 border-l border-slate-200 dark:border-slate-700">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  onClick={() => onInspectAnalytics?.(announcement)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title={`View read receipts (${readCount} reads)`}
                >
                  <Eye className="w-3.5 h-3.5" />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  disabled={isTogglingPublish}
                  onClick={handleTogglePublish}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40"
                  title={announcement.isPublished ? 'Unpublish to draft' : 'Publish live now'}
                >
                  {isTogglingPublish ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : announcement.isPublished ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Radio className="w-3.5 h-3.5" />
                  )}
                </motion.button>

                {onEdit && (
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    type="button"
                    onClick={() => onEdit(announcement)}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Edit announcement"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </motion.button>
                )}

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  type="button"
                  disabled={isDeleting}
                  onClick={handleDelete}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-40"
                  title="Delete announcement"
                >
                  {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                </motion.button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setExpanded(!expanded)}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>

        </div>

      </div>
    </motion.div>
  );
};
