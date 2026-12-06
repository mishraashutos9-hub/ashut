import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Kanban,
  List,
  Percent,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { CrmStore } from '../store/useCrmStore';
import { Deal, DealStage, UserRole } from '../types/crm';
import { exportToCsv, formatDateDisplay, formatINR } from '../utils/formatters';
import {
  ChevronPath,
  Modal,
  SalesCoachCard,
  StatusBadge,
  statusTone,
  VehicleImage,
} from './CommonUI';

const DEAL_STAGES: DealStage[] = ['Quotation', 'Booking', 'Delivered', 'Lost'];

export function DealsModule({
  store,
  role,
  activeExecId,
  actorName,
  selectedDealId,
  onSelectDeal,
  openNewTrigger,
  onClearNewTrigger,
  onOpenCustomer,
}: {
  store: CrmStore;
  role: UserRole;
  activeExecId: string;
  actorName: string;
  selectedDealId: string | null;
  onSelectDeal: (id: string | null) => void;
  openNewTrigger: boolean;
  onClearNewTrigger: () => void;
  onOpenCustomer: (customerId: string) => void;
}) {
  const { data } = store;
  const executives = data.users.filter((u) => u.role === 'Sales Executive');
  const canApproveDiscounts = role === 'Showroom Manager' || role === 'Admin';

  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [discountFilter, setDiscountFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Drag & Drop state
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<DealStage | null>(null);

  // Modals
  const [newDealOpen, setNewDealOpen] = useState(false);
  const [changeOwnerOpen, setChangeOwnerOpen] = useState(false);
  const [bulkOwnerId, setBulkOwnerId] = useState(executives[0]?.id ?? 'exec_1');
  const [lostDealModal, setLostDealModal] = useState<Deal | null>(null);
  const [lostReason, setLostReason] = useState('');
  const [discountModalDeal, setDiscountModalDeal] = useState<Deal | null>(null);
  const [discountAmount, setDiscountAmount] = useState(25000);
  const [discountReason, setDiscountReason] = useState('');

  // Record detail tab & activity
  const [activeTab, setActiveTab] = useState<'details' | 'related' | 'activity' | 'feedback'>(
    'details'
  );
  const [activityType, setActivityType] = useState<'Call' | 'WhatsApp' | 'Email' | 'Meeting' | 'Note'>('Meeting');
  const [activityText, setActivityText] = useState('');
  const [fbRating, setFbRating] = useState(5);
  const [fbComment, setFbComment] = useState('');

  // New deal form
  const [newCustomerId, setNewCustomerId] = useState(data.customers[0]?.id ?? '');
  const [newVehicleId, setNewVehicleId] = useState(data.vehicles[0]?.id ?? '');
  const [newOwnerId, setNewOwnerId] = useState(
    role === 'Sales Executive' ? activeExecId : executives[0]?.id ?? 'exec_1'
  );
  const [newFinance, setNewFinance] = useState(true);
  const [newDiscountReq, setNewDiscountReq] = useState(0);
  const [newDiscountNote, setNewDiscountNote] = useState('');

  React.useEffect(() => {
    if (openNewTrigger) {
      setNewCustomerId(data.customers[0]?.id ?? '');
      setNewVehicleId(data.vehicles[0]?.id ?? '');
      setNewOwnerId(
        role === 'Sales Executive' ? activeExecId : executives[0]?.id ?? 'exec_1'
      );
      setNewDiscountReq(0);
      setNewDiscountNote('');
      setNewDealOpen(true);
      onClearNewTrigger();
    }
  }, [openNewTrigger, onClearNewTrigger, data.customers, data.vehicles, role, activeExecId]);

  const roleScopedDeals = useMemo(() => {
    if (role === 'Sales Executive') {
      return data.deals.filter((d) => d.ownerId === activeExecId);
    }
    return data.deals;
  }, [data.deals, role, activeExecId]);

  const filteredDeals = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roleScopedDeals.filter((d) => {
      if (stageFilter !== 'all' && d.stage !== stageFilter) return false;
      if (discountFilter !== 'all' && d.discountStatus !== discountFilter) return false;
      if (q) {
        const owner = data.users.find((u) => u.id === d.ownerId)?.name.toLowerCase() ?? '';
        if (!d.title.toLowerCase().includes(q) && !owner.includes(q)) return false;
      }
      return true;
    });
  }, [roleScopedDeals, search, stageFilter, discountFilter, data.users]);

  const selectedDeal = useMemo(
    () => roleScopedDeals.find((d) => d.id === selectedDealId) ?? null,
    [roleScopedDeals, selectedDealId]
  );

  const handleMoveStage = (deal: Deal, nextStage: DealStage) => {
    if (deal.stage === nextStage) return;
    if (nextStage === 'Lost') {
      setLostDealModal(deal);
      setLostReason(deal.lostReason ?? '');
      return;
    }
    store.updateDeal(deal.id, { stage: nextStage, lostReason: undefined }, actorName);
  };

  // DEAL RECORD DETAIL PAGE
  if (selectedDeal) {
    const customer = data.customers.find((c) => c.id === selectedDeal.customerId);
    const vehicle = data.vehicles.find((v) => v.id === selectedDeal.vehicleId) ?? null;
    const owner = data.users.find((u) => u.id === selectedDeal.ownerId);
    const linkedLead = selectedDeal.leadId
      ? data.leads.find((l) => l.id === selectedDeal.leadId)
      : undefined;
    const relatedTestDrives = selectedDeal.leadId
      ? data.testDrives.filter((td) => td.leadId === selectedDeal.leadId)
      : [];
    const activities = data.activities.filter(
      (a) => a.recordType === 'deal' && a.recordId === selectedDeal.id
    );
    const feedbacks = data.feedbacks.filter(
      (f) => f.recordType === 'deal' && f.recordId === selectedDeal.id
    );

    return (
      <div className="space-y-5">
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => onSelectDeal(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Deals
              </button>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h1 className="text-lg font-bold text-[#0A2540]">{selectedDeal.title}</h1>
                  <StatusBadge
                    label={selectedDeal.stage}
                    tone={statusTone(selectedDeal.stage)}
                  />
                  {selectedDeal.discountStatus !== 'None' && (
                    <StatusBadge
                      label={`Discount: ${selectedDeal.discountStatus}`}
                      tone={statusTone(selectedDeal.discountStatus)}
                    />
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Owner: {owner?.name ?? '—'} · Expected Close:{' '}
                  {formatDateDisplay(selectedDeal.expectedCloseDate)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setDiscountModalDeal(selectedDeal);
                  setDiscountAmount(selectedDeal.discountRequested || 25000);
                  setDiscountReason(selectedDeal.discountReason ?? '');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
              >
                <Percent className="w-3.5 h-3.5 text-[#0B5FFF]" />
                {selectedDeal.discountRequested > 0 ? 'Update Discount Request' : 'Request Discount'}
              </button>
              <button
                type="button"
                onClick={() => {
                  store.deleteDealWithUndo(selectedDeal.id);
                  onSelectDeal(null);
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
              <div className="text-slate-400">Ex-Showroom Price</div>
              <div className="font-semibold text-[#0A2540] mt-0.5 font-mono-num">
                {formatINR(selectedDeal.exShowroomPrice)}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Discount Requested</div>
              <div className="font-semibold text-[#0A2540] mt-0.5 font-mono-num">
                {selectedDeal.discountRequested > 0
                  ? formatINR(selectedDeal.discountRequested)
                  : 'None'}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Net Deal Value</div>
              <div className="font-bold text-[#0B5FFF] mt-0.5 font-mono-num">
                {formatINR(selectedDeal.finalValue)}
              </div>
            </div>
            <div>
              <div className="text-slate-400">Customer</div>
              <button
                type="button"
                onClick={() => customer && onOpenCustomer(customer.id)}
                className="font-semibold text-[#0B5FFF] hover:underline mt-0.5 cursor-pointer text-left"
              >
                {customer ? `${customer.firstName} ${customer.lastName}` : '—'}
              </button>
            </div>
          </div>
        </div>

        {/* Clickable Chevron Path */}
        <ChevronPath
          steps={DEAL_STAGES}
          current={selectedDeal.stage}
          onSelect={(step) => handleMoveStage(selectedDeal, step)}
        />

        {/* Pending Discount Approval Bar */}
        {selectedDeal.discountStatus === 'Pending' && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-amber-900">
              <span className="font-semibold">
                Pending Discount Approval ({formatINR(selectedDeal.discountRequested)}):
              </span>{' '}
              {selectedDeal.discountReason || 'Requested by Sales Executive.'}
            </div>
            {canApproveDiscounts ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    store.reviewDealDiscount(selectedDeal.id, 'Approved', actorName)
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" /> Approve Discount
                </button>
                <button
                  type="button"
                  onClick={() =>
                    store.reviewDealDiscount(selectedDeal.id, 'Rejected', actorName)
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            ) : (
              <span className="text-[11px] font-medium text-amber-800">
                Awaiting Showroom Manager review
              </span>
            )}
          </div>
        )}

        {selectedDeal.stage === 'Lost' && selectedDeal.lostReason && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
            <span className="font-semibold">Lost Reason:</span> {selectedDeal.lostReason}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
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

              <div className="p-5">
                {activeTab === 'details' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="text-slate-400">Financing Opted</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {selectedDeal.financeOpted ? 'Yes — Showroom Auto Loan' : 'No (Outright)'}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Discount Status</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {selectedDeal.discountStatus}
                        {selectedDeal.discountReviewedBy
                          ? ` (by ${selectedDeal.discountReviewedBy})`
                          : ''}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Created On</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {formatDateDisplay(selectedDeal.createdAt)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Last Updated</div>
                      <div className="font-medium text-[#0A2540] mt-0.5">
                        {formatDateDisplay(selectedDeal.updatedAt)}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'related' && (
                  <div className="space-y-4 text-xs">
                    <div>
                      <div className="font-semibold text-[#0A2540] mb-1.5">Customer Account</div>
                      {customer ? (
                        <button
                          type="button"
                          onClick={() => onOpenCustomer(customer.id)}
                          className="w-full p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 hover:border-[#0B5FFF] flex items-center justify-between text-left cursor-pointer"
                        >
                          <div>
                            <div className="font-semibold text-[#0B5FFF]">
                              {customer.firstName} {customer.lastName}
                            </div>
                            <div className="text-slate-500">
                              {customer.city} · {customer.segment}
                            </div>
                          </div>
                          <span className="text-[#0B5FFF] font-medium">View Profile</span>
                        </button>
                      ) : (
                        <p className="text-slate-500">No linked customer record.</p>
                      )}
                    </div>

                    {linkedLead && (
                      <div>
                        <div className="font-semibold text-[#0A2540] mb-1.5">Origin Lead</div>
                        <div className="p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-[#0A2540]">
                              {linkedLead.firstName} {linkedLead.lastName}
                            </div>
                            <div className="text-slate-500">Source: {linkedLead.source}</div>
                          </div>
                          <StatusBadge
                            label={linkedLead.status}
                            tone={statusTone(linkedLead.status)}
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <div className="font-semibold text-[#0A2540] mb-1.5">
                        Linked Test Drives ({relatedTestDrives.length})
                      </div>
                      {relatedTestDrives.length === 0 ? (
                        <p className="text-slate-500">No test drives linked.</p>
                      ) : (
                        <div className="space-y-2">
                          {relatedTestDrives.map((td) => (
                            <div
                              key={td.id}
                              className="p-3 rounded-lg bg-[#F4F8FF] border border-blue-100 flex items-center justify-between"
                            >
                              <span>
                                {formatDateDisplay(td.date)} · {td.slot}
                              </span>
                              <StatusBadge label={td.status} tone={statusTone(td.status)} />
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
                          recordType: 'deal',
                          recordId: selectedDeal.id,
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
                        className="px-3 py-2 rounded-lg border border-blue-100 bg-[#F4F8FF] text-xs font-medium"
                      >
                        <option value="Meeting">Meeting</option>
                        <option value="Call">Call</option>
                        <option value="WhatsApp">WhatsApp</option>
                        <option value="Email">Email</option>
                        <option value="Note">Note</option>
                      </select>
                      <input
                        type="text"
                        value={activityText}
                        onChange={(e) => setActivityText(e.target.value)}
                        placeholder="Log negotiation update, loan sanction, or booking note..."
                        className="flex-1 px-3 py-2 rounded-lg border border-blue-100 text-xs"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold cursor-pointer"
                      >
                        Log Activity
                      </button>
                    </form>

                    <div className="divide-y divide-blue-50 text-xs">
                      {activities.length === 0 ? (
                        <p className="text-slate-500 py-3">No activities logged yet.</p>
                      ) : (
                        activities.map((a) => (
                          <div key={a.id} className="py-3 space-y-1">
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
                  </div>
                )}

                {activeTab === 'feedback' && (
                  <div className="space-y-4 text-xs">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!fbComment.trim()) return;
                        store.addFeedback({
                          recordType: 'deal',
                          recordId: selectedDeal.id,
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
                          Capture Deal Feedback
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
                        placeholder="Customer feedback on quotation clarity, delivery timeline, or finance offer..."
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

            <SalesCoachCard
              recordType="deal"
              record={{
                title: selectedDeal.title,
                stage: selectedDeal.stage,
                exShowroomPrice: selectedDeal.exShowroomPrice,
                discountRequested: selectedDeal.discountRequested,
                discountStatus: selectedDeal.discountStatus,
                finalValue: selectedDeal.finalValue,
                financeOpted: selectedDeal.financeOpted,
                expectedCloseDate: selectedDeal.expectedCloseDate,
              }}
              recentActivities={activities}
              vehicle={vehicle}
              onLogFollowUp={(channel, summary) => {
                store.addActivity({
                  recordType: 'deal',
                  recordId: selectedDeal.id,
                  type: channel,
                  summary,
                  authorName: actorName,
                });
              }}
            />
          </div>

          {/* Right column: Vehicle preview */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-blue-100 p-4 shadow-xs space-y-3">
              <div className="text-xs font-semibold text-[#0A2540]">Deal Vehicle</div>
              <VehicleImage vehicle={vehicle} className="w-full h-40" />
              {vehicle && (
                <div className="text-xs space-y-1">
                  <div className="text-sm font-bold text-[#0A2540]">{vehicle.name}</div>
                  <div className="text-slate-500">
                    {vehicle.bodyType} · {vehicle.fuel} · {vehicle.mileageOrRange}
                  </div>
                  <div className="flex justify-between pt-2 border-t border-blue-50">
                    <span className="text-slate-500">Available Stock</span>
                    <span className="font-semibold font-mono-num text-[#0A2540]">
                      {vehicle.stock} units
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modals inside detail view */}
        <DealLostModal
          open={Boolean(lostDealModal)}
          onClose={() => setLostDealModal(null)}
          reason={lostReason}
          onChangeReason={setLostReason}
          onConfirm={() => {
            if (!lostDealModal || !lostReason.trim()) return;
            store.updateDeal(
              lostDealModal.id,
              { stage: 'Lost', lostReason: lostReason.trim() },
              actorName
            );
            setLostDealModal(null);
          }}
        />
        <DiscountModal
          open={Boolean(discountModalDeal)}
          onClose={() => setDiscountModalDeal(null)}
          amount={discountAmount}
          onChangeAmount={setDiscountAmount}
          reason={discountReason}
          onChangeReason={setDiscountReason}
          onConfirm={() => {
            if (!discountModalDeal) return;
            store.updateDeal(
              discountModalDeal.id,
              {
                discountRequested: Math.max(0, discountAmount),
                discountStatus: discountAmount > 0 ? 'Pending' : 'None',
                discountReason: discountReason.trim(),
                finalValue: discountModalDeal.exShowroomPrice,
              },
              actorName
            );
            setDiscountModalDeal(null);
          }}
        />
      </div>
    );
  }

  // KANBAN + LIST VIEW
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Deals Pipeline ({filteredDeals.length})
          </h1>
          <p className="text-xs text-slate-500">
            Drag deals across stages, request showroom discounts, and manage approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-white border border-blue-100 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-[#0B5FFF] text-white'
                  : 'text-[#0A2540] hover:bg-[#F4F8FF]'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" /> Kanban
            </button>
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
          </div>

          <button
            type="button"
            onClick={() => setNewDealOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> New Deal
          </button>

          {role !== 'Sales Executive' && viewMode === 'list' && (
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => setChangeOwnerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] disabled:opacity-50 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#0B5FFF]" />
              Change Owner ({selectedIds.length})
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'driveiq-deals.csv',
                filteredDeals.map((d) => ({
                  Title: d.title,
                  Stage: d.stage,
                  ExShowroomPrice: d.exShowroomPrice,
                  DiscountRequested: d.discountRequested,
                  DiscountStatus: d.discountStatus,
                  FinalValue: d.finalValue,
                  Owner: data.users.find((u) => u.id === d.ownerId)?.name ?? '',
                  ExpectedClose: d.expectedCloseDate,
                }))
              )
            }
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
            placeholder="Search deals or executive..."
            className="w-full bg-transparent text-xs text-[#0A2540] focus:outline-none"
          />
        </div>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
        >
          <option value="all">All Stages</option>
          {DEAL_STAGES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={discountFilter}
          onChange={(e) => setDiscountFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-blue-100 bg-white text-xs text-[#0A2540]"
        >
          <option value="all">All Discount States</option>
          <option value="Pending">Pending Approval</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
          <option value="None">No Discount</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setSearch('');
            setStageFilter('all');
            setDiscountFilter('all');
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#0B5FFF]" /> Reset
        </button>
      </div>

      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
          {DEAL_STAGES.map((stage) => {
            const stageDeals = filteredDeals.filter((d) => d.stage === stage);
            const stageTotal = stageDeals.reduce((sum, d) => sum + d.finalValue, 0);
            const isOver = dragOverStage === stage;

            return (
              <div
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverStage(null);
                  const id = e.dataTransfer.getData('text/plain') || draggedDealId;
                  const deal = data.deals.find((d) => d.id === id);
                  if (deal) handleMoveStage(deal, stage);
                  setDraggedDealId(null);
                }}
                className={`rounded-xl border p-3.5 min-h-[340px] transition-colors space-y-3 ${
                  isOver
                    ? 'bg-[#E8F1FF] border-[#0B5FFF]'
                    : 'bg-white border-blue-100 shadow-xs'
                }`}
              >
                <div className="flex items-center justify-between border-b border-blue-50 pb-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#0A2540]">{stage}</span>
                      <span className="text-[11px] font-mono-num text-slate-500">
                        ({stageDeals.length})
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-[#0B5FFF] font-mono-num mt-0.5">
                      {formatINR(stageTotal)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {stageDeals.map((deal) => {
                    const owner = data.users.find((u) => u.id === deal.ownerId);
                    return (
                      <div
                        key={deal.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedDealId(deal.id);
                          e.dataTransfer.setData('text/plain', deal.id);
                        }}
                        onDragEnd={() => {
                          setDraggedDealId(null);
                          setDragOverStage(null);
                        }}
                        className="rounded-xl bg-[#F4F8FF]/80 border border-blue-100 hover:border-[#0B5FFF] p-3 space-y-2 cursor-grab active:cursor-grabbing transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectDeal(deal.id)}
                          className="text-left text-xs font-semibold text-[#0A2540] hover:text-[#0B5FFF] cursor-pointer block w-full"
                        >
                          {deal.title}
                        </button>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[#0B5FFF] font-mono-num">
                            {formatINR(deal.finalValue)}
                          </span>
                          <span className="text-slate-500 truncate max-w-[110px]">
                            {owner?.name ?? ''}
                          </span>
                        </div>

                        {deal.discountStatus !== 'None' && (
                          <div className="flex items-center justify-between gap-2 pt-1 border-t border-blue-100/70">
                            <StatusBadge
                              label={`${deal.discountStatus}: ${formatINR(
                                deal.discountRequested
                              )}`}
                              tone={statusTone(deal.discountStatus)}
                            />
                            {deal.discountStatus === 'Pending' && canApproveDiscounts && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    store.reviewDealDiscount(
                                      deal.id,
                                      'Approved',
                                      actorName
                                    )
                                  }
                                  title="Approve discount"
                                  className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    store.reviewDealDiscount(
                                      deal.id,
                                      'Rejected',
                                      actorName
                                    )
                                  }
                                  title="Reject discount"
                                  className="p-1 rounded bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-blue-100 shadow-xs overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-blue-100 bg-[#F4F8FF]/70 text-[11px] font-semibold text-slate-500">
                <th className="py-3 px-3 w-9">
                  <input
                    type="checkbox"
                    checked={
                      filteredDeals.length > 0 && selectedIds.length === filteredDeals.length
                    }
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? filteredDeals.map((d) => d.id) : [])
                    }
                  />
                </th>
                <th className="py-3 px-3">Deal Title</th>
                <th className="py-3 px-3">Stage</th>
                <th className="py-3 px-3">Ex-Showroom</th>
                <th className="py-3 px-3">Discount</th>
                <th className="py-3 px-3">Net Value</th>
                <th className="py-3 px-3">Owner</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 text-xs">
              {filteredDeals.map((deal) => {
                const owner = data.users.find((u) => u.id === deal.ownerId);
                return (
                  <tr key={deal.id} className="hover:bg-[#F4F8FF]/50">
                    <td className="py-2.5 px-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(deal.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, deal.id]
                              : prev.filter((x) => x !== deal.id)
                          )
                        }
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => onSelectDeal(deal.id)}
                        className="font-semibold text-[#0B5FFF] hover:underline text-left cursor-pointer"
                      >
                        {deal.title}
                      </button>
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge label={deal.stage} tone={statusTone(deal.stage)} />
                    </td>
                    <td className="py-2.5 px-3 font-mono-num">
                      {formatINR(deal.exShowroomPrice)}
                    </td>
                    <td className="py-2.5 px-3">
                      {deal.discountStatus === 'None' ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <StatusBadge
                          label={`${deal.discountStatus} (${formatINR(
                            deal.discountRequested
                          )})`}
                          tone={statusTone(deal.discountStatus)}
                        />
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-semibold font-mono-num text-[#0A2540]">
                      {formatINR(deal.finalValue)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{owner?.name ?? '—'}</td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {deal.discountStatus === 'Pending' && canApproveDiscounts && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                store.reviewDealDiscount(deal.id, 'Approved', actorName)
                              }
                              className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-medium cursor-pointer"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                store.reviewDealDiscount(deal.id, 'Rejected', actorName)
                              }
                              className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-medium cursor-pointer"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => store.deleteDealWithUndo(deal.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete deal"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* New Deal Modal */}
      <Modal
        open={newDealOpen}
        onClose={() => setNewDealOpen(false)}
        title="Create New Vehicle Deal"
        subtitle="Open a quotation and optionally request a manager discount"
        maxWidth="max-w-lg"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cust = data.customers.find((c) => c.id === newCustomerId);
            const veh = data.vehicles.find((v) => v.id === newVehicleId);
            if (!cust || !veh) return;
            const created = store.createDeal(
              {
                title: `${cust.firstName} ${cust.lastName} — ${veh.name}`,
                customerId: cust.id,
                vehicleId: veh.id,
                ownerId: newOwnerId,
                stage: 'Quotation',
                exShowroomPrice: veh.exShowroomPrice,
                discountRequested: Math.max(0, newDiscountReq),
                discountStatus: newDiscountReq > 0 ? 'Pending' : 'None',
                discountReason: newDiscountReq > 0 ? newDiscountNote.trim() : undefined,
                finalValue: veh.exShowroomPrice,
                financeOpted: newFinance,
                expectedCloseDate: new Date(Date.now() + 14 * 86400000)
                  .toISOString()
                  .slice(0, 10),
              },
              actorName
            );
            setNewDealOpen(false);
            onSelectDeal(created.id);
          }}
          className="space-y-4 text-xs"
        >
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Customer *</label>
            <select
              value={newCustomerId}
              onChange={(e) => setNewCustomerId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              {data.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName} ({c.city})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Vehicle *</label>
            <select
              value={newVehicleId}
              onChange={(e) => setNewVehicleId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540]"
            >
              {data.vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} — {formatINR(v.exShowroomPrice)} ({v.stock} in stock)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#0A2540] mb-1">Owner</label>
            <select
              value={newOwnerId}
              disabled={role === 'Sales Executive'}
              onChange={(e) => setNewOwnerId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white text-[#0A2540] disabled:bg-slate-50"
            >
              {executives.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                Discount Requested (Rs.)
              </label>
              <input
                type="number"
                min={0}
                step={5000}
                value={newDiscountReq}
                onChange={(e) => setNewDiscountReq(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-blue-100 font-mono-num"
              />
            </div>
            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newFinance}
                  onChange={(e) => setNewFinance(e.target.checked)}
                />
                <span className="font-medium text-[#0A2540]">Auto Finance Opted</span>
              </label>
            </div>
          </div>
          {newDiscountReq > 0 && (
            <div>
              <label className="block font-semibold text-[#0A2540] mb-1">
                Discount Justification
              </label>
              <input
                type="text"
                value={newDiscountNote}
                onChange={(e) => setNewDiscountNote(e.target.value)}
                placeholder="e.g., Corporate tie-up or festive loyalty match"
                className="w-full px-3 py-2 rounded-lg border border-blue-100"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-blue-100">
            <button
              type="button"
              onClick={() => setNewDealOpen(false)}
              className="px-4 py-2 rounded-lg border border-blue-100 font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
            >
              Create Deal
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk Change Owner Modal */}
      <Modal
        open={changeOwnerOpen}
        onClose={() => setChangeOwnerOpen(false)}
        title="Change Deal Owner"
        subtitle={`Reassign ${selectedIds.length} selected deal(s)`}
        maxWidth="max-w-md"
      >
        <div className="space-y-4 text-xs">
          <select
            value={bulkOwnerId}
            onChange={(e) => setBulkOwnerId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-blue-100 bg-white"
          >
            {executives.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setChangeOwnerOpen(false)}
              className="px-4 py-2 rounded-lg border border-blue-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                store.bulkChangeDealOwner(selectedIds, bulkOwnerId);
                setSelectedIds([]);
                setChangeOwnerOpen(false);
              }}
              className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
            >
              Confirm Reassign
            </button>
          </div>
        </div>
      </Modal>

      <DealLostModal
        open={Boolean(lostDealModal)}
        onClose={() => setLostDealModal(null)}
        reason={lostReason}
        onChangeReason={setLostReason}
        onConfirm={() => {
          if (!lostDealModal || !lostReason.trim()) return;
          store.updateDeal(
            lostDealModal.id,
            { stage: 'Lost', lostReason: lostReason.trim() },
            actorName
          );
          setLostDealModal(null);
        }}
      />
    </div>
  );
}

function DealLostModal({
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
      title="Mark Deal as Lost"
      subtitle="Enter a lost reason before moving this deal to Lost."
      maxWidth="max-w-md"
    >
      <div className="space-y-4 text-xs">
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => onChangeReason(e.target.value)}
          placeholder="e.g., Discount declined, opted for competitor EV, finance rejected..."
          className="w-full px-3 py-2 rounded-lg border border-blue-100"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-blue-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!reason.trim()}
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-red-600 text-white font-semibold disabled:opacity-50 cursor-pointer"
          >
            Confirm Lost
          </button>
        </div>
      </div>
    </Modal>
  );
}

function DiscountModal({
  open,
  onClose,
  amount,
  onChangeAmount,
  reason,
  onChangeReason,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  amount: number;
  onChangeAmount: (val: number) => void;
  reason: string;
  onChangeReason: (val: string) => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request Showroom Discount"
      subtitle="Requires Showroom Manager approval before applying to net deal value"
      maxWidth="max-w-md"
    >
      <div className="space-y-4 text-xs">
        <div>
          <label className="block font-semibold text-[#0A2540] mb-1">
            Discount Amount (Rs.)
          </label>
          <input
            type="number"
            min={0}
            step={5000}
            value={amount}
            onChange={(e) => onChangeAmount(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg border border-blue-100 font-mono-num"
          />
        </div>
        <div>
          <label className="block font-semibold text-[#0A2540] mb-1">Justification</label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => onChangeReason(e.target.value)}
            placeholder="e.g., Matching rival quote or corporate fleet discount"
            className="w-full px-3 py-2 rounded-lg border border-blue-100"
          />
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-blue-100 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold cursor-pointer"
          >
            Submit Request
          </button>
        </div>
      </div>
    </Modal>
  );
}
