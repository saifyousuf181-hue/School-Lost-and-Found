import React, { createContext, useContext, useEffect, useState, useMemo, useRef } from 'react';
import { 
  collection, 
  onSnapshot, 
  query, 
  orderBy, 
  doc, 
  setDoc, 
  writeBatch 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { SchoolAnnouncement, AnnouncementRead } from '../types';

interface AnnouncementContextType {
  announcements: SchoolAnnouncement[]; // Visible to current user
  allAdminAnnouncements: SchoolAnnouncement[]; // Visible to admin (all states)
  unreadCount: number;
  unreadIds: Set<string>;
  urgentAnnouncement: SchoolAnnouncement | null;
  loading: boolean;
  error: string | null;
  markAsRead: (announcementId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  dismissUrgent: (announcementId: string) => void;
  isRead: (announcementId: string) => boolean;
  readsMap: Record<string, AnnouncementRead[]>; // announcementId -> reads (admin analytics)
}

const AnnouncementContext = createContext<AnnouncementContextType | undefined>(undefined);

export const AnnouncementProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, role } = useAuth();
  const { info } = useToast();

  const [rawAnnouncements, setRawAnnouncements] = useState<SchoolAnnouncement[]>([]);
  const [userReads, setUserReads] = useState<Record<string, AnnouncementRead>>({});
  const [allReads, setAllReads] = useState<AnnouncementRead[]>([]);
  const [dismissedUrgentIds, setDismissedUrgentIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const initialLoadRef = useRef<boolean>(true);
  const previousIdsRef = useRef<Set<string>>(new Set());

  // 1. Real-time listener for announcements (open to campus community)
  useEffect(() => {
    setLoading(true);
    setError(null);

    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: SchoolAnnouncement[] = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...(docSnap.data() as Omit<SchoolAnnouncement, 'id'>) });
        });

        // Detect new published announcement arriving in real-time
        if (!initialLoadRef.current) {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const item = { id: change.doc.id, ...change.doc.data() } as SchoolAnnouncement;
              // Check if intended for current role and published
              const matchesRole = 
                item.audience === 'EVERYONE' ||
                (role === 'STUDENT' && item.audience === 'STUDENTS') ||
                (role === 'TEACHER' && item.audience === 'TEACHERS') ||
                role === 'ADMIN';

              if (item.isPublished && !item.isDeleted && matchesRole) {
                info(
                  item.priority === 'URGENT' ? '🚨 Urgent School Alert' : '📢 New Announcement',
                  item.title
                );
              }
            }
          });
        }

        setRawAnnouncements(list);
        setLoading(false);
        initialLoadRef.current = false;
        previousIdsRef.current = new Set(list.map((a) => a.id));
      },
      (err) => {
        console.warn('Announcements Firestore listener notice:', err);
        setError(null);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [role, info]);

  // 2. Real-time listener for current user's read receipts
  useEffect(() => {
    if (!currentUser) {
      setUserReads({});
      return;
    }

    const q = collection(db, 'announcementReads');
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const userMap: Record<string, AnnouncementRead> = {};
        const allList: AnnouncementRead[] = [];

        snapshot.forEach((docSnap) => {
          const readData = { id: docSnap.id, ...(docSnap.data() as Omit<AnnouncementRead, 'id'>) };
          allList.push(readData);
          if (readData.userId === currentUser.uid) {
            userMap[readData.announcementId] = readData;
          }
        });

        setUserReads(userMap);
        if (role === 'ADMIN') {
          setAllReads(allList);
        }
      },
      (err) => {
        console.warn('Announcement reads notice:', err);
      }
    );

    return () => unsubscribe();
  }, [currentUser, role]);

  // Map of announcementId -> list of reads (used for Admin analytics)
  const readsMap = useMemo(() => {
    const map: Record<string, AnnouncementRead[]> = {};
    allReads.forEach((r) => {
      if (!map[r.announcementId]) {
        map[r.announcementId] = [];
      }
      map[r.announcementId].push(r);
    });
    return map;
  }, [allReads]);

  // Filter announcements for current user's role and validity
  const announcements = useMemo(() => {
    const now = new Date().getTime();

    return rawAnnouncements.filter((item) => {
      // Exclude soft-deleted
      if (item.isDeleted) return false;

      // Admins see all non-deleted in normal view (published/active)
      if (role !== 'ADMIN') {
        // Must be published
        if (!item.isPublished) return false;

        // Check scheduled date: if scheduled in future, do not show to students/teachers
        if (item.scheduledFor) {
          const schedTime = new Date(item.scheduledFor).getTime();
          if (schedTime > now) return false;
        }

        // Check expiry date
        if (item.expiresAt) {
          const expTime = new Date(item.expiresAt).getTime();
          if (expTime <= now) return false;
        }

        // Audience check
        if (item.audience === 'EVERYONE') return true;
        if (role === 'STUDENT' && item.audience === 'STUDENTS') return true;
        if (role === 'TEACHER' && item.audience === 'TEACHERS') return true;
        return false;
      }

      // If Admin, check expiry for regular view
      if (item.expiresAt) {
        const expTime = new Date(item.expiresAt).getTime();
        if (expTime <= now) return false;
      }

      return item.isPublished;
    });
  }, [rawAnnouncements, role]);

  // All announcements for admin dashboard (including drafts, scheduled, expired)
  const allAdminAnnouncements = useMemo(() => {
    return rawAnnouncements.filter((item) => !item.isDeleted);
  }, [rawAnnouncements]);

  // Unread IDs and Count
  const { unreadIds, unreadCount } = useMemo(() => {
    const set = new Set<string>();
    announcements.forEach((a) => {
      if (!userReads[a.id]) {
        set.add(a.id);
      }
    });
    return { unreadIds: set, unreadCount: set.size };
  }, [announcements, userReads]);

  // Urgent announcement banner (highest priority unread urgent announcement)
  const urgentAnnouncement = useMemo(() => {
    const activeUrgents = announcements.filter(
      (a) => a.priority === 'URGENT' && !dismissedUrgentIds.has(a.id)
    );
    return activeUrgents.length > 0 ? activeUrgents[0] : null;
  }, [announcements, dismissedUrgentIds]);

  // Mark single announcement as read
  const markAsRead = async (announcementId: string) => {
    if (!currentUser || userReads[announcementId]) return;

    try {
      const readDocId = `${announcementId}_${currentUser.uid}`;
      const docRef = doc(db, 'announcementReads', readDocId);
      await setDoc(docRef, {
        announcementId,
        userId: currentUser.uid,
        userEmail: currentUser.email || 'unknown@msdpssharjah.com',
        userRole: role || 'STUDENT',
        readAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Error marking announcement as read:', err);
    }
  };

  // Mark all active announcements as read in batch
  const markAllAsRead = async () => {
    if (!currentUser || unreadIds.size === 0) return;

    try {
      const batch = writeBatch(db);
      unreadIds.forEach((announcementId) => {
        const readDocId = `${announcementId}_${currentUser.uid}`;
        const docRef = doc(db, 'announcementReads', readDocId);
        batch.set(docRef, {
          announcementId,
          userId: currentUser.uid,
          userEmail: currentUser.email || 'unknown@msdpssharjah.com',
          userRole: role || 'STUDENT',
          readAt: new Date().toISOString(),
        });
      });
      await batch.commit();
    } catch (err) {
      console.error('Error marking all announcements as read:', err);
      throw err;
    }
  };

  const dismissUrgent = (announcementId: string) => {
    setDismissedUrgentIds((prev) => new Set([...prev, announcementId]));
  };

  const isRead = (announcementId: string) => {
    return !!userReads[announcementId];
  };

  return (
    <AnnouncementContext.Provider
      value={{
        announcements,
        allAdminAnnouncements,
        unreadCount,
        unreadIds,
        urgentAnnouncement,
        loading,
        error,
        markAsRead,
        markAllAsRead,
        dismissUrgent,
        isRead,
        readsMap,
      }}
    >
      {children}
    </AnnouncementContext.Provider>
  );
};

export const useAnnouncements = () => {
  const context = useContext(AnnouncementContext);
  if (!context) {
    throw new Error('useAnnouncements must be used within an AnnouncementProvider');
  }
  return context;
};
