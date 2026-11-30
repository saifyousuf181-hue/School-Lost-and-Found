import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { LostFoundItem, ItemClaim } from '../../types';
import { ItemCard } from '../items/ItemCard';
import { 
  FileText, 
  HandMetal, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  MapPin, 
  Calendar,
  FolderOpen
} from 'lucide-react';

export const MyReports: React.FC = () => {
  const { currentUser } = useAuth();
  const [activeSubTab, setActiveSubTab] = useState<'reports' | 'claims'>('reports');
  const [myItems, setMyItems] = useState<LostFoundItem[]>([]);
  const [myClaims, setMyClaims] = useState<ItemClaim[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!currentUser) return;
    setLoading(true);

    // Fetch user's reported items
    const itemsQuery = query(
      collection(db, 'items'),
      where('reportedByUid', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeItems = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const list: LostFoundItem[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...(doc.data() as Omit<LostFoundItem, 'id'>) });
        });
        setMyItems(list);
        setLoading(false);
      },
      (err) => {
        console.error('Failed to load my items:', err);
        setLoading(false);
      }
    );

    // Fetch user's claims
    const claimsQuery = query(
      collection(db, 'claims'),
      where('studentUid', '==', currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeClaims = onSnapshot(
      claimsQuery,
      (snapshot) => {
        const list: ItemClaim[] = [];
        snapshot.forEach((doc) => {
          list.push({ id: doc.id, ...(doc.data() as Omit<ItemClaim, 'id'>) });
        });
        setMyClaims(list);
      },
      (err) => {
        console.error('Failed to load my claims:', err);
      }
    );

    return () => {
      unsubscribeItems();
      unsubscribeClaims();
    };
  }, [currentUser]);

  return (
    <div className="space-y-6">
      {/* Sub tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveSubTab('reports')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === 'reports'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          My Reported Items ({myItems.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('claims')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeSubTab === 'claims'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <HandMetal className="w-4 h-4" />
          My Submitted Claims ({myClaims.length})
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl h-72 animate-pulse p-4"
            />
          ))}
        </div>
      ) : activeSubTab === 'reports' ? (
        myItems.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center shadow-xs">
            <FolderOpen className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-60" />
            <h3 className="font-heading font-bold text-slate-800 dark:text-slate-200 text-base">
              No Item Reports Filed
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              You haven't reported any lost or found items yet. When you report an item, it will show up here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {myItems.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        )
      ) : myClaims.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center shadow-xs">
          <HandMetal className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-60" />
          <h3 className="font-heading font-bold text-slate-800 dark:text-slate-200 text-base">
            No Claims Submitted
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            You haven't submitted any ownership claims for found items.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {myClaims.map((claim) => (
            <div
              key={claim.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-heading font-bold text-slate-900 dark:text-white text-base">
                    {claim.itemName || 'Found Item'}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      claim.status === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : claim.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {claim.status === 'APPROVED' && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                    {claim.status === 'REJECTED' && <XCircle className="w-3 h-3 inline mr-1" />}
                    {claim.status === 'PENDING' && <Clock className="w-3 h-3 inline mr-1" />}
                    {claim.status}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Proof submitted: </span>
                  {claim.proofDescription}
                </p>

                {claim.distinguishingMarks && (
                  <p className="text-xs text-slate-500">
                    <span className="font-semibold">Distinguishing marks: </span>
                    {claim.distinguishingMarks}
                  </p>
                )}

                <div className="flex items-center gap-4 text-[11px] text-slate-400 pt-1">
                  <span>Filed on: {new Date(claim.createdAt).toLocaleDateString()}</span>
                  {claim.reviewedAt && (
                    <span>Reviewed: {new Date(claim.reviewedAt).toLocaleDateString()}</span>
                  )}
                </div>
              </div>

              {/* Status explanation card */}
              <div className="shrink-0 p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs max-w-xs border border-slate-100 dark:border-slate-800">
                {claim.status === 'APPROVED' ? (
                  <p className="text-emerald-700 dark:text-emerald-300 font-medium">
                    Claim verified. Please report to the Main Reception with your DPS Student ID Card to collect your item.
                  </p>
                ) : claim.status === 'REJECTED' ? (
                  <p className="text-rose-700 dark:text-rose-300 font-medium">
                    Claim not approved by administration. Proof or distinguishing details did not match.
                  </p>
                ) : (
                  <p className="text-amber-700 dark:text-amber-300 font-medium">
                    Under review by DPS administrative staff. You will be notified once verified.
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
