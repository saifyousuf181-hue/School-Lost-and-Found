import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { LostFoundItem } from '../types';
import { 
  requestNotificationPermission, 
  sendBrowserNotification, 
  getNotificationPermissionStatus,
  initFCM 
} from '../lib/notifications';

interface NotificationContextType {
  permission: NotificationPermission | 'unsupported';
  isSupported: boolean;
  enableNotifications: () => Promise<boolean>;
  sendTestNotification: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser } = useAuth();
  const { info, success } = useToast();

  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default');
  const isSupported = permission !== 'unsupported';

  // Cache of previous item states to detect status changes and new matching found items
  const initialLoadRef = useRef<boolean>(true);
  const itemsMapRef = useRef<Map<string, LostFoundItem>>(new Map());

  // Update permission status on mount
  useEffect(() => {
    const status = getNotificationPermissionStatus();
    setPermission(status);
    if (status === 'granted') {
      initFCM();
    }
  }, []);

  const enableNotifications = async (): Promise<boolean> => {
    const granted = await requestNotificationPermission();
    const newStatus = getNotificationPermissionStatus();
    setPermission(newStatus);
    if (granted) {
      success('Notifications Enabled', 'Real-time updates will now appear for matched lost items.');
      sendBrowserNotification('DPS Sharjah Notifications Active', {
        body: 'You will receive real-time alerts when lost items are matched or status changes.',
        tag: 'dps-welcome',
      });
    }
    return granted;
  };

  const sendTestNotification = async () => {
    const sent = await sendBrowserNotification('DPS Sharjah Test Alert', {
      body: 'Real-time item match notification system is active and operational.',
      tag: 'dps-test',
    });
    if (!sent) {
      info('Notification Alert', 'Test notification triggered (enable browser permissions for system banners).');
    }
  };

  // Real-time Firestore matcher for user's lost items and status updates
  useEffect(() => {
    if (!currentUser) {
      itemsMapRef.current.clear();
      initialLoadRef.current = true;
      return;
    }

    const q = query(collection(db, 'items'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      // First load: populate map and find user's current lost items
      if (initialLoadRef.current) {
        snapshot.forEach((docSnap) => {
          itemsMapRef.current.set(docSnap.id, {
            id: docSnap.id,
            ...(docSnap.data() as Omit<LostFoundItem, 'id'>),
          });
        });
        initialLoadRef.current = false;
        return;
      }

      // Find current user's lost items
      const userLostItems: LostFoundItem[] = [];
      itemsMapRef.current.forEach((item) => {
        if (item.reportedByUid === currentUser.uid && item.type === 'LOST') {
          userLostItems.push(item);
        }
      });

      snapshot.docChanges().forEach((change) => {
        const itemData = {
          id: change.doc.id,
          ...(change.doc.data() as Omit<LostFoundItem, 'id'>),
        };

        if (change.type === 'added') {
          // Check if this newly added item is a FOUND item matching any of user's LOST items
          if (itemData.type === 'FOUND' && itemData.reportedByUid !== currentUser.uid) {
            const matchedLostItem = userLostItems.find((lost) => {
              const catMatch = lost.category === itemData.category;
              const lostWords = lost.name.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
              const foundTitle = itemData.name.toLowerCase();
              const wordMatch = lostWords.some((w) => foundTitle.includes(w));
              return catMatch || wordMatch;
            });

            if (matchedLostItem) {
              const notifTitle = 'DPS Sharjah: Potential Match Found!';
              const notifBody = `A ${itemData.category} ("${itemData.name}") was deposited at ${itemData.location}. It may match your lost "${matchedLostItem.name}".`;

              sendBrowserNotification(notifTitle, {
                body: notifBody,
                tag: `match-${itemData.id}`,
              });

              info(notifTitle, notifBody);
            }
          }
          itemsMapRef.current.set(itemData.id, itemData);
        } else if (change.type === 'modified') {
          const oldItem = itemsMapRef.current.get(itemData.id);

          // If this is an item reported by the current user and its status changed:
          if (itemData.reportedByUid === currentUser.uid && oldItem && oldItem.status !== itemData.status) {
            const notifTitle = 'DPS Sharjah: Item Status Updated';
            const notifBody = `Your reported item "${itemData.name}" has been updated to "${itemData.status}".`;

            sendBrowserNotification(notifTitle, {
              body: notifBody,
              tag: `status-${itemData.id}`,
            });

            info(notifTitle, notifBody);
          }

          itemsMapRef.current.set(itemData.id, itemData);
        } else if (change.type === 'removed') {
          itemsMapRef.current.delete(itemData.id);
        }
      });
    });

    return () => unsubscribe();
  }, [currentUser, info]);

  return (
    <NotificationContext.Provider
      value={{
        permission,
        isSupported,
        enableNotifications,
        sendTestNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useItemNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useItemNotifications must be used within a NotificationProvider');
  }
  return context;
};
