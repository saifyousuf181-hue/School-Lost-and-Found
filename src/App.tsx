import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from './lib/firebase';
import { LostFoundItem } from './types';
import { motion, AnimatePresence, type Variants } from 'motion/react';

// Components
import { LoadingScreen } from './components/LoadingScreen';
import { AuthModal } from './components/auth/AuthModal';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { GreetingBanner } from './components/common/GreetingBanner';
import { Directory } from './components/items/Directory';
import { ReportItem } from './components/items/ReportItem';
import { MyReports } from './components/items/MyReports';
import { QRScanner } from './components/qr/QRScanner';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { AuditLogs } from './components/admin/AuditLogs';
import { SettingsPage } from './components/SettingsPage';
import { LegalViews } from './components/LegalViews';
import { CookieConsentModal } from './components/CookieConsentModal';
import { ErrorView, ErrorType } from './components/common/ErrorView';
import { ItemCard } from './components/items/ItemCard';
import { AnnouncementCenter } from './components/announcements/AnnouncementCenter';
import { UrgentBroadcastBanner } from './components/announcements/UrgentBroadcastBanner';
import { RecentlyScannedList, ScannedItemRecord } from './components/qr/RecentlyScannedList';
import { playScanSuccessSound } from './lib/sound';

const VALID_TABS = [
  'directory',
  'announcements',
  'report',
  'scanner',
  'my-reports',
  'admin',
  'audit-logs',
  'settings',
  'privacy',
  'terms',
];

// Framer Motion staggered fade-in animation variants for main content transitions
const mainContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.05,
    },
  },
  exit: {
    opacity: 0,
    y: -8,
    transition: {
      duration: 0.2,
      ease: 'easeInOut',
    },
  },
};

const staggeredItemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
    },
  },
};

