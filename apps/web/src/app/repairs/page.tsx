'use client';

import React, { useState } from 'react';
import {
  Wrench,
  CheckCircle2,
  XCircle,
  Plus,
  UserCheck,
  Cpu,
  ShieldCheck,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import type { RepairTicket } from '@abutwins/types';
import { repairCompleteMessage, whatsappUrl } from '@/lib/whatsapp';

export default function RepairsPage() {
  const { repairs, devices, customers, createRepairTicket, completeRepairQC, advanceRepairStatus, collectRepair, whatsapp } = useAppStore();

  const [isLoggingTicket, setIsLoggingTicket] = useState(false);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(devices[0]?.id || '');
  const [reportedProblem, setReportedProblem] = useState('');
  const [technicianName, setTechnicianName] = useState('Engr. Taiwo');

  // QC modal state
  const [qcTicket, setQcTicket] = useState<RepairTicket | null>(null);
  const [qcNotes, setQcNotes] = useState('');

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId);

  const handleLogTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDevice || !reportedProblem) return;

    createRepairTicket({
      deviceId: selectedDevice.id,
      imei1: selectedDevice.imei1,
      productName: selectedDevice.productName,
      reportedProblem,
      technicianUserName: technicianName,
    });

    setIsLoggingTicket(false);
    setReportedProblem('');
  };

  const handleQCResult = (passed: boolean) => {
    if (!qcTicket) return;
    completeRepairQC(qcTicket.id, passed, qcNotes);
    if (passed && whatsapp.enabled && whatsapp.sendRepairComplete) {
      const customer =
        customers.find((c) => c.id === qcTicket.customerId) ||
        customers.find((c) => c.name === qcTicket.customerName);
      const phone = customer?.phone;
      if (phone) {
        window.open(
          whatsappUrl(
            phone,
            repairCompleteMessage({
              customerName: qcTicket.customerName || customer.name,
              ticketNumber: qcTicket.ticketNumber,
              productName: qcTicket.productName,
            })
          ),
          '_blank'
        );
      }
    }
    setQcTicket(null);
    setQcNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold font-heading text-brand-charcoal">
            Abu Twins Technical Workshop & Quality Control
          </h1>
          <p className="text-xs text-brand-gray-500 font-medium mt-0.5">
            Diagnose faults, replace parts, and enforce mandatory QC pass before devices restock.
          </p>
        </div>
        <button
          onClick={() => setIsLoggingTicket(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-bold transition-all shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Log Repair Ticket</span>
        </button>
      </div>

      {/* Repair Tickets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {repairs.map((ticket) => {
          const isCompleted = ticket.status === 'COMPLETED_PASSED';
          const isFailed = ticket.status === 'COMPLETED_FAILED';
          const isCollected = ticket.status === 'COLLECTED';
          const canAdvance = ticket.status === 'LOGGED' || ticket.status === 'DIAGNOSING' || ticket.status === 'WAITING_FOR_PARTS';
          const canQc = ticket.status === 'IN_PROGRESS' || ticket.status === 'QUALITY_CHECK';

          return (
            <div
              key={ticket.id}
              className="bg-white rounded-2xl border border-brand-gray-200 shadow-card p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-mono font-bold text-xs text-brand-blue">
                    {ticket.ticketNumber}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                      isCompleted || isCollected
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isFailed
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {ticket.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="font-bold text-sm text-brand-charcoal mb-1">
                  {ticket.productName}
                </div>
                <p className="text-xs font-mono text-brand-blue font-bold mb-3">
                  IMEI: {ticket.imei1}
                </p>

                <div className="p-3 rounded-xl bg-brand-gray-50 border border-brand-gray-100 space-y-1.5 text-xs mb-4">
                  <div>
                    <span className="text-brand-gray-400 font-medium">Reported Problem:</span>
                    <p className="font-bold text-brand-charcoal">{ticket.reportedProblem}</p>
                  </div>
                  {ticket.diagnosisNotes && (
                    <div>
                      <span className="text-brand-gray-400 font-medium">Diagnosis:</span>
                      <p className="font-medium text-brand-gray-600">{ticket.diagnosisNotes}</p>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 border-t border-brand-gray-200/60">
                    <span className="text-brand-gray-400">Technician:</span>
                    <span className="font-bold text-brand-charcoal">
                      {ticket.technicianUserName || 'Unassigned'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-brand-gray-400">Total Cost:</span>
                    <span className="font-bold text-brand-olive-dark font-heading">
                      ₦{ticket.totalCost.toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* QC Action */}
              {canAdvance && (
                <button
                  onClick={() => advanceRepairStatus(ticket.id)}
                  className="w-full py-2.5 px-3 rounded-xl bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs mb-2"
                >
                  <Cpu className="w-4 h-4" />
                  <span>
                    {ticket.status === 'LOGGED' ? 'Start Diagnosis' : ticket.status === 'DIAGNOSING' ? 'Begin Repair' : 'Resume Repair'}
                  </span>
                </button>
              )}

              {canQc && (
                <button
                  onClick={() => setQcTicket(ticket)}
                  className="w-full py-2.5 px-3 rounded-xl bg-brand-olive hover:bg-brand-olive-hover text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Execute QC Inspection</span>
                </button>
              )}

              {isCompleted && (
                <button
                  onClick={() => collectRepair(ticket.id)}
                  className="w-full py-2.5 px-3 rounded-xl bg-brand-gray-100 hover:bg-brand-gray-200 text-brand-charcoal text-xs font-bold mt-2"
                >
                  Mark Collected
                </button>
              )}

              {ticket.qcNotes && (
                <div className="p-2 rounded-lg bg-brand-cream/40 text-[11px] text-brand-charcoal italic border border-brand-gray-200">
                  QC Notes: &ldquo;{ticket.qcNotes}&rdquo;
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Log Ticket Modal */}
      {isLoggingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-brand-gray-200 overflow-hidden flex flex-col">
            <div className="p-5 border-b border-brand-gray-100 flex items-center justify-between bg-brand-cream/30">
              <h2 className="text-base font-extrabold font-heading text-brand-charcoal">
                Log New Workshop Ticket
              </h2>
              <button
                onClick={() => setIsLoggingTicket(false)}
                className="p-1 rounded-full hover:bg-brand-gray-200 text-brand-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLogTicket} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1">
                  Select Device to Repair *
                </label>
                <select
                  value={selectedDeviceId}
                  onChange={(e) => setSelectedDeviceId(e.target.value)}
                  className="w-full p-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal focus:outline-none"
                >
                  {devices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.productName} — IMEI: {d.imei1} ({d.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1">
                  Assign Lead Technician
                </label>
                <select
                  value={technicianName}
                  onChange={(e) => setTechnicianName(e.target.value)}
                  className="w-full p-2.5 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs font-bold text-brand-charcoal"
                >
                  <option value="Engr. Taiwo">Engr. Taiwo (Lead Hardware)</option>
                  <option value="Engr. Kehinde">Engr. Kehinde (Screens & FaceID)</option>
                  <option value="Engr. Sodiq">Engr. Sodiq (Batteries & Charging IC)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1">
                  Reported Problem Description *
                </label>
                <textarea
                  required
                  value={reportedProblem}
                  onChange={(e) => setReportedProblem(e.target.value)}
                  placeholder="e.g. Broken screen digitizer, touch dead zone on top half..."
                  rows={3}
                  className="w-full p-3 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs text-brand-charcoal focus:outline-none focus:bg-white"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsLoggingTicket(false)}
                  className="px-4 py-2 rounded-xl bg-brand-gray-100 text-brand-charcoal text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-brand-blue hover:bg-brand-blue-hover text-white text-xs font-bold shadow-sm"
                >
                  Create Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QC Modal */}
      {qcTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-brand-charcoal/60 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-brand-gray-200 overflow-hidden flex flex-col">
            <div className="p-5 border-b border-brand-gray-100 bg-brand-cream/30 flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold font-heading text-brand-charcoal">
                  Quality Control Sign-Off
                </h2>
                <p className="text-xs font-mono text-brand-blue">{qcTicket.ticketNumber}</p>
              </div>
              <button
                onClick={() => setQcTicket(null)}
                className="p-1 rounded-full hover:bg-brand-gray-200 text-brand-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-brand-gray-600">
                Verifying repair of <strong>{qcTicket.productName}</strong> (IMEI: {qcTicket.imei1}). Passing QC will make this device <strong>AVAILABLE (REFURBISHED)</strong> in stock.
              </p>

              <div>
                <label className="block text-xs font-bold text-brand-charcoal mb-1">
                  QC Inspection Notes
                </label>
                <textarea
                  value={qcNotes}
                  onChange={(e) => setQcNotes(e.target.value)}
                  placeholder="e.g. 100% functional test passed. Display calibration and TrueTone verified."
                  rows={2}
                  className="w-full p-3 bg-brand-gray-50 rounded-xl border border-brand-gray-200 text-xs text-brand-charcoal focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  onClick={() => handleQCResult(false)}
                  className="py-2.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center justify-center gap-2 border border-red-200"
                >
                  <XCircle className="w-4 h-4" />
                  <span>QC Fail / Rework</span>
                </button>
                <button
                  onClick={() => handleQCResult(true)}
                  className="py-2.5 px-4 rounded-xl bg-brand-olive hover:bg-brand-olive-hover text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>QC Pass & Restock</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
