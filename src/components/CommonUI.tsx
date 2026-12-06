import React, { useState } from 'react';
import {
  Car,
  Check,
  Copy,
  MessageSquarePlus,
  Sparkles,
  X,
  AlertCircle,
  Loader2,
  Send,
} from 'lucide-react';
import { aiSalesCoach, SalesCoachResult } from '../lib/aiClient';
import { ActivityLog, Vehicle } from '../types/crm';

export function StatusBadge({
  label,
  tone = 'blue',
}: {
  label: string;
  tone?: 'blue' | 'green' | 'amber' | 'red' | 'navy';
}) {
  const styles: Record<string, string> = {
    blue: 'bg-[#E8F1FF] text-[#0B5FFF] border-blue-200',
    navy: 'bg-slate-100 text-[#0A2540] border-slate-200',
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${styles[tone]}`}
    >
      {label}
    </span>
  );
}

export function statusTone(
  status: string
): 'blue' | 'green' | 'amber' | 'red' | 'navy' {
  switch (status) {
    case 'Delivered':
    case 'Completed':
    case 'Qualified':
    case 'Approved':
      return 'green';
    case 'Lost':
    case 'Cancelled':
    case 'No-show':
    case 'Rejected':
      return 'red';
    case 'Pending':
    case 'Booking':
    case 'Test Drive Booked':
    case 'In Service':
      return 'amber';
    case 'Contacted':
    case 'Quotation':
    case 'Scheduled':
      return 'blue';
    default:
      return 'navy';
  }
}

export function ChevronPath<T extends string>({
  steps,
  current,
  onSelect,
  terminalNegative = 'Lost',
}: {
  steps: T[];
  current: T;
  onSelect: (step: T) => void;
  terminalNegative?: string;
}) {
  const currentIdx = steps.indexOf(current);
  const isLost = current === terminalNegative;

  return (
    <div className="bg-white rounded-xl border border-blue-100 p-3 shadow-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        {steps.map((step, idx) => {
          const isCurrent = step === current;
          const isCompleted = !isLost && step !== terminalNegative && idx < currentIdx;
          const isNegative = step === terminalNegative;

          let btnClasses =
            'bg-[#F4F8FF] text-[#0A2540] border-blue-100 hover:bg-[#E8F1FF]';
          if (isCurrent && isNegative) {
            btnClasses = 'bg-red-600 text-white border-red-600';
          } else if (isCurrent) {
            btnClasses = 'bg-[#0B5FFF] text-white border-[#0B5FFF] shadow-xs';
          } else if (isCompleted) {
            btnClasses = 'bg-[#0A2540] text-white border-[#0A2540]';
          } else if (isNegative) {
            btnClasses = 'bg-white text-red-600 border-red-200 hover:bg-red-50';
          }

          return (
            <button
              key={step}
              type="button"
              onClick={() => onSelect(step)}
              className={`group relative flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${btnClasses}`}
            >
              {isCompleted && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>{step}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0A2540]/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${maxWidth} bg-white rounded-xl border border-blue-100 shadow-xl max-h-[90vh] flex flex-col overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-blue-100 bg-[#F4F8FF]/60">
          <div>
            <h3 className="text-base font-semibold text-[#0A2540]">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0A2540] hover:bg-[#E8F1FF] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function VehicleImage({
  vehicle,
  className = 'w-full h-36',
}: {
  vehicle?: Vehicle | null;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!vehicle || !vehicle.imageUrl || failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#E8F1FF] to-[#F4F8FF] border border-blue-100 rounded-lg flex flex-col items-center justify-center text-[#0A2540] p-3`}
      >
        <Car className="w-8 h-8 text-[#0B5FFF] mb-1" />
        <span className="text-xs font-medium text-center line-clamp-1">
          {vehicle?.name ?? 'Showroom Vehicle'}
        </span>
      </div>
    );
  }

  return (
    <img
      src={vehicle.imageUrl}
      alt={vehicle.name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover rounded-lg border border-blue-100 bg-[#F4F8FF]`}
    />
  );
}

export function SalesCoachCard({
  recordType,
  record,
  recentActivities,
  vehicle,
  onLogFollowUp,
}: {
  recordType: 'lead' | 'deal';
  record: Record<string, unknown>;
  recentActivities: ActivityLog[];
  vehicle: Vehicle | null;
  onLogFollowUp: (type: 'WhatsApp' | 'Email', summary: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coaching, setCoaching] = useState<SalesCoachResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loggedKey, setLoggedKey] = useState<string | null>(null);

  const handleGenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await aiSalesCoach({
        recordType,
        record,
        recentActivities: recentActivities.slice(0, 6).map((a) => ({
          type: a.type,
          summary: a.summary,
          createdAt: a.createdAt,
        })),
        vehicle: vehicle
          ? {
              name: vehicle.name,
              fuel: vehicle.fuel,
              exShowroomPrice: vehicle.exShowroomPrice,
              stock: vehicle.stock,
              mileageOrRange: vehicle.mileageOrRange,
            }
          : null,
      });
      setCoaching(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate AI coaching.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleLog = (channel: 'WhatsApp' | 'Email', text: string) => {
    onLogFollowUp(channel, `AI ${channel} draft logged: ${text}`);
    setLoggedKey(channel);
    setTimeout(() => setLoggedKey(null), 2000);
  };

  return (
    <div className="bg-white rounded-xl border border-blue-100 shadow-xs p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[#0A2540]">
              AI Sales Coach & Follow-Up Draft
            </h4>
            <p className="text-xs text-slate-500">
              Tailored next step and ready-to-send customer outreach
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-medium hover:bg-[#094ED0] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
        >
          {loading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5" />
          )}
          {coaching ? 'Refresh Coaching' : 'Generate Coach Plan'}
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!coaching && !loading && !error && (
        <div className="rounded-lg bg-[#F4F8FF] border border-blue-100 p-4 text-xs text-slate-600">
          Click <span className="font-medium text-[#0A2540]">Generate Coach Plan</span> to get
          real-time talking points, win probability guidance, and WhatsApp/email drafts that can
          be logged to Activity in one click.
        </div>
      )}

      {coaching && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg bg-[#F4F8FF] border border-blue-100 p-3.5">
              <div className="text-xs font-semibold text-[#0B5FFF] mb-1">Next Best Action</div>
              <p className="text-xs text-[#0A2540] leading-relaxed">
                {coaching.nextBestAction}
              </p>
            </div>
            <div className="rounded-lg bg-[#F4F8FF] border border-blue-100 p-3.5">
              <div className="text-xs font-semibold text-[#0A2540] mb-1">
                Momentum Assessment
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {coaching.winProbabilityNote}
              </p>
            </div>
          </div>

          <div>
            <div className="text-xs font-semibold text-[#0A2540] mb-2">
              Recommended Talking Points
            </div>
            <ul className="space-y-1.5">
              {coaching.talkingPoints.map((pt, i) => (
                <li
                  key={i}
                  className="text-xs text-slate-700 flex items-start gap-2 bg-white border border-blue-100 rounded-lg px-3 py-2"
                >
                  <span className="font-mono-num text-[#0B5FFF] font-semibold">0{i + 1}.</span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-lg border border-blue-100 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0A2540]">WhatsApp Draft</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy('wa', coaching.whatsappDraft)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-blue-100 text-xs text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
                  >
                    {copiedKey === 'wa' ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLog('WhatsApp', coaching.whatsappDraft)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#E8F1FF] text-[#0B5FFF] text-xs font-medium hover:bg-blue-100 cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3 h-3" />
                    {loggedKey === 'WhatsApp' ? 'Logged!' : 'Log Activity'}
                  </button>
                </div>
              </div>
              <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                {coaching.whatsappDraft}
              </p>
            </div>

            <div className="rounded-lg border border-blue-100 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0A2540]">Email Draft</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('em', `Subject: ${coaching.emailSubject}\n\n${coaching.emailDraft}`)
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-blue-100 text-xs text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
                  >
                    {copiedKey === 'em' ? (
                      <Check className="w-3 h-3 text-emerald-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleLog('Email', `${coaching.emailSubject} — ${coaching.emailDraft}`)
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#E8F1FF] text-[#0B5FFF] text-xs font-medium hover:bg-blue-100 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    {loggedKey === 'Email' ? 'Logged!' : 'Log Activity'}
                  </button>
                </div>
              </div>
              <div className="text-xs font-medium text-[#0A2540]">
                Subject: {coaching.emailSubject}
              </div>
              <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                {coaching.emailDraft}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
