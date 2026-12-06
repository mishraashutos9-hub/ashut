import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Handshake,
  Plus,
  RotateCcw,
  Sparkles,
  TrendingUp,
  UserPlus,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppSection, CrmDataset, ReportTab, UserRole } from '../types/crm';
import {
  formatDateDisplay,
  formatINR,
  formatShortINR,
  todayISO,
} from '../utils/formatters';
import { StatusBadge, statusTone } from './CommonUI';

const CHART_BLUES = ['#0B5FFF', '#0A2540', '#3B82F6', '#60A5FA', '#1D4ED8', '#93C5FD'];

export function HomeDashboard({
  data,
  role,
  activeExecId,
  onNavigate,
  onOpenReport,
  onOpenRecord,
  onQuickCreate,
  onOpenAiCopilot,
}: {
  data: CrmDataset;
  role: UserRole;
  activeExecId: string;
  onNavigate: (sec: AppSection) => void;
  onOpenReport: (tab: ReportTab) => void;
  onOpenRecord: (type: 'lead' | 'deal' | 'customer' | 'testDrive', id: string) => void;
  onQuickCreate: (kind: 'lead' | 'testDrive' | 'deal' | 'customer' | 'service') => void;
  onOpenAiCopilot: () => void;
}) {
  const [dateRange, setDateRange] = useState<'all' | '30d' | '90d'>('all');
  const [execFilter, setExecFilter] = useState<string>('all');
  const [modelFilter, setModelFilter] = useState<string>('all');

  const executives = useMemo(
    () => data.users.filter((u) => u.role === 'Sales Executive'),
    [data.users]
  );

  const effectiveExecFilter =
    role === 'Sales Executive' ? activeExecId : execFilter;

  const isWithinDateRange = (iso: string) => {
    if (dateRange === 'all') return true;
    const days = dateRange === '30d' ? 30 : 90;
    const cutoff = Date.now() - days * 86400000;
    return new Date(iso).getTime() >= cutoff;
  };

  const filteredLeads = useMemo(
    () =>
      data.leads.filter((l) => {
        if (!isWithinDateRange(l.createdAt)) return false;
        if (effectiveExecFilter !== 'all' && l.ownerId !== effectiveExecFilter) return false;
        if (modelFilter !== 'all' && l.interestedModelId !== modelFilter) return false;
        return true;
      }),
    [data.leads, dateRange, effectiveExecFilter, modelFilter]
  );

  const filteredDeals = useMemo(
    () =>
      data.deals.filter((d) => {
        if (!isWithinDateRange(d.createdAt)) return false;
        if (effectiveExecFilter !== 'all' && d.ownerId !== effectiveExecFilter) return false;
        if (modelFilter !== 'all' && d.vehicleId !== modelFilter) return false;
        return true;
      }),
    [data.deals, dateRange, effectiveExecFilter, modelFilter]
  );

  const filteredTestDrives = useMemo(
    () =>
      data.testDrives.filter((td) => {
        if (!isWithinDateRange(td.date)) return false;
        if (effectiveExecFilter !== 'all' && td.executiveId !== effectiveExecFilter)
          return false;
        if (modelFilter !== 'all' && td.vehicleId !== modelFilter) return false;
        return true;
      }),
    [data.testDrives, dateRange, effectiveExecFilter, modelFilter]
  );

  // KPI Metrics
  const openPipelineValue = useMemo(
    () =>
      filteredDeals
        .filter((d) => d.stage === 'Quotation' || d.stage === 'Booking')
        .reduce((sum, d) => sum + d.finalValue, 0),
    [filteredDeals]
  );

  const newLeadsThisMonth = useMemo(() => {
    const now = new Date();
    const monthCutoff = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    return filteredLeads.filter((l) => new Date(l.createdAt).getTime() >= monthCutoff).length;
  }, [filteredLeads]);

  const testDriveToBookingPct = useMemo(() => {
    const completed = filteredTestDrives.filter((td) => td.status === 'Completed').length;
    const bookedOrDelivered = filteredDeals.filter(
      (d) => d.stage === 'Booking' || d.stage === 'Delivered'
    ).length;
    if (completed === 0) return 0;
    return Math.min(100, Math.round((bookedOrDelivered / completed) * 100));
  }, [filteredTestDrives, filteredDeals]);

  const leadToSalePct = useMemo(() => {
    if (filteredLeads.length === 0) return 0;
    const delivered = filteredDeals.filter((d) => d.stage === 'Delivered').length;
    return Math.min(100, Math.round((delivered / filteredLeads.length) * 100));
  }, [filteredLeads, filteredDeals]);

  // Charts
  const sourceChartData = useMemo(() => {
    const sources = [
      'Walk-in',
      'Website',
      'Phone',
      'Referral',
      'Social Media',
      'Auto Expo',
    ];
    return sources
      .map((src) => ({
        name: src,
        value: filteredLeads.filter((l) => l.source === src).length,
      }))
      .filter((item) => item.value > 0);
  }, [filteredLeads]);

  const funnelChartData = useMemo(
    () => [
      { stage: 'Lead', count: filteredLeads.length },
      { stage: 'Test Drive', count: filteredTestDrives.length },
      {
        stage: 'Quotation',
        count: filteredDeals.filter((d) => d.stage === 'Quotation').length,
      },
      {
        stage: 'Booking',
        count: filteredDeals.filter((d) => d.stage === 'Booking').length,
      },
      {
        stage: 'Delivered',
        count: filteredDeals.filter((d) => d.stage === 'Delivered').length,
      },
    ],
    [filteredLeads, filteredTestDrives, filteredDeals]
  );

  const modelBookingsData = useMemo(
    () =>
      data.vehicles.map((v) => ({
        model: v.name.replace('Nova ', ''),
        bookings: filteredDeals.filter(
          (d) => d.vehicleId === v.id && (d.stage === 'Booking' || d.stage === 'Delivered')
        ).length,
        quotations: filteredDeals.filter(
          (d) => d.vehicleId === v.id && d.stage === 'Quotation'
        ).length,
      })),
    [data.vehicles, filteredDeals]
  );

  // Cards data
  const myLeads = useMemo(
    () => filteredLeads.filter((l) => l.status !== 'Lost').slice(0, 5),
    [filteredLeads]
  );
  const myDeals = useMemo(
    () =>
      filteredDeals
        .filter((d) => d.stage === 'Quotation' || d.stage === 'Booking')
        .slice(0, 5),
    [filteredDeals]
  );
  const today = todayISO();
  const todaysTestDrives = useMemo(() => {
    const todayRows = filteredTestDrives.filter((td) => td.date === today);
    return (todayRows.length ? todayRows : filteredTestDrives).slice(0, 5);
  }, [filteredTestDrives, today]);

  const recentRecords = useMemo(() => {
    const combined = [
      ...filteredLeads.map((l) => ({
        type: 'lead' as const,
        id: l.id,
        title: `${l.firstName} ${l.lastName}`,
        subtitle: `Lead · ${l.status}`,
        updatedAt: l.updatedAt,
      })),
      ...filteredDeals.map((d) => ({
        type: 'deal' as const,
        id: d.id,
        title: d.title,
        subtitle: `Deal · ${d.stage}`,
        updatedAt: d.updatedAt,
      })),
    ];
    return combined
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);
  }, [filteredLeads, filteredDeals]);

  const resetFilters = () => {
    setDateRange('all');
    setExecFilter('all');
    setModelFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Header + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Showroom Analytics Home
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {role === 'Sales Executive'
              ? `Viewing personal pipeline for ${
                  executives.find((e) => e.id === activeExecId)?.name ?? 'Executive'
                }`
              : `Viewing showroom-wide operations as ${role}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as 'all' | '30d' | '90d')}
            aria-label="Filter by date range"
            className="px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] focus:outline-none focus:border-[#0B5FFF]"
          >
            <option value="all">Last 6 Months</option>
            <option value="90d">Last 90 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          {role !== 'Sales Executive' && (
            <select
              value={execFilter}
              onChange={(e) => setExecFilter(e.target.value)}
              aria-label="Filter by executive"
              className="px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] focus:outline-none focus:border-[#0B5FFF]"
            >
              <option value="all">All Executives</option>
              {executives.map((exec) => (
                <option key={exec.id} value={exec.id}>
                  {exec.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            aria-label="Filter by vehicle model"
            className="px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] focus:outline-none focus:border-[#0B5FFF]"
          >
            <option value="all">All Models</option>
            {data.vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Reset Filters
          </button>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="bg-white rounded-xl border border-blue-100 p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <span className="text-xs font-semibold text-[#0A2540] px-1">Quick Actions</span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onQuickCreate('lead')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-medium hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Lead
          </button>
          <button
            type="button"
            onClick={() => onQuickCreate('testDrive')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] text-[#0A2540] border border-blue-100 text-xs font-medium hover:bg-[#E8F1FF] transition-colors cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Book Test Drive
          </button>
          {role !== 'Customer Relations' && (
            <button
              type="button"
              onClick={() => onQuickCreate('deal')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] text-[#0A2540] border border-blue-100 text-xs font-medium hover:bg-[#E8F1FF] transition-colors cursor-pointer"
            >
              <Handshake className="w-3.5 h-3.5 text-[#0B5FFF]" />
              Create Deal
            </button>
          )}
          <button
            type="button"
            onClick={() => onQuickCreate('service')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] text-[#0A2540] border border-blue-100 text-xs font-medium hover:bg-[#E8F1FF] transition-colors cursor-pointer"
          >
            <Wrench className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Log Service
          </button>
          <button
            type="button"
            onClick={onOpenAiCopilot}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B5FFF] text-white text-xs font-medium hover:bg-[#094ED0] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Ask AI Insights
          </button>
        </div>
      </div>

      {/* KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Open Pipeline Value</div>
          <div className="text-2xl font-bold text-[#0A2540] mt-1.5 font-mono-num">
            {formatShortINR(openPipelineValue)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-mono-num">
            {formatINR(openPipelineValue)} across active quotes & bookings
          </div>
        </div>

        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">New Leads This Month</div>
          <div className="text-2xl font-bold text-[#0B5FFF] mt-1.5 font-mono-num">
            {newLeadsThisMonth}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 font-mono-num">
            {filteredLeads.length} total leads in selected window
          </div>
        </div>

        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Test-Drive-to-Booking %</div>
          <div className="text-2xl font-bold text-[#0A2540] mt-1.5 font-mono-num">
            {testDriveToBookingPct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Completed test drives converting to bookings
          </div>
        </div>

        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs">
          <div className="text-xs font-medium text-slate-500">Lead-to-Sale %</div>
          <div className="text-2xl font-bold text-[#0A2540] mt-1.5 font-mono-num">
            {leadToSalePct}%
          </div>
          <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-[#0B5FFF]" />
            Delivered vehicles vs filtered leads
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Leads by Source Donut */}
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#0A2540]">Leads by Source</h3>
            <button
              type="button"
              onClick={() => onOpenReport('sources')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0B5FFF] hover:underline cursor-pointer"
            >
              View Report <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sourceChartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={48}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {sourceChartData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CHART_BLUES[idx % CHART_BLUES.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600 mt-1">
            {sourceChartData.map((entry, idx) => (
              <span key={entry.name} className="inline-flex items-center gap-1.5">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: CHART_BLUES[idx % CHART_BLUES.length] }}
                />
                {entry.name} ({entry.value})
              </span>
            ))}
          </div>
        </div>

        {/* Conversion Funnel */}
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#0A2540]">Showroom Funnel</h3>
            <button
              type="button"
              onClick={() => onOpenReport('funnel')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0B5FFF] hover:underline cursor-pointer"
            >
              View Report <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#0A2540' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0B5FFF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Model-wise Bookings */}
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-[#0A2540]">Model-wise Bookings</h3>
            <button
              type="button"
              onClick={() => onOpenReport('models')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#0B5FFF] hover:underline cursor-pointer"
            >
              View Report <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelBookingsData} margin={{ top: 8, right: 8, left: -16, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" />
                <XAxis
                  dataKey="model"
                  tick={{ fontSize: 10, fill: '#0A2540' }}
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={48}
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="bookings" name="Bookings & Delivered" fill="#0A2540" radius={[4, 4, 0, 0]} />
                <Bar dataKey="quotations" name="Quotations" fill="#60A5FA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4 Workspace Cards (each with a New button) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* My Leads */}
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('leads')}
              className="text-sm font-semibold text-[#0A2540] hover:text-[#0B5FFF] cursor-pointer"
            >
              My Leads ({filteredLeads.length})
            </button>
            <button
              type="button"
              onClick={() => onQuickCreate('lead')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-blue-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>
          <div className="divide-y divide-blue-50">
            {myLeads.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No active leads match your current filters.
              </div>
            ) : (
              myLeads.map((l) => {
                const vehicle = data.vehicles.find((v) => v.id === l.interestedModelId);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onOpenRecord('lead', l.id)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F4F8FF] px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0A2540] truncate">
                        {l.firstName} {l.lastName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {vehicle?.name ?? 'Vehicle'} · {l.source}
                      </div>
                    </div>
                    <StatusBadge label={l.status} tone={statusTone(l.status)} />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* My Deals */}
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('deals')}
              className="text-sm font-semibold text-[#0A2540] hover:text-[#0B5FFF] cursor-pointer"
            >
              My Deals ({filteredDeals.length})
            </button>
            {role !== 'Customer Relations' && (
              <button
                type="button"
                onClick={() => onQuickCreate('deal')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-blue-100 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> New
              </button>
            )}
          </div>
          <div className="divide-y divide-blue-50">
            {myDeals.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No open deals match your current filters.
              </div>
            ) : (
              myDeals.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onOpenRecord('deal', d.id)}
                  className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F4F8FF] px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0A2540] truncate">
                      {d.title}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      {formatINR(d.finalValue)}
                      {d.discountStatus === 'Pending' ? ' · Discount Pending' : ''}
                    </div>
                  </div>
                  <StatusBadge label={d.stage} tone={statusTone(d.stage)} />
                </button>
              ))
            )}
          </div>
        </div>

        {/* Today's Test Drives */}
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('testDrives')}
              className="text-sm font-semibold text-[#0A2540] hover:text-[#0B5FFF] cursor-pointer"
            >
              Today&apos;s Test Drives
            </button>
            <button
              type="button"
              onClick={() => onQuickCreate('testDrive')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-blue-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>
          <div className="divide-y divide-blue-50">
            {todaysTestDrives.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No test drives scheduled for today.
              </div>
            ) : (
              todaysTestDrives.map((td) => {
                const vehicle = data.vehicles.find((v) => v.id === td.vehicleId);
                return (
                  <button
                    key={td.id}
                    type="button"
                    onClick={() => onNavigate('testDrives')}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F4F8FF] px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0A2540] truncate">
                        {td.contactName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {vehicle?.name ?? 'Vehicle'} · {formatDateDisplay(td.date)} · {td.slot}
                      </div>
                    </div>
                    <StatusBadge label={td.status} tone={statusTone(td.status)} />
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Records */}
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0A2540]">Recent Records</span>
            <button
              type="button"
              onClick={() => onQuickCreate('customer')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-blue-100 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>
          <div className="divide-y divide-blue-50">
            {recentRecords.map((rec) => (
              <button
                key={`${rec.type}-${rec.id}`}
                type="button"
                onClick={() => onOpenRecord(rec.type, rec.id)}
                className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F4F8FF] px-2 rounded-lg transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#0A2540] truncate">
                    {rec.title}
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">{rec.subtitle}</div>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">
                  {formatDateDisplay(rec.updatedAt)}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
