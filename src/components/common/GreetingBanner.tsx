import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Clock, ShieldCheck, UserCheck, GraduationCap, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface GreetingBannerProps {
  title?: string;
  subtitle?: string;
}

export const GreetingBanner: React.FC<GreetingBannerProps> = ({ 
  title, 
  subtitle 
}) => {
  const { role } = useAuth();
  const [timeStr, setTimeStr] = useState<string>('');
  const [dateStr, setDateStr] = useState<string>('');
  const [greeting, setGreeting] = useState<string>('Good Day');

  React.useEffect(() => {
    const updateTimeAndGreeting = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
      setDateStr(
        now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
      );

      const hour = now.getHours();
      if (hour >= 5 && hour < 12) {
        setGreeting('Good Morning');
      } else if (hour >= 12 && hour < 17) {
        setGreeting('Good Afternoon');
      } else if (hour >= 17 && hour < 21) {
        setGreeting('Good Evening');
      } else {
        setGreeting('Good Night');
      }
    };

    updateTimeAndGreeting();
    const interval = setInterval(updateTimeAndGreeting, 1000);
    return () => clearInterval(interval);
  }, []);

  const roleLabel = role === 'ADMIN' ? 'Admin' : role === 'TEACHER' ? 'Teacher' : 'Student';

  const roleBadge = () => {
    switch (role) {
      case 'ADMIN':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100/90 dark:bg-emerald-950/80 text-emerald-950 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700/60 shadow-xs">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            Administrative Authority
          </span>
        );
      case 'TEACHER':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-teal-100/90 dark:bg-teal-950/80 text-teal-950 dark:text-teal-200 border border-teal-300 dark:border-teal-700/60 shadow-xs">
            <UserCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            Faculty / Staff Member
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/90 dark:bg-slate-800/90 text-emerald-900 dark:text-emerald-300 border border-emerald-200 dark:border-slate-700 shadow-xs">
            <GraduationCap className="w-3.5 h-3.5 text-emerald-600" />
            Student Account
          </span>
        );
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: -15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-800 via-green-700 to-emerald-900 p-6 sm:p-8 text-white shadow-xl shadow-emerald-950/15"
    >
      {/* Dynamic ambient pulse orbs */}
      <div className="absolute -right-12 -bottom-12 w-64 h-64 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none animate-pulse-subtle" />
      <div className="absolute top-0 right-1/3 w-48 h-48 rounded-full bg-green-300/10 blur-2xl pointer-events-none" />

      {/* Subtle school crest watermark */}
      <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
        <svg className="w-36 h-36 fill-current text-white" viewBox="0 0 100 100">
          <path d="M 50,6 L 86,18 C 86,52 74,78 50,94 C 26,78 14,52 14,18 Z" />
        </svg>
      </div>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 mb-2.5">
            {roleBadge()}
            <span className="text-xs text-emerald-100 font-medium">DPS Sharjah</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-heading text-white">
            {title ? title : `${greeting}, ${roleLabel}`}
          </h1>

          <p className="mt-1 text-xs sm:text-sm text-emerald-100 max-w-xl font-normal leading-relaxed opacity-95">
            {subtitle ? subtitle : 'Delhi Private School Sharjah Smart Lost & Found. Search, report, and recover personal belongings across the campus.'}
          </p>
        </div>

        {/* Local time widget */}
        <motion.div 
          whileHover={{ scale: 1.02 }}
          className="shrink-0 flex items-center gap-3.5 bg-white/15 dark:bg-black/20 backdrop-blur-md px-4 py-3 rounded-2xl border border-white/20 shadow-inner"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-500/40 flex items-center justify-center">
            <Clock className="w-5 h-5 text-emerald-100" />
          </div>
          <div>
            <div className="text-base sm:text-lg font-bold font-mono tracking-tight text-white">
              {timeStr || 'Loading...'}
            </div>
            <div className="text-xs text-emerald-200 truncate max-w-[160px]">
              {dateStr}
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};
