// Service Worker for Firebase Cloud Messaging (Decoupled Zero-Trust Architecture)
// Dynamically fetches infrastructure parameters from server context at runtime
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.22.0/firebase-messaging-compat.js');

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

let isInitialized = false;

// Dynamically initialize messaging through server configuration injection
async function initializeMessaging() {
  if (isInitialized) return;

  try {
    // Read parameters from registration query string or server API endpoint
    let config = null;
    const urlParams = new URLSearchParams(self.location.search);
    
    if (urlParams.has('projectId') && urlParams.has('apiKey')) {
      config = {
        apiKey: urlParams.get('apiKey'),
        authDomain: urlParams.get('authDomain'),
        projectId: urlParams.get('projectId'),
        storageBucket: urlParams.get('storageBucket'),
        messagingSenderId: urlParams.get('messagingSenderId'),
        appId: urlParams.get('appId'),
      };
    } else {
      // Dynamic fetch from server-side configuration gateway
      const res = await fetch('/api/config');
      if (res.ok) {
        config = await res.json();
      }
    }

    if (config && config.apiKey && config.projectId) {
      if (!firebase.apps.length) {
        firebase.initializeApp(config);
      }

      const messaging = firebase.messaging();

      messaging.onBackgroundMessage((payload) => {
        const notificationTitle = payload.notification?.title || 'DPS Sharjah Lost & Found';
        const notificationOptions = {
          body: payload.notification?.body || 'New campus update regarding your item report.',
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: payload.data?.tag || 'dps-notification',
          data: payload.data || {},
        };

        self.registration.showNotification(notificationTitle, notificationOptions);
      });

      isInitialized = true;
    }
  } catch (err) {
    // Fail silently in service worker context without leaking configuration details
    console.warn('[ServiceWorker] Background messaging initialization deferred.');
  }
}

// Listen for direct runtime configuration broadcasts from the main client thread
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'INITIALIZE_FCM_CONFIG' && event.data.config) {
    if (!firebase.apps.length) {
      try {
        firebase.initializeApp(event.data.config);
        const messaging = firebase.messaging();
        messaging.onBackgroundMessage((payload) => {
          const notificationTitle = payload.notification?.title || 'DPS Sharjah Lost & Found';
          const notificationOptions = {
            body: payload.notification?.body || 'New campus update regarding your item report.',
            icon: '/favicon.ico',
            badge: '/favicon.ico',
            tag: payload.data?.tag || 'dps-notification',
            data: payload.data || {},
          };
          self.registration.showNotification(notificationTitle, notificationOptions);
        });
        isInitialized = true;
      } catch (e) {
        // Handled
      }
    }
  }
});

// Trigger dynamic initialization on boot
initializeMessaging();
