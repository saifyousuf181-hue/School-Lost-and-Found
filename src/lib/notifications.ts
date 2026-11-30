import { getMessaging, isSupported, getToken, onMessage, Messaging } from 'firebase/messaging';
import app from './firebase';

let messagingInstance: Messaging | null = null;

// Initialize FCM messaging safely (handles iframes and browsers without ServiceWorker/PushManager)
export const initFCM = async (): Promise<Messaging | null> => {
  if (messagingInstance) return messagingInstance;

  try {
    const supported = await isSupported();
    if (!supported) {
      console.log('Firebase Cloud Messaging is not supported in this browser environment.');
      return null;
    }

    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      } catch (swErr) {
        console.warn('Service worker registration note:', swErr);
      }
    }

    messagingInstance = getMessaging(app);

    // Setup foreground message listener
    onMessage(messagingInstance, (payload) => {
      console.log('[FCM] Foreground notification received:', payload);
      const title = payload.notification?.title || 'DPS Sharjah Notification';
      const body = payload.notification?.body || 'New update regarding your item.';
      sendBrowserNotification(title, { body, tag: 'dps-fcm-foreground' });
    });

    return messagingInstance;
  } catch (err) {
    console.warn('Failed to initialize Firebase Cloud Messaging:', err);
    return null;
  }
};

// Check current browser notification permission
export const getNotificationPermissionStatus = (): NotificationPermission | 'unsupported' => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
};

// Request browser notification permission and FCM registration token
export const requestNotificationPermission = async (): Promise<boolean> => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const messaging = await initFCM();
      if (messaging) {
        try {
          // Attempt to retrieve registration token
          const token = await getToken(messaging, {
            vapidKey: 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjZJuYHi3_bWGbTO65VWR2eqSm6WA',
          }).catch(() => null);

          if (token) {
            console.log('[FCM] Device registration token acquired:', token.slice(0, 16) + '...');
          }
        } catch {
          // Token retrieval optional in development
        }
      }
      return true;
    }
    return false;
  } catch (err) {
    console.warn('Failed to request notification permission:', err);
    return false;
  }
};

// Play a subtle notification chime
const playNotificationSound = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880.00, ctx.currentTime + 0.1); // A5
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {
    // Audio optional
  }
};

// Send a real-time native browser notification
export const sendBrowserNotification = async (
  title: string,
  options?: NotificationOptions
): Promise<boolean> => {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }

  if (Notification.permission !== 'granted') {
    return false;
  }

  try {
    playNotificationSound();

    const notifOptions: NotificationOptions = {
      icon: '/favicon.ico',
      badge: '/favicon.ico',
      ...options,
    };

    // Use service worker notification if available for better OS integration
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.getRegistration('/firebase-messaging-sw.js');
        if (registration) {
          await registration.showNotification(title, notifOptions);
          return true;
        }
      } catch {
        // Fallback to standard Notification constructor
      }
    }

    new Notification(title, notifOptions);
    return true;
  } catch (err) {
    console.warn('Error displaying native browser notification:', err);
    return false;
  }
};
