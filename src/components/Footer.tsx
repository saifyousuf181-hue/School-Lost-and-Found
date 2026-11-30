import React from 'react';
import { DPSLogo } from './common/DPSLogo';
import { Shield, FileText, Cookie, Settings } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { motion } from 'motion/react';

interface FooterProps {
  onNavigate?: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const { setShowCookieModal } = useTheme();

  return (
    <footer className="mt-auto border-t border-emerald-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md text-slate-600 dark:text-slate-400 py-8 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        
        {/* Brand info */}
        <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
          <DPSLogo size="sm" showText={true} />
          <div className="sm:border-l sm:border-slate-300 dark:sm:border-slate-700 sm:pl-4 text-xs">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Delhi Private School Sharjah
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Industrial Area 16, Sharjah, United Arab Emirates
            </p>
          </div>
        </div>

        {/* Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => onNavigate?.('faq')}
            className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            FAQ & Help
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => onNavigate?.('privacy')}
            className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            Privacy Policy
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => onNavigate?.('terms')}
            className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
          >
            Terms & Conditions
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setShowCookieModal(true)}
            className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <Cookie className="w-3.5 h-3.5" />
            Cookie Preferences
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => onNavigate?.('settings')}
            className="hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            Preferences
          </motion.button>
        </div>

        {/* Version */}
        <div className="flex items-center gap-3 text-xs">
          <span className="text-[11px] font-mono text-emerald-800/60 dark:text-emerald-400/60">
            v2.7.0-prod
          </span>
        </div>

      </div>

      <div className="max-w-7xl mx-auto mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/60 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 gap-2">
        <p>&copy; {new Date().getFullYear()} Delhi Private School Sharjah. All rights reserved.</p>
        <p className="flex items-center gap-1 text-emerald-700/80 dark:text-emerald-400/80">
          Managed by DPS ICT Department & Administration
        </p>
      </div>
    </footer>
  );
};
