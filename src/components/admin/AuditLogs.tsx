import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AuditLog } from '../../types';
import { generateAuditLogsReportPDF } from '../../lib/pdfExport';
import { 
  ShieldCheck, 
  ShieldAlert, 
  Search, 
  Filter, 
  Clock, 
  User, 
  Activity, 
  CheckCircle2, 
  XCircle,
  FileText,
  RefreshCw,
  Download
} from 'lucide-react';
import { motion } from 'motion/react';
import { ErrorView } from '../common/ErrorView';

export const AuditLogs: React.FC = () => {
  const { role, currentUser } = useAuth();
  const { success } = useToast();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [actionFilter, setActionFilter] = useState<string>('ALL');

  // Hard Access Control: ONLY ADMIN allowed
  if (role !== 'ADMIN') {
    return (
      <ErrorView
        type="403"
        customMessage="Restricted Area: Security and Administrative Audit Logs are strictly confidential and restricted to authorized DPS Sharjah Administrators. Access has been denied."
      />
    );
  }

  useEffect(() => {
    setLoading(true);
    const q = query(
      collection(db, 'auditLogs'),
      orderBy('timestamp', 'desc'),
      limit(100)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: AuditLog[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...(doc.data() as Omit<AuditLog, 'id'>) });
        });
        setLogs(list);
        setLoading(false);
      },
      (err) => {
        console.error('Audit log stream error:', err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const filteredLogs = logs.filter((log) => {
    const queryLower = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !queryLower ||
      log.userEmail.toLowerCase().includes(queryLower) ||
      log.action.toLowerCase().includes(queryLower) ||
      (log.details && log.details.toLowerCase().includes(queryLower)) ||
      (log.recordId && log.recordId.toLowerCase().includes(queryLower));

    const matchesAction = actionFilter === 'ALL' || log.action === actionFilter;

    return matchesSearch && matchesAction;
  });

  const uniqueActions = ['ALL', ...Array.from(new Set(logs.map((l) => l.action)))];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl p-6 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/20">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white font-heading">
                Security & Audit Event Logs
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300">
                Live Firestore Stream
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Immutable record of campus system events, claim verifications, item mutations, and authentication attempts.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 font-mono hidden sm:inline">
            {filteredLogs.length} events logged
          </span>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => {
              generateAuditLogsReportPDF(filteredLogs);
              success('Audit Report Exported', `Generated security PDF with ${filteredLogs.length} events.`);
            }}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors shadow-xs disabled:opacity-40 cursor-pointer"
            title="Download formatted DPS Security Audit Report"
          >
            <Download className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export Audit PDF</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Search and Action Filter */}
      <div className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-emerald-600 dark:text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search audit trail by user, action, record ID, or details..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-emerald-50/20 dark:bg-slate-800 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
          />
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="w-full sm:w-auto px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs focus:ring-2 focus:ring-emerald-500"
        >
          {uniqueActions.map((act) => (
            <option key={act} value={act}>
              {act === 'ALL' ? 'All Action Types' : act}
            </option>
          ))}
        </select>
      </div>

      {/* Logs Table */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="bg-white dark:bg-slate-900 border border-emerald-100 dark:border-slate-800 rounded-3xl shadow-xs overflow-hidden"
      >
        {loading ? (
          <div className="p-12 text-center text-slate-500 text-xs flex items-center justify-center gap-2">
            <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
            <span>Streaming audit events...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">
            No audit records match your query.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-emerald-50/60 dark:bg-slate-800/80 text-emerald-950 dark:text-emerald-300 border-b border-emerald-100 dark:border-slate-800 text-[11px]">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">User Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Outcome</th>
                  <th className="px-4 py-3">Event Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-[11px]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-emerald-50/30 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString([], { hour12: true })}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[150px]">
                      {log.userEmail}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.role === 'ADMIN'
                          ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : log.role === 'TEACHER'
                          ? 'bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-300'
                          : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}>
                        {log.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700 dark:text-emerald-400">
                      {log.action}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          log.result === 'SUCCESS' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {log.result === 'SUCCESS' ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                        ) : (
                          <XCircle className="w-3 h-3 text-rose-500" />
                        )}
                        {log.result}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-sm truncate" title={log.details || ''}>
                      {log.details || log.recordId || '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
};
