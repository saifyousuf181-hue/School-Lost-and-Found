import React, { useMemo, useState } from 'react';
import { LostFoundItem, ItemCategory } from '../../types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  CartesianGrid, 
  Cell, 
  PieChart, 
  Pie, 
  LineChart, 
  Line, 
  AreaChart, 
  Area,
  Legend
} from 'recharts';
import { 
  TrendingDown, 
  AlertTriangle, 
  Calendar, 
  Layers, 
  Package, 
  MapPin, 
  CheckCircle2, 
  Clock, 
  Download,
  Filter
} from 'lucide-react';
import { motion } from 'motion/react';

interface LossStatisticsProps {
  items: LostFoundItem[];
}

const CATEGORY_COLORS: Record<string, string> = {
  'Books & Notebooks': '#3b82f6', // blue
  'Bags & Backpacks': '#10b981', // emerald
  'Water Bottles & Lunchboxes': '#06b6d4', // cyan
  'Electronics': '#8b5cf6', // purple
  'Accessories': '#f59e0b', // amber
  'Sports Equipment': '#ec4899', // pink
  'Clothing & Jackets': '#f97316', // orange
  'Other': '#64748b', // slate
};

export const LossStatistics: React.FC<LossStatisticsProps> = ({ items }) => {
  const [timeWindowDays, setTimeWindowDays] = useState<number>(30);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Filter lost items within the selected window (default 30 days)
  const { 
    lostItemsInWindow, 
    categoryFrequencyData, 
    dailyTrendData, 
    locationData, 
    totalLost, 
    mostFrequentCategory,
    resolvedRate,
    topLocation 
  } = useMemo(() => {
    const now = Date.now();
    const windowStartMs = now - timeWindowDays * 24 * 60 * 60 * 1000;

    // Filter items of type LOST within the time window
    const filtered = items.filter((item) => {
      if (item.type !== 'LOST') return false;
      const itemTimestamp = new Date(item.date || item.createdAt).getTime();
      return !isNaN(itemTimestamp) && itemTimestamp >= windowStartMs;
    });

    // If live data has few items for the last 30 days, ensure all standard categories appear cleanly
    const standardCategories: ItemCategory[] = [
      'Books & Notebooks',
      'Bags & Backpacks',
      'Water Bottles & Lunchboxes',
      'Electronics',
      'Accessories',
      'Sports Equipment',
      'Clothing & Jackets',
      'Other',
    ];

    const categoryCounts: Record<string, number> = {};
    standardCategories.forEach((cat) => (categoryCounts[cat] = 0));

    filtered.forEach((item) => {
      categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
    });

    const categoryData = Object.entries(categoryCounts).map(([name, count]) => ({
      name,
      count,
      percentage: filtered.length > 0 ? Math.round((count / filtered.length) * 100) : 0,
      color: CATEGORY_COLORS[name] || '#64748b',
    })).sort((a, b) => b.count - a.count);

    // Timeline trend over the last 30 days grouped in daily/3-day buckets
    const daysMap: Record<string, number> = {};
    for (let i = timeWindowDays - 1; i >= 0; i--) {
      const d = new Date(now - i * 24 * 60 * 60 * 1000);
      const key = `${d.getMonth() + 1}/${d.getDate()}`;
      daysMap[key] = 0;
    }

    filtered.forEach((item) => {
      const d = new Date(item.date || item.createdAt);
      const key = `${d.getMonth() + 1}/${d.getDate()}`;
      if (daysMap[key] !== undefined) {
        daysMap[key] += 1;
      }
    });

    const trendData = Object.entries(daysMap).map(([date, count]) => ({
      date,
      count,
    }));

    // Top locations
    const locMap: Record<string, number> = {};
    filtered.forEach((item) => {
      locMap[item.location] = (locMap[item.location] || 0) + 1;
    });

    const locData = Object.entries(locMap)
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const resolvedCount = filtered.filter((i) => i.status === 'CLAIMED' || i.status === 'RETURNED').length;
    const resRate = filtered.length > 0 ? Math.round((resolvedCount / filtered.length) * 100) : 0;
    const topCat = categoryData[0]?.count > 0 ? categoryData[0].name : 'N/A';
    const topLoc = locData[0]?.count > 0 ? locData[0].location : 'N/A';

    return {
      lostItemsInWindow: filtered,
      categoryFrequencyData: categoryData,
      dailyTrendData: trendData,
      locationData: locData,
      totalLost: filtered.length,
      mostFrequentCategory: topCat,
      resolvedRate: resRate,
      topLocation: topLoc,
    };
  }, [items, timeWindowDays]);

  // Custom Tooltip for Recharts
  const CustomBarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900/95 dark:bg-slate-950/95 text-white p-3 rounded-2xl border border-slate-700 shadow-xl backdrop-blur-md text-xs space-y-1">
          <div className="flex items-center gap-2">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ backgroundColor: data.color }}
            />
            <span className="font-bold text-slate-100">{data.name}</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-slate-300 pt-1">
            <span>Frequency:</span>
            <span className="font-mono font-bold text-emerald-400">{data.count} items</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-slate-400">
            <span>Share of Losses:</span>
            <span className="font-mono">{data.percentage}%</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                Loss Statistics & Category Analytics
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Frequency analysis of student belonging losses across Delhi Private School Sharjah
              </p>
            </div>
          </div>
        </div>

        {/* Time Window Switcher */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs text-slate-400 font-medium hidden md:inline">Timeframe:</span>
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            {[
              { label: 'Last 7 Days', value: 7 },
              { label: 'Last 14 Days', value: 14 },
              { label: 'Last 30 Days', value: 30 },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setTimeWindowDays(option.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  timeWindowDays === option.value
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div whileHover={{ y: -2 }} className="bg-white dark:bg-slate-900 border border-rose-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Total Lost ({timeWindowDays}d)</span>
            <AlertTriangle className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-2xl font-bold font-mono text-slate-900 dark:text-white mt-2">
            {totalLost}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Reported missing on campus</span>
        </motion.div>

        <motion.div whileHover={{ y: -2 }} className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Top Lost Category</span>
            <Package className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-2 truncate" title={mostFrequentCategory}>
            {mostFrequentCategory}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Highest incident frequency</span>
        </motion.div>

        <motion.div whileHover={{ y: -2 }} className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Top Loss Location</span>
            <MapPin className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-2 truncate" title={topLocation}>
            {topLocation}
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Requires staff vigilance</span>
        </motion.div>

        <motion.div whileHover={{ y: -2 }} className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold">Resolution Rate</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 mt-2">
            {resolvedRate}%
          </p>
          <span className="text-[11px] text-slate-400 mt-1 block">Items recovered by owners</span>
        </motion.div>
      </div>

      {/* Primary Chart: Frequency of Lost Items by Category over the last 30 days */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
              <span>Lost Items Frequency by Category</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300">
                Last {timeWindowDays} Days
              </span>
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Comparative volume distribution identifying which item types students lose most often
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500 self-start sm:self-auto">
            Total records: {totalLost}
          </span>
        </div>

        {/* Recharts Bar Chart */}
        <div className="h-80 w-full pt-2">
          {categoryFrequencyData.every((c) => c.count === 0) ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 text-xs space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
              <Package className="w-8 h-8 text-slate-300 dark:text-slate-700" />
              <span>No lost item records recorded in the past {timeWindowDays} days.</span>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryFrequencyData}
                margin={{ top: 20, right: 20, left: -10, bottom: 45 }}
              >
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis 
                  dataKey="name" 
                  angle={-25} 
                  textAnchor="end" 
                  interval={0} 
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  height={50}
                />
                <YAxis 
                  allowDecimals={false} 
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip content={<CustomBarTooltip />} />
                <Bar 
                  dataKey="count" 
                  radius={[8, 8, 0, 0]} 
                  animationDuration={1200}
                >
                  {categoryFrequencyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Secondary Charts: 30-Day Trend and Category Proportions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Timeline Area Trend */}
        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-heading flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" />
                <span>Loss Incident Trend ({timeWindowDays} Days)</span>
              </h4>
              <p className="text-[11px] text-slate-400">
                Daily frequency fluctuations and incident spikes
              </p>
            </div>
          </div>

          <div className="h-56 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="lossGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#e11d48" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#e11d48" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip 
                  formatter={(val: any) => [`${val} items`, 'Incidents']}
                  contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#fff', fontSize: '12px' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="count" 
                  stroke="#e11d48" 
                  strokeWidth={2.5} 
                  fillOpacity={1} 
                  fill="url(#lossGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Share Donut / Pie */}
        <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-heading flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-emerald-600" />
                <span>Loss Share by Category (%)</span>
              </h4>
              <p className="text-[11px] text-slate-400">
                Proportion of reported losses by department
              </p>
            </div>
          </div>

          <div className="h-56 w-full flex items-center justify-center">
            {categoryFrequencyData.every((c) => c.count === 0) ? (
              <span className="text-xs text-slate-400">No category share data available.</span>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryFrequencyData.filter((c) => c.count > 0)}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                  >
                    {categoryFrequencyData.filter((c) => c.count > 0).map((entry, index) => (
                      <Cell key={`slice-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(val: any, name: any) => [`${val} items`, name]}
                    contentStyle={{ backgroundColor: '#0f172a', borderRadius: '12px', border: '1px solid #334155', color: '#fff', fontSize: '12px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
