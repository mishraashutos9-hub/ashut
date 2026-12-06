import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Download,
  List,
  MessageSquare,
  RotateCcw,
  Search,
} from 'lucide-react';
import { CrmStore } from '../store/useCrmStore';
import {
  Lead,
  TestDrive,
  TestDriveSlot,
  TestDriveStatus,
  UserRole,
} from '../types/crm';
import {
  exportToCsv,
  formatDateDisplay,
  formatPhoneDisplay,
  todayISO,
} from '../utils/formatters';
import { Modal, StatusBadge, statusTone } from './CommonUI';

const SLOTS: TestDriveSlot[] = [
  '10:00 AM',
  '11:30 AM',
  '02:00 PM',
  '04:00 PM',
  '05:30 PM',
];

const TD_STATUSES: TestDriveStatus[] = [
  'Scheduled',
  'Completed',
  'No-show',
  'Cancelled',
];

export function TestDrivesModule({
  store,
  role,
  activeExecId,
  prefillLead,
  openNewTrigger,
  onClearTriggers,
}: {
  store: CrmStore;
  role: UserRole;
  activeExecId: string;
  prefillLead: Lead | null;
  openNewTrigger: boolean;
  onClearTriggers: () => void;
}) {
  const { data } = store;
  const executives = data.users.filter((u) => u.role === 'Sales Executive');

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [calendarDate, setCalendarDate] = useState(todayISO());
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [vehicleFilter, setVehicleFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [feedbackModalTd, setFeedbackModalTd] = useState<TestDrive | null>(null);
  const [fbRating, setFbRating] = useState(5);
  const [fbNotes, setFbNotes] = useState('');

  // Form state
  const [leadId, setLeadId] = useState('');
  const [vehicleId, setVehicleId] = useState(data.vehicles[0]?.id ?? 'veh_1');
  const [execId, setExecId] = useState(
    role === 'Sales Executive' ? activeExecId : executives[0]?.id ?? 'exec_1'
  );
  const [date, setDate] = useState(todayISO());
  const [slot, setSlot] = useState<TestDriveSlot>('11:30 AM');
  const [formError, setFormError] = useState<string | null>(null);

  React.useEffect(() => {
    if (openNewTrigger || prefillLead) {
      setFormError(null);
      if (prefillLead) {
        setLeadId(prefillLead.id);
        setVehicleId(prefillLead.interestedModelId);
        setExecId(prefillLead.ownerId);
      } else {
        setLeadId(data.leads[0]?.id ?? '');
        setVehicleId(data.vehicles[0]?.id ?? 'veh_1');
        setExecId(
          role === 'Sales Executive' ? activeExecId : executives[0]?.id ?? 'exec_1'
        );
      }
      setDate(todayISO());
      setSlot('11:30 AM');
      setModalOpen(true);
      onClearTriggers();
    }
  }, [openNewTrigger, prefillLead, onClearTriggers, data.leads, data.vehicles, role, activeExecId]);

  const scopedTestDrives = useMemo(() => {
    if (role === 'Sales Executive') {
      return data.testDrives.filter((td) => td.executiveId === activeExecId);
    }
    return data.testDrives;
  }, [data.testDrives, role, activeExecId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedTestDrives
      .filter((td) => {
        if (statusFilter !== 'all' && td.status !== statusFilter) return false;
        if (vehicleFilter !== 'all' && td.vehicleId !== vehicleFilter) return false;
        if (q) {
          const vName =
            data.vehicles.find((v) => v.id === td.vehicleId)?.name.toLowerCase() ?? '';
          if (
            !td.contactName.toLowerCase().includes(q) &&
            !td.contactPhone.includes(q) &&
            !vName.includes(q)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [scopedTestDrives, search, statusFilter, vehicleFilter, data.vehicles]);

  // Conflict check for selected date + slot + vehicle
  const slotConflict = useMemo(
    () =>
      data.testDrives.find(
        (td) =>
          td.vehicleId === vehicleId &&
          td.date === date &&
          td.slot === slot &&
          td.status === 'Scheduled'
      ),
    [data.testDrives, vehicleId, date, slot]
  );

  const selectedVehicle = data.vehicles.find((v) => v.id === vehicleId);
  const stockConflict = selectedVehicle ? selectedVehicle.stock <= 0 : false;

  const handleCreateTestDrive = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const lead = data.leads.find((l) => l.id === leadId);
    if (!lead) {
      setFormError('Please select a lead for this test drive.');
      return;
    }
    if (stockConflict) {
      setFormError(
        `${selectedVehicle?.name} currently has 0 units in stock. Choose another vehicle or ask Admin to replenish stock.`
      );
      return;
    }
    if (slotConflict) {
      setFormError(
        `Slot conflict: ${selectedVehicle?.name} is already booked at ${slot} on ${date} (${slotConflict.contactName}). Please pick another slot.`
      );
      return;
    }

    store.createTestDrive({
      leadId: lead.id,
      contactName: `${lead.firstName} ${lead.lastName}`,
      contactPhone: lead.phone,
      vehicleId,
      executiveId: execId,
      date,
      slot,
      status: 'Scheduled',
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Test Drives ({filtered.length})
          </h1>
          <p className="text-xs text-slate-500">
            Schedule showroom slots with real-time vehicle stock and double-booking conflict checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-white border border-blue-100 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#0B5FFF] text-white'
                  : 'text-[#0A2540] hover:bg-[#F4F8FF]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                viewMode === 'calendar'
                  ? 'bg-[#0B5FFF] text-white'
                  : 'text-[#0A2540] hover:bg-[#F4F8FF]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Slot Calendar
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setLeadId(data.leads[0]?.id ?? '');
              setDate(todayISO());
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            Schedule Test Drive
          </button>

          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'driveiq-test-drives.csv',
                filtered.map((td) => ({
                  Contact: td.contactName,
                  Phone: td.contactPhone,
                  Vehicle: data.vehicles.find((v) => v.id === td.vehicleId)?.name ?? '',
                  Date: td.date,
                  Slot: td.slot,
                  Status: td.status,
                  Rating: td.feedbackRating ?? '',
                  Feedback: td.feedbackNotes ?? '',
                }))
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-blue-100 p-3.5 shadow-xs flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 bg-[#F4F8FF] border border-blue-100 rounded-lg px-3 py-1.5 flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer, phone, or model..."
            className="w-full bg-transparent text-xs text-[#0A2540] focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
        >
          <option value="all">All Statuses</option>
          {TD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={vehicleFilter}
          onChange={(e) => setVehicleFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
        >
          <option value="all">All Vehicles</option>
          {data.vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setSearch('');
            setStatusFilter('all');
            setVehicleFilter('all');
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#0B5FFF]" />
          Reset
        </button>
      </div>

      {viewMode === 'calendar' ? (
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#0A2540]">
                Showroom Slot Availability Matrix
              </h3>
              <p className="text-xs text-slate-500">
                Click any open slot to schedule a test drive directly without conflicts.
              </p>
            </div>
            <input
              type="date"
              value={calendarDate}
              onChange={(e) => setCalendarDate(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[760px] text-xs">
              <thead>
                <tr className="bg-[#F4F8FF] border-b border-blue-100">
                  <th className="py-2.5 px-3 text-left font-semibold text-[#0A2540]">
                    Vehicle (Stock)
                  </th>
                  {SLOTS.map((sl) => (
                    <th key={sl} className="py-2.5 px-3 text-center font-semibold text-[#0A2540]">
                      {sl}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {data.vehicles.map((v) => (
                  <tr key={v.id}>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#0A2540]">{v.name}</div>
                      <div className="text-[11px] text-slate-400 font-mono-num">
                        {v.stock} units available
                      </div>
                    </td>
                    {SLOTS.map((sl) => {
                      const booking = data.testDrives.find(
                        (td) =>
                          td.vehicleId === v.id &&
                          td.date === calendarDate &&
                          td.slot === sl &&
                          td.status !== 'Cancelled'
                      );
                      if (booking) {
                        return (
                          <td key={sl} className="py-2 px-2">
                            <div className="rounded-lg bg-[#E8F1FF] border border-blue-200 p-2 text-center">
                              <div className="font-semibold text-[#0A2540] truncate">
                                {booking.contactName}
                              </div>
                              <div className="text-[10px] text-[#0B5FFF] font-medium">
                                {booking.status}
                              </div>
                            </div>
                          </td>
                        );
                      }
                      return (
                        <td key={sl} className="py-2 px-2">
                          <button
                            type="button"
                            disabled={v.stock <= 0}
                            onClick={() => {
                              setVehicleId(v.id);
                              setDate(calendarDate);
                              setSlot(sl);
                              setLeadId(data.leads[0]?.id ?? '');
                              setFormError(null);
                              setModalOpen(true);
                            }}
                            className="w-full py-2 px-2 rounded-lg border border-dashed border-blue-200 text-[11px] text-slate-500 hover:border-[#0B5FFF] hover:text-[#0B5FFF] hover:bg-[#F4F8FF] disabled:opacity-40 cursor-pointer"
                          >
                            {v.stock <= 0 ? 'Out of stock' : '+ Book'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-blue-100 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-blue-100 bg-[#F4F8FF]/70 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Prospect</th>
                <th className="py-3 px-3">Vehicle</th>
                <th className="py-3 px-3">Date & Slot</th>
                <th className="py-3 px-3">Executive</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Feedback</th>
                <th className="py-3 px-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 text-xs">
              {filtered.map((td) => {
                const vehicle = data.vehicles.find((v) => v.id === td.vehicleId);
                const exec = data.users.find((u) => u.id === td.executiveId);
                return (
                  <tr key={td.id} className="hover:bg-[#F4F8FF]/50">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#0A2540]">{td.contactName}</div>
                      <div className="text-[11px] text-slate-400 font-mono-num">
                        {formatPhoneDisplay(td.contactPhone)}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-medium text-[#0A2540]">
                      {vehicle?.name ?? '—'}
                    </td>
                    <td className="py-3 px-3 font-mono-num text-[#0A2540]">
                      {formatDateDisplay(td.date)} · {td.slot}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{exec?.name ?? '—'}</td>
                    <td className="py-3 px-3">
                      <StatusBadge label={td.status} tone={statusTone(td.status)} />
                    </td>
                    <td className="py-3 px-3 max-w-[200px]">
                      {td.feedbackNotes ? (
                        <div className="text-[11px] text-slate-600 line-clamp-2">
                          <span className="font-semibold text-[#0B5FFF]">
                            {td.feedbackRating}/5:
                          </span>{' '}
                          {td.feedbackNotes}
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">No feedback</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <select
                          value={td.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as TestDriveStatus;
                            if (nextStatus === 'Completed') {
                              setFeedbackModalTd(td);
                              setFbRating(td.feedbackRating ?? 5);
                              setFbNotes(td.feedbackNotes ?? '');
                            } else {
                              store.updateTestDriveStatus(td.id, nextStatus);
                            }
                          }}
                          className="px-2 py-1 rounded-lg border border-blue-100 bg-white text-[11px] text-[#0A2540]"
                        >
                          {TD_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            setFeedbackModalTd(td);
                            setFbRating(td.feedbackRating ?? 5);
                            setFbNotes(td.feedbackNotes ?? '');
                          }}
                          title="Capture feedback"
                          className="p-1.5 rounded-lg border border-blue-100 text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Schedule Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Test Drive"
        subtitle="Automatic stock & slot conflict detection"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateTestDrive} className="space-y-4 text-xs">
          {formError && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-red-700 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {!formError && (slotConflict || stockConflict) && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-amber-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                {stockConflict
                  ? 'Selected vehicle has 0 stock units available.'
                  : `Conflict: ${selectedVehicle?.name} is already scheduled at ${slot} on ${date} (${slotConflict?.contactName}).`}
              </span>
            </div>
          )}

          {!slotConflict && !stockConflict && (
            <div className="rounded-lg bg-[#E8F1FF] border border-blue-200 p-2.5 text-[#0A2540] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#0B5FFF] shrink-0" />
              <span>
                Slot available ({selectedVehicle?.stock ?? 0} unit(s) in stock).
              </span>
            </div>
          )}

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Lead *</label>
            <select
              value={leadId}
              onChange={(e) => setLeadId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              {data.leads.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.firstName} {l.lastName} ({formatPhoneDisplay(l.phone)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Vehicle *</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              {data.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} — {v.stock} in stock
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Date *</label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100 text-[#0A2540]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Time Slot *</label>
              <select
                value={slot}
                onChange={(e) => setSlot(e.target.value as TestDriveSlot)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
              >
                {SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">
              Assigned Executive
            </label>
            <select
              value={execId}
              disabled={role === 'Sales Executive'}
              onChange={(e) => setExecId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540] disabled:bg-slate-50"
            >
              {executives.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-blue-100">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-blue-100 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold hover:bg-[#094ED0] cursor-pointer"
            >
              Confirm Booking
            </button>
          </div>
        </form>
      </Modal>

      {/* Feedback Capture Modal */}
      <Modal
        open={Boolean(feedbackModalTd)}
        onClose={() => setFeedbackModalTd(null)}
        title="Capture Test Drive Feedback"
        subtitle={feedbackModalTd ? `${feedbackModalTd.contactName} · ${feedbackModalTd.slot}` : ''}
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">
              Driving Experience Rating
            </label>
            <select
              value={fbRating}
              onChange={(e) => setFbRating(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} / 5 Stars
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Feedback Notes</label>
            <textarea
              rows={3}
              value={fbNotes}
              onChange={(e) => setFbNotes(e.target.value)}
              placeholder="Impressions on ride comfort, features, variant preference..."
              className="w-full px-3 py-2 rounded-lg border border-blue-100 text-[#0A2540]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFeedbackModalTd(null)}
              className="px-4 py-2 rounded-lg border border-blue-100 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (!feedbackModalTd) return;
                store.updateTestDriveStatus(
                  feedbackModalTd.id,
                  'Completed',
                  fbRating,
                  fbNotes.trim() || 'Completed showroom test drive.'
                );
                setFeedbackModalTd(null);
              }}
              className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
            >
              Save & Mark Completed
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
