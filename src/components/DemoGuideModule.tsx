import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  Copy,
  Handshake,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { AppSection, UserRole } from '../types/crm';

const SAMPLE_WHATSAPP_NOTE =
  'Spoke with Siddharth Mehta (+91 98110-10001, siddharth.m@example.com) from Auto Expo enquiry. Looking for Nova Terra ZX Petrol SUV within 30 days, budget 12-16L, has an old hatchback for exchange and needs auto loan financing.';

export function DemoGuideModule({
  role,
  onNavigate,
  onOpenSwitchRole,
  onOpenAiCopilot,
  onOpenNewLead,
}: {
  role: UserRole;
  onNavigate: (sec: AppSection) => void;
  onOpenSwitchRole: () => void;
  onOpenAiCopilot: () => void;
  onOpenNewLead: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const workflows = [
    {
      title: '1. Role-Based Views & Switch User',
      description:
        'Test how Sales Executives see only their assigned leads and deals, while Showroom Manager (Meera Kapoor) sees all records and approves discounts, and Admin manages vehicle stock and users.',
      actionLabel: `Switch Role (Current: ${role})`,
      icon: UserCheck,
      onClick: onOpenSwitchRole,
    },
    {
      title: '2. AI Quick-Fill & Phone Duplicate Detection',
      description:
        'Open the New Lead form, paste the sample WhatsApp note below into AI Quick-Fill to auto-extract fields, and notice how +91 98110-10001 normalizes to detect an existing showroom lead.',
      actionLabel: 'Open New Lead Form',
      icon: UserPlus,
      onClick: onOpenNewLead,
    },
    {
      title: '3. Test Drive Slot Matrix & Conflict Guard',
      description:
        'Switch to the Slot Calendar inside Test Drives to inspect open slots across all 6 showroom models and verify double-booking and zero-stock safeguards.',
      actionLabel: 'Open Test Drives',
      icon: CalendarClock,
      onClick: () => onNavigate('testDrives'),
    },
    {
      title: '4. Drag-and-Drop Deals & Discount Approval',
      description:
        'Drag deal cards across Quotation, Booking, Delivered, and Lost (which enforces a Lost Reason), or switch to Showroom Manager to approve pending discounts.',
      actionLabel: 'Open Deals Pipeline',
      icon: Handshake,
      onClick: () => onNavigate('deals'),
    },
    {
      title: '5. Reports & AI Insights',
      description:
        'Explore source attribution, showroom funnel, model bookings, executive leaderboard, and service CSAT, then run AI Showroom Report Insights.',
      actionLabel: 'Open Reports',
      icon: BarChart3,
      onClick: () => onNavigate('reports'),
    },
    {
      title: '6. Ask AI Live Showroom Copilot',
      description:
        'Open the Ask AI drawer from anywhere to query live showroom pipeline value, pending discount approvals, or low-stock models.',
      actionLabel: 'Open Ask AI Drawer',
      icon: Sparkles,
      onClick: onOpenAiCopilot,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-blue-100 p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0B5FFF]">
          <ShieldCheck className="w-4 h-4" />
          <span>Interactive Prototype Walkthrough</span>
        </div>
        <h1 className="text-xl font-bold text-[#0A2540]">DriveIQ CRM Demo Guide</h1>
        <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">
          DriveIQ CRM is a simulated automotive dealership analytics prototype populated with
          synthetic data (30 leads, 22 customers, 22 test drives, 20 deals, 25 service
          visits, 6 vehicles, 5 sales executives, and 1 showroom manager). Changes persist in
          your browser&apos;s localStorage and can be reset anytime via the top bar&apos;s{' '}
          <span className="font-semibold text-[#0A2540]">Reset demo data</span> button.
        </p>

        {/* Sample WhatsApp Note Copy Box */}
        <div className="rounded-xl bg-[#F4F8FF] border border-blue-100 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#0A2540]">
              Sample Note for AI Quick-Fill & Duplicate Check Test
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(SAMPLE_WHATSAPP_NOTE).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-blue-100 text-xs font-medium text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Sample Note'}
            </button>
          </div>
          <p className="text-xs text-slate-600 font-mono-num">{SAMPLE_WHATSAPP_NOTE}</p>
        </div>
      </div>

      {/* Walkthrough Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {workflows.map((wf) => {
          const Icon = wf.icon;
          return (
            <div
              key={wf.title}
              className="bg-white rounded-xl border border-blue-100 p-5 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="w-9 h-9 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-[#0A2540]">{wf.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{wf.description}</p>
              </div>
              <button
                type="button"
                onClick={wf.onClick}
                className="inline-flex items-center justify-between gap-2 w-full px-3.5 py-2 rounded-lg bg-[#F4F8FF] border border-blue-100 hover:border-[#0B5FFF] hover:bg-[#E8F1FF] text-xs font-semibold text-[#0B5FFF] transition-colors cursor-pointer"
              >
                <span>{wf.actionLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
