import React from 'react';
import { motion } from 'motion/react';

interface DPSLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
}

export const DPSLogo: React.FC<DPSLogoProps> = ({ 
  className = '', 
  size = 'md',
  showText = true 
}) => {
  const sizeMap = {
    sm: 'w-7 h-7',
    md: 'w-10 h-10',
    lg: 'w-14 h-14',
    xl: 'w-20 h-20',
  };

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {/* Official Delhi Private School Sharjah Emblem in Green and White Theme */}
      <motion.div 
        whileHover={{ scale: 1.05 }}
        className={`relative shrink-0 ${sizeMap[size]} rounded-2xl bg-gradient-to-br from-emerald-800 via-green-700 to-emerald-950 p-1.5 shadow-md border border-emerald-400/30 flex items-center justify-center overflow-hidden group`}
      >
        {/* Subtle shield/crest background lines */}
        <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:6px_6px] opacity-25" />
        
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full fill-none drop-shadow"
          aria-hidden="true"
        >
          {/* Shield Boundary */}
          <path
            d="M 50,6 L 86,18 C 86,52 74,78 50,94 C 26,78 14,52 14,18 Z"
            fill="#064e3b"
            stroke="#6ee7b7"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          {/* Inner Crest Line */}
          <path
            d="M 50,13 L 80,23 C 80,50 70,72 50,86 C 30,72 20,50 20,23 Z"
            fill="#047857"
            stroke="#a7f3d0"
            strokeWidth="1.5"
          />
          {/* School Torch / Lamp of Knowledge Motif */}
          {/* Flame */}
          <path
            d="M 50,22 Q 43,33 50,42 Q 57,33 50,22 Z"
            fill="#F59E0B"
          />
          <path
            d="M 50,26 Q 46,33 50,38 Q 54,33 50,26 Z"
            fill="#FEF3C7"
          />
          {/* Torch Bowl */}
          <path
            d="M 40,42 C 40,48 60,48 60,42 Z"
            fill="#d1fae5"
            stroke="#6ee7b7"
            strokeWidth="1.5"
          />
          {/* Torch Stem */}
          <path
            d="M 47,48 L 53,48 L 51,60 L 49,60 Z"
            fill="#a7f3d0"
          />
          {/* Open Book of Learning */}
          <path
            d="M 32,67 Q 50,63 50,71 Q 50,63 68,67 L 68,77 Q 50,73 50,81 Q 50,73 32,77 Z"
            fill="#FFFFFF"
            stroke="#065f46"
            strokeWidth="1.5"
          />
          {/* Center Dividing Spine */}
          <line x1="50" y1="71" x2="50" y2="81" stroke="#065f46" strokeWidth="1.5" />
          
          {/* Star of Excellence */}
          <circle cx="50" cy="53" r="2" fill="#FBBF24" />
        </svg>
      </motion.div>

      {showText && (
        <div className="flex flex-col leading-tight select-none">
          <span className="font-heading font-extrabold text-slate-900 dark:text-white tracking-tight text-base sm:text-lg flex items-center gap-1.5">
            DPS Sharjah
          </span>
          <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 truncate tracking-wide">
            Smart Lost & Found
          </span>
        </div>
      )}
    </div>
  );
};
