import React, { useState } from 'react';
import { MessageSquarePlus, Sparkles, Bug } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FloatingFeedbackButtonProps {
  onClick: () => void;
}

export const FloatingFeedbackButton: React.FC<FloatingFeedbackButtonProps> = ({ onClick }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-40 no-print print:hidden select-none">
      <motion.button
        type="button"
        whileHover={{ scale: 1.05, y: -2 }}
        whileTap={{ scale: 0.95 }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={onClick}
        aria-label="Report a bug or suggest an improvement to administration"
        className="group relative flex items-center gap-2 px-3.5 py-3 sm:px-4 sm:py-3 rounded-full bg-gradient-to-r from-emerald-600 via-green-600 to-emerald-700 text-white shadow-xl shadow-emerald-950/25 border-2 border-emerald-400/40 hover:border-white transition-all cursor-pointer"
      >
        {/* Subtle ambient pulse ring */}
        <span className="absolute -inset-1 rounded-full bg-emerald-500/30 animate-pulse-subtle pointer-events-none" />

        {/* Icon */}
        <div className="relative z-10 flex items-center justify-center">
          <MessageSquarePlus className="w-5 h-5 text-white transition-transform group-hover:rotate-6" />
        </div>

        {/* Text Label */}
        <span className="relative z-10 text-xs font-extrabold tracking-wide hidden sm:inline-block">
          Feedback / Bug
        </span>

        {/* Tooltip on Mobile or Hover */}
        <AnimatePresence>
          {isHovered && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute bottom-full right-0 mb-3 px-3 py-1.5 rounded-xl bg-slate-900/95 text-white text-[11px] font-semibold whitespace-nowrap shadow-lg border border-slate-700 pointer-events-none flex items-center gap-1.5"
            >
              <Bug className="w-3.5 h-3.5 text-rose-400" />
              <span>Report bug or suggest an improvement</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.button>
    </div>
  );
};
