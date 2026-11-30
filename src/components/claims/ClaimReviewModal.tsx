import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { logAuditEvent } from '../../lib/audit';
import { ItemClaim, ClaimStatus } from '../../types';
import { CheckCircle2, XCircle, Clock, ShieldAlert, FileText, User, Calendar, AlertTriangle } from 'lucide-react';
import confetti from 'canvas-confetti';
import { motion } from 'motion/react';

interface ClaimReviewModalProps {
  claim: ItemClaim;
  isOpen: boolean;
  onClose: () => void;
  onStatusUpdated?: () => void;
}

export const ClaimReviewModal: React.FC<ClaimReviewModalProps> = ({
  claim,
  isOpen,
  onClose,
  onStatusUpdated,
}) => {
  const { currentUser, role } = useAuth();
  const { success, error } = useToast();
  const [isApproving, setIsApproving] = useState<boolean>(false);
  const [isRejecting, setIsRejecting] = useState<boolean>(false);
  const [reviewNote, setReviewNote] = useState<string>('');

  if (!isOpen) return null;

  const handleApprove = async () => {
    if (role !== 'ADMIN' || !currentUser) {
      error('Access Denied', 'Only administrators have authority to approve property claims.');
      return;
    }

    setIsApproving(true);
    try {
      await runTransaction(db, async (transaction) => {
        const claimRef = doc(db, 'claims', claim.id);
        const itemRef = doc(db, 'items', claim.itemId);

        const itemDoc = await transaction.get(itemRef);
        if (!itemDoc.exists()) {
          throw new Error('Associated lost/found item not found in records.');
        }

        // Update claim to APPROVED
        const approvedNotes = reviewNote 
          ? `${claim.additionalNotes || ''}\n[Review Note]: ${reviewNote}`.trim()
          : (claim.additionalNotes || null);

        transaction.update(claimRef, {
          status: 'APPROVED',
          reviewedAt: new Date().toISOString(),
          reviewedBy: currentUser.email || currentUser.uid,
          additionalNotes: approvedNotes,
          updatedAt: new Date().toISOString(),
        });

        // Update item to CLAIMED
        transaction.update(itemRef, {
          status: 'CLAIMED',
          updatedAt: new Date().toISOString(),
        });
      });

      // Celebration effect
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 },
        });
      } catch {
        // Safe fallback
      }

      await logAuditEvent(
        currentUser.uid,
        currentUser.email || '',
        'ADMIN',
        'CLAIM_APPROVED',
        'SUCCESS',
        claim.id,
        `Approved claim on item ${claim.itemId} for student ${claim.studentEmail}`
      );

      success('Claim Approved', `Ownership verified for ${claim.studentName}. Item marked as Claimed.`);
      onStatusUpdated?.();
      onClose();
    } catch (err: unknown) {
      console.error('Approve failed:', err);
      error('Approval Failed', (err as Error)?.message || 'Could not verify claim transaction.');
    } finally {
      setIsApproving(false);
    }
  };

  const handleReject = async () => {
    if (role !== 'ADMIN' || !currentUser) {
      error('Access Denied', 'Only administrators have authority to reject property claims.');
      return;
    }

    setIsRejecting(true);
    try {
      await runTransaction(db, async (transaction) => {
        const claimRef = doc(db, 'claims', claim.id);
        const itemRef = doc(db, 'items', claim.itemId);

        // Update claim to REJECTED
        const rejectedNotes = reviewNote 
          ? `${claim.additionalNotes || ''}\n[Rejection Reason]: ${reviewNote}`.trim()
          : (claim.additionalNotes || null);

        transaction.update(claimRef, {
          status: 'REJECTED',
          reviewedAt: new Date().toISOString(),
          reviewedBy: currentUser.email || currentUser.uid,
          additionalNotes: rejectedNotes,
          updatedAt: new Date().toISOString(),
        });

        // Ensure item remains AVAILABLE for rightful owner
        transaction.update(itemRef, {
          status: 'AVAILABLE',
          updatedAt: new Date().toISOString(),
        });
      });

      await logAuditEvent(
        currentUser.uid,
        currentUser.email || '',
        'ADMIN',
        'CLAIM_REJECTED',
        'SUCCESS',
        claim.id,
        `Rejected claim for student ${claim.studentEmail} on item ${claim.itemId}`
      );

      success('Claim Rejected', 'The claim has been marked rejected. The item remains available for rightful claims.');
      onStatusUpdated?.();
      onClose();
    } catch (err: unknown) {
      console.error('Reject failed:', err);
      error('Rejection Failed', (err as Error)?.message || 'Transaction failed.');
    } finally {
      setIsRejecting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div 
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
        role="dialog"
        aria-labelledby="review-modal-title"
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <span className="text-xs uppercase font-bold tracking-wider text-blue-600 dark:text-blue-400">
              Administrative Review
            </span>
            <h2 id="review-modal-title" className="text-lg font-bold text-slate-900 dark:text-white font-heading">
              Verify Ownership Claim
            </h2>
          </div>
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
            claim.status === 'APPROVED'
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
              : claim.status === 'REJECTED'
              ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
          }`}>
            {claim.status}
          </span>
        </div>

        <div className="mt-4 space-y-4 text-xs">
          {/* Student Info */}
          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-slate-400 flex items-center gap-1 font-medium">
                <User className="w-3.5 h-3.5" /> Claimant Student
              </p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {claim.studentName}
              </p>
              <p className="text-slate-500 text-[11px] truncate">{claim.studentEmail}</p>
            </div>
            <div>
              <p className="text-slate-400 flex items-center gap-1 font-medium">
                <Calendar className="w-3.5 h-3.5" /> Submitted Date
              </p>
              <p className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                {new Date(claim.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
              <p className="text-slate-500 text-[11px]">
                {new Date(claim.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          </div>

          {/* Proof Information */}
          <div className="space-y-3">
            <div>
              <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1">
                Proof & Loss Description:
              </h4>
              <p className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-slate-700 dark:text-slate-300 whitespace-pre-wrap border border-slate-200 dark:border-slate-800">
                {claim.proofDescription || 'No description specified'}
              </p>
            </div>

            <div>
              <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1">
                Distinguishing Marks / Secret Details:
              </h4>
              <p className="p-3 bg-amber-50/60 dark:bg-amber-950/20 text-slate-800 dark:text-slate-200 rounded-xl whitespace-pre-wrap border border-amber-200/60 dark:border-amber-900/40">
                {claim.distinguishingMarks || 'None noted'}
              </p>
            </div>

            <div>
              <h4 className="font-bold text-slate-700 dark:text-slate-300 mb-1">
                Item Specifics / Contents:
              </h4>
              <p className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-slate-700 dark:text-slate-300 whitespace-pre-wrap border border-slate-200 dark:border-slate-800">
                {claim.itemDetails || 'None'}
              </p>
            </div>
          </div>

          {/* Review note input for Admin */}
          {role === 'ADMIN' && claim.status === 'PENDING' && (
            <div className="pt-2">
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Administrative Decision Notes (Recorded in audit trail):
              </label>
              <input
                type="text"
                placeholder="e.g., Verified student ID in reception; sticker match confirmed."
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:outline-hidden"
              />
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Close
          </motion.button>

          {role === 'ADMIN' && claim.status === 'PENDING' && (
            <div className="flex items-center gap-2">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={isRejecting || isApproving}
                onClick={handleReject}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 border border-rose-200 dark:border-rose-900 transition-all disabled:opacity-50 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                {isRejecting ? 'Rejecting...' : 'Reject Claim'}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={isRejecting || isApproving}
                onClick={handleApprove}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {isApproving ? 'Verifying...' : 'Approve & Release Item'}
              </motion.button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
