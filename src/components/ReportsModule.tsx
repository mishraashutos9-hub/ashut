import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Download,
  Loader2,
  RotateCcw,
  Sparkles,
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
import { aiReportsInsights, ReportInsightsResult } from '../lib/aiClient';
import { CrmDataset, ReportTab, UserRole } from '../types/crm';
import { exportToCsv, formatINR } from '../utils/formatters';

const REPORT_TABS: Array<{ id: ReportTab; label: string }> = [
  { id: 'sources', label: 'Lead Sources' },
  { id: 'funnel', label: 'Sales Funnel' },
  { id: 'models', label: 'Model Bookings' },
  { id: 'executives', label: 'Executive Performance' },
  { id: 'service', label: 'Service & CSAT' },
];

const BLUES = ['#0B5FFF', '#0A2540', '#3B82F6', '#60A5FA', '#1D4ED8', '#93C5FD'];

export function ReportsModule({
  data,
  role,
  activeExecId,
  activeTab,
  onChangeTab,
}: {
  data: CrmDataset;
  role: UserRole;
  activeExecId: string;
  activeTab: ReportTab;
  onChangeTab: (tab: ReportTab) => void;
}) {
  const executives = useMemo(
    () => data.users.filter((u) => u.role === 'Sales Executive'),
    [data.users]
  );

  const [dateRange, setDateRange] = useState<'all' | '30d' | '90d'>('all');
  const [execFilter, setExecFilter] = useState('all');
  const [modelFilter, setModelFilter] = useState('all');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiInsights, setAiInsights] = useState<ReportInsightsResult | null>(null);

  const effectiveExec = role === 'Sales Executive' ? activeExecId : execFilter;

  const withinRange = (iso: string) => {
    if (dateRange === 'all') return true;
    const days = dateRange === '30d' ? 30 : 90;
    return new Date(iso).getTime() >= Date.now() - days * 86400000;
  };

  const leads = useMemo(
    () =>
      data.leads.filter(
        (l) =>
          withinRange(l.createdAt) &&
          (effectiveExec === 'all' || l.ownerId === effectiveExec) &&
          (modelFilter === 'all' || l.interestedModelId === modelFilter)
      ),
    [data.leads, dateRange, effectiveExec, modelFilter]
  );

  const testDrives = useMemo(
    () =>
      data.testDrives.filter(
        (td) =>
          withinRange(td.date) &&
          (effectiveExec === 'all' || td.executiveId === effectiveExec) &&
          (modelFilter === 'all' || td.vehicleId === modelFilter)
      ),
    [data.testDrives, dateRange, effectiveExec, modelFilter]
  );

  const deals = useMemo(
    () =>
      data.deals.filter(
        (d) =>
          withinRange(d.createdAt) &&
          (effectiveExec === 'all' || d.ownerId === effectiveExec) &&
          (modelFilter === 'all' || d.vehicleId === modelFilter)
      ),
    [data.deals, dateRange, effectiveExec, modelFilter]
  );

  const services = useMemo(
    () =>
      data.serviceVisits.filter(
        (s) =>
          withinRange(s.visitDate) &&
          (modelFilter === 'all' || s.vehicleId === modelFilter)
      ),
    [data.serviceVisits, dateRange, modelFilter]
  );

  const sourceRows = useMemo(() => {
    const sources = [
      'Walk-in',
      'Website',
      'Phone',
      'Referral',
      'Social Media',
      'Auto Expo',
    ];
    return sources.map((src) => {
      const srcLeads = leads.filter((l) => l.source === src);
      const qualified = srcLeads.filter(
        (l) => l.status === 'Qualified' || l.status === 'Test Drive Booked'
      ).length;
      return {
        source: src,
        leads: srcLeads.length,
        qualified,
        conversionPct: srcLeads.length
          ? Math.round((qualified / srcLeads.length) * 100)
          : 0,
      };
    });
  }, [leads]);

  const funnelRows = useMemo(
    () => [
      { stage: 'Lead', count: leads.length },
      { stage: 'Test Drive', count: testDrives.length },
      { stage: 'Quotation', count: deals.filter((d) => d.stage === 'Quotation').length },
      { stage: 'Booking', count: deals.filter((d) => d.stage === 'Booking').length },
      { stage: 'Delivered', count: deals.filter((d) => d.stage === 'Delivered').length },
    ],
    [leads, testDrives, deals]
  );

  const modelRows = useMemo(
    () =>
      data.vehicles.map((v) => {
        const modelDeals = deals.filter((d) => d.vehicleId === v.id);
        const bookings = modelDeals.filter(
          (d) => d.stage === 'Booking' || d.stage === 'Delivered'
        ).length;
        const revenue = modelDeals
          .filter((d) => d.stage === 'Delivered')
          .reduce((sum, d) => sum + d.finalValue, 0);
        return {
          model: v.name,
          shortName: v.name.replace('Nova ', ''),
          leads: leads.filter((l) => l.interestedModelId === v.id).length,
          testDrives: testDrives.filter((td) => td.vehicleId === v.id).length,
          bookings,
          revenue,
          stock: v.stock,
        };
      }),
    [data.vehicles, deals, leads, testDrives]
  );

  const execRows = useMemo(
    () =>
      executives.map((ex) => {
        const exDeals = deals.filter((d) => d.ownerId === ex.id);
        const wonVal = exDeals
          .filter((d) => d.stage === 'Delivered')
          .reduce((s, d) => s + d.finalValue, 0);
        const openVal = exDeals
          .filter((d) => d.stage === 'Quotation' || d.stage === 'Booking')
          .reduce((s, d) => s + d.finalValue, 0);
        return {
          name: ex.name,
          leads: leads.filter((l) => l.ownerId === ex.id).length,
          testDrives: testDrives.filter((td) => td.executiveId === ex.id).length,
          wonDeals: exDeals.filter((d) => d.stage === 'Delivered').length,
          openPipeline: openVal,
          wonRevenue: wonVal,
        };
      }),
    [executives, deals, leads, testDrives]
  );

  const serviceRows = useMemo(() => {
    const types = [
      'Periodic Maintenance',
      'Warranty Check',
      'Body & Paint',
      'EV Battery Health',
      'Accessory Fitment',
    ];
    return types.map((t) => {
      const list = services.filter((s) => s.serviceType === t);
      const avgCsat = list.length
        ? (list.reduce((s, x) => s + x.csatRating, 0) / list.length).toFixed(1)
        : '—';
      const totalRevenue = list.reduce((s, x) => s + x.cost, 0);
      return {
        serviceType: t,
        visits: list.length,
        avgCsat,
        revenue: totalRevenue,
      };
    });
  }, [services]);

  const handleGenerateInsights = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await aiReportsInsights({
        filters: { activeTab, dateRange, execFilter: effectiveExec, modelFilter },
        summaryMetrics: {
          leadSources: sourceRows,
          funnel: funnelRows,
          modelPerformance: modelRows,
          executiveLeaderboard: execRows,
          serviceSummary: serviceRows,
        },
      });
      setAiInsights(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to generate AI report insights.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleExportActiveReport = () => {
    if (activeTab === 'sources') exportToCsv('report-lead-sources.csv', sourceRows);
    else if (activeTab === 'funnel') exportToCsv('report-sales-funnel.csv', funnelRows);
    else if (activeTab === 'models') exportToCsv('report-model-bookings.csv', modelRows);
    else if (activeTab === 'executives') exportToCsv('report-executives.csv', execRows);
    else exportToCsv('report-service-csat.csv', serviceRows);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">Showroom Analytics Reports</h1>
          <p className="text-xs text-slate-500">
            Interactive funnel, source attribution, model demand, and executive performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as 'all' | '30d' | '90d')}
            className="px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540]"
          >
            <option value="all">Last 6 Months</option>
            <option value="90d">Last 90 Days</option>
            <option value="30d">Last 30 Days</option>
          </select>

          {role !== 'Sales Executive' && (
            <select
              value={execFilter}
              onChange={(e) => setExecFilter(e.target.value)}
              className="px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540]"
            >
              <option value="all">All Executives</option>
              {executives.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          )}

          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0A2540]"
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
            onClick={() => {
              setDateRange('all');
              setExecFilter('all');
              setModelFilter('all');
            }}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium hover:bg-[#E8F1FF] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#0B5FFF]" /> Reset
          </button>

          <button
            type="button"
            onClick={handleExportActiveReport}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-blue-100 text-xs font-medium hover:bg-[#F4F8FF] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0B5FFF]" /> Export CSV
          </button>
        </div>
      </div>

      {/* Report Tabs */}
      <div className="bg-white rounded-xl border border-blue-100 p-1.5 inline-flex flex-wrap gap-1 shadow-xs">
        {REPORT_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onChangeTab(t.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === t.id
                ? 'bg-[#0B5FFF] text-white'
                : 'text-[#0A2540] hover:bg-[#F4F8FF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Active Report Chart + Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs">
          <h3 className="text-sm font-semibold text-[#0A2540] mb-4">
            {REPORT_TABS.find((t) => t.id === activeTab)?.label} Chart
          </h3>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {activeTab === 'sources' ? (
                <PieChart>
                  <Pie
                    data={sourceRows}
                    dataKey="leads"
                    nameKey="source"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={2}
                  >
                    {sourceRows.map((entry, idx) => (
                      <Cell key={entry.source} fill={BLUES[idx % BLUES.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              ) : activeTab === 'funnel' ? (
                <BarChart data={funnelRows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" />
                  <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#0A2540' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0B5FFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              ) : activeTab === 'models' ? (
                <BarChart data={modelRows} margin={{ bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fontSize: 10, fill: '#0A2540' }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="leads" name="Leads" fill="#93C5FD" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="bookings" name="Bookings & Won" fill="#0B5FFF" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : activeTab === 'executives' ? (
                <BarChart data={execRows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#0A2540' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="leads" name="Leads" fill="#60A5FA" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="wonDeals" name="Delivered Deals" fill="#0A2540" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <BarChart data={serviceRows} margin={{ bottom: 24 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" />
                  <XAxis
                    dataKey="serviceType"
                    tick={{ fontSize: 10, fill: '#0A2540' }}
                    interval={0}
                    angle={-12}
                    textAnchor="end"
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="visits" name="Service Visits" fill="#0B5FFF" radius={[4, 4, 0, 0]} />
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Breakdown Table */}
        <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs overflow-x-auto">
          <h3 className="text-sm font-semibold text-[#0A2540] mb-3">Detailed Metrics</h3>
          {activeTab === 'sources' && (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-blue-100 text-slate-500">
                  <th className="py-2">Source</th>
                  <th className="py-2 text-right">Leads</th>
                  <th className="py-2 text-right">Qualified / TD</th>
                  <th className="py-2 text-right">Conv. %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {sourceRows.map((r) => (
                  <tr key={r.source}>
                    <td className="py-2.5 font-medium text-[#0A2540]">{r.source}</td>
                    <td className="py-2.5 text-right font-mono-num">{r.leads}</td>
                    <td className="py-2.5 text-right font-mono-num">{r.qualified}</td>
                    <td className="py-2.5 text-right font-mono-num font-semibold text-[#0B5FFF]">
                      {r.conversionPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'funnel' && (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-blue-100 text-slate-500">
                  <th className="py-2">Funnel Stage</th>
                  <th className="py-2 text-right">Records</th>
                  <th className="py-2 text-right">% of Leads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {funnelRows.map((r) => (
                  <tr key={r.stage}>
                    <td className="py-2.5 font-medium text-[#0A2540]">{r.stage}</td>
                    <td className="py-2.5 text-right font-mono-num">{r.count}</td>
                    <td className="py-2.5 text-right font-mono-num text-[#0B5FFF] font-semibold">
                      {leads.length ? Math.round((r.count / leads.length) * 100) : 0}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'models' && (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-blue-100 text-slate-500">
                  <th className="py-2">Model</th>
                  <th className="py-2 text-right">Leads</th>
                  <th className="py-2 text-right">Bookings</th>
                  <th className="py-2 text-right">Won Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {modelRows.map((r) => (
                  <tr key={r.model}>
                    <td className="py-2.5 font-medium text-[#0A2540]">{r.model}</td>
                    <td className="py-2.5 text-right font-mono-num">{r.leads}</td>
                    <td className="py-2.5 text-right font-mono-num">{r.bookings}</td>
                    <td className="py-2.5 text-right font-mono-num font-semibold text-[#0B5FFF]">
                      {formatINR(r.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'executives' && (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-blue-100 text-slate-500">
                  <th className="py-2">Executive</th>
                  <th className="py-2 text-right">Leads</th>
                  <th className="py-2 text-right">Won</th>
                  <th className="py-2 text-right">Open Pipeline</th>
                  <th className="py-2 text-right">Won Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {execRows.map((r) => (
                  <tr key={r.name}>
                    <td className="py-2.5 font-medium text-[#0A2540]">{r.name}</td>
                    <td className="py-2.5 text-right font-mono-num">{r.leads}</td>
                    <td className="py-2.5 text-right font-mono-num">{r.wonDeals}</td>
                    <td className="py-2.5 text-right font-mono-num">
                      {formatINR(r.openPipeline)}
                    </td>
                    <td className="py-2.5 text-right font-mono-num font-semibold text-[#0B5FFF]">
                      {formatINR(r.wonRevenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'service' && (
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-blue-100 text-slate-500">
                  <th className="py-2">Service Type</th>
                  <th className="py-2 text-right">Visits</th>
                  <th className="py-2 text-right">Avg CSAT</th>
                  <th className="py-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50">
                {serviceRows.map((r) => (
                  <tr key={r.serviceType}>
                    <td className="py-2.5 font-medium text-[#0A2540]">{r.serviceType}</td>
                    <td className="py-2.5 text-right font-mono-num">{r.visits}</td>
                    <td className="py-2.5 text-right font-mono-num">{r.avgCsat} / 5</td>
                    <td className="py-2.5 text-right font-mono-num font-semibold text-[#0B5FFF]">
                      {formatINR(r.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* AI Insights Section inside Reports */}
      <div className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0A2540]">
                AI Showroom Report Insights
              </h3>
              <p className="text-xs text-slate-500">
                Server-side Gemini summary based on your current filtered report view
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerateInsights}
            disabled={aiLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ED0] disabled:opacity-60 cursor-pointer"
          >
            {aiLoading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {aiInsights ? 'Regenerate AI Insights' : 'Analyze Filtered Reports'}
          </button>
        </div>

        {aiError && (
          <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{aiError}</span>
          </div>
        )}

        {aiInsights ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F4F8FF] border border-blue-100 p-4 text-xs text-[#0A2540] leading-relaxed">
              <div className="font-semibold text-[#0B5FFF] mb-1">Executive Summary</div>
              {aiInsights.executiveSummary}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="rounded-xl border border-blue-100 p-4 space-y-2">
                <div className="font-semibold text-[#0A2540]">Key Trends</div>
                <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                  {aiInsights.keyTrends.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-blue-100 p-4 space-y-2">
                <div className="font-semibold text-[#0A2540]">Pipeline Bottlenecks</div>
                <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                  {aiInsights.bottlenecks.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-blue-100 p-4 space-y-2">
                <div className="font-semibold text-[#0B5FFF]">Actionable Next Steps</div>
                <ul className="space-y-1.5 text-slate-600 list-disc pl-4">
                  {aiInsights.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          !aiLoading && (
            <div className="rounded-lg bg-[#F4F8FF] border border-blue-100 p-4 text-xs text-slate-600">
              Click <span className="font-semibold text-[#0A2540]">Analyze Filtered Reports</span>{' '}
              to generate an executive synthesis of lead source ROI, funnel drop-off, and
              executive conversion gaps.
            </div>
          )
        )}
      </div>
    </div>
  );
}
