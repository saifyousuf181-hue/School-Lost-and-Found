import React from 'react';
import { useAnnouncements } from '../../context/AnnouncementContext';
import { ShieldAlert, X, ArrowRight, BellRing } from 'lucide-react';
import { motion } from 'motion/react';

interface UrgentBroadcastBannerProps {
  onNavigateToAnnouncements: () => void;
}

export const UrgentBroadcastBanner: React.FC<UrgentBroadcastBannerProps> = ({
  onNavigateToAnnouncements,
}) => {
  const { urgentAnnouncement, dismissUrgent, markAsRead } = useAnnouncements();

  if (!urgentAnnouncement) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white shadow-lg shadow-rose-900/20 p-4 sm:p-5"
    >
      {/* Subtle pulse background animation */}
      <div className="absolute inset-0 bg-white/5 opacity-40 mix-blend-overlay pointer-events-none" />

      <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        
        {/* Left side: Icon & Text */}
        <div className="flex items-start gap-3.5 flex-1 min-w-0">
          <div className="p-2.5 rounded-xl bg-white/15 backdrop-blur-md shrink-0 shadow-inner">
            <ShieldAlert className="w-5 h-5 text-white animate-pulse" />
          </div>
          
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-0.5">
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white text-rose-700 shadow-xs">
                Urgent Campus Broadcast
              </span>
              <span className="text-[11px] text-rose-100/90 font-medium">
                {new Date(urgentAnnouncement.createdAt).toLocaleDateString()}
              </span>
            </div>
            
            <h4 className="text-sm sm:text-base font-bold text-white truncate font-heading">
              {urgentAnnouncement.title}
            </h4>
            <p className="text-xs text-rose-100 line-clamp-1 mt-0.5">
              {urgentAnnouncement.message}
            </p>
          </div>
        </div>

        {/* Right side: Action Buttons */}
        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => {
              markAsRead(urgentAnnouncement.id);
              onNavigateToAnnouncements();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white text-rose-700 hover:bg-rose-50 transition-colors shadow-xs cursor-pointer"
          >
            <span>View Full Alert</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="button"
            onClick={() => dismissUrgent(urgentAnnouncement.id)}
            className="p-1.5 rounded-xl text-rose-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>

      </div>
    </motion.div>
  );
};
