'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Search,
  Filter,
  FileText,
  Clock,
  UserCheck,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';

export default function AuditPage() {
  const { auditEvents } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);

  const filteredEvents = auditEvents.filter((ev) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      ev.action.toLowerCase().includes(q) ||
      ev.actorUserName.toLowerCase().includes(q) ||
      ev.correlationId.toLowerCase().includes(q) ||
      ev.entityId.toLowerCase().includes(q) ||
      (ev.reason && ev.reason.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-brand-charcoal">
            Immutable Audit Ledger & Security Events
          </h1>
          <p className="text-xs text-brand-gray-500 font-medium mt-0.5">
            Append-only chronological record of all inventory state changes and administrative overrides.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-brand-blue/10 text-brand-blue font-bold text-xs">
          {filteredEvents.length} Audit Records
        </span>
      </div>

      {/* Search Filter */}
      <div className="bg-white p-4 rounded-2xl border border-brand-gray-200 shadow-card">
        <div className="relative">
          <Search className="w-4 h-4 text-brand-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by action, user, reason, entity or correlation ID..."
            className="w-full pl-10 pr-4 py-2 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-medium text-brand-charcoal focus:bg-white focus:outline-none focus:border-brand-blue"
          />
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white rounded-2xl border border-brand-gray-200 shadow-card overflow-hidden">
        <div className="p-4 border-b border-brand-gray-100 bg-brand-cream/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-brand-blue" />
            <span className="text-xs font-extrabold font-heading text-brand-charcoal uppercase tracking-wider">
              Immutable Transaction Trail
            </span>
          </div>
          <span className="text-[11px] text-brand-gray-500 font-medium">
            Protected by OWASP ASVS Level 2 Assurance
          </span>
        </div>

        <div className="divide-y divide-brand-gray-100">
          {filteredEvents.map((ev) => {
            const isExpanded = expandedEventId === ev.eventId;
            return (
              <div key={ev.eventId} className="p-4 hover:bg-brand-gray-50/80 transition-colors">
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => setExpandedEventId(isExpanded ? null : ev.eventId)}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-brand-blue mt-1.5 shrink-0" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-brand-charcoal font-heading">
                          {ev.action.replace(/_/g, ' ')}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-brand-gray-100 text-brand-gray-700">
                          {ev.entityType}
                        </span>
                      </div>
                      <p className="text-xs text-brand-gray-500 mt-0.5">
                        Actor: <strong className="text-brand-charcoal">{ev.actorUserName}</strong> (
                        <span className="text-brand-blue">{ev.actorRole}</span>)
                      </p>
                      {ev.reason && (
                        <p className="text-[11px] text-brand-gray-600 italic mt-0.5">
                          Reason: &ldquo;{ev.reason}&rdquo;
                        </p>
                      )}
                      {(ev.actorDeviceId || ev.userAgent) && (
                        <p className="text-[10px] text-brand-gray-400 mt-0.5 font-mono">
                          {ev.actorDeviceId ? `Tablet ${ev.actorDeviceId.slice(0, 8)}` : 'Tablet unknown'}
                          {ev.ip ? ` · ${ev.ip}` : ''}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs">
                    <div className="text-right">
                      <div className="font-mono text-[10px] text-brand-gray-400">
                        {ev.correlationId}
                      </div>
                      <div className="text-brand-gray-500 text-[11px]">
                        {new Date(ev.timestamp).toLocaleString()}
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-brand-gray-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-brand-gray-400" />
                    )}
                  </div>
                </div>

                {/* Expanded Details / State Diffs */}
                {isExpanded && (
                  <div className="mt-4 p-4 rounded-xl bg-brand-gray-100 border border-brand-gray-200 text-xs space-y-3 animate-in fade-in">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gray-500">
                          Before State Snapshot
                        </span>
                        <pre className="p-2.5 rounded-lg bg-white border border-brand-gray-200 font-mono text-[11px] overflow-x-auto text-brand-charcoal mt-1">
                          {ev.before ? JSON.stringify(ev.before, null, 2) : 'null (Created)'}
                        </pre>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-brand-gray-500">
                          After State Snapshot
                        </span>
                        <pre className="p-2.5 rounded-lg bg-white border border-brand-gray-200 font-mono text-[11px] overflow-x-auto text-brand-charcoal mt-1">
                          {ev.after ? JSON.stringify(ev.after, null, 2) : 'null'}
                        </pre>
                      </div>
                    </div>
                    {(ev.userAgent || ev.actorDeviceId) && (
                      <p className="text-[10px] text-brand-gray-500 font-mono break-all">
                        UA: {ev.userAgent || 'n/a'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
