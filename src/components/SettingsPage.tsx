import React, { useState } from 'react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { 
  Sun, 
  Moon, 
  Monitor, 
  Type, 
  Maximize2, 
  ShieldCheck, 
  User, 
  KeyRound, 
  Database,
  Cookie,
  FileText,
  Lock,
  Loader2,
  Check,
  Building,
  Info,
  LogOut
} from 'lucide-react';
import { AppFont, TextSize, Theme } from '../context/ThemeContext';
import { motion } from 'motion/react';

export const SettingsPage: React.FC = () => {
  const { 
    theme, 
    setTheme, 
    font, 
    setFont, 
    textSize, 
    setTextSize, 
    reducedMotion, 
    setReducedMotion, 
    setShowCookieModal 
  } = useTheme();

  const { currentUser, role, resetPassword, logout } = useAuth();
  const { success, error } = useToast();

  const [isResettingPass, setIsResettingPass] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handlePasswordReset = async () => {
    if (!currentUser?.email) return;
    setIsResettingPass(true);
    try {
      await resetPassword(currentUser.email);
      success('Password Reset Email Sent', `Verification instructions delivered to ${currentUser.email}.`);
    } catch (err: unknown) {
      error('Password Reset Failed', (err as Error)?.message || 'Could not send reset email.');
    } finally {
      setIsResettingPass(false);
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      success('Logged Out', 'You have been successfully signed out of DPS Sharjah Hub.');
    } catch (err: unknown) {
      error('Logout Failed', (err as Error)?.message || 'Could not sign out.');
    } finally {
      setIsLoggingOut(false);
    }
  };

  const fonts: { name: AppFont; label: string }[] = [
    { name: 'Montserrat/Inter', label: 'Montserrat (Official DPS Default)' },
    { name: 'Inter', label: 'Inter (Clean Technical)' },
    { name: 'Poppins', label: 'Poppins (Geometric)' },
    { name: 'Manrope', label: 'Manrope (Modern UI)' },
    { name: 'Nunito Sans', label: 'Nunito Sans (Rounded)' },
  ];

  const textSizes: { size: TextSize; label: string }[] = [
    { size: 'sm', label: 'Small (Compact)' },
    { size: 'base', label: 'Medium (Default)' },
    { size: 'lg', label: 'Large' },
    { size: 'xl', label: 'Extra Large (High Legibility)' },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white font-heading">
          Application Preferences & Settings
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Customize display themes, typography, accessibility, and security credentials.
        </p>
      </div>

      {/* 1. Appearance Section */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-6">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sun className="w-4 h-4 text-emerald-600" />
            Appearance & School Color Theme
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Defaulted to clean White & Green aesthetic matching Delhi Private School Sharjah's identity.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {(['light', 'dark', 'system'] as Theme[]).map((t) => (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              className={`p-3.5 rounded-xl border flex flex-col items-center gap-2 text-xs font-semibold capitalize transition-all ${
                theme === t
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 ring-2 ring-emerald-500/20 shadow-xs'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 hover:border-emerald-300'
              }`}
            >
              {t === 'light' && <Sun className="w-5 h-5 text-emerald-600" />}
              {t === 'dark' && <Moon className="w-5 h-5 text-indigo-400" />}
              {t === 'system' && <Monitor className="w-5 h-5 text-emerald-600" />}
              <span>{t} Mode</span>
            </motion.button>
          ))}
        </div>

        {/* Font Selector */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-2">
            <Type className="w-4 h-4 text-emerald-600" />
            Font Family
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {fonts.map((f) => (
              <button
                key={f.name}
                type="button"
                onClick={() => setFont(f.name)}
                className={`p-3 rounded-xl border text-left text-xs font-medium transition-all flex items-center justify-between ${
                  font === f.name
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                }`}
              >
                <span>{f.label}</span>
                {font === f.name && <Check className="w-4 h-4 text-emerald-600" />}
              </button>
            ))}
          </div>
        </div>

        {/* Text Size Scale */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center gap-2">
            <Maximize2 className="w-4 h-4 text-emerald-600" />
            Text Size Scaling
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {textSizes.map((s) => (
              <button
                key={s.size}
                type="button"
                onClick={() => setTextSize(s.size)}
                className={`p-2.5 rounded-xl border text-center text-xs font-semibold transition-all ${
                  textSize === s.size
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-bold'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Accessibility & Motion */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Accessibility Preferences
        </h3>

        <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Reduce Motion & Animations
            </p>
            <p className="text-[11px] text-slate-500">
              Minimizes transitions, sliding cards, and confetti animations for sensitive users.
            </p>
          </div>
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={(e) => setReducedMotion(e.target.checked)}
            className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Cookie & Data Storage Preferences
            </p>
            <p className="text-[11px] text-slate-500">
              Manage your local storage consent tokens for privacy control.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCookieModal(true)}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50"
          >
            Preferences
          </button>
        </div>
      </div>

      {/* 3. Account & Security & ICT Contact Info */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <User className="w-4 h-4 text-emerald-600" />
          Account & School Credentials
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px]">Authenticated Email</span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm mt-0.5 block truncate">
              {currentUser?.email || 'Guest'}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            <span className="text-slate-400 block text-[11px]">Authorized Campus Role</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400 text-sm mt-0.5 block">
              {role || 'STUDENT'}
            </span>
          </div>
        </div>

        {/* ICT Account Management Notice */}
        <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/40 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-slate-900 dark:text-white block mb-0.5">
              Account Provisioning & Role Inquiries:
            </span>
            To modify campus privileges, request new accounts, or transfer records, please contact (email / meet in person) the <strong>DPS Sharjah ICT Department</strong> (ict@msdpssharjah.com or Main Admin Wing).
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            Need to change your account password? A secure verification link will be sent to your email.
          </p>
          <button
            type="button"
            disabled={isResettingPass || !currentUser}
            onClick={handlePasswordReset}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
          >
            {isResettingPass ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <KeyRound className="w-3.5 h-3.5 text-emerald-600" />
            )}
            Send Password Reset Link
          </button>
        </div>
      </div>

      {/* 4. Session & Logout Card */}
      <div className="bg-white dark:bg-slate-900 border border-rose-100 dark:border-rose-950/40 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <LogOut className="w-4 h-4 text-rose-500" />
            Sign Out of Account
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md">
            Safely disconnect your active session on this device. You will need to sign in again to access role-based features.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          type="button"
          disabled={isLoggingOut}
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20 transition-all cursor-pointer shrink-0 disabled:opacity-50"
        >
          {isLoggingOut ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Signing out...</span>
            </>
          ) : (
            <>
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </>
          )}
        </motion.button>
      </div>
    </div>
  );
};
