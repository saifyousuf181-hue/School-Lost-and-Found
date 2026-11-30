import React, { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, query, orderBy, deleteDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { logAuditEvent } from '../../lib/audit';
import { 
  LostFoundItem, 
  ItemCategory, 
  SchoolLocation, 
  ItemType, 
  ItemStatus 
} from '../../types';
import { ItemCard } from './ItemCard';
import { generateItemsReportPDF } from '../../lib/pdfExport';
import { 
  Search, 
  Download, 
  X, 
  FolderOpen, 
  ChevronLeft,
  ChevronRight,
  Clock,
  Building2,
  Tag,
  RotateCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Specific campus locations supported in registry
const SPECIFIC_LOCATIONS: (SchoolLocation | 'ALL')[] = [
  'ALL',
  'Classroom Block A',
  'Classroom Block B',
  'Classroom Block C',
  'Library',
  'Science Labs',
  'Computer Labs',
  'Main Reception',
  'School Bus Yard',
  'Sports Ground',
  'Cafeteria',
];

// Campus block definitions for intuitive school zone navigation
export interface SchoolBlockFilter {
  id: string;
  name: string;
  shortName: string;
  badge: string;
  icon: string;
  locations: SchoolLocation[];
}

export const SCHOOL_BLOCK_FILTERS: SchoolBlockFilter[] = [
  {
    id: 'ALL',
    name: 'All School Blocks',
    shortName: 'All Blocks',
    badge: 'Campus',
    icon: '🏫',
    locations: [],
  },
  {
    id: 'BLOCK_A',
    name: 'Classroom Block A',
    shortName: 'Block A (Primary)',
    badge: 'Primary',
    icon: '🅰️',
    locations: ['Classroom Block A'],
  },
  {
    id: 'BLOCK_B',
    name: 'Classroom Block B',
    shortName: 'Block B (Middle)',
    badge: 'Middle',
    icon: '🅱️',
    locations: ['Classroom Block B'],
  },
  {
    id: 'BLOCK_C',
    name: 'Classroom Block C',
    shortName: 'Block C (Senior)',
    badge: 'Senior',
    icon: '🅲',
    locations: ['Classroom Block C'],
  },
  {
    id: 'LIBRARY',
    name: 'Central School Library',
    shortName: 'Library',
    badge: 'Study',
    icon: '📚',
    locations: ['Library'],
  },
  {
    id: 'LABS',
    name: 'Science & Computer Labs',
    shortName: 'Labs Wing',
    badge: 'Tech',
    icon: '🔬',
    locations: ['Science Labs', 'Computer Labs'],
  },
  {
    id: 'SPORTS',
    name: 'Sports Ground & Playground',
    shortName: 'Sports Ground',
    badge: 'Outdoors',
    icon: '⚽',
    locations: ['Sports Ground'],
  },
  {
    id: 'RECEPTION',
    name: 'Main Reception & Admin',
    shortName: 'Reception',
    badge: 'Admin',
    icon: '🏛️',
    locations: ['Main Reception'],
  },
  {
    id: 'CAFETERIA',
    name: 'School Cafeteria',
    shortName: 'Cafeteria',
    badge: 'Dining',
    icon: '🥪',
    locations: ['Cafeteria'],
  },
  {
    id: 'BUS_YARD',
    name: 'School Bus Yard',
    shortName: 'Bus Yard',
    badge: 'Transport',
    icon: '🚌',
    locations: ['School Bus Yard'],
  },
];

// Category filters with icons
export interface CategoryFilterItem {
  id: ItemCategory | 'ALL';
  name: string;
  icon: string;
}

export const CATEGORY_FILTERS: CategoryFilterItem[] = [
  { id: 'ALL', name: 'All Categories', icon: '✨' },
  { id: 'Books & Notebooks', name: 'Books & Notebooks', icon: '📚' },
  { id: 'Bags & Backpacks', name: 'Bags & Backpacks', icon: '🎒' },
  { id: 'Water Bottles & Lunchboxes', name: 'Bottles & Lunchboxes', icon: '🍶' },
  { id: 'Electronics', name: 'Electronics', icon: '🎧' },
  { id: 'Clothing & Jackets', name: 'Clothing & Uniforms', icon: '👕' },
  { id: 'Sports Equipment', name: 'Sports Gear', icon: '⚽' },
  { id: 'Accessories', name: 'Accessories', icon: '👓' },
  { id: 'Other', name: 'Other Belongings', icon: '📦' },
];

interface DirectoryProps {
  onSelectItem?: (item: LostFoundItem) => void;
}

export const Directory: React.FC<DirectoryProps> = ({ onSelectItem }) => {
  const { currentUser, role } = useAuth();
  const { success, error } = useToast();

  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedType, setSelectedType] = useState<'ALL' | ItemType>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | ItemCategory>('ALL');
  const [selectedBlock, setSelectedBlock] = useState<string>('ALL');
  const [selectedSpecificLocation, setSelectedSpecificLocation] = useState<'ALL' | SchoolLocation>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<'ALL' | ItemStatus>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'name'>('newest');

  // Recent Searches Feature
  const RECENT_SEARCHES_KEY = 'dps_recent_searches';
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter((s) => typeof s === 'string' && s.trim().length > 0).slice(0, 3);
        }
      }
    } catch {
      // ignore
    }
    return [];
  });

  const saveRecentSearch = (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || trimmed.length < 2) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((s) => s.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 3);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  // Debounced auto-save of typed queries
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) return;
    const timer = setTimeout(() => {
      saveRecentSearch(searchQuery);
    }, 1200);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const clearRecentSearches = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // ignore
    }
  };

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 9;

  // Real-time items listener
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, 'items'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: LostFoundItem[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...(doc.data() as Omit<LostFoundItem, 'id'>) });
        });
        setItems(list);
        setLoading(false);
      },
      (err) => {
        console.error('Failed to load items:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Compute live counts for categories
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: items.length };
    items.forEach((item) => {
      counts[item.category] = (counts[item.category] || 0) + 1;
    });
    return counts;
  }, [items]);

  // Compute live counts for school blocks
  const blockCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: items.length };
    SCHOOL_BLOCK_FILTERS.forEach((block) => {
      if (block.id === 'ALL') {
        counts.ALL = items.length;
      } else {
        counts[block.id] = items.filter((it) => block.locations.includes(it.location)).length;
      }
    });
    return counts;
  }, [items]);

  // Filtered & Sorted items
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const queryLower = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !queryLower ||
        item.name.toLowerCase().includes(queryLower) ||
        item.description.toLowerCase().includes(queryLower) ||
        item.category.toLowerCase().includes(queryLower) ||
        item.location.toLowerCase().includes(queryLower) ||
        item.qrCodeId.toLowerCase().includes(queryLower);

      const matchesType = selectedType === 'ALL' || item.type === selectedType;
      const matchesCat = selectedCategory === 'ALL' || item.category === selectedCategory;

      // School block filter matching
      let matchesBlock = true;
      if (selectedBlock !== 'ALL') {
        const block = SCHOOL_BLOCK_FILTERS.find((b) => b.id === selectedBlock);
        if (block && block.locations.length > 0) {
          matchesBlock = block.locations.includes(item.location);
        }
      }

      const matchesSpecificLoc = selectedSpecificLocation === 'ALL' || item.location === selectedSpecificLocation;
      const matchesStat = selectedStatus === 'ALL' || item.status === selectedStatus;

      return matchesSearch && matchesType && matchesCat && matchesBlock && matchesSpecificLoc && matchesStat;
    }).sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return a.name.localeCompare(b.name);
    });
  }, [items, searchQuery, selectedType, selectedCategory, selectedBlock, selectedSpecificLocation, selectedStatus, sortBy]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredItems.length / itemsPerPage) || 1;
  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredItems.slice(start, start + itemsPerPage);
  }, [filteredItems, currentPage, itemsPerPage]);

  const handleDeleteItem = async (itemId: string) => {
    if (role !== 'ADMIN' || !currentUser) {
      error('Unauthorized', 'Only school administrators can delete records.');
      return;
    }

    try {
      await deleteDoc(doc(db, 'items', itemId));
      await logAuditEvent(
        currentUser.uid,
        currentUser.email || '',
        'ADMIN',
        'ITEM_DELETED',
        'SUCCESS',
        itemId,
        'Admin deleted item record permanently'
      );
      success('Record Deleted', 'Item successfully removed from the Lost & Found database.');
    } catch {
      error('Delete Error', 'Could not delete item record.');
    }
  };

  const handleExportPDF = () => {
    const filterDesc = `Type: ${selectedType} | Category: ${selectedCategory} | Block: ${selectedBlock} | Location: ${selectedSpecificLocation}`;
    generateItemsReportPDF(filteredItems, 'DPS Sharjah Lost & Found Directory Report', filterDesc);
    success('PDF Report Generated', `Downloaded ${filteredItems.length} records.`);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedType('ALL');
    setSelectedCategory('ALL');
    setSelectedBlock('ALL');
    setSelectedSpecificLocation('ALL');
    setSelectedStatus('ALL');
    setCurrentPage(1);
  };

  const hasActiveFilters =
    searchQuery !== '' ||
    selectedType !== 'ALL' ||
    selectedCategory !== 'ALL' ||
    selectedBlock !== 'ALL' ||
    selectedSpecificLocation !== 'ALL' ||
    selectedStatus !== 'ALL';

  const activeBlockConfig = SCHOOL_BLOCK_FILTERS.find((b) => b.id === selectedBlock);

  return (
    <div className="space-y-6">
      {/* Search & Comprehensive Filters Card */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-5"
      >
        {/* Search Bar + Export PDF Row */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search items by name, category, or location..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  saveRecentSearch(searchQuery);
                }
              }}
              className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-emerald-50/30 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-hidden transition-all shadow-xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleExportPDF}
              disabled={filteredItems.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-emerald-200 dark:border-slate-700 hover:bg-emerald-50/50 dark:hover:bg-slate-700 transition-colors shadow-xs disabled:opacity-40 cursor-pointer"
              title="Export visible items to formal PDF report"
            >
              <Download className="w-4 h-4 text-emerald-600" />
              Export PDF
            </motion.button>
          </div>
        </div>

        {/* Recent Searches Chips */}
        {recentSearches.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap pt-0.5 border-t border-slate-100 dark:border-slate-800/60 mt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              <Clock className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              Recent Searches:
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {recentSearches.map((term) => {
                const isCurrent = searchQuery.toLowerCase().trim() === term.toLowerCase();
                return (
                  <motion.button
                    key={term}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={() => {
                      setSearchQuery(term);
                      setCurrentPage(1);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shadow-2xs ${
                      isCurrent
                        ? 'bg-emerald-600 text-white shadow-emerald-600/20'
                        : 'bg-emerald-50/80 dark:bg-slate-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-slate-700 border border-emerald-200/80 dark:border-slate-700'
                    }`}
                    title={`Click to filter by "${term}"`}
                  >
                    <span>{term}</span>
                  </motion.button>
                );
              })}
              <button
                type="button"
                onClick={clearRecentSearches}
                className="text-[11px] text-slate-400 hover:text-rose-500 transition-colors ml-1 cursor-pointer font-medium hover:underline"
                title="Clear recent searches history"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* 1. Category Filter Section */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              <Tag className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Filter by Category</span>
            </span>
            {selectedCategory !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('ALL');
                  setCurrentPage(1);
                }}
                className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Reset Category
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none flex-wrap sm:flex-nowrap">
            {CATEGORY_FILTERS.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              const count = categoryCounts[cat.id] ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                    isSelected
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/50 dark:hover:bg-slate-800'
                  }`}
                  title={`Filter by ${cat.name}`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isSelected
                      ? 'bg-emerald-700/80 text-white'
                      : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. School Block / Campus Location Filter Section */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Filter by School Block / Campus Location</span>
            </span>
            {selectedBlock !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedBlock('ALL');
                  setSelectedSpecificLocation('ALL');
                  setCurrentPage(1);
                }}
                className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                Reset School Block
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none flex-wrap sm:flex-nowrap">
            {SCHOOL_BLOCK_FILTERS.map((block) => {
              const isSelected = selectedBlock === block.id;
              const count = blockCounts[block.id] ?? 0;
              return (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => {
                    setSelectedBlock(block.id);
                    setSelectedSpecificLocation('ALL');
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border shrink-0 ${
                    isSelected
                      ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50/50 dark:hover:bg-slate-800'
                  }`}
                  title={`Filter items in ${block.name}`}
                >
                  <span>{block.icon}</span>
                  <span>{block.shortName}</span>
                  <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    isSelected
                      ? 'bg-emerald-700/80 text-white'
                      : 'bg-slate-200/80 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Secondary Controls: Type Switcher, Specific Room Dropdown, Status & Sorting */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            {/* Type selector: Animated Sliding Box morphing from Emerald to Rose to Green */}
            <div className="relative flex items-center bg-slate-200/90 dark:bg-slate-900 p-1 rounded-xl border border-slate-300/80 dark:border-slate-700/60 shadow-inner select-none transition-colors">
              <motion.div
                animate={{
                  x: selectedType === 'ALL' ? '0%' : selectedType === 'LOST' ? '100%' : '200%',
                  backgroundColor: selectedType === 'LOST' ? '#e11d48' : '#059669',
                  boxShadow: selectedType === 'LOST'
                    ? '0 4px 14px 0 rgba(225, 29, 72, 0.45)'
                    : '0 4px 14px 0 rgba(5, 150, 105, 0.45)',
                }}
                transition={{
                  x: { type: 'spring', stiffness: 340, damping: 28 },
                  backgroundColor: { duration: 0.35, ease: 'easeInOut' },
                  boxShadow: { duration: 0.35, ease: 'easeInOut' },
                }}
                className="absolute top-1 bottom-1 left-1 w-[calc(33.333%-2.67px)] rounded-lg pointer-events-none"
              />

              {(['ALL', 'LOST', 'FOUND'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setSelectedType(t);
                    setCurrentPage(1);
                  }}
                  className={`relative z-10 w-16 sm:w-20 py-1.5 rounded-lg text-xs font-bold transition-colors duration-200 cursor-pointer text-center ${
                    selectedType === t
                      ? 'text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* Granular Sub-Location Dropdown */}
            <div className="relative">
              <select
                value={selectedSpecificLocation}
                onChange={(e) => {
                  setSelectedSpecificLocation(e.target.value as SchoolLocation | 'ALL');
                  setCurrentPage(1);
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                title="Filter by exact campus room or wing"
              >
                <option value="ALL">Specific Room: All</option>
                {SPECIFIC_LOCATIONS.filter((l) => l !== 'ALL').map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* Status Dropdown */}
            <select
              value={selectedStatus}
              onChange={(e) => {
                setSelectedStatus(e.target.value as ItemStatus | 'ALL');
                setCurrentPage(1);
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="ALL">Status: All</option>
              <option value="AVAILABLE">Available</option>
              <option value="PENDING">Claim Pending</option>
              <option value="CLAIMED">Claimed</option>
              <option value="RETURNED">Handed Over</option>
            </select>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {/* Sort Order */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'name')}
              className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="newest">Sort: Newest</option>
              <option value="oldest">Sort: Oldest</option>
              <option value="name">Sort: Alphabetical</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 font-semibold px-2.5 py-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer border border-rose-200 dark:border-rose-900/60"
                title="Reset all active filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* 4. Active Filters Summary Bar */}
        {hasActiveFilters && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-2 text-xs">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-400">Active Filters:</span>
              
              {selectedType !== 'ALL' && (
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  selectedType === 'LOST' 
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300' 
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                }`}>
                  Type: {selectedType}
                  <button type="button" onClick={() => setSelectedType('ALL')} className="hover:text-rose-900 cursor-pointer">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedCategory !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  Category: {selectedCategory}
                  <button type="button" onClick={() => setSelectedCategory('ALL')} className="hover:text-blue-900 cursor-pointer">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedBlock !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                  School Block: {activeBlockConfig?.shortName}
                  <button type="button" onClick={() => setSelectedBlock('ALL')} className="hover:text-purple-900 cursor-pointer">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedSpecificLocation !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  Room: {selectedSpecificLocation}
                  <button type="button" onClick={() => setSelectedSpecificLocation('ALL')} className="hover:text-amber-900 cursor-pointer">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {selectedStatus !== 'ALL' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                  Status: {selectedStatus}
                  <button type="button" onClick={() => setSelectedStatus('ALL')} className="hover:text-slate-900 cursor-pointer">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}

              {searchQuery && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Query: "{searchQuery}"
                  <button type="button" onClick={() => setSearchQuery('')} className="hover:text-emerald-950 cursor-pointer">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            <span className="font-semibold text-emerald-600 dark:text-emerald-400 text-xs">
              {filteredItems.length} {filteredItems.length === 1 ? 'match' : 'matches'}
            </span>
          </div>
        )}
      </motion.div>

      {/* Directory Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl h-80 animate-pulse p-4 flex flex-col justify-between"
            >
              <div className="h-44 bg-slate-200 dark:bg-slate-800 rounded-2xl w-full" />
              <div className="space-y-2 mt-4">
                <div className="h-4 bg-slate-200 dark:bg-slate-800 rounded-md w-3/4" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-md w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-12 text-center shadow-xs"
        >
          <FolderOpen className="w-12 h-12 text-emerald-600/50 mx-auto mb-3" />
          <h3 className="font-heading font-bold text-slate-800 dark:text-slate-200 text-base">
            No Records Found
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto leading-relaxed">
            {hasActiveFilters
              ? 'No items matched your current filter criteria. Try selecting another category or school block, or resetting filters.'
              : 'The Lost & Found directory is currently empty. Reports filed by students and staff will appear here.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </motion.div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>
              Showing {paginatedItems.length} of {filteredItems.length} item records
            </span>
            <span>Page {currentPage} of {totalPages}</span>
          </div>

          <motion.div 
            layout
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {paginatedItems.map((item) => (
              <ItemCard
                key={item.id}
                item={item}
                onItemClick={onSelectItem}
                onDelete={handleDeleteItem}
              />
            ))}
          </motion.div>

          {/* Pagination controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </motion.button>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <motion.button
                  key={page}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`w-8 h-8 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    currentPage === page
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {page}
                </motion.button>
              ))}

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 disabled:opacity-30 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </motion.button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
