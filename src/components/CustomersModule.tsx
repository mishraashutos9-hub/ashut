import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Plus,
  RotateCcw,
  Search,
  Wrench,
} from 'lucide-react';
import { CrmStore } from '../store/useCrmStore';
import { Customer, ServiceType, UserRole } from '../types/crm';
import {
  exportToCsv,
  formatDateDisplay,
  formatINR,
  formatPhoneDisplay,
  isValidEmail,
  isValidIndianPhone,
  normalizePhone,
  todayISO,
} from '../utils/formatters';
import { Modal, StatusBadge, statusTone } from './CommonUI';

const SEGMENTS: Customer['segment'][] = [
  'First-Time Buyer',
  'Family Upgrader',
  'Corporate',
  'EV Enthusiast',
];

const SERVICE_TYPES: ServiceType[] = [
  'Periodic Maintenance',
  'Warranty Check',
  'Body & Paint',
  'EV Battery Health',
  'Accessory Fitment',
];

export function CustomersModule({
  store,
  role,
  activeExecId,
  actorName,
  selectedCustomerId,
  onSelectCustomer,
  openNewCustomerTrigger,
  openNewServiceTrigger,
  onClearTriggers,
  onNavigateToDeal,
}: {
  store: CrmStore;
  role: UserRole;
  activeExecId: string;
  actorName: string;
  selectedCustomerId: string | null;
  onSelectCustomer: (id: string | null) => void;
  openNewCustomerTrigger: boolean;
  openNewServiceTrigger: boolean;
  onClearTriggers: () => void;
  onNavigateToDeal: (dealId: string) => void;
}) {
  const { data } = store;
  const executives = data.users.filter((u) => u.role === 'Sales Executive');

  const [subView, setSubView] = useState<'customers' | 'service'>('customers');
  const [search, setSearch] = useState('');
  const [segmentFilter, setSegmentFilter] = useState('all');

  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [newServiceOpen, setNewServiceOpen] = useState(false);

  // Customer form
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [segment, setSegment] = useState<Customer['segment']>('Family Upgrader');
  const [custNotes, setCustNotes] = useState('');
  const [custError, setCustError] = useState<string | null>(null);

  // Service form
  const [srvCustomerId, setSrvCustomerId] = useState(data.customers[0]?.id ?? '');
  const [srvVehicleId, setSrvVehicleId] = useState(data.vehicles[0]?.id ?? '');
  const [srvRegNo, setSrvRegNo] = useState('MH 02 DQ 5201');
  const [srvType, setSrvType] = useState<ServiceType>('Periodic Maintenance');
  const [srvAdvisor, setSrvAdvisor] = useState('Rakesh Nair');
  const [srvDate, setSrvDate] = useState(todayISO());
  const [srvCost, setSrvCost] = useState(6500);
  const [srvNotes, setSrvNotes] = useState('');

  // Detail tabs
  const [activeTab, setActiveTab] = useState<'details' | 'related' | 'activity' | 'feedback'>(
    'related'
  );
  const [activityText, setActivityText] = useState('');
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');

  React.useEffect(() => {
    if (openNewCustomerTrigger) {
      setSubView('customers');
      setCustError(null);
      setNewCustomerOpen(true);
      onClearTriggers();
    } else if (openNewServiceTrigger) {
      setSubView('service');
      setSrvCustomerId(data.customers[0]?.id ?? '');
      setSrvVehicleId(data.vehicles[0]?.id ?? '');
      setNewServiceOpen(true);
      onClearTriggers();
    }
  }, [
    openNewCustomerTrigger,
    openNewServiceTrigger,
    onClearTriggers,
    data.customers,
    data.vehicles,
  ]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.customers.filter((c) => {
      if (segmentFilter !== 'all' && c.segment !== segmentFilter) return false;
      if (q) {
        const full = `${c.firstName} ${c.lastName}`.toLowerCase();
        if (
          !full.includes(q) &&
          !c.phone.includes(q) &&
          !c.city.toLowerCase().includes(q) &&
          !c.email.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [data.customers, search, segmentFilter]);

  const filteredServiceVisits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.serviceVisits
      .filter((s) => {
        if (!q) return true;
        const cust = data.customers.find((c) => c.id === s.customerId);
        const custName = cust ? `${cust.firstName} ${cust.lastName}`.toLowerCase() : '';
        return (
          custName.includes(q) ||
          s.registrationNo.toLowerCase().includes(q) ||
          s.serviceType.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
  }, [data.serviceVisits, data.customers, search]);

  const selectedCustomer = useMemo(
    () => data.customers.find((c) => c.id === selectedCustomerId) ?? null,
    [data.customers, selectedCustomerId]
  );

  // CUSTOMER RECORD DETAIL PAGE
  if (selectedCustomer) {
    const owner = data.users.find((u) => u.id === selectedCustomer.ownerId);
    const linkedDeals = data.deals.filter((d) => d.customerId === selectedCustomer.id);
    const linkedTestDrives = data.testDrives.filter(
      (td) =>
        td.customerId === selectedCustomer.id ||
        normalizePhone(td.contactPhone) === normalizePhone(selectedCustomer.phone)
    );
    const linkedServices = data.serviceVisits.filter(
      (s) => s.customerId === selectedCustomer.id
    );
    const activities = data.activities.filter(
      (a) => a.recordType === 'customer' && a.recordId === selectedCustomer.id
    );
    const feedbacks = data.feedbacks.filter(
      (f) => f.recordType === 'customer' && f.recordId === selectedCustomer.id
    );
    const totalSpend =
      linkedDeals
        .filter((d) => d.stage === 'Delivered')
        .reduce((s, d) => s + d.finalValue, 0) +
      linkedServices.reduce((s, srv) => s + srv.cost, 0);

    return (
      <div className="space-y-5">
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectCustomer(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Customers
              </button>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-lg font-bold text-[#0A2540]">
                    {selectedCustomer.firstName} {selectedCustomer.lastName}
                  </h1>
                  <StatusBadge label={selectedCustomer.segment} tone="blue" />
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedCustomer.city} · Relationship Owner: {owner?.name ?? '—'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSrvCustomerId(selectedCustomer.id);
                setSrvVehicleId(linkedDeals[0]?.vehicleId ?? data.vehicles[0]?.id ?? '');
                setNewServiceOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              Log Service Visit
            </button>
          </div>

          {/* Highlights Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-blue-50 text-xs">
            <div>
              <div className="text-slate-400">Mobile</div>
              <div className="font-semibold text-[#0A2540] mt-0.5 font-mono-num">
                {formatPhoneDisplay(selectedCustomer.phone)}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Email</div>
              <div className="font-semibold text-[#0A2540] mt-0.5 truncate">
                {selectedCustomer.email}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Lifetime Showroom Value</div>
              <div className="font-bold text-[#0B5FFF] mt-0.5 font-mono-num">
                {formatINR(totalSpend)}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Deals & Service Visits</div>
              <div className="font-semibold text-[#0A2540] mt-0.5 font-mono-num">
                {linkedDeals.length} deal(s) · {linkedServices.length} visit(s)
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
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

          <div className="p-5 text-xs">
            {activeTab === 'details' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-slate-400">City</div>
                  <div className="font-medium text-[#0A2540] mt-0.5">
                    {selectedCustomer.city}
                  </div>
                </div>
                <div>
                  <div className="text-slate-400">Customer Since</div>
                  <div className="font-medium text-[#0A2540] mt-0.5">
                    {formatDateDisplay(selectedCustomer.createdAt)}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <div className="text-slate-400">Profile Notes</div>
                  <div className="mt-1 bg-[#F4F8FF] border border-blue-100 rounded-lg p-3 text-[#0A2540]">
                    {selectedCustomer.notes || 'No notes recorded.'}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'related' && (
              <div className="space-y-5">
                <div>
                  <h4 className="font-semibold text-[#0A2540] mb-2">
                    Related Deals ({linkedDeals.length})
                  </h4>
                  {linkedDeals.length === 0 ? (
                    <p className="text-slate-500">No deals linked to this customer.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {linkedDeals.map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => onNavigateToDeal(d.id)}
                          className="p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 hover:border-[#0B5FFF] flex items-center justify-between text-left cursor-pointer"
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

                <div>
                  <h4 className="font-semibold text-[#0A2540] mb-2">
                    Related Test Drives ({linkedTestDrives.length})
                  </h4>
                  {linkedTestDrives.length === 0 ? (
                    <p className="text-slate-500">No test drives linked.</p>
                  ) : (
                    <div className="space-y-2">
                      {linkedTestDrives.map((td) => (
                        <div
                          key={td.id}
                          className="p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 flex items-center justify-between"
                        >
                          <div>
                            <div className="font-semibold text-[#0A2540]">
                              {data.vehicles.find((v) => v.id === td.vehicleId)?.name}
                            </div>
                            <div className="text-slate-500">
                              {formatDateDisplay(td.date)} · {td.slot}
                            </div>
                          </div>
                          <StatusBadge label={td.status} tone={statusTone(td.status)} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <h4 className="font-semibold text-[#0A2540] mb-2">
                    Service Visits ({linkedServices.length})
                  </h4>
                  {linkedServices.length === 0 ? (
                    <p className="text-slate-500">No service visits recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {linkedServices.map((srv) => (
                        <div
                          key={srv.id}
                          className="p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-semibold text-[#0A2540]">
                              {srv.serviceType} · {srv.registrationNo}
                            </div>
                            <div className="text-slate-500">
                              {formatDateDisplay(srv.visitDate)} · Advisor: {srv.advisorName} ·{' '}
                              <span className="font-mono-num">{formatINR(srv.cost)}</span>
                            </div>
                          </div>
                          <StatusBadge label={srv.status} tone={statusTone(srv.status)} />
                        </div>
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
                      recordType: 'customer',
                      recordId: selectedCustomer.id,
                      type: 'Call',
                      summary: activityText.trim(),
                      authorName: actorName,
                    });
                    setActivityText('');
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={activityText}
                    onChange={(e) => setActivityText(e.target.value)}
                    placeholder="Log customer relations follow-up or service check-in..."
                    className="flex-1 px-3 py-2 rounded-lg border border-blue-100"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
                  >
                    Log Activity
                  </button>
                </form>

                {activities.length === 0 ? (
                  <p className="text-slate-500">No activities recorded yet.</p>
                ) : (
                  activities.map((a) => (
                    <div key={a.id} className="border-b border-blue-50 py-2.5 space-y-1">
                      <div className="flex justify-between">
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
            )}

            {activeTab === 'feedback' && (
              <div className="space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!fbComment.trim()) return;
                    store.addFeedback({
                      recordType: 'customer',
                      recordId: selectedCustomer.id,
                      rating: fbRating,
                      comment: fbComment.trim(),
                      submittedBy: actorName,
                    });
                    setFbComment('');
                  }}
                  className="space-y-2.5 bg-[#F4F8FF] border border-blue-100 rounded-xl p-3.5"
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-[#0A2540]">
                      Capture Post-Sales CSAT Feedback
                    </span>
                    <select
                      value={fbRating}
                      onChange={(e) => setFbRating(Number(e.target.value))}
                      className="px-2.5 py-1 rounded-lg border border-blue-100 bg-white"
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
                    value={fbComment}
                    onChange={(e) => setFbComment(e.target.value)}
                    placeholder="Record customer satisfaction notes..."
                    className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
                    >
                      Save Feedback
                    </button>
                  </div>
                </form>

                {feedbacks.map((fb) => (
                  <div key={fb.id} className="p-3 rounded-lg border border-blue-100 space-y-1">
                    <div className="flex justify-between">
                      <span className="font-semibold text-[#0B5FFF]">
                        Rating: {fb.rating}/5
                      </span>
                      <span className="text-slate-400">
                        {fb.submittedBy} · {formatDateDisplay(fb.createdAt)}
                      </span>
                    </div>
                    <p className="text-[#0A2540]">{fb.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <ServiceVisitModal
          open={newServiceOpen}
          onClose={() => setNewServiceOpen(false)}
          store={store}
          customerId={srvCustomerId}
          onChangeCustomerId={setSrvCustomerId}
          vehicleId={srvVehicleId}
          onChangeVehicleId={setSrvVehicleId}
          regNo={srvRegNo}
          onChangeRegNo={setSrvRegNo}
          serviceType={srvType}
          onChangeServiceType={setSrvType}
          advisor={srvAdvisor}
          onChangeAdvisor={setSrvAdvisor}
          visitDate={srvDate}
          onChangeVisitDate={setSrvDate}
          cost={srvCost}
          onChangeCost={setSrvCost}
          notes={srvNotes}
          onChangeNotes={setSrvNotes}
        />
      </div>
    );
  }

  // DIRECTORY + SERVICE VISITS LIST VIEW
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Customers & Service Visits
          </h1>
          <p className="text-xs text-slate-500">
            {data.customers.length} showroom customers and {data.serviceVisits.length}{' '}
            service visits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-white border border-blue-100 p-0.5">
            <button
              type="button"
              onClick={() => setSubView('customers')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                subView === 'customers'
                  ? 'bg-[#0B5FFF] text-white'
                  : 'text-[#0A2540] hover:bg-[#F4F8FF]'
              }`}
            >
              Customers ({filteredCustomers.length})
            </button>
            <button
              type="button"
              onClick={() => setSubView('service')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                subView === 'service'
                  ? 'bg-[#0B5FFF] text-white'
                  : 'text-[#0A2540] hover:bg-[#F4F8FF]'
              }`}
            >
              Service Visits ({filteredServiceVisits.length})
            </button>
          </div>

          {subView === 'customers' ? (
            <button
              type="button"
              onClick={() => {
                setCustError(null);
                setNewCustomerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Customer
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSrvCustomerId(data.customers[0]?.id ?? '');
                setSrvVehicleId(data.vehicles[0]?.id ?? '');
                setNewServiceOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" /> Log Service Visit
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (subView === 'customers') {
                exportToCsv(
                  'driveiq-customers.csv',
                  filteredCustomers.map((c) => ({
                    Name: `${c.firstName} ${c.lastName}`,
                    Phone: c.phone,
                    Email: c.email,
                    City: c.city,
                    Segment: c.segment,
                  }))
                );
              } else {
                exportToCsv(
                  'driveiq-service-visits.csv',
                  filteredServiceVisits.map((s) => ({
                    Registration: s.registrationNo,
                    ServiceType: s.serviceType,
                    Date: s.visitDate,
                    Cost: s.cost,
                    Status: s.status,
                    CSAT: s.csatRating,
                  }))
                );
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0B5FFF]" /> Export CSV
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
            placeholder={
              subView === 'customers'
                ? 'Search customer name, city, phone...'
                : 'Search customer, registration no, service type...'
            }
            className="w-full bg-transparent text-xs text-[#0A2540] focus:outline-none"
          />
        </div>
        {subView === 'customers' && (
          <select
            value={segmentFilter}
            onChange={(e) => setSegmentFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
          >
            <option value="all">All Segments</option>
            {SEGMENTS.map((seg) => (
              <option key={seg} value={seg}>
                {seg}
              </option>
            ))}
          </select>
        )}
        <button
          type="button"
          onClick={() => {
            setSearch('');
            setSegmentFilter('all');
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#0B5FFF]" /> Reset
        </button>
      </div>

      {subView === 'customers' ? (
        <div className="bg-white rounded-xl border border-blue-100 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[760px]">
            <thead>
              <tr className="border-b border-blue-100 bg-[#F4F8FF]/70 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-3">Phone</th>
                <th className="py-3 px-3">City</th>
                <th className="py-3 px-3">Segment</th>
                <th className="py-3 px-3">Deals</th>
                <th className="py-3 px-4">Service Visits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 text-xs">
              {filteredCustomers.map((c) => {
                const dealCount = data.deals.filter((d) => d.customerId === c.id).length;
                const srvCount = data.serviceVisits.filter(
                  (s) => s.customerId === c.id
                ).length;
                return (
                  <tr key={c.id} className="hover:bg-[#F4F8FF]/50">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectCustomer(c.id)}
                        className="font-semibold text-[#0B5FFF] hover:underline text-left cursor-pointer"
                      >
                        {c.firstName} {c.lastName}
                      </button>
                      <div className="text-[11px] text-slate-400">{c.email}</div>
                    </td>
                    <td className="py-3 px-3 font-mono-num">
                      {formatPhoneDisplay(c.phone)}
                    </td>
                    <td className="py-3 px-3 text-slate-600">{c.city}</td>
                    <td className="py-3 px-3">
                      <StatusBadge label={c.segment} tone="blue" />
                    </td>
                    <td className="py-3 px-3 font-mono-num">{dealCount}</td>
                    <td className="py-3 px-4 font-mono-num">{srvCount}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-blue-100 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-blue-100 bg-[#F4F8FF]/70 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-3">Vehicle & Reg No</th>
                <th className="py-3 px-3">Service Type</th>
                <th className="py-3 px-3">Visit Date</th>
                <th className="py-3 px-3">Bill Amount</th>
                <th className="py-3 px-3">CSAT</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 text-xs">
              {filteredServiceVisits.map((srv) => {
                const cust = data.customers.find((c) => c.id === srv.customerId);
                const veh = data.vehicles.find((v) => v.id === srv.vehicleId);
                return (
                  <tr key={srv.id} className="hover:bg-[#F4F8FF]/50">
                    <td className="py-3 px-4">
                      {cust ? (
                        <button
                          type="button"
                          onClick={() => onSelectCustomer(cust.id)}
                          className="font-semibold text-[#0B5FFF] hover:underline cursor-pointer"
                        >
                          {cust.firstName} {cust.lastName}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#0A2540]">{veh?.name ?? '—'}</div>
                      <div className="text-[11px] text-slate-400 font-mono-num">
                        {srv.registrationNo}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[#0A2540]">{srv.serviceType}</td>
                    <td className="py-3 px-3 font-mono-num">
                      {formatDateDisplay(srv.visitDate)}
                    </td>
                    <td className="py-3 px-3 font-mono-num font-semibold">
                      {formatINR(srv.cost)}
                    </td>
                    <td className="py-3 px-3 font-mono-num text-[#0B5FFF] font-semibold">
                      {srv.csatRating}/5
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={srv.status}
                        onChange={(e) =>
                          store.updateServiceVisit(srv.id, {
                            status: e.target.value as 'Completed' | 'In Service' | 'Scheduled',
                          })
                        }
                        className="px-2 py-1 rounded-lg border border-blue-100 bg-white text-[11px]"
                      >
                        <option value="Scheduled">Scheduled</option>
                        <option value="In Service">In Service</option>
                        <option value="Completed">Completed</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* New Customer Modal */}
      <Modal
        open={newCustomerOpen}
        onClose={() => setNewCustomerOpen(false)}
        title="Add Showroom Customer"
        maxWidth="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!firstName.trim() || !lastName.trim()) {
              setCustError('First and last name are required.');
              return;
            }
            if (!isValidIndianPhone(phone)) {
              setCustError('Valid 10-digit phone number is required.');
              return;
            }
            if (!isValidEmail(email)) {
              setCustError('Valid email address is required.');
              return;
            }
            const created = store.createCustomer({
              firstName: firstName.trim(),
              lastName: lastName.trim(),
              phone: normalizePhone(phone),
              email: email.trim(),
              city: city.trim() || 'Mumbai',
              segment,
              ownerId:
                role === 'Sales Executive' ? activeExecId : executives[0]?.id ?? 'exec_1',
              notes: custNotes.trim(),
            });
            setNewCustomerOpen(false);
            onSelectCustomer(created.id);
          }}
          className="space-y-3 text-xs"
        >
          {custError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-red-700">
              {custError}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">First Name *</label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Last Name *</label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Phone *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100 font-mono-num"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-blue-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">Segment</label>
              <select
                value={segment}
                onChange={(e) => setSegment(e.target.value as Customer['segment'])}
                className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white"
              >
                {SEGMENTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Notes</label>
            <textarea
              rows={2}
              value={custNotes}
              onChange={(e) => setCustNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-blue-100">
            <button
              type="button"
              onClick={() => setNewCustomerOpen(false)}
              className="px-4 py-2 rounded-lg border border-blue-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
            >
              Create Customer
            </button>
          </div>
        </form>
      </Modal>

      <ServiceVisitModal
        open={newServiceOpen}
        onClose={() => setNewServiceOpen(false)}
        store={store}
        customerId={srvCustomerId}
        onChangeCustomerId={setSrvCustomerId}
        vehicleId={srvVehicleId}
        onChangeVehicleId={setSrvVehicleId}
        regNo={srvRegNo}
        onChangeRegNo={setSrvRegNo}
        serviceType={srvType}
        onChangeServiceType={setSrvType}
        advisor={srvAdvisor}
        onChangeAdvisor={setSrvAdvisor}
        visitDate={srvDate}
        onChangeVisitDate={setSrvDate}
        cost={srvCost}
        onChangeCost={setSrvCost}
        notes={srvNotes}
        onChangeNotes={setSrvNotes}
      />
    </div>
  );
}

function ServiceVisitModal({
  open,
  onClose,
  store,
  customerId,
  onChangeCustomerId,
  vehicleId,
  onChangeVehicleId,
  regNo,
  onChangeRegNo,
  serviceType,
  onChangeServiceType,
  advisor,
  onChangeAdvisor,
  visitDate,
  onChangeVisitDate,
  cost,
  onChangeCost,
  notes,
  onChangeNotes,
}: {
  open: boolean;
  onClose: () => void;
  store: CrmStore;
  customerId: string;
  onChangeCustomerId: (val: string) => void;
  vehicleId: string;
  onChangeVehicleId: (val: string) => void;
  regNo: string;
  onChangeRegNo: (val: string) => void;
  serviceType: ServiceType;
  onChangeServiceType: (val: ServiceType) => void;
  advisor: string;
  onChangeAdvisor: (val: string) => void;
  visitDate: string;
  onChangeVisitDate: (val: string) => void;
  cost: number;
  onChangeCost: (val: number) => void;
  notes: string;
  onChangeNotes: (val: string) => void;
}) {
  const { data } = store;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Log Service Visit"
      maxWidth="max-w-lg"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          store.createServiceVisit({
            customerId,
            vehicleId,
            registrationNo: regNo.trim() || 'MH 02 DQ 9900',
            serviceType,
            advisorName: advisor.trim() || 'Rakesh Nair',
            visitDate,
            cost: Math.max(0, cost),
            status: 'Scheduled',
            csatRating: 5,
            notes: notes.trim(),
          });
          onClose();
        }}
        className="space-y-3 text-xs"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Customer</label>
            <select
              value={customerId}
              onChange={(e) => onChangeCustomerId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white"
            >
              {data.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Vehicle</label>
            <select
              value={vehicleId}
              onChange={(e) => onChangeVehicleId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white"
            >
              {data.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">
              Registration No.
            </label>
            <input
              type="text"
              value={regNo}
              onChange={(e) => onChangeRegNo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 font-mono-num"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Service Type</label>
            <select
              value={serviceType}
              onChange={(e) => onChangeServiceType(e.target.value as ServiceType)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white"
            >
              {SERVICE_TYPES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Visit Date</label>
            <input
              type="date"
              value={visitDate}
              onChange={(e) => onChangeVisitDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">
              Estimated Cost (Rs.)
            </label>
            <input
              type="number"
              min={0}
              value={cost}
              onChange={(e) => onChangeCost(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 font-mono-num"
            />
          </div>
        </div>
        <div>
          <label className="block font-semibold text-[#0A2540] mb-1">Service Advisor</label>
          <input
            type="text"
            value={advisor}
            onChange={(e) => onChangeAdvisor(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-blue-100"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#0A2540] mb-1">Job Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => onChangeNotes(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-blue-100"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-blue-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-blue-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
          >
            Save Service Visit
          </button>
        </div>
      </form>
    </Modal>
  );
}
