import React, { useMemo, useState } from 'react';
import { AlertCircle, Loader2, Send, Sparkles, X } from 'lucide-react';
import { askAiCopilot } from '../lib/aiClient';
import { CrmDataset, UserRole } from '../types/crm';
import { formatINR } from '../utils/formatters';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

const STARTER_PROMPTS = [
  'Which open deals need manager discount approval right now?',
  'Which lead source is converting best to bookings and deliveries?',
  'Summarize stock risks and hot leads closing within 30 days.',
  'How are our 5 sales executives performing on pipeline value?',
];

export function AiCopilotDrawer({
  open,
  onClose,
  data,
  role,
  activeExecId,
}: {
  open: boolean;
  onClose: () => void;
  data: CrmDataset;
  role: UserRole;
  activeExecId: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const contextSummary = useMemo(() => {
    const visibleLeads =
      role === 'Sales Executive'
        ? data.leads.filter((l) => l.ownerId === activeExecId)
        : data.leads;
    const visibleDeals =
      role === 'Sales Executive'
        ? data.deals.filter((d) => d.ownerId === activeExecId)
        : data.deals;

    return {
      activeRole: role,
      activeExecutive:
        role === 'Sales Executive'
          ? data.users.find((u) => u.id === activeExecId)?.name ?? activeExecId
          : 'All Showroom',
      totals: {
        leads: visibleLeads.length,
        customers: data.customers.length,
        testDrives: data.testDrives.length,
        deals: visibleDeals.length,
        serviceVisits: data.serviceVisits.length,
        openPipelineINR: formatINR(
          visibleDeals
            .filter((d) => d.stage === 'Quotation' || d.stage === 'Booking')
            .reduce((sum, d) => sum + d.finalValue, 0)
        ),
      },
      vehicles: data.vehicles.map((v) => ({
        name: v.name,
        fuel: v.fuel,
        exShowroomPrice: formatINR(v.exShowroomPrice),
        stock: v.stock,
      })),
      executives: data.users
        .filter((u) => u.role === 'Sales Executive')
        .map((u) => ({
          name: u.name,
          leadCount: data.leads.filter((l) => l.ownerId === u.id).length,
          openDeals: data.deals.filter(
            (d) => d.ownerId === u.id && (d.stage === 'Quotation' || d.stage === 'Booking')
          ).length,
          deliveredDeals: data.deals.filter(
            (d) => d.ownerId === u.id && d.stage === 'Delivered'
          ).length,
          wonRevenue: formatINR(
            data.deals
              .filter((d) => d.ownerId === u.id && d.stage === 'Delivered')
              .reduce((s, d) => s + d.finalValue, 0)
          ),
        })),
      pendingDiscounts: visibleDeals
        .filter((d) => d.discountStatus === 'Pending')
        .map((d) => ({
          title: d.title,
          stage: d.stage,
          discountRequested: formatINR(d.discountRequested),
          reason: d.discountReason,
        })),
      hotLeadsWithin30Days: visibleLeads
        .filter((l) => l.purchaseTimeline === 'within 30 days' && l.status !== 'Lost')
        .slice(0, 12)
        .map((l) => ({
          name: `${l.firstName} ${l.lastName}`,
          status: l.status,
          source: l.source,
          model:
            data.vehicles.find((v) => v.id === l.interestedModelId)?.name ??
            l.interestedModelId,
          owner: data.users.find((u) => u.id === l.ownerId)?.name ?? l.ownerId,
        })),
      leadsBySource: ['Walk-in', 'Website', 'Phone', 'Referral', 'Social Media', 'Auto Expo'].map(
        (src) => ({
          source: src,
          count: visibleLeads.filter((l) => l.source === src).length,
          qualifiedOrBooked: visibleLeads.filter(
            (l) =>
              l.source === src &&
              (l.status === 'Qualified' || l.status === 'Test Drive Booked')
          ).length,
        })
      ),
    };
  }, [data, role, activeExecId]);

  if (!open) return null;

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const nextHistory: ChatMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const reply = await askAiCopilot({
        question: trimmed,
        history: messages.slice(-8),
        contextSummary,
      });
      setMessages([...nextHistory, { role: 'assistant', content: reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Copilot request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0A2540]/40 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-white h-full shadow-2xl border-l border-blue-100 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-blue-100 bg-[#0A2540] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0B5FFF] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Ask AI Showroom Copilot</h3>
              <p className="text-[11px] text-blue-200">
                Grounded in live DriveIQ records ({role})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Copilot"
            className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F4F8FF]">
          {messages.length === 0 && (
            <div className="space-y-3">
              <div className="bg-white rounded-xl border border-blue-100 p-4 text-xs text-slate-600 leading-relaxed">
                Ask anything about your showroom pipeline, discount approvals, vehicle stock,
                test drive conversions, or sales executive performance.
              </div>
              <div className="text-xs font-semibold text-[#0A2540]">Suggested prompts</div>
              <div className="space-y-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendPrompt(prompt)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white border border-blue-100 hover:border-[#0B5FFF] hover:bg-[#E8F1FF]/50 text-xs text-[#0A2540] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#0B5FFF] text-white'
                    : 'bg-white text-[#0A2540] border border-blue-100 shadow-xs'
                }`}
              >
                {msg.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#0B5FFF] bg-white border border-blue-100 rounded-xl px-3.5 py-2.5 w-fit">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Analyzing live showroom data...
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="p-3.5 bg-white border-t border-blue-100 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about deals, leads, stock..."
            className="flex-1 px-3 py-2 rounded-lg bg-[#F4F8FF] border border-blue-100 focus:border-[#0B5FFF] focus:bg-white text-xs text-[#0A2540] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-2.5 rounded-lg bg-[#0B5FFF] text-white hover:bg-[#094ED0] disabled:opacity-50 cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
