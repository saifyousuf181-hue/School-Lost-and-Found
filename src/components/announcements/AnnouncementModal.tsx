import React, { useState } from 'react';
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { logAuditEvent } from '../../lib/audit';
import { 
  SchoolAnnouncement, 
  AnnouncementPriority, 
  AnnouncementAudience 
} from '../../types';
import { 
  X, 
  Send, 
  Calendar, 
  Clock, 
  ShieldAlert, 
  AlertCircle, 
  Paperclip, 
  Users, 
  Loader2,
  Bookmark,
  CheckCircle2
} from 'lucide-react';
import { motion } from 'motion/react';

interface AnnouncementModalProps {
  initialData?: SchoolAnnouncement | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AnnouncementModal: React.FC<AnnouncementModalProps> = ({
  initialData,
  onClose,
  onSuccess,
}) => {
  const { currentUser, role } = useAuth();
  const { success, error } = useToast();

  const isEditing = Boolean(initialData);

  const [title, setTitle] = useState(initialData?.title || '');
  const [message, setMessage] = useState(initialData?.message || '');
  const [priority, setPriority] = useState<AnnouncementPriority>(initialData?.priority || 'NORMAL');
  const [audience, setAudience] = useState<AnnouncementAudience>(initialData?.audience || 'EVERYONE');
  const [scheduledFor, setScheduledFor] = useState(
    initialData?.scheduledFor ? new Date(initialData.scheduledFor).toISOString().slice(0, 16) : ''
  );
  const [expiresAt, setExpiresAt] = useState(
    initialData?.expiresAt ? new Date(initialData.expiresAt).toISOString().slice(0, 16) : ''
  );
  const [attachmentName, setAttachmentName] = useState(initialData?.attachmentName || '');
  const [attachmentUrl, setAttachmentUrl] = useState(initialData?.attachmentUrl || '');

  const [submittingAction, setSubmittingAction] = useState<'publish' | 'schedule' | 'draft' | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const validate = (action: 'publish' | 'schedule' | 'draft'): boolean => {
    if (!title.trim()) {
      setValidationError('Announcement title is required.');
      return false;
    }
    if (title.trim().length < 4) {
      setValidationError('Title must be at least 4 characters.');
      return false;
    }
    if (!message.trim()) {
      setValidationError('Announcement message cannot be empty.');
      return false;
    }

    const now = Date.now();

    if (action === 'schedule') {
      if (!scheduledFor) {
        setValidationError('Please select a future date and time to schedule this announcement.');
        return false;
      }
      if (new Date(scheduledFor).getTime() <= now) {
        setValidationError('Scheduled publish time must be in the future.');
        return false;
      }
    }

    if (expiresAt) {
      const expTime = new Date(expiresAt).getTime();
      const startTime = scheduledFor ? new Date(scheduledFor).getTime() : now;
      if (expTime <= startTime) {
        setValidationError('Expiry date & time must be after the published or scheduled date.');
        return false;
      }
    }

    setValidationError(null);
    return true;
  };

  const handleSave = async (action: 'publish' | 'schedule' | 'draft') => {
    if (!validate(action)) return;
    if (!currentUser || role !== 'ADMIN') {
      error('Unauthorized', 'Only DPS Sharjah Administrators can manage broadcasts.');
      return;
    }

    setSubmittingAction(action);

    try {
      const nowIso = new Date().toISOString();
      const isPublishNow = action === 'publish';
      const isSchedule = action === 'schedule';

      const payload = {
        title: title.trim(),
        message: message.trim(),
        priority,
        audience,
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : null,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
        isPublished: isPublishNow,
        publishedAt: isPublishNow ? nowIso : (initialData?.publishedAt || null),
        attachmentName: attachmentName.trim() || null,
        attachmentUrl: attachmentUrl.trim() || null,
        isDeleted: false,
        updatedAt: nowIso,
      };

      let recordId = initialData?.id;

      if (isEditing && recordId) {
        const docRef = doc(db, 'announcements', recordId);
        await updateDoc(docRef, payload);

        await logAuditEvent(
          currentUser.uid,
          currentUser.email || 'admin@msdpssharjah.com',
          'ADMIN',
          isPublishNow ? 'ANNOUNCEMENT_PUBLISHED' : (isSchedule ? 'ANNOUNCEMENT_SCHEDULED' : 'ANNOUNCEMENT_UPDATED'),
          'SUCCESS',
          recordId,
          `Edited announcement: "${title}" (${priority})`
        );

        success(
          'Announcement Updated',
          isPublishNow 
            ? 'Broadcast published live to the school.' 
            : (isSchedule ? 'Broadcast scheduled successfully.' : 'Changes saved as draft.')
        );
      } else {
        const colRef = collection(db, 'announcements');
        const docRef = await addDoc(colRef, {
          ...payload,
          createdBy: currentUser.uid,
          createdByEmail: currentUser.email || 'admin@msdpssharjah.com',
          createdAt: nowIso,
          serverCreated: serverTimestamp(),
        });
        recordId = docRef.id;

        await logAuditEvent(
          currentUser.uid,
          currentUser.email || 'admin@msdpssharjah.com',
          'ADMIN',
          isPublishNow ? 'ANNOUNCEMENT_PUBLISHED' : (isSchedule ? 'ANNOUNCEMENT_SCHEDULED' : 'ANNOUNCEMENT_CREATED'),
          'SUCCESS',
          recordId,
          `Created announcement: "${title}" (${priority})`
        );

        success(
          'Announcement Saved',
          isPublishNow 
            ? 'Broadcast is now live school-wide.' 
            : (isSchedule ? 'Broadcast scheduled successfully.' : 'Saved as draft.')
        );
      }

      onSuccess?.();
      onClose();
    } catch (err: unknown) {
      console.error('Save announcement error:', err);
      error('Failed to Save Announcement', (err as Error)?.message || 'Firestore connection issue.');
    } finally {
      setSubmittingAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl shadow-2xl p-6 sm:p-7 space-y-5 my-8"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
              <ShieldAlert className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                {isEditing ? 'Edit School Announcement' : 'Create School Broadcast'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official DPS Sharjah administrative announcement & notification system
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

        {/* Validation Error banner */}
        {validationError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Form Body */}
        <div className="space-y-4 text-xs">
          
          {/* Title input */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Announcement Title *
            </label>
            <input
              type="text"
              placeholder="e.g. Winter Sports Day Lost Property Collection Point Open"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setValidationError(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              maxLength={256}
            />
          </div>

          {/* Priority & Audience Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Priority Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Priority Level *
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['NORMAL', 'IMPORTANT', 'URGENT'] as AnnouncementPriority[]).map((p) => {
                  const isSelected = priority === p;
                  let colorClasses = 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400';
                  if (isSelected) {
                    if (p === 'NORMAL') colorClasses = 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 text-emerald-800 dark:text-emerald-300 font-bold';
                    if (p === 'IMPORTANT') colorClasses = 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-800 dark:text-blue-300 font-bold';
                    if (p === 'URGENT') colorClasses = 'bg-rose-50 dark:bg-rose-950/60 border-rose-500 text-rose-800 dark:text-rose-300 font-bold';
                  }

                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`py-2 px-2 rounded-xl border text-center transition-all text-[11px] capitalize cursor-pointer ${colorClasses}`}
                    >
                      {p.toLowerCase()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Target Audience Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-600" />
                Target Audience *
              </label>
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as AnnouncementAudience)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              >
                <option value="EVERYONE">Everyone (School-Wide)</option>
                <option value="STUDENTS">Students Only</option>
                <option value="TEACHERS">Teachers & Faculty Only</option>
                <option value="ADMINS">Administrators Only</option>
              </select>
            </div>

          </div>

          {/* Message textarea */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Announcement Message *
            </label>
            <textarea
              rows={5}
              placeholder="Write the complete announcement details for the DPS Sharjah community..."
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                setValidationError(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          {/* Scheduling & Expiry Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                Schedule for Future (Optional)
              </label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Leave blank to publish immediately
              </span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-rose-600" />
                Auto-Expire Date (Optional)
              </label>
              <input
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                Announcement archives after this time
              </span>
            </div>
          </div>

          {/* Optional Attachment Link / Document */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              <Paperclip className="w-3.5 h-3.5 text-emerald-600" />
              Document / Circular Attachment (Optional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Attachment Label (e.g. Schedule PDF, Circular 24)"
                value={attachmentName}
                onChange={(e) => setAttachmentName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
              />
              <input
                type="url"
                placeholder="Attachment Link / Document URL"
                value={attachmentUrl}
                onChange={(e) => setAttachmentUrl(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
              />
            </div>
          </div>

        </div>

        {/* Action Buttons Footer with clear loading states */}
        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            disabled={submittingAction !== null}
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            
            {/* Draft / Unpublish Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              disabled={submittingAction !== null}
              onClick={() => handleSave('draft')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {submittingAction === 'draft' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Saving Draft...
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5 text-slate-500" />
                  Save as Draft
                </>
              )}
            </motion.button>

            {/* Schedule Button (if schedule time is set) */}
            {scheduledFor && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={submittingAction !== null}
                onClick={() => handleSave('schedule')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 hover:bg-blue-100 transition-all disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {submittingAction === 'schedule' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Scheduling...
                  </>
                ) : (
                  <>
                    <Calendar className="w-3.5 h-3.5" />
                    Schedule Broadcast
                  </>
                )}
              </motion.button>
            )}

            {/* Publish Now Button */}
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              disabled={submittingAction !== null}
              onClick={() => handleSave('publish')}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
            >
              {submittingAction === 'publish' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Publishing Broadcast...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  Publish Announcement
                </>
              )}
            </motion.button>

          </div>
        </div>
      </motion.div>
    </div>
  );
};