export default function App() {
  const { currentUser, role, isRoleVerified, validatePrivilege, loading } = useAuth();
  const { success, error } = useToast();

  const [activeTab, setActiveTab] = useState<string>('directory');
  const [errorState, setErrorState] = useState<{ type: ErrorType; message?: string } | null>(null);
  
  // Single item detail viewer from QR scan or directory click
  const [scannedItem, setScannedItem] = useState<LostFoundItem | null>(null);

  // Recently Scanned items session history (last 5 items)
  const [recentScans, setRecentScans] = useState<ScannedItemRecord[]>(() => {
    try {
      const saved = localStorage.getItem('dps_recent_scans');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const addRecentScan = (item: LostFoundItem) => {
    setRecentScans((prev) => {
      const newRecord: ScannedItemRecord = { ...item, scannedAt: Date.now() };
      const filtered = prev.filter((i) => i.id !== item.id);
      const updated = [newRecord, ...filtered].slice(0, 5);
      try {
        localStorage.setItem('dps_recent_scans', JSON.stringify(updated));
      } catch {
        // storage disabled or quota exceeded
      }
      return updated;
    });
  };

  const handleClearRecentScans = () => {
    setRecentScans([]);
    try {
      localStorage.removeItem('dps_recent_scans');
    } catch {
      // ignore
    }
  };

  // Tab switch with strict Role Enforcement & 404 validation
  const handleTabChange = (newTab: string) => {
    setErrorState(null);
    setScannedItem(null);

    const cleanTab = newTab.replace(/^#\/?/, '').trim();

    // Default empty route redirects to directory
    if (!cleanTab || cleanTab === '') {
      setActiveTab('directory');
      window.location.hash = 'directory';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Check if the tab is an undefined / invalid route
    if (!VALID_TABS.includes(cleanTab)) {
      setErrorState({
        type: '404',
        message: `The requested path "#${cleanTab}" does not correspond to any valid page in Delhi Private School Sharjah Hub.`,
      });
      return;
    }

    // SECURITY CHECK: Instantly block if discrepancy detected or role not verified as ADMIN
    if ((cleanTab === 'admin' || cleanTab === 'audit-logs') && (!isRoleVerified || !validatePrivilege('ADMIN'))) {
      setErrorState({
        type: '403',
        message: 'Security Violation: The Administrative Hub and Security Audit Logs are strictly limited to verified DPS Sharjah administrators. Students and Teachers cannot view claim approvals, user management, or audit logs.',
      });
      return;
    }

    setActiveTab(cleanTab);
    window.location.hash = cleanTab;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Handle URL hash changes or routing with default 404 catch-all
  useEffect(() => {
    const handleHash = () => {
      const rawHash = window.location.hash;
      if (!rawHash) {
        handleTabChange('directory');
        return;
      }
      const hash = rawHash.replace(/^#\/?/, '').trim();
      handleTabChange(hash);
    };

    // Initial check
    handleHash();

    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, [role, isRoleVerified, validatePrivilege]);

  // QR scan handler: lookup item by QR code in real Firestore
  const handleQRScanResult = async (scannedText: string) => {
    try {
      const itemsRef = collection(db, 'items');
      const q = query(itemsRef, where('qrCodeId', '==', scannedText.trim()));
      const snap = await getDocs(q);

      if (!snap.empty) {
        const itemDoc = snap.docs[0];
        const itemData = { id: itemDoc.id, ...(itemDoc.data() as Omit<LostFoundItem, 'id'>) };
        playScanSuccessSound();
        addRecentScan(itemData);
        setScannedItem(itemData);
        success('Item Located', `Found matching DPS record: "${itemData.name}"`);
      } else {
        // Also check by raw document ID fallback
        const idQuery = query(itemsRef, where('__name__', '==', scannedText.trim()));
        const idSnap = await getDocs(idQuery);
        if (!idSnap.empty) {
          const docItem = idSnap.docs[0];
          const itemData = { id: docItem.id, ...(docItem.data() as Omit<LostFoundItem, 'id'>) };
          playScanSuccessSound();
          addRecentScan(itemData);
          setScannedItem(itemData);
          success('Item Located', `Verified item record.`);
        } else {
          setErrorState({
            type: 'qr',
            message: `No item found for barcode identifier: "${scannedText}". It may not belong to the DPS Sharjah Lost & Found registry.`,
          });
        }
      }
    } catch (err: unknown) {
      setErrorState({
        type: 'database',
        message: 'Unable to query item registry from cloud database.',
      });
    }
  };

  // 1. Loading screen while Firebase auth is restoring
  if (loading) {
    return <LoadingScreen message="Securing session & verifying DPS Sharjah credentials..." />;
  }

  // 2. Authentication Gateway: if unauthenticated, show AuthModal
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between">
        <AuthModal onSuccess={() => handleTabChange('directory')} />
        <CookieConsentModal />
      </div>
    );
  }

  // Helper to render the main tab view with fallback
  const renderTabContent = () => {
    switch (activeTab) {
      case 'directory':
        return <Directory onSelectItem={(item) => setScannedItem(item)} />;
      case 'announcements':
        return (
          <AnnouncementCenter
            onNavigateToAdminBroadcasts={() => handleTabChange('admin')}
          />
        );
      case 'report':
        return (
          <ReportItem
            onSuccessRedirect={() => {
              handleTabChange('my-reports');
            }}
          />
        );
      case 'scanner':
        return (
          <div className="space-y-6 max-w-2xl mx-auto py-2">
            <div className="text-center max-w-md mx-auto">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-heading">
                Campus QR Scanner
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Scan the barcode label affixed to any found item in Delhi Private School Sharjah.
              </p>
            </div>

            {/* Scanner Card */}
            <QRScanner onScanSuccess={handleQRScanResult} />

            {/* Recently Scanned Section */}
            <RecentlyScannedList
              recentItems={recentScans}
              onSelectItem={(item) => setScannedItem(item)}
              onClearHistory={handleClearRecentScans}
            />
          </div>
        );
      case 'my-reports':
        return <MyReports />;
      case 'admin':
        return role === 'ADMIN' ? (
          <AdminDashboard />
        ) : (
          <ErrorView
            type="403"
            customMessage="Restricted Area: Your account role does not have authorization to access the Administrative Hub."
            onNavigateHome={() => handleTabChange('directory')}
          />
        );
      case 'audit-logs':
        return role === 'ADMIN' ? (
          <AuditLogs />
        ) : (
          <ErrorView
            type="403"
            customMessage="Restricted Area: Security and Administrative Audit Logs are strictly confidential and restricted to authorized DPS Sharjah Administrators. Access has been denied."
            onNavigateHome={() => handleTabChange('directory')}
          />
        );
      case 'settings':
        return <SettingsPage />;
      case 'privacy':
        return <LegalViews view="privacy" />;
      case 'terms':
        return <LegalViews view="terms" />;
      default:
        // Dedicated 404 catch-all view
        return (
          <ErrorView
            type="404"
            customMessage={`No route corresponds to "#${activeTab}". Please return to the directory or dashboard.`}
            onNavigateHome={() => handleTabChange('directory')}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Top Navigation */}
      <Navbar activeTab={activeTab} onSelectTab={handleTabChange} />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Urgent School Broadcast Banner */}
        <UrgentBroadcastBanner onNavigateToAnnouncements={() => handleTabChange('announcements')} />

        {/* Error Boundary / Access Denied / 404 views / Main View with Staggered Fade-in */}
        <AnimatePresence mode="wait">
          {errorState ? (
            <motion.div
              key="error-boundary"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
            >
              <ErrorView
                type={errorState.type}
                customMessage={errorState.message}
                onNavigateHome={() => handleTabChange('directory')}
                onRetry={() => {
                  setErrorState(null);
                  handleTabChange(activeTab);
                }}
              />
            </motion.div>
          ) : scannedItem ? (
            /* Scanned Item Spotlight */
            <motion.div 
              key="scanned-item"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              className="max-w-md mx-auto space-y-4"
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider">
                  Scanned QR Inspection
                </span>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => setScannedItem(null)}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Scan Another
                </motion.button>
              </div>
              <ItemCard item={scannedItem} isScannedView={true} />
            </motion.div>
          ) : (
            /* Staggered Fade-In Page Switch Animation */
            <motion.div
              key={activeTab}
              variants={mainContainerVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="w-full space-y-6"
            >
              {/* Stagger item 1: Dynamic Local Greeting Banner */}
              {!['privacy', 'terms', 'settings'].includes(activeTab) && (
                <motion.div variants={staggeredItemVariants}>
                  <GreetingBanner />
                </motion.div>
              )}

              {/* Stagger item 2: Active Tab Content */}
              <motion.div variants={staggeredItemVariants}>
                {renderTabContent()}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Global Footer */}
      <Footer onNavigate={(tab) => handleTabChange(tab)} />

      {/* Cookie Consent Modal */}
      <CookieConsentModal />
    </div>
  );
}
