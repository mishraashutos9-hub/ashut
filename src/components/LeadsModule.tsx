import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpDown,
  CalendarPlus,
  Download,
  Edit3,
  Handshake,
  Loader2,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { CrmStore } from '../store/useCrmStore';
import {
  FuelType,
  Lead,
  LeadSource,
  LeadStatus,
  PurchaseTimeline,
  UserRole,
} from '../types/crm';
import {
  exportToCsv,
  formatDateDisplay,
  formatINR,
  formatPhoneDisplay,
  isValidEmail,
  isValidIndianPhone,
  normalizePhone,
  parseCsvText,
} from '../utils/formatters';
import { aiQuickFillLead } from '../lib/aiClient';
import {
  ChevronPath,
  Modal,
  SalesCoachCard,
  StatusBadge,
  statusTone,
} from './CommonUI';

const LEAD_STEPS: LeadStatus[] = [
  'New',
  'Contacted',
  'Test Drive Booked',
  'Qualified',
  'Lost',
];

const LEAD_SOURCES: LeadSource[] = [
  'Walk-in',
  'Website',
  'Phone',
  'Referral',
  'Social Media',
  'Auto Expo',
];

export function LeadsModule({
  store,
  role,
  activeExecId,
  actorName,
  selectedLeadId,
  onSelectLead,
  openNewTrigger,
  onClearNewTrigger,
  onBookTestDriveForLead,
  onNavigateToDeal,
}: {
  store: CrmStore;
  role: UserRole;
  activeExecId: string;
  actorName: string;
  selectedLeadId: string | null;
  onSelectLead: (id: string | null) => void;
  openNewTrigger: boolean;
  onClearNewTrigger: () => void;
  onBookTestDriveForLead: (lead: Lead) => void;
  onNavigateToDeal: (dealId: string) => void;
}) {
  const { data } = store;
  const executives = useMemo(
    () => data.users.filter((u) => u.role === 'Sales Executive'),
    [data.users]
  );

  // List filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'updatedAt' | 'name' | 'status'>('updatedAt');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Modals
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [changeOwnerOpen, setChangeOwnerOpen] = useState(false);
  const [bulkNewOwnerId, setBulkNewOwnerId] = useState(executives[0]?.id ?? 'exec_1');
  const [lostModalLead, setLostModalLead] = useState<Lead | null>(null);
  const [lostReasonDraft, setLostReasonDraft] = useState('');

  // Record detail tab
  const [activeTab, setActiveTab] = useState<'details' | 'related' | 'activity' | 'feedback'>(
    'details'
  );
  const [activityType, setActivityType] = useState<'Call' | 'WhatsApp' | 'Email' | 'Meeting' | 'Note'>('Call');
  const [activityText, setActivityText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync external "+ New Lead" trigger
  React.useEffect(() => {
    if (openNewTrigger) {
      setEditingLead(null);
      setFormOpen(true);
      onClearNewTrigger();
    }
  }, [openNewTrigger, onClearNewTrigger]);

  const roleScopedLeads = useMemo(() => {
    if (role === 'Sales Executive') {
      return data.leads.filter((l) => l.ownerId === activeExecId);
    }
    return data.leads;
  }, [data.leads, role, activeExecId]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    const normQ = normalizePhone(q);

    const list = roleScopedLeads.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && l.source !== sourceFilter) return false;
      if (modelFilter !== 'all' && l.interestedModelId !== modelFilter) return false;
      if (ownerFilter !== 'all' && l.ownerId !== ownerFilter) return false;
      if (q) {
        const full = `${l.firstName} ${l.lastName}`.toLowerCase();
        const phoneMatch = normQ.length >= 4 && normalizePhone(l.phone).includes(normQ);
        if (
          !full.includes(q) &&
          !l.email.toLowerCase().includes(q) &&
          !l.phone.includes(q) &&
          !phoneMatch
        ) {
          return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'name') {
        cmp = `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
      } else if (sortBy === 'status') {
        cmp = a.status.localeCompare(b.status);
      } else {
        cmp = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [
    roleScopedLeads,
    search,
    statusFilter,
    sourceFilter,
    modelFilter,
    ownerFilter,
    sortBy,
    sortDir,
  ]);

  const selectedLead = useMemo(
    () => roleScopedLeads.find((l) => l.id === selectedLeadId) ?? null,
    [roleScopedLeads, selectedLeadId]
  );

  const handleChevronSelect = (lead: Lead, nextStatus: LeadStatus) => {
    if (nextStatus === lead.status) return;
    if (nextStatus === 'Lost') {
      setLostModalLead(lead);
      setLostReasonDraft(lead.lostReason ?? '');
      return;
    }
    store.updateLead(lead.id, { status: nextStatus, lostReason: undefined }, actorName);
  };

  const handleExportCsv = () => {
    const rows = filteredLeads.map((l) => ({
      FirstName: l.firstName,
      LastName: l.lastName,
      Phone: l.phone,
      Email: l.email,
      Source: l.source,
      Model: data.vehicles.find((v) => v.id === l.interestedModelId)?.name ?? '',
      Budget: l.budgetRange,
      Fuel: l.fuelPreference,
      Timeline: l.purchaseTimeline,
      Exchange: l.exchangeVehicle ? 'Yes' : 'No',
      Finance: l.financeNeeded ? 'Yes' : 'No',
      Owner: data.users.find((u) => u.id === l.ownerId)?.name ?? '',
      Status: l.status,
    }));
    exportToCsv('driveiq-leads.csv', rows);
  };

  const handleImportCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const rows = parseCsvText(text);
      const now = new Date().toISOString();
      const imported: Lead[] = [];
      let skipped = 0;

      rows.forEach((row, idx) => {
        const firstName = row.FirstName || row.firstName || row.Name?.split(' ')[0] || '';
        const lastName =
          row.LastName || row.lastName || row.Name?.split(' ').slice(1).join(' ') || 'Guest';
        const rawPhone = row.Phone || row.phone || '';
        const email = row.Email || row.email || `${firstName.toLowerCase() || 'lead'}@example.com`;
        const normPhone = normalizePhone(rawPhone);
        if (!firstName || !/^\d{10}$/.test(normPhone)) {
          skipped++;
          return;
        }
        const matchedVehicle =
          data.vehicles.find((v) =>
            v.name.toLowerCase().includes((row.Model || row.model || '').toLowerCase())
          ) ?? data.vehicles[0];
        imported.push({
          id: `lead_imp_${Date.now()}_${idx}`,
          firstName,
          lastName,
          phone: normPhone,
          email: isValidEmail(email) ? email : `${firstName.toLowerCase()}@example.com`,
          source: (LEAD_SOURCES.includes(row.Source as LeadSource)
            ? row.Source
            : 'Website') as LeadSource,
          interestedModelId: matchedVehicle.id,
          budgetRange: row.Budget || 'Rs. 12L - 16L',
          fuelPreference: matchedVehicle.fuel,
          purchaseTimeline: '1-3 months',
          exchangeVehicle: (row.Exchange || '').toLowerCase() === 'yes',
          financeNeeded: (row.Finance || '').toLowerCase() === 'yes',
          ownerId: role === 'Sales Executive' ? activeExecId : executives[0]?.id ?? 'exec_1',
          status: 'New',
          notes: row.Notes || 'Imported via CSV batch upload.',
          createdAt: now,
          updatedAt: now,
        });
      });

      if (imported.length > 0) {
        store.importLeadsBulk(imported);
      }
      setImportFeedback(
        `Imported ${imported.length} lead(s)${
          skipped > 0 ? ` (${skipped} skipped due to missing name or 10-digit phone)` : ''
        }.`
      );
      setTimeout(() => setImportFeedback(null), 5000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setSourceFilter('all');
    setModelFilter('all');
    setOwnerFilter('all');
  };

  // RECORD DETAIL VIEW
  if (selectedLead) {
    const vehicle = data.vehicles.find((v) => v.id === selectedLead.interestedModelId) ?? null;
    const owner = data.users.find((u) => u.id === selectedLead.ownerId);
    const relatedTestDrives = data.testDrives.filter((td) => td.leadId === selectedLead.id);
    const relatedDeals = data.deals.filter((d) => d.leadId === selectedLead.id);
    const activities = data.activities.filter(
      (a) => a.recordType === 'lead' && a.recordId === selectedLead.id
    );
    const feedbacks = data.feedbacks.filter(
      (f) => f.recordType === 'lead' && f.recordId === selectedLead.id
    );

    return (
      <div className="space-y-5">
        {/* Top Back & Highlights Panel */}
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectLead(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Leads
              </button>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-lg font-bold text-[#0A2540]">
                    {selectedLead.firstName} {selectedLead.lastName}
                  </h1>
                  <StatusBadge
                    label={selectedLead.status}
                    tone={statusTone(selectedLead.status)}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Lead · {selectedLead.source} · Owner: {owner?.name ?? 'Unassigned'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onBookTestDriveForLead(selectedLead)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
              >
                <CalendarPlus className="w-3.5 h-3.5 text-[#0B5FFF]" />
                Schedule Test Drive
              </button>
              {role !== 'Customer Relations' && (
                <button
                  type="button"
                  onClick={() => {
                    const converted = store.convertLeadToDeal(selectedLead.id, actorName);
                    if (converted) onNavigateToDeal(converted.deal.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
                >
                  <Handshake className="w-3.5 h-3.5" />
                  Convert to Deal
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingLead(selectedLead);
                  setFormOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  store.deleteLeadWithUndo(selectedLead.id);
                  onSelectLead(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </div>

          {/* Highlights Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-blue-50 text-xs">
            <div>
              <div className="text-slate-400">Mobile</div>
              <div className="font-semibold text-[#0A2540] mt-0.5 font-mono-num">
                {formatPhoneDisplay(selectedLead.phone)}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Interested Model</div>
              <div className="font-semibold text-[#0A2540] mt-0.5">
                {vehicle?.name ?? '—'}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Budget & Timeline</div>
              <div className="font-semibold text-[#0A2540] mt-0.5">
                {selectedLead.budgetRange} · {selectedLead.purchaseTimeline}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Ex-Showroom Reference</div>
              <div className="font-semibold text-[#0B5FFF] mt-0.5 font-mono-num">
                {vehicle ? formatINR(vehicle.exShowroomPrice) : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Clickable Chevron Status Path */}
        <ChevronPath
          steps={LEAD_STEPS}
          current={selectedLead.status}
          onSelect={(step) => handleChevronSelect(selectedLead, step)}
        />

        {selectedLead.status === 'Lost' && selectedLead.lostReason && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
            <span className="font-semibold">Lost Reason:</span> {selectedLead.lostReason}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 cols: Tabs */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-xl border border-blue-100 shadow-xs overflow-hidden">
              <div className="flex border-b border-blue-100 px-4 bg-[#F4F8FF]/50">
                {(['details', 'related', 'activity', 'feedback'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-3 text-xs font-semibold capitalize border-b-2 transition-colors cursor-pointer ${
                      activeTab === tab
                        ? 'border-[#0B5FFF] text-[#0B5FFF]'
                        : 'border-transparent text-slate-500 hover:text-[#0A2540]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="p-5">
                {activeTab === 'details' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="text-slate-400">Email</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {selectedLead.email}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Fuel Preference</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {selectedLead.fuelPreference}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Exchange Vehicle</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {selectedLead.exchangeVehicle ? 'Yes — Trade-in appraisal needed' : 'No'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Finance Needed</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {selectedLead.financeNeeded ? 'Yes — Auto loan quote requested' : 'No (Self-funded)'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Created On</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {formatDateDisplay(selectedLead.createdAt)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Last Updated</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {formatDateDisplay(selectedLead.updatedAt)}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <div className="text-slate-400">Showroom Notes</div>
                      <div className="font-medium text-[#0A2540] mt-1 bg-[#F4F8FF] border border-blue-100 rounded-lg p-3 leading-relaxed">
                        {selectedLead.notes || 'No notes recorded.'}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'related' && (
                  <div className="space-y-5">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-xs font-semibold text-[#0A2540]">
                          Linked Test Drives ({relatedTestDrives.length})
                        </h4>
                        <button
                          type="button"
                          onClick={() => onBookTestDriveForLead(selectedLead)}
                          className="text-xs font-medium text-[#0B5FFF] hover:underline cursor-pointer"
                        >
                          + Book Slot
                        </button>
                      </div>
                      {relatedTestDrives.length === 0 ? (
                        <p className="text-xs text-slate-500">No test drives linked yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {relatedTestDrives.map((td) => (
                            <div
                              key={td.id}
                              className="flex items-center justify-between p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 text-xs"
                            >
                              <div>
                                <div className="font-semibold text-[#0A2540]">
                                  {formatDateDisplay(td.date)} · {td.slot}
                                </div>
                                <div className="text-slate-500">
                                  {data.vehicles.find((v) => v.id === td.vehicleId)?.name}
                                </div>
                              </div>
                              <StatusBadge label={td.status} tone={statusTone(td.status)} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-[#0A2540] mb-2">
                        Linked Deals ({relatedDeals.length})
                      </h4>
                      {relatedDeals.length === 0 ? (
                        <p className="text-xs text-slate-500">
                          No deals created from this lead yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {relatedDeals.map((d) => (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => onNavigateToDeal(d.id)}
                              className="w-full flex items-center justify-between p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 hover:border-[#0B5FFF] text-xs text-left cursor-pointer"
                            >
                              <div>
                                <div className="font-semibold text-[#0A2540]">{d.title}</div>
                                <div className="text-slate-500 font-mono-num">
                                  {formatINR(d.finalValue)}
                                </div>
                              </div>
                              <StatusBadge label={d.stage} tone={statusTone(d.stage)} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'activity' && (
                  <div className="space-y-4">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!activityText.trim()) return;
                        store.addActivity({
                          recordType: 'lead',
                          recordId: selectedLead.id,
                          type: activityType,
                          summary: activityText.trim(),
                          authorName: actorName,
                        });
                        setActivityText('');
                      }}
                      className="flex flex-col sm:flex-row gap-2"
                    >
                      <select
                        value={activityType}
                        onChange={(e) =>
                          setActivityType(
                            e.target.value as 'Call' | 'WhatsApp' | 'Email' | 'Meeting' | 'Note'
                          )
                        }
                        className="px-3 py-2 rounded-lg border border-blue-100 bg-[#F4F8FF] text-xs font-medium text-[#0A2540]"
                      >
                        <option value="Call">Call</option>
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Email">Email</option>
                        <option value="Meeting">Meeting</option>
                        <option value="Note">Note</option>
                      </select>
                      <input
                        type="text"
                        value={activityText}
                        onChange={(e) => setActivityText(e.target.value)}
                        placeholder="Log call outcome, WhatsApp follow-up, or customer note..."
                        className="flex-1 px-3 py-2 rounded-lg border border-blue-100 text-xs text-[#0A2540]"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer whitespace-nowrap"
                      >
                        Log Activity
                      </button>
                    </form>

                    <div className="divide-y divide-blue-50">
                      {activities.length === 0 ? (
                        <p className="text-xs text-slate-500 py-4">No activity logged yet.</p>
                      ) : (
                        activities.map((a) => (
                          <div key={a.id} className="py-3 text-xs space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#0A2540]">
                                {a.type} · {a.authorName}
                              </span>
                              <span className="text-slate-400">
                                {formatDateDisplay(a.createdAt)}
                              </span>
                            </div>
                            <p className="text-slate-600">{a.summary}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {activeTab === 'feedback' && (
                  <div className="space-y-4">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!feedbackComment.trim()) return;
                        store.addFeedback({
                          recordType: 'lead',
                          recordId: selectedLead.id,
                          rating: feedbackRating,
                          comment: feedbackComment.trim(),
                          submittedBy: actorName,
                        });
                        setFeedbackComment('');
                      }}
                      className="space-y-2.5 bg-[#F4F8FF] border border-blue-100 rounded-xl p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#0A2540]">
                          Capture Customer Sentiment
                        </span>
                        <select
                          value={feedbackRating}
                          onChange={(e) => setFeedbackRating(Number(e.target.value))}
                          className="px-2.5 py-1 rounded-lg border border-blue-100 bg-white text-xs"
                        >
                          {[5, 4, 3, 2, 1].map((r) => (
                            <option key={r} value={r}>
                              {r} / 5 Stars
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea
                        rows={2}
                        value={feedbackComment}
                        onChange={(e) => setFeedbackComment(e.target.value)}
                        placeholder="Record prospect feedback on showroom experience, pricing, or test drive..."
                        className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
                      />
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
                        >
                          Save Feedback
                        </button>
                      </div>
                    </form>

                    <div className="space-y-2">
                      {feedbacks.length === 0 ? (
                        <p className="text-xs text-slate-500">No feedback entries recorded.</p>
                      ) : (
                        feedbacks.map((fb) => (
                          <div
                            key={fb.id}
                            className="p-3 rounded-lg border border-blue-100 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-[#0B5FFF] font-mono-num">
                                Rating: {fb.rating}/5
                              </span>
                              <span className="text-slate-400">
                                {fb.submittedBy} · {formatDateDisplay(fb.createdAt)}
                              </span>
                            </div>
                            <p className="text-[#0A2540]">{fb.comment}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* AI Sales Coach Card */}
            <SalesCoachCard
              recordType="lead"
              record={{
                name: `${selectedLead.firstName} ${selectedLead.lastName}`,
                status: selectedLead.status,
                source: selectedLead.source,
                budgetRange: selectedLead.budgetRange,
                fuelPreference: selectedLead.fuelPreference,
                purchaseTimeline: selectedLead.purchaseTimeline,
                exchangeVehicle: selectedLead.exchangeVehicle,
                financeNeeded: selectedLead.financeNeeded,
                notes: selectedLead.notes,
              }}
              recentActivities={activities}
              vehicle={vehicle}
              onLogFollowUp={(channel, summary) => {
                store.addActivity({
                  recordType: 'lead',
                  recordId: selectedLead.id,
                  type: channel,
                  summary,
                  authorName: actorName,
                });
              }}
            />
          </div>

          {/* Right Sidebar: Vehicle Preview */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-blue-100 p-4 shadow-xs space-y-3">
              <div className="text-xs font-semibold text-[#0A2540]">Interested Vehicle</div>
              {vehicle && (
                <>
                  <img
                    src={vehicle.imageUrl}
                    alt={vehicle.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-40 object-cover rounded-lg border border-blue-100"
                  />
                  <div>
                    <div className="text-sm font-bold text-[#0A2540]">{vehicle.name}</div>
                    <div className="text-xs text-slate-500">
                      {vehicle.bodyType} · {vehicle.fuel} · {vehicle.transmission}
                    </div>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-blue-50 text-xs">
                      <span className="font-bold text-[#0B5FFF] font-mono-num">
                        {formatINR(vehicle.exShowroomPrice)}
                      </span>
                      <span className="text-slate-600 font-mono-num">
                        Stock: {vehicle.stock} units
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Modals */}
        <LeadFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          store={store}
          editingLead={editingLead}
          role={role}
          activeExecId={activeExecId}
          actorName={actorName}
          onSaved={(saved) => {
            onSelectLead(saved.id);
          }}
        />
        <LostReasonModal
          open={Boolean(lostModalLead)}
          onClose={() => setLostModalLead(null)}
          reason={lostReasonDraft}
          onChangeReason={setLostReasonDraft}
          onConfirm={() => {
            if (!lostModalLead || !lostReasonDraft.trim()) return;
            store.updateLead(
              lostModalLead.id,
              { status: 'Lost', lostReason: lostReasonDraft.trim() },
              actorName
            );
            setLostModalLead(null);
          }}
        />
      </div>
    );
  }

  // LIST VIEW
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Leads ({filteredLeads.length})
          </h1>
          <p className="text-xs text-slate-500">
            Track enquiries, detect duplicate numbers, and move prospects to test drive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingLead(null);
              setFormOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleImportCsvFile}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Import CSV
          </button>

          {role !== 'Sales Executive' && (
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => setChangeOwnerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] disabled:opacity-50 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#0B5FFF]" />
              Change Owner ({selectedIds.length})
            </button>
          )}

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Export CSV
          </button>
        </div>
      </div>

      {importFeedback && (
        <div className="rounded-xl bg-[#E8F1FF] border border-blue-200 px-4 py-2.5 text-xs text-[#0A2540]">
          {importFeedback}
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-white rounded-xl border border-blue-100 p-3.5 shadow-xs flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 bg-[#F4F8FF] border border-blue-100 rounded-lg px-3 py-1.5 flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name, phone, email..."
            className="w-full bg-transparent text-xs text-[#0A2540] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
        >
          <option value="all">All Statuses</option>
          {LEAD_STEPS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
        >
          <option value="all">All Sources</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={modelFilter}
          onChange={(e) => setModelFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
        >
          <option value="all">All Models</option>
          {data.vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        {role !== 'Sales Executive' && (
          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
          >
            <option value="all">All Owners</option>
            {executives.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={() => {
            if (sortBy === 'updatedAt') {
              setSortBy('name');
              setSortDir('asc');
            } else if (sortBy === 'name') {
              setSortBy('status');
            } else {
              setSortBy('updatedAt');
              setSortDir('desc');
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
        >
          <ArrowUpDown className="w-3.5 h-3.5 text-[#0B5FFF]" />
          Sort: {sortBy === 'updatedAt' ? 'Recent' : sortBy}
        </button>

        <button
          type="button"
          onClick={resetFilters}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#0B5FFF]" />
          Reset
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-blue-100 shadow-xs overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-blue-100 bg-[#F4F8FF]/70 text-[11px] font-semibold text-slate-500">
              <th className="py-3 px-3 w-9">
                <input
                  type="checkbox"
                  checked={
                    filteredLeads.length > 0 && selectedIds.length === filteredLeads.length
                  }
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filteredLeads.map((l) => l.id) : [])
                  }
                  aria-label="Select all leads"
                />
              </th>
              <th className="py-3 px-3">Lead Name</th>
              <th className="py-3 px-3">Phone</th>
              <th className="py-3 px-3">Model Interest</th>
              <th className="py-3 px-3">Source</th>
              <th className="py-3 px-3">Timeline</th>
              <th className="py-3 px-3">Owner</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-blue-50 text-xs">
            {filteredLeads.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-10 text-center text-slate-500">
                  No leads match your filters. Try resetting filters or adding a new lead.
                </td>
              </tr>
            ) : (
              filteredLeads.map((lead) => {
                const vehicle = data.vehicles.find((v) => v.id === lead.interestedModelId);
                const owner = data.users.find((u) => u.id === lead.ownerId);
                return (
                  <tr key={lead.id} className="hover:bg-[#F4F8FF]/60 transition-colors">
                    <td className="py-2.5 px-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, lead.id]
                              : prev.filter((x) => x !== lead.id)
                          )
                        }
                        aria-label={`Select ${lead.firstName} ${lead.lastName}`}
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => onSelectLead(lead.id)}
                        className="font-semibold text-[#0B5FFF] hover:underline text-left cursor-pointer"
                      >
                        {lead.firstName} {lead.lastName}
                      </button>
                      <div className="text-[11px] text-slate-400">{lead.email}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-[#0A2540]">
                      {formatPhoneDisplay(lead.phone)}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-[#0A2540]">
                        {vehicle?.name ?? '—'}
                      </div>
                      <div className="text-[11px] text-slate-400">{lead.budgetRange}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{lead.source}</td>
                    <td className="py-2.5 px-3 text-slate-600">{lead.purchaseTimeline}</td>
                    <td className="py-2.5 px-3 text-[#0A2540]">{owner?.name ?? '—'}</td>
                    <td className="py-2.5 px-3">
                      <StatusBadge label={lead.status} tone={statusTone(lead.status)} />
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingLead(lead);
                            setFormOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                          title="Edit lead"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => store.deleteLeadWithUndo(lead.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete lead"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Lead Modal */}
      <LeadFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        store={store}
        editingLead={editingLead}
        role={role}
        activeExecId={activeExecId}
        actorName={actorName}
        onSaved={(saved) => onSelectLead(saved.id)}
      />

      {/* Bulk Change Owner Modal */}
      <Modal
        open={changeOwnerOpen}
        onClose={() => setChangeOwnerOpen(false)}
        title="Change Lead Owner"
        subtitle={`Reassign ${selectedIds.length} selected lead(s)`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              New Sales Executive
            </label>
            <select
              value={bulkNewOwnerId}
              onChange={(e) => setBulkNewOwnerId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 text-xs text-[#0A2540]"
            >
              {executives.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setChangeOwnerOpen(false)}
              className="px-4 py-2 rounded-lg border border-blue-100 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                store.bulkChangeLeadOwner(selectedIds, bulkNewOwnerId);
                setSelectedIds([]);
                setChangeOwnerOpen(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold cursor-pointer"
            >
              Reassign Leads
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function LostReasonModal({
  open,
  onClose,
  reason,
  onChangeReason,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  reason: string;
  onChangeReason: (val: string) => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Mark Lead as Lost"
      subtitle="A lost reason is required before closing this lead."
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => onChangeReason(e.target.value)}
          placeholder="e.g., Bought competitor SUV, budget mismatch, deferred purchase..."
          className="w-full px-3 py-2 rounded-lg border border-blue-100 text-xs text-[#0A2540]"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-blue-100 text-xs font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!reason.trim()}
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            Confirm Lost
          </button>
        </div>
      </div>
    </Modal>
  );
}

function LeadFormModal({
  open,
  onClose,
  store,
  editingLead,
  role,
  activeExecId,
  actorName,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  store: CrmStore;
  editingLead: Lead | null;
  role: UserRole;
  activeExecId: string;
  actorName: string;
  onSaved: (lead: Lead) => void;
}) {
  const { data } = store;
  const executives = data.users.filter((u) => u.role === 'Sales Executive');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [source, setSource] = useState<LeadSource>('Walk-in');
  const [interestedModelId, setInterestedModelId] = useState(data.vehicles[0]?.id ?? 'veh_1');
  const [budgetRange, setBudgetRange] = useState('Rs. 12L - 16L');
  const [fuelPreference, setFuelPreference] = useState<FuelType>('Petrol');
  const [purchaseTimeline, setPurchaseTimeline] =
    useState<PurchaseTimeline>('within 30 days');
  const [exchangeVehicle, setExchangeVehicle] = useState(false);
  const [financeNeeded, setFinanceNeeded] = useState(true);
  const [ownerId, setOwnerId] = useState(
    role === 'Sales Executive' ? activeExecId : executives[0]?.id ?? 'exec_1'
  );
  const [status, setStatus] = useState<LeadStatus>('New');
  const [lostReason, setLostReason] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // AI Quick-Fill state
  const [quickNotes, setQuickNotes] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setAiError(null);
    setQuickNotes('');
    if (editingLead) {
      setFirstName(editingLead.firstName);
      setLastName(editingLead.lastName);
      setPhone(editingLead.phone);
      setEmail(editingLead.email);
      setSource(editingLead.source);
      setInterestedModelId(editingLead.interestedModelId);
      setBudgetRange(editingLead.budgetRange);
      setFuelPreference(editingLead.fuelPreference);
      setPurchaseTimeline(editingLead.purchaseTimeline);
      setExchangeVehicle(editingLead.exchangeVehicle);
      setFinanceNeeded(editingLead.financeNeeded);
      setOwnerId(editingLead.ownerId);
      setStatus(editingLead.status);
      setLostReason(editingLead.lostReason ?? '');
      setNotes(editingLead.notes);
    } else {
      setFirstName('');
      setLastName('');
      setPhone('');
      setEmail('');
      setSource('Walk-in');
      setInterestedModelId(data.vehicles[3]?.id ?? data.vehicles[0]?.id ?? 'veh_1');
      setBudgetRange('Rs. 12L - 16L');
      setFuelPreference('Petrol');
      setPurchaseTimeline('within 30 days');
      setExchangeVehicle(false);
      setFinanceNeeded(true);
      setOwnerId(role === 'Sales Executive' ? activeExecId : executives[0]?.id ?? 'exec_1');
      setStatus('New');
      setLostReason('');
      setNotes('');
    }
  }, [open, editingLead, role, activeExecId, data.vehicles]);

  const duplicates = useMemo(
    () => store.findPhoneDuplicates(phone, editingLead?.id),
    [store, phone, editingLead?.id]
  );

  const handleAiQuickFill = async () => {
    if (!quickNotes.trim()) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const extracted = await aiQuickFillLead({
        notes: quickNotes.trim(),
        availableModels: data.vehicles.map((v) => v.name),
      });
      if (extracted.firstName) setFirstName(extracted.firstName);
      if (extracted.lastName) setLastName(extracted.lastName);
      if (extracted.phone) setPhone(extracted.phone);
      if (extracted.email) setEmail(extracted.email);
      if (LEAD_SOURCES.includes(extracted.source as LeadSource)) {
        setSource(extracted.source as LeadSource);
      }
      const matchedVehicle = data.vehicles.find(
        (v) =>
          v.name.toLowerCase() === (extracted.interestedModel || '').toLowerCase() ||
          v.name.toLowerCase().includes((extracted.interestedModel || '').toLowerCase())
      );
      if (matchedVehicle) {
        setInterestedModelId(matchedVehicle.id);
        setFuelPreference(matchedVehicle.fuel);
      }
      if (extracted.budgetRange) setBudgetRange(extracted.budgetRange);
      if (['Petrol', 'Diesel', 'CNG', 'Electric'].includes(extracted.fuelPreference)) {
        setFuelPreference(extracted.fuelPreference as FuelType);
      }
      if (['within 30 days', '1-3 months', 'later'].includes(extracted.purchaseTimeline)) {
        setPurchaseTimeline(extracted.purchaseTimeline as PurchaseTimeline);
      }
      setExchangeVehicle(Boolean(extracted.exchangeVehicle));
      setFinanceNeeded(Boolean(extracted.financeNeeded));
      if (extracted.notesSummary) setNotes(extracted.notesSummary);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI Quick-Fill failed.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      setErrorMsg('First name and last name are required.');
      return;
    }
    if (!isValidIndianPhone(phone)) {
      setErrorMsg('Please enter a valid 10-digit phone number.');
      return;
    }
    if (!isValidEmail(email)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (status === 'Lost' && !lostReason.trim()) {
      setErrorMsg('Lost reason is required when Lead status is Lost.');
      return;
    }

    const payload = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone: normalizePhone(phone),
      email: email.trim(),
      source,
      interestedModelId,
      budgetRange,
      fuelPreference,
      purchaseTimeline,
      exchangeVehicle,
      financeNeeded,
      ownerId,
      status,
      lostReason: status === 'Lost' ? lostReason.trim() : undefined,
      notes: notes.trim(),
    };

    if (editingLead) {
      store.updateLead(editingLead.id, payload, actorName);
      onClose();
    } else {
      const created = store.createLead(payload, actorName);
      onClose();
      onSaved(created);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingLead ? 'Edit Lead' : 'New Showroom Lead'}
      subtitle="Validated 10-digit mobile check & automatic duplicate detection"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* AI Quick-Fill Box */}
        {!editingLead && (
          <div className="rounded-xl bg-[#F4F8FF] border border-blue-200 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2540]">
                <Sparkles className="w-4 h-4 text-[#0B5FFF]" />
                <span>AI Quick-Fill from WhatsApp or Call Notes</span>
              </div>
              <button
                type="button"
                onClick={handleAiQuickFill}
                disabled={aiLoading || !quickNotes.trim()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] disabled:opacity-50 cursor-pointer"
              >
                {aiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                Extract Fields
              </button>
            </div>
            <textarea
              rows={2}
              value={quickNotes}
              onChange={(e) => setQuickNotes(e.target.value)}
              placeholder='Paste call/WhatsApp note, e.g. "Spoke to Suresh Nair (+91 98220-44551, suresh@example.com) looking for Nova Terra ZX Petrol SUV within 30 days, needs car loan & has old hatch to exchange."'
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
            />
            {aiError && <div className="text-xs text-red-600">{aiError}</div>}
          </div>
        )}

        {/* Duplicate Phone Alert */}
        {(duplicates.leads.length > 0 || duplicates.customers.length > 0) && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Duplicate phone number detected:</span>{' '}
              Matches{' '}
              {duplicates.leads.map((l) => `Lead ${l.firstName} ${l.lastName}`).join(', ')}
              {duplicates.leads.length > 0 && duplicates.customers.length > 0 ? ' and ' : ''}
              {duplicates.customers
                .map((c) => `Customer ${c.firstName} ${c.lastName}`)
                .join(', ')}
              .
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">First Name *</label>
            <input
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 text-[#0A2540]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Last Name *</label>
            <input
              type="text"
              required
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 text-[#0A2540]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">
              Phone (10 digits, +91 normalized) *
            </label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98110 10001"
              className="w-full px-3 py-2 rounded-lg border border-blue-100 font-mono-num text-[#0A2540]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Email *</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full px-3 py-2 rounded-lg border border-blue-100 text-[#0A2540]"
            />
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Lead Source</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as LeadSource)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              {LEAD_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">
              Interested Vehicle Model
            </label>
            <select
              value={interestedModelId}
              onChange={(e) => setInterestedModelId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              {data.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({formatINR(v.exShowroomPrice)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Budget Range</label>
            <select
              value={budgetRange}
              onChange={(e) => setBudgetRange(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              <option value="Under Rs. 8L">Under Rs. 8L</option>
              <option value="Rs. 8L - 12L">Rs. 8L - 12L</option>
              <option value="Rs. 12L - 16L">Rs. 12L - 16L</option>
              <option value="Above Rs. 16L">Above Rs. 16L</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Fuel Preference</label>
            <select
              value={fuelPreference}
              onChange={(e) => setFuelPreference(e.target.value as FuelType)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              <option value="Petrol">Petrol</option>
              <option value="Diesel">Diesel</option>
              <option value="CNG">CNG</option>
              <option value="Electric">Electric</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">
              Purchase Timeline
            </label>
            <select
              value={purchaseTimeline}
              onChange={(e) => setPurchaseTimeline(e.target.value as PurchaseTimeline)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              <option value="within 30 days">within 30 days</option>
              <option value="1-3 months">1-3 months</option>
              <option value="later">later</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Owner</label>
            <select
              value={ownerId}
              disabled={role === 'Sales Executive'}
              onChange={(e) => setOwnerId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540] disabled:bg-slate-50"
            >
              {executives.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Lead Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LeadStatus)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              {LEAD_STEPS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-5 pt-5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={exchangeVehicle}
                onChange={(e) => setExchangeVehicle(e.target.checked)}
              />
              <span className="font-medium text-[#0A2540]">Exchange Vehicle</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={financeNeeded}
                onChange={(e) => setFinanceNeeded(e.target.checked)}
              />
              <span className="font-medium text-[#0A2540]">Finance Needed</span>
            </label>
          </div>

          {status === 'Lost' && (
            <div className="sm:col-span-2">
              <label className="block font-semibold text-red-600 mb-1">Lost Reason *</label>
              <input
                type="text"
                required
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                placeholder="Reason why lead was lost..."
                className="w-full px-3 py-2 rounded-lg border border-red-200 text-[#0A2540]"
              />
            </div>
          )}

          <div className="sm:col-span-2">
            <label className="block font-semibold text-[#0A2540] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 text-[#0A2540]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-blue-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
          >
            {editingLead ? 'Save Changes' : 'Create Lead'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
