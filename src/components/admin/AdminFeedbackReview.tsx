import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, orderBy, doc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { logAuditEvent } from '../../lib/audit';
import { UserFeedback, FeedbackStatus, FeedbackType } from '../../types';
import { 
  Bug, 
  Lightbulb, 
  HelpCircle, 
  Search, 
  Filter, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  ChevronRight, 
  Sparkles,
  User,
  Monitor,
  MessageSquare,
  Shield,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const AdminFeedbackReview: React.FC = () => {
  const { currentUser, role } = useAuth();
  const { success, error } = useToast();

  const [feedbacks, setFeedbacks] = useState<UserFeedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | FeedbackStatus>('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | FeedbackType>('ALL');
  const [selectedFeedback, setSelectedFeedback] = useState<UserFeedback | null>(null);
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'feedbacks'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: UserFeedback[] = [];
        snapshot.forEach((d) => {
          list.push({ id: d.id, ...(d.data() as Omit<UserFeedback, 'id'>) });
        });
        setFeedbacks(list);
        setLoading(false);
      },
      (err) => {
        console.error('Failed to load feedback records:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const handleUpdateStatus = async (feedbackId: string, newStatus: FeedbackStatus) => {
    if (role !== 'ADMIN' || !currentUser) return;

    setIsUpdatingStatus(true);
    try {
      const feedbackRef = doc(db, 'feedbacks', feedbackId);
      const updateData: Record<string, any> = {
        status: newStatus,
        ...(adminNoteInput.trim() ? { adminNotes: adminNoteInput.trim() } : {}),
        ...(newStatus === 'RESOLVED' ? { resolvedAt: new Date().toISOString() } : {}),
      };

      await updateDoc(feedbackRef, updateData);

      await logAuditEvent(
        currentUser.uid,
        currentUser.email || '',
        'ADMIN',
        'FEEDBACK_STATUS_UPDATED',
        'SUCCESS',
        feedbackId,
        `Admin changed feedback status to ${newStatus}.`
      );

      success('Status Updated', `Feedback marked as ${newStatus}.`);
      if (selectedFeedback && selectedFeedback.id === feedbackId) {
        setSelectedFeedback((prev) => (prev ? { ...prev, ...updateData } : null));
      }
      setAdminNoteInput('');
    } catch (err: unknown) {
      error('Update Failed', (err as Error)?.message || 'Could not update status.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const filteredFeedbacks = feedbacks.filter((fb) => {
    const matchesStatus = statusFilter === 'ALL' || fb.status === statusFilter;
    const matchesType = typeFilter === 'ALL' || fb.type === typeFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      fb.title.toLowerCase().includes(q) ||
      fb.description.toLowerCase().includes(q) ||
      fb.category.toLowerCase().includes(q) ||
      fb.userEmail.toLowerCase().includes(q);

    return matchesStatus && matchesType && matchesSearch;
  });

  const bugCount = feedbacks.filter((f) => f.type === 'BUG' && f.status !== 'RESOLVED').length;
  const suggestionCount = feedbacks.filter((f) => f.type === 'SUGGESTION').length;
  const newCount = feedbacks.filter((f) => f.status === 'NEW').length;

  return (
    <div className="space-y-5">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">New Submissions</span>
            <AlertCircle className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-700 dark:text-emerald-400 mt-1">
            {newCount}
          </p>
          <span className="text-[11px] text-slate-400">Awaiting admin review</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-rose-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Open Bug Reports</span>
            <Bug className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400 mt-1">
            {bugCount}
          </p>
          <span className="text-[11px] text-slate-400">Active technical issues</span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-amber-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Feature Suggestions</span>
            <Lightbulb className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400 mt-1">
            {suggestionCount}
          </p>
          <span className="text-[11px] text-slate-400">Ideas from students & teachers</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search feedback by title, category, description, or student email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="NEW">New</option>
              <option value="IN_REVIEW">In Review</option>
              <option value="RESOLVED">Resolved</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="ALL">All Types</option>
              <option value="BUG">Bugs Only</option>
              <option value="SUGGESTION">Suggestions Only</option>
              <option value="INQUIRY">Inquiries Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Feedback List & Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Feedback List */}
        <div className="lg:col-span-2 space-y-2.5">
          {loading ? (
            <div className="h-48 flex items-center justify-center text-slate-400 text-xs">
              <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mr-2" />
              Loading feedback submissions...
            </div>
          ) : filteredFeedbacks.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-400 text-xs">
              No feedback submissions match your filter criteria.
            </div>
          ) : (
            filteredFeedbacks.map((item) => {
              const isSelected = selectedFeedback?.id === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedFeedback(item);
                    setAdminNoteInput(item.adminNotes || '');
                  }}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer select-none space-y-2 ${
                    isSelected
                      ? 'bg-emerald-50/60 dark:bg-slate-800/90 border-emerald-500 shadow-md ring-1 ring-emerald-500/20'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-emerald-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className={`p-1.5 rounded-lg ${
                        item.type === 'BUG' 
                          ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' 
                          : item.type === 'SUGGESTION'
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                      }`}>
                        {item.type === 'BUG' && <Bug className="w-4 h-4" />}
                        {item.type === 'SUGGESTION' && <Lightbulb className="w-4 h-4" />}
                        {item.type === 'INQUIRY' && <HelpCircle className="w-4 h-4" />}
                      </span>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          {item.category} • {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                          {item.title}
                        </h4>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        item.status === 'NEW'
                          ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'
                          : item.status === 'IN_REVIEW'
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                          : 'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300'
                      }`}>
                        {item.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span>Sender: {item.userEmail} ({item.userRole})</span>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-0.5">
                      Review <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Selected Feedback Inspector */}
        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-5 shadow-xs h-fit space-y-4">
          {selectedFeedback ? (
            <div className="space-y-4">
              <div className="flex items-start justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Submission Details
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {selectedFeedback.title}
                  </h3>
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  selectedFeedback.type === 'BUG' ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'
                }`}>
                  {selectedFeedback.type}
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-slate-400 block text-[11px]">Area:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{selectedFeedback.category}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[11px]">Sender:</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300">{selectedFeedback.userEmail} ({selectedFeedback.userRole})</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[11px]">Priority:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">{selectedFeedback.priority}</span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[11px]">Device / Browser Diagnostics:</span>
                  <span className="font-mono text-[10px] text-slate-500 block break-all bg-slate-50 dark:bg-slate-800 p-2 rounded-lg">
                    {selectedFeedback.deviceInfo || 'Not provided'}
                  </span>
                </div>

                <div>
                  <span className="text-slate-400 block text-[11px] mb-1">User Message:</span>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs leading-relaxed whitespace-pre-wrap">
                    {selectedFeedback.description}
                  </div>
                </div>

                {/* Admin Resolution & Notes */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                    Administrator Notes / Internal Resolution Log:
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Enter notes on how this bug or suggestion was addressed..."
                    value={adminNoteInput}
                    onChange={(e) => setAdminNoteInput(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-xl text-xs border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>

                {/* Actions */}
                <div className="pt-2 flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateStatus(selectedFeedback.id, 'IN_REVIEW')}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 border border-amber-200 dark:border-amber-800 cursor-pointer disabled:opacity-50"
                  >
                    Mark In Review
                  </button>

                  <button
                    type="button"
                    disabled={isUpdatingStatus}
                    onClick={() => handleUpdateStatus(selectedFeedback.id, 'RESOLVED')}
                    className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    Mark Resolved
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="py-12 text-center text-slate-400 text-xs space-y-2">
              <MessageSquare className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-700" />
              <p>Select any feedback or bug report from the list to review diagnostics, update resolution status, and save admin notes.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
