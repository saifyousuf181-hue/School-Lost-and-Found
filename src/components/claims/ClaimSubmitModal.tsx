import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { logAuditEvent } from '../../lib/audit';
import { validateClaimPayload } from '../../lib/sanitization';
import { LostFoundItem } from '../../types';
import { ShieldCheck, Send, AlertCircle, X, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface ClaimSubmitModalProps {
  item: LostFoundItem;
  isOpen: boolean;
  onClose: () => void;
  onClaimSubmitted?: () => void;
}

export const ClaimSubmitModal: React.FC<ClaimSubmitModalProps> = ({
  item,
  isOpen,
  onClose,
  onClaimSubmitted,
}) => {
  const { currentUser, role } = useAuth();
  const { success, error, warning } = useToast();

  const [studentName, setStudentName] = useState<string>('');
  const [proofDescription, setProofDescription] = useState<string>('');
  const [distinguishingMarks, setDistinguishingMarks] = useState<string>('');
  const [itemDetails, setItemDetails] = useState<string>('');
  const [additionalNotes, setAdditionalNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      error('Authentication Required', 'Please log in to submit a claim.');
      return;
    }

    // Comprehensive runtime schema validation & sanitization
    let validatedClaim;
    try {
      validatedClaim = validateClaimPayload({
        studentName: studentName || currentUser.email?.split('@')[0] || 'Student',
        proofDescription,
        distinguishingMarks,
        itemDetails,
        additionalNotes,
      });
    } catch (valErr) {
      warning('Validation Notice', (valErr as Error).message);
      return;
    }

    setIsSubmitting(true);
    try {
      // Check for duplicate pending claim by this student on this item
      const existingClaimsQuery = query(
        collection(db, 'claims'),
        where('itemId', '==', item.id),
        where('studentUid', '==', currentUser.uid)
      );
      const existingDocs = await getDocs(existingClaimsQuery);
      const hasPending = existingDocs.docs.some((d) => d.data().status === 'PENDING');
      if (hasPending) {
        warning('Claim Already Pending', 'You already have an active claim under administrative review for this item.');
        setIsSubmitting(false);
        return;
      }

      const claimData = {
        itemId: item.id,
        itemName: item.name,
        itemCategory: item.category,
        itemLocation: item.location,
        studentUid: currentUser.uid,
        studentName: validatedClaim.studentName,
        studentEmail: currentUser.email || '',
        proofDescription: validatedClaim.proofDescription,
        distinguishingMarks: validatedClaim.distinguishingMarks,
        itemDetails: validatedClaim.itemDetails,
        additionalNotes: validatedClaim.additionalNotes,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const docRef = await addDoc(collection(db, 'claims'), claimData);

      await logAuditEvent(
        currentUser.uid,
        currentUser.email || '',
        role || 'STUDENT',
        'CLAIM_CREATED',
        'SUCCESS',
        docRef.id,
        `Student filed claim on found item: ${item.name} (${item.id})`
      );

      success('Claim Submitted Successfully', 'Your ownership claim is now pending administrative verification.');
      onClaimSubmitted?.();
      onClose();
    } catch (err: unknown) {
      console.error('Failed to submit claim:', err);
      error('Claim Submission Error', (err as Error)?.message || 'Could not save claim to database.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div 
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-labelledby="claim-submit-title"
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-xs uppercase font-bold tracking-wider text-blue-600 dark:text-blue-400">
              Claim Found Item
            </span>
            <h2 id="claim-submit-title" className="text-lg font-bold text-slate-900 dark:text-white font-heading">
              {item.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-xs">
          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-xl text-blue-900 dark:text-blue-200 flex items-start gap-2">
            <HelpCircle className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
            <p className="text-[11px] leading-relaxed">
              To prevent false claims, please describe specific unique details (e.g. keychains, scratches, internal contents, lock codes, or engravings) known only to the real owner.
            </p>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Your Full Name & Grade / Section *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Aryan Sharma (Grade 10-B)"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Distinguishing Marks / Secret Indicators *
            </label>
            <textarea
              required
              rows={2}
              placeholder="Describe scratches, stickers, name tags, serial numbers, or internal markers..."
              value={distinguishingMarks}
              onChange={(e) => setDistinguishingMarks(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden resize-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Loss Circumstances / Detailed Proof *
            </label>
            <textarea
              required
              rows={2}
              placeholder="When and where did you lose this item in DPS Sharjah? Describe exact time/period..."
              value={proofDescription}
              onChange={(e) => setProofDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden resize-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Inner Contents / Brand Details
            </label>
            <input
              type="text"
              placeholder="e.g. Contains a blue gel pen, geometry compass, and library card"
              value={itemDetails}
              onChange={(e) => setItemDetails(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Additional Notes (Optional)
            </label>
            <input
              type="text"
              placeholder="Any other helpful verification notes..."
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              {isSubmitting ? 'Submitting Claim...' : 'Submit Claim'}
            </motion.button>
          </div>
        </form>
      </div>
    </div>
  );
};
