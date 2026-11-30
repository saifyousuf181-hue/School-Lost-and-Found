import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AuditLog, UserRole } from '../types';

export const logAuditEvent = async (
  userId: string,
  userEmail: string,
  role: UserRole,
  action: AuditLog['action'],
  result: 'SUCCESS' | 'FAILURE',
  recordId?: string,
  details?: string
) => {
  try {
    const auditRef = collection(db, 'auditLogs');
    await addDoc(auditRef, {
      timestamp: new Date().toISOString(),
      userId,
      userEmail,
      role,
      action,
      result,
      recordId: recordId || null,
      details: details || null,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Fail silently so auditing doesn't block the user's primary action
    console.error('Audit log write error:', error);
  }
};
