import React, { useState } from 'react';
import { 
  MapPin, 
  Compass, 
  Layers, 
  Building2, 
  Maximize2, 
  Minimize2, 
  Sparkles,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { SchoolLocation } from '../../types';

interface CampusLocationMiniMapProps {
  location: SchoolLocation | string;
  itemType?: 'LOST' | 'FOUND';
  itemName?: string;
  compact?: boolean;
}

interface CampusZoneInfo {
  id: string;
  matchNames: string[];
  name: string;
  wing: string;
  gridArea: string; // Tailwind grid placement
  coords: { x: number; y: number }; // percentage for SVG
  icon: string;
  description: string;
}

const CAMPUS_ZONES: CampusZoneInfo[] = [
  {
    id: 'sports',
    matchNames: ['Sports Ground', 'Main Playground', 'Playground', 'Sports Field'],
    name: 'Sports Ground & Main Playground',
    wing: 'Outdoor North Zone',
    gridArea: 'col-span-2 row-span-1',
    coords: { x: 74, y: 18 },
    icon: '⚽',
    description: 'Athletic tracks, cricket turf, football pitch & open playgrounds.',
  },
  {
    id: 'labs',
    matchNames: ['Science Labs', 'Physics Lab', 'Chemistry Lab', 'Biology Lab'],
    name: 'Science Labs Wing',
    wing: 'West Tech Wing • Floor 2',
    gridArea: 'col-span-1 row-span-1',
    coords: { x: 22, y: 18 },
    icon: '🔬',
    description: 'Physics, Chemistry, and STEAM discovery laboratories.',
  },
  {
    id: 'computers',
    matchNames: ['Computer Labs', 'IT Lab', 'ICT Center'],
    name: 'Computer & Robotics Labs',
    wing: 'Central Innovation Wing • Floor 1',
    gridArea: 'col-span-1 row-span-1',
    coords: { x: 48, y: 18 },
    icon: '💻',
    description: 'Computing suites, robotics station, and server facilities.',
  },
  {
    id: 'block-a',
    matchNames: ['Classroom Block A', 'Block A'],
    name: 'Classroom Block A',
    wing: 'East Wing • Primary Section',
    gridArea: 'col-span-1 row-span-1',
    coords: { x: 78, y: 48 },
    icon: '🏫',
    description: 'Grades 1 to 5 classrooms, activity rooms, and primary staffrooms.',
  },
  {
    id: 'reception',
    matchNames: ['Main Reception', 'Admin Block', 'Reception', 'Administration'],
    name: 'Main Reception & Admin',
    wing: 'Central Campus • Ground Floor',
    gridArea: 'col-span-1 row-span-1',
    coords: { x: 48, y: 48 },
    icon: '🏛️',
    description: 'Principal office, central lost property depot & visitors reception.',
  },
  {
    id: 'library',
    matchNames: ['Library', 'Central Library', 'Reading Hall'],
    name: 'Central School Library',
    wing: 'West Wing • Floor 1',
    gridArea: 'col-span-1 row-span-1',
    coords: { x: 20, y: 48 },
    icon: '📚',
    description: 'Quiet study halls, reference stacks, and lending counters.',
  },
  {
    id: 'block-b',
    matchNames: ['Classroom Block B', 'Block B'],
    name: 'Classroom Block B',
    wing: 'East Wing • Middle Section',
    gridArea: 'col-span-1 row-span-1',
    coords: { x: 78, y: 78 },
    icon: '🎒',
    description: 'Grades 6 to 8 classrooms, language labs, and middle wing staffroom.',
  },
  {
    id: 'cafeteria',
    matchNames: ['Cafeteria', 'Canteen', 'Dining Hall'],
    name: 'Main Dining & Cafeteria',
    wing: 'Central South Hall',
    gridArea: 'col-span-1 row-span-1',
    coords: { x: 48, y: 78 },
    icon: '🥪',
    description: 'Student dining hall, indoor refreshment counters, and seating bays.',
  },
  {
    id: 'block-c',
    matchNames: ['Classroom Block C', 'Block C'],
    name: 'Classroom Block C',
    wing: 'West Wing • Senior Section',
    gridArea: 'col-span-1 row-span-1',
    coords: { x: 20, y: 78 },
    icon: '🎓',
    description: 'Senior secondary classrooms (Grades 9-12) & exam coordination chambers.',
  },
  {
    id: 'buses',
    matchNames: ['School Bus Yard', 'Bus Bay', 'Transport Yard'],
    name: 'School Bus Yard & Transport Bay',
    wing: 'Perimeter Gate 3',
    gridArea: 'col-span-3 row-span-1',
    coords: { x: 48, y: 92 },
    icon: '🚌',
    description: 'Campus transport depot, bus bays 1-45, and student boarding zones.',
  },
];

export const CampusLocationMiniMap: React.FC<CampusLocationMiniMapProps> = ({
  location,
  itemType = 'FOUND',
  itemName,
  compact = false,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Find matching zone
  const activeZone = CAMPUS_ZONES.find((z) => 
    z.matchNames.some((n) => location.toLowerCase().includes(n.toLowerCase())) ||
    location.toLowerCase().includes(z.name.toLowerCase())
  ) || {
    id: 'general',
    name: location,
    wing: 'General DPS Campus Area',
    coords: { x: 50, y: 50 },
    icon: '📍',
    description: 'Reported on Delhi Private School Sharjah premises.',
  };

  const isLost = itemType === 'LOST';
  const themeColor = isLost ? 'rose' : 'emerald';

  return (
    <div className="w-full rounded-2xl overflow-hidden border border-emerald-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 shadow-xs">
      {/* Header bar */}
      <div className="px-3 py-2 bg-white dark:bg-slate-800/90 border-b border-emerald-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`p-1 rounded-lg ${isLost ? 'bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400' : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400'}`}>
            <Compass className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '24s' }} />
          </span>
          <div className="min-w-0">
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 block leading-tight">
              Last Seen Location Indicator
            </span>
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block">
              {location}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title={isExpanded ? 'Collapse map view' : 'Expand full campus schematic'}
        >
          {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>

      {/* Campus Map Schematic */}
      <div className={`relative w-full ${isExpanded ? 'h-64' : 'h-36'} bg-slate-100/90 dark:bg-slate-950/80 transition-all duration-300 p-2 overflow-hidden select-none`}>
        {/* Subtle grid pattern background */}
        <div 
          className="absolute inset-0 opacity-15 dark:opacity-10 pointer-events-none"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, currentColor 1px, transparent 0)`,
            backgroundSize: '16px 16px',
          }}
        />

        {/* Compass Cardinal Points */}
        <span className="absolute top-1 left-2 text-[9px] font-mono font-bold text-slate-400/80 pointer-events-none">
          NORTH (Main Sports Turf)
        </span>
        <span className="absolute bottom-1 right-2 text-[9px] font-mono font-bold text-slate-400/80 pointer-events-none">
          GATE 1 & 3
        </span>

        {/* Building Blocks Representation */}
        <div className="absolute inset-2 grid grid-cols-3 grid-rows-3 gap-1.5 opacity-90">
          {CAMPUS_ZONES.slice(0, 9).map((zone) => {
            const isMatch = zone.id === activeZone.id;
            return (
              <div
                key={zone.id}
                className={`relative rounded-xl border flex flex-col items-center justify-center p-1 text-center transition-all ${
                  isMatch
                    ? isLost
                      ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-400 dark:border-rose-600 shadow-md ring-2 ring-rose-500/20 z-20'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 shadow-md ring-2 ring-emerald-500/20 z-20'
                    : 'bg-white/80 dark:bg-slate-800/60 border-slate-200/60 dark:border-slate-700/50 opacity-60'
                }`}
              >
                <span className="text-xs">{zone.icon}</span>
                <span className={`text-[9px] font-bold line-clamp-1 mt-0.5 ${
                  isMatch 
                    ? isLost ? 'text-rose-700 dark:text-rose-300 font-extrabold' : 'text-emerald-700 dark:text-emerald-300 font-extrabold'
                    : 'text-slate-600 dark:text-slate-400'
                }`}>
                  {zone.name.replace('Classroom ', '').replace(' & Main Playground', '').replace(' & Transport Bay', '')}
                </span>

                {/* Pulsating Target Radar if this is the Last Seen Location */}
                {isMatch && (
                  <>
                    <span className={`absolute -top-1 -right-1 flex h-3 w-3`}>
                      <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                        isLost ? 'bg-rose-500' : 'bg-emerald-500'
                      }`} />
                      <span className={`relative inline-flex rounded-full h-3 w-3 ${
                        isLost ? 'bg-rose-600' : 'bg-emerald-600'
                      }`} />
                    </span>
                    <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap">
                      <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase tracking-wider text-white shadow-xs ${
                        isLost ? 'bg-rose-600' : 'bg-emerald-600'
                      }`}>
                        Last Seen
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Info footer */}
      <div className="px-3 py-1.5 bg-white/90 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[10px] text-slate-500">
        <span className="flex items-center gap-1 font-medium truncate">
          <MapPin className={`w-3 h-3 shrink-0 ${isLost ? 'text-rose-600' : 'text-emerald-600'}`} />
          <span className="truncate">Zone: {activeZone.wing || 'DPS Sharjah Campus'}</span>
        </span>
        <span className="text-slate-400 text-[9px] shrink-0 font-mono">
          DPS Sharjah GIS
        </span>
      </div>
    </div>
  );
};
