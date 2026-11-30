import React, { useState } from 'react';
import { collection, addDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { logAuditEvent } from '../../lib/audit';
import { FeedbackType, FeedbackPriority } from '../../types';
import { 
  X, 
  Bug, 
  Lightbulb, 
  HelpCircle, 
  Send, 
  Loader2, 
  CheckCircle2, 
  Sparkles,
  Shield,
  Monitor,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORIES = [
  'Directory & Search',
  'QR Scanner & Labeling',
  'Item Reporting Form',
  'Claims & Ownership Verification',
  'Campus Location Map',
  'Announcements & Notifications',
  'Account & Authentication',
  'Other / Campus Suggestion',
];

export const FeedbackModal: React.FC<FeedbackModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, role } = useAuth();
  const { success, error } = useToast();

  const [feedbackType, setFeedbackType] = useState<FeedbackType>('BUG');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priority, setPriority] = useState<FeedbackPriority>('NORMAL');
  const [description, setDescription] = useState('');
  const [includeContact, setIncludeContact] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !description.trim()) {
      error('Missing Information', 'Please fill in both the summary and detailed description.');
      return;
    }

    setIsSubmitting(true);

    try {
      const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
      const screenRes = typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'Unknown';
      const nowIso = new Date().toISOString();

      const feedbackData = {
        type: feedbackType,
        title: title.trim(),
        category,
        priority,
        description: description.trim(),
        userEmail: includeContact ? (currentUser?.email || 'student@msdpssharjah.com') : 'anonymous@msdpssharjah.com',
        userUid: currentUser?.uid || 'anonymous',
        userRole: role || 'STUDENT',
        status: 'NEW',
        deviceInfo: `${screenRes} • ${userAgent.slice(0, 150)}`,
        createdAt: nowIso,
      };

      const docRef = await addDoc(collection(db, 'feedbacks'), feedbackData);

      if (currentUser) {
        await logAuditEvent(
          currentUser.uid,
          currentUser.email || '',
          role || 'STUDENT',
          'FEEDBACK_SUBMITTED',
          'SUCCESS',
          docRef.id,
          `Submitted ${feedbackType.toLowerCase()} regarding "${title.trim()}".`
        );
      }

      setSubmittedSuccess(true);
      success(
        feedbackType === 'BUG' ? 'Bug Report Logged' : 'Feedback Received',
        'Thank you! Your feedback has been forwarded to the school administration.'
      );

      // Auto close after 2 seconds
      setTimeout(() => {
        setSubmittedSuccess(false);
        setTitle('');
        setDescription('');
        onClose();
      }, 1800);
    } catch (err: unknown) {
      console.error('Failed to submit feedback:', err);
      error('Submission Error', (err as Error)?.message || 'Could not submit feedback to cloud database.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs overflow-y-auto no-print">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl shadow-2xl p-5 sm:p-6 space-y-5 my-6 max-h-[92vh] flex flex-col"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-2xl ${
              feedbackType === 'BUG' 
                ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' 
                : feedbackType === 'SUGGESTION'
                ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400'
            }`}>
              {feedbackType === 'BUG' && <Bug className="w-5 h-5" />}
              {feedbackType === 'SUGGESTION' && <Lightbulb className="w-5 h-5" />}
              {feedbackType === 'INQUIRY' && <HelpCircle className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                Feedback & Bug Reporting
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Direct channel to Delhi Private School Sharjah ICT & Administration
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

        {submittedSuccess ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="py-12 flex flex-col items-center justify-center text-center space-y-3"
          >
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white">
              Thank You for Your Feedback!
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
              Your submission has been cataloged for administrator review. We appreciate your help in maintaining DPS Sharjah's lost property system.
            </p>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 space-y-4 pr-1">
            {/* Type Selector (Bug, Suggestion, Inquiry) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                What would you like to share?
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setFeedbackType('BUG')}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                    feedbackType === 'BUG'
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500 text-rose-700 dark:text-rose-300 ring-2 ring-rose-500/20'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100'
                  }`}
                >
                  <Bug className="w-4 h-4 mb-1 text-rose-600" />
                  <span>Report Bug</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFeedbackType('SUGGESTION')}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                    feedbackType === 'SUGGESTION'
                      ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 text-amber-700 dark:text-amber-300 ring-2 ring-amber-500/20'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100'
                  }`}
                >
                  <Lightbulb className="w-4 h-4 mb-1 text-amber-500" />
                  <span>Suggest Idea</span>
                </button>

                <button
                  type="button"
                  onClick={() => setFeedbackType('INQUIRY')}
                  className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition-all cursor-pointer ${
                    feedbackType === 'INQUIRY'
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100'
                  }`}
                >
                  <HelpCircle className="w-4 h-4 mb-1 text-emerald-600" />
                  <span>Inquiry</span>
                </button>
              </div>
            </div>

            {/* Category & Priority Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Feature Area / Section
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Urgency / Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as FeedbackPriority)}
                  className="w-full px-3 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                >
                  <option value="LOW">Low (Cosmetic / Nice-to-have)</option>
                  <option value="NORMAL">Normal (Standard request)</option>
                  <option value="URGENT">Urgent (Feature broken / Blocking claim)</option>
                </select>
              </div>
            </div>

            {/* Summary Title */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Summary / Headline <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder={
                  feedbackType === 'BUG'
                    ? 'e.g., Camera scanner stays black on iPhone Safari'
                    : feedbackType === 'SUGGESTION'
                    ? 'e.g., Add filter for Classroom Block A primary lockers'
                    : 'e.g., Question about collecting electronics during exams'
                }
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Detailed Description */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Detailed Explanation <span className="text-rose-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                placeholder={
                  feedbackType === 'BUG'
                    ? 'Please describe what you were trying to do, what happened, and any error message you saw...'
                    : 'Explain how this enhancement would benefit students and staff at DPS Sharjah...'
                }
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden leading-relaxed"
              />
            </div>

            {/* User Privacy & Contact Checkbox */}
            <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                    Sender: {currentUser?.email || 'Guest User'} ({role || 'STUDENT'})
                  </span>
                  <span className="text-[11px] text-slate-400 block">
                    Allows administrators to respond to your request
                  </span>
                </div>
              </div>

              <label className="flex items-center gap-1.5 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={includeContact}
                  onChange={(e) => setIncludeContact(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4"
                />
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  Include Email
                </span>
              </label>
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting || !title.trim() || !description.trim()}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Send to Administration</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
};
