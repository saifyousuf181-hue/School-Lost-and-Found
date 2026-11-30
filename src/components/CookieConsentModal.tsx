import React from 'react';
import { useTheme } from '../context/ThemeContext';
import { Cookie, Shield, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const CookieConsentModal: React.FC = () => {
  const { showCookieModal, setShowCookieModal, cookies, setCookies } = useTheme();

  if (!showCookieModal) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.95 }}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl"
          role="dialog"
          aria-labelledby="cookie-title"
          aria-modal="true"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Cookie className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 id="cookie-title" className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                DPS Sharjah Privacy & Cookies
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                We use strictly essential local storage tokens for Firebase Authentication security and user interface preferences (theme, text size, and reduced motion). No third-party tracking or advertising cookies are utilized on this educational portal.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3 bg-slate-50 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Essential Security & Authentication
                </span>
                <p className="text-[11px] text-slate-500">Required for login sessions & Firestore security rules</p>
              </div>
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded">
                Always Active
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-700/60">
              <div>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Functional Interface Preferences
                </span>
                <p className="text-[11px] text-slate-500">Saves your theme, font size, and canvas drawing settings</p>
              </div>
              <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                Optional
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setCookies({ essential: true, functional: false, decided: true });
                setShowCookieModal(false);
              }}
              className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Essential Only
            </button>
            <button
              type="button"
              onClick={() => {
                setCookies({ essential: true, functional: true, decided: true });
                setShowCookieModal(false);
              }}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-all shadow-md shadow-blue-600/20"
            >
              Accept All Preferences
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
