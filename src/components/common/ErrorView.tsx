import React from 'react';
import { 
  ShieldAlert, 
  SearchX, 
  WifiOff, 
  Database, 
  CameraOff, 
  QrCode, 
  UploadCloud, 
  Clock, 
  Home, 
  RotateCcw,
  AlertTriangle,
  Compass
} from 'lucide-react';
import { motion } from 'motion/react';

export type ErrorType = 
  | '404' 
  | '403' 
  | 'network' 
  | 'database' 
  | 'auth' 
  | 'camera' 
  | 'qr' 
  | 'upload' 
  | 'session';

interface ErrorViewProps {
  type: ErrorType;
  customMessage?: string;
  onNavigateHome?: () => void;
  onRetry?: () => void;
}

export const ErrorView: React.FC<ErrorViewProps> = ({
  type,
  customMessage,
  onNavigateHome,
  onRetry,
}) => {
  const getDetails = () => {
    switch (type) {
      case '404':
        return {
          code: '404 - NOT FOUND',
          title: 'Page Not Found',
          description:
            customMessage ||
            'The requested section, hash route, or item identifier does not exist in the Delhi Private School Sharjah Hub. It may have been relocated, resolved, or mistyped.',
          icon: <Compass className="w-14 h-14 text-emerald-600 dark:text-emerald-400" />,
          color: 'emerald',
          buttonText: 'Return to Dashboard',
        };
      case '403':
        return {
          code: '403 - FORBIDDEN',
          title: 'Administrative Authority Required',
          description:
            customMessage ||
            'You do not have administrative credentials to access this section of Delhi Private School Sharjah Hub. Student and Teacher accounts are strictly blocked from the administrative panel, claims verification, and audit logs by security policy.',
          icon: <ShieldAlert className="w-14 h-14 text-rose-500 animate-pulse" />,
          color: 'rose',
          buttonText: 'Return to Dashboard',
        };
      case 'network':
        return {
          code: 'NET_OFFLINE',
          title: 'Network Connection Lost',
          description:
            customMessage ||
            'Unable to reach cloud servers. Please check your internet connection or DPS campus Wi-Fi network.',
          icon: <WifiOff className="w-14 h-14 text-amber-500" />,
          color: 'amber',
          buttonText: 'Return to Dashboard',
        };
      case 'database':
        return {
          code: 'DB_SYNC_FAIL',
          title: 'Database Synchronization Error',
          description:
            customMessage ||
            'Failed to retrieve records from Firebase Firestore. Cloud security validation or network timeout occurred.',
          icon: <Database className="w-14 h-14 text-rose-500" />,
          color: 'rose',
          buttonText: 'Return to Dashboard',
        };
      case 'camera':
        return {
          code: 'CAM_PERMISSION',
          title: 'Camera Access Denied or Unavailable',
          description:
            customMessage ||
            'Camera permission was denied in your browser settings. Please grant video access or switch to QR Image Upload.',
          icon: <CameraOff className="w-14 h-14 text-amber-500" />,
          color: 'amber',
          buttonText: 'Return to Dashboard',
        };
      case 'qr':
        return {
          code: 'QR_INVALID',
          title: 'Invalid or Unrecognized QR Code',
          description:
            customMessage ||
            'The scanned barcode does not match any registered item in Delhi Private School Sharjah Hub.',
          icon: <QrCode className="w-14 h-14 text-rose-500" />,
          color: 'rose',
          buttonText: 'Return to Dashboard',
        };
      case 'upload':
        return {
          code: 'STORAGE_ERR',
          title: 'Image Upload Failed',
          description:
            customMessage ||
            'The uploaded photo could not be safely stored. Ensure the file is under 5MB and in PNG, JPG, or WEBP format.',
          icon: <UploadCloud className="w-14 h-14 text-rose-500" />,
          color: 'rose',
          buttonText: 'Return to Dashboard',
        };
      case 'session':
        return {
          code: 'SESSION_EXPIRED',
          title: 'Authentication Session Expired',
          description:
            customMessage ||
            'Your session token has timed out for school security compliance. Please log back in to continue.',
          icon: <Clock className="w-14 h-14 text-emerald-500" />,
          color: 'emerald',
          buttonText: 'Return to Dashboard',
        };
      default:
        return {
          code: 'ERROR',
          title: 'An Unexpected Issue Occurred',
          description: customMessage || 'Please try again or contact the school administrative office.',
          icon: <AlertTriangle className="w-14 h-14 text-slate-500" />,
          color: 'slate',
          buttonText: 'Return to Dashboard',
        };
    }
  };

  const details = getDetails();

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.96, y: 15 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 sm:p-12 max-w-lg w-full shadow-2xl relative overflow-hidden">
        
        {/* Animated ambient background ring */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-44 h-44 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none animate-pulse-subtle" />
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-44 h-44 bg-green-500/10 rounded-full blur-2xl pointer-events-none animate-pulse-subtle" />

        <div className="flex justify-center mb-6">
          <motion.div 
            animate={{ rotate: type === '404' ? [0, 10, -10, 0] : [0, 0] }}
            transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
            className="p-5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 dark:border-emerald-800/50 shadow-inner"
          >
            {details.icon}
          </motion.div>
        </div>

        <span className="inline-block px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-[11px] font-mono font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-2">
          {details.code}
        </span>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1 font-heading tracking-tight">
          {details.title}
        </h2>

        <p className="mt-3 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
          {details.description}
        </p>

        {type === '403' && (
          <div className="mt-5 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-[11px] text-rose-800 dark:text-rose-300 text-left">
            <span className="font-bold block mb-0.5">Campus Security Notice:</span>
            Unsolicited attempts to access administrative panels, audit records, or approve student claims are monitored and logged to prevent unauthorized system tamper.
          </div>
        )}

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
          {onRetry && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onRetry}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Try Again
            </motion.button>
          )}

          {onNavigateHome && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={onNavigateHome}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              {details.buttonText}
            </motion.button>
          )}
        </div>

      </div>
    </motion.div>
  );
};
