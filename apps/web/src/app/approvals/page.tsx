'use client';
import React, { useState } from 'react';
import { useAppStore } from '@/lib/store';
import { timeAgo } from '@/lib/format';
import type { ApprovalRequest, ApprovalStatus } from '@abutwins/types';

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: 'bg-red-100 text-red-700 border-red-200',
  HIGH: 'bg-orange-100 text-orange-700 border-orange-200',
  MEDIUM: 'bg-amber-100 text-amber-700 border-amber-200',
  LOW: 'bg-blue-100 text-blue-700 border-blue-200',
};
const STATUS_COLORS: Record<string, string> = {
  PENDING: 'md-chip-amber', APPROVED: 'md-chip-green', REJECTED: 'md-chip-red', EXPIRED: 'md-chip-gray',
};
const TYPE_ICONS: Record<string, string> = {
  SELL_BELOW_MIN: 'sell', STOCK_ADJUSTMENT: 'inventory', EXPENSE_THRESHOLD: 'account_balance_wallet',
  LARGE_REFUND: 'currency_exchange', WRITE_OFF: 'delete_forever', TRANSFER: 'swap_horiz',
};

export default function ApprovalsPage() {
  const { approvals, respondToApproval } = useAppStore();
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [selected, setSelected] = useState<ApprovalRequest | null>(null);
  const [intended, setIntended] = useState<Extract<ApprovalStatus, 'APPROVED' | 'REJECTED'>>('APPROVED');
  const [responseNotes, setResponseNotes] = useState('');
  const [error, setError] = useState('');

  const filtered = approvals.filter((a) => filterStatus === 'ALL' || a.status === filterStatus);
  const pending = approvals.filter((a) => a.status === 'PENDING').length;

  const submit = () => {
    if (!selected) return;
    if (!responseNotes.trim()) {
      setError('Response notes are required.');
      return;
    }
    const result = respondToApproval(selected.id, intended, responseNotes.trim());
    if (result?.error) {
      setError(result.error);
      return;
    }
    setSelected(null);
    setResponseNotes('');
    setError('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-md-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-600 flex items-center justify-center">
            <span className="material-symbols-rounded text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>approval</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-brand-charcoal">Approval Engine</h1>
            <p className="text-xs text-brand-gray-500">Review and action pending operational approvals</p>
          </div>
          {pending > 0 && (
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-500 text-white">{pending} Pending</span>
          )}
        </div>
      </div>

      {pending > 0 && (
        <div className="p-4 rounded-2xl bg-orange-50 border border-orange-200 flex items-center gap-3">
          <span className="material-symbols-rounded text-orange-600 text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>warning</span>
          <div>
            <p className="text-sm font-bold text-orange-900">{pending} requests require your action</p>
            <p className="text-xs text-brand-gray-500">Transfers, stock write-offs, below-min sales, and expenses above ₦200,000 land here.</p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 flex-wrap">
        {['ALL','PENDING','APPROVED','REJECTED','EXPIRED'].map((s) => (
          <button key={s} onClick={() => setFilterStatus(s)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border ${filterStatus===s?'bg-brand-blue text-white border-brand-blue':'bg-white text-brand-gray-500 border-brand-gray-200 hover:border-brand-blue/30 hover:text-brand-blue'}`}>
            {s === 'ALL' ? 'All' : s}
          </button>
        ))}
      </div>

      <div className="space-y-3 stagger-children">
        {filtered.map((apr) => (
          <div key={apr.id} className={`md-surface p-5 animate-md-fade-in border-l-4 ${apr.priority==='CRITICAL'?'border-l-red-500':apr.priority==='HIGH'?'border-l-orange-500':apr.priority==='MEDIUM'?'border-l-amber-500':'border-l-blue-500'}`}>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 justify-between">
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${apr.status==='APPROVED'?'bg-emerald-50':apr.status==='REJECTED'?'bg-red-50':'bg-orange-50'}`}>
                  <span className={`material-symbols-rounded text-xl ${apr.status==='APPROVED'?'text-emerald-600':apr.status==='REJECTED'?'text-red-600':'text-orange-600'}`} style={{ fontVariationSettings: "'FILL' 1" }}>
                    {TYPE_ICONS[apr.type] || 'pending_actions'}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-mono text-xs text-brand-gray-400">{apr.referenceNumber}</span>
                    <span className={`md-chip text-[10px] ${STATUS_COLORS[apr.status]}`}>{apr.status}</span>
                    <span className={`md-chip text-[10px] border ${PRIORITY_COLORS[apr.priority]}`}>{apr.priority}</span>
                  </div>
                  <p className="font-bold text-sm text-brand-charcoal">{apr.subject}</p>
                  <p className="text-xs text-brand-gray-500 mt-0.5 leading-relaxed">{apr.description}</p>
                  {apr.responseNotes && (
                    <p className="text-xs text-brand-gray-600 mt-1 italic">Decision: {apr.responseNotes}</p>
                  )}
                  <div className="flex items-center gap-4 mt-2 text-[11px] text-brand-gray-400 flex-wrap">
                    <span>By: <span className="text-brand-charcoal font-medium">{apr.requestedByUserName}</span></span>
                    {apr.assignedToUserName && <span>→ <span className="text-brand-charcoal font-medium">{apr.assignedToUserName}</span></span>}
                    {apr.entityRef && <span>Ref: <span className="font-mono text-brand-blue">{apr.entityRef}</span></span>}
                    <span>{timeAgo(apr.requestedAt)}</span>
                  </div>
                </div>
              </div>

              {apr.status === 'PENDING' && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => { setSelected(apr); setIntended('APPROVED'); setResponseNotes(''); setError(''); }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition-all border border-emerald-200"
                  >
                    <span className="material-symbols-rounded text-sm">check_circle</span>
                    Approve
                  </button>
                  <button
                    onClick={() => { setSelected(apr); setIntended('REJECTED'); setResponseNotes(''); setError(''); }}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition-all border border-red-200"
                  >
                    <span className="material-symbols-rounded text-sm">cancel</span>
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {selected && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4 animate-md-fade-in">
            <h2 className="text-base font-bold text-brand-charcoal">
              {intended === 'APPROVED' ? 'Approve request' : 'Reject request'}
            </h2>
            <div className="p-3 rounded-xl bg-brand-gray-50 border border-brand-gray-200 text-xs space-y-1">
              <p className="font-bold text-brand-charcoal">{selected.subject}</p>
              <p className="text-brand-gray-500">{selected.description}</p>
              <p className="text-brand-gray-400 font-mono">{selected.referenceNumber}</p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-gray-600 mb-1">Response Notes *</label>
              <textarea
                className="md-input resize-none"
                rows={3}
                placeholder="Provide justification for your decision…"
                value={responseNotes}
                onChange={(e) => setResponseNotes(e.target.value)}
              />
              {error && <p className="text-xs text-red-600 font-semibold mt-1">{error}</p>}
            </div>
            <div className="flex gap-2 pt-1">
              <button onClick={() => { setSelected(null); setResponseNotes(''); }} className="flex-1 py-2 text-sm text-brand-gray-600 hover:bg-brand-gray-100 rounded-xl">Cancel</button>
              <button
                onClick={submit}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-white text-sm font-bold transition-all ${
                  intended === 'REJECTED' ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'
                }`}
              >
                <span className="material-symbols-rounded text-sm">{intended === 'REJECTED' ? 'cancel' : 'check_circle'}</span>
                {intended === 'REJECTED' ? 'Reject' : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
