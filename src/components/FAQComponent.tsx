import React, { useState, useMemo } from 'react';
import { 
  HelpCircle, 
  Search, 
  ChevronDown, 
  ChevronUp, 
  QrCode, 
  ShieldCheck, 
  Clock, 
  MapPin, 
  MessageSquarePlus, 
  Radio, 
  Package, 
  ExternalLink,
  Sparkles,
  CheckCircle2,
  FileQuestion,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FAQItem {
  id: string;
  category: 'claiming' | 'qr' | 'reporting' | 'policy';
  question: string;
  answer: string;
  highlights?: string[];
  actionLabel?: string;
  actionTab?: string;
}

const FAQ_DATA: FAQItem[] = [
  {
    id: 'how-to-claim',
    category: 'claiming',
    question: 'How do I submit an ownership claim for an item I lost?',
    answer: 'Locate the item in the Directory or scan its QR tag, click the "Claim Item" button on the Item Card, and provide specific proof of ownership. This includes unique identifiers like serial numbers, distinctive scratches, stickers, item contents, or your lock-screen wallpaper. Once submitted, school administrators review your proof against the physical item in custody.',
    highlights: ['Specific proof is required', 'Admin verification within 24-48 hours', 'Protects against fraudulent claims'],
    actionLabel: 'Browse Directory',
    actionTab: 'directory',
  },
  {
    id: 'how-qr-works',
    category: 'qr',
    question: 'How does the DPS Sharjah QR labeling system work?',
    answer: 'When a found item is deposited with campus administration or staff, administrators generate a tamper-evident QR code and barcode label. The QR code links directly to the item\'s secure Firestore database record. Scanning the QR code with any smartphone camera or the in-app scanner instantly reveals the item details, status, and the Last Seen campus map location.',
    highlights: ['Fast instant camera lookup', 'Unique Firestore document ID encoding', 'Displays Last Seen campus zone'],
    actionLabel: 'Open QR Scanner',
    actionTab: 'scanner',
  },
  {
    id: 'where-to-collect',
    category: 'claiming',
    question: 'Where and when can I collect an item once my claim is approved?',
    answer: 'Approved claims can be collected directly from the DPS Sharjah Main Reception / Lost Property Depot. Collection hours are Sunday through Thursday, between 7:30 AM and 3:30 PM. Please bring your official Student ID card or teacher pass so the administrator can verify your identity before handing over the item.',
    highlights: ['Main Reception desk', '7:30 AM – 3:30 PM', 'Student ID badge required'],
  },
  {
    id: 'found-item-handover',
    category: 'reporting',
    question: 'What should I do if I find someone else\'s lost belonging on campus?',
    answer: 'Please do not leave found items unattended. Hand the item over to the nearest floor coordinator, classroom teacher, or directly to the Main Reception desk. You can also report it immediately using the "Report Item" tab with photos and the campus location so the owner can identify it in real time.',
    highlights: ['Hand over promptly', 'Report with photo and location', 'Helps classmates recover items quickly'],
    actionLabel: 'Report Found Item',
    actionTab: 'report',
  },
  {
    id: 'last-seen-map',
    category: 'qr',
    question: 'How does the \'Last Seen\' Campus Location Map indicator work?',
    answer: 'Every reported item is assigned to a verified campus zone, such as Classroom Block A (Primary Wing), Block B (Middle Wing), Block C (Senior Wing), Central Library, Science/AI Labs, Sports Ground & Playground, Cafeteria, or Bus Yard. When an item is scanned or viewed, the interactive mini-map indicator highlights the exact building block with an animated radar pulse.',
    highlights: ['Interactive campus schematic', 'Visual radar pulse marker', 'Coverage across all school wings'],
  },
  {
    id: 'retention-period',
    category: 'policy',
    question: 'How long does the school hold unclaimed items before disposal or charity?',
    answer: 'Items deposited in the lost property depot are held for 60 calendar days. At the conclusion of each academic term, non-valuable unclaimed generic items (such as washed uniforms, lunchboxes, and stationery) are donated to DPS Sharjah community charity drives. High-value electronics and wallets are retained securely for a full academic year.',
    highlights: ['60-day active retention period', 'Term-end charity drives', 'High-value items kept in secure safe'],
  },
  {
    id: 'print-qr-labels',
    category: 'qr',
    question: 'Can students or parents print QR labels for personal belongings in advance?',
    answer: 'Yes! Authorized school administrators can generate high-resolution 2x2 printable QR label sheets directly from the Admin Dashboard. Students can also request asset tags for frequently misplaced personal belongings like water bottles, sports equipment, and jacket blazers.',
    highlights: ['2x2 grid label sheet layout', 'Print directly from browser', 'Pre-tagging reduces permanent losses'],
  },
  {
    id: 'privacy-protection',
    category: 'policy',
    question: 'Is my personal email or phone number visible to other students in the directory?',
    answer: 'No. To strictly safeguard student privacy and safety in compliance with UAE school data guidelines, student contact details are never exposed publicly on the item cards. Only authenticated school administrators can access contact information to verify legitimate claims or coordinate returns.',
    highlights: ['Confidential contact details', 'Compliant with UAE school privacy', 'Role-based access controls'],
    actionLabel: 'Read Privacy Policy',
    actionTab: 'privacy',
  },
  {
    id: 'lost-item-not-in-directory',
    category: 'reporting',
    question: 'What if my lost item is not yet listed in the directory?',
    answer: 'Submit a report under the "LOST" classification right away via the "Report Item" tab. Include detailed descriptions, distinguishing stickers, and the approximate location where you last had it. If someone turns in a matching item later, the administration will correlate your report with the newly found item.',
    highlights: ['Submit a LOST report immediately', 'Enables automatic matching', 'Floor supervisors check active reports'],
    actionLabel: 'File a Report',
    actionTab: 'report',
  },
  {
    id: 'report-bugs-feedback',
    category: 'policy',
    question: 'How do I report technical bugs or suggest improvements to the administration?',
    answer: 'Click the floating circular Feedback button at the bottom-right corner of your screen at any time. You can report system bugs, request new campus categories, or suggest feature ideas. All submissions are sent directly to the DPS Sharjah ICT & Lost & Found administration.',
    highlights: ['Floating bottom-right button', 'Bug reports & feature requests', 'Reviewed by school ICT coordinators'],
  },
];

interface FAQComponentProps {
  onNavigate?: (tab: string) => void;
  onOpenFeedback?: () => void;
}

export const FAQComponent: React.FC<FAQComponentProps> = ({ onNavigate, onOpenFeedback }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | 'claiming' | 'qr' | 'reporting' | 'policy'>('all');
  const [openItemIds, setOpenItemIds] = useState<Set<string>>(new Set(['how-to-claim', 'how-qr-works']));

  const toggleItem = (id: string) => {
    setOpenItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const expandAll = () => {
    setOpenItemIds(new Set(filteredFAQs.map((f) => f.id)));
  };

  const collapseAll = () => {
    setOpenItemIds(new Set());
  };

  // Filter questions based on search & category
  const filteredFAQs = useMemo(() => {
    return FAQ_DATA.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const query = searchQuery.toLowerCase().trim();
      const matchesQuery =
        !query ||
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        item.highlights?.some((h) => h.toLowerCase().includes(query));

      return matchesCategory && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="space-y-6 max-w-4xl mx-auto py-2">
      {/* Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-800 via-green-700 to-emerald-900 p-6 sm:p-8 text-white shadow-xl shadow-emerald-950/15"
      >
        <div className="absolute -right-10 -bottom-10 w-60 h-60 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-700/60 border border-emerald-500/40 text-xs font-semibold text-emerald-100">
              <HelpCircle className="w-3.5 h-3.5 text-emerald-300" />
              <span>Help Center & Guidelines</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-heading text-white">
              Frequently Asked Questions
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100/90 leading-relaxed font-normal">
              Learn how to submit claims, scan QR labels, locate items across the Delhi Private School Sharjah campus, and understand lost property protocols.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3">
            <button
              type="button"
              onClick={onOpenFeedback}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-white text-emerald-900 hover:bg-emerald-50 transition-all shadow-md cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4 text-emerald-700" />
              <span>Report Bug / Feedback</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Search & Category Filter Controls */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search answers by keyword (e.g., claim, QR code, reception, bus, timeline)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-9 py-2.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-emerald-50/20 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden transition-all shadow-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
            >
              Clear
            </button>
          )}
        </div>

        {/* Category Filter Pills & Expand/Collapse Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: 'All Topics' },
              { id: 'claiming', label: 'Claiming Items' },
              { id: 'qr', label: 'QR & Barcode System' },
              { id: 'reporting', label: 'Reporting & Handover' },
              { id: 'policy', label: 'Policies & Privacy' },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0 self-end sm:self-auto">
            <span>{filteredFAQs.length} questions</span>
            <span>•</span>
            <button
              type="button"
              onClick={expandAll}
              className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium cursor-pointer"
            >
              Expand All
            </button>
            <span>|</span>
            <button
              type="button"
              onClick={collapseAll}
              className="text-slate-500 hover:underline font-medium cursor-pointer"
            >
              Collapse All
            </button>
          </div>
        </div>
      </div>

      {/* FAQ Accordion List */}
      <div className="space-y-3">
        {filteredFAQs.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <FileQuestion className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
              No matching questions found
            </h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              We couldn't find an answer for "{searchQuery}". Try different search terms or send your inquiry directly to the administration.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('all');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredFAQs.map((faq, index) => {
            const isOpen = openItemIds.has(faq.id);

            return (
              <motion.div
                key={faq.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.03 }}
                className={`rounded-3xl border transition-all overflow-hidden ${
                  isOpen
                    ? 'bg-white dark:bg-slate-900 border-emerald-300 dark:border-emerald-800/80 shadow-md ring-1 ring-emerald-500/10'
                    : 'bg-white/80 dark:bg-slate-900/80 border-slate-200/80 dark:border-slate-800 hover:border-emerald-200 dark:hover:border-slate-700'
                }`}
              >
                {/* Question Trigger */}
                <button
                  type="button"
                  onClick={() => toggleItem(faq.id)}
                  className="w-full text-left p-5 sm:p-6 flex items-start justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className={`p-2 rounded-xl shrink-0 mt-0.5 transition-colors ${
                      isOpen
                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}>
                      {faq.category === 'claiming' && <CheckCircle2 className="w-4 h-4" />}
                      {faq.category === 'qr' && <QrCode className="w-4 h-4" />}
                      {faq.category === 'reporting' && <Package className="w-4 h-4" />}
                      {faq.category === 'policy' && <ShieldCheck className="w-4 h-4" />}
                    </span>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 block mb-1">
                        {faq.category === 'claiming' && 'Claiming Process'}
                        {faq.category === 'qr' && 'QR & Labeling'}
                        {faq.category === 'reporting' && 'Found Items'}
                        {faq.category === 'policy' && 'Campus Protocol'}
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {faq.question}
                      </h3>
                    </div>
                  </div>

                  <div className={`p-1.5 rounded-xl border transition-transform duration-200 shrink-0 ${
                    isOpen 
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rotate-180' 
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400'
                  }`}>
                    <ChevronDown className="w-4 h-4" />
                  </div>
                </button>

                {/* Answer Content */}
                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-1 border-t border-slate-100 dark:border-slate-800/80 space-y-4">
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-normal">
                          {faq.answer}
                        </p>

                        {/* Bullet Highlights */}
                        {faq.highlights && faq.highlights.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {faq.highlights.map((highlight, i) => (
                              <span
                                key={i}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-emerald-50 dark:bg-slate-800/90 text-emerald-800 dark:text-emerald-300 border border-emerald-100 dark:border-slate-700"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                {highlight}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Action Link shortcut */}
                        {faq.actionLabel && faq.actionTab && (
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => onNavigate?.(faq.actionTab!)}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:text-emerald-800 hover:underline cursor-pointer"
                            >
                              <span>{faq.actionLabel}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Still need help card */}
      <div className="rounded-3xl border border-emerald-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center justify-center sm:justify-start gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>Still have questions or facing a glitch?</span>
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
            Our school ICT team and administration are here to help. Report technical bugs or suggest improvements directly.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-end">
          <button
            type="button"
            onClick={onOpenFeedback}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>Send Feedback to Admin</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate?.('announcements')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <Radio className="w-4 h-4" />
            <span>Campus Broadcasts</span>
          </button>
        </div>
      </div>
    </div>
  );
};
