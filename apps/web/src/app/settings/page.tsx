'use client';
import React, { useEffect, useState } from 'react';
import { useAppStore } from '@/lib/store';
import { isMfaEnabled, setMfaEnabled } from '@/lib/persist';
import { downloadOpsBackup, restoreOpsBackup, listLocalBackups, restoreLocalBackup, snapshotLocalBackup, type LocalBackupMeta } from '@/lib/backup';
import type { PlatformSettings } from '@abutwins/types';

interface SettingEntry {
  key: string;
  label: string;
  type: string;
  value: string | boolean;
  options?: string[];
}

interface SettingSection {
  id: string;
  label: string;
  icon: string;
  settings: SettingEntry[];
}

const SETTING_SECTIONS: SettingSection[] = [
  {
    id: 'organization', label: 'Organization', icon: 'business',
    settings: [
      { key: 'orgName', label: 'Organization Name', type: 'text', value: 'Abu Twins Softskills Investment Ltd' },
      { key: 'currency', label: 'Primary Currency', type: 'select', value: 'NGN', options: ['NGN', 'USD', 'GBP', 'EUR'] },
      { key: 'timezone', label: 'Timezone', type: 'select', value: 'Africa/Lagos', options: ['Africa/Lagos', 'UTC', 'Europe/London'] },
    ],
  },
  {
    id: 'inventory', label: 'Inventory Rules', icon: 'inventory_2',
    settings: [
      { key: 'lowStockThreshold', label: 'Low Stock Alert Threshold', type: 'number', value: '5' },
      { key: 'requireImeiValidation', label: 'Require Luhn IMEI Validation', type: 'toggle', value: true },
      { key: 'allowNegativeStock', label: 'Allow Negative Stock', type: 'toggle', value: false },
    ],
  },
  {
    id: 'sales', label: 'Sales Rules', icon: 'point_of_sale',
    settings: [
      { key: 'allowBelowMinPrice', label: 'Allow Sales Below Min Price', type: 'toggle', value: false },
      { key: 'belowMinRequiresApproval', label: 'Below Min Requires Approval', type: 'toggle', value: true },
      { key: 'defaultPaymentMethod', label: 'Default Payment Method', type: 'select', value: 'TRANSFER', options: ['CASH','POS','TRANSFER','CREDIT'] },
    ],
  },
  {
    id: 'approvals', label: 'Approval Thresholds', icon: 'approval',
    settings: [
      { key: 'expenseThreshold', label: 'Expense Approval Threshold (₦)', type: 'number', value: '200000' },
      { key: 'refundThreshold', label: 'Refund Approval Threshold (₦)', type: 'number', value: '500000' },
      { key: 'adjustmentRequiresApproval', label: 'Stock Adjustment Requires Approval', type: 'toggle', value: true },
    ],
  },
  {
    id: 'notifications', label: 'Notification Preferences', icon: 'notifications',
    settings: [
      { key: 'lowStockNotif', label: 'Low Stock Alerts', type: 'toggle', value: true },
      { key: 'approvalNotif', label: 'Approval Request Alerts', type: 'toggle', value: true },
      { key: 'transferNotif', label: 'Transfer Confirmations', type: 'toggle', value: true },
      { key: 'debtOverdueNotif', label: 'Overdue Debt Alerts', type: 'toggle', value: true },
    ],
  },
  {
    id: 'whatsapp', label: 'WhatsApp', icon: 'chat',
    settings: [],
  },
  {
    id: 'security', label: 'Access & MFA', icon: 'security',
    settings: [
      { key: 'mfaEnabled', label: 'Require email OTP at login (demo)', type: 'toggle', value: false },
      { key: 'sessionTimeoutMinutes', label: 'Idle session timeout (minutes)', type: 'number', value: '30' },
    ],
  },
];

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState('organization');
  const [saved, setSaved] = useState(false);
  const [mfaOn, setMfaOn] = useState(true);
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<LocalBackupMeta[]>([]);
  const { whatsapp, updateWhatsappConfig, settings, updateSettings } = useAppStore();

  useEffect(() => {
    setMfaOn(isMfaEnabled());
    void listLocalBackups().then(setSnapshots);
  }, []);

  const currentSection = SETTING_SECTIONS.find(s => s.id === activeSection)!;

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-5xl mx-auto animate-md-fade-in space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl flex items-center justify-center" style={{ background: '#374151' }}>
          <span className="material-symbols-rounded text-white text-xl" style={{ fontVariationSettings: "'FILL' 1" }}>settings</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-brand-charcoal">Platform Settings</h1>
          <p className="text-xs text-brand-gray-500">Configure organizational rules, approval thresholds and preferences</p>
        </div>
      </div>

      {saved && (
        <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 animate-md-fade-in">
          <span className="material-symbols-rounded text-emerald-600" style={{ fontVariationSettings: "'FILL' 1" }}>check_circle</span>
          <p className="text-sm font-semibold text-emerald-800">Settings saved successfully.</p>
        </div>
      )}

      <div className="flex gap-6">
        {/* Sidebar nav */}
        <div className="w-52 shrink-0 space-y-1">
          {SETTING_SECTIONS.map((section) => (
            <button key={section.id} onClick={() => setActiveSection(section.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-left transition-all ${activeSection === section.id ? 'bg-brand-blue text-white shadow-sm' : 'text-brand-gray-600 hover:bg-brand-blue/8 hover:text-brand-blue'}`}>
              <span className="material-symbols-rounded text-[18px]" style={{ fontVariationSettings: activeSection === section.id ? "'FILL' 1" : "'FILL' 0" }}>{section.icon}</span>
              {section.label}
            </button>
          ))}
        </div>

        {/* Settings panel */}
        <div className="flex-1 md-surface p-6 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-brand-gray-100">
            <span className="material-symbols-rounded text-brand-blue text-2xl" style={{ fontVariationSettings: "'FILL' 1" }}>{currentSection.icon}</span>
            <h2 className="text-base font-bold text-brand-charcoal">{currentSection.label}</h2>
          </div>

          <div className="space-y-5">
            {activeSection === 'security' ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-brand-charcoal">Require email OTP at login</p>
                    <p className="text-[11px] text-brand-gray-400 mt-0.5">Demo OTP is 202626. Disable only on trusted warehouse tablets.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !mfaOn;
                      setMfaOn(next);
                      setMfaEnabled(next);
                    }}
                    className={`relative inline-flex w-12 h-6 rounded-full transition-colors ${mfaOn ? 'bg-brand-blue' : 'bg-brand-gray-300'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${mfaOn ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
                <div>
                  <p className="text-sm font-semibold text-brand-charcoal mb-1">Idle session timeout (minutes)</p>
                  <input
                    type="number"
                    min={0}
                    className="md-input py-2 text-sm w-auto min-w-[150px]"
                    value={settings.sessionTimeoutMinutes}
                    onChange={(e) => updateSettings({ sessionTimeoutMinutes: Number(e.target.value) || 0 })}
                  />
                  <p className="text-[11px] text-brand-gray-400 mt-1">Set 0 to disable auto sign-out on idle warehouse tablets.</p>
                </div>
              </div>
            ) : activeSection === 'whatsapp' ? (
              <div className="space-y-5">
                <div className="flex items-center justify-between gap-4">
                  <p className="text-sm font-semibold text-brand-charcoal">Enable WhatsApp send</p>
                  <button
                    type="button"
                    onClick={() => updateWhatsappConfig({ enabled: !whatsapp.enabled })}
                    className={`relative inline-flex w-12 h-6 rounded-full transition-colors ${whatsapp.enabled ? 'bg-brand-blue' : 'bg-brand-gray-300'}`}
                  >
                    <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${whatsapp.enabled ? 'translate-x-6' : 'translate-x-0.5'}`} />
                  </button>
                </div>
                <div>
                  <p className="text-sm font-semibold text-brand-charcoal mb-1">Business WhatsApp number</p>
                  <input
                    className="md-input"
                    value={whatsapp.businessNumber}
                    onChange={(e) => updateWhatsappConfig({ businessNumber: e.target.value })}
                    placeholder="2348031002000"
                  />
                  <p className="text-[11px] text-brand-gray-400 mt-1">Use international format without +. Receipts and debt reminders open WhatsApp with a prefilled message.</p>
                </div>
                {[
                  { key: 'sendReceipts' as const, label: 'Send receipts to customers' },
                  { key: 'sendDebtReminders' as const, label: 'Send overdue debt reminders' },
                  { key: 'sendRepairComplete' as const, label: 'Notify when repairs complete' },
                ].map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-4">
                    <p className="text-sm font-semibold text-brand-charcoal">{item.label}</p>
                    <button
                      type="button"
                      onClick={() => updateWhatsappConfig({ [item.key]: !whatsapp[item.key] })}
                      className={`relative inline-flex w-12 h-6 rounded-full transition-colors ${whatsapp[item.key] ? 'bg-brand-blue' : 'bg-brand-gray-300'}`}
                    >
                      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${whatsapp[item.key] ? 'translate-x-6' : 'translate-x-0.5'}`} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              currentSection.settings.filter((s) => s.key !== 'mfaEnabled' && s.key !== 'sessionTimeoutMinutes').map((setting) => {
              const live = settings[setting.key as keyof PlatformSettings];
              const on = typeof live === 'boolean' ? live : Boolean(setting.value);
              return (
              <div key={setting.key} className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-brand-charcoal">{setting.label}</p>
                </div>
                <div className="shrink-0">
                  {setting.type === 'toggle' ? (
                    <button
                      type="button"
                      onClick={() => updateSettings({ [setting.key]: !on } as Partial<PlatformSettings>)}
                      className={`relative inline-flex w-12 h-6 rounded-full transition-colors ${on ? 'bg-brand-blue' : 'bg-brand-gray-300'}`}
                    >
                      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : 'translate-x-0.5'}`} />
                    </button>
                  ) : setting.type === 'select' ? (
                    <select
                      value={String(live ?? setting.value)}
                      onChange={(e) => updateSettings({ [setting.key]: e.target.value } as Partial<PlatformSettings>)}
                      className="md-input py-2 text-sm w-auto min-w-[150px]"
                    >
                      {(setting.options ?? []).map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input
                      type={setting.type}
                      value={String(live ?? setting.value)}
                      onChange={(e) =>
                        updateSettings({
                          [setting.key]: setting.type === 'number' ? Number(e.target.value) || 0 : e.target.value,
                        } as Partial<PlatformSettings>)
                      }
                      className="md-input py-2 text-sm w-auto min-w-[150px]"
                    />
                  )}
                </div>
              </div>
            );}))}
          </div>

          <div className="flex justify-between pt-4 border-t border-brand-gray-100">
            <div className="flex items-center gap-2">
              <button type="button" onClick={downloadOpsBackup} className="md-btn-tonal text-xs">
                <span className="material-symbols-rounded text-lg">download</span>
                Export ops backup
              </button>
              <label className="md-btn-tonal text-xs cursor-pointer">
                <span className="material-symbols-rounded text-lg">upload</span>
                Restore ops backup
                <input
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    setRestoreError(null);
                    setRestoreMessage(null);
                    const result = await restoreOpsBackup(file);
                    if (result.error) {
                      setRestoreError(result.error);
                      return;
                    }
                    setRestoreMessage(`Restored ${file.name}. Serialized stock and ledgers are live.`);
                  }}
                />
              </label>
            </div>
            <button onClick={handleSave} className="md-btn-primary">
              <span className="material-symbols-rounded text-lg">save</span>
              Save Changes
            </button>
          </div>
          {restoreError && <p className="text-xs font-semibold text-red-600">{restoreError}</p>}
          {restoreMessage && <p className="text-xs font-semibold text-emerald-700">{restoreMessage}</p>}
          <div className="pt-2 space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-brand-gray-500 uppercase">Tablet snapshots (kept 7)</p>
              <button
                type="button"
                className="text-xs font-bold text-brand-blue"
                onClick={async () => {
                  await snapshotLocalBackup();
                  setSnapshots(await listLocalBackups());
                  setRestoreMessage('Local snapshot saved on this tablet.');
                }}
              >
                Snapshot now
              </button>
            </div>
            {snapshots.length === 0 ? (
              <p className="text-[11px] text-brand-gray-400">No automatic snapshots yet. They run every 6 hours while the app is open.</p>
            ) : (
              snapshots.map((snap) => (
                <div key={snap.id} className="flex items-center justify-between text-xs border border-brand-gray-100 rounded-xl px-3 py-2">
                  <span className="font-mono text-brand-gray-600">{new Date(snap.createdAt).toLocaleString()}</span>
                  <button
                    type="button"
                    className="font-bold text-brand-blue"
                    onClick={async () => {
                      const result = await restoreLocalBackup(snap.id);
                      if (result.error) setRestoreError(result.error);
                      else setRestoreMessage(`Restored snapshot from ${new Date(snap.createdAt).toLocaleString()}.`);
                    }}
                  >
                    Restore
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
