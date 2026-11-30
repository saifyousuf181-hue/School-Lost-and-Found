import React from 'react';
import { useAuth } from '../context/AuthContext';
import { DPSLogo } from './common/DPSLogo';
import { Loader2 } from 'lucide-react';

interface LoadingScreenProps {
  message?: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ 
  message = 'Initializing Delhi Private School Sharjah...' 
}) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-900 text-white select-none">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center max-w-sm px-6 text-center animate-fade-in">
        <div className="mb-6 relative">
          <div className="absolute -inset-3 bg-blue-500/20 rounded-2xl blur-lg animate-pulse" />
          <DPSLogo size="xl" showText={false} className="relative z-10" />
        </div>

        <h2 className="text-xl font-bold tracking-tight text-white font-heading">
          Delhi Private School Sharjah
        </h2>
        <p className="text-xs uppercase tracking-widest text-blue-300 font-semibold mt-1">
          Smart Lost & Found
        </p>

        <div className="mt-8 flex items-center gap-3 text-slate-300 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-blue-400" />
          <span>{message}</span>
        </div>

        <div className="mt-12 w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
          <div className="w-full h-full bg-gradient-to-r from-blue-500 to-indigo-500 animate-[loading-bar_1.5s_infinite]" />
        </div>

        <p className="mt-4 text-[11px] text-slate-500 font-mono">
          Secure Educational Portal &bull; SSL/TLS Active
        </p>
      </div>
    </div>
  );
};
